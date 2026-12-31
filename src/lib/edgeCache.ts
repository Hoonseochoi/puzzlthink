declare const __OG_BUILD__: string | undefined;
/** Stamped by vite.config.ts at build time: a new value on every deploy. */
export const BUILD = typeof __OG_BUILD__ === 'string' ? __OG_BUILD__ : 'dev';

/** Today in Korea, 'YYYY-MM-DD'. */
const kstDay = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

/**
 * A text file made from the site's content (lists, feeds). `dynamic = 'force-static'` is not honoured on Cloudflare, so
 * without this every request read all the articles again (0.3 s of CPU). Kept in the edge cache of each location until
 * the next deploy or the next day in Korea (scheduled articles join on their day).
 */
export async function cachedText(name: string, contentType: string, make: () => string | Promise<string>): Promise<Response> {
  const headers = { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=3600' };
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const url = `https://text-cache.puzzlthink.com/${name}-${kstDay()}-${BUILD}`;
  try {
    const hit = await cache?.match(url);
    if (hit) return new Response(hit.body, { headers });
  } catch { /* make it instead */ }
  const text = await make();
  try {
    await cache?.put(url, new Response(text, { headers: { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=86400' } }));
  } catch { /* still serve it */ }
  return new Response(text, { headers });
}
