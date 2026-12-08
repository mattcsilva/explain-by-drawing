#!/usr/bin/env node
'use strict';
// Turns a board SVG into a PNG with a headless browser, so the board can be looked at before delivery.
// Node.js 18+, standard library only. Needs Chrome, Chromium or Edge installed; it installs nothing.
// Usage: node render.cjs board.svg new-image.png
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const paths = require('./paths.cjs');

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
];

function need(ok, message) { if (!ok) throw new Error(message); }

function main(argv) {
  need(argv.length === 2, 'Usage: node render.cjs board.svg new-image.png');
  const svgPath = path.resolve(argv[0]);
  need(/\.svg$/i.test(svgPath) && fs.existsSync(svgPath) && fs.statSync(svgPath).isFile(), `The input must be an existing .svg file: ${svgPath}`);
  need(/\.png$/i.test(argv[1]), 'The output must end in .png.');
  const head = fs.readFileSync(svgPath, 'utf8').slice(0, 400);
  const m = head.match(/<svg[^>]*\swidth="(\d+(?:\.\d+)?)"[^>]*\sheight="(\d+(?:\.\d+)?)"/);
  need(m, 'The svg has no width and height attributes.');
  const width = Math.ceil(Number(m[1])), height = Math.ceil(Number(m[2]));
  const out = paths.resolveOutput(argv[1]);
  const browser = process.env.BROWSER_PATH || BROWSERS.find(p => fs.existsSync(p));
  need(browser, 'No Chrome, Chromium or Edge was found. Set BROWSER_PATH to its executable, or open the svg in a browser to look at it.');
  const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'drawing-preview-'));
  try {
    const image = path.join(temp, 'board.png');
    const run = spawnSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--no-first-run', '--disable-background-networking', '--disable-extensions', `--user-data-dir=${path.join(temp, 'profile')}`,
      `--screenshot=${image}`, `--window-size=${width},${height}`, require('node:url').pathToFileURL(fs.realpathSync(svgPath)).href],
      { stdio: 'ignore', timeout: 60000, windowsHide: true });
    if (run.error) throw run.error;
    need(run.status === 0 && fs.existsSync(image), `The browser did not write the image (exit ${run.status}).`);
    const bytes = fs.readFileSync(image);
    need(bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47 &&
      bytes.readUInt32BE(16) === width && bytes.readUInt32BE(20) === height,
      'Unexpected screenshot dimensions. Inspect the SVG directly.');
    fs.copyFileSync(image, out, fs.constants.COPYFILE_EXCL);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true, maxRetries: 4 });
  }
  console.log(JSON.stringify({ output: out, width, height }));
}

if (require.main === module) { try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; } }
