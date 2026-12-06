// Scheduled publishing for the 개발 blog (src/content/devlog) and 게임 이론 (src/content/game-theory) articles.
//
// An article with `publishAt: 'YYYY-MM-DD'` goes live at 00:00 KST that day. Until then it is left out of every
// list (hubs, the blog sidebar, "read next", related links, sitemap, llms.txt) and its URL 404s.
//
// The clock is read per call, never at module top level: on Workers, Date.now() outside a request is not the real
// time. How the routes stay correct on this stack (vinext prerender + static-assets cache):
// - The hubs (/devlog, /game-theory) are `force-dynamic`, so they render per request and pick up a new article
//   the moment its time passes.
// - The article routes prerender only what is already published at build time (generateStaticParams); a scheduled
//   article has no prerendered copy, so its URL renders per request and 404s until publishAt.
// - sitemap.xml and llms.txt already render per request.
// Pages prerendered at build only ever show articles that were live at build, so they can lag behind (until the next
// deploy) but never show an article early.
//
// Local checks: PUBLISH_NOW=2026-12-10 (a KST date) or an ISO time moves the clock, outside production only.

/** 00:00 KST of a 'YYYY-MM-DD' day, as epoch ms. */
export function publishTime(day: string): number {
  return Date.parse(`${day}T00:00:00+09:00`);
}

/** The time articles are filtered against: now, or PUBLISH_NOW in development. */
export function contentNow(): number {
  if (process.env.NODE_ENV !== 'production') {
    const o = process.env.PUBLISH_NOW;
    if (o) {
      const t = /^\d{4}-\d{2}-\d{2}$/.test(o) ? publishTime(o) : Date.parse(o);
      if (!Number.isNaN(t)) return t;
    }
  }
  return Date.now();
}

/** Live at `now`: no publishAt, or its KST midnight has passed. A malformed date never publishes. */
export function isPublished(item: { publishAt?: string }, now: number = contentNow()): boolean {
  if (!item.publishAt) return true;
  const t = publishTime(item.publishAt);
  return !Number.isNaN(t) && now >= t;
}
