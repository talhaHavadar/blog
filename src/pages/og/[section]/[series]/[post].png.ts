import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { formatDate, getPosts, postDate, postSlug, postTitle, seriesId, seriesParams, type Post, type Series } from "../../../../lib/posts";
import { renderCard } from "../../../../lib/og";

export async function getStaticPaths() {
  const series = new Map((await getCollection("series")).map((s) => [s.id, s]));
  const posts = await getPosts();
  return posts.map((post) => {
    const id = seriesId(post);
    const siblings = posts.filter((p) => seriesId(p) === id);
    return {
      params: { ...seriesParams(id), post: postSlug(post) },
      props: { post, series: series.get(id)!, number: siblings.length - siblings.indexOf(post), total: siblings.length },
    };
  });
}

export const GET: APIRoute = async ({ props }) => {
  const { post, series, number, total } = props as { post: Post; series: Series; number: number; total: number };
  const png = await renderCard({
    kicker: `${series.data.name} · entry ${number} of ${total}`,
    date: formatDate(postDate(post)),
    title: postTitle(post),
    footer: `Talha Can Havadar · ${seriesParams(series.id).section}`,
  });
  return new Response(png, { headers: { "Content-Type": "image/png" } });
};
