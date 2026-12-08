# Hand the drawing to another agent

Use this when one agent coordinates a set of boards and another agent draws them. It is optional: a single agent can follow the rest of the skill alone.

## Who does what

- **The coordinator decides the facts.** It reads the sources, writes the final texts and tags each reason.
- **The drawing agent handles geometry, rendering and review.** It places the elements, builds the board, looks at the picture and reports. If a fact looks wrong or unclear, it reports the problem and does not change the fact.
- **The coordinator opens every picture.** A report that says "passed" is not enough.

## Write a complete brief

The drawing agent does not see your conversation. Put everything it needs in the brief:

```
You are drawing ONE board. You do not decide facts: every text below was verified by
the caller. If a fact looks wrong or unclear, report it; do not change it.

Where you may write: <new folder>. Never overwrite a folder from an earlier round.
Tooling: <generator command>; for a board of rows of cards, write `row` and `connect` elements (see free-layout.md). Preview: <command that makes the picture>.
Rules: <language>. Text never smaller than <size>. If text does not fit, enlarge the
card or split the board; never shrink the text. Every reason keeps its tag (R, C or I).

Board: <the question the board answers>
Title: <exact text>
Conclusion: <exact text>
Terms used on this board: <term: definition, one per line>
Content: <cards or steps with their final texts, each with its tag and source>
Links: <allowed targets: board names and https URLs>

Reviews, both before you report:
1. Read the board as someone who has never seen the subject. List every term that is
   not defined where it first appears.
2. Open the picture at reading size. Look for clipped text, arrows that cross text,
   overlaps and thin margins.
3. List every linked element and its target; targets only from the list above.

Report (under <N> lines): folder, picture path, size, geometry result, what you checked,
every text you shortened or changed (exact before and after), remaining issues.
```

## Change a board in rounds

After the first build, change exact texts and nothing else:

```
Make v<N> from v<N-1> (new folder; earlier versions untouched; same tooling and rules).
Change exactly these, and nothing else:
1. <element> must read exactly: <text>
2. ...
Re-run the geometry check, open the picture at reading size, and check the links.
Report in under <N> lines: folder, picture path, size, geometry, link counts.
```

Each round writes a new folder, so a mistake is easy to undo. Say "everything else identical" every time.

## Review what comes back

- Open the picture yourself.
- Compare the text with what you sent. A drawing agent that shortened a text to make it fit has removed a fact.
- Check the link counts and targets.
- Do not accept "looks good" as a review. Ask what it checked.

## Common failures and repairs

| Finding | Repair |
|---|---|
| The agent shortened a text | Ask for a bigger card or a split board. Restore the exact text. |
| The agent changed a fact | Restore it. Tell the agent to report doubtful facts instead. |
| A later round undid an earlier fix | Keep the fixes in the brief, not in the conversation. |
| The report says "passed" and the picture has clipped text | Look at the picture at reading size before you accept. |
