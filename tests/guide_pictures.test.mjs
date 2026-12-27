// What a drawing may hold. A browser runs a program in an SVG for everybody who opens the picture on its own.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const {strange} = createRequire(new URL('../plugins/x.cjs', import.meta.url))('./guide-pictures.cjs');
const BEGIN = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 9 9">';
const drawn = inside => strange(Buffer.from(`${BEGIN}${inside}</svg>`)), whole = text => strange(Buffer.from(text));

test('a drawing of shapes and words is taken', () => {
  for (const inside of ['<title>A leg</title><g fill="none" stroke="#000"><path d="M0 0L9 9"/></g>', '<text font-family="\'DejaVu Sans\', sans-serif" xml:space="preserve">M3 &lt; M4 &#215; 2</text>',
    '<g transform="translate(1 2) rotate(-90, 3, 4)" fill="rgb(1, 2, 3)" aria-label="Screws M3(8x)"/>', '<marker id="a"/><line marker-end="url(#a)"/><g fill="url( \'#a\' )"/>',
    '<use href="#a"/><use xlink:href="#a"/>', '<image width="9" height="9" href="data:image/png;base64,AA//BB=="/>', `<image xlink:href="data:image/jpeg;base64,${'A'.repeat(200_000)}"/>`]) assert.equal(drawn(inside), undefined, inside.slice(0, 200));
  assert.equal(whole(`<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<!-- made by a program -->\n${BEGIN}</svg>\n`), undefined);
});

test('nothing that could run or load something gets through', () => {
  const holds = (name, inside) => assert.equal(drawn(inside), `holds <${name}>. Only shapes and words belong in a drawing. plugins/guide-pictures.cjs lists them.`);
  const has = (name, inside) => assert.equal(drawn(inside), `has ${name}=... in <g>. Only shapes and words belong in a drawing. plugins/guide-pictures.cjs lists them.`);
  for (const name of ['script', 'foreignObject', 'a', 'style', 'animate', 'set', 'iframe', 'SCRIPT', 'filter']) holds(name, `<g><${name}/></g>`);
  holds('h:script', '<h:script xmlns:h="http://www.w3.org/1999/xhtml">alert(1)</h:script>');
  holds('path', '<g xmlns=""><path/></g>'.replace('<g xmlns="">', '<g/><path xmlns="">').replace('<path/></g>', '</path>'));
  for (const name of ['onclick', 'onLoad', 'style', 'filter', 'xlink:show']) has(name, `<g ${name}="1"/>`);
  has('e:event', '<g e:event="x" xmlns:e="http://www.w3.org/2001/xml-events"/>');
  for (const [before, value, after] of [['<image href="', 'https://example.com/a.png', '"/>'], ['<image xlink:href="', '//example.com/a.png', '"/>'], ['<use href="', 'other.svg#a', '"/>'], ['<use href="', ' javascript:alert(1)', '"/>'],
    ['<image href="', 'data:image/svg+xml;base64,AA', '"/>'], ['<g fill="', 'url(//example.com/a.svg#a)', '"/>'], ['<g fill="', 'URL(#a)', '"/>'], ['<g mask="', "image-set('//example.com/a.png' 1x)", '"/>'], ['<g fill="', 'u\\72l(//example.com)', '"/>']]) {
    assert.equal(drawn(before + value + after), `takes something from another place: ${value}`);
  }
  assert.match(drawn('<use href="&#106;avascript:alert(1)"/>'), /^takes something from another place: javascript:/, 'A letter written as a number is the same letter');
});

test('a drawing with rules of its own, or one that is broken, is refused', () => {
  for (const [sign, text] of [['<!DOCTYPE', `<!DOCTYPE svg [<!ENTITY a "b">]>${BEGIN}</svg>`], ['<?xml-stylesheet', `<?xml-stylesheet href="a.css"?>${BEGIN}</svg>`], ['<!', `${BEGIN}<text><![CDATA[a]]></text></svg>`]]) {
    assert.equal(whole(text), `holds ${sign}. Only shapes and words belong in a drawing. plugins/guide-pictures.cjs lists them.`);
  }
  for (const text of [`<?xml version="1.0" encoding="ISO-2022-JP"?>${BEGIN}</svg>`, `<?xml version='1.0' encoding = 'utf-16'?>${BEGIN}</svg>`]) assert.equal(whole(text), 'has to be saved as UTF-8.');
  assert.equal(strange(Buffer.from(`${BEGIN}<text>é</text></svg>`, 'latin1')), 'has to be saved as UTF-8.');
  assert.match(whole(`${BEGIN}<g>`), /^is no whole drawing: Unclosed root tag/);
  assert.match(drawn('<g></path>'), /^is no whole drawing: Unexpected close tag/);
  assert.match(drawn('<g id=a/>'), /^is no whole drawing: Unquoted attribute value/);
  for (const text of ['<svg viewBox="0 0 9 9"/>', '<g xmlns="http://www.w3.org/2000/svg"/>']) assert.equal(whole(text), 'is no drawing. One begins with <svg xmlns="http://www.w3.org/2000/svg">.');
  assert.equal(whole('<!-- -->'), 'is empty.');
});
