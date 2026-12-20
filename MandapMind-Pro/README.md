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

## Strands Agents with local Ollama

Install Python 3.12 and [Ollama](https://ollama.com/download/windows). Open Ollama and stop any old MandapMind server. Run these commands from MandapMind-Pro on Windows.

    npm ci
    .\setup-strands.cmd

Setup creates a Python environment, installs the SDK, pulls qwen2.5:0.5b, runs a real preview check and launches the app. On later runs use start.cmd with Ollama running. In AI planner select **Strands + Ollama · local AI** under Interpreter. Enter **Close tables 1 and 2**. Confirm the reply names Strands before reviewing and applying changes. For a larger model set OLLAMA_MODEL to qwen2.5:3b before setup and on later launches.

On Linux or macOS with Ollama running and Node dependencies installed:

    python3 -m venv .venv
    .venv/bin/python -m pip install -r requirements-strands.txt
    ollama pull qwen2.5:0.5b
    node check-strands.cjs
    npm start

The test uses an isolated 400-person fixture. Expect 20 moves and zero waiting. Run it separately from npm test. No AWS keys are needed. Use fictional data and verify suggestions before approval.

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
| AI | Local intent classifier, optional Strands + Ollama, direct Ollama or Bedrock CLI | Local classifier in Lambda, optional Bedrock Converse |
| Operational evidence | AWS Lambda Powertools metrics in the terminal and Audit page | Same metrics emitted to CloudWatch Logs |
| Access | Single local organiser | HTTPS and a single manager credential |

**AWS open-source integration.** The server uses [Powertools for AWS Lambda (TypeScript)](https://github.com/aws-powertools/powertools-lambda-typescript) in telemetry.cjs to generate Embedded Metric Format records from actual previews, saves and audits. Open Audit to see the generated record without AWS credentials. Local logs do not imply a live cloud deployment.

[Architecture and decisions](docs/ARCHITECTURE.md) · [Windows and AWS deployment](docs/DEPLOY.md) · [Operator guide](docs/OPERATIONS.md) · [Demo script and submission notes](docs/DEMO.md)

## Limitations and credits

Designed for a single organiser and fictional demonstration records. The comfort model is a simulation. Explicit access flags do not certify physical accessibility. The planner can leave guests waiting when a different global solution exists. QR codes are lookup references, not identity verification. The cloud target is a password-protected demonstration, not a multi-tenant service. Do not put real guest records in a public repository.

Three.js, DM Sans, Playfair Display, Papa Parse and qrcode-generator notices are in vendor. AWS Lambda Powertools is installed via the lockfile. AI assistance included ChatGPT/Codex for code, test design and documentation. Review the full list of tools used by the team before submission.
