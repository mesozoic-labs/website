// The pictures of a guide. An SVG can hold a program, and a browser runs it for everybody who opens the picture on its
// own. So a drawing is read word by word, and only the words that a drawing needs may reach the website.
const {posix} = require('node:path');
const sax = require('sax');

const LARGEST = 500_000, LINKED = 2_000_000; // bytes: a picture on a page, and one that opens from a link
const BEGINS = {svg: /^\s*(<\?xml|<!--|<svg)/, png: /^\x89PNG/, jpg: /^\xff\xd8\xff/, jpeg: /^\xff\xd8\xff/, webp: /^RIFF[^]{4}WEBP/};
const hasEnd = bytes => bytes.subarray(-64).includes('\xff\xd9', 0, 'latin1');
/** Is the end of the file there? */
const ENDS = {png: bytes => bytes.subarray(-8).equals(Buffer.from('IEND\xaeB`\x82', 'latin1')), jpg: hasEnd, jpeg: hasEnd, webp: bytes => bytes.length >= 8 + bytes.readUInt32LE(4)};

// docs/check_site.py in the robot's repository has the same two lists. A new word has to come into both.
const list = words => new Set(words.trim().split(/\s+/));
const DRAWS = list(`svg g defs symbol use marker clipPath mask pattern linearGradient radialGradient stop title desc
  path rect circle ellipse line polyline polygon text tspan textPath image`);
const LOOKS = list(`id class viewBox preserveAspectRatio version width height x y x1 y1 x2 y2 dx dy cx cy r rx ry fx fy d
  points transform rotate textLength lengthAdjust startOffset offset href
  fill fill-rule fill-opacity stroke stroke-width stroke-linejoin stroke-linecap stroke-miterlimit stroke-dasharray
  stroke-dashoffset stroke-opacity opacity color paint-order vector-effect shape-rendering text-rendering display
  visibility overflow font-family font-size font-style font-weight letter-spacing word-spacing text-anchor
  text-decoration dominant-baseline alignment-baseline baseline-shift white-space
  marker-start marker-mid marker-end refX refY markerWidth markerHeight markerUnits orient
  clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits patternUnits patternContentUnits patternTransform
  gradientUnits gradientTransform spreadMethod stop-color stop-opacity
  role lang aria-label aria-labelledby aria-describedby aria-hidden`);
/** What may stand before a bracket in a value. url() leads to a place in the same drawing, and nothing else can load anything. */
const CALLS = list('matrix translate scale rotate skewX skewY rgb rgba hsl hsla url');

const SVG = 'http://www.w3.org/2000/svg', NAMES = 'http://www.w3.org/2000/xmlns/';
const OTHERS = {'http://www.w3.org/1999/xlink': ['href'], 'http://www.w3.org/XML/1998/namespace': ['space', 'lang']};
const ONLY = 'Only shapes and words belong in a drawing. plugins/guide-pictures.cjs lists them.';
sax.MAX_BUFFER_LENGTH = Infinity; // A photo inside a drawing is one long word.

/** Does this value take something from another place? */
const isForeign = (name, value) => name === 'href' ? !/^#|^data:image\/(png|jpeg|webp);base64,/.test(value)
  : name !== 'aria-label' && (value.includes('\\') || [...value.matchAll(/([\w-]+)\(\s*["']?(#?)/g)].some(([, call, here]) => !CALLS.has(call) || call === 'url' && !here));

/** What is wrong with this drawing? */
function strange(bytes) {
  let text, inside = false, problem;
  const wrong = words => { problem ??= words; };
  try { text = new TextDecoder('utf-8', {fatal: true}).decode(bytes); } catch { return 'has to be saved as UTF-8.'; }
  const [other] = text.match(/<!(?!--)\w*|<\?(?!xml\s)[\w-]*/) ?? []; // Rules of its own, or a program for the drawing.
  if (other) return `holds ${other}. ${ONLY}`;
  if (/^\s*<\?xml[^>]*\sencoding\s*=\s*["'](?!utf-8["'])/i.test(text)) return 'has to be saved as UTF-8.';

  const parser = sax.parser(true, {xmlns: true});
  parser.onerror = ({message}) => { wrong(`is no whole drawing: ${message.split('\n')[0].replace(/\.?$/, '.')}`); parser.error = null; };
  parser.onopentag = ({name, local, uri, attributes}) => {
    if (!inside && (uri !== SVG || local !== 'svg')) wrong(`is no drawing. One begins with <svg xmlns="${SVG}">.`);
    else if (uri !== SVG || !DRAWS.has(local)) wrong(`holds <${name}>. ${ONLY}`);
    inside = true;
    for (const {name: key, local, uri, value} of Object.values(attributes)) if (uri !== NAMES) {
      if (uri ? !OTHERS[uri]?.includes(local) : !LOOKS.has(local)) wrong(`has ${key}=... in <${name}>. ${ONLY}`);
      else if (isForeign(local, value)) wrong(`takes something from another place: ${value.slice(0, 60)}`);
    }
  };
  parser.write(text).close();
  if (!inside) wrong('is empty.');
  return problem;
}

/** Does a browser stumble over a "%" in this address? */
const isUnreadable = address => { try { decodeURIComponent(address); return false; } catch { return true; } };
const UNREADABLE = 'a browser cannot read this address. A percent sign is %25 there.';

/** Does this link lead to a picture that the website can show? A larger one stays on GitHub. */
function isPicture(source, file, url) {
  if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(url) || isUnreadable(url)) return false;
  const place = posix.join(posix.dirname(file), decodeURIComponent(url));
  return Object.hasOwn(BEGINS, posix.extname(place).slice(1).toLowerCase()) && source.has(place) && source.read(place).length <= LINKED;
}

/** A picture on a page, or behind a link: its place in the repository, or what is wrong with it. */
function lookAt(source, file, {type, url, alt}) {
  if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(url)) return {problem: 'A picture has to lie in the repository, and its place has to stand beside it.'};
  if (isUnreadable(url)) return {problem: `${url}: ${UNREADABLE}`};
  const place = posix.join(posix.dirname(file), decodeURIComponent(url)), wrong = problem => ({problem: `${url} ${problem}`});
  if (/^\.\.(\/|$)/.test(place) || !source.has(place)) return wrong('leads nowhere.');
  if (type !== 'link' && (alt ?? '').trim().split(/\s+/).length < 3) return wrong('needs words that say what it shows, for everybody who cannot see it.');
  const bytes = source.read(place), kind = posix.extname(place).slice(1).toLowerCase();
  if (!BEGINS[kind]?.test(bytes.subarray(0, 200).toString('latin1'))) return wrong('is no picture that a browser shows: SVG, PNG, JPG or WebP, with the ending that fits.');
  if (type !== 'link' && bytes.length > LARGEST) return wrong(`is too large: ${Math.round(bytes.length / 1000)} kB, and ${LARGEST / 1000} are allowed.`);
  const problem = kind === 'svg' ? strange(bytes) : !ENDS[kind](bytes) && 'is cut off: its end is missing.';
  return problem ? wrong(problem) : {place, bytes};
}

module.exports = {UNREADABLE, isPicture, isUnreadable, lookAt, strange};
