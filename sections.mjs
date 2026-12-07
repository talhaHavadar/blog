// Top-level folders that hold series. Each one becomes a URL prefix: /<section>/<series>/<post>/
export const SECTIONS = ["devlogs"];

const RESERVED = new Set(["tags", "src", "public", "dist", "node_modules"]);
for (const s of SECTIONS) {
  if (RESERVED.has(s) || !/^[a-z0-9][a-z0-9-]*$/.test(s)) {
    throw new Error(`sections.mjs: "${s}" is not a usable section folder name`);
  }
}
