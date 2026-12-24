// The Worker side of /api/push/run, called from src/worker.ts before vinext. Without the PUSH_KEYS secret it is a 404.
import { allowed, readKeys, runPush } from './run';
import { sendPush, vapid } from './send';
import { compose } from './text';

export const PUSH_RUN = '/api/push/run';

export async function pushRun(req: Request, env: Record<string, unknown>, ctx: { waitUntil?: (p: Promise<unknown>) => void }): Promise<Response> {
  const keys = readKeys(env.PUSH_KEYS);
  if (!keys || req.method !== 'POST' || !(await allowed(req.headers.get('authorization'), keys.token))) return new Response(null, { status: 404 });
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL; const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
  const rpc = async (fn: string, body: object) => {
    const res = await fetch(`${base}/rest/v1/rpc/${fn}`, {
      method: 'POST', signal: AbortSignal.timeout(10_000), headers: { apikey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_token: keys.token, ...body }),
    });
    if (!res.ok) { await res.body?.cancel(); throw new Error(`${fn} ${res.status}`); }
    return res.status === 204 ? null : res.json();
  };
  const auth = new Map<string, Promise<string>>(); // one signature per push service and run
  const run = runPush({
    claim: () => rpc('push_claim', { p_limit: 40 }),
    done: async (r) => { await rpc('push_done', { p_results: r }); },
    compose,
    send: (d, payload, id, ttl) => sendPush(d, payload, {
      id, ttl, auth: (o) => { let a = auth.get(o); if (!a) { a = vapid(keys, o, Date.now()); auth.set(o, a); } return a; },
    }),
    now: () => Date.now(),
  }).catch((e) => { console.error('push run', e instanceof Error ? e.message : e); });
  if (ctx?.waitUntil) ctx.waitUntil(run); else await run;
  return new Response(null, { status: 202 });
}
