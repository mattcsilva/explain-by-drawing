# A map and its detail boards

Use a series when one board cannot carry the subject at a readable size, or when readers need to move from an overview into one part. A series is a map board plus detail boards that link to each other.

## When to split

Split when any of these is true:

- The subject has more than about four parts the reader must find their way through.
- One part needs its own mechanism, example or vocabulary.
- Keeping everything on one board would force the text below the readable size, or make the board taller than a few screens.

Enlarge the card or split the board. Do not shrink the text to make it fit.

## A worked series

`assets/series/` holds a three-board series on one topic, all built from page blocks: `card-payment-map` (the map: a `flow` whose cards carry link chips to the detail boards), `card-payment-authorization` (a detail board with two flow regions) and `card-payment-settlement` (a detail board with steps). Copy the spec of the role you need, replace its text, keep the `name` and `link` values matching across the set and place the finished specs together in a directory. From the skill folder, try the complete example with a fresh destination.

```sh
node scripts/series.cjs assets/series payment-lesson
node scripts/check-series.cjs payment-lesson
```

Start at `payment-lesson/card-payment-map.svg`. Keep the matching editable files together. Each spec needs a distinct name, including on case-insensitive systems. Supply only the source JSON files in the input directory. The builder checks local targets and matching anchors before copying the set. Open each return route yourself. External HTTPS addresses are compared as strings and are never fetched by the checker.

Build the map as a page board, not by hand:

- Use `header` (the question and the followed example), `terms`, one `flow` and a `callout`. Give each card that has a detail board a `chip` with `text` ("Opens in: ...") and `link` (the other board's `name`). A card without a detail board carries no chip.
- Put "Back to the map" in the `header` `chips` of every detail board, and "Opens in ..." chips to its neighbors.
- Keep each map card to what happens and why in two short lines; the detail board carries the rest.
- `assets/compact/card-payment-map.json` is the same map drawn by hand with rows and bands. It is more work and breaks more easily; prefer the page version.

Facts about links:

- A link opens the top of a board, never one step. Name the step in the chip text ("Opens in: from capture to the shop's account").
- The checker's link count counts linked elements. A chip is a box and a text that both carry the link, so each chip counts twice.

## The map board

The map answers one question for the whole subject, for example "What happens to one photo after it is uploaded?". It follows one example from start to finish and states the answer in one sentence under the title. It says where to start.

Every part that has a detail board carries a link chip that names the question the detail answers: "Opens in: what happens when the worker fails". Print the board's title on the chip. The printed text still helps when a link does not open.

## A detail board

- It opens with a row of links: back to the map, and previous or next when the boards have an order.
- It carries the same example and the same labels as the map, so the reader recognizes the part.
- It shows the intermediate change, then points back to where its result is used.

## Name and link the boards

Give each board a short base name made of letters, digits and hyphens, and use it for the files: `photo-upload-map.svg` and `photo-upload-map.excalidraw`. A link to another board is that base name. With the [free-layout generator](free-layout.md) the link opens the other board in Obsidian and in a browser.

Keep the boards of one series in one folder and check the links before delivering:

```
node scripts/check-series.cjs <folder>
```

The check reports a link whose target board is missing, and an SVG whose links differ from the ones in its Excalidraw file. Keep the base names stable. To change a board, build it into a new folder and copy the result over.

## Sources and footer

End each board with a "Sources" band when the facts come from documents, code or pages: list them as links. When no source was checked, leave the band out and say so in the footer note ("A simplified model, not checked against a source"). In the footer say what the board was checked against and when. See [evidence tags](evidence-tags.md).

## Cards that explain decisions

When a board explains why things are the way they are, give each piece a card with fixed lines:

- **Right now:** what is true today.
- **Why [tag]:** the reason, and where it comes from.
- **Given up:** what the choice costs.
- **Source:** where to check it.

Fixed lines let the reader compare cards at a glance. The "Given up" line keeps the board from reading like an advertisement. Leave a line out when you have nothing true to put in it.

## Terms row

Put "Terms used on this board" near the top: a row of small cards, each with a term and one plain definition. Define a term on the board where the reader first meets it. Repeat a short definition on a detail board when readers may arrive there directly.

## Common failures and repairs

| Finding | Repair |
|---|---|
| A chip opens nothing | Run the series check, then fix the base name or build the missing board. |
| The same term has two definitions | Keep one definition and copy it to the other boards. |
| A word or a number differs between boards (a step named "settle" on the map but a smaller stage on the detail board; the fee taken at step 3 on one board and step 4 on another) | Before delivery, list every shared word and every followed-example value, and check that each means the same thing, and happens at the same step, on every board. A term the map uses must be defined on the map. |
| A detail board does not say how to go back | Add the back chip at the top. |
| The map has grown into a detail board | Move the detail to its own board and leave a chip. |
| Links break after a rebuild | Keep base names stable and rebuild into a new folder. |
