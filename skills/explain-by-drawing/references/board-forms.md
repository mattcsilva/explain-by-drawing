# Board forms: choose the body, then compare

A page board always has the same frame and a body whose form follows the content. Pick the form first, copy the example of that form, replace its text, and keep its structure.

## The frame (every page board)

| Block | What it does |
|---|---|
| Question title (size 34 to 36) | Names what the board answers |
| Tags line | Says which parts are made up, or what R, C and I mean when facts have sources |
| Intro | States the answer in 3 to 4 lines and names the followed example (one concrete case) |
| Chips | Open the neighbor boards ("Opens in ...", "Back to ..."). Leave the field out when the board has no neighbors; do not invent one. The map of a series has no chips in its header: its flow cards carry the chips |
| Terms | One small card per term the reader may not know, 1 to 3 lines each (a compact board puts them inside the cards) |
| Body | One of the forms below |
| Limit | An amber callout: where the example stops being true, or what the board does not claim |
| Footer | Sources as chips when there are sources, and a line saying what is made up or what was checked |

## Choose the body form

| The content is ... | Use | Example to copy |
|---|---|---|
| A sequence where each step needs a reason | `steps` (Step / What happens / Why) | `assets/page/retry-pagina.json` |
| A sequence across places (phone and server, host and container) | `flow`, one region per place | `assets/page/photo-upload-page.json` |
| Independent items that each need "what it does" and "why" | `cards` | `assets/page/circuit-breaker-pagina.json` |
| Facts to look up (fields, values, settings) | `table` | `assets/page/circuit-breaker-pagina.json` |
| Two or three options compared on several points, and when to pick each | `table`: first column the question, then one column per option, then "Why it matters"; end with a row "In the example" that carries the followed example for each option, and a row "Pick it when" | `assets/page/circuit-breaker-pagina.json` for the table syntax |
| Numbers whose sizes matter (costs, times, counts) | add a `bars` block next to the body form; a small drawing, not a body form | `assets/page/alugar-ou-comprar-barras.json` |
| What can go wrong | `table` with `boxes: "cells"` and `numbered: true` | `assets/page/photo-upload-page.json` |
| The map of a series (an overview that sends the reader to detail boards) | `flow` with one card per part and a link chip in each card, plus `terms` and a `callout` | `assets/series/card-payment-map.json` |
| A loop of exactly four stages whose last step returns to the first | fixed `cycle` layout with `draw.cjs` (no terms row or footer; the fixed layouts are a third, smaller family) | `assets/examples/02-cycle.json` |
| A short topic (2 to 4 steps, one idea), or a picture of 2 to 6 cards and what moves between them | compact board (rows), not a page | `assets/compact/variable-compact.json` |

If two forms fit, decide by the question the reader asks:

- "What happens first, then what?" in one place: `steps`.
- "Where does this happen?" because the sequence moves between places: `flow`.
- Comparing options: use a `table` (with `boxes: "row"`) when the same short questions apply to every option; use `cards` when each option needs its own paragraphs of what and why. In the table, the last column ("Why it matters") of the "In the example" and "Pick it when" rows holds the reason the example or the advice follows from. When the sizes of numbers are the point, add a `bars` block (one bar per option); a running total over time or a segment for the gap cannot be drawn in a page block.

One board has one main body form, and a `table` (what can go wrong, transitions, or a comparison) may follow it, but a second table of the same kind of content counts as a second form (merge the two, or split the board); split a board that needs two big forms. A comparison that also needs a picture (a handshake, a lost packet) is two boards: a page board with the table, and a compact board with the picture, linked as a small series. Without a source for the facts, say so in the footer. Leave out the footer `legend` when the board has no chips.

## How much to write

- A topic with one idea and 2 to 6 steps does not need a page. Use a compact board (`assets/compact/variable-compact.json`): about 100 to 200 words, the terms inside the cards, one limit band and a footer.
- A page board carries about 300 to 1000 words and is 1500 to 3300 units tall. Taller than that, split it into linked boards (the second opens where the first stops). A board under 250 words is probably missing the reasons.
- Every step or item gets a reason the reader could not guess. A step with only "what" is not done.
- Text is 17 to 22. Small text carries the volume; the 20 to 22 lines carry what matters.
- Use one followed example from the intro to the last row. Use the same number or rule with one meaning on every board of a series.

## Compare before delivering

1. Open the bundled example of the same form (table above) at the same width as your preview. Compare structure (frame, form, depth of the reasons, where the example appears), not topic: a non-technical board is judged the same way as a technical one. A preview is drawn at the SVG's own size; crop it to read small text.
2. Check each frame block: is any missing?
3. Check the reasons: does every step or item have a "why" that a beginner could not guess?
4. Check the example: is it one concrete case present from the intro to the last row?
5. If the project or the user names a reference set of boards, compare with the board of the same form in that set instead, and write down the differences that matter.
