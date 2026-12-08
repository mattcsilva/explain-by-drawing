'use strict';
// Shared path guard for the generators. Node.js 18+, standard library only.
// A generator may write only inside the current folder, the system temp folder or
// $EXPLAIN_BY_DRAWING_OUT (the older name $EXPLANATORY_DRAWING_OUT also works).
// Paths are resolved with realpath, so a symlink that points outside is refused.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function need(ok, message) { if (!ok) throw new Error(message); }

function resolveInput(arg) {
  const inPath = path.resolve(arg);
  need(/\.json$/i.test(inPath), 'The input must be a .json file.');
  need(fs.existsSync(inPath) && fs.statSync(inPath).isFile(), `The input must be an existing .json file: ${inPath}`);
  return fs.realpathSync(inPath);
}

function resolveOutput(arg) {
  const out = path.resolve(arg);
  need(out !== path.parse(out).root, 'The output cannot be the disk root.');
  need(out !== os.homedir(), 'The output cannot be the home folder.');
  const parent = path.dirname(out);
  need(fs.existsSync(parent) && fs.statSync(parent).isDirectory(),
    'The parent folder of the output must exist (the generator creates only the last level).');
  const realOut = path.join(fs.realpathSync(parent), path.basename(out));
  const roots = [process.cwd(), os.tmpdir(), process.env.EXPLAIN_BY_DRAWING_OUT, process.env.EXPLANATORY_DRAWING_OUT]
    .filter(Boolean).map(p => fs.realpathSync(path.resolve(p)));
  need(roots.some(r => realOut === r || realOut.startsWith(r + path.sep)),
    'The output is outside the allowed folders: use the current folder, $EXPLAIN_BY_DRAWING_OUT or the system temp folder.');
  need(!fs.lstatSync(realOut, { throwIfNoEntry: false }), 'The output already exists. Choose a new name (a new folder for a board, a new file name for an image) to preserve existing drawings.');
  return realOut;
}

module.exports = { resolveInput, resolveOutput };
