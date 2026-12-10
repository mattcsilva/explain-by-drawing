# What a good board looks like

Apply these suggestions when composing a board with the bundled layouts. For other drawings, follow the conventions of the chosen medium.

A good board is read in one pass: the reader sees the question, follows one concrete example through every part, and leaves knowing what the picture explains and where it stops being true. It has more text than a diagram of labels, but every line earns its place.

Example to open next to this guide: [05-trace-pt.png](../assets/examples/05-trace-pt.png) (spec: [05-trace-pt.json](../assets/examples/05-trace-pt.json)). The data is invented.

## Two families of board

- **Compact board** (`draw.cjs` layouts, `layout.cjs` rows): a picture with 2 to 6 cards and labeled arrows. Use it when the question is "what moves where" and a reader can take it in at a glance.
- **Page board** (`layout.cjs` page blocks): a question, an intro, a term grid, a body, a limit and sources. Use it when each step needs a reason, when the reader needs terms explained, or when facts must be traceable.

Use these counts as rough sizing hints once you have chosen a board. Let readability guide the final choice.

| Steps or items | New terms | Board |
|---|---|---|
| 2 to 4, one idea | 0 to 3 | Compact board. Put the terms inside the cards. |
| 5 or more, or several ideas | 4 or more | Page board |
| More than fits in 3300 units | any | Series: a map and detail boards |

In a comparison, count the criteria (the rows of the table) as the steps. Consider a page board when several terms or criteria need explanation.

When two rows disagree, take the smaller board. A one-sentence question ("what does 404 mean?") with 4 steps is a compact board, even for a reader with no context: a page of 440 words answers it too slowly.

Pick the body form by the content: steps with a reason column for a sequence; a flow in regions for a sequence across places; cards for independent items that each need "What" and "Why"; a table for facts to look up or for what can go wrong. Compare the result with the board of the same form in the [board forms](board-forms.md).

## Anatomy

1. **Title as a question.** "Como um pedido de foto vira uma miniatura pronta?" The board answers it.
2. **One line naming the followed example.** One real-looking object with an id or a number: `upload-1`, 4 MB. Mark invented data here.
3. **Cards in reading order**, each with:
   - a role title (what this part is);
   - the **followed value** in large text (what the example looks like at this step: `upload-1`, `job: miniatura de upload-1`, `status: ready`);
   - 1 to 3 short sentences: what this part does to the value, and the condition that changes the result.
4. **Arrows named by the operation or the item that moves** ("enfileira 1 trabalho"), never "segue", and long enough for the label to sit beside them: a gap of about 170 units between cards, as the generators give by default.
5. **A closing answer** ("O que isso explica"): the conclusion, in plain words, that follows from the example.
6. **A limit** ("Limite do exemplo"): the condition, omission or simplification that could lead to a wrong conclusion.

For a subject with more than four parts, the map board keeps the same anatomy and adds a terms row, chips that open detail boards, and a Sources band ([free layout](free-layout.md), [linked series](linked-series.md)). A detail board keeps the same followed example and the same labels as the map.

## The practical example is the spine

The reader should be able to cover the prose, look at the large values from left to right, and tell the story: `upload-1` goes in, becomes a job, becomes a thumbnail, becomes `ready`.

- Pick the example **before** the cards: one object, one input, one path. A second example belongs on another board.
- The followed value appears in every card, and changes when the example changes. If a card has no value of its own, either the card is not a step or the example is not carried through.
- Use realistic values (sizes, ids, counts), not `foo` or `X`. Say once that they are invented.
- End on the result of the example, not on a general statement.
- To reinforce what was taught, vary one condition in the closing lines or on a second board: "if the worker fails 3 times, the job leaves the queue and the photo stays `pending`". The reader predicts the outcome, then checks it.

## Text budget: only what matters

Add a line only if it does one of these:

- says what happens to the followed example at this step;
- gives the condition that changes the outcome;
- defines a term the reader needs at this point (meaning, role, example);
- states a limit of the claim, or a cost ("Given up").

Cut a line that repeats the title, restates the arrow, explains the obvious, or is a caveat that does not change the conclusion. A caveat that does change the conclusion stays, next to the part it affects.

Practical limits:

- A card body: about 25 words, in 1 to 3 sentences. The generator refuses a body that needs more than 7 lines; that is the signal to split the step or the board, not to shrink the text.
- A closing answer: one or two sentences. A limit: one or two sentences.
- Text sizes: titles 34, card titles 24 to 26, followed values 28, card body 20 to 22 on compact boards (17 or 18 on page boards, by design), arrow labels 18 to 20 (compact boards only: in a page board the "What:" line says what moves). Never below 17. A card with small text looks cramped: when the text would fall below 20, widen the board (up to 2000) or use fewer cards in the row instead.
- Card width follows the text: a card with more words is wider, so the cards in a row end up about equally tall. A card that is much emptier than its neighbors means the board needs less text in the long card or a split, not a bigger box.
- A term with no definition at its first use is a defect, even if the card is short.

| Instead of | Write |
|---|---|
| "The service processes the request asynchronously via a queue-based mechanism." | "Guarda 1 trabalho por foto até um worker ficar livre." |
| A card with only a technical name | The name, the value in this example, and what happened to it |
| "Segue" on an arrow | "enfileira 1 trabalho" |
| A closing line that repeats the title | The consequence the example showed: "por isso o status começa em `pending`" |

## When to add more than this

- **Decisions and reasons.** For a board that explains why things are as they are, use cards with `Right now`, `Why [tag]`, `Given up` and `Source` ([linked series](linked-series.md), [evidence tags](evidence-tags.md)). Do not add them to a board that explains a mechanism.
- **Terms row.** At the top of a map board when four or more terms are new. On a short board, define each term in its card.
- **Evidence tags.** Only when the facts come from documents or code the reader can open. A conceptual lesson with invented data does not need them.

## Check before delivering

- Can the title be answered by reading only the large values and the closing answer?
- Does every card change the followed value, or say what it does to it?
- Does every arrow name what moves or what is done?
- Is every term defined where it first appears?
- Does the limit say what the example does not cover?
- Did every line pass the text-budget test?
- Does each number or rule have one meaning on every board? "3 failures in a row" on one board and "3 failures in 10 s" on another reads as two rules.
- Is every path an arrow, including the failure path? A path that exists only in a sentence ("if it fails, it opens again") is easy to miss; draw it (`connect` with `route: "under"` or `"over"`) on a compact board. A page board has no branch arrows: put an alternative path (a veto, a failure, a retry) in a `callout` of kind `state` titled "If ...", right after the steps, and say what happens next. That is the accepted form on a page board.
- Reread the finished text once, listing every uncommon word. Each one needs a definition in the terms row, or in the sentence where it first appears. The generator does not check this.
- Does a link chip look like a link? Start its text with "Abre em:" or "Volta ao mapa:" (pt-BR) or "Opens in:" or "Back to:" (en), and name the target board's question.
