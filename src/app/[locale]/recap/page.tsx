// /recap (나의 퍼즐 결산 / My Puzzle Year): a member's own year on one card, open 2026-12-30 to 2027-01-03 KST. The page is
// the same HTML for everybody; the window, the member and the card are worked out in the browser (RecapClient), so it
// switches itself on and off without a deploy. Not in the sitemap and noindex: it lives for five days.
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import AdBand from '@/components/AdBand';
import SideStickyAd from '@/components/SideStickyAd';
import { Tile } from '@/components/showHub/Parts';
import RecapClient, { type RecapPick } from '@/components/yearRecap/RecapClient';
import { RECAP_COPY } from '@/components/yearRecap/copy';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { pageMetadata } from '@/lib/seo';
import { RECAP_PATH } from '@/lib/yearRecap';

/** Games to show under the card: one of each kind first, all quick to learn. The one a member plays most is left out for them. */
const PICKS: GameId[] = ['slitherlink', 'hiddenWordPlus', 'wallgo2', 'puzzleCube', 'colorlink'];

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params, c = RECAP_COPY[locale === 'en' ? 'en' : 'ko'];
  return pageMetadata({ locale, path: RECAP_PATH, title: c.metaTitle, description: c.metaDescription, noIndex: 'follow' });
}

export default async function RecapPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations('Common'), th = await getTranslations('Home');
  const picks: RecapPick[] = PICKS.map((id) => ({ id, href: GAMES.find((g) => g.id === id)!.href, name: tc(id), desc: th(`${id}Description`), tile: <Tile id={id} title={tc(id)} /> }));
  return (
    <main className="min-h-screen bg-[#f3f0e8] pb-20 text-[#17201e]">
      <RecapClient picks={picks} gameCount={GAMES.length} />
      <div className="relative mx-auto max-w-5xl px-4"><SideStickyAd clear tone="light" /><AdBand className="pt-36" /></div>
    </main>
  );
}
