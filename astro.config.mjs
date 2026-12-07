import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import { remarkDevlog } from "./src/lib/remark-devlog.mjs";

export default defineConfig({
  site: "https://example.com",
  trailingSlash: "always",
  markdown: {
    processor: unified({ remarkPlugins: [remarkDevlog] }),
  },
});
