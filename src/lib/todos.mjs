// Markdown contract for TODOs in a series:
// - A list item under a "TODO" heading opens a TODO. Its ID is "T-" plus four hex
//   characters of the SHA-1 of its normalized text.
// - A list item under a "DONE" heading that starts with a TODO ID closes that TODO.
// - "- [x] T-xxxx" or "- [x] <exact text>" anywhere closes the matching TODO.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const TODO_ID = /^T-[0-9a-f]{4}$/;
const ID_AT_START = /^(T-[0-9a-f]{4})(?=\s|$|[:.,])/;
const POST_FILE = /^(\d{4}-\d{2}-\d{2}).*\.md$/;

export function normalize(text) {
  return text.toLowerCase().replace(/\s+/g, " ").replace(/[\s.:;,!]+$/, "").trim();
}

export function todoId(text) {
  return "T-" + createHash("sha1").update(normalize(text)).digest("hex").slice(0, 4);
}

export function sectionOf(headingText) {
  const h = headingText.trim().toLowerCase().replace(/:$/, "");
  if (h === "todo" || h === "to do" || h === "todos") return "todo";
  if (h === "done") return "done";
  return null;
}

export function scanPost(markdown) {
  const out = { opened: [], closedIds: [], closedTexts: [] };
  let section = null;
  let fenced = false;
  const lines = [];
  for (const line of markdown.split("\n")) {
    const prev = lines.length - 1;
    const continues = /^\s+\S/.test(line) && !/^\s*([-*+]|\d+[.)])\s/.test(line) && !/^\s*(```|~~~)/.test(line);
    if (continues && prev >= 0 && /^[-*+]\s+\S/.test(lines[prev])) lines[prev] += " " + line.trim();
    else lines.push(line);
  }
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) { fenced = !fenced; continue; }
    if (fenced) continue;
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    if (heading) { section = sectionOf(heading[1]); continue; }
    const item = line.match(/^[-*+]\s+(?:\[([ xX])\]\s+)?(.*\S)\s*$/);
    if (!item) continue;
    const [, box, text] = item;
    if (box && box.toLowerCase() === "x") {
      const id = text.match(ID_AT_START)?.[1];
      if (id) out.closedIds.push(id);
      else out.closedTexts.push(text);
      continue;
    }
    if (section === "todo") out.opened.push({ text });
    else if (section === "done") {
      const id = text.match(ID_AT_START)?.[1];
      if (id) out.closedIds.push(id);
    }
  }
  return out;
}

// Production builds do not publish drafts, so drafts must not open or close TODOs there.
function isDraft(source) {
  const fm = source.match(/^---\n([\s\S]*?)\n---/);
  return !!fm && /^draft:\s*true\s*$/m.test(fm[1]);
}

function postSlug(file) {
  return file.replace(/\.md$/, "");
}

// Returns Map<id, { id, text, openedIn, closedIn? }> for the posts in seriesDir, read in
// date order. Throws when a post closes an unknown ID or two TODO texts share an ID.
export function seriesLedger(seriesDir) {
  const files = readdirSync(seriesDir).filter((f) => POST_FILE.test(f)).sort();
  const ledger = new Map();
  const byText = new Map();
  for (const file of files) {
    const source = readFileSync(path.join(seriesDir, file), "utf8");
    if (process.env.NODE_ENV === "production" && isDraft(source)) continue;
    const scan = scanPost(source);
    const slug = postSlug(file);
    for (const { text } of scan.opened) {
      const id = todoId(text);
      const existing = ledger.get(id);
      if (existing && normalize(existing.text) !== normalize(text)) {
        throw new Error(`${file}: TODO ID collision ${id} between "${existing.text}" and "${text}"`);
      }
      if (!existing) {
        const entry = { id, text, openedIn: slug };
        ledger.set(id, entry);
        byText.set(normalize(text), entry);
      }
    }
    for (const id of scan.closedIds) {
      const entry = ledger.get(id);
      if (!entry) throw new Error(`${path.join(seriesDir, file)}: DONE lists ${id}, but no earlier TODO has that ID`);
      entry.closedIn ??= slug;
    }
    for (const text of scan.closedTexts) {
      const entry = byText.get(normalize(text));
      if (entry) entry.closedIn ??= slug;
    }
  }
  return ledger;
}
