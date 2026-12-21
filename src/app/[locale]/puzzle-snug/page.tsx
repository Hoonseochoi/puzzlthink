import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import SnugGame from '@/components/puzzleSnug/SnugGame';
import { BoardPicture, DEMO_BOARD, DEMO_FILL, DEMO_N, SNUG_ACCENT } from '@/components/puzzleSnug/SnugArt';
import { SnugTutorialSteps } from '@/components/puzzleSnug/SnugShowcase';
import { hasTitleScreen } from '@/lib/gameTheme';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/puzzle-snug',
    title: korean ? '퍼즐 스너그 — 행성 조각을 별자리 판에 꼭 맞게, 더 빨리 풀어 맵 뺏기 (무료 온라인 폴리오미노 퍼즐)' : 'Puzzle Snug — fit the planet pieces into the outline, steal maps with faster clears (free online polyomino puzzle)',
    description: korean
      ? '1~5칸짜리 21가지 조각(폴리오미노)을 별자리·행성 모양 판에 남김없이 채우는 퍼즐. 답은 언제나 하나예요. 탭하면 회전, 튕기면 뒤집기. 챌린지 맵이 하루 30곳 열리고 가장 빨리 푼 사람이 주인, 더 빨리 풀면 뺏어요. 숨은 블랙홀 맵은 3점! 연습과 튜토리얼은 로그인 없이. PUZZLTHINK 오리지널, 무료.'
      : 'Fill a star- or planet-shaped board with all 21 pieces of one to five cells (polyominoes). There is always exactly one answer. Tap to turn, flick to flip. Thirty challenge maps open every day: the fastest clear owns a map, a faster one steals it, and hidden black hole maps are worth 3 points. Practice and tutorial without signing in. A PUZZLTHINK original, free.',
    keywords: korean
      ? ['퍼즐 스너그', '폴리오미노 퍼즐', '펜토미노 퍼즐', '조각 맞추기 퍼즐', '블록 퍼즐', '타일 퍼즐', '논리 퍼즐', '퍼즐 게임 무료', 'PUZZLTHINK 오리지널']
      : ['Puzzle Snug', 'polyomino puzzle', 'pentomino puzzle', 'tiling puzzle', 'block fitting puzzle', 'shape puzzle', 'logic puzzle', 'free puzzle game', 'PUZZLTHINK original'],
  });
}

/** The hero's art when the title screen is off: the demo planet, solved. */
function HeroArt() {
  return (
    <div className="mx-auto w-[260px] overflow-hidden rounded-[22px] border border-[#b49bff]/30 bg-[#070a26] shadow-[0_0_60px_rgba(150,120,255,0.2)] md:w-[300px]" aria-hidden>
      <BoardPicture board={DEMO_BOARD} n={DEMO_N} fill={DEMO_FILL} gid="pshero" className="block h-auto w-full" />
    </div>
  );
}

export default async function PuzzleSnugPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('puzzleSnug', locale);
  const name = tc('puzzleSnug');
  const hero = hasTitleScreen('puzzleSnug') ? <GameIntroHero locale={locale} id="puzzleSnug" /> : (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="puzzleSnug" />
      <HeroArt />
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/puzzle-snug', name, alternateName: ['퍼즐 스너그', '폴리오미노 퍼즐', 'Polyomino puzzle', 'Tiling puzzle', 'PUZZLTHINK ORIGINAL'], description: tg('games.puzzleSnug.tagline'), genre: ['Puzzle', 'Logic puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: 'ORIGINAL', path: '/originals' }, { name, path: '/puzzle-snug' }]),
      ] }} />
      <GameGate game="puzzleSnug" accent={SNUG_ACCENT} ink="#140f33" tutorial={<SnugTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="puzzleSnug" />}>
        <SnugGame />
      </GameGate>
    </>
  );
}
