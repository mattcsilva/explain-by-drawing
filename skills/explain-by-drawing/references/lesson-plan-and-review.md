# From a question to a board

Use this short plan while authoring. Prepare it before positioning the elements, using the information already available from the user.

## Plan each board

1. **Question.** What will the reader be able to answer after looking at the board?
2. **Answer.** Write one accurate sentence that answers the question. Check it before drawing.
3. **Example.** Which request, object, value or situation will you follow from beginning to end?
4. **Prerequisites.** Which terms or symbols will the reader need? Give the meaning in familiar words, its role in the mechanism and an example before depending on it.
5. **Relationship.** Is the question about a sequence, repetition, comparison, location or another relationship? Choose the arrangement accordingly.
6. **Connections.** For every arrow, trace the source, what moves or changes and its destination. For independent cases, specify what changes and what stays comparable.
7. **Limit.** Which condition, omission or simplification could lead to a wrong conclusion? Put it next to the relevant part.

For a question about where a test runs, follow a test request from a laptop to a remote machine and follow its result back. Put the running test inside the remote machine, and explain interface, network and process as the reader encounters them. What happens to the running test during a disconnection depends on the session and whether the remote machine stays on.

## Teach prerequisites at the point of use

When one definition introduces another unfamiliar term, explain the underlying idea. Show a short ordered list of numbers when introducing a vector. Then show how the next component uses those numbers. A synonym alone rarely explains an operation.

If foundations compete for space with the main mechanism, put them on a supporting board before the one that uses them. Show where to resume the main example. A term marked “covered” in the study record tells you what was presented. Use evidence of understanding to decide how much review the reader needs.

State the depth of the picture precisely. A comparison might illustrate the effect of context, for instance. Explain the attention calculation on a separate board if the reader asks how the model produces that effect.

## Choose a representation

Sketch the relationship that answers the question. For an exchange, line up participants and trace the messages in time. For a decision, put the condition on the path it selects. For a transformation, show the same object at successive stages. For a geometric claim, mark the correspondence on the shapes. See [drawing decisions](drawing-design.md) and the [optional board layouts](components.md).

Keep one question per board when that improves readability. To expand an overview, name the part being opened, carry in its input, show the operation at a finer scale, then carry its output back. Use the same label on the overview and detail and give a return cue that works in the delivered format (a matching panel label, a frame name or a file link). Place any prerequisite before the first step that uses it.

For example, the token overview has an arrow labeled “look up vector.” To open it, carry the example ID 42 into a small drawing of the lookup table. Show neighboring IDs and their invented rows, mark row 42, and trace its three values back to the overview's vector. The detail now explains what “look up” does. Keep the training of those values for a question about training.

## Review the content and the image separately

**Content review.** Follow the example like a first-time reader. Can you identify each transformation's input, operation and output? Is there an unexplained jump? Can you identify how each state is reached? Check whether the conclusion follows under the stated conditions, what ends the loop and where a failure goes.

**Image review.** Open the render at reading size on the intended display. Check text, arrowheads, contrast, margins, footer and reading order. A geometry check catches some layout errors. Checking the facts and understanding the actual reading experience require separate reviews.

When either review reveals a problem, fix the cause and render again. A dense sentence can become two stages. An arrow can have its own corridor. An unfamiliar term can gain a worked example.

## Common failures and repairs

| Finding | Repair |
|---|---|
| An outer box hides an arrow | Draw containers first and put visible connections above them. |
| An arrow crosses a sentence | Reserve one corridor for the connection and nearby space for its label. |
| A “pause” state is isolated | Show how execution reaches it, or attach the condition to the relevant part of the flow. |
| A stage consists of technical names | Give each central term a meaning, role and example where it first appears. |
| Several conditions crowd the footer | Move each condition closer to its part or give limits a supporting board. |
| Regenerating would erase annotations | Generate into a new directory, then reconcile the changes with the current board. |

Include a brief reading path when appropriate to the requested format. Add the reasons and conditions the picture leaves implicit. Record evidence of understanding only when the reader has supplied it.
