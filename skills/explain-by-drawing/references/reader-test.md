# Test the boards with a cold reader

A board can look clear to the person who drew it. A cold reader is an agent that has only the boards and a role, and that answers questions from them. Use it before you share a set of boards.

## Set it up

1. Choose the roles. Two usually find different gaps, for example a developer new to the subject and an operator who has to act on it.
2. Write 10 to 15 questions from what the boards are meant to answer. Include at least one question whose honest answer is "the boards do not cover this".
3. Give each reader only the boards, as text and as pictures if the reader can view images.
4. Tell the reader to answer "NOT ANSWERED BY THE BOARDS" when a board does not say, and never to use outside knowledge.

## The prompt

Fill in the angle brackets.

```
You are a cold reader in a comprehension test. Role: <role>, who has never heard of
<subject>. You know <general background>. You do not know <the subject, its team or
its tools>.

Rules:
- Use only these files: <the boards as text and, if you can view images, as pictures>.
  Do not read any other file, search, or use the network. Read-only.
- Answer from the boards. If they do not say, answer exactly:
  NOT ANSWERED BY THE BOARDS. Never guess and never use outside knowledge.
- If a statement carries a tag (R, C or I), say which one.
- Cite the board for every answer.

Questions (answer each in 1 to 4 sentences):
1. <what must the reader do first, and what is already done for them>
2. <what happens on a common failure>
3. <what is covered, and what is not>
... (10 to 15 in total)

Then add three sections:
A. TERMS: up to 8 terms you did not understand even after reading the board where
   they appear.
B. CONTRADICTIONS OR DOUBTS: anything inconsistent between boards, or a claim you would
   not trust, and why.
C. FOLLOW-UPS: the three questions you would still ask the authors.

Finish with one line: "Comprehension: X of N answered from the boards."
```

## Read the results

- A "NOT ANSWERED" for a question the boards should answer is a gap. Add the missing fact or definition.
- A term in section A needs a definition where it first appears.
- A doubt in section B is a candidate for a wrong or overstated claim. Check it against the source before you change the board.
- A follow-up that two readers ask is a missing board or card.

Turn each finding into an exact-text change in the next round (see [helper brief](helper-brief.md)), then run the test again on the changed boards.

## What the test does not show

The readers are models. The score measures coverage and clarity for a model reader and does not replace a person. A good score does not make a claim true: check the facts against their sources separately. See [evidence tags](evidence-tags.md).

## What the test found on a real run

Two readers (one developer, one SRE) answered 11 of 12 questions from two boards. Both gave "NOT ANSWERED BY THE BOARDS" to the question the boards did not cover, and both flagged the same defect: two boards used different wording for one rule. Readers also noticed a path that existed only in a sentence and a link chip that looked like a caption. Fix each as an exact-text or drawing change, then test again.

## Common failures and repairs

| Finding | Repair |
|---|---|
| Readers answer from outside knowledge | Tighten the rules and name the only files they may read. |
| Every answer is covered | Add a question the boards do not cover, to confirm the reader says so. |
| Readers agree on a wrong answer | Check the source. The board may be wrong in a way that sounds right. |
| The score does not change after a fix | Check that the readers received the new boards. |
