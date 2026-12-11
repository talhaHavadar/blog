import { existsSync, readFileSync } from "node:fs";
import { parseFrontmatter } from "@astrojs/markdown-remark";
import path from "node:path";
import { visit } from "unist-util-visit";
import { toString } from "mdast-util-to-string";
import { SECTIONS } from "../../sections.mjs";
import { sectionOf, seriesLedger, todoId } from "./todos.mjs";

const ROOTS = SECTIONS.map((s) => [s, path.resolve(s)]);

function locate(file) {
  for (const [section, root] of ROOTS) {
    const rel = path.relative(root, file);
    if (!rel.startsWith("..") && !path.isAbsolute(rel)) return { section, root, rel };
  }
  return null;
}

function siteUrlFor(target, siteBase) {
  const loc = locate(target);
  if (!loc) return null;
  const [series, ...rest] = loc.rel.split(path.sep);
  const name = rest.join("/").replace(/\.md$/, "");
  const base = `${siteBase}${loc.section}/${series}/`;
  return name === "meta" ? base : `${base}${name}/`;
}

const repoCache = new Map();

function repositoryFor(seriesDir) {
  if (repoCache.has(seriesDir)) return repoCache.get(seriesDir);
  let repo = null;
  try {
    const { frontmatter } = parseFrontmatter(
      readFileSync(path.join(seriesDir, "meta.md"), "utf8"),
    );
    if (typeof frontmatter.repository === "string" && frontmatter.repository.trim()) {
      repo = frontmatter.repository.trim().replace(/\/+$/, "");
    }
  } catch {}
  repoCache.set(seriesDir, repo);
  return repo;
}

const ID_AT_START = /^(T-[0-9a-f]{4})(?=\s|$|[:.,])[:.,]?\s*/;

function idNode(id) {
  return { type: "inlineCode", value: id, data: { hProperties: { className: ["todo-id"] } } };
}

function annotateTodos(tree, ledger) {
  let section = null;
  for (const node of tree.children) {
    if (node.type === "heading") { section = sectionOf(toString(node)); continue; }
    if (node.type !== "list" || !section) continue;
    for (const item of node.children) {
      const para = item.children[0];
      if (para?.type !== "paragraph") continue;
      if (item.checked === true || section === "done") {
        const first = para.children[0];
        const m = first?.type === "text" && ID_AT_START.exec(first.value);
        const entry = m && ledger.get(m[1]);
        if (!entry) continue;
        const notes = first.value.slice(m[0].length);
        const span = (className, value) => ({
          type: "emphasis",
          data: { hName: "span", hProperties: { className: [className] } },
          children: [{ type: "text", value }],
        });
        const rest = para.children.slice(1);
        const note = notes || rest.length ? [{ type: "paragraph", data: { hName: "span", hProperties: { className: ["todo-note"] } }, children: [...(notes ? [{ type: "text", value: notes }] : []), ...rest] }] : [];
        para.children = [idNode(entry.id), { type: "text", value: " " }, span("todo-text", entry.text), ...note];
        item.checked = null;
        item.data = { ...item.data, hProperties: { ...item.data?.hProperties, className: ["todo", "todo-closes"] } };
        continue;
      }
      if (section === "todo") {
        const entry = ledger.get(todoId(toString(para)));
        if (!entry) continue;
        para.children.unshift(idNode(entry.id), { type: "text", value: " " });
        // The "done" mark is added by src/pages/[section]/[series]/[...post].astro.
        item.data = { ...item.data, hProperties: { className: ["todo"], dataTodo: entry.id } };
      }
    }
  }
}

const COMMIT_RE = /^([0-9a-f]{7,40})(?=\s|$)/i;

function linkCommits(tree, repo) {
  visit(tree, "listItem", (item) => {
    const para = item.children[0];
    if (para?.type !== "paragraph") return;
    const text = para.children[0];
    if (text?.type !== "text") return;
    const m = COMMIT_RE.exec(text.value);
    if (!m) return;
    const hash = m[1];
    const code = { type: "inlineCode", value: hash, data: { hProperties: { className: ["commit"] } } };
    const head = repo ? { type: "link", url: `${repo}/commit/${hash}`, children: [code] } : code;
    const rest = text.value.slice(hash.length);
    para.children.splice(0, 1, head, ...(rest ? [{ type: "text", value: rest }] : []));
  });
}

const EXTERNAL = /^https?:\/\//i;

export function shortUrl(url) {
  try {
    const u = new URL(url);
    return (u.hostname.replace(/^www\./, "") + u.pathname).replace(/\/+$/, "");
  } catch {
    return url;
  }
}

function collectReferences(tree) {
  const found = [];
  visit(tree, "link", (node, index, parent) => {
    if (EXTERNAL.test(node.url)) found.push({ node, index, parent });
  });
  if (!found.length) return [];

  const refs = new Map();
  for (const f of found) {
    if (!refs.has(f.node.url)) refs.set(f.node.url, { n: refs.size + 1, label: toString(f.node) });
    f.ref = refs.get(f.node.url);
  }

  const cited = new Set();
  for (const f of [...found].reverse()) {
    const { n } = f.ref;
    const marker = {
      type: "link",
      url: `#ref-${n}`,
      data: { hProperties: { className: ["ref-mark"], ariaLabel: `Reference ${n}` } },
      children: [{ type: "text", value: `[${n}]` }],
    };
    f.marker = marker;
    f.parent.children.splice(f.index + 1, 0, {
      type: "emphasis",
      data: { hName: "sup" },
      children: [marker],
    });
  }
  for (const f of found) {
    if (cited.has(f.ref.n)) continue;
    cited.add(f.ref.n);
    f.marker.data.hProperties.id = `cite-${f.ref.n}`;
  }

  tree.children.push(
    { type: "heading", depth: 2, children: [{ type: "text", value: "References" }] },
    {
      type: "list",
      ordered: true,
      start: 1,
      spread: false,
      data: { hProperties: { className: ["references"] } },
      children: [...refs].map(([url, { n, label }]) => ({
        type: "listItem",
        spread: false,
        data: { hProperties: { id: `ref-${n}` } },
        children: [{
          type: "paragraph",
          children: [
            { type: "text", value: label === url ? "" : `${label}, ` },
            { type: "link", url, children: [{ type: "text", value: shortUrl(url) }] },
            { type: "text", value: " " },
            {
              type: "link",
              url: `#cite-${n}`,
              data: { hProperties: { className: ["ref-back"], ariaLabel: "Back to text" } },
              children: [{ type: "text", value: "↩" }],
            },
          ],
        }],
      })),
    },
  );
  return [...refs].map(([url, { n, label }]) => ({ n, url, label }));
}

export function remarkPosts({ base = "/" } = {}) {
  return (tree, file) => {
    const source = file.history[0];

    const first = tree.children.find((n) => n.type !== "yaml" && n.type !== "toml");
    if (first?.type === "heading" && first.depth === 1) {
      tree.children.splice(tree.children.indexOf(first), 1);
    }

    if (!source) return;

    const loc = locate(source);
    if (loc && path.basename(source) !== "meta.md") {
      const [series] = loc.rel.split(path.sep);
      const repo = repositoryFor(path.join(loc.root, series));
      const references = collectReferences(tree);
      if (file.data.astro?.frontmatter) file.data.astro.frontmatter.references = references;
      linkCommits(tree, repo);
      annotateTodos(tree, seriesLedger(path.join(loc.root, series)));
    }

    visit(tree, "link", (node) => {
      const [target, hash] = node.url.split("#");
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || !target.endsWith(".md")) return;

      const resolved = path.resolve(path.dirname(source), decodeURIComponent(target));
      if (!existsSync(resolved)) {
        file.fail(`Broken link "${node.url}": ${resolved} does not exist`, node);
      }
      const url = siteUrlFor(resolved, base);
      if (url) node.url = hash ? `${url}#${hash}` : url;
    });

    // External links (absolute http/https) open in a new tab; site links stay relative.
    visit(tree, "link", (node) => {
      if (!/^https?:\/\//i.test(node.url)) return;
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, target: "_blank", rel: "noopener noreferrer" } };
    });
  };
}
