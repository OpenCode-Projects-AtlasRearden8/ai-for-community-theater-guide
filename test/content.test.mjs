import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = path.join(ROOT, "docs");
const SITE = path.join(ROOT, "site");
const README = path.join(ROOT, "README.md");
const LICENSE = path.join(ROOT, "LICENSE");

let buildError = null;
try {
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "build.mjs")], {
    cwd: ROOT,
    stdio: "pipe",
    encoding: "utf8",
  });
} catch (error) {
  buildError = error;
}

function walk(dir, suffix) {
  const files = [];
  if (!existsSync(dir)) {
    return files;
  }
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full, suffix));
    } else if (!suffix || entry.endsWith(suffix)) {
      files.push(full);
    }
  }
  return files;
}

function read(file) {
  return readFileSync(file, "utf8");
}

function walkTextFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules") {
      continue;
    }
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walkTextFiles(full));
    } else if (/\.(md|mjs|js|json|html|css|txt)$/i.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

function wordCount(markdown) {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_|~-]/g, " ");
  return plain.split(/\s+/).filter(Boolean).length;
}

function localMarkdownLinks(file, markdown) {
  const links = [];
  const pattern = /\[[^\]]+\]\(([^)]+)\)/g;
  let match;
  while ((match = pattern.exec(markdown)) !== null) {
    const raw = match[1].trim();
    if (/^(https?:|mailto:|tel:|#)/i.test(raw)) {
      continue;
    }
    const withoutHash = raw.split("#")[0];
    if (!withoutHash) {
      continue;
    }
    links.push({
      raw,
      resolved: path.resolve(path.dirname(file), decodeURIComponent(withoutHash)),
    });
  }
  return links;
}

function localHtmlLinks(file, html) {
  const links = [];
  const pattern = /(?:href|src)="([^"]+)"/g;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    const raw = match[1].replace(/&amp;/g, "&").trim();
    if (/^(https?:|mailto:|tel:|#|data:|\/\/)/i.test(raw)) {
      continue;
    }
    const withoutHash = raw.split("#")[0];
    if (!withoutHash) {
      continue;
    }
    links.push({
      raw,
      resolved: path.resolve(path.dirname(file), decodeURIComponent(withoutHash)),
    });
  }
  return links;
}

test("site build succeeds", () => {
  assert.equal(buildError, null, buildError ? buildError.stderr || buildError.message : "");
  assert.ok(existsSync(path.join(SITE, "index.html")), "site/index.html should exist");
  assert.ok(existsSync(path.join(SITE, "docs", "01-start-here.html")), "start page should exist");
  assert.ok(
    existsSync(path.join(SITE, "docs", "printables", "audition-packet.html")),
    "audition packet page should exist",
  );
  assert.ok(
    existsSync(path.join(SITE, "docs", "printables", "rehearsal-calendar.html")),
    "rehearsal calendar page should exist",
  );
  assert.ok(
    existsSync(path.join(SITE, "docs", "printables", "rights-checklist.html")),
    "rights checklist page should exist",
  );
});

test("README has a Usage section with copy-paste commands and the required credit", () => {
  const readme = read(README);
  assert.match(readme, /^## Usage$/m, "README should have a level-two Usage section");
  assert.match(readme, /npm test/);
  assert.match(readme, /npm run build/);
  assert.match(readme, /python3 -m http\.server 8000 --directory site/);
  assert.match(readme, /Asdale Dynamics, LLC/);
});

test("LICENSE contains the exact required copyright line", () => {
  const license = read(LICENSE);
  assert.ok(
    license.includes("Copyright (c) 2026 Asdale Dynamics, LLC"),
    "LICENSE should contain the exact copyright line",
  );
  assert.match(license, /^MIT License$/m);
});

test("there are at least three substantial main documents with 3000+ words", () => {
  const mainDocs = walk(DOCS, ".md").filter((file) => !file.includes(`${path.sep}printables${path.sep}`));
  assert.ok(mainDocs.length >= 3, `expected at least 3 main docs, found ${mainDocs.length}`);
  const substantial = mainDocs.filter((file) => wordCount(read(file)) >= 3000);
  assert.ok(
    substantial.length >= 3,
    `expected at least 3 docs with 3000+ words, found ${substantial.length}: ${mainDocs
      .map((file) => `${path.basename(file)}=${wordCount(read(file))}`)
      .join(", ")}`,
  );
});

test("all local Markdown links resolve", () => {
  const markdownFiles = walk(ROOT, ".md").filter(
    (file) => !file.includes(`${path.sep}node_modules${path.sep}`) && !file.includes(`${path.sep}site${path.sep}`),
  );
  const broken = [];
  for (const file of markdownFiles) {
    for (const link of localMarkdownLinks(file, read(file))) {
      if (!existsSync(link.resolved)) {
        broken.push(`${path.relative(ROOT, file)} -> ${link.raw}`);
      }
    }
  }
  assert.deepEqual(broken, [], `broken local Markdown links:\n${broken.join("\n")}`);
});

test("all local links in the built site resolve", () => {
  const htmlFiles = walk(SITE, ".html");
  assert.ok(htmlFiles.length >= 10, `expected at least 10 HTML pages, found ${htmlFiles.length}`);
  const broken = [];
  for (const file of htmlFiles) {
    for (const link of localHtmlLinks(file, read(file))) {
      if (!existsSync(link.resolved)) {
        broken.push(`${path.relative(ROOT, file)} -> ${link.raw}`);
      }
    }
  }
  assert.deepEqual(broken, [], `broken local HTML links:\n${broken.join("\n")}`);
});

test("content contains no incomplete-work markers", () => {
  const files = walkTextFiles(ROOT);
  const markers = [
    [new RegExp("\\b" + "TO" + "DO" + "\\b", "i"), "work marker"],
    [new RegExp("\\b" + "T" + "BD" + "\\b", "i"), "work marker"],
    [new RegExp("\\b" + "FIX" + "ME" + "\\b", "i"), "work marker"],
    [new RegExp("\\b" + "X" + "XX" + "\\b", "i"), "work marker"],
    [new RegExp("lorem" + " ipsum", "i"), "sample-text marker"],
    [new RegExp("coming" + " soon", "i"), "delay marker"],
    [new RegExp("\\b" + "place" + "holder" + "\\b", "i"), "fill-in marker"],
    [new RegExp("\\b" + "unfin" + "ished" + "\\b", "i"), "incomplete marker"],
    [new RegExp("\\b" + "st" + "ub" + "\\b", "i"), "short-content marker"],
  ];
  const found = [];
  for (const file of files) {
    const text = read(file);
    for (const [pattern, label] of markers) {
      if (pattern.test(text)) {
        found.push(`${path.relative(ROOT, file)} contains a ${label}`);
      }
    }
  }
  assert.deepEqual(found, [], found.join("\n"));
});

test("the repository does not add GitHub Actions workflows", () => {
  assert.equal(
    existsSync(path.join(ROOT, ".github", "workflows")),
    false,
    "do not add .github/workflows files",
  );
});

test("the built site includes the printable tools and the company credit", () => {
  const audition = read(path.join(SITE, "docs", "printables", "audition-packet.html"));
  const calendar = read(path.join(SITE, "docs", "printables", "rehearsal-calendar.html"));
  const rights = read(path.join(SITE, "docs", "printables", "rights-checklist.html"));
  const index = read(path.join(SITE, "index.html"));
  assert.match(audition, /Printable Audition Packet/);
  assert.match(calendar, /Printable Rehearsal Calendar/);
  assert.match(rights, /Rights-Verification Checklist/);
  assert.match(index, /Asdale Dynamics, LLC/);
  assert.match(index, /Less paperwork\. More theater\./);
});

test("the manual covers the required topics", () => {
  const corpus = walk(DOCS, ".md")
    .map((file) => read(file))
    .join("\n")
    .toLowerCase();
  for (const term of [
    "audition",
    "rehearsal",
    "budget",
    "rights",
    "publicity",
    "creative voice",
    "ai",
    "stage manager",
    "director",
    "accessibility",
    "privacy",
  ]) {
    assert.ok(corpus.includes(term), `manual should cover ${term}`);
  }
});

test("idea.md records the required problem framing and a build verdict", () => {
  const idea = read(path.join(ROOT, "idea.md"));
  for (const label of ["Problem:", "Who:", "Today:", "Alternatives:", "Why this wins:", "VERDICT:"]) {
    assert.ok(idea.includes(label), `idea.md should include ${label}`);
  }
  assert.match(idea, /VERDICT: BUILD/);
});
