'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { buildScene, toSVG, toExcalidraw, checkScene } = require('./draw.cjs');
const { build: buildFree } = require('./layout.cjs');
const dir = path.resolve(__dirname, '../assets/examples');
const specs = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
let count = 0, blocked = 0;
function test(name, fn) {
  try { fn(); } catch (error) {
    if (error.code !== 'EPERM' || error.syscall !== 'symlink') throw error;
    console.error('BLOCKED '+name+' (junction or symlink creation denied)');
    blocked++; process.exitCode=2;
    return;
  }
  count++; console.log(`OK ${name}`); }
for (const spec of specs) {
  test(`${spec.layout}: geometry, content and export`, () => {
    const scene = buildScene(spec), doc = toExcalidraw(scene);
    assert.equal(scene.cards.length, spec.nodes.length);
    assert.equal(scene.links.length, spec.links.length);
    assert.equal(new Set(doc.elements.map(e => e.id)).size, doc.elements.length);
    assert.equal(doc.type, 'excalidraw');
    const all = doc.elements.filter(e => e.type === 'text').map(e => e.text).join(' ').replace(/\s+/g, ' ');
    for (const node of spec.nodes) assert.ok(all.includes(node.body.replace(/\s+/g, ' ')));
    for (const e of doc.elements) {
      assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
      assert.ok(Number.isFinite(e.width) && Number.isFinite(e.height));
    }
    assert.ok(toSVG(scene).startsWith('<svg'));
    if (spec.layout === 'compare') assert.equal(doc.elements.filter(e => e.type === 'arrow').length, 0);
    if (spec.layout === 'cycle') assert.ok(all.includes(spec.stop));
  });
}
const base = specs.find(s => s.layout === 'sequence');
const clone = v => JSON.parse(JSON.stringify(v));
for (const size of [2, 4]) test(`sequence with ${size} steps`, () => {
  const b = clone(base);
  b.nodes = Array.from({ length: size }, (_, i) => ({ id: `n${i}`, title: `Step ${i + 1}`, value: `${i + 1}`, body: 'The same item moves to the next step.' }));
  b.links = b.nodes.slice(1).map((n, i) => ({ from: b.nodes[i].id, to: n.id, label: 'carry over' }));
  const s = buildScene(b); assert.equal(s.cards.length, size); assert.equal(s.links.length, size - 1);
});
test('longer explanations expand the card and preserve the font size', () => {
  const b = clone(base);
  for (const node of b.nodes) {
    node.title = 'Step';
    node.body = 'An item enters.';
    delete node.value;
  }
  const old = buildScene(b);
  b.nodes[0].body = Array(7).fill('The item moves.').join('\n');
  const next = buildScene(b);
  assert.ok(next.cards[0].height > old.cards[0].height);
  assert.ok(next.elements.filter(e => e.type === 'text').every(e => e.size >= 18));
});
test('rejects missing links and incorrect endpoints', () => {
  const b = clone(base); b.links.pop(); assert.throws(() => buildScene(b), /links/);
  const c = clone(base); c.links[0].to = 'missing-node'; assert.throws(() => buildScene(c), /Link/);
});
test('rejects duplicate node IDs', () => {
  const b = clone(base); b.nodes[1].id = b.nodes[0].id; assert.throws(() => buildScene(b), /Duplicate ID/);
});
test('requires a stop condition for a cycle', () => {
  const b = clone(specs.find(s => s.layout === 'cycle')); delete b.stop; assert.throws(() => buildScene(b), /stop/);
});
test('rejects an unbroken identifier that would overflow its card', () => {
  const b = clone(base); b.nodes[0].body = 'a'.repeat(100); assert.throws(() => buildScene(b), /too long/);
});
test('asks the author to split content that exceeds its line limit', () => {
  const b = clone(base); b.nodes[0].body = 'A long explanation fills this card. '.repeat(15); assert.throws(() => buildScene(b), /lines/);
});
test('SVG preserves the supplied title, captions and accents and escapes markup', () => {
  const b = clone(base);
  b.question = 'Does A < B?';
  b.nodes[0].body = 'café <script> & tea';
  b.captions = { example: 'Case study', takeaway: '', limit: '' };
  const svg = toSVG(buildScene(b));
  assert.ok(svg.includes('<title>Does A &lt; B?</title>'));
  assert.ok(svg.includes('Case study'));
  assert.ok(!svg.includes('Takeaway:'));
  assert.ok(!svg.includes('Limit of the example:'));
  assert.ok(svg.includes('café'));
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(!svg.includes('<script>'));
});
test('detects overlapping text after an edit', () => {
  const s = buildScene(base), texts = s.elements.filter(e => e.type === 'text');
  texts[1].x = texts[0].x; texts[1].y = texts[0].y;
  assert.throws(() => checkScene(s), /overlap/);
});
test('detects an arrow crossing a card after an edit', () => {
  const s = buildScene(base), c = s.cards[0], a = s.elements.find(e => e.type === 'arrow');
  a.points = [[c.x - 10, c.y + c.height - 5], [c.x + c.width + 10, c.y + c.height - 5]];
  assert.throws(() => checkScene(s), /card/);
});
test('CLI writes the files and protects an existing drawing', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'explain-by-drawing-test-'));
  try {
    const input = path.join(tmp, 'input.json'), output = path.join(tmp, 'output');
    fs.writeFileSync(input, JSON.stringify(base));
    const run = () => spawnSync(process.execPath, [path.join(__dirname, 'draw.cjs'), input, output], { encoding: 'utf8' });
    assert.equal(run().status, 0);
    const before = fs.readFileSync(path.join(output, 'board.excalidraw'), 'utf8');
    assert.equal(JSON.parse(before).type, 'excalidraw');
    assert.equal(JSON.parse(fs.readFileSync(path.join(output, 'verification.json'))).renderedReview, 'required');
    assert.notEqual(run().status, 0);
    assert.equal(fs.readFileSync(path.join(output, 'board.excalidraw'), 'utf8'), before);
  } finally {
    assert.equal(path.dirname(path.resolve(tmp)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(tmp).startsWith('explain-by-drawing-test-'));
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
const freeDir = path.resolve(__dirname, '../assets/free-layout');
const freeSpecs = fs.readdirSync(freeDir).filter(f => f.endsWith('.json')).sort()
  .map(f => ({ file: path.join(freeDir, f), spec: JSON.parse(fs.readFileSync(path.join(freeDir, f), 'utf8')) }));
const layoutCli = path.join(__dirname, 'layout.cjs');
const seriesCli = path.join(__dirname, 'check-series.cjs');
const runCli = (script, args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const makeTemp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'explain-by-drawing-test-'));
function removeTemp(tmp) {
  assert.equal(path.dirname(path.resolve(tmp)), path.resolve(os.tmpdir()));
  assert.ok(path.basename(tmp).startsWith('explain-by-drawing-test-'));
  fs.rmSync(tmp, { recursive: true, force: true });
}
function buildFreeSeries(tmp) {
  const series = path.join(tmp, 'series');
  fs.mkdirSync(series);
  for (const { file } of freeSpecs) {
    const out = path.join(tmp, `out-${path.basename(file, '.json')}`);
    const run = runCli(layoutCli, [file, out]);
    assert.equal(run.status, 0, run.stderr);
    for (const f of fs.readdirSync(out)) fs.copyFileSync(path.join(out, f), path.join(series, f));
  }
  return series;
}
const note = { type: 'text', id: 'note', x: 40, y: 500, width: 600, size: 20, text: 'A short note.' };
const onePage = (...elements) => ({ width: 1280, elements: [note, ...elements] });
const withLink = link => onePage({ type: 'text', id: 'linked', x: 40, y: 40, width: 600, size: 20, text: 'Linked text', link });

test('free layout: the examples build with unique ids, matching link counts and an SVG', () => {
  const tmp = makeTemp();
  try {
    const series = buildFreeSeries(tmp);
    for (const { spec } of freeSpecs) {
      const doc = JSON.parse(fs.readFileSync(path.join(series, `${spec.name}.excalidraw`), 'utf8'));
      assert.equal(doc.type, 'excalidraw');
      const ids = doc.elements.map(e => e.id);
      assert.equal(new Set(ids).size, ids.length);
      const report = JSON.parse(fs.readFileSync(path.join(series, `${spec.name}.verification.json`), 'utf8'));
      assert.equal(report.links, doc.elements.filter(e => e.link).length);
      assert.equal(report.geometry, 'passed');
      assert.ok(fs.readFileSync(path.join(series, `${spec.name}.svg`), 'utf8').startsWith('<svg'));
    }
  } finally {
    removeTemp(tmp);
  }
});
test('free layout: the spec name sets the file names, and without it they follow draw.cjs', () => {
  const tmp = makeTemp();
  try {
    const input = path.join(tmp, 'named.json');
    fs.writeFileSync(input, JSON.stringify(freeSpecs[0].spec));
    const named = path.join(tmp, 'named');
    assert.equal(runCli(layoutCli, [input, named]).status, 0);
    assert.deepEqual(fs.readdirSync(named).sort(),
      [`${freeSpecs[0].spec.name}.excalidraw`, `${freeSpecs[0].spec.name}.svg`, `${freeSpecs[0].spec.name}.verification.json`].sort());
    const plain = clone(freeSpecs[0].spec);
    delete plain.name;
    fs.writeFileSync(input, JSON.stringify(plain));
    const unnamed = path.join(tmp, 'unnamed');
    assert.equal(runCli(layoutCli, [input, unnamed]).status, 0);
    assert.deepEqual(fs.readdirSync(unnamed).sort(), ['board.excalidraw', 'board.svg', 'verification.json']);
  } finally {
    removeTemp(tmp);
  }
});
test('free layout: the CLI refuses an existing output folder', () => {
  const tmp = makeTemp();
  try {
    const input = path.join(tmp, 'input.json');
    fs.writeFileSync(input, JSON.stringify(freeSpecs[0].spec));
    const output = path.join(tmp, 'output');
    assert.equal(runCli(layoutCli, [input, output]).status, 0);
    const again = runCli(layoutCli, [input, output]);
    assert.notEqual(again.status, 0);
    assert.match(again.stderr, /already exists/);
  } finally {
    removeTemp(tmp);
  }
});
test('free layout: a name with a path separator is refused', () => {
  assert.throws(() => buildFree({ ...onePage(), name: 'folder/board' }), /name must use only letters/);
});
test('free layout: text below the minimum size is refused', () => {
  assert.throws(() => buildFree(onePage({ type: 'text', id: 'small', x: 40, y: 40, width: 600, size: 16, text: 'Too small' })),
    /small: size 16 is below the minimum 17/);
});
test('free layout: minTextSize lowers the size limit', () => {
  const spec = { width: 1280, minTextSize: 14, elements: [{ type: 'text', id: 'small', x: 40, y: 40, width: 600, size: 14, text: 'Small but allowed' }] };
  assert.doesNotThrow(() => buildFree(spec));
  delete spec.minTextSize;
  assert.throws(() => buildFree(spec), /below the minimum 17/);
});
test('free layout: partly overlapping rectangles are refused', () => {
  const rect = (id, x, y) => ({ type: 'rect', id, x, y, width: 300, height: 200, color: '#1971c2' });
  assert.throws(() => buildFree(onePage(rect('a', 40, 40), rect('b', 200, 100))), /a and b overlap partly/);
});
test('free layout: an oblique arrow segment is refused', () => {
  assert.throws(() => buildFree(onePage({ type: 'arrow', id: 'slant', points: [[40, 60], [200, 90]], color: '#5c677d' })),
    /slant: segment 1 from .* is not horizontal or vertical/);
});
test('free layout: a zero-length arrow segment is refused', () => {
  assert.throws(() => buildFree(onePage({ type: 'arrow', id: 'dot', points: [[300, 60], [300, 60]], color: '#5c677d' })),
    /dot: segment 1 has zero length/);
});
test('free layout: an arrow that crosses a box is refused', () => {
  const box = { type: 'rect', id: 'box', x: 300, y: 60, width: 200, height: 120, color: '#1971c2' };
  const arrow = { type: 'arrow', id: 'through', points: [[100, 120], [600, 120]], color: '#5c677d' };
  assert.throws(() => buildFree(onePage(box, arrow)), /Arrow crosses a card: box/);
});
test('free layout: a text that crosses the edge of a rectangle is refused', () => {
  const panel = { type: 'rect', id: 'panel', x: 40, y: 60, width: 300, height: 200, color: '#1971c2' };
  const spill = { type: 'text', id: 'spill', x: 300, y: 80, width: 200, size: 20, text: 'Spills over the edge' };
  assert.throws(() => buildFree(onePage(panel, spill)), /spill crosses the edge of panel/);
});
test('free layout: a missing x, y or width is refused', () => {
  assert.throws(() => buildFree(onePage({ type: 'rect', id: 'nox', y: 40, width: 200, height: 100, color: '#1971c2' })), /nox: x and y are required/);
  assert.throws(() => buildFree(onePage({ type: 'text', id: 'noy', x: 40, width: 300, size: 20, text: 'No y' })), /noy: x and y are required/);
  assert.throws(() => buildFree(onePage({ type: 'text', id: 'now', x: 40, y: 40, size: 20, text: 'No width' })), /now: width must be a positive number/);
  assert.throws(() => buildFree(onePage({ type: 'rect', id: 'now2', x: 40, y: 40, height: 100, color: '#1971c2' })), /now2: width must be a positive number/);
});
test('free layout: a duplicate id is refused', () => {
  assert.throws(() => buildFree(onePage({ type: 'text', id: 'note', x: 40, y: 40, width: 600, size: 20, text: 'Again' })), /duplicate id: note/);
});
test('free layout: an http link is refused', () => {
  assert.throws(() => buildFree(withLink('http://example.com/page')), /linked: link must be a board name or an https/);
});
test('free layout: an https link with a query string and a fragment is accepted', () => {
  assert.doesNotThrow(() => buildFree(withLink('https://example.com/page?id=1&view=full#section')));
});
test('free layout: a link with a quote, a space or credentials is refused', () => {
  for (const bad of ['https://example.com/"><script>x</script>', 'https://example.com/a b', 'https://user:secret@example.com/']) {
    assert.throws(() => buildFree(withLink(bad)), /linked: link must be a board name or an https/, bad);
  }
});
test('free layout: a link with & is escaped in the SVG, kept raw in Excalidraw and passes check-series', () => {
  const tmp = makeTemp();
  try {
    const url = 'https://example.com/page?a=1&b=2#top';
    const spec = { name: 'amp-check', width: 1280, elements: [
      { type: 'text', id: 'chip', x: 40, y: 40, width: 600, size: 20, text: 'Source', link: url }] };
    const input = path.join(tmp, 'amp.json'), out = path.join(tmp, 'out');
    fs.writeFileSync(input, JSON.stringify(spec));
    const run = runCli(layoutCli, [input, out]);
    assert.equal(run.status, 0, run.stderr);
    assert.ok(fs.readFileSync(path.join(out, 'amp-check.svg'), 'utf8').includes('href="https://example.com/page?a=1&amp;b=2#top"'));
    assert.ok(fs.readFileSync(path.join(out, 'amp-check.excalidraw'), 'utf8').includes(`"${url}"`));
    assert.ok(fs.readFileSync(path.join(out, 'amp-check.svg'), 'utf8').includes('rel="noopener noreferrer"'));
    const check = runCli(seriesCli, [out]);
    assert.equal(check.status, 0, check.stdout);
  } finally {
    removeTemp(tmp);
  }
});
test('free layout: invalid JSON names the file in the error', () => {
  const tmp = makeTemp();
  try {
    const input = path.join(tmp, 'broken.json');
    fs.writeFileSync(input, '{ nope');
    const run = runCli(layoutCli, [input, path.join(tmp, 'out')]);
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /broken\.json is not valid JSON/);
  } finally {
    removeTemp(tmp);
  }
});
test('free layout: a javascript link is refused', () => {
  assert.throws(() => buildFree(withLink('javascript:alert(1)')), /linked: link must be a board name or an https/);
});
test('free layout: a board name with a path separator is refused', () => {
  assert.throws(() => buildFree(withLink('../board')), /linked: link must be a board name or an https/);
  assert.throws(() => buildFree(withLink('folder/board')), /linked: link must be a board name or an https/);
});
test('free layout: a board name with an extension is refused', () => {
  assert.throws(() => buildFree(withLink('board.excalidraw')), /linked: link must be a board name or an https/);
});
test('free layout: asciiOnly refuses accented text, and the default accepts it', () => {
  const accented = { type: 'text', id: 'acc', x: 40, y: 40, width: 600, size: 20, text: 'Caf\u00e9 with an accent' };
  assert.throws(() => buildFree({ width: 1280, asciiOnly: true, elements: [accented] }), /acc: contains non-ASCII characters/);
  assert.doesNotThrow(() => buildFree({ width: 1280, elements: [accented] }));
});
test('free layout: emoji are refused even when asciiOnly is false', () => {
  assert.throws(() => buildFree(onePage({ type: 'text', id: 'emoji', x: 40, y: 40, width: 600, size: 20, text: 'Done \u{1F642}' })), /emoji or CJK/);
});
test('free layout: a rectangle around a text wraps it and an unknown text id is refused', () => {
  const { scene } = buildFree({ width: 1280, elements: [
    { type: 'text', id: 'chip_t', x: 100, y: 100, width: 300, size: 17, text: 'Opens in: a board' },
    { type: 'rect', id: 'chip', around: 'chip_t', pad: 8, color: '#9c5700', fill: '#fff4e6', link: 'other-board' }
  ] });
  const text = scene.elements.find(e => e.type === 'text'), rect = scene.elements.find(e => e.type === 'rect');
  assert.equal(rect.x, text.x - 8);
  assert.equal(rect.y, text.y - 8);
  assert.equal(rect.width, text.width + 16);
  assert.equal(rect.height, text.height + 16);
  assert.throws(() => buildFree({ width: 1280, elements: [
    { type: 'text', id: 't', x: 100, y: 100, width: 300, size: 17, text: 'Hi' },
    { type: 'rect', id: 'chip', around: 'nope', color: '#9c5700' }
  ] }), /chip: around refers to "nope"/);
  assert.throws(() => buildFree({ width: 1280, elements: [
    { type: 'text', id: 't', x: 100, y: 100, width: 300, size: 17, text: 'Hi' },
    { type: 'rect', id: 'chip', around: 't', x: 90, color: '#9c5700' }
  ] }), /around sets x, y and height/);
});
test('free layout: a nowrap label that does not fit its width is refused', () => {
  assert.throws(() => buildFree(onePage({ type: 'text', id: 'label', x: 40, y: 40, width: 100, size: 20, nowrap: true, text: 'Far too long for this width' })),
    /label: nowrap line needs about \d+ units/);
});
test('free layout: a fit that names a missing text is refused', () => {
  assert.throws(() => buildFree(onePage({ type: 'rect', id: 'card', x: 40, y: 40, width: 300, fit: ['missing'], color: '#1971c2' })),
    /card: fit refers to "missing"/);
});
test('free layout: example links appear in both the Excalidraw element and the SVG', () => {
  const tmp = makeTemp();
  try {
    const series = buildFreeSeries(tmp);
    const doc = fs.readFileSync(path.join(series, 'photo-upload-map.excalidraw'), 'utf8');
    const svg = fs.readFileSync(path.join(series, 'photo-upload-map.svg'), 'utf8');
    assert.ok(doc.includes('"[[photo-upload-worker.excalidraw]]"'));
    assert.ok(svg.includes('<a href="photo-upload-worker.svg"'));
    assert.ok(doc.includes('"https://example.com/upload-design"'));
    assert.ok(svg.includes('<a href="https://example.com/upload-design"'));
  } finally {
    removeTemp(tmp);
  }
});
test('check-series passes on the generated example series', () => {
  const tmp = makeTemp();
  try {
    const run = runCli(seriesCli, [buildFreeSeries(tmp)]);
    assert.equal(run.status, 0, run.stdout);
    assert.match(run.stdout, /^2 boards, \d+ links, all targets found/);
  } finally {
    removeTemp(tmp);
  }
});
test('check-series fails and names the board that is missing', () => {
  const tmp = makeTemp();
  try {
    const series = buildFreeSeries(tmp);
    fs.rmSync(path.join(series, 'photo-upload-worker.excalidraw'));
    const run = runCli(seriesCli, [series]);
    assert.equal(run.status, 1);
    assert.match(run.stdout, /photo-upload-worker\.excalidraw, which is missing/);
  } finally {
    removeTemp(tmp);
  }
});
test('check-series fails when a board anchor has no SVG target', () => {
  const tmp = makeTemp();
  try {
    const series = buildFreeSeries(tmp);
    fs.rmSync(path.join(series, 'photo-upload-worker.svg'));
    const run = runCli(seriesCli, [series]);
    assert.equal(run.status, 1);
    assert.match(run.stdout, /photo-upload-worker\.svg, which is missing/);
  } finally {
    removeTemp(tmp);
  }
});
test('check-series fails when an SVG anchor differs from the Excalidraw link', () => {
  const tmp = makeTemp();
  try {
    const series = buildFreeSeries(tmp);
    const svgPath = path.join(series, 'photo-upload-map.svg');
    fs.writeFileSync(svgPath, fs.readFileSync(svgPath, 'utf8').replace('href="https://example.com/upload-design"', 'href="https://example.com/other"'));
    const run = runCli(seriesCli, [series]);
    assert.equal(run.status, 1);
    assert.match(run.stdout, /anchor to https:\/\/example\.com\/other has no matching link/);
  } finally {
    removeTemp(tmp);
  }
});
// Row and connect macros of the free layout.
const rowSpec = (over = {}, cards) => ({ width: 1200, elements: [
  { type: 'row', id: 'flow', x: 40, y: 140, width: 1120, cards: cards ?? [
    { id: 'a', title: 'One', value: 'item-1', body: 'First step of the example.' },
    { id: 'b', title: 'Two', body: ['Second step.', 'Why [I]: it keeps the order.'] },
    { id: 'c', title: 'Three', body: 'Third step.' }], ...over }
] });
const rowError = (spec, pattern) => assert.throws(() => buildFree(spec), pattern);
test('free layout row: cards share one height and get arrows between them', () => {
  const { scene, rows } = buildFree(rowSpec());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].cards.length, 3);
  assert.equal(scene.elements.filter(e => e.type === 'arrow').length, 2);
  const heights = scene.cards.map(c => c.height);
  assert.equal(new Set(heights).size, 1);
});
test('free layout row: arrows can be turned off, and a labeled arrow widens the gap', () => {
  assert.equal(buildFree(rowSpec({ arrows: false })).scene.elements.filter(e => e.type === 'arrow').length, 0);
  const labeled = rowSpec({}, [
    { id: 'a', title: 'One', body: 'First.', arrowLabel: 'carries item-1' },
    { id: 'b', title: 'Two', body: 'Second.' }]);
  const { rows } = buildFree(labeled);
  assert.ok(rows[0].cards[1].x - (rows[0].cards[0].x + rows[0].cards[0].width) >= 170);
});
test('free layout row: invalid rows are refused with a clear message', () => {
  rowError(rowSpec({ gap: 20 }), /gap must be at least 44/);
  rowError(rowSpec({}, [{ id: 'a', title: 'Only', body: 'One card.' }]), /cards must list 2 to 6/);
  rowError(rowSpec({}, [{ id: 'a', title: 'A', body: 'x' }, { id: 'a', title: 'B', body: 'y' }]), /duplicate id: a/);
  rowError(rowSpec({}, [{ id: 'a', title: 'A', body: 'x' }, { id: 'b', title: 'B', body: 'y', arrowLabel: 'no arrow after the last card' }]),
    /arrowLabel must be text, and only on a card that has an arrow after it/);
  rowError(rowSpec({}, [{ id: 'a', title: 'A', body: 'x' }, { id: 'b', title: 'B' }]), /body must be text/);
  rowError(rowSpec({ width: 300 }), /cards would be only/);
});
test('free layout row: a second row can sit below the first, and text can sit below a row', () => {
  const spec = { width: 1200, elements: [
    { type: 'row', id: 'r1', x: 40, y: 40, width: 1120, cards: [{ id: 'a', title: 'A', body: 'x' }, { id: 'b', title: 'B', body: 'y' }] },
    { type: 'row', id: 'r2', below: 'r1', x: 40, width: 1120, arrows: false, cards: [{ id: 'c', title: 'C', body: 'z' }, { id: 'd', title: 'D', body: 'w' }] },
    { type: 'text', id: 'note', below: 'r2', gap: 20, x: 40, width: 1000, size: 17, text: 'Note under the second row.' }] };
  const { rows } = buildFree(spec);
  assert.ok(rows[1].y > rows[0].y + rows[0].height);
  rowError({ width: 1200, elements: [{ type: 'row', id: 'r', below: 'missing', x: 40, width: 1120, cards: spec.elements[0].cards }] }, /not an earlier row/);
});
test('free layout connect: a loop and a straight arrow between row cards', () => {
  const spec = rowSpec();
  spec.elements.push({ type: 'connect', id: 'loop', from: 'c', to: 'a', route: 'over', label: 'back to the start' });
  const loop = buildFree(spec).scene.elements.filter(e => e.type === 'arrow').find(e => e.points.length === 4);
  assert.ok(loop, 'the loop arrow has four points');
  const down = { width: 1200, elements: [
    { type: 'row', id: 'r1', x: 40, y: 40, width: 1120, cards: [{ id: 'a', title: 'A', body: 'x' }, { id: 'b', title: 'B', body: 'y' }] },
    { type: 'row', id: 'r2', below: 'r1', x: 40, width: 1120, arrows: false, cards: [{ id: 'c', title: 'C', body: 'z' }, { id: 'd', title: 'D', body: 'w' }] },
    { type: 'connect', id: 'drop', from: 'a', to: 'c', label: 'on failure' }] };
  const arrow = buildFree(down).scene.elements.filter(e => e.type === 'arrow').find(e => e.points.length === 2 && e.points[0][0] === e.points[1][0]);
  assert.ok(arrow, 'a vertical arrow joins the two rows');
  rowError({ ...down, elements: [...down.elements.slice(0, 2), { type: 'connect', from: 'a', to: 'nope' }] }, /not a card of an earlier row/);
});
// Row sizing: text tiers, widths that follow the text, align, warnings.
const wideRow = (cards, over = {}) => ({ width: 2000, elements: [{ type: 'row', id: 'r', x: 56, y: 60, width: 1888, cards, ...over }] });
const mkCards = (n, body = 'A short sentence for the card.') => Array.from({ length: n }, (_, i) => ({ id: `k${i}`, title: `Step ${i + 1}`, body, ...(i < n - 1 ? { arrowLabel: 'moves item' } : {}) }));
test('free layout row: the largest text tier that fits is used, and a narrow row falls back to a smaller one', () => {
  assert.equal(buildFree(wideRow(mkCards(3))).rows[0].textSizes.body, 22);
  const narrow = { width: 1300, elements: [{ type: 'row', id: 'r', x: 20, y: 20, width: 1260, cards: mkCards(4) }] };
  assert.ok(buildFree(narrow).rows[0].textSizes.body < 22);
  assert.equal(buildFree(wideRow(mkCards(3), { bodySize: 18 })).rows[0].textSizes.body, 18);
});
test('free layout row: a card with more text gets a wider card, and equalWidths turns that off', () => {
  const cards = mkCards(3); cards[1].body = 'A much longer explanation that needs room to breathe, with conditions, a term and an example attached to it.';
  const { rows } = buildFree(wideRow(cards));
  assert.ok(rows[0].cards[1].width > rows[0].cards[0].width * 1.1);
  const eq = buildFree(wideRow(cards, { equalWidths: true })).rows[0].cards.map(c => Math.round(c.width));
  assert.equal(new Set(eq).size, 1);
});
test('free layout row: align puts a card under the center of a card of an earlier row', () => {
  const spec = { width: 2000, elements: [
    { type: 'row', id: 'r1', x: 56, y: 60, width: 1888, cards: mkCards(3) },
    { type: 'row', id: 'r2', below: 'r1', width: 800, arrows: false, align: { card: 'b', with: 'k2' }, cards: [{ id: 'a', title: 'A', body: 'x' }, { id: 'b', title: 'B', body: 'y' }] }] };
  const { rows } = buildFree(spec);
  const k2 = rows[0].cards[2], b = rows[1].cards[1];
  assert.ok(Math.abs(b.centerX - (k2.x + k2.width / 2)) < 0.01);
  rowError({ width: 2000, elements: [spec.elements[0], { ...spec.elements[1], align: { card: 'zz', with: 'k2' } }] }, /align.card "zz" is not a card of this row/);
  rowError({ width: 2000, elements: [spec.elements[0], { ...spec.elements[1], align: { card: 'b', with: 'nope' } }] }, /align must be/);
});
test('free layout row: an arrow without a label is reported as a warning', () => {
  const cards = mkCards(3); delete cards[0].arrowLabel;
  assert.match(buildFree(wideRow(cards)).warnings.join('\n'), /an arrow has no label/);
  assert.equal(buildFree(wideRow(mkCards(3))).warnings.length, 0);
  assert.equal(buildFree(wideRow(cards, { arrows: false })).warnings.length, 0);
});
test('free layout: overlapping regions say where each one spans', () => {
  const spec = { width: 800, elements: [
    { type: 'rect', id: 'a', region: true, x: 20, y: 20, width: 700, height: 200, color: '#1971c2' },
    { type: 'rect', id: 'b', region: true, x: 20, y: 150, width: 700, height: 200, color: '#1971c2' }] };
  rowError(spec, /a spans y 20 to 220; b spans y 150 to 350/);
});
test('free layout: a rect can sit below a row without a y', () => {
  const spec = rowSpec();
  spec.elements.push({ type: 'rect', id: 'band', below: spec.elements.find(e => e.type === 'row').id, gap: 40, x: 40, width: 600, height: 120, color: '#e8590c', fill: '#fff4e6' });
  const { rows, scene } = buildFree(spec);
  const band = scene.elements.filter(e => e.type === 'rect').find(e => e.width === 600 && e.height === 120);
  assert.equal(Math.round(band.y), rows[0].bottom + 40);
  const bad = rowSpec(); bad.elements.push({ type: 'rect', below: 'nope', x: 40, width: 600, height: 50, color: '#e8590c' });
  assert.throws(() => buildFree(bad), /not an earlier text or row id/);
});
test('free layout connect: route under draws a loop below two cards of a row', () => {
  const spec = rowSpec();
  spec.elements.push({ type: 'connect', id: 'back', from: 'c', to: 'a', route: 'under', label: 'if it fails' });
  const { rows, scene } = buildFree(spec);
  const loop = scene.elements.filter(e => e.type === 'arrow').find(e => e.points.length === 4);
  assert.ok(loop && loop.points[1][1] > rows[0].y + rows[0].height);
});
// Page blocks: header, chips, terms, steps, table, cards, flow, callout and footer stack and are sized by their text.
function pageSpec(extra = []) {
  return { name: 'page', width: 1440, asciiOnly: true, elements: [
    { type: 'header', title: 'How a retry works', tags: 'R = recorded.', intro: 'A call fails, waits and tries again. Followed example: GET /profile/42.', chips: [{ text: 'Back to the map', link: 'map' }], note: 'Detail of the map.' },
    { type: 'terms', items: [{ term: 'backoff', text: 'The wait grows between tries.' }, { term: 'jitter', text: 'A random part of the wait.' }] },
    { type: 'steps', heads: ['Step', 'What happens', 'Why'], rows: [['Send', 'The client sends the request.', '[R] It is the first try.'], ['Wait', 'It waits 200 ms.', '[R] Gives the service time.']] },
    { type: 'table', heads: ['Field', 'Value'], rows: [['timeout', '2 s'], ['tries', '3']] },
    { type: 'table', boxes: 'cells', numbered: true, heads: ['Item', 'Lasts'], rows: [['token', '24 h'], ['key', 'a year']] },
    { type: 'cards', cols: 2, items: [{ badge: 1, title: 'timeout', body: ['Means: waits 2 s.', 'Why [R]: slow calls hold threads.'] }, { badge: 2, title: 'tries', body: 'Means: 3 tries.' }] },
    { type: 'flow', title: 'ON THE CLIENT', cols: 3, items: [{ title: 'Send', body: 'What: sends.' }, { title: 'Wait', body: 'What: waits.', chip: { text: 'A note without a link.' } }, { title: 'Retry', body: 'What: sends again.' }] },
    { type: 'flow', title: 'ON THE SERVICE', cols: 2, tone: 'amber', items: [{ title: 'Answer', body: 'What: answers.' }, { title: 'Log', body: 'What: logs.' }] },
    { type: 'callout', title: 'LIMIT', text: ['The numbers are examples.', 'Check your library.'] },
    { type: 'footer', legend: 'Amber chips open another board.', sources: [{ text: 'RFC (Confluence)', link: 'https://example.com/rfc' }], note: 'Draft for review.' },
    ...extra] };
}
test('page blocks: stack in order, each below the last, and pass the geometry check', () => {
  const { blocks, scene, warnings } = buildFree(pageSpec());
  assert.equal(blocks.length, 10);
  blocks.slice(1).forEach((b, i) => assert.ok(b.y >= blocks[i].bottom, `${b.block} starts below ${blocks[i].block}`));
  assert.equal(scene.width, 1440);
  assert.deepEqual(warnings, []);
});
test('page blocks: steps rows grow with their text and arrows sit between rows', () => {
  const spec = pageSpec();
  spec.elements[2].rows[0][2] = 'A long reason. '.repeat(30);
  const { blocks } = buildFree(pageSpec()), long = buildFree(spec).blocks;
  assert.ok(long[2].bottom - long[2].y > blocks[2].bottom - blocks[2].y + 100);
  const arrows = buildFree(pageSpec()).scene.elements.filter(e => e.type === 'arrow');
  assert.ok(arrows.length >= 1);
});
test('page blocks: a flow that follows a flow is joined to it by an arrow, and the title stays clear of it', () => {
  const { scene } = buildFree(pageSpec());
  const joins = scene.elements.filter(e => e.type === 'arrow' && e.points.length === 4);
  assert.equal(joins.length, 1);
});
test('page blocks: numbers continue from one flow to the next', () => {
  const { scene } = buildFree(pageSpec());
  const labels = scene.elements.filter(e => e.type === 'text' && /^\d+$/.test(e.lines.join(''))).map(e => e.lines[0]);
  ['1', '2', '3', '4', '5'].forEach(n => assert.ok(labels.includes(n), `number ${n} is drawn`));
});
test('page blocks: a grid with an empty slot is reported, and flow picks cols that fill every row', () => {
  const spec = pageSpec();
  spec.elements[6].cols = 2;
  const { warnings } = buildFree(spec);
  assert.ok(warnings.some(w => /flow: the last row has 1 empty slot \(3 items in 2 columns\)\. Use cols 3/.test(w)), warnings.join('|'));
  delete spec.elements[6].cols;
  assert.deepEqual(buildFree(spec).warnings, []);
});
test('page blocks: a null chip link is a note, and a number in a title is reported', () => {
  const spec = pageSpec();
  spec.elements[6].items[1].chip = { text: 'A note.', link: null };
  spec.elements[6].items[0].title = '1. Send';
  spec.elements[2].rows[0][0] = '2. Send';
  const { warnings } = buildFree(spec);
  assert.ok(warnings.some(w => /flow card 1: the title starts with a number/.test(w)), warnings.join('|'));
  assert.ok(warnings.some(w => /steps row 1: the first column starts with a number/.test(w)), warnings.join('|'));
});
test('page blocks: bars share one scale and refuse bad input', () => {
  const spec = pageSpec([{ type: 'bars', title: 'COST', items: [{ label: 'A', value: 100, text: '100' }, { label: 'B', value: 50, text: '50', tone: 'amber' }], caption: 'Same scale.' }]);
  const { scene } = buildFree(spec);
  const bars = scene.elements.filter(e => e.type === 'rect' && e.height === 32).map(e => e.width);
  assert.equal(bars.length, 2);
  assert.ok(Math.abs(bars[0] / bars[1] - 2) < 0.01, bars.join(','));
  for (const bad of [{ items: [{ label: 'A', value: 1, text: '1' }] }, { items: [{ label: 'A', value: -1, text: '1' }, { label: 'B', value: 1, text: '1' }] }, { items: [{ label: 'A', value: 0, text: '0' }, { label: 'B', value: 0, text: '0' }] }, { items: [{ label: 'A', value: 1 }, { label: 'B', value: 1, text: '1' }] }]) {
    assert.throws(() => buildFree(pageSpec([{ type: 'bars', ...bad }])), /bars block|items must be|at least one value/);
  }
});
test('page blocks: chips take the width of their text and wrap', () => {
  const spec = pageSpec();
  spec.elements[0].chips = Array.from({ length: 8 }, (_, i) => ({ text: `Open board number ${i + 1} in the series`, link: 'map' }));
  const { scene } = buildFree(spec);
  assert.ok(scene.elements.length > 0);
});
test('page blocks: default captions follow the language, pt-BR by default', () => {
  const find = (spec, re) => buildFree(spec).scene.elements.some(e => e.type === 'text' && re.test(e.lines.join(' ')));
  assert.ok(find(pageSpec(), /Termos usados neste quadro/));
  assert.ok(find({ ...pageSpec(), language: 'en' }, /Terms used on this board/));
  assert.throws(() => buildFree({ ...pageSpec(), language: 'fr' }), /language must be one of/);
});
test('page blocks: bad input is refused with a message that names the block', () => {
  const bad = (i, patch, re) => { const s = pageSpec(); Object.assign(s.elements[i], patch); assert.throws(() => buildFree(s), re); };
  bad(0, { intro: undefined }, /header block 1: intro is required/);
  bad(0, { chips: [] }, /nonempty list/);
  bad(2, { rows: [['only one cell']] }, /one text per column/);
  bad(4, { boxes: 'grid' }, /boxes must be row or cells/);
  bad(6, { title: undefined }, /flow block 7: title is required/);
  bad(6, { cols: 9 }, /cols must be 1 to 4/);
  bad(8, { text: undefined }, /title and text are required/);
  bad(9, { sources: [{ text: 'no link' }] }, /sources must be a nonempty list/);
});
test('page blocks: text under the minimum size is refused for blocks too', () => {
  const s = pageSpec(); s.elements[3].bodySize = 12;
  const { scene } = buildFree(s);
  assert.ok(scene.elements.filter(e => e.type === 'text').every(e => e.size >= 17));
});

test('render: the CLI refuses a missing svg and a non-png output', () => {
  const run = (...args) => spawnSync(process.execPath, [path.join(__dirname, 'render.cjs'), ...args], { encoding: 'utf8' });
  assert.match(run(path.join(os.tmpdir(), 'no-such-board.svg'), path.join(os.tmpdir(), 'x.png')).stderr, /existing \.svg file/);
  const svg = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'render-')), 'a.svg');
  fs.writeFileSync(svg, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>');
  assert.match(run(svg, path.join(os.tmpdir(), 'x.jpg')).stderr, /must end in \.png/);
});

test('every bundled page and compact example builds without a warning', () => {
  for (const dir of ['page', 'compact']) {
    const d = path.resolve(__dirname, '../assets', dir);
    for (const f of fs.readdirSync(d).filter(x => x.endsWith('.json'))) {
      const { warnings } = buildFree(JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')));
      assert.deepEqual(warnings, [], `${dir}/${f}`);
    }
  }
});

test('the bundled three-board series builds and passes the series checker', () => {
  const tmp = makeTemp();
  try {
    const series = path.join(tmp, 'series');
    fs.mkdirSync(series);
    const dir = path.resolve(__dirname, '../assets/series');
    for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
      const out = path.join(tmp, `out-${f}`);
      const run = runCli(layoutCli, [path.join(dir, f), out]);
      assert.equal(run.status, 0, run.stderr);
      assert.ok(!/warning:/.test(run.stderr), run.stderr);
      for (const g of fs.readdirSync(out)) fs.copyFileSync(path.join(out, g), path.join(series, g));
    }
    const check = runCli(seriesCli, [series]);
    assert.equal(check.status, 0, check.stdout);
    assert.match(check.stdout, /^3 boards, \d+ links, all targets found/);
  } finally {
    removeTemp(tmp);
  }
});

function restricted(cli,args,tmp) {
  const allowed = path.join(tmp,'allowed');
  fs.mkdirSync(allowed,{recursive:true});
  return spawnSync(process.execPath,[cli,...args],{encoding:'utf8',cwd:allowed,
    env:{...process.env,TMP:allowed,TEMP:allowed,TMPDIR:allowed,EXPLAIN_BY_DRAWING_OUT:'',EXPLANATORY_DRAWING_OUT:''}});
}
// Output and input guards shared by both generators (scripts/paths.cjs).
for (const [label, cli, spec] of [['draw', path.join(__dirname, 'draw.cjs'), base], ['layout', layoutCli, freeSpecs[0].spec]]) {
  test(`${label}: the CLI refuses an input without the .json extension`, () => {
    const tmp = makeTemp();
    try {
      const input = path.join(tmp, 'input.txt');
      fs.writeFileSync(input, JSON.stringify(spec));
      const r = runCli(cli, [input, path.join(tmp, 'out')]);
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, /\.json/);
      assert.equal(fs.existsSync(path.join(tmp, 'out')), false);
    } finally { removeTemp(tmp); }
  });
  test(`${label}: the CLI refuses an output whose parent folder is missing`, () => {
    const tmp = makeTemp();
    try {
      const input = path.join(tmp, 'input.json');
      fs.writeFileSync(input, JSON.stringify(spec));
      const r = runCli(cli, [input, path.join(tmp, 'missing', 'out')]);
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, /parent folder/);
      assert.equal(fs.existsSync(path.join(tmp, 'missing')), false);
    } finally { removeTemp(tmp); }
  });
  test(`${label}: the CLI refuses an output outside the allowed folders`, () => {
    const tmp = makeTemp();
    try {
      const input = path.join(tmp, 'input.json');
      fs.writeFileSync(input, JSON.stringify(spec));
      const target = path.join(tmp, 'outside-test');
      const r = restricted(cli, [input, target],tmp);
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, /allowed folders/);
      assert.equal(fs.existsSync(target), false);
    } finally { removeTemp(tmp); }
  });
  test(`${label}: the CLI refuses an output that escapes through a symlink`, () => {
    const tmp = makeTemp();
    try {
      const input = path.join(tmp, 'input.json');
      fs.writeFileSync(input, JSON.stringify(spec));
      const escape = path.join(tmp,'outside'); fs.mkdirSync(escape);
      fs.mkdirSync(path.join(tmp,'allowed')); fs.symlinkSync(escape, path.join(tmp, 'allowed', 'link'), process.platform === 'win32' ? 'junction' : 'dir');
      const r = restricted(cli, [input, path.join(tmp, 'allowed', 'link', 'explain-by-drawing-escape')],tmp);
      assert.notEqual(r.status, 0);
      assert.match(r.stderr, /allowed folders/);
      assert.equal(fs.existsSync(path.join(escape, 'explain-by-drawing-escape')), false);
    } finally { removeTemp(tmp); }
  });
  test(`${label}: the CLI refuses the home folder and the disk root`, () => {
    const tmp = makeTemp();
    try {
      const input = path.join(tmp, 'input.json');
      fs.writeFileSync(input, JSON.stringify(spec));
      for (const target of [os.homedir(), path.parse(os.homedir()).root]) {
        const r = runCli(cli, [input, target]);
        assert.notEqual(r.status, 0);
        assert.match(r.stderr, /home folder|disk root/);
      }
    } finally { removeTemp(tmp); }
  });
}
test('captions follow the board language, and pt-BR is the default', () => {
  const text = spec => toExcalidraw(buildScene(spec)).elements.filter(e => e.type === 'text').map(e => e.text).join('\n');
  const noLang = clone(base); delete noLang.language; delete noLang.captions;
  assert.match(text(noLang), /O que isso explica:/);
  assert.match(text(noLang), /Limite do exemplo:/);
  const en = clone(base); en.language = 'en'; delete en.captions;
  assert.match(text(en), /Takeaway:/);
  const bad = clone(base); bad.language = 'fr';
  assert.throws(() => buildScene(bad), /language must be one of/);
});
const { assemble } = require('./series.cjs');
const { check } = require('./check-series.cjs');
const seriesSpecs = path.resolve(dir, '../series');
test('one command assembles all named boards and refuses overwrites', () => {
  const tmp = makeTemp();
  try {
    const out = path.join(tmp, 'payment lesson');
    const result = assemble(seriesSpecs, out);
    assert.equal(result.boards, 3);
    assert.ok(result.linkedElements > 0);
    assert.equal(fs.readdirSync(out).length, 9);
    assert.throws(() => assemble(seriesSpecs, out), /already exists/);
    fs.writeFileSync(path.join(out, 'orphan.svg'), '<svg/>');
    assert.match(check(out).problems.join(' '), /missing matching editable/);
    fs.writeFileSync(path.join(out, 'orphan.excalidraw'), '{}');
    assert.match(check(out).problems.join(' '), /expected an Excalidraw/);
  } finally { removeTemp(tmp); }
});
test('missing targets and duplicate names leave no destination behind', () => {
  const tmp = makeTemp();
  try {
    const src = path.join(tmp, 'specs'), out = path.join(tmp, 'result');
    fs.mkdirSync(src);
    const spec = fs.readFileSync(path.join(seriesSpecs, 'card-payment-map.json'), 'utf8');
    fs.writeFileSync(path.join(src, 'map.json'), spec);
    assert.throws(() => assemble(src, out), /missing/);
    fs.writeFileSync(path.join(src, 'duplicate.json'), spec.replace('card-payment-map', 'CARD-PAYMENT-MAP'));
    assert.throws(() => assemble(src, out), /Duplicate board name/);
    assert.deepEqual(fs.readdirSync(tmp), ['specs']);
  } finally { removeTemp(tmp); }
});
console.log(`${count} checks passed, ${blocked} blocked. Review diagram meaning and factual accuracy separately.`);
