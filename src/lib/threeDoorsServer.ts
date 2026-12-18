// 3개의 문 on the server: a finished run's share card (td_card), for the share page and its image. Finished runs never
// change, so the answer is cached long.
import { serverJson } from './serverFetch';
import type { TdCard } from './threeDoors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchTdCard(run: string): Promise<TdCard | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !UUID.test(run)) return null;
  try {
    const card = await serverJson<TdCard | null>(`${url}/rest/v1/rpc/td_card`, {
      method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_run: run }), next: { revalidate: 3600 },
    });
    return card && typeof card.rooms === 'number' ? card : null;
  } catch { return null; }
}
