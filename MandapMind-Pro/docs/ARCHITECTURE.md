# Architecture and decision boundaries

## Request and approval path

```mermaid
flowchart TD
  U[Wedding manager] --> B[Three.js and HTML workspace]
  B --> G[API Gateway HTTPS]
  G --> L[Lambda manager gate]
  L --> E[Event service]
  L --> I[Intent interpreter]
  I --> C[Local classifier]
  I --> A[Optional Amazon Bedrock]
  A --> V[Validate operation and IDs]
  C --> V
  V --> S[Seat families and calculate changes]
  S --> P[Review proposal]
  P -->|Approved PUT| E
  E -->|Check revision and solve again| D[(DynamoDB)]
  E --> M[AWS Lambda Powertools]
  S --> M
  M --> W[CloudWatch Logs]
```

The diagram shows the AWS target. The local edition substitutes serve.cjs for the API Gateway and Lambda adapter, files for DynamoDB, and stdout for CloudWatch. Both editions use the same constraints, planner, telemetry and frontend. Static assets travel through the same HTTPS endpoint in AWS, reducing moving parts for this small demo. A high-volume deployment would benefit from caching versioned assets at a CDN.

## Guest allocation

1. Group by family ID. Treat a family of one as an individual. Rank wheelchair access ahead of warmth, then unrestricted groups.
2. Retain prior tables only when compatible. A table holds ten people. The first eight tables have access. Warmth requests require a simulated score of at least 55. Closed tables and prohibited pairs are excluded.
3. Score remaining feasible tables for fit, protecting scarce accessible places. A household without a fit appears on the waiting list. The algorithm is greedy. A family larger than ten needs a manual split.
4. Reconcile movements using guest IDs across saved versions. Changes between seats at one table do not count as table moves. Audit checks capacity, access, warmth and separation and reports unseated guests separately.

## Storage, integrity and failure modes

Each wedding is an aggregate keyed by a random 16-hex-digit event ID. The cloud record holds a summary, payload and numeric revision. The server limits payloads to 370,000 bytes and rejects stale revisions with HTTP 409. DynamoDB performs a conditional PutItem with the expected revision. List reads use a paginated Scan intended for a small number of events. A high-volume product would partition by authenticated organisation and use Query. Local file persistence assumes one server process.

| Route | Purpose |
|---|---|
| GET /api/events | Event summaries |
| POST /api/events | New empty or sample event |
| GET /api/events/{id} | Current event |
| PUT /api/events/{id} | Validate, recompute and save with version check |
| POST /api/events/{id}/chat | Interpret a request and return a preview without saving |
| GET /api/events/{id}/audit | Recompute metrics from saved assignments |

Model output is restricted to seating intents. The assistant validates IDs against the typed numbers and event roster. A model cannot save a change. Ollama failures use the labelled local classifier. Bedrock failures are reported explicitly. Staff should review all previewed changes. Avoid putting names or private notes in prompts.

## Operating limits

Single shared manager, no self-service guest portal. The API checks credentials and same-origin writes. Public AWS deployment incurs request costs even for failed logins. Rate limits reduce bursts but do not cap spend. The IAM policy restricts data access to one table and model invocation to one model. Avoid sharing the password. A production rollout needs per-user identity, roles, data retention policy, monitoring and backups.

## Local Strands path

```mermaid
flowchart LR
  UI[AI planner] --> Node[Local Node API]
  Node --> Agent[Strands Agent]
  Agent --> Model[Ollama on loopback]
  Model --> Check[JSON and ID checks]
  Check --> Solver[Seating solver]
  Solver --> Preview[Review proposal]
  Preview -->|Manager approves| Save[Versioned event save]
```

Each message starts a fresh Python process and passes the prompt, action schema and model name through stdin. The agent has no tools or event history. Ollama receives the instruction and action format locally. Node checks identifiers and computes proposed assignments from the current event. The manager must review the meaning of the proposed instruction, as a model can misinterpret it. A failed Strands invocation returns no proposal. Only the separate direct Ollama mode falls back automatically. The AWS Lambda package does not run the Python agent.
