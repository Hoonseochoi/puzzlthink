import { teamFromCf } from '@/lib/regionWar';

// 슬리더링크 대항전: the team to suggest first in the region picker, from Cloudflare's request.cf (country and region of
// the connection). Only a suggestion for this one answer: nothing is logged or stored, and the member picks for themself.
export async function GET(request: Request) {
  const cf = (request as Request & { cf?: { country?: string; regionCode?: string; region?: string } }).cf;
  const team = teamFromCf(cf?.country, cf?.regionCode, cf?.region);
  return Response.json({ team }, { headers: { 'Cache-Control': 'private, no-store' } });
}
