// /rss.xml: the site's Korean articles (게임 연구소 and 취업띵크), newest first, for 네이버 서치어드바이저 and feed readers.
// Built per request like the sitemap, so a scheduled article joins on its day; cached for an hour.
import { allArticles, labCategories } from '@/content/lab';
import { SITE_URL } from '@/lib/seo';

const LIMIT = 100;
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);
const day = (d: string) => new Date(`${d}T00:00:00+09:00`).toUTCString();
const SECTION: Record<string, string> = { guides: '게임 공략', gameTheory: '게임 이론', devlog: '개발 blog', boardGames: '보드게임 백과', shows: '서바이벌 게임 정리', sudoku: '스도쿠 연구소', job: '취업띵크' };

export function GET() {
  const items = allArticles(labCategories('ko')).filter((a) => a.date).slice(0, LIMIT);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>PUZZLTHINK 퍼즐띵크</title>
<link>${SITE_URL}/ko</link>
<description>퍼즐띵크 게임 연구소와 취업띵크의 글: 게임 공략, 게임 이론, 보드게임 백과, GSAT·NCS 준비</description>
<language>ko</language>
${items[0] ? `<lastBuildDate>${day(items[0].date!)}</lastBuildDate>\n` : ''}<atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${items.map((a) => {
    const url = esc(`${SITE_URL}/ko${a.path}`);
    return `<item><title>${esc(a.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${esc(a.lead)}</description><category>${esc(SECTION[a.category] ?? a.category)}</category><pubDate>${day(a.date!)}</pubDate></item>`;
  }).join('\n')}
</channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
