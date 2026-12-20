# MandapMind · AWS Winter Hacks

**[Open the complete project](MandapMind-Pro/)** · [Architecture](MandapMind-Pro/docs/ARCHITECTURE.md) · [AWS deployment](MandapMind-Pro/docs/DEPLOY.md) · [Demo](MandapMind-Pro/docs/DEMO.md)

![Wedding creation and three venue options](MandapMind-Pro/docs/create.jpg)

Run the current application from the repository root with Node.js 20.20 or later.

    cd MandapMind-Pro
    npm ci
    npm test
    npm start

Open http://127.0.0.1:5173/events. On Windows, double-click start.cmd inside MandapMind-Pro.

## The winter seating test

400 guests → 8 late arrivals → 2 occupied tables closed → **408 seated, 20 moved, 12 open places**. See the Audit page for saved-plan checks and AWS Lambda Powertools metrics.

![Recomputed seating metrics](MandapMind-Pro/docs/audit.jpg)

The current release is in MandapMind-Pro. MandapMind, MandapMind-backup and Studio are earlier prototypes preserved for project history. Local use requires no cloud credentials. The optional AWS infrastructure template must be deployed in an authenticated account.
