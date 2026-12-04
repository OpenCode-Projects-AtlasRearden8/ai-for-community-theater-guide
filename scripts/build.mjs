import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, copyFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS_DIR = path.join(ROOT, "docs");
const SITE_DIR = path.join(ROOT, "site");
const SITE_DOCS_DIR = path.join(SITE_DIR, "docs");

const MAIN_DOCS = [
  ["01-start-here.md", "Start Here"],
  ["02-auditions-and-casting.md", "Auditions"],
  ["03-rehearsal-schedules.md", "Rehearsals"],
  ["04-budget-and-rights.md", "Budget & Rights"],
  ["05-publicity-and-voice.md", "Publicity"],
  ["06-templates-and-prompts.md", "Templates"],
];

const PRINTABLES = [
  ["audition-packet.md", "Audition Packet"],
  ["rehearsal-calendar.md", "Rehearsal Calendar"],
  ["rights-checklist.md", "Rights Checklist"],
];

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/&amp;/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";
}

function rewriteHref(href) {
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(href)) {
    return href;
  }
  const [beforeHash, hash] = href.split("#");
  const rewritten = beforeHash.replace(/\.md$/i, ".html");
  return hash ? `${rewritten}#${hash}` : rewritten;
}

function inline(text) {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawHref) => {
    const href = rawHref.replace(/&amp;/g, "&");
    const safeHref = escapeAttr(rewriteHref(href));
    return `<a href="${safeHref}">${label}</a>`;
  });
  return out;
}

function isBlockStart(line) {
  const trimmed = line.trim();
  return (
    trimmed === "" ||
    /^```/.test(trimmed) ||
    /^#{1,6}\s+/.test(trimmed) ||
    /^---+$/.test(trimmed) ||
    /^>\s?/.test(trimmed) ||
    /^\|/.test(trimmed) ||
    /^\s*([-*+]|\d+\.)\s+/.test(trimmed)
  );
}

function convertTable(lines, start) {
  const rows = [];
  let i = start;
  while (i < lines.length && /^\s*\|/.test(lines[i])) {
    const line = lines[i].trim();
    const cells = line
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());
    rows.push(cells);
    i += 1;
  }
  const header = rows[0] || [];
  const body = rows.slice(2);
  const headHtml = header.map((cell) => `<th>${inline(cell)}</th>`).join("");
  const bodyHtml = body
    .map((row) => `<tr>${row.map((cell) => `<td>${inline(cell)}</td>`).join("")}</tr>`)
    .join("\n");
  return {
    html: `<div class="table-wrap"><table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`,
    next: i,
  };
}

function convertList(lines, start) {
  const first = lines[start].trim();
  const ordered = /^\d+\.\s+/.test(first);
  const tag = ordered ? "ol" : "ul";
  const items = [];
  let i = start;
  let hasTasks = false;

  while (i < lines.length) {
    const line = lines[i];
    const match = /^\s*([-*+]|\d+\.)\s+(.*)$/.exec(line);
    if (!match) {
      break;
    }
    let content = match[2].trim();
    let task = "";
    const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(content);
    if (taskMatch) {
      hasTasks = true;
      const checked = taskMatch[1].toLowerCase() === "x";
      task = `<span class="checkbox" aria-hidden="true">${checked ? "☑" : "☐"}</span> `;
      content = taskMatch[2];
    }
    items.push(`<li>${task}${inline(content)}</li>`);
    i += 1;
  }

  const classes = hasTasks ? ' class="task-list"' : "";
  return { html: `<${tag}${classes}>${items.join("")}</${tag}>`, next: i };
}

function convertBlockquote(lines, start) {
  const paragraphs = [];
  let current = [];
  let i = start;
  while (i < lines.length && /^>\s?/.test(lines[i])) {
    const raw = lines[i].replace(/^>\s?/, "").trimEnd();
    if (raw.trim() === "") {
      if (current.length) {
        paragraphs.push(current.join(" "));
        current = [];
      }
    } else {
      current.push(raw);
    }
    i += 1;
  }
  if (current.length) {
    paragraphs.push(current.join(" "));
  }
  const html = paragraphs.map((p) => `<p>${inline(p)}</p>`).join("");
  return { html: `<blockquote>${html}</blockquote>`, next: i };
}

export function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const output = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === "") {
      i += 1;
      continue;
    }

    if (/^```/.test(trimmed)) {
      const language = trimmed.slice(3).trim();
      const code = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1;
      const classAttr = language ? ` class="language-${escapeAttr(language)}"` : "";
      output.push(`<pre><code${classAttr}>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const id = slugify(text.replace(/\*\*/g, ""));
      output.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      output.push("<hr>");
      i += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const block = convertBlockquote(lines, i);
      output.push(block.html);
      i = block.next;
      continue;
    }

    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      const table = convertTable(lines, i);
      output.push(table.html);
      i = table.next;
      continue;
    }

    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const list = convertList(lines, i);
      output.push(list.html);
      i = list.next;
      continue;
    }

    const paragraph = [trimmed];
    i += 1;
    while (i < lines.length && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    output.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }

  return output.join("\n");
}

function walkMarkdown(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      files.push(...walkMarkdown(full));
    } else if (entry.endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

function titleFor(markdown, fallback) {
  const match = /^#\s+(.+)$/m.exec(markdown);
  return match ? match[1].replace(/\*\*/g, "").trim() : fallback;
}

function navFor(outPath) {
  const home = path.relative(path.dirname(outPath), path.join(SITE_DIR, "index.html")).replace(/\\/g, "/");
  const docsBase = path.relative(path.dirname(outPath), SITE_DOCS_DIR).replace(/\\/g, "/") || ".";
  const mainLinks = MAIN_DOCS.map(([file, label]) => {
    const href = `${docsBase}/${file.replace(/\.md$/, ".html")}`;
    return `<a href="${href}">${label}</a>`;
  }).join("");
  const printLinks = PRINTABLES.map(([file, label]) => {
    const href = `${docsBase}/printables/${file.replace(/\.md$/, ".html")}`;
    return `<a href="${href}">${label}</a>`;
  }).join("");
  return `<nav class="site-nav" aria-label="Guide sections"><a class="brand" href="${home}">Volunteer Theater Handbook</a><div class="nav-links">${mainLinks}<span class="nav-divider" aria-hidden="true"></span>${printLinks}</div></nav>`;
}

function pageTemplate({ title, content, outPath, printable = false }) {
  const home = path.relative(path.dirname(outPath), path.join(SITE_DIR, "index.html")).replace(/\\/g, "/");
  const css = path.relative(path.dirname(outPath), path.join(SITE_DIR, "assets", "style.css")).replace(/\\/g, "/");
  const printCss = path.relative(path.dirname(outPath), path.join(SITE_DIR, "assets", "print.css")).replace(/\\/g, "/");
  const license = path.relative(path.dirname(outPath), path.join(SITE_DIR, "LICENSE.txt")).replace(/\\/g, "/");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} | Volunteer Theater Handbook</title>
<meta name="description" content="A plain-English manual for volunteer community-theater directors and stage managers: auditions, rehearsals, budgets, rights, publicity, and AI drafting.">
<link rel="stylesheet" href="${css}">
<link rel="stylesheet" href="${printCss}" media="print">
</head>
<body class="${printable ? "printable" : "guide-page"}">
<a class="skip-link" href="#main">Skip to content</a>
${navFor(outPath)}
<main id="main" class="page">
${printable ? '<p class="print-hint">This page is formatted for printing. Use your browser\'s print command to make a paper copy.</p><button class="print-button" type="button" onclick="window.print()">Print this page</button>' : ""}
${content}
<p class="back-home"><a href="${home}">Back to the handbook home</a></p>
</main>
<footer class="site-footer">
<p>A free guide from <strong>Asdale Dynamics, LLC</strong>. Copyright (c) 2026 Asdale Dynamics, LLC. Released under the <a href="${license}">MIT License</a>.</p>
<p>No accounts, no tracking, no AI service required. Drafts stay on your computer unless you choose otherwise.</p>
</footer>
</body>
</html>
`;
}

function build() {
  mkdirSync(SITE_DOCS_DIR, { recursive: true });
  mkdirSync(path.join(SITE_DIR, "assets"), { recursive: true });

  const markdownFiles = walkMarkdown(DOCS_DIR);
  let count = 0;

  for (const source of markdownFiles) {
    const relative = path.relative(DOCS_DIR, source);
    const outRelative = relative.replace(/\.md$/i, ".html");
    const outPath = path.join(SITE_DOCS_DIR, outRelative);
    mkdirSync(path.dirname(outPath), { recursive: true });
    const markdown = readFileSync(source, "utf8");
    const title = titleFor(markdown, path.basename(source, ".md"));
    const content = markdownToHtml(markdown);
    const printable = relative.startsWith("printables" + path.sep);
    writeFileSync(outPath, pageTemplate({ title, content, outPath, printable }), "utf8");
    count += 1;
  }

  const indexContent = `
<section class="hero">
<p class="eyebrow">A free, local-first handbook</p>
<h1>Less paperwork. More theater.</h1>
<p class="lede">A plain-English operations manual for volunteer community-theater directors and stage managers. Use AI to draft the forms, calendars, budgets, and publicity without losing the voice that makes your company yours.</p>
<p class="hero-actions"><a class="button" href="docs/01-start-here.html">Start reading</a><a class="button secondary" href="docs/printables/audition-packet.html">Print the audition packet</a></p>
</section>

<section class="card-grid" aria-label="Guide sections">
<article class="card">
<h2><a href="docs/01-start-here.html">Start Here</a></h2>
<p>The four piles, the three rules, privacy, roles, and a realistic eight-week season.</p>
</article>
<article class="card">
<h2><a href="docs/02-auditions-and-casting.html">Auditions and Casting</a></h2>
<p>Notices, forms, signups, callbacks, casting decisions, and kind communication.</p>
</article>
<article class="card">
<h2><a href="docs/03-rehearsal-schedules.html">Rehearsal Schedules</a></h2>
<p>Availability, conflict matrices, scene units, tech week, and change control.</p>
</article>
<article class="card">
<h2><a href="docs/04-budget-and-rights.html">Budget and Rights</a></h2>
<p>Simple budgets, break-even math, rights verification, and a publicity gate.</p>
</article>
<article class="card">
<h2><a href="docs/05-publicity-and-voice.html">Publicity and Voice</a></h2>
<p>Press releases, social posts, programs, accessibility, and keeping your tone.</p>
</article>
<article class="card">
<h2><a href="docs/06-templates-and-prompts.html">Templates and Prompts</a></h2>
<p>Copy-ready language for auditions, schedules, rights requests, and publicity.</p>
</article>
</section>

<section class="printables">
<h2>Printable tools</h2>
<p>Print these pages, write on them, and keep them in the production folder.</p>
<ul class="link-list">
<li><a href="docs/printables/audition-packet.html">Printable audition packet</a> — check-in, form, conflicts, notes, casting sheet, and handoff.</li>
<li><a href="docs/printables/rehearsal-calendar.html">Printable rehearsal calendar</a> — weekly grid, scene planner, conflict matrix, reports, and tech week.</li>
<li><a href="docs/printables/rights-checklist.html">Rights-verification checklist</a> — a written record of what was checked, confirmed, paid, and credited.</li>
</ul>
</section>

<section class="principles">
<h2>What this guide believes</h2>
<ul>
<li><strong>One source of truth.</strong> If two documents disagree, the production folder wins.</li>
<li><strong>Rights before publicity.</strong> Confirm permission before you announce a title.</li>
<li><strong>Draft, do not decide.</strong> AI writes options; a named human checks facts, rights, and tone.</li>
<li><strong>Keep the creative voice.</strong> Add the local detail a generic tool cannot know.</li>
<li><strong>Protect volunteers.</strong> End on time, call only the people who are needed, and leave room for real life.</li>
</ul>
</section>

<section class="notice">
<h2>What this guide is not</h2>
<p>It is not legal, financial, or tax advice. It is a practical record-keeping and drafting system. For rights, money, or safety questions that could have legal consequences, confirm with the publisher, licensing house, venue, accountant, or an attorney who knows your situation.</p>
</section>
`;

  writeFileSync(
    path.join(SITE_DIR, "index.html"),
    pageTemplate({
      title: "Less Paperwork. More Theater.",
      content: indexContent,
      outPath: path.join(SITE_DIR, "index.html"),
    }),
    "utf8",
  );

  const licenseSource = path.join(ROOT, "LICENSE");
  try {
    copyFileSync(licenseSource, path.join(SITE_DIR, "LICENSE.txt"));
  } catch {
    // LICENSE is checked separately by the test suite.
  }

  console.log(`Built ${count} guide pages and the site index in ${path.relative(ROOT, SITE_DIR)}/.`);
}

build();
