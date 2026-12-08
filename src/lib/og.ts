import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

// Satori renders a variable font at its default weight only, so it needs the static
// instances from Fontsource instead of the variable woff2 files the site serves.
const require = createRequire(import.meta.url);
const font = (subset: string, weight: 400 | 600) => ({
  name: "Schibsted Grotesk",
  weight,
  style: "normal" as const,
  data: readFileSync(
    require.resolve(`@fontsource/schibsted-grotesk/files/schibsted-grotesk-${subset}-${weight}-normal.woff`),
  ),
});
const fonts = ["latin", "latin-ext"].flatMap((s) => [font(s, 400), font(s, 600)]);

const color = { stock: "#f4f4f2", ink: "#393b3f", muted: "#66696e", rule: "#dcdcd8", accent: "#a2532a" };

type El = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): El => ({
  type,
  props: { style, children },
});

export interface Card {
  kicker: string;
  date?: string;
  title: string;
  footer: string;
}

export async function renderCard({ kicker, date, title, footer }: Card): Promise<Uint8Array> {
  const titleSize = title.length > 90 ? 52 : title.length > 50 ? 62 : 74;
  const tree = el(
    "div",
    {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      padding: "72px 80px",
      background: color.stock,
      color: color.ink,
      fontFamily: "Schibsted Grotesk",
    },
    [
      el("div", { display: "flex", justifyContent: "space-between", fontSize: 26, fontWeight: 600, letterSpacing: "0.1em", color: color.muted }, [
        el("div", { display: "flex", color: color.accent }, kicker.toUpperCase()),
        date ? el("div", { display: "flex" }, date) : null,
      ]),
      el("div", { display: "flex", flexGrow: 1, flexShrink: 1, minHeight: 0, width: "100%", alignItems: "center", fontSize: titleSize, fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.01em" }, title),
      el("div", { display: "flex", height: 4, width: 120, background: color.accent, marginBottom: 28 }),
      el("div", { display: "flex", fontSize: 28, color: color.muted }, footer),
    ],
  );
  const svg = await satori(tree as never, { width: OG_WIDTH, height: OG_HEIGHT, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: OG_WIDTH } }).render().asPng();
}
