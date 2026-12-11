#!/usr/bin/env node
'use strict';
// Assemble named layout specs in a fresh directory. Publish only a complete set.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { resolveOutput } = require('./paths.cjs');
const { check } = require('./check-series.cjs');

function assemble(source, destination) {
  const out = resolveOutput(destination);
  const inputs = fs.readdirSync(source, { withFileTypes: true })
    .filter(f => f.isFile() && /\.json$/i.test(f.name))
    .map(f => path.join(source, f.name)).sort();
  if (!inputs.length) throw new Error('Provide a directory of named layout JSON specs.');
  const temp = fs.mkdtempSync(path.join(path.dirname(out), '.drawing-'));
  const ready = path.join(temp, 'boards');
  try {
    fs.mkdirSync(ready);
    const names = new Set();
    for (const [index, input] of inputs.entries()) {
      const spec = JSON.parse(fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, ''));
      if (typeof spec.name !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(spec.name))
        throw new Error(`${input} needs a portable board name.`);
      const key = spec.name.toLowerCase();
      if (names.has(key)) throw new Error(`Duplicate board name: ${spec.name}`);
      names.add(key);
      const dir = path.join(temp, String(index));
      execFileSync(process.execPath, [path.join(__dirname, 'layout.cjs'), input, dir],
        { stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true });
      for (const file of fs.readdirSync(dir))
        fs.copyFileSync(path.join(dir, file), path.join(ready, file), fs.constants.COPYFILE_EXCL);
    }
    const result = check(ready);
    if (result.problems.length) throw new Error(result.problems.join('\n'));
    // mkdir is exclusive even when another run chose the same destination.
    fs.mkdirSync(out);
    const written = [];
    try {
      for (const file of fs.readdirSync(ready)) {
        const dst = path.join(out, file);
        fs.copyFileSync(path.join(ready, file), dst, fs.constants.COPYFILE_EXCL);
        written.push(dst);
      }
    } catch (error) {
      for (const file of written) fs.unlinkSync(file);
      if (!fs.readdirSync(out).length) fs.rmdirSync(out);
      throw error;
    }
    return { output: out, boards: result.boards, linkedElements: result.links };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

module.exports = { assemble };
if (require.main === module) {
  try {
    if (process.argv.length !== 4) throw new Error('Usage: node series.cjs specs-directory new-output-directory');
    console.log(JSON.stringify(assemble(process.argv[2], process.argv[3])));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
