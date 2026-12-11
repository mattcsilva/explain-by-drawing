---
name: explain-by-drawing
description: "Teach through drawings and explanations that refer to what the learner can see. Use when someone asks for a visual explanation, a diagram, an update to a drawing or a walkthrough of an existing visual. Requests include 'draw how it works', 'desenha pra eu entender' and 'mostre isso em um esquema'. Choose from Mermaid flowcharts and sequence diagrams, annotated drawings, editable boards or interactive demonstrations. Skip requests for text alone."
---

# Explain by Drawing

Teach the answer through a drawing and words that help the learner read it. Show the relationship in the drawing. Explain what to notice and why it matters to the learner's question. Honor the requested format, language, destination and depth. Prioritize accuracy, explanatory power, legibility and usability. When alternatives serve the reader equally well, choose the one that takes less work to produce and maintain.

## Understand the task

Distinguish creating a visual, editing one and walking through an existing one. For a walkthrough, read the drawing and refer to its marks. For an edit, locate the original, preserve its format and annotations unless asked to change them, and keep a recoverable copy. Reconcile recent edits before saving.

Check only the capabilities needed for the requested result. Proceed when feasible. If a tool is unavailable, try another route that meets the request. Ask only for missing essentials. Explain blockers and ask before substituting a different explicit format, file or destination.

## Choose the representation

Follow one concrete example. Decide what the reader must be able to point to, trace, compare or change. Use any suitable diagram convention or available tool. These examples are starting points.

| What matters | A possible way to show it |
|---|---|
| Which path follows a decision? | A flowchart with a question at the fork and conditions on the outgoing paths. Mermaid `flowchart` works well inline. |
| Who sends what, and when? | A sequence diagram with one lifeline per participant. Use Mermaid `sequenceDiagram` for calls, replies, waits, retries or concurrent work. |
| Which changes are allowed? | A state diagram with events on transitions, such as Mermaid `stateDiagram-v2`. |
| What belongs where? | A map with boundaries, a component diagram or an entity relationship diagram. |
| What actually changes? | Draw the objects, values or geometry before and after. Keep identities and positions recognizable. Use aligned marks or a table for quantities. |
| What if one condition changes? | Compare two static cases or let the reader vary the condition if interaction helps and the destination supports it. |

Choose the delivery separately. A sequence diagram can live in Markdown, on an editable canvas or inside a larger lesson. Use inline Mermaid when it communicates the relationship well in the destination. Its source is already editable. Consider SVG for precise geometry, Excalidraw for moving objects by hand, or an interactive view for exploring behavior.

Use one view when it answers the question. Combine views when they explain different things, such as message order and the contents of a cache. Reuse names and IDs across views. On follow-up, keep recognizable elements and change the representation if the new question calls for it.

## Compose and teach

- Put the explanation where the reader encounters the evidence, as an annotation on the drawing or prose next to it. Refer to a specific arrow, value, position or change and explain its consequence. For example, if a queue timeline shows “saved” before a crash and “acknowledged” never happens, explain why the queue delivers the same message again even though the first save succeeded. A title that names the topic leaves that question open.
- Lead with the answer. Match the learner's language in labels, captions and explanations. At first use, give each essential term a plain meaning, role and concrete example. Teach its prerequisites first, respecting any requested omissions. For calculations show inputs, units, operation and meaning. For analogies show the correspondence and its limits.
- Draw the evidence. Mark corresponding parts on shapes, put conditions on branches, show where a loop exits, or track a value through a transformation. When execution or storage matters, show where it happens, who controls it and what survives interruption.
- Use fictional data for illustrations when none is supplied. Label assumptions, simplifications and limits. Verify specialized, changing or consequential claims against appropriate sources.
- For depth, open the exact operation that needs explanation. Carry the example into that detail, show the intermediate change and point back to where its result is used. Keep the route readable. Invite a prediction when useful. Provide the full explanation directly when requested.

## Review and deliver

1. Trace the example through the drawing and its explanation. Can the reader point to the evidence for the answer? Do the nearby words explain how that evidence leads to the result? Repair whichever part leaves the reader guessing. Check relevant alternatives and failure paths.
2. Inspect at reading size when possible. Check labels, arrows, contrast, clipping and reading order. Check Mermaid syntax and participants. Exercise interactive controls and verify resulting states. Report relevant verification limits accurately when the response format permits.
3. Deliver the drawing and its explanation together. An annotated board or an inline diagram with accompanying prose can be the whole lesson. With several views, guide the reader from the relevant detail in one to the next. When the lesson lives in a file, point the reply to its starting place. Honor explicit requests for source alone or a drawing without commentary. Add another format only for a concrete viewing or editing need. Verify saved destinations, assets and navigation.
4. Avoid duplicate work. Reuse one source for related exports. Let tools generate repetitive geometry or serialization and inspect their results. Keep intermediate exports out of the answer unless needed. Preserve visual review even when generation is automated.

## Consult only relevant references

- [Drawing decisions](references/drawing-design.md) shows different views of the same example. For complex lessons, see the [lesson plan](references/lesson-plan-and-review.md) and, when useful, [evidence tags](references/evidence-tags.md).
- [Optional board generators](references/components.md) produce Excalidraw and SVG together. Their templates and limits apply only to those tools. For work directly in Obsidian, see the [integration guide](references/obsidian-excalidraw.md).

## Optional study memory

When the user asks for continuity across sessions, or their workspace instructions already request it, use `continuous-study` if installed and an authorized destination is available. Discover it through the environment's skill catalog. Read the topic and its resume point before teaching. After a meaningful step, record concepts, questions, the learner's demonstrated understanding and the next step. Link the board to the relevant note and honor existing permissions.

The drawing workflow stands on its own. If requested study memory is unavailable, deliver the lesson and a short summary the learner can save. Keep creating the requested board separate from permission to create a vault, monitor other chats, publish content or execute a system depicted in a lesson.
