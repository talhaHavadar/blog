import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import { feedItems, getPosts } from "../lib/posts";

export async function GET(context: APIContext) {
  const series = await getCollection("series");
  return rss({
    title: "devlogs",
    description: "devlogs",
    site: new URL(import.meta.env.BASE_URL, context.site),
    items: feedItems(await getPosts(), series),
  });
}
