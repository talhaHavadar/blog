import type { APIRoute } from "astro";
import { renderCard } from "../../lib/og";

export const GET: APIRoute = async () => {
  const png = await renderCard({
    kicker: "devlogs",
    title: "Talha Can Havadar",
    footer: "talhahavadar.github.io/blog",
  });
  return new Response(png, { headers: { "Content-Type": "image/png" } });
};
