# Winter Hacks · Shaadi Seating Solver

## Short write-up

When a cold draught makes two tables unusable, a wedding manager has minutes to move families without losing track of access needs. MandapMind models a 440-place hall, issues shared family passes and previews changes before staff commit them. A constrained planner checks access, warmth, table capacity and family conflicts. In our 400-person test, eight late arrivals joined and both affected tables closed. The revised plan kept all 408 guests seated and moved 20 existing guests.

AWS Lambda Powertools captures the plan counts in Embedded Metric Format. Audit shows the metrics and the rules rechecked against the saved event. The repository includes an optional AWS deployment template for API Gateway, Lambda, DynamoDB and Bedrock. Describe those as deployed only after verification.

## Recording plan · 2 minutes 35 seconds

| Time | Screen and narration |
|---|---|
| 0–15s | Show the venue. “Four hundred guests, one late family and a cold draught. How many people must change tables?” |
| 15–40s | Show the sample event and a shared family pass. Check in one relative. |
| 40–60s | Show warmth and accessible tables. Add the late family of eight in Live event. |
| 60–95s | Type Close tables 1 and 2 in AI planner. Name the actual interpreter used. Show affected families and approve. |
| 95–125s | Show the new layout and Audit. Explain that all 20 displaced guests moved, while the other 388 kept their tables. |
| 125–145s | Expand View generated metrics. Show telemetry.cjs and the real Powertools output. Show the deployed stack only if it is live. |
| 145–155s | Close on the 408 seated and zero waiting result for this fixture. |

Use the public repository, an accessible YouTube video under three minutes and the final write-up. Disclose ChatGPT/Codex and any other coding assistants you actually used. Never show credentials or real guest records.
