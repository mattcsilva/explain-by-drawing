# Explain by Drawing

Ask a question and get a drawing with an explanation of what to follow and why it matters. The skill can create a diagram, update a board you already have, or walk you through an existing drawing in the language and format you need.

![A drawing that follows the word “cat” to a token ID and then to a vector](skills/explain-by-drawing/assets/examples/01-sequence.png)

## Choose a view that answers the question

Try asking about the same system in two ways.

- “Why did the queue deliver the same message twice? Show the order of events here in chat.” A sequence diagram can show the service crashing between saving its work and acknowledging the message.
- “When should the service reserve stock?” A flowchart can show where a duplicate takes a different path.

See [both Mermaid diagrams](skills/explain-by-drawing/references/drawing-design.md). The agent can also draw objects changing over time, combine a diagram with a table, or use an interactive example when the environment supports it. You can specify the format or let the agent choose. An inline diagram and a few sentences about the decisive step can be the entire lesson.

## Optional board generators in version 3

Start with a short drawing, expand it into a page when the reader needs the reasons behind each step, or build a linked lesson. The generators run offline and use only Node.js built-ins. They produce editable Excalidraw files and SVG previews from one source. The agent can deliver either or both according to what you need to see and edit. The optional PNG renderer uses a locally installed browser.

| Drawing | Example | Guide |
|---|---|---|
| Compact | [One variable through a change](skills/explain-by-drawing/assets/compact/variable-compact.png) | [Style](skills/explain-by-drawing/references/board-style.md) |
| Page | [A photo upload across two systems](skills/explain-by-drawing/assets/page/photo-upload-page.png) | [Forms and examples](skills/explain-by-drawing/references/board-forms.md) |
| Custom layout | [Upload worker](skills/explain-by-drawing/assets/free-layout/photo-upload-worker.png) | [Layout fields](skills/explain-by-drawing/references/free-layout.md) |
| Linked series | [Card payment overview](skills/explain-by-drawing/assets/series/card-payment-map.png) | [Navigation](skills/explain-by-drawing/references/linked-series.md) |

**Upgrading.** The public skill ID stays `explain-by-drawing`. Back up local changes and replace the entire installed folder with the new version. The original `draw.cjs` command remains available. If you used a private copy named `explain-by-drawing-v3`, update explicit skill IDs and allowlists in your agents before retiring that copy. Keep one active installation to avoid duplicate triggers. Check the skill catalog in a new session. Existing boards and annotations stay in their original locations.

## Install and try it

1. [Download the current project ZIP](https://github.com/mattcsilva/explain-by-drawing/archive/refs/heads/main.zip) and extract it, or clone this repository.
2. Copy the entire `skills/explain-by-drawing/` folder into a skills directory your agent reads. Keep the `SKILL.md`, license, references, scripts and examples together.
3. Open the project in your agent. For the file example below, give it a folder where it can save the drawing.

> Why does a diagonal divide even a narrow rectangle into two equal areas? Show me with a drawing and a short guide. Save it as diagonal.svg.

For OpenCode, choose the installation location that fits how you work.

| Install for | Destination |
| --- | --- |
| One project | `<project>/.opencode/skills/explain-by-drawing/` |
| All your projects | `~/.config/opencode/skills/explain-by-drawing/` |

This folder follows the Agent Skills format. In another compatible agent, use its documented skills directory. You can also request the skill by name, as in “Use explain-by-drawing to explain how a cache hit works.” [Agent Skills specification](https://agentskills.io/specification) · [OpenCode installation paths](https://opencode.ai/docs/skills/)

## What you need

| What you want to do | What you need |
| --- | --- |
| Explain inline with Mermaid | An agent that can write Mermaid. A compatible viewer displays the diagram. The source is editable and needs no project scripts. |
| Create a standalone SVG | An agent that can read the skill and write the file. A browser or SVG viewer can display it. |
| Edit an existing drawing | The current drawing and write access to that file. The agent asks for the original when it cannot locate it. |
| Run the included layout generator | Node.js 18 or later. The generator works offline and uses only the standard library. |
| Edit boards directly in Obsidian | Your vault, the Excalidraw plugin and the Obsidian CLI enabled for the running app. [Integration guide](skills/explain-by-drawing/references/obsidian-excalidraw.md) |

## Run a worked example

From the repository root, run the following command with a new output directory.

```sh
node skills/explain-by-drawing/scripts/draw.cjs skills/explain-by-drawing/assets/examples/01-sequence.json token-board
```

Open `token-board/board.svg` in a browser. To move the shapes and labels yourself, open `token-board/board.excalidraw` in Excalidraw. The worked examples also cover a revision cycle, a comparison and a round trip between two machines. [Worked examples](skills/explain-by-drawing/references/worked-examples.md) · [Layout components](skills/explain-by-drawing/references/components.md) · [Lesson planning](skills/explain-by-drawing/references/lesson-plan-and-review.md)

## Build a linked lesson

From the repository root, choose a new destination and run the following commands.

```sh
node skills/explain-by-drawing/scripts/series.cjs skills/explain-by-drawing/assets/series payment-lesson
node skills/explain-by-drawing/scripts/check-series.cjs payment-lesson
```

Open `payment-lesson/card-payment-map.svg` in a browser. Follow a detail chip and use its return link. Keep the SVG files together when sharing. Edit the matching `.excalidraw` files in a compatible editor. Wiki-link navigation depends on the host. A PNG is a static preview.

For a single custom page, try these commands.

```sh
node skills/explain-by-drawing/scripts/layout.cjs skills/explain-by-drawing/assets/page/photo-upload-page.json upload-lesson
node skills/explain-by-drawing/scripts/render.cjs upload-lesson/photo-upload-page.svg upload-preview.png
```

Only the second command needs a browser. Set `BROWSER_PATH` if automatic discovery fails. Render trusted files only. The generators require an existing parent and a fresh destination under the working directory, system temporary directory or an explicit `EXPLAIN_BY_DRAWING_OUT` root. A successful geometry check still leaves factual accuracy, link meaning and visual readability to review.

## Optional study memory

To resume a lesson across chats, copy `optional/continuous-study/` alongside `explain-by-drawing/`. Give the agent the path to your Obsidian vault and permission to maintain the relevant study notes. The optional helper that snapshots notes before an edit requires Python 3.9 or later. [Study memory instructions](optional/continuous-study/SKILL.md)

## Contributing

To evaluate how the agent chooses a representation, try the [format selection scenarios](tests/format-selection.md). For a drawing or activation issue, include the prompt, the agent and model you used, and what you expected to see. A small example with invented data makes it easier to reproduce the problem. To check a change to the generator, run the following command and inspect the affected drawing at reading size.

```sh
node skills/explain-by-drawing/scripts/verify.cjs
node tests/examples.cjs
```

The second command builds every example twice, compares the exports, checks preview dimensions and assembles both linked sets. The first command reports blocked filesystem checks separately and exits with status 2 when the host denies link creation. Run it on a host that permits links before treating the suite as complete.

## License

The skills, scripts and examples are distributed under the [MIT License](LICENSE).
