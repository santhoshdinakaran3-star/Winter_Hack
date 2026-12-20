# MandapMind · Winter wedding seating

A cold draught closes two occupied tables just after a family of eight arrives. Which guests actually have to move?

MandapMind helps a wedding organiser keep households together, preserve wheelchair access and avoid unnecessary moves. It previews the effect of each change and requires approval before writing it to the event.

![Create an event](docs/create.jpg)

## Run in three commands

Use Node.js 20.20+ and npm in this directory. No cloud credentials are needed for the default local workflow.

    npm ci
    npm test
    npm start

Open http://127.0.0.1:5173/events. On Windows, start.cmd also installs dependencies and launches the app. Do not open index.html directly.

## Reproduce the winter challenge

1. Create a wedding with the 400-person sample. Choose a stage and click a table in the 3D tour.
2. Visit Invitations. The sample uses 60 shared passes for five relatives each and 100 solo passes. Check in a single member without recording the whole family.
3. Choose Live event → Late family of 8 → Apply changes.
4. Open AI planner and select Local classifier only. Ask “Close tables 1 and 2”. Review the affected families, then approve.
5. Open Audit and expand the metrics. In this fixture, 408 guests are seated, 20 moved tables, 12 places are free and nobody is waiting. The 20 previously assigned to the closed tables all had to move. This is a result for the supplied example, not a general optimality claim.

![Server-side seating audit](docs/audit.jpg)

## What runs where

| Feature | Local run | AWS deployment target |
|---|---|---|
| UI and API | Node on loopback | API Gateway HTTP API and Lambda |
| Persistence | Versioned event files | DynamoDB conditional writes |
| AI | Local intent classifier, optional Ollama or Bedrock CLI | Local classifier in Lambda, optional Bedrock Converse |
| Operational evidence | AWS Lambda Powertools metrics in the terminal and Audit page | Same metrics emitted to CloudWatch Logs |
| Access | Single local organiser | HTTPS and a single manager credential |

**AWS open-source integration.** The server uses [Powertools for AWS Lambda (TypeScript)](https://github.com/aws-powertools/powertools-lambda-typescript) in telemetry.cjs to generate Embedded Metric Format records from actual previews, saves and audits. Open Audit to see the generated record without AWS credentials. Local logs do not imply a live cloud deployment.

[Architecture and decisions](docs/ARCHITECTURE.md) · [Windows and AWS deployment](docs/DEPLOY.md) · [Operator guide](docs/OPERATIONS.md) · [Demo script and submission notes](docs/DEMO.md)

## Limitations and credits

Designed for a single organiser and fictional demonstration records. The comfort model is a simulation. Explicit access flags do not certify physical accessibility. The planner can leave guests waiting when a different global solution exists. QR codes are lookup references, not identity verification. The cloud target is a password-protected demonstration, not a multi-tenant service. Do not put real guest records in a public repository.

Three.js, DM Sans, Playfair Display, Papa Parse and qrcode-generator notices are in vendor. AWS Lambda Powertools is installed via the lockfile. AI assistance included ChatGPT/Codex for code, test design and documentation. Review the full list of tools used by the team before submission.
