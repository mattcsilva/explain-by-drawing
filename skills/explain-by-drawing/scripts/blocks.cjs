'use strict';
// Page blocks for layout.cjs: header, terms, steps, table, cards, callout and footer.
// Each block stacks below the previous one and is sized by its text, then expands into
// plain text, rect and arrow elements (the same way a row does). Node.js 18+, standard library only.
const { wrap } = require('./draw.cjs');

const INK = '#243447', MUTED = '#5c677d', AMBER = '#9c5700', AMBER_FILL = '#fff4e6', BLUE = '#1971c2', BLUE_FILL = '#e7f5ff';
const BAR_FILL = '#e4e9f1', LINE = 1.35, MARGIN = 40;
const WORDS = { 'pt-BR': { terms: 'Termos usados neste quadro', sources: 'Fontes' }, en: { terms: 'Terms used on this board', sources: 'Sources' } };
const BLOCK_TYPES = ['header', 'chips', 'terms', 'steps', 'table', 'cards', 'flow', 'bars', 'callout', 'footer'];
const BAR_TONES = { blue: { line: '#1971c2', fill: '#a5d8ff' }, green: { line: '#2f9e44', fill: '#b2f2bb' }, amber: { line: '#9c5700', fill: '#ffd8a8' } };
const HTTPS = /^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]+)?([\/?#][A-Za-z0-9._~%!$&'()*+,;=:@\/?#-]*)?$/;
const NAME = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

function need(ok, message) { if (!ok) throw new Error(message); }
const isText = v => typeof v === 'string' && v.trim() !== '';
const isLink = v => typeof v === 'string' && (NAME.test(v) || HTTPS.test(v));
const paragraphs = v => (Array.isArray(v) ? v : [v]);
const textHeight = (text, width, size) => wrap(text, width, size, 60).length * size * LINE;

function expandBlocks(elements, spec) {
  const width = spec.width, W = width - 2 * MARGIN, X = MARGIN, minText = spec.minTextSize ?? 17;
  const language = spec.language ?? 'pt-BR';
  need(WORDS[language], 'language must be one of: pt-BR, en.');
  const out = [], report = [], warnings = [];
  let y = spec.top ?? 36, serial = 0, any = false, chain = null; // chain: where the previous flow block ended
  const size = s => Math.max(s, minText);
  // A grid whose last row is not full leaves an empty slot; say so, with a column count that fills every row.
  const fillCheck = (what, n, cols) => {
    const empty = (cols - (n % cols)) % cols;
    if (empty === 0) return;
    const fits = [2, 3, 4].filter(c => c !== cols && n % c === 0);
    warnings.push(`${what}: the last row has ${empty} empty slot${empty > 1 ? 's' : ''} (${n} items in ${cols} columns).${fits.length ? ` Use cols ${fits.join(' or ')} to fill every row,` : ' Add or remove an item,'} or accept the gap.`);
  };

  const text = (x, ty, w, s, t, color = INK, extra = {}) => {
    out.push({ type: 'text', x, y: ty, width: w, size: size(s), color, text: t, ...extra });
    return extra.nowrap ? size(s) * LINE : textHeight(t, w, size(s));
  };
  const box = (x, by, w, h, color, fill, extra = {}) => out.push({ type: 'rect', x, y: by, width: w, height: h, color, fill, ...extra });
  const heading = (t, s = 26) => { y += text(X, y, W, s, t) + 18; };
  const stack = (x, w, items, top) => { // items: [{ t, s, color, gap }]
    let cy = top;
    items.forEach((it, k) => { cy += k ? (it.gap ?? 10) : 0; cy += text(x, cy, w, it.s, it.t, it.color ?? INK); });
    return cy - top;
  };
  const heightOf = (w, items) => items.reduce((sum, it, k) => sum + (k ? (it.gap ?? 10) : 0) + textHeight(it.t, w, size(it.s)), 0);

  // A grid of boxes with equal heights per row. cell: { items, color, fill, link }.
  const grid = (cells, cols, gap, pad) => {
    const cw = (W - gap * (cols - 1)) / cols;
    for (let r = 0; r < cells.length; r += cols) {
      const rowCells = cells.slice(r, r + cols);
      const h = Math.max(...rowCells.map(c => heightOf(cw - 2 * pad, c.items))) + 2 * pad;
      rowCells.forEach((c, k) => {
        const x = X + k * (cw + gap);
        box(x, y, cw, h, c.color ?? INK, c.fill ?? '#ffffff', c.link ? { link: c.link } : {});
        stack(x + pad, cw - 2 * pad, c.items, y + pad);
      });
      y += h + gap;
    }
    y -= gap;
  };

  // Chips: without cols they take the width of their text and wrap to the next row; with cols they fill a grid.
  const chips = (list, cols, color, fill, s) => {
    const pad = 12, size_ = size(s);
    const rows = [];
    if (cols) { for (let r = 0; r < list.length; r += cols) rows.push(list.slice(r, r + cols).map(c => ({ c, w: (W - 20 * (cols - 1)) / cols }))); }
    else {
      let row = [], used = 0;
      list.forEach(c => {
        const w = Math.min(W, [...c.text].length * size_ * 0.65 + 2 * pad + 8);
        if (row.length && used + 20 + w > W) { rows.push(row); row = []; used = 0; }
        used += (row.length ? 20 : 0) + w; row.push({ c, w });
      });
      rows.push(row);
    }
    rows.forEach(row => {
      const h = Math.max(...row.map(({ c, w }) => textHeight(c.text, w - 2 * pad - 4, size_))) + 2 * pad;
      let x = X;
      row.forEach(({ c, w }) => {
        box(x, y, w, h, color, fill, { link: c.link });
        text(x + pad + 2, y + pad, w - 2 * pad - 4, s, c.text, color, { link: c.link });
        x += w + 20;
      });
      y += h + 16;
    });
    y -= 16;
  };
  const checkChips = (list, label) => {
    need(Array.isArray(list) && list.length > 0 && list.every(c => c && isText(c.text) && isLink(c.link)), `${label} must be a nonempty list of {"text", "link"}.`);
  };

  const blocks = {
    header(e) {
      need(isText(e.title), 'title is required.');
      need(isText(e.intro) || (Array.isArray(e.intro) && e.intro.every(isText)), 'intro is required: state the answer and name the followed example.');
      y += text(X, y, W, 36, e.title) + 14;
      if (e.tags !== undefined) { need(isText(e.tags), 'tags must be text.'); y += text(X, y, W, 19, e.tags, MUTED) + 18; }
      paragraphs(e.intro).forEach((p, k) => { y += (k ? 8 : 0) + text(X, y, W, 23, p); });
      y += 24;
      if (e.chips !== undefined) { checkChips(e.chips, 'chips'); chips(e.chips, e.chipCols, AMBER, AMBER_FILL, 18); y += 20; }
      if (e.note !== undefined) { need(isText(e.note), 'note must be text.'); y += text(X, y, W, 17, e.note, MUTED); }
    },
    chips(e) {
      checkChips(e.items, 'items');
      need(e.kind === undefined || ['board', 'source'].includes(e.kind), 'kind must be board or source.');
      const source = e.kind === 'source';
      chips(e.items, e.cols, source ? BLUE : AMBER, source ? BLUE_FILL : AMBER_FILL, source ? 17 : 18);
    },
    terms(e) {
      need(Array.isArray(e.items) && e.items.length > 0 && e.items.every(i => i && isText(i.term) && isText(i.text)), 'items must be a nonempty list of {"term", "text"}.');
      need(e.title === undefined || isText(e.title), 'title must be text.');
      heading(e.title ?? WORDS[language].terms);
      const tcols = e.cols ?? Math.min(4, e.items.length);
      fillCheck('terms', e.items.length, tcols);
      grid(e.items.map(i => ({ items: [{ t: i.term, s: 20 }, { t: i.text, s: 17, gap: 8 }] })), tcols, 16, 16);
    },
    steps(e) { table(e, true); },
    table(e) { table(e, false); },
    cards(e) {
      need(Array.isArray(e.items) && e.items.length > 0, 'items must be a nonempty list.');
      const cols = e.cols ?? 2, gap = 16, pad = 16, cw = (W - gap * (cols - 1)) / cols;
      fillCheck('cards', e.items.length, cols);
      if (e.title !== undefined) { need(isText(e.title), 'title must be text.'); heading(e.title); }
      for (let r = 0; r < e.items.length; r += cols) {
        const row = e.items.slice(r, r + cols);
        const metrics = row.map(c => {
          need(c && isText(c.title) && (isText(c.body) || (Array.isArray(c.body) && c.body.length > 0 && c.body.every(isText))), 'each card needs a title and a body.');
          const badge = c.badge !== undefined ? 46 : 0;
          const barW = cw - 2 * pad - badge, barH = textHeight(c.title, barW - 16, size(20)) + 16;
          const body = paragraphs(c.body).map((t, k) => ({ t, s: e.bodySize ?? 18, gap: k ? 8 : 0 }));
          return { c, badge, barW, barH, body, h: pad + Math.max(barH, badge ? 36 : 0) + 14 + heightOf(cw - 2 * pad, body) + pad };
        });
        const h = Math.max(...metrics.map(m => m.h));
        metrics.forEach((m, k) => {
          const x = X + k * (cw + gap);
          box(x, y, cw, h, INK, '#ffffff');
          if (m.badge) { badgeAt(x + pad, y + pad, 36, String(m.c.badge), 36); }
          box(x + pad + m.badge, y + pad, m.barW, m.barH, INK, BAR_FILL);
          text(x + pad + m.badge + 8, y + pad + 8, m.barW - 16, 20, m.c.title);
          stack(x + pad, cw - 2 * pad, m.body, y + pad + Math.max(m.barH, m.badge ? 36 : 0) + 14);
        });
        y += h + gap;
      }
      y -= gap;
    },
    flow(e) {
      // A region holding numbered cards with arrows between them. Rows alternate direction (snake), and a flow
      // that follows another flow is joined to it by an arrow.
      need(isText(e.title), 'title is required: name the place or phase this flow covers.');
      need(Array.isArray(e.items) && e.items.length >= 2 && e.items.length <= 12, 'items must list 2 to 12 cards.');
      const n = e.items.length;
      const cols = e.cols ?? ([3, 2, 4].find(c => n % c === 0 && n >= c) ?? 3), tone = e.tone ?? 'green';
      need(Number.isInteger(cols) && cols >= 1 && cols <= 4, 'cols must be 1 to 4.');
      need(['green', 'amber'].includes(tone), 'tone must be green or amber.');
      if (e.cols !== undefined || n % cols !== 0) fillCheck('flow', n, cols);
      const color = tone === 'green' ? '#2b8a3e' : AMBER, fill = tone === 'green' ? '#ebfbee' : AMBER_FILL;
      const pad = 16, gapX = 68, gapY = 56, inner = W - 2 * pad, cw = (inner - gapX * (cols - 1)) / cols;
      const items = e.items.map((c, k) => {
        need(c && isText(c.title) && (isText(c.body) || (Array.isArray(c.body) && c.body.length > 0 && c.body.every(isText))), `card ${k + 1} needs a title and a body.`);
        need(c.chip === undefined || (isText(c.chip.text) && (c.chip.link === undefined || c.chip.link === null || isLink(c.chip.link))), 'chip needs text, and a link when it opens another board or a document. Without a link it is a note.');
        if (/^\d+[.)]\s/.test(c.title)) warnings.push(`flow card ${k + 1}: the title starts with a number, but the badge already numbers the card. Remove "${c.title.slice(0, 3).trim()}" from the title.`);
        const titleH = textHeight(c.title, cw - 2 * pad - 46, 22), head = Math.max(34, titleH);
        const body = paragraphs(c.body).map((t, j) => ({ t, s: e.bodySize ?? 17, gap: j ? 10 : 0 }));
        const chipH = c.chip ? textHeight(c.chip.text, cw - 2 * pad - 24, 17) + 24 : 0;
        return { c, head, body, chipH, h: pad + head + 14 + heightOf(cw - 2 * pad, body) + (c.chip ? 14 + chipH : 0) + pad, label: String(c.badge ?? (chain ? chain.count : 0) + k + 1) };
      });
      const rows = []; for (let r = 0; r < items.length; r += cols) rows.push(items.slice(r, r + cols));
      const top = y; y += 16;
      // When an arrow comes in from the flow above, the title stays clear of it (the arrow ends on the first card).
      const tx0 = chain ? X + pad + cw / 2 + 24 : X + pad;
      const titleH = text(tx0, y, X + W - pad - tx0, 22, e.title, color === '#2b8a3e' ? '#1e6b2e' : AMBER);
      y += titleH + 18;
      const regionIndex = out.length; out.push(null);
      const placed = [];
      rows.forEach((row, r) => {
        const h = Math.max(...row.map(it => it.h));
        const reversed = r % 2 === 1;
        row.forEach((it, k) => {
          const col = reversed ? cols - 1 - k : k;
          const x = X + pad + col * (cw + gapX);
          box(x, y, cw, h, color, '#ffffff');
          badgeAt(x + pad, y + pad, 34, it.label, 34);
          text(x + pad + 46, y + pad + (it.head - titleH_(it)) / 2, cw - 2 * pad - 46, 22, it.c.title);
          const cy = y + pad + it.head + 14;
          stack(x + pad, cw - 2 * pad, it.body, cy);
          if (it.c.chip) {
            const by = y + h - pad - it.chipH;
            const lk = it.c.chip.link ? { link: it.c.chip.link } : {}; // a missing or null link makes the chip a note
            box(x + pad, by, cw - 2 * pad, it.chipH, AMBER, AMBER_FILL, lk);
            text(x + pad + 12, by + 12, cw - 2 * pad - 24, 17, it.c.chip.text, AMBER, lk);
          }
          placed.push({ x, y, w: cw, h, row: r, col });
        });
        y += h + (r < rows.length - 1 ? gapY : 0);
      });
      function titleH_(it) { return textHeight(it.c.title, cw - 2 * pad - 46, 22); }
      // Arrows between consecutive cards, in reading order.
      for (let k = 0; k + 1 < placed.length; k++) {
        const a = placed[k], b = placed[k + 1];
        if (a.row === b.row) {
          const ay = a.y + pad + 17;
          out.push(b.col > a.col
            ? { type: 'arrow', points: [[a.x + a.w + 6, ay], [b.x - 6, ay]], color: MUTED }
            : { type: 'arrow', points: [[a.x - 6, ay], [b.x + b.w + 6, ay]], color: MUTED });
        } else {
          const ax = a.x + a.w / 2;
          out.push({ type: 'arrow', points: [[ax, a.y + a.h + 6], [ax, b.y - 6]], color: MUTED });
        }
      }
      y += pad;
      out[regionIndex] = { type: 'rect', x: X, y: top, width: W, height: y - top, color, fill, region: true };
      if (chain) { // join the previous flow to the first card of this one
        const first = placed[0], fx = first.x + first.w / 2, mid = chain.regionBottom + (top - chain.regionBottom) / 2;
        out.push({ type: 'arrow', points: [[chain.x, chain.cardBottom + 6], [chain.x, mid], [fx, mid], [fx, first.y - 6]], color: MUTED });
      }
      const last = placed[placed.length - 1];
      chain = { x: last.x + last.w / 2, cardBottom: last.y + last.h, regionBottom: y, count: (chain ? chain.count : 0) + items.length };
    },
    // Horizontal bars on one shared scale: the longest value fills the bar area, the others are drawn in proportion.
    bars(e) {
      need(Array.isArray(e.items) && e.items.length >= 2 && e.items.length <= 8 &&
        e.items.every(i => i && isText(i.label) && Number.isFinite(i.value) && i.value >= 0 && isText(i.text) && (i.note === undefined || isText(i.note)) && (i.tone === undefined || BAR_TONES[i.tone])),
        'items must be 2 to 8 entries of {"label", "value" (a number, 0 or more), "text" (the value as shown, for example "R$ 936 mil"), "note" (optional), "tone" (optional: blue, green or amber)}.');
      need(e.title === undefined || isText(e.title), 'title must be text.');
      need(e.caption === undefined || isText(e.caption), 'caption must be text.');
      const max = Math.max(...e.items.map(i => i.value));
      need(max > 0, 'at least one value must be above zero.');
      if (e.title !== undefined) heading(e.title);
      const labelW = Math.round(W * 0.27), valueW = 200, gap = 20, area = W - labelW - valueW - 2 * gap;
      e.items.forEach((it, k) => {
        const tone = BAR_TONES[it.tone ?? 'blue'];
        const lh = textHeight(it.label, labelW, 19), nh = it.note ? textHeight(it.note, area + valueW + gap, 17) : 0;
        const barH = 32, rowH = Math.max(lh, barH) + (it.note ? 6 + nh : 0);
        const by = y + (Math.max(lh, barH) - barH) / 2;
        text(X, y + (Math.max(lh, barH) - lh) / 2, labelW, 19, it.label);
        const bw = Math.max(6, (it.value / max) * area);
        box(X + labelW + gap, by, bw, barH, tone.line, tone.fill);
        text(X + labelW + gap + bw + 12, by + (barH - 19 * LINE) / 2, valueW, 19, it.text, tone.line, { nowrap: true });
        if (it.note) text(X + labelW + gap, y + Math.max(lh, barH) + 6, area + valueW + gap, 17, it.note, MUTED);
        y += rowH + (k < e.items.length - 1 ? 20 : 0);
      });
      if (e.caption !== undefined) { y += 14; y += text(X, y, W, 17, e.caption, MUTED); }
    },
    callout(e) {
      need(isText(e.title) && (isText(e.text) || (Array.isArray(e.text) && e.text.length > 0 && e.text.every(isText))), 'title and text are required (text may be a list of paragraphs).');
      need(e.kind === undefined || ['limit', 'note', 'state'].includes(e.kind), 'kind must be limit, note or state.');
      const warm = (e.kind ?? 'limit') !== 'state', color = warm ? AMBER : INK, pad = 16;
      const items = [{ t: e.title, s: 22, color }, ...paragraphs(e.text).map(t => ({ t, s: 18, gap: 10 }))];
      const h = heightOf(W - 2 * pad, items) + 2 * pad;
      box(X, y, W, h, color, warm ? AMBER_FILL : '#ffffff');
      stack(X + pad, W - 2 * pad, items, y + pad);
      y += h;
    },
    footer(e) {
      need(e.sources === undefined || (Array.isArray(e.sources) && e.sources.length > 0), 'sources must be a nonempty list.');
      if (e.legend !== undefined) { need(isText(e.legend), 'legend must be text.'); y += text(X, y, W, 17, e.legend, MUTED) + 20; }
      if (e.sources !== undefined) { checkChips(e.sources, 'sources'); heading(e.sourcesTitle ?? WORDS[language].sources, 22); chips(e.sources, e.sourceCols, BLUE, BLUE_FILL, 17); y += 20; }
      if (e.note !== undefined) { need(isText(e.note), 'note must be text.'); y += text(X, y, W, 17, e.note, MUTED); }
    }
  };

  function badgeAt(bx, by, h, label, w = h) {
    w = Math.max(w, label.length * 17 * 0.65 + 16);
    box(bx, by, w, h, INK, INK);
    text(bx + 8, by + (h - 17 * LINE) / 2, w - 16, 17, label, '#ffffff', { nowrap: true });
  }

  // Step rows and tables share one layout: columns from ratios, rows sized by their tallest cell.
  // boxes "row": one box per row (steps use it, with the number outside on the left and arrows between rows).
  // boxes "cells": one box per cell, with the number (if any) inside the first cell.
  function table(e, steps) {
    need(Array.isArray(e.heads) && e.heads.length >= 2 && e.heads.length <= 5 && e.heads.every(isText), 'heads must list 2 to 5 column names.');
    need(Array.isArray(e.rows) && e.rows.length > 0 && e.rows.every(r => Array.isArray(r) && r.length === e.heads.length && r.every(isText)),
      'every row must be a list with one text per column.');
    need(e.title === undefined || isText(e.title), 'title must be text.');
    const boxes = steps ? 'row' : (e.boxes ?? 'row'), numbered = steps ? true : e.numbered === true;
    need(['row', 'cells'].includes(boxes), 'boxes must be row or cells.');
    const n = e.heads.length, pad = 16, gap = boxes === 'cells' ? 16 : 24, indent = numbered && boxes === 'row' ? 72 : 0;
    const ratios = e.widths ?? (steps ? [224, 596, 356] : e.heads.map(() => 1));
    need(Array.isArray(ratios) && ratios.length === n && ratios.every(r => Number.isFinite(r) && r > 0), 'widths must list one positive number per column.');
    const total = ratios.reduce((a, b) => a + b, 0);
    const body = size(e.bodySize ?? (steps ? 17 : 18)), firstSize = size(e.firstSize ?? (steps ? 22 : body));
    if (steps) e.rows.forEach((r, i) => { if (/^\d+[.)]\s/.test(r[0])) warnings.push(`steps row ${i + 1}: the first column starts with a number, but the badge already numbers the row. Remove it from the text.`); });
    const badge = numbered && boxes === 'cells' ? 56 : 0; // room taken by the number inside the first cell
    // Box columns (cells style) or text columns (row style).
    const span = boxes === 'cells' ? W - gap * (n - 1) : W - indent - 2 * pad - gap * (n - 1);
    const colW = ratios.map(r => (r / total) * span);
    const left = k => (boxes === 'cells' ? X : X + indent + pad) + colW.slice(0, k).reduce((a, b) => a + b, 0) + k * gap;
    const textX = k => (boxes === 'cells' ? left(k) + pad + (k === 0 ? badge : 0) : left(k));
    const textW = k => (boxes === 'cells' ? colW[k] - 2 * pad - (k === 0 ? badge : 0) : colW[k]);
    if (e.title !== undefined) heading(e.title);
    e.heads.forEach((h, k) => text(textX(k), y, textW(k), 19, h, MUTED));
    y += 19 * LINE + 16;
    const rowGap = steps ? 30 : (boxes === 'cells' ? 14 : 10);
    e.rows.forEach((r, i) => {
      const cellH = r.map((t, k) => textHeight(t, textW(k), k === 0 ? firstSize : body));
      const h = Math.max(...cellH, numbered ? (boxes === 'cells' ? 36 : 44) : 0) + 2 * pad;
      if (boxes === 'row') box(X + indent, y, W - indent, h, '#c9ced6', '#ffffff');
      else colW.forEach((cw, k) => box(left(k), y, cw, h, '#c9ced6', '#ffffff'));
      if (numbered) badgeAt(boxes === 'cells' ? X + pad : X + 16, y + pad, boxes === 'cells' ? 36 : 44, String(i + 1), boxes === 'cells' ? 44 : 56);
      r.forEach((t, k) => text(textX(k), y + pad, textW(k), k === 0 ? firstSize : body, t, INK));
      if (steps && e.arrows !== false && i < e.rows.length - 1) {
        out.push({ type: 'arrow', points: [[X + 16 + 22, y + h + 6], [X + 16 + 22, y + h + rowGap - 6]], color: MUTED });
      }
      y += h + (i < e.rows.length - 1 ? rowGap : 0);
    });
  }

  const passthrough = elements.map((e, i) => {
    if (!e || typeof e !== 'object' || !BLOCK_TYPES.includes(e.type)) return e;
    any = true;
    const tag = `${e.type} block ${i + 1}`;
    if (e.type !== 'flow') chain = null;
    const start = y + (report.length ? (e.gap ?? (chain ? 60 : 36)) : 0);
    try {
      need(e.gap === undefined || (Number.isFinite(e.gap) && e.gap >= 0), 'gap must be zero or more.');
      y = start;
      blocks[e.type](e);
      report.push({ block: e.type, y: Math.round(start), bottom: Math.round(y) });
    } catch (err) { throw new Error(`${tag}: ${err.message}`); }
    return null;
  });
  return { elements: [...passthrough.filter(e => e !== null), ...out], report: any ? report : [], warnings, blocks: any };
}

module.exports = { expandBlocks, BLOCK_TYPES };
