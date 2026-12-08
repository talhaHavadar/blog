import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import { feedItems, getPosts, seriesParams } from "../../../lib/posts";

export async function getStaticPaths() {
  const series = await getCollection("series");
  return series.map((s) => ({ params: seriesParams(s.id), props: { series: s } }));
}

export async function GET(context: APIContext) {
  const { series } = context.props;
  return rss({
    title: `${series.data.name} devlog`,
    description: series.data.description ?? `${series.data.name} devlog`,
    site: new URL(import.meta.env.BASE_URL, context.site),
    items: feedItems(await getPosts(series.id), [series]),
  });
}
