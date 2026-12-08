#!/usr/bin/env node
'use strict';
// Checks the links of a folder of generated boards. Node.js 18+, standard library only.
// Usage: node check-series.cjs folder
const fs = require('node:fs');
const path = require('node:path');

const BOARD_LINK = /^\[\[([A-Za-z0-9][A-Za-z0-9_-]*)\.excalidraw\]\]$/;
const BOARD_ANCHOR = /^([A-Za-z0-9][A-Za-z0-9_-]*)\.svg$/;
const HTTPS = 'https://';

function unescapeXML(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

function linksIn(doc) {
  const boards = new Set(), urls = new Set();
  let count = 0;
  for (const e of Array.isArray(doc.elements) ? doc.elements : []) {
    if (typeof e.link !== 'string') continue;
    const match = BOARD_LINK.exec(e.link);
    if (match) { boards.add(match[1]); count++; }
    else if (e.link.startsWith(HTTPS)) { urls.add(e.link); count++; }
  }
  return { boards, urls, count };
}

function anchorsIn(svg) {
  const boards = new Set(), urls = new Set();
  for (const match of svg.matchAll(/<a href="([^"]*)"/g)) {
    const href = unescapeXML(match[1]);
    const board = BOARD_ANCHOR.exec(href);
    if (board) boards.add(board[1]);
    else if (href.startsWith(HTTPS)) urls.add(href);
  }
  return { boards, urls };
}

function missingFrom(from, to, describe) {
  return [...from].filter(item => !to.has(item)).map(describe);
}

function check(folder) {
  const files = fs.readdirSync(folder);
  const problems = [];
  const boardFiles = files.filter(f => f.endsWith('.excalidraw'));
  let links = 0;
  for (const file of boardFiles) {
    const base = file.slice(0, -'.excalidraw'.length);
    let doc;
    try {
      doc = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
    } catch {
      problems.push(`${file}: not a readable Excalidraw file`);
      continue;
    }
    if (!doc || doc.type !== 'excalidraw' || !Array.isArray(doc.elements)) {
      problems.push(`${file}: expected an Excalidraw document with an elements array`);
      continue;
    }
    const found = linksIn(doc);
    links += found.count;
    for (const target of found.boards) {
      if (!files.includes(`${target}.excalidraw`)) problems.push(`${file}: links to ${target}.excalidraw, which is missing`);
    }
    if (!files.includes(base+'.svg')) { problems.push(file+': missing matching SVG preview'); continue; }
    const anchors = anchorsIn(fs.readFileSync(path.join(folder, `${base}.svg`), 'utf8'));
    problems.push(...missingFrom(found.boards, anchors.boards, t => `${file}: links to ${t}.excalidraw, but ${base}.svg has no anchor to ${t}.svg`));
    problems.push(...missingFrom(anchors.boards, found.boards, t => `${base}.svg: anchor to ${t}.svg has no matching link in ${file}`));
    problems.push(...missingFrom(found.urls, anchors.urls, u => `${file}: links to ${u}, but ${base}.svg has no anchor to it`));
    problems.push(...missingFrom(anchors.urls, found.urls, u => `${base}.svg: anchor to ${u} has no matching link in ${file}`));
  }
  for (const file of files.filter(f => f.endsWith('.svg'))) {
    if (!files.includes(file.slice(0, -4)+'.excalidraw')) problems.push(`${file}: missing matching editable board`);
    const anchors = anchorsIn(fs.readFileSync(path.join(folder, file), 'utf8'));
    for (const target of anchors.boards) {
      if (!files.includes(`${target}.svg`)) problems.push(`${file}: anchor to ${target}.svg, which is missing`);
    }
  }
  if (boardFiles.length === 0) problems.push('no .excalidraw boards found in the folder');
  return { problems, boards: boardFiles.length, links };
}

function main(argv) {
  if (argv.length !== 1) throw new Error('Usage: node check-series.cjs folder');
  const folder = path.resolve(argv[0]);
  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) throw new Error(`Not a folder: ${argv[0]}`);
  const { problems, boards, links } = check(folder);
  if (problems.length) {
    problems.forEach(p => console.log(p));
    process.exitCode = 1;
  } else {
    console.log(`${boards} boards, ${links} links, all targets found`);
  }
}

module.exports = { check };
if (require.main === module) { try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; } }
