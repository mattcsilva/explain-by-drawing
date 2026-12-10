# Drawing an explanation

## One example from multiple angles

Suppose a queue delivers a reservation request named E7. The service saves a reservation, then crashes before acknowledging the delivery. In this example the queue retries unacknowledged messages. Let the reader's question determine which part to draw.

**Why did the queue send E7 twice?** Show the gap between the database commit and the acknowledgment. Read time from top to bottom.

```mermaid
sequenceDiagram
    participant Q as Queue
    participant S as Stock service
    participant D as Database
    Q->>S: Deliver E7
    S->>D: Record E7 and reserve one unit together
    D-->>S: Committed
    Note over S: Crash before acknowledging E7
    Note over S: Restart
    Q->>S: Deliver E7 again
    S->>D: Try the same transaction
    D-->>S: E7 already recorded, no change
    S-->>Q: Acknowledge E7
```

**When should the service reserve stock?** Show the decision inside that transaction. Assume stock is available. The database enforces a unique message ID. The insert ignores a duplicate and reports whether it added a row.

```mermaid
flowchart TD
    A["Begin transaction"] --> I["Try to record E7"]
    I --> B{"New ID?"}
    B -->|Yes| C["Reserve one unit"]
    B -->|Already recorded| D["Keep the current stock"]
    C --> E["Commit"]
    D --> E
    E --> F["Acknowledge E7"]
```

**What survived the crash?** Draw five units and move one into the reserved group. Cross out the running process while leaving the saved ID and the reservation visible. On retry, compare with a service that blindly repeats the change. One side has one reserved unit, the other has two. A pair of snapshots works on paper. A simulation can let the learner choose the crash point.

Use just the view that answers the question. If the reader asks both why the retry happened and why it was safe, connect the two views at E7. Keep the example's scope clear. The unique ID and the stock change commit together, and the ID remains stored throughout the retry window. A failed transaction must recover before the service acknowledges success.


## Use space to express a relationship

Nest parts inside a boundary when they belong to the thing it represents. Label the boundary with its meaning, such as a machine, process or responsibility. An arrow can indicate order, cause or transfer. Label it with an action or with the item being carried so readers can tell which relationship you mean. Use an undirected line for an association.

Give the main path one reading direction. Give outgoing requests and returning results separate paths when that prevents a crossing. Put each label close to its arrow in the space between boxes. Keep comparable cases in the same arrangement and change only what the reader needs to compare. Check whether proximity or relative size might imply a false relationship.

Identify roles in words as well as color. Give the question and the central parts the most visual weight. Keep any condition that changes the answer visible at reading size.

For editable boards, see [board style](board-style.md). The fixed generator supplies four layouts with calculated spacing. Trace the proposed arrangement with the example before adapting it. In the paragraph-revision example, the four-step cycle shows a draft that still needs work. To explain when review ends, draw the decision at “Check the draft” with one path to revision and one to a finished draft. [Components](components.md) · [Lesson plan](lesson-plan-and-review.md) · [Worked examples](worked-examples.md)

## Suggested visual settings

Start with a light background, dark text, a restrained palette and space around each connection. Adapt to the material and the reader's preferences.

- Try `#fffdf7` for the background and `#243447` for the text. Accent colors include blue `#1971c2`, green `#2b8a3e` and amber `#b46514`.
- For a hand-drawn board in Excalidraw, try a handwriting font, a stroke width around 2 and roughness around 1.
- On a board near 1080 × 760, try 34–38 for the title, 24–28 for component names and 18–23 for arrow labels. Adjust after viewing the board at the intended size.
- Reserve margins and gaps for arrowheads and labels. Split a dense board into stages while preserving legibility. When text does not fit, enlarge the card or split the board. Do not shrink the text.
- Leave space for the application interface when framing the drawing. Inspect the export and, when available, the board in the application.

Use recognizable shapes for physical objects when their appearance helps the reader identify them. Keep every mark that you add tied to the explanation.

## Worked decision

“Will my remote test stop if my internet connection drops?”

Place the laptop and the remote development environment in separate regions. Put the running test inside the remote region. Show commands traveling out and results traveling back. Break the connection visually, then show the conditions for continued execution. The task must survive its session and the remote environment must keep running.

Compare that situation with stopping the remote environment itself. Draw the running process and the stored files as separate objects so the reader can trace what happens to each. Verify the actual product and configuration before applying the example to a deployment.

## Review the drawing

Read the board at presentation size. Can you locate the parts, follow the example and point to the condition that changes the outcome? Check arrowheads, crossings, clipping and which parts sit inside each boundary. Make sure the meaning survives when colors are hidden.

Report learning outcomes only when the user has demonstrated them. Feedback on the presentation describes the presentation. An average effect from a study can inform the design while the individual reader's understanding still requires its own evidence.
