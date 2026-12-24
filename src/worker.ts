// Worker entry: vinext's fetch handler, plus byte ranges for videos.
//
// Workers static assets answer a `Range` request with 200 and the whole file (no Content-Range / Accept-Ranges), and
// Safari won't play a <video> from a server that does that (developers.cloudflare.com/workers/static-assets/
// billing-and-limitations/#range-requests). Every path already runs the Worker first (cloudflare.config.ts), so a GET
// or HEAD for a .mp4 / .webm under public/ is answered here: the file comes from env.ASSETS, and a single bytes range
// is cut out of it into a 206 with Content-Range. Anything else, and any range we don't serve, goes to vinext as before.
//
// It also answers POST /api/push/run, the database's wake-up call for web push (src/lib/push).
import handler from 'vinext/server/fetch-handler';
import { PUSH_RUN, pushRun } from './lib/push/route';

export * from 'vinext/server/fetch-handler';

type Env = { ASSETS: { fetch: (req: Request) => Promise<Response> } } & Record<string, unknown>;
type Handler = { fetch: (req: Request, env: Env, ctx: unknown) => Promise<Response> } & Record<string, unknown>;
const base = handler as unknown as Handler;
const VIDEO = /\.(mp4|webm)$/i;

/** One `bytes=a-b`, `bytes=a-` or `bytes=-n` range, clamped to the file; null when it can't be served. */
export function parseRange(header: string, size: number): { start: number; end: number } | null {
  const m = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!m || (!m[1] && !m[2]) || size <= 0) return null;
  if (!m[1]) { const n = Number(m[2]); if (!n) return null; return { start: Math.max(0, size - n), end: size - 1 }; }
  const start = Number(m[1]); const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (!Number.isSafeInteger(start) || start >= size || end < start) return null;
  return { start, end };
}

async function video(req: Request, env: Env): Promise<Response | null> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;
  const url = new URL(req.url);
  if (!VIDEO.test(url.pathname) || !env.ASSETS) return null;
  const range = req.headers.get('range');
  const asset = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
  if (asset.status !== 200 || !asset.body) { asset.body?.cancel(); return null; }
  const headers = new Headers(asset.headers);
  headers.set('accept-ranges', 'bytes');
  const etag = headers.get('etag');
  const ifRange = req.headers.get('if-range');
  if (!range || (ifRange && etag && ifRange !== etag)) {
    if (req.method === 'HEAD') { asset.body.cancel(); return new Response(null, { status: 200, headers }); }
    return new Response(asset.body, { status: 200, headers });
  }
  const buf = await asset.arrayBuffer();
  const r = parseRange(range, buf.byteLength);
  if (!r) {
    headers.set('content-range', `bytes */${buf.byteLength}`); headers.delete('content-length');
    return new Response(null, { status: 416, headers });
  }
  headers.set('content-range', `bytes ${r.start}-${r.end}/${buf.byteLength}`);
  headers.set('content-length', String(r.end - r.start + 1));
  return new Response(req.method === 'HEAD' ? null : buf.slice(r.start, r.end + 1), { status: 206, headers });
}

const worker = {
  ...base,
  async fetch(req: Request, env: Env, ctx: unknown) {
    if (req.method === 'POST' && new URL(req.url).pathname === PUSH_RUN) return pushRun(req, env, ctx as { waitUntil?: (p: Promise<unknown>) => void });
    try {
      const v = await video(req, env);
      if (v) return v;
    } catch { /* fall through to vinext */ }
    return base.fetch(req, env, ctx);
  },
};

export default worker;
