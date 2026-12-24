// What the service worker (public/sw.js) reports: a tap, the refusal button, a renewed push address. It passes the call
// on to the database with the public key; the ids it carries are known only to the device that got the message.
const CALLS: Record<string, { fn: string; args: (b: Record<string, unknown>) => Record<string, unknown> }> = {
  opened: { fn: 'push_opened', args: (b) => ({ p_msg: b.m }) },
  stop: { fn: 'push_stop', args: (b) => ({ p_key: b.key, p_kind: b.kind, p_place: 'push', p_locale: b.locale === 'en' ? 'en' : 'ko' }) },
  swap: { fn: 'push_swap', args: (b) => ({ p_old: b.old, p_endpoint: b.endpoint, p_p256dh: b.p256dh, p_auth: b.auth }) },
};
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request, { params }: { params: Promise<{ act: string }> }) {
  const call = CALLS[(await params).act];
  if (!call) return answer({ ok: false }, 404);
  try {
    const raw = await request.text();
    if (raw.length > 4000) return answer({ ok: false }, 413);
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/${call.fn}`, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '', 'Content-Type': 'application/json' },
      body: JSON.stringify(call.args(JSON.parse(raw) as Record<string, unknown>)),
    });
    if (!res.ok) return answer({ ok: false }, 502);
    const data: unknown = res.status === 204 ? null : await res.json();
    return answer(data && typeof data === 'object' ? data : { ok: data !== false });
  } catch { return answer({ ok: false }, 400); }
}
