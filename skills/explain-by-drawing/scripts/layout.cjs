#!/usr/bin/env node
'use strict';
// Free-layout generator: a JSON spec with explicit coordinates. Wraps text, checks the geometry and writes the same outputs as draw.cjs.
// Node.js 18+, standard library only. Usage: node layout.cjs spec.json new-output-directory
const fs = require('node:fs');
const path = require('node:path');
const { wrap, checkScene, toSVG, toExcalidraw } = require('./draw.cjs');
const paths = require('./paths.cjs');
const { expandBlocks } = require('./blocks.cjs');

const INK = '#243447', MIN_TEXT = 17, DEFAULT_PAD = 16, TOL = 0.1, BOTTOM_MARGIN = 40;
const NAME = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const HTTPS = /^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]+)?([\/?#][A-Za-z0-9._~%!$&'()*+,;=:@\/?#-]*)?$/;
const HEX = /^#[0-9a-f]{6}$/i;
const ASCII = /^[\x20-\x7e\n]*$/;
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u;
const WIDE = /[\p{Extended_Pictographic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

function need(ok, message) { if (!ok) throw new Error(message); }
const isText = v => typeof v === 'string' && v.trim() !== '';
const isBoardName = v => typeof v === 'string' && NAME.test(v);
const isUrl = v => typeof v === 'string' && HTTPS.test(v);
const isLink = v => isBoardName(v) || isUrl(v);
const isPoint = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const bottom = b => b.y + b.height;
const inside = (a, b) => a.x >= b.x - TOL && a.y >= b.y - TOL && a.x + a.width <= b.x + b.width + TOL && a.y + a.height <= b.y + b.height + TOL;
const meets = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
const escapeAttr = s => s.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

function checkPlain(value, asciiOnly) {
  need(!CONTROL.test(value), 'contains a control character.');
  need(!WIDE.test(value), 'contains emoji or CJK characters, which this generator does not measure. Lay out the board by hand and check the font.');
  need(!asciiOnly || ASCII.test(value), 'contains non-ASCII characters, and asciiOnly is true.');
}

// Row macro: a row of cards with arrows between them, expanded into plain text, rect and arrow elements.
// The caller gives the row position and width and the card contents; the generator computes the
// card width, every text position, the shared card height and the arrows.
const ROW_MIN_GAP = 44, ROW_CARDS = [2, 6], LINE = 1.35;
// Text sizes for a row, largest first. The largest tier whose cards keep about 15 characters per line is used.
const ROW_TIERS = [
  { title: 26, value: 28, body: 22, label: 18 },
  { title: 24, value: 26, body: 20, label: 18 },
  { title: 22, value: 24, body: 18, label: 17 }
];
// Connector between two row cards. Routes: "auto" (straight, vertical or horizontal), "over" (up and across, for a retry loop).
function connectCards(e, geom, minText, index, boardWidth) {
  const tag = e.id || `connect ${index + 1}`;
  try {
    const a = geom.get(e.from), b = geom.get(e.to);
    need(a, `from refers to "${e.from}", which is not a card of an earlier row.`);
    need(b, `to refers to "${e.to}", which is not a card of an earlier row.`);
    const color = e.color ?? '#5c677d';
    need(HEX.test(color), 'color must be a hex value.');
    const route = e.route ?? 'auto';
    need(['auto', 'over', 'under'].includes(route), 'route must be auto, over or under.');
    const M = 12, overlap = (p0, p1, q0, q1) => [Math.max(p0, q0), Math.min(p1, q1)];
    let points, label;
    const size = Math.max(e.labelSize ?? 17, minText);
    if (route === 'under') {
      const base = Math.max(a.y + a.height, b.y + b.height), drop = e.lift ?? 36;
      const ax = a.x + a.width / 2, bx = b.x + b.width / 2;
      need(ax !== bx, 'a loop needs two different cards.');
      points = [[ax, a.y + a.height + M], [ax, base + drop], [bx, base + drop], [bx, b.y + b.height + M]];
      if (e.label !== undefined) {
        const w = Math.max(Math.abs(ax - bx), 200);
        label = { x: Math.min(ax, bx), y: base + drop + 8, width: w };
      }
    } else if (route === 'over') {
      const top = Math.min(a.y, b.y), lift = e.lift ?? 36;
      const ax = a.x + a.width / 2, bx = b.x + b.width / 2;
      need(ax !== bx, 'a loop needs two different cards.');
      points = [[ax, a.y - M], [ax, top - lift], [bx, top - lift], [bx, b.y - M]];
      if (e.label !== undefined) {
        const w = Math.max(Math.abs(ax - bx), 200), lines = wrap(e.label, w, size, 4).length;
        label = { x: Math.min(ax, bx), y: top - lift - 8 - lines * size * LINE, width: w };
      }
    } else {
      const [x0, x1] = overlap(a.x, a.x + a.width, b.x, b.x + b.width);
      const [y0, y1] = overlap(a.y, a.y + a.height, b.y, b.y + b.height);
      if (x1 - x0 >= 24) {
        const x = (x0 + x1) / 2, down = b.y > a.y;
        points = down ? [[x, a.y + a.height + M], [x, b.y - M]] : [[x, a.y - M], [x, b.y + b.height + M]];
        if (e.label !== undefined) {
          const natural = Math.min(e.labelWidth ?? 240, Math.max(...e.label.split('\n').map(l => [...l].length)) * size * 0.65 + 8);
          const room = boardWidth - 40 - (x + 14);
          const w = Math.ceil(natural), left = room < w;
          label = { x: left ? x - 14 - w : x + 14, y: (points[0][1] + points[1][1]) / 2 - size * LINE / 2, width: w };
        }
      } else {
        need(y1 - y0 >= 24, 'the two cards do not share a column or a row. Use route "over" or draw the arrow yourself.');
        const y = (y0 + y1) / 2, right = b.x > a.x;
        points = right ? [[a.x + a.width + M, y], [b.x - M, y]] : [[a.x - M, y], [b.x + b.width + M, y]];
        if (e.label !== undefined) {
          const dx = Math.abs(points[1][0] - points[0][0]);
          need(dx >= 100, `a label on a horizontal arrow needs about 100 units between the cards, and these have ${Math.round(dx)}. Widen the gap of the row or remove the label.`);
          label = { x: Math.min(points[0][0], points[1][0]), y: y - 8 - size * LINE, width: dx };
        }
      }
    }
    const res = [{ type: 'arrow', id: e.id, points, color }];
    if (label) res.push({ type: 'text', id: e.id ? `${e.id}_label` : undefined, x: label.x, y: label.y, width: label.width, size, color, text: e.label, maxLines: 4 });
    return res;
  } catch (err) { throw new Error(`${tag}: ${err.message}`); }
}

function expandRows(elements, minText, boardWidth) {
  const out = [], boxes = new Map(), ids = new Set(), report = [], geom = new Map(), warnings = [];
  elements.forEach((e, i) => {
    if (e && typeof e === 'object' && e.type === 'connect') { out.push(...connectCards(e, geom, minText, i, boardWidth)); return; }
    if (!e || typeof e !== 'object' || e.type !== 'row') { out.push(e); return; }
    const tag = e.id || `row ${i + 1}`;
    try {
      need(isText(e.id), 'id is required on a row.');
      need(!ids.has(e.id), `duplicate id: ${e.id} is used more than once.`);
      ids.add(e.id);
      if (e.below !== undefined) {
        need(e.y === undefined, 'use y or below, not both.');
        const ref = boxes.get(e.below);
        need(ref, `below refers to "${e.below}", which is not an earlier row.`);
        need(e.rowGap === undefined || (Number.isFinite(e.rowGap) && e.rowGap >= 0), 'rowGap must be zero or more.');
        e = { ...e, y: ref.y + ref.height + (e.rowGap ?? 70) };
      }
      need((Number.isFinite(e.x) || e.align !== undefined) && Number.isFinite(e.y), 'x and y are required (x may be replaced by align, and y by below).');
      need(e.align === undefined || (e.align && geom.has(e.align.with) && isText(e.align.card)), 'align must be {"card": "<card of this row>", "with": "<card of an earlier row>"}.');
      need(Number.isFinite(e.width) && e.width > 0, 'width must be a positive number.');
      need(Array.isArray(e.cards) && e.cards.length >= ROW_CARDS[0] && e.cards.length <= ROW_CARDS[1],
        `cards must list ${ROW_CARDS[0]} to ${ROW_CARDS[1]} cards.`);
      const n = e.cards.length;
      const parts = e.cards.map((c, k) => {
        const ctag = (c && c.id) || `${tag} card ${k + 1}`;
        try {
          need(c && typeof c === 'object' && isText(c.id), 'each card needs an id.');
          need(!ids.has(c.id), `duplicate id: ${c.id} is used more than once.`);
          ids.add(c.id);
          need(isText(c.title), 'title must be nonempty text.');
          const paras = Array.isArray(c.body) ? c.body : [c.body];
          need(paras.length > 0 && paras.every(isText), 'body must be text or a list of texts.');
          need(c.value === undefined || isText(c.value), 'value must be nonempty text.');
          need(c.color === undefined || HEX.test(c.color), 'color must be a hex value.');
          need(c.fill === undefined || HEX.test(c.fill), 'fill must be a hex value.');
          need(c.link === undefined || isLink(c.link), 'link must be a board name or an https:// address.');
          need(c.chip === undefined || (isText(c.chip.text) && isLink(c.chip.link)), 'chip needs text and a link.');
          need(c.arrowLabel === undefined || (k < n - 1 && isText(c.arrowLabel)), 'arrowLabel must be text, and only on a card that has an arrow after it.');
          return { c, ctag, paras, color: c.color ?? e.color ?? '#1971c2' };
        } catch (err) { throw new Error(`${ctag}: ${err.message}`); }
      });
      const labeled = e.cards.slice(0, -1).some(c => c && c.arrowLabel !== undefined);
      const gap = e.gap ?? (labeled ? 170 : 90);
      need(Number.isFinite(gap) && gap >= ROW_MIN_GAP, `gap must be at least ${ROW_MIN_GAP}, so every arrow stays visible.`);
      const pad = e.pad ?? 14;
      need(Number.isFinite(pad) && pad >= 0, 'pad must be zero or more.');
      const arrowColor = e.arrows === false ? null : (e.arrows ?? '#5c677d');
      need(arrowColor === null || HEX.test(arrowColor), 'arrows must be false or a hex color.');
      if (arrowColor && e.cards.slice(0, -1).some(c => c && c.arrowLabel === undefined)) {
        warnings.push(`${e.id}: an arrow has no label. Name what moves or what is done (arrowLabel), or set arrows to false.`);
      }
      const avail = e.width - gap * (n - 1);
      // Text sizes: the largest tier whose cards still hold about 15 characters per line.
      const explicit = ['titleSize', 'valueSize', 'bodySize', 'labelSize'].some(k => e[k] !== undefined);
      const valueFloors = t => parts.reduce((sum, p) => sum + (p.c.value ? Math.min(0.3 * avail, [...p.c.value].length * t.value * 0.65 + 2 * pad + 6) : 0), 0);
      const tier = explicit ? ROW_TIERS[ROW_TIERS.length - 1]
        : (ROW_TIERS.find(t => avail / n - 2 * pad >= 15 * t.body * 0.65 && valueFloors(t) <= avail * 0.97) ?? ROW_TIERS[ROW_TIERS.length - 1]);
      const sizes = {
        title: Math.max(e.titleSize ?? tier.title, minText), value: Math.max(e.valueSize ?? tier.value, minText),
        body: Math.max(e.bodySize ?? tier.body, minText), label: Math.max(e.labelSize ?? tier.label, minText)
      };
      // Heights come from the same measurement the generator uses for text.
      const makeStack = (p, inner) => {
        const items = [];
        const add = (key, text, size, color, gapBefore, extra = {}) => {
          let lines;
          try { lines = wrap(text, extra.chip ? inner - 16 : inner, size, extra.maxLines ?? 30); }
          catch (err) { throw new Error(`card ${p.c.id}, ${key === 't' ? 'title' : key === 'v' ? 'value' : key === 'chip' ? 'chip' : 'body'}: ${err.message} The card is ${Math.round(inner)} units wide inside; shorten the text, widen the board, or remove equalWidths.`); }
          items.push({ key, text, size, color, gapBefore, h: lines.length * size * LINE, ...extra });
        };
        add('t', p.c.title, sizes.title, p.color, 0, { maxLines: 3 });
        if (p.c.value !== undefined) add('v', p.c.value, sizes.value, p.color, 8, { maxLines: 4 });
        p.paras.forEach((t, j) => add(`b${j}`, t, sizes.body, INK, 10));
        if (p.c.chip) add('chip', p.c.chip.text, sizes.body, '#9c5700', 14, { chip: true, link: p.c.chip.link, maxLines: 3 });
        return items;
      };
      const stackHeight = items => items.reduce((sum, it) => sum + it.gapBefore + it.h, 0);
      // Widths follow the text: each card gets the width that brings every card to about the same height.
      // A card never drops below 70% of an equal share, so a short card is not squeezed into a column of broken words.
      const minW = Math.max(120 + 2 * pad, Math.min(0.7 * avail / n, 0.45 * avail));
      let widths = Array(n).fill(avail / n);
      if (!e.equalWidths) {
        for (let iter = 0; iter < 16; iter++) {
          const areas = parts.map((p, k) => {
            let h;
            try { h = stackHeight(makeStack(p, widths[k] - 2 * pad)); } catch { h = 1e4; }
            return h * widths[k];
          });
          const total = areas.reduce((x, y) => x + y, 0);
          let next = widths.map((w, k) => 0.5 * w + 0.5 * (avail * areas[k] / total));
          next = next.map(w => Math.min(0.45 * avail, Math.max(minW, w)));
          const sum = next.reduce((x, y) => x + y, 0);
          widths = next.map(w => w * avail / sum);
        }
      }
      // A followed value stays on one line when it can (up to 30% of the row), so short values are not broken.
      const floor = parts.map(p => Math.max(minW, p.c.value ? Math.min(0.3 * avail, [...p.c.value].length * sizes.value * 0.65 + 2 * pad + 6) : 0));
      const pinned = new Set();
      const floorsFit = floor.reduce((x, y) => x + y, 0) <= avail * 0.97;
      if (!floorsFit && parts.some((p, k) => p.c.value && widths[k] < floor[k])) {
        warnings.push(`${e.id}: a followed value is broken over two lines because the row is too narrow for all values on one line. Widen the board or shorten the values.`);
      }
      for (let pass = 0; floorsFit && pass < n; pass++) {
        const before = pinned.size;
        widths.forEach((w, k) => { if (!pinned.has(k) && w < floor[k]) pinned.add(k); });
        if (pinned.size === before) break;
        const fixed = [...pinned].reduce((sum, k) => sum + floor[k], 0);
        const freeIdx = widths.map((_, k) => k).filter(k => !pinned.has(k));
        if (!freeIdx.length) break;
        const freeSum = freeIdx.reduce((sum, k) => sum + widths[k], 0);
        const base = widths.slice();
        widths = base.map((w, k) => (pinned.has(k) ? floor[k] : (avail - fixed) * base[k] / freeSum));
      }
      let xs = widths.map((_, k) => (e.x ?? 0) + widths.slice(0, k).reduce((x, y) => x + y, 0) + k * gap);
      if (e.align !== undefined) {
        const at = parts.findIndex(p => p.c.id === e.align.card);
        need(at >= 0, `align.card "${e.align.card}" is not a card of this row.`);
        const target = geom.get(e.align.with);
        const dx = target.x + target.width / 2 - (xs[at] + widths[at] / 2);
        xs = xs.map(x => x + dx);
      }
      const innerOf = k => widths[k] - 2 * pad;
      need(Math.min(...widths) - 2 * pad >= 120, `cards would be only ${Math.floor(Math.min(...widths) - 2 * pad)} units wide inside. Use fewer cards, a smaller gap or a wider row.`);
      const stacks = parts.map((p, k) => makeStack(p, innerOf(k)));
      const contentH = stacks.map(items => items.reduce((s, it) => s + it.gapBefore + it.h, 0));
      const chipExtra = Math.max(...stacks.map(items => (items.some(it => it.chip) ? 8 : 0)));
      const H = Math.max(...contentH) + 2 * pad + chipExtra;
      parts.forEach((p, k) => {
        const x = xs[k], cw = widths[k], inner = innerOf(k);
        geom.set(p.c.id, { x, y: e.y, width: cw, height: H });
        out.push({ type: 'rect', id: p.c.id, x, y: e.y, width: cw, height: H, color: p.color, fill: p.c.fill ?? '#ffffff', link: p.c.link });
        let y = e.y + pad;
        stacks[k].forEach(it => {
          y += it.gapBefore;
          const el = { type: 'text', id: `${p.c.id}_${it.key}`, x: x + pad, y, width: inner, size: it.size, color: it.color, text: it.text };
          if (it.maxLines) el.maxLines = it.maxLines;
          if (it.chip) {
            el.link = it.link;
            out.push(el);
            out.push({ type: 'rect', id: `${p.c.id}_chip_box`, around: el.id, pad: 8, width: inner, color: '#9c5700', fill: '#fff4e6', link: it.link });
            el.x += 8; el.width = inner - 16;
          } else out.push(el);
          y += it.h;
        });
        if (arrowColor && k < n - 1) {
          const ay = e.y + H / 2, ax = x + cw + 12;
          out.push({ type: 'arrow', id: `${e.id}_a${k + 1}`, points: [[ax, ay], [x + cw + gap - 12, ay]], color: arrowColor });
          if (p.c.arrowLabel !== undefined) {
            out.push({ type: 'text', id: `${e.id}_l${k + 1}`, x: x + cw + 8, y: ay - 8 - Math.ceil(wrap(p.c.arrowLabel, gap - 16, sizes.label, 4).length) * sizes.label * LINE,
              width: gap - 16, size: sizes.label, color: arrowColor, text: p.c.arrowLabel, maxLines: 4 });
          }
        }
      });
      boxes.set(e.id, { x: xs[0], y: e.y, width: xs[n - 1] + widths[n - 1] - xs[0], height: H });
      report.push({ id: e.id, x: xs[0], y: e.y, width: xs[n - 1] + widths[n - 1] - xs[0], height: H, bottom: Math.round(e.y + H),
        cards: parts.map((p, k) => ({ id: p.c.id, x: xs[k], width: widths[k], centerX: xs[k] + widths[k] / 2 })), textSizes: sizes });
    } catch (err) { throw new Error(`${tag}: ${err.message}`); }
  });
  return { elements: out, boxes, report, warnings };
}

function build(spec) {
  need(spec && typeof spec === 'object' && !Array.isArray(spec), 'The input must be a JSON object.');
  need(Number.isInteger(spec.width) && spec.width >= 600 && spec.width <= 2000, 'width must be an integer from 600 to 2000.');
  need(Array.isArray(spec.elements) && spec.elements.length > 0, 'elements must be a nonempty list.');
  need(spec.name === undefined || isBoardName(spec.name), 'name must use only letters, digits, hyphen and underscore, and start with a letter or digit.');
  const minText = spec.minTextSize ?? MIN_TEXT;
  need(Number.isFinite(minText) && minText > 0, 'minTextSize must be a positive number.');
  const asciiOnly = spec.asciiOnly ?? false;
  need(typeof asciiOnly === 'boolean', 'asciiOnly must be true or false.');
  if (spec.title !== undefined) {
    need(isText(spec.title), 'title must be nonempty text.');
    try { checkPlain(spec.title, asciiOnly); } catch (err) { throw new Error(`title: ${err.message}`); }
  }

  const paged = expandBlocks(spec.elements, { width: spec.width, top: spec.top, minTextSize: minText, language: spec.language });
  const expanded = expandRows(paged.elements, minText, spec.width);
  const boxes = new Map(expanded.boxes), texts = [], rects = [], arrows = [], seen = new Set(expanded.boxes.keys());
  expanded.elements.forEach((e, i) => {
    const tag = (e && e.id) || `element ${i + 1}`;
    try {
      need(e && typeof e === 'object' && !Array.isArray(e), 'each element must be an object.');
      need(['rect', 'text', 'arrow'].includes(e.type), 'type must be rect, text, arrow, row, connect or a page block (header, chips, terms, steps, table, cards, flow, bars, callout, footer).');
      if (e.id !== undefined) {
        need(isText(e.id), 'id must be nonempty text.');
        need(!seen.has(e.id), `duplicate id: ${e.id} is used more than once.`);
        seen.add(e.id);
      }
      if (e.type === 'text') {
        need(isText(e.text), 'text must be nonempty text.');
        const value = e.text.replace(/\r\n?/g, '\n');
        checkPlain(value, asciiOnly);
        need(Number.isFinite(e.size), 'size must be a number.');
        need(e.size >= minText, `size ${e.size} is below the minimum ${minText}.`);
        need(Number.isFinite(e.width) && e.width > 0, 'width must be a positive number.');
        need(e.maxLines === undefined || (Number.isInteger(e.maxLines) && e.maxLines > 0), 'maxLines must be a positive integer.');
        const lines = e.nowrap ? value.split('\n') : wrap(value, e.width, e.size, e.maxLines ?? 30);
        if (e.nowrap) {
          const needed = Math.max(...lines.map(l => [...l].length)) * e.size * 0.65;
          need(needed <= e.width, `nowrap line needs about ${Math.ceil(needed)} units, but width is ${e.width}. Widen it or remove nowrap.`);
        }
        need(e.below === undefined || e.y === undefined, 'use y or below, not both.');
        let y = e.y;
        if (e.below !== undefined) {
          const ref = boxes.get(e.below);
          need(ref, `below refers to "${e.below}", which is not an earlier text id.`);
          need(e.gap === undefined || (Number.isFinite(e.gap) && e.gap >= 0), 'gap must be zero or more.');
          y = bottom(ref) + (e.gap ?? 10);
        }
        need(Number.isFinite(e.x) && Number.isFinite(y), 'x and y are required (or use below).');
        need(e.color === undefined || HEX.test(e.color), 'color must be a hex value like #243447.');
        need(e.link === undefined || isLink(e.link), 'link must be a board name or an https:// address.');
        const box = { x: e.x, y, width: e.width, height: lines.length * e.size * 1.35 };
        if (e.id !== undefined) boxes.set(e.id, box);
        texts.push({ tag, box, lines, size: e.size, color: e.color ?? INK, link: e.link });
      } else if (e.type === 'rect') {
        need(HEX.test(e.color ?? ''), 'color must be a hex value like #1971c2.');
        const fill = e.fill ?? '#ffffff';
        need(HEX.test(fill), 'fill must be a hex value.');
        const pad = e.pad ?? DEFAULT_PAD;
        need(Number.isFinite(pad) && pad >= 0, 'pad must be zero or more.');
        need(e.region === undefined || typeof e.region === 'boolean', 'region must be true or false.');
        need(e.group === undefined || isText(e.group), 'group must be nonempty text.');
        need(e.link === undefined || isLink(e.link), 'link must be a board name or an https:// address.');
        const r = { tag, region: e.region === true, color: e.color, fill, pad, group: e.group, link: e.link };
        if (e.around !== undefined) {
          need(e.x === undefined && e.y === undefined && e.height === undefined && e.fit === undefined,
            'around sets x, y and height. Remove x, y, height and fit.');
          need(isText(e.around), 'around must be a text id.');
          need(e.width === undefined || (Number.isFinite(e.width) && e.width > 0), 'width must be a positive number.');
          r.around = e.around;
          r.width = e.width;
        } else {
          if (e.below !== undefined) {
            need(e.y === undefined, 'use y or below, not both.');
            const ref = boxes.get(e.below);
            need(ref, `below refers to "${e.below}", which is not an earlier text or row id.`);
            need(e.gap === undefined || (Number.isFinite(e.gap) && e.gap >= 0), 'gap must be zero or more.');
            e = { ...e, y: bottom(ref) + (e.gap ?? 40) };
          }
          need(Number.isFinite(e.x) && Number.isFinite(e.y), 'x and y are required (or use below).');
          need(Number.isFinite(e.width) && e.width > 0, 'width must be a positive number.');
          if (e.fit !== undefined) {
            need(e.height === undefined, 'use height or fit, not both.');
            need(Array.isArray(e.fit) && e.fit.length > 0 && e.fit.every(isText), 'fit must be a nonempty list of text ids.');
            r.fit = e.fit;
            r.box = { x: e.x, y: e.y, width: e.width, height: 0 };
          } else {
            need(Number.isFinite(e.height) && e.height > 0, 'height must be a positive number, or give fit.');
            r.box = { x: e.x, y: e.y, width: e.width, height: e.height };
          }
        }
        rects.push(r);
      } else {
        need(Array.isArray(e.points) && e.points.length >= 2 && e.points.every(isPoint), 'points must be two or more [x, y] pairs.');
        for (let k = 1; k < e.points.length; k++) {
          const [a, b] = [e.points[k - 1], e.points[k]];
          need(a[0] === b[0] || a[1] === b[1], `segment ${k} from (${a}) to (${b}) is not horizontal or vertical.`);
          need(a[0] !== b[0] || a[1] !== b[1], `segment ${k} has zero length.`);
        }
        need(HEX.test(e.color ?? ''), 'color must be a hex value like #5c677d.');
        need(e.link === undefined, 'arrows cannot have a link.');
        arrows.push({ tag, points: e.points, color: e.color });
      }
    } catch (err) { throw new Error(`${tag}: ${err.message}`); }
  });
  need(texts.length + rects.length > 0, 'The board needs at least one text or rect.');

  rects.forEach(r => {
    if (r.around !== undefined) {
      const t = boxes.get(r.around);
      need(t, `${r.tag}: around refers to "${r.around}", which is not a text id.`);
      r.box = { x: t.x - r.pad, y: t.y - r.pad, width: r.width ?? t.width + 2 * r.pad, height: t.height + 2 * r.pad };
    } else if (r.fit) {
      const bottoms = r.fit.map(id => {
        const b = boxes.get(id);
        need(b, `${r.tag}: fit refers to "${id}", which is not a text id.`);
        return bottom(b);
      });
      r.box.height = Math.max(...bottoms) + r.pad - r.box.y;
      need(r.box.height > 0, `${r.tag}: fit gives a height of ${r.box.height}.`);
    }
  });
  const groups = new Map();
  rects.forEach(r => { if (r.group !== undefined) groups.set(r.group, [...(groups.get(r.group) ?? []), r]); });
  for (const list of groups.values()) {
    const h = Math.max(...list.map(r => r.box.height));
    list.forEach(r => { r.box.height = h; });
  }

  rects.forEach((r, i) => rects.slice(i + 1).forEach(q => {
    if (!meets(r.box, q.box)) return;
    need(!(inside(r.box, q.box) && inside(q.box, r.box)), `${r.tag} and ${q.tag} have the same size and place.`);
    need(inside(r.box, q.box) || inside(q.box, r.box), `${r.tag} and ${q.tag} overlap partly. Rectangles must nest or stay apart. ${r.tag} spans y ${Math.round(r.box.y)} to ${Math.round(r.box.y + r.box.height)}; ${q.tag} spans y ${Math.round(q.box.y)} to ${Math.round(q.box.y + q.box.height)}.`);
  }));
  texts.forEach(t => rects.forEach(r => {
    need(!meets(t.box, r.box) || inside(t.box, r.box), `${t.tag} crosses the edge of ${r.tag}. Keep the text fully inside it or fully outside.`);
  }));

  const bottoms = [...texts.map(t => bottom(t.box)), ...rects.map(r => bottom(r.box))];
  const firstText = texts[0] ? texts[0].lines.join(' ') : undefined;
  const scene = { title: spec.title ?? firstText, width: spec.width, height: Math.ceil(Math.max(...bottoms) + BOTTOM_MARGIN), elements: [], cards: [] };
  const names = new Map();
  let serial = 0;
  const add = (e, tag) => { e.id = `ed-${++serial}`; names.set(e.id, tag); scene.elements.push(e); return e; };
  [...rects].sort((p, q) => q.box.width * q.box.height - p.box.width * p.box.height).forEach(r => {
    const el = add({ type: 'rect', x: r.box.x, y: r.box.y, width: r.box.width, height: r.box.height, color: r.color, fill: r.fill, link: r.link }, r.tag);
    if (!r.region) scene.cards.push({ id: el.id, ...r.box });
  });
  arrows.forEach(a => add({ type: 'arrow', points: a.points, color: a.color }, a.tag));
  texts.forEach(t => add({ type: 'text', x: t.box.x, y: t.box.y, width: t.box.width, height: t.box.height, lines: t.lines, size: t.size, color: t.color, link: t.link }, t.tag));
  try { checkScene(scene); } catch (err) {
    throw new Error(err.message.replace(/ed-\d+/g, id => names.get(id) ?? id));
  }
  return { scene, links: scene.elements.filter(e => e.link !== undefined).length, rows: expanded.report, blocks: paged.report, warnings: [...paged.warnings, ...expanded.warnings],
    regions: rects.filter(r => r.region).map(r => ({ id: r.tag, y: Math.round(r.box.y), bottom: Math.round(r.box.y + r.box.height) })) };
}

function anchor(e) {
  const url = isUrl(e.link);
  const href = escapeAttr(url ? e.link : `${e.link}.svg`);
  return `<a href="${href}" target="${url ? '_blank' : '_top'}"${url ? ' rel="noopener noreferrer"' : ''}><rect x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" fill="#ffffff" fill-opacity="0"/></a>`;
}

function main(argv) {
  need(argv.length === 2, 'Usage: node layout.cjs spec.json new-output-directory');
  const inPath = paths.resolveInput(argv[0]);
  let spec;
  try { spec = JSON.parse(fs.readFileSync(inPath, 'utf8').replace(/^\uFEFF/, '')); } catch (err) { throw new Error(`${path.basename(inPath)} is not valid JSON: ${err.message}`); }
  const { scene, links, rows, blocks, warnings, regions } = build(spec);
  warnings.forEach(w => console.error(`warning: ${w}`));
  const out = paths.resolveOutput(argv[1]);
  const name = spec.name ?? 'board';
  const verification = spec.name === undefined ? 'verification.json' : `${name}.verification.json`;

  let svg = toSVG(scene);
  const linked = scene.elements.filter(e => e.link !== undefined);
  if (linked.length) {
    const k = svg.lastIndexOf('</svg>');
    svg = svg.slice(0, k) + linked.map(anchor).join('\n') + '\n' + svg.slice(k);
  }
  const doc = toExcalidraw(scene);
  const linkOf = new Map(linked.map(e => [e.id, e.link]));
  doc.elements.forEach(el => {
    if (linkOf.has(el.id)) { const l = linkOf.get(el.id); el.link = isUrl(l) ? l : `[[${l}.excalidraw]]`; }
  });

  fs.mkdirSync(out, { recursive: false });
  fs.writeFileSync(path.join(out, `${name}.svg`), svg);
  fs.writeFileSync(path.join(out, `${name}.excalidraw`), JSON.stringify(doc, null, 2));
  fs.writeFileSync(path.join(out, verification), JSON.stringify({
    width: scene.width, height: scene.height, elements: scene.elements.length, links,
    geometry: 'passed', semanticReview: 'required', renderedReview: 'required'
  }, null, 2));
  console.log(JSON.stringify({ output: out, elements: scene.elements.length, width: scene.width, height: scene.height, ...(rows.length ? { rows } : {}), ...(blocks.length ? { blocks } : {}), ...(regions.length ? { regions } : {}) }));
}

module.exports = { build };
if (require.main === module) { try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; } }
