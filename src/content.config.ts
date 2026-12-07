import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { SECTIONS } from "../sections.mjs";

const series = defineCollection({
  loader: glob({
    base: ".",
    pattern: SECTIONS.map((s) => `${s}/*/meta.md`),
    generateId: ({ entry }) => entry.split("/").slice(0, 2).join("/"),
  }),
  schema: z.object({
    name: z.string(),
    description: z.string().optional(),
    aliases: z.array(z.string()).default([]),
    repository: z.url().optional(),
    tags: z.array(z.string()).default([]),
  }),
});

const posts = defineCollection({
  loader: glob({
    base: ".",
    pattern: [...SECTIONS.map((s) => `${s}/*/*.md`), "!*/*/meta.md"],
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  }),
  schema: z.object({
    title: z.string().optional(),
    date: z.coerce.date().optional(),
    summary: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { series, posts };
