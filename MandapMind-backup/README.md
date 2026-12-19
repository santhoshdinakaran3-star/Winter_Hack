# MandapMind
Extract all files and open index.html in Chrome. Click Late family, then Close T1 & T2. Reset to repeat. In PowerShell inside this directory run node test.js (Node 22 recommended). No npm dependencies.

The 80 synthetic groups each have five members. Families 1–6 and 81 require wheelchair access. Families 1–16 and 81 require warmth. Families 17 and 18 must sit separately. Table assignments represent whole families, not individual chair locations. The hall is schematic. Verify real accessibility separately.

solver.js preserves existing valid assignments and tries the most suitable remaining table for each displaced group. This greedy method may leave families waiting when rearranging other groups could help. It does not prove optimality. In the supplied closure test all 20 guests on closed tables must move and nobody else moves.

## Next AWS milestone
Use a Node.js Lambda function. Upload lambda.zip with solver.js at its root and set the handler to solver.handler. Run a console test with {"late":true,"closed":[1,2],"previous":{}}. Expect statusCode 200 and total 408 inside body. Empty previous generates a fresh plan. To measure movement pass the prior seats object in previous. This is a test handler only. The page still runs locally. Before exposing an API add input validation and authorization, connect the page to the endpoint and persist versioned plans in DynamoDB. Remove test resources after use.

For the hackathon record actual results, label simulated data, disclose AI assistance including ChatGPT and review the code before publishing.
