# Reusable drawing components

Use these tools when their layouts fit the drawing. Each run produces Excalidraw and SVG from one specification. Keep intermediate files in the working directory and deliver the requested outputs. For example, a user who only needs SVG can receive that file alone. Include all linked targets needed in the delivered format.

| Reader needs | Start here | Generator |
|---|---|---|
| A short transformation, cycle, comparison or exchange | [Fixed examples](worked-examples.md) | `scripts/draw.cjs` |
| A few steps with short explanations | [Compact example](../assets/compact/variable-compact.json) | `scripts/layout.cjs` |
| A page with a question, terms, a flow, table, bars or reasons for each step | [Board forms](board-forms.md) and [page specs](../assets/page/) | `scripts/layout.cjs` |
| A custom fork, loop or arrangement | [Free layout](free-layout.md) | `scripts/layout.cjs` |
| An overview and navigable details | [Linked series](linked-series.md) and [payment specs](../assets/series/) | `scripts/series.cjs` |

Resolve scripts and examples relative to the skill directory. Work in the authorized project directory. Adapt a copy of a matching JSON example. Replace the sample content, names and links. Remove unused blocks. Set the language explicitly and consult the [field reference](free-layout.md) for layout specs. Keep the source spec when future revisions are likely.

Run the selected script with Node.js 18 or later, the input JSON and a fresh output directory. For a series, pass a directory of named layout specs as input. Read warnings, shorten labels or split crowded boards, then regenerate. Use the [style guide](board-style.md) to check readability.

For a trusted SVG, `node scripts/render.cjs INPUT.svg NEW.png` makes an optional image for inspection with a supported browser. Inspect at reading size and keep the SVG for navigation.

Keep linked previews together and run `node scripts/check-series.cjs OUTPUT` after moving them. Trace the route from the map into a detail and back in both formats. The checker tests file targets and anchor agreement. A person still needs to assess reading order and meaning. For a complex lesson, use the [reader test](reader-test.md). If the environment already authorizes delegation, the [helper brief](helper-brief.md) describes how to share the task. A worker with no delegation authority completes its own checks.

## Fixed layouts in draw.cjs

The generator takes a JSON lesson plan and writes an SVG preview, an editable Excalidraw board and a geometry report. It runs offline with the Node.js 18+ standard library. [Generator](../scripts/draw.cjs)

The four layouts cover two to four stages, one four-stage loop, and two cases or regions. For a subject with more parts, a fork or loop that must be drawn, or boards that link to each other, use the [free layout](free-layout.md).

### Generate and review a fixed layout

1. Choose a worked example with the same relationship you intend to explain. [Worked examples](worked-examples.md)
2. Copy its JSON file into your workspace. Replace the question, terms, example and relationships. Check each claim against the new subject.
3. From the skill directory, run the command below with your own input and a new output directory.

```sh
node "scripts/draw.cjs" "lesson.json" "lesson-output"
```

4. Inspect `lesson-output/board.svg` at reading size. It uses a monospace font to preview the geometry. Open `board.excalidraw` in the target editor when available and check how the installed fonts render.
5. Read `verification.json` for the geometry result. Review the explanation and the rendered image separately. When adjusting the input, generate into a fresh directory. For a board with user annotations, reconcile the changes with the current board before saving.

### Path rules both generators enforce

- The input must be an existing `.json` file.
- The parent folder of the output must exist: only the last level is created.
- The output must be inside the current folder, the system temp folder or `$EXPLAIN_BY_DRAWING_OUT`. Paths are resolved with `realpath`, so a symlink that points outside is refused. The home folder and the disk root are refused.
- An existing output folder is refused, never overwritten.

## Input fields

| Field | What to provide |
|---|---|
| `layout` | `sequence`, `cycle`, `compare` or `regions` |
| `question` | The question displayed as the board title |
| `example` | A concrete situation to follow, with any invented data identified. Do not repeat the caption prefix: the generator adds "Exemplo:" or "Example:" |
| `nodes` | The parts in reading order, each with a unique `id`, a `title` and a `body`. Optional `value` highlights the item being followed. Optional `color` sets an accent. |
| `links` | Connections with `from`, `to` and `label`, in layout order |
| `takeaway` | A plain-language answer to the question |
| `limit` | The condition or simplification that affects the answer |
| `language` | Optional. `pt-BR` (the default) or `en`. It sets the default caption prefixes ("O que isso explica:" or "Takeaway:"). |
| `captions` | Optional display prefixes for `example`, `change`, `stop`, `takeaway` and `limit`. Supply the actual prefix, including its punctuation, in the lesson's language. An empty string displays the content alone. |

A useful `value` is short enough to recognize at a glance, such as “cat”, 42 or a small list of numbers. Explain the function of the part, the terms it introduces and what has happened to the example in `body`. Color options are `blue`, `purple`, `green` and `amber`. Name each role in words and reuse its color across related boards.

| Layout | Expected nodes and links | Additional fields |
|---|---|---|
| `sequence` | Two to four nodes, with each linked to the next in array order | — |
| `cycle` | Four nodes, clockwise from the upper left. Include all four links, ending with the return to the first node. | `stop` describes when to finish, pause or stop at a limit |
| `compare` | Two nodes side by side and `links: []` | `change` identifies the difference between the cases |
| `regions` | Two regions with one link in each direction. Give the left-to-right link first. | Each node has an `items` list with one to three descriptions of parts inside it |

The four-step sequence uses a wider page to preserve type size. Check it on the intended screen and split it across boards if it becomes too small. Label each arrow with the operation or the item it carries. Choose another layout or draw by hand when the actual relationship calls for a different number or direction of connections.

## Layout and validation

The generator wraps text, reserves margins and sizes boxes from their contents. It aligns comparable cases, reserves corridors for arrows and places the footer below the diagram. It checks for overlapping text, arrows crossing text or boxes, and elements outside the page. Repeated node IDs, incorrect link order, oversized words and excessive text produce actionable errors.

When content exceeds a limit, shorten a label or give the underlying concept its own board. Keep the text legible. The width estimate assumes a monospace font for Latin-script text. Use manual composition for emoji or CJK text and inspect unfamiliar glyphs in the target editor. System fonts and renderers can differ.

Text, boxes and connectors are separate editable elements. After dragging a box in Excalidraw, adjust its text and unbound connectors and inspect the connections again.

## Obsidian and direct use

Import `board.excalidraw` through the installed Excalidraw plugin to use the board inside an Obsidian vault. For native `.excalidraw.md` notes, use the plugin API to handle its compressed data. [Obsidian workflow](obsidian-excalidraw.md)

The module exports `buildScene(spec)`, `toSVG(scene)` and `toExcalidraw(scene)` for use in an automation script. When updating an existing drawing, preserve its current element IDs, resources and annotations.

Run the included checks from the skill directory.

```sh
node "scripts/verify.cjs"
```

The checks exercise the generator with synthetic examples and temporary files. Assess the quality of a lesson by following its example and inspecting the finished board in addition to running these checks.
