'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const skill = path.resolve(__dirname, '../skills/explain-by-drawing');
const assets = path.join(skill, 'assets');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'drawing-examples-'));
function run(script, ...args) {
  return JSON.parse(execFileSync(process.execPath, [path.join(skill, 'scripts', script), ...args],
    { cwd: temp, encoding: 'utf8', windowsHide: true }));
}
let count = 0;
try {
  for (const group of fs.readdirSync(assets)) {
    const dir = path.join(assets, group);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
      const input = path.join(dir, file);
      const cli = group === 'examples' ? 'draw.cjs' : 'layout.cjs';
      const a = path.join(temp, 'first ' + count), b = path.join(temp, 'second ' + count);
      const result = run(cli, input, a);
      run(cli, input, b);
      assert.deepEqual(fs.readdirSync(a).sort(), fs.readdirSync(b).sort());
      for (const name of fs.readdirSync(a)) {
        assert.deepEqual(fs.readFileSync(path.join(a, name)), fs.readFileSync(path.join(b, name)), file);
      }
      const png = fs.readFileSync(input.replace(/\.json$/, '.png'));
      assert.equal(png.readUInt32BE(0), 0x89504e47, file);
      assert.equal(png.readUInt32BE(16), Math.round(result.width), file);
      assert.equal(png.readUInt32BE(20), Math.round(result.height), file);
      count++;
    }
  }
  assert.ok(count >= 16);
  for (const group of ['series', 'free-layout']) {
    const result = run('series.cjs', path.join(assets, group), path.join(temp, group));
    assert.ok(result.boards >= 2 && result.linkedElements > 0);
  }
  console.log(count + ' examples reproduced byte for byte. PNG dimensions and both linked sets passed.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
