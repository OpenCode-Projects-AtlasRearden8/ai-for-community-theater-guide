# The Volunteer Theater Paperwork Handbook

A free, plain-English manual for volunteer community-theater directors and stage managers who are buried in audition forms, rehearsal schedules, programs, budgets, rights questions, and publicity.

This is not a book about directing actors. It is a practical operations guide for the paperwork that surrounds the art: how to collect information once, keep one source of truth, confirm rights before announcing a show, use AI for drafts without losing your company's voice, and hand a volunteer a packet they can actually use.

Built and maintained by **Asdale Dynamics, LLC**.

## Who it is for

- Volunteer directors at small community theaters, usually 50 to 200 seats.
- Stage managers holding the schedule, call times, and communication together.
- Producers and board volunteers handling money, rights, and publicity.
- First-time directors who need a repeatable process, not a lecture.
- Small companies with no paid administrative staff and no software budget.

## What is inside

Six main chapters and three printable tools:

1. [Start Here](docs/01-start-here.md) — the four piles, three rules, privacy, roles, and an eight-week season.
2. [Auditions and Casting](docs/02-auditions-and-casting.md) — notices, forms, signups, callbacks, casting, and kind communication.
3. [Rehearsal Schedules](docs/03-rehearsal-schedules.md) — availability, conflict matrices, scene units, tech week, and changes.
4. [Budget and Rights](docs/04-budget-and-rights.md) — simple budgets, break-even math, rights verification, and a publicity gate.
5. [Publicity and Voice](docs/05-publicity-and-voice.md) — press releases, social posts, programs, accessibility, and tone.
6. [Templates and Prompts](docs/06-templates-and-prompts.md) — copy-ready language for auditions, schedules, rights requests, and publicity.

Printable tools:

- [Printable audition packet](docs/printables/audition-packet.md)
- [Printable rehearsal calendar](docs/printables/rehearsal-calendar.md)
- [Rights-verification checklist](docs/printables/rights-checklist.md)

The `site/` folder contains a static HTML version generated from the Markdown. It works offline and has no accounts, tracking, or external services.

## Usage

No dependencies are required. Node.js 20 or newer is recommended for the build and tests. Python 3 is enough to serve the static site.

**Run the automated checks:**

```bash
npm test
```

**Build the static HTML site from the Markdown:**

```bash
npm run build
```

**Serve the site locally, then open http://localhost:8000:**

```bash
python3 -m http.server 8000 --directory site
```

**Print a page:**

Open one of the printable pages in a browser and use the browser's print command. For example:

```bash
python3 -m http.server 8000 --directory site
```

Then open `http://localhost:8000/docs/printables/audition-packet.html`, `http://localhost:8000/docs/printables/rehearsal-calendar.html`, or `http://localhost:8000/docs/printables/rights-checklist.html` and print.

**Check the build without serving it:**

```bash
npm run build && npm test
```

The tests are offline. They check the required content, local links, word counts, license, site build, and forbidden stub markers.

## How to use the guide

If you are starting a season, read [Start Here](docs/01-start-here.md) first and create a production folder. If you are already in the middle of a production, jump to the chapter that matches the problem in front of you.

A simple first hour:

1. Create one production folder with `auditions`, `rehearsals`, `budget_and_rights`, `publicity`, `program`, and `show_files`.
2. Fill in a one-page production status: show, dates, director, stage manager, rights status, and next three deadlines.
3. Print the audition packet, rehearsal calendar, and rights checklist.
4. Agree that the production folder is the source of truth.
5. Confirm rights before any public title announcement.

## What this guide does not do

It does not provide legal, financial, tax, or safety advice. It does not grant performance rights or confirm that a show is available. It does not replace the publisher, licensing house, venue, accountant, or an attorney who knows your situation. It is a record-keeping and drafting system that helps you ask better questions.

It also does not require an AI service. The prompts are there for people who choose to use one. Every task in the guide can be done with paper, a text editor, and a spreadsheet.

## Project structure

```text
.
├── docs/
│   ├── 01-start-here.md
│   ├── 02-auditions-and-casting.md
│   ├── 03-rehearsal-schedules.md
│   ├── 04-budget-and-rights.md
│   ├── 05-publicity-and-voice.md
│   ├── 06-templates-and-prompts.md
│   └── printables/
│       ├── audition-packet.md
│       ├── rehearsal-calendar.md
│       └── rights-checklist.md
├── scripts/
│   └── build.mjs
├── site/
│   ├── assets/
│   │   ├── style.css
│   │   └── print.css
│   ├── docs/
│   └── index.html
├── test/
│   └── content.test.mjs
├── LICENSE
├── README.md
├── STATUS.md
└── package.json
```

## Editorial rules

- Plain English. No hype, no jargon walls, no condescension.
- One source of truth for every production.
- Rights before publicity.
- AI drafts; a named human checks facts, rights, and tone.
- No personal data, secrets, or API keys in the repository.
- Printable tools should work on paper, not just on a screen.
- Keep the scope small enough to finish properly.

## License

MIT License. See [LICENSE](LICENSE).

Copyright (c) 2026 Asdale Dynamics, LLC. Credit: **Asdale Dynamics, LLC**.
