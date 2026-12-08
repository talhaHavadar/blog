import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import { remarkDevlog } from "./src/lib/remark-devlog.mjs";

const base = "/blog/";

export default defineConfig({
  site: "https://talhahavadar.github.io",
  base,
  trailingSlash: "always",
  markdown: {
    processor: unified({ remarkPlugins: [[remarkDevlog, { base }]] }),
  },
});
