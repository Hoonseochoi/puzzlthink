// /article-index.json: title (ko/en) and path of every reading article by its 조회수/하트 key 'section/slug' (the
// keys ArticleEngage and ArticleViews use). Built once at deploy; the browser fetches it only to turn the HYPE list
// (article_hype, ids only) into one-line links (the home 「고수들의 비법」 banner, the masters hub).
import { GAMES } from '@/lib/gameCatalog';
import { CUBE_ARTICLES, cubeArticlePath } from '@/content/cube';
import { guideListings } from '@/content/guides';
import { devlogArticles, devlogPath } from '@/content/devlog';
import { ARTICLES, wikiPath } from '@/content/encyclopedia';
import { SHOWS_UPCOMING, SHOWS_WRITTEN, gamePath, showPath, upcomingPath } from '@/content/shows';
import { articlePath as gtArticlePath, gtArticles } from '@/content/game-theory';
import { labVariants, variantPath as labVariantPath } from '@/content/sudoku-lab';
import { JOB_ARTICLES } from '@/content/job/articles';
import { readPath } from '@/content/job/paths';
import { articleSlug } from '@/lib/articleEngage';

export const dynamic = 'force-static';

type Ref = { path: string; ko: string; en: string };

export function GET() {
  const out: Record<string, Ref> = {};
  const put = (section: string, slug: string, ref: Ref) => { out[`${section}/${slug}`] = ref; };

  for (const a of devlogArticles()) put('devlog', a.slug, { path: devlogPath(a.slug), ko: a.ko.title, en: a.en.title });
  const guidesEn = guideListings('en');
  for (const ko of guideListings('ko')) {
    const href = GAMES.find((g) => g.id === ko.game)?.href;
    const en = guidesEn.find((e) => e.game === ko.game);
    if (href) put('guide', href.slice(1), { path: ko.path, ko: ko.title, en: en?.title ?? ko.title });
  }
  for (const a of CUBE_ARTICLES) put('guide', `puzzle-cube-${a.slug}`, { path: cubeArticlePath(a.slug), ko: a.ko.title, en: a.en.title });
  for (const a of gtArticles()) put('game-theory', a.slug, { path: gtArticlePath(a.slug), ko: a.ko.title, en: a.en.title });
  for (const a of ARTICLES) put('board-games', a.slug, { path: wikiPath(a.slug), ko: a.ko.title, en: a.en.title });
  for (const s of SHOWS_UPCOMING) put('show', s.slug, { path: upcomingPath(s), ko: s.ko.name, en: s.en.name });
  for (const s of SHOWS_WRITTEN) {
    put('show', s.slug, { path: showPath(s), ko: s.ko.name, en: s.en.name });
    for (const g of s.games) put('show-game', articleSlug(s.slug, g.slug), { path: gamePath(s, g), ko: `${s.ko.name} · ${g.ko.name}`, en: `${s.en.name} · ${g.en.name}` });
  }
  for (const v of labVariants()) put('lab-sudoku', v.slug, { path: labVariantPath(v.slug), ko: v.ko.title, en: v.en.title });
  for (const a of JOB_ARTICLES) put('job', a.slug, { path: readPath(a.slug), ko: a.title, en: a.title });

  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
