// POST /api/push/run: the database (push_tick, once a minute, only when somebody is due) wakes the Worker, which answers
// at once and does the sending afterwards: claim → write → encrypt → send → report. Who gets what and when is decided in
// the database (supabase/migrations/20280101001500_push.sql); a Worker that dies half way is picked up five minutes later.
import type { PushDevice, PushKeys, Sent } from './send';
import type { PushItem, PushPayload } from './text';

type Message = { m: string; items: PushItem[]; ttl: number; devices: PushDevice[] };
export type RunDeps = {
  claim: () => Promise<Message[]>;
  done: (r: { m: string; ok: boolean; gone: string[] }[]) => Promise<void>;
  compose: (id: string, items: PushItem[], lang: string) => PushPayload;
  send: (d: PushDevice, payload: string, id: string, ttl: number) => Promise<Sent>;
  now: () => number;
};
const BUDGET = 18_000; // waitUntil lives 30 s after the answer; the next minute takes the rest
const AT_ONCE = 20;

export async function runPush(d: RunDeps): Promise<number> {
  const end = d.now() + BUDGET; let sent = 0;
  while (d.now() < end) {
    const batch = await d.claim();
    if (!batch.length) break;
    for (let i = 0; i < batch.length; i += AT_ONCE) {
      const results = await Promise.all(batch.slice(i, i + AT_ONCE).map(async (m) => {
        const answers = await Promise.all(m.devices.map(async (dev) => {
          try { return { dev, r: await d.send(dev, JSON.stringify(d.compose(m.m, m.items, dev.l)), m.m, m.ttl) }; } catch { return { dev, r: 'fail' as Sent }; }
        }));
        return { m: m.m, ok: answers.some((a) => a.r === 'ok'), gone: answers.filter((a) => a.r === 'gone').map((a) => a.dev.id) };
      }));
      sent += results.filter((r) => r.ok).length;
      await d.done(results);
    }
  }
  return sent;
}

/** Same answer, same time, whatever was wrong. */
export async function allowed(header: string | null, token: string): Promise<boolean> {
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(header ?? ''), hash(`Bearer ${token}`)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
export function readKeys(v: unknown): PushKeys | null {
  try {
    const k = JSON.parse(String(v ?? '')) as PushKeys;
    return k.pub?.length === 87 && k.priv?.length === 43 && k.token?.length >= 32 ? k : null;
  } catch { return null; }
}
