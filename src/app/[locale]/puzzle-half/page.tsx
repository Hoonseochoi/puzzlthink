import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import HalfGame from '@/components/puzzleHalf/HalfGame';
import { HalfPreview, HalfTutorialSteps } from '@/components/puzzleHalf/HalfArt';
import { hasTitleScreen } from '@/lib/gameTheme';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/puzzle-half',
    title: korean ? '퍼즐하프 — 도형을 한 번에 50 : 50으로 자르기 (무료 반반 자르기 게임)' : 'Puzzle Half — Cut the Shape in Half, 50/50 Area Game (Free Online)',
    description: korean
      ? '도형을 딱 한 번 잘라 양쪽 넓이를 50 : 50으로 맞추는 퍼즐. 쿠키, 치즈, 나라 지도까지 매일 모두에게 같은 도형 10개가 나오고 평균 정확도로 순위를 겨뤄요. 도형 1000여 개를 하나씩 깨는 솔로 모드, 로그인 없는 연습까지. PUZZLTHINK 오리지널, 무료.'
      : 'Can you cut a shape exactly in half? Slice cookies, cheese and whole countries with one straight line and see both areas to 0.1%. The same ten shapes for everybody each day, ranked by average accuracy, a solo mode with 1,000+ shapes, and practice with no sign-in. A free PUZZLTHINK original.',
    keywords: korean
      ? ['퍼즐하프', '반으로 자르기 게임', '50대50 게임', '반반 자르기', '도형 자르기 게임', '정확히 반', '넓이 퍼즐', '눈썰미 게임', '매일 퍼즐', 'PUZZLTHINK 오리지널']
      : ['Puzzle Half', 'cut in half game', 'cut the shape in half', '50/50 game', 'slice shapes game', 'half area puzzle', 'eyeball game', 'daily puzzle', 'PUZZLTHINK original'],
  });
}

export default async function PuzzleHalfPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('puzzleHalf', locale);
  const name = tc('puzzleHalf');
  const hero = hasTitleScreen('puzzleHalf') ? <GameIntroHero locale={locale} id="puzzleHalf" /> : (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="puzzleHalf" />
      <div className="mx-auto w-[260px] md:w-[300px]" aria-hidden><HalfPreview /></div>
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/puzzle-half', name, alternateName: ['퍼즐하프', 'Puzzle Half', '반으로 자르기 게임', 'Cut in half game', 'PUZZLTHINK ORIGINAL'], description: tg('games.puzzleHalf.tagline'), genre: ['Puzzle', 'Casual game'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: 'ORIGINAL', path: '/originals' }, { name, path: '/puzzle-half' }]),
      ] }} />
      <GameGate game="puzzleHalf" accent="#ff6b57" ink="#ffffff" tutorial={<HalfTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="puzzleHalf" />}>
        <HalfGame />
      </GameGate>
    </>
  );
}
