import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import { remarkPosts } from "./src/lib/remark-posts.mjs";

const base = "/blog/";

export default defineConfig({
  site: "https://talhahavadar.github.io",
  base,
  trailingSlash: "always",
  markdown: {
    processor: unified({ remarkPlugins: [[remarkPosts, { base }]] }),
  },
});
