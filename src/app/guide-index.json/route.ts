// /guide-index.json: title and one-line summary (ko/en) of every game's guide, by catalog id. Built once at deploy; the
// phone menu fetches it for the guides of the games a member plays most (src/components/menu/MyPage.tsx), so no page
// carries these texts.
import { guideListings } from '@/content/guides';

export const dynamic = 'force-static';

export function GET() {
  const en = new Map(guideListings('en').map((g) => [g.game, g]));
  const out = Object.fromEntries(guideListings('ko').map((g) => {
    const e = en.get(g.game) ?? g;
    return [g.game, { path: g.path, ko: [g.title, g.summary], en: [e.title, e.summary] }];
  }));
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
