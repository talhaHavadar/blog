import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"posts">;
export type Series = CollectionEntry<"series">;

export function withBase(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\//, "");
}

const DATE_IN_NAME = /(\d{4}-\d{2}-\d{2})/;

export function postTitle(post: Post): string {
  return post.data.title ?? post.body?.match(/^#\s+(.+)$/m)?.[1].trim() ?? post.id;
}

export function postDate(post: Post): Date {
  if (post.data.date) return post.data.date;
  const match = post.id.match(DATE_IN_NAME);
  if (!match) {
    throw new Error(`${post.id}: no date in frontmatter or filename (want YYYY-MM-DD.md)`);
  }
  return new Date(`${match[1]}T00:00:00Z`);
}

// Series ids are "<section>/<series>", post ids are "<section>/<series>/<slug>".
export function seriesId(post: Post): string {
  return post.id.split("/").slice(0, 2).join("/");
}

export function seriesParams(id: string): { section: string; series: string } {
  const [section, series] = id.split("/");
  return { section, series };
}

export function postSlug(post: Post): string {
  return post.id.split("/").slice(2).join("/");
}

export function postUrl(post: Post): string {
  return withBase(`${post.id}/`);
}

export function seriesUrl(id: string): string {
  return withBase(`${id}/`);
}

export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getPosts(series?: string): Promise<Post[]> {
  const posts = await getCollection(
    "posts",
    (p) => (!import.meta.env.PROD || !p.data.draft) && (!series || seriesId(p) === series),
  );
  return posts.sort((a, b) => postDate(b).getTime() - postDate(a).getTime());
}

export function tagSlug(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, "-");
}

export function tagUrl(tag: string): string {
  return withBase(`tags/${tagSlug(tag)}/`);
}

export function seriesFeedUrl(id: string): string {
  return withBase(`${id}/rss.xml`);
}

export function effectiveTags(post: Post, series?: Series): string[] {
  const all = [...post.data.tags, ...(series?.data.tags ?? [])];
  const seen = new Set<string>();
  return all.filter((t) => {
    const key = tagSlug(t);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export type TagEntry = { slug: string; name: string; posts: Post[]; series: Series[] };

export async function getTagIndex(): Promise<Map<string, TagEntry>> {
  const seriesList = await getCollection("series");
  const byId = new Map(seriesList.map((s) => [s.id, s]));
  const index = new Map<string, TagEntry>();
  const entry = (tag: string): TagEntry => {
    const slug = tagSlug(tag);
    let e = index.get(slug);
    if (!e) index.set(slug, (e = { slug, name: tag.trim(), posts: [], series: [] }));
    return e;
  };
  for (const s of seriesList) {
    for (const t of s.data.tags) {
      const e = entry(t);
      if (!e.series.includes(s)) e.series.push(s);
    }
  }
  for (const p of await getPosts()) {
    for (const t of effectiveTags(p, byId.get(seriesId(p)))) entry(t).posts.push(p);
  }
  return index;
}

export function feedItems(posts: Post[], seriesList: Series[]) {
  const byId = new Map(seriesList.map((s) => [s.id, s]));
  return posts.map((p) => {
    const s = byId.get(seriesId(p));
    return {
      title: postTitle(p),
      pubDate: postDate(p),
      link: postUrl(p),
      description: p.data.summary,
      categories: [...(s ? [s.data.name] : []), ...effectiveTags(p, s)],
    };
  });
}

export function displayDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function sectionLabel(section: string): string {
  return section.charAt(0).toUpperCase() + section.slice(1).replace(/-/g, " ");
}

export function postExcerpt(post: Post, max = 200): string | undefined {
  const para = (post.body ?? "")
    .replace(/^---[\s\S]*?---/, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .find((b) => b && !/^(#|\||```|[-*+] |\d+\. |>|!\[|<)/.test(b));
  if (!para) return undefined;
  const text = para
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}
