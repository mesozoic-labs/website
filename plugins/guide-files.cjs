// The files that the pages of a guide offer: order lists as CSV, workshop files one by one and as one archive.
const {basename} = require('node:path').posix;
const {crc32, deflateRawSync} = require('node:zlib');

const LIMIT = 25 * 2 ** 20; // Cloudflare takes no larger file.
/**
 * What a workshop opens. A browser that gets one of these saves or shows it, and never runs anything in it. The website
 * adds a ZIP and a text of its own. docs/check_site.py in the robot's repository has the same rules.
 */
const MAKES = ['dxf', 'pdf', 'step', 'stp', 'stl', '3mf'], isFile = name => /^[\w-][\w.-]*$/.test(name) && MAKES.includes(name.split('.').at(-1).toLowerCase());
const isFolder = path => path.split('/').every(name => /^[\w-]+$/.test(name));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-24" as people read it: 24 Dec 2026. */
const readable = day => { const [year, month, date] = day.split('-').map(Number); return `${date} ${MONTHS[month - 1]} ${year}`; };
/** One is "1 change", all others are "2 changes". */
const count = (number, thing) => `${number} ${thing}${number === 1 ? '' : 's'}`;

/** A ZIP archive. The same files make the same bytes: they stand in order, and all of them carry the same day. */
function zip(files, day) {
  const [year, month, date] = day.split('-').map(Number), parts = [], index = [];
  let place = 0;
  for (const [name, bytes] of [...files].sort(([a], [b]) => a < b ? -1 : 1)) {
    const packed = deflateRawSync(bytes, {level: 9}), path = Buffer.from(name), about = Buffer.alloc(26);
    about.writeUInt16LE(20, 0); // ZIP 2.0
    about.writeUInt16LE(0x800, 2); // Names are UTF-8.
    about.writeUInt16LE(8, 4); // deflate
    about.writeUInt16LE((year - 1980) << 9 | month << 5 | date, 8);
    [crc32(bytes), packed.length, bytes.length].forEach((number, i) => about.writeUInt32LE(number, 10 + 4 * i));
    about.writeUInt16LE(path.length, 22);
    const rest = Buffer.alloc(14);
    rest.writeUInt32LE(0o100644 * 0x10000, 6); // A file that its owner can change and all can read.
    rest.writeUInt32LE(place, 10);
    index.push(Buffer.from('PK\x01\x02\x14\x03', 'latin1'), about, rest, path);
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), about, path, packed);
    place += 30 + path.length + packed.length;
  }
  const size = index.reduce((sum, {length}) => sum + length, 0), end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1');
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(size, 12);
  end.writeUInt32LE(place, 16);
  return Buffer.concat([...parts, ...index, end]);
}

/** The rows of a CSV file as objects. */
function readCsv(text) {
  const rows = [[]];
  for (const [, quoted, plain, end] of text.replace(/\r\n/g, '\n').matchAll(/(?:"((?:[^"]|"")*)"|([^,\n]*))(,|\n|$)/g)) {
    rows.at(-1).push(quoted?.replace(/""/g, '"') ?? plain);
    if (end === '\n') rows.push([]);
    if (!end) break;
  }
  const [head, ...others] = rows.filter(row => row.join(''));
  return others.map(row => Object.fromEntries(head.map((name, i) => [name, row[i] ?? ''])));
}

/** What a workshop has to know about the files. Every line comes from their manifest.json. */
function letter(guide, page, sets) {
  const {source} = page, {repository, commit, day, manifest} = source, here = `https://mesozoiclabs.com${guide.root}`, parts = sets.flatMap(({parts}) => parts);
  const line = (name, words) => words ? [`    ${`${name}:`.padEnd(11)}${words}`] : [];
  return [
    ...guide.draft ? [`DRAFT of ${readable(day)}, not published. Order nothing from it.`, ''] : [],
    `Workshop files: ${guide.stages.find(({block}) => block === page.block).name}`,
    manifest.license.credit,
    `https://github.com/${repository}`,
    `License: ${source.license}. Pass on this file, ${manifest.license.downloads.map(file => basename(file)).join(' and ')} together with the drawings.`, '',
    `Version of ${readable(day)}, commit ${commit.slice(0, 7)}${sets.map(({design}) => design && `, design ${design}`).filter(Boolean).slice(0, 1).join('')}`,
    `How to order: ${here}/${page.name}`,
    `What has changed since then: https://mesozoiclabs.com${source.home}/changes`,
    ...[...new Set(parts.map(({process}) => process))].sort().flatMap(process => {
      const made = parts.filter(part => part.process === process);
      return ['', `${process} (${count(made.length, 'part')})`, ...made.flatMap(({number, name, quantity, material, stock, size_mm, finish, notes = [], files}) => ['', `  ${number}  ${name}`,
        ...line('Pieces', quantity), ...line('Material', material), ...line('Stock', stock), ...line('Size', size_mm && `${size_mm.join(' x ')} mm`),
        ...line('Finish', finish), ...line('Notes', notes.join(`\n${' '.repeat(15)}`)), ...line('Files', [...files].sort().join(', '))])];
    }), '',
  ].join('\n');
}

/** Gives the guide all files that the website offers, and each page what it says about its own. */
function readFiles(guide, say) {
  guide.files = new Map();
  for (const page of guide.pages) {
    const {source, list, workshop} = page, offer = (name, bytes) => { guide.files.set(name, bytes); return {address: `${guide.root}/files/${name}`, size: bytes.length}; };
    if (list && !/^[\w-][\w.-]*\.csv$/.test(basename(list))) source.complain(list, `${list}: an order list is a table with the ending .csv, and has plain letters in its name.`);
    else if (list) {
      const rows = readCsv(source.read(list).toString()), dates = rows.map(({date}) => date).filter(Boolean).sort();
      if (!rows.length || rows.some(row => row.id === undefined || row.date === undefined)) say(source, list, 1, 'An order list needs the columns "id" and "date".');
      page.csv = {...offer(`${source.name}/${list}`, source.read(list)), day: dates[0]};
    }
    if (!workshop) continue;
    const sets = workshop.map(folder => {
      const place = `${folder}/manifest.json`;
      let isRight = true;
      const wrong = problem => { isRight = false; say(source, place, 1, problem); };
      if (!isFolder(folder)) { source.complain(folder, `${folder}: the name of a folder for a workshop has only letters, digits, "-" and "_".`); return {parts: []}; }
      if (!source.has(place)) { source.complain(folder, `${place} is missing. Without it there is no download.`); return {parts: []}; }
      let manifest;
      try { manifest = JSON.parse(source.read(place)); } catch (error) { wrong(`cannot be read: ${error.message}.`); return {parts: []}; }
      const parts = Object.entries(manifest.parts ?? {}).map(([number, part]) => ({...part, number}));
      if (!parts.length) wrong('names no parts.');
      for (const {number, process, files} of parts) {
        if (!number.startsWith(source.manifest.letters + '-')) wrong(`${number} does not begin with ${source.manifest.letters}.`);
        if (!process || !Array.isArray(files) || !files.length) { wrong(`${number} needs "process" and "files".`); continue; }
        if (!/^[a-z0-9-]+$/.test(process)) wrong(`The process of ${number} may have small letters, digits and "-". The download has a folder for each.`);
        for (const file of files) {
          if (!isFile(file)) { wrong(`${file} of ${number}: a workshop opens ${MAKES.join(', ')}, with plain letters in the name.`); continue; }
          if (!source.has(`${folder}/${file}`)) { wrong(`${file} of ${number} is missing.`); continue; }
          if (offer(`${source.name}/${folder}/${file}`, source.read(`${folder}/${file}`)).size > LIMIT) wrong(`${file} is larger than 25 MiB.`);
        }
      }
      return {folder, parts: isRight ? parts : [], design: manifest.design_revision};
    });
    const {downloads} = source.manifest.license, pack = (name, sets) => {
      const {commit, day} = source, files = [...new Map(sets.flatMap(({folder, parts}) => parts.flatMap(({process, files}) => files
        .map(file => [`${process}/${file.split('.').at(-1).toLowerCase()}/${file}`, source.read(`${folder}/${file}`)]))))]; // Two parts may share a drawing.
      const top = [['READ-ME-FIRST.txt', Buffer.from(letter(guide, page, sets))], ...downloads.map(file => [basename(file), source.read(file)])];
      return {...offer(`${source.name}-${name}-${day}-${commit.slice(0, 7)}.zip`, zip([...top, ...files], day)), parts: count(sets.flatMap(({parts}) => parts).length, 'part'),
        files: count(files.length, 'file'), kinds: [...new Set(files.map(([name]) => name.split('/')[1].toUpperCase()))].sort().join(', ')};
    };
    if (sets.some(({parts}) => !parts.length)) continue;
    const name = guide.pages.filter(other => other.block === page.block && other.workshop).length > 1 ? `${page.block}-${page.name}` : page.block;
    page.archives = [pack(name, sets)];
    if (page.archives[0].size > LIMIT) {
      guide.files.delete(page.archives[0].address.split('/files/')[1]);
      page.archives = sets.map(set => pack(`${name}-${basename(set.folder)}`, [set]));
      if (page.archives.some(({size}) => size > LIMIT)) source.complain('workshop', `The archive of ${page.file} is larger than 25 MiB.`);
    }
  }
  return guide;
}

module.exports = {LIMIT, count, readCsv, readFiles, readable, zip};
