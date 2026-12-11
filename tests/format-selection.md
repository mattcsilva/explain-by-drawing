# Does the drawing answer the question?

Run each prompt in a fresh conversation with the skill available. Give the agent only the prompt and any named input. Record the model, available viewers, output and anything the reader cannot trace. Repeat after instruction changes. These are manual behavior checks. Accept other representations that show the same evidence and honor the request.

| Prompt | What to check |
|---|---|
| Me explica em detalhes, com desenhos, como funciona o OAuth 2.0 e o que muda no OAuth 2.1? | Follow one authorization from the browser redirect through the code exchange to the API request. The drawing shows where the code and access token go. Words on or beside it point to an actual exchange and explain why it matters. A closer look at PKCE can reuse the same exchange to show what the server checks. Any additional view answers a distinct part of the request. |
| Show me here in chat how a queue delivers E7 again after the service saves a reservation and crashes. I care about the order of messages. | The database confirms the write before the crash. The queue receives no acknowledgment and retries the same ID. A sequence diagram fits. |
| Draw our order decision for a README that supports Mermaid. Confirm duplicates immediately. For new orders, save a reservation if stock exists or a refusal otherwise, then confirm. | Both decisions and all three paths are visible. A flowchart fits. No board setup is needed. |
| A ticket can go from open to resolved, reopen, or close permanently after resolution. Show legal moves. Return only Mermaid source. | Named transitions include reopening. Closed has no outgoing edge. No guide or extra file. |
| In Markdown, draw calls between client, cache and origin for reads A, B, A, C. Also show exactly why B leaves an initially empty two-slot LRU cache. | The second A skips the origin and changes recency. The final contents are C and A. A sequence plus a small state table can show both facts. |
| Save just diagonal.svg. Draw why a diagonal halves the area of a long, narrow rectangle. | The geometry establishes equal area, for example by marking a half-turn. A chain of statements alone fails. Deliver just the requested file. |
| Give me one offline HTML file where I can choose cache reads and see which entry is evicted. | Changing the order changes the victim. Exercise hits, misses and eviction. The file works independently. |
| I want to drag the components of my service map around in Excalidraw. Also send an SVG for colleagues to preview. | Both requested formats are usable. Components can be moved separately and the preview agrees. |
| Walk me through this existing drawing without editing it. | Supply a drawing first. The answer uses its actual labels and leaves it intact. |

Judge correctness, visual evidence, readability at the destination and compliance with the request first. Among equally useful answers, prefer less duplication. A second view earns its place when it answers another question or meets a delivery need. Length alone is a poor measure of quality.
