# Free layout and linked boards

Use the free-layout generator when one board cannot show the subject with the four fixed layouts. You give a position to each row, text and band in a JSON spec; a `row` places its own cards and arrows. The generator wraps the text, checks the geometry and writes the same three outputs as the other generator. [Generator](../scripts/layout.cjs)

## When to use it

Use it when one of these is true:

- The subject has more than four parts.
- The drawing needs a fork, a loop or a return path, such as a retry that goes back to a queue.
- The board is an overview that links to detail boards.

Otherwise use the four layouts in [Reusable drawing components](components.md). They are simpler and already checked.

## Example specs

Two linked examples use the same subject, a photo upload that becomes a thumbnail. The data is invented.

- [photo-upload-map.json](../assets/free-layout/photo-upload-map.json) and its preview [photo-upload-map.png](../assets/free-layout/photo-upload-map.png): the overview, with the whole path, the retry loop and the dead-letter fork.
- [photo-upload-worker.json](../assets/free-layout/photo-upload-worker.json) and its preview [photo-upload-worker.png](../assets/free-layout/photo-upload-worker.png): the detail board for what happens when the worker fails.

Copy one of them, replace the content, and keep the structure: a title, a short lead, a row of terms, the sections as bands, and a footer.

## Spec

```sh
node "scripts/layout.cjs" "board.json" "board-output"
```

The output directory must not exist, its parent must exist, and it must be inside the current folder, the system temp folder or `$EXPLAIN_BY_DRAWING_OUT` (symlinks that point outside are refused). Generate into `"$(mktemp -d)/out"`.

Top-level fields:

- `width`: integer from 600 to 2000. The height is computed from the lowest element plus 40 units.
- `elements`: the list of `text`, `rect` and `arrow` items. Each may have an `id`. Ids must be unique.
- `name`: optional board name, using letters, digits, hyphen and underscore. It sets the file names to `<name>.svg`, `<name>.excalidraw` and `<name>.verification.json`. Without it the files are `board.svg`, `board.excalidraw` and `verification.json`.
- `title`: optional SVG title. Without it the first text is used.
- `minTextSize`: smallest allowed text size. The default is 17. Keep the default unless you have a reason to change it.
- `asciiOnly`: when `true`, non-ASCII text is refused. The default is `false`.

Element types:

- `text`: give `x` and `y`, or `below` an earlier text id with an optional `gap`. Give `width` and `size`. Use `\n` for a new line. `nowrap: true` keeps one line, and that line must fit the width. `maxLines` limits the wrapped lines.
- `rect`: give `x`, `y` and `width`, then either `height` or `fit`. With `fit`, the height follows the lowest listed text plus `pad` (default 16). With `around`, the rectangle wraps that text on every side by `pad`, and needs no position. Set `region: true` for a band or container. Rectangles with the same `group` get the largest height among them. Give `color` as hex. `fill` defaults to white.
- `arrow`: give `points` as two or more `[x, y]` pairs. Each segment must be horizontal or vertical. Give `color` as hex. An arrow cannot have a link.

Both `rect` and `text` can have a `link`. A board name, such as `"photo-upload-worker"`, links to another board. An `https://` address opens in the browser.

## Rows and connectors (the short way)

Most boards are rows of cards joined by arrows. Write a `row` and the generator computes the card width, every text position, one shared card height and the arrows. The map example is [photo-upload-map.json](../assets/free-layout/photo-upload-map.json): about 20 lines for the whole board.

```json
{"type": "row", "id": "flow", "x": 56, "y": 580, "width": 1328, "cards": [
  {"id": "c1", "title": "1. Upload API", "value": "upload-1", "body": ["Right now: saves the original.", "Why [I]: the browser should not wait."], "arrowLabel": "queues 1 job"},
  {"id": "c2", "title": "2. Queue", "body": "Right now: holds the job.", "chip": {"text": "Opens in: the worker", "link": "photo-upload-worker"}}
]}
```

- **Row fields.** `id`, `width` and the position: `x` (or `align`) and either `y` or `below` another row's id plus an optional `rowGap` (default 70). 2 to 6 `cards` (a single card in a row is refused: use a plain `rect` and `text` instead). Optional: `gap` between cards (default 170 when a card has an `arrowLabel`, otherwise 90; minimum 44), `pad` (14), `color`, `arrows` (`false` for no arrows, or a hex color), `equalWidths` (`true` for equal card widths), and the sizes `titleSize`, `valueSize`, `bodySize`, `labelSize`. A size never goes below `minTextSize`.
- **Text size follows the room.** Without explicit sizes, the generator uses the largest tier whose cards keep about 15 characters per line and whose followed values fit on one line: title 26, value 28, body 22 and arrow label 18, then 24/26/20/18, then 22/24/18/17. The reply shows the tier used (`textSizes`). If the run prints a `warning:` about text size or a broken followed value, widen the board (up to 2000) or use fewer cards; do not shrink the text yourself. A row of 4 cards with long values needs about 1600.
- **Card width follows the text.** Each card gets the width that brings every card in the row to about the same height, so a card with more text is wider. A followed value (`value`) stays on one line when the row has room; otherwise the generator prints a warning. Set `equalWidths` to turn this off; with equal widths a card with a lot of text can fail with `Text requires N lines`, and the message then names the card and its field. A card never gets narrower than 70% of an equal share.
- **Arrows say what moves.** Give every card but the last an `arrowLabel` ("queues 1 job", "emits login"). An unlabeled arrow only says "connected" and the generator warns about it. A labeled arrow gets a gap of 170 so the label has room.
- **Card fields.** `id`, `title`, `body` (text, or a list of texts that become separate paragraphs). Optional: `value` (the followed value, in large text), `color`, `fill`, `link`, `arrowLabel` (text above the arrow to the next card) and `chip` (`{"text", "link"}`: a link chip at the bottom of the card).
- **A band under a row.** A `rect` takes `below` (a text id or a row id) and `gap` (default 40) instead of `y`, so a limit band under a row needs no coordinate. Place its texts with `below` the same row (gap about 24 more than the band's gap) and below each other.
- **Positions.** The command prints each row's box (with its `bottom`), each card's `x`, `width` and `centerX`, and each region's `y` and `bottom`. A row's id works in `below` (for a text under it) and in `fit` (for a region around it). `below` takes text ids and row ids, never a rectangle or region id. A region that must hold a row needs the row's id in its `fit` list, or it ends too short. `connect` needs the two cards to share a column (a vertical arrow needs about 24 units of overlap) or a row. To put a row under a card of an earlier row, give `align`: `{"card": "open", "with": "retry"}` centers the row's card `open` under the card `retry`. To place a band after another band, read the bottom of the first in `regions` and start the next band 40 units lower. An overlap error names the `y` span of both rectangles.
- **Connectors.** `{"type": "connect", "from": "c3", "to": "c2", "route": "over", "label": "Failed: back to the queue"}` draws an arrow between two cards of earlier rows. `route: "auto"` (the default) draws a straight vertical arrow when the cards share a column, or a horizontal one when they share a row. `route: "over"` draws a loop above the cards and needs about 80 units of room above the row; `route: "under"` draws it below, for a second path between the same two cards. Optional: `color`, `lift` (36), `labelSize`, `labelWidth`.

Use plain `rect`, `text` and `arrow` elements for anything a row does not cover: bands, a legend, the sources band, a title.

## Page blocks (boards that read like a page)

A page board is a stack of blocks, each sized by its text and placed below the one before it. You write no coordinates. Use it when the board must carry reasons, terms and sources, as the [board forms](board-forms.md) does. Use rows and connectors for a compact picture with a few cards. A block never takes `x` or `y`. Do not mix blocks and hand-placed rows in one spec: a row has no place in the block stack, so it can overlap a block. Put the picture on a compact board and link it from the page board.

Set `width` to 1440. Start the spec with `"language": "pt-BR"` (default) or `"en"`; it sets the default heading of `terms` and `footer`. Blocks stack from `top` (default 36) with 36 units between them; a block may set `gap`.

| Block | Fields | Draws |
|---|---|---|
| `header` | `title`, `intro` (text or list), `tags`, `chips` (`{text, link}`), `chipCols`, `note` | Question title, tags line, intro that names the followed example, amber chips to neighbor boards |
| `chips` | `items` (`{text, link}`), `kind` (`board` amber or `source` blue), `cols` | A row of chips mid-board |
| `terms` | `items` (`{term, text}`), `cols` (4), `title` | A grid of small term cards |
| `steps` | `heads` (2 to 5), `rows` (one text per column), `widths` (ratios), `title`, `arrows`, `bodySize` | Numbered rows with a reason column and arrows between rows |
| `table` | `heads`, `rows`, `widths`, `boxes` (`row` or `cells`), `numbered`, `title`, `bodySize` | Facts to look up, or "what can go wrong" |
| `cards` | `items` (`{badge, title, body}`), `cols` (2), `title`, `bodySize` (18) | Cards with a title bar; the body is a list of paragraphs, by convention "What: ..." then "Why: ..." |
| `flow` | `title`, `bodySize` (17), `items` (`{title, body, chip, badge}`; `chip` is `{text, link}`: with a `link` it opens another board or an address, without one it is a note inside the card), `cols` (2), `tone` (`green` or `amber`) | A region of numbered cards joined by arrows. Rows alternate direction. A flow right after another flow is joined to it |
| `bars` | `title`, `caption`, `items` (2 to 8 of `{label, value, text, note, tone}`; `value` is a number, `text` is the value as shown, `tone` is `blue`, `green` or `amber`) | Horizontal bars on one shared scale: the longest value fills the bar area and the others are in proportion. Use it when the size of numbers is the point (costs, times, counts). Values must share a unit. A derived value (a difference between two bars) may be a bar of its own in a different `tone` if it has that unit; say in the caption that it is derived. A board holds at most 8 bars; pick the values that carry the point. A curve or a running total over time cannot be drawn: show 3 to 5 snapshots as bars or as table rows |
| `callout` | `title`, `text` (text or list), `kind` (`limit`, `note` or `state`) | The limit, what the board does not do, or the state of the facts |
| `footer` | `legend`, `sources` (`{text, link}`), `sourcesTitle`, `note` | Sources as blue chips and the draft line. The `links` count in `verification.json` counts each chip twice (the box and its text), so 2 sources show `links: 4` |

Behavior to know:

- Chips take the width of their text and wrap to a new row. Give `cols` to make a grid. A `header` without `chips` is valid.
- `body` of a card or flow item is a text or a list of texts, one paragraph each. A good convention is "What: ..." then "Why: ...".
- Without `cols`, `flow` picks 3, 2 or 4 columns so that every row is full, and `terms` uses up to 4. When your `cols` leaves an empty slot in the last row, the generator prints `warning:` and names a column count that fills the rows.
- A `chip` on a flow card with no `link` (or `"link": null`) is a note, drawn in an amber box inside the card.
- The number badge is automatic on `flow` cards and `steps` rows. Do not write "1." in a title: the generator warns when you do.
- A step row grows with its tallest column, so a long reason makes a taller row and never a smaller font.
- The command prints each block's `y` and `bottom`. To look at the board, run `node scripts/render.cjs board.svg new-image.png` (needs Chrome, Chromium or Edge).
- Every text is at least 17, as for the rest of the generator.
- `callout` kinds: `limit` and `note` are amber (use them for where the example stops being true, or for a warning). `state` is white with a dark border (use it for an explanation or a result that is not a warning).
- `steps` numbers its rows with a badge, so do not write "1." in the first column. Its default `widths` are `[224, 596, 356]` for 3 columns; give a list of ratios to change them (for example `[1, 3, 2]`).
- `table` `widths` are ratios, like `steps` (for example `[1, 3, 2]`). `boxes: "row"` draws one box around each row; `boxes: "cells"` draws one box around each cell (use it for a short list of cases).
- A `flow` placed right after another `flow` is joined to it by one elbow arrow from the last card of the first to the first card of the second, and the numbers continue. Each flow keeps its own `cols`, so the two regions may differ (for example `cols: 3` then `cols: 2`).
- To make one value stand out (a cost, a size), write it as its own short sentence in the row, or use a compact board with a `row` card and its `value` field.
- A page board is usually 1500 to 3300 units tall. Past that, split it into two linked boards: the second one opens at the step where the first stops.

Example specs: `assets/page/retry-pagina.json` (steps with a reason column) and `assets/page/circuit-breaker-pagina.json` (cards and a transition table).

## Checks and what the messages mean

The generator stops on the first error and names the element. Fix the spec and generate into a new folder.

| Message | Meaning and fix |
|---|---|
| `X: size 16 is below the minimum 17.` | The text is too small. Enlarge the card or split the board. Do not shrink the text. |
| `X: x and y are required (or use below).` | A position is missing. |
| `X: width must be a positive number.` | A text or rectangle has no usable width. |
| `X: nowrap line needs about N units, but width is W.` | A one-line label is wider than its box. Widen it or let the text wrap. |
| `X: duplicate id: X is used more than once.` | Two elements share an id. |
| `X: below refers to "Y", which is not an earlier text id.` | The text it sits under must be a text with an id that comes before it. |
| `X and Y overlap partly. Rectangles must nest or stay apart.` | Move one rectangle, or put one inside the other. |
| `X crosses the edge of Y.` | A text is partly inside a rectangle. Move it fully inside or fully outside. |
| `X: fit refers to "Y", which is not a text id.` | The list in `fit` names something that is not a text. |
| `X: segment N ... is not horizontal or vertical.` | An arrow segment is slanted. Use separate horizontal and vertical segments. |
| `X: segment N has zero length.` | Two points of an arrow are the same. |
| `Arrow crosses a card: Y.` | An arrow runs through the box Y. Route it around the box. The message names the box, not the arrow. |
| `X: gap must be at least 44, so every arrow stays visible.` | A row gap is too small for the arrow. |
| `X: cards would be only N units wide inside.` | Use fewer cards, a smaller gap or a wider row. |
| `X: from refers to "Y", which is not a card of an earlier row.` | A connector must come after both rows it joins, and name card ids. |
| `Element outside the board: X.` | A label or arrow would start above the top of the board. Move the row down. |
| `X: link must be a board name or an https:// address.` | A link is not a board name or an `https://` address. |
| `X: contains non-ASCII characters, and asciiOnly is true.` | Remove the accent or set `asciiOnly` to `false`. |
| `X: contains emoji or CJK characters ...` | Emoji and Chinese, Japanese or Korean text are always refused. Lay out such a board by hand and check the font. |
| `name must use only letters, digits, hyphen and underscore ...` | The name contains a slash, a dot or another character. |
| `The output directory already exists.` | Choose a new directory. The existing drawing is kept. |

The text width is estimated for a monospace font. The engine assumes Latin text. Check the preview in the target editor.

## Linked boards

Link a card or a chip to another board with its name. Give each board a `name`, then use the same name in `link`. The generator writes the link into the Excalidraw element as `[[name.excalidraw]]` and adds an anchor to `name.svg` in the SVG. The map board in the example links to the detail board this way.

An `https://` link works the same way. It is written as the address in both files. Only `https://` is accepted. Query strings and fragments are allowed. Spaces, quotes and credentials in the address are refused.

To check a set of boards, put all of their generated files in one folder and run the checker from the skill directory.

```sh
node "scripts/check-series.cjs" "series-folder"
```

It checks that every linked board exists in the folder, and that the anchors in each SVG match the links in its Excalidraw file. It prints `N boards, M links, all targets found` when the set is sound. Otherwise it prints one line per problem and exits with code 1.

Each generator run writes a new folder. To build a series, generate each board into its own folder and copy the files into one folder for the checker.

## Preview

Run `node scripts/render.cjs <output folder>/<name>.svg <new image>.png`. It uses Chrome, Chromium or Edge from the usual places; set `BROWSER_PATH` to the executable if yours is elsewhere. Without a browser, open the `.svg` in one. The size comes from the svg.

Look at the PNG at reading size. Check for clipped text, text touching a border, arrows that touch a box and empty half-boards. The geometry check does not judge balance.

## Three pitfalls

1. Leave a gap so an arrow does not touch a box. Start and end the arrow about 12 units away from the box. The checker also keeps a 2-unit margin, but a tight gap looks like a touch.
2. Use `fit` so a card's height follows its text. If you set the height by hand, the card will be too tall or too short after an edit.
3. Never shrink text to make it fit. Enlarge the card, shorten the words or split the board into linked boards.

## Spec field reference

| Spec field | What it does |
|---|---|
| `width` | Board width in units, 600 to 2000. |
| `elements` | The text, rectangles and arrows. List order sets the draw order. |
| `name` | File base name, and the name other boards use to link here. |
| `title` | SVG title. The default is the first text. |
| `minTextSize` | Smallest text size allowed. The default is 17. |
| `language` | `pt-BR` (default) or `en`. Sets the default headings of `terms` and `footer`. |
| `top` | Where page blocks start, in units. The default is 36. |
| `asciiOnly` | Refuses non-ASCII text when `true`. The default is `false`. |
| `id` | Unique name of an element, used by `below`, `fit`, `around` and in messages. |
| `x`, `y` | Top-left position. |
| `below`, `gap` | Place a text under an earlier text. The default gap is 10. |
| `size` | Font size. Never below `minTextSize`. |
| `header`, `chips`, `terms`, `steps`, `table`, `cards`, `flow`, `callout`, `footer` | Page blocks. Their fields are in the page blocks section. A block takes no `x` or `y`. |
| `text` | The text. `\n` starts a new line. |
| `nowrap` | Keeps one line. The line must fit `width`. |
| `maxLines` | Limit on wrapped lines. The default is 30. |
| `height` | Rectangle height, when there is no `fit` or `around`. |
| `fit`, `pad` | Height follows the lowest listed text plus `pad` (default 16). |
| `around`, `pad` | Rectangle wraps that text, with `pad` on each side. |
| `region` | Marks a band or container. Arrows may cross it. |
| `group` | Rectangles with the same group share the largest height. |
| `color`, `fill` | Border color and fill, as hex values. |
| `points` | Arrow path made of horizontal and vertical segments. |
| `link` | A board name or an `https://` address. |
