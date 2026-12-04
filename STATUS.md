# STATUS

## What was built

A complete beginner manual and static site for volunteer community-theater directors and stage managers.

- `idea.md` — the required problem framing, with a BUILD verdict.
- Six main chapters in `docs/` covering start-up, auditions and casting, rehearsal scheduling, budget and rights, publicity and voice, and copy-ready templates and prompts.
- Five main chapters are over 3,000 words each; the full Markdown body is about 21,650 words.
- Three printable tools in `docs/printables/`:
  - Audition packet with check-in list, form, conflict sheet, notes, callback plan, casting sheet, communication log, and first-rehearsal handoff.
  - Rehearsal calendar with weekly grid, scene planner, conflict matrix, change log, rehearsal report, tech-week plan, and closing checklist.
  - Rights-verification checklist with identity, rights type, holder, request, terms, approval record, publicity gate, budget, credits, and archive steps.
- A dependency-free static site generator in `scripts/build.mjs` that converts the Markdown into `site/` with navigation, a home page, print styling, and a print button on printable pages.
- A responsive, readable stylesheet and a separate print stylesheet.
- `README.md` with a Usage section, copy-paste commands, a differentiators section, verification steps, accessibility and privacy notes, and the company credit.
- `LICENSE` with the exact required copyright line.
- An offline test suite in `test/content.test.mjs`.
- `package.json` with `build`, `test`, and `check` scripts.

### Latest review pass

- Re-read the manual against the original goal and added a plain-English section on choosing an AI tool without giving away personal data.
- Expanded the README so a new volunteer can understand the project, run it, verify it, and find the printable tools without guessing.
- Removed incomplete-work wording from the repository and changed the test definitions so the marker checks still work without leaving marker text in the source.
- Rebuilt the static site and re-ran the full test suite and local server smoke test.

## How to run

```bash
npm run check
```

That runs the build and the test suite. To run them separately:

```bash
npm run build
npm test
```

Serve the site locally:

```bash
python3 -m http.server 8000 --directory site
```

Then open `http://localhost:8000/`.

Print a tool by opening one of these pages and using the browser print command:

- `http://localhost:8000/docs/printables/audition-packet.html`
- `http://localhost:8000/docs/printables/rehearsal-calendar.html`
- `http://localhost:8000/docs/printables/rights-checklist.html`

## Verification results

- `npm run build` succeeds and writes 9 guide pages plus the home page to `site/`.
- `npm test` passes 11 of 11 tests offline.
- Tests verify:
  - the site build succeeds;
  - README has a Usage section with the required commands and the Asdale Dynamics, LLC credit;
  - LICENSE has the exact copyright line;
  - at least three main documents have 3,000+ words;
  - all local Markdown links resolve;
  - all local links in the built HTML resolve;
  - no incomplete-work markers appear in any repository text file;
  - no `.github/workflows` directory is present;
  - the built site includes all three printable tools and the company credit;
  - the manual covers the required topics;
  - `idea.md` has the required labels and a BUILD verdict.
- A local HTTP smoke test returned status 200 for the home page, a guide page, all three printable pages, the stylesheet, and the license text.
- A repository-wide marker scan returned 0 matches for the incomplete-work terms used by the review. The generated site footer also links to the MIT license text.

## Known gaps

- This is not legal, financial, tax, or safety advice. Rights and money sections tell the reader when to confirm with a publisher, licensing house, venue, accountant, or attorney.
- There is no live AI integration and no API key. The prompts are written for a human to use with a tool of their choice.
- Printable tools are browser-print pages, not pre-rendered PDF files.
- The site has no search, comments, accounts, analytics, or backend.
- The manual is in English only.
- The design has been checked in generated HTML and with a local server, but there is no automated visual or screen-reader audit.
- Generated files in `site/` must be rebuilt with `npm run build` after editing Markdown.
- No remote repository, deployment, or publishing step was performed.
