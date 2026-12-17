import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import KakuroGame from '@/components/kakuro/KakuroGame';
import { KAKURO_ACCENT, KAKURO_INK } from '@/components/kakuro/KakuroArt';
import { KakuroKeyArt } from '@/components/kakuro/KakuroKeyArt';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/kakuro',
    title: korean ? '카쿠로 무료 온라인 — 덧셈 숫자 퍼즐 (입문 6×6 · 보통 8×8 · 어려움 10×10)' : 'Kakuro free online — the cross-sum number puzzle (6×6 · 8×8 · 10×10)',
    description: korean
      ? '가로·세로로 이어진 칸에 1~9를 넣어 검은 칸에 적힌 합을 맞추는 카쿠로(가쿠로, 크로스섬)! 한 줄에 같은 숫자는 한 번만. 정답이 하나뿐인 무작위 판을 입문·보통·어려움으로, 메모와 합 조합 힌트까지 무료로 풀어요.'
      : 'Fill the white cells with 1–9 so every run across and down adds up to the clue in its black cell, with no digit twice in a run. Random boards with exactly one answer at three levels, pencil marks and a sum-combination hint, free.',
    keywords: korean
      ? ['카쿠로', '가쿠로', '카쿠로 퍼즐', '카쿠로 온라인', '카쿠로 무료', '크로스섬', '덧셈 퍼즐', '숫자 퍼즐', '논리 퍼즐', 'Kakuro']
      : ['Kakuro', 'Kakuro online', 'free Kakuro', 'cross sums', 'cross-sum puzzle', 'Kakro', 'number puzzle', 'logic puzzle'],
  });
}

export default async function KakuroPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('kakuro', locale);
  const name = tc('kakuro');
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/kakuro', name, alternateName: ['카쿠로', '가쿠로', 'Kakuro', 'Cross Sums', 'Kakro'], description: tg('games.kakuro.tagline'), genre: ['Puzzle', 'Logic puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name, path: '/kakuro' }]),
      ] }} />
      <GameGate game="kakuro" accent={KAKURO_ACCENT} ink={KAKURO_INK} hero={<GameIntroHero locale={locale} id="kakuro" art={<KakuroKeyArt />} />} guide={<GameArticle locale={locale} game="kakuro" />}>
        <KakuroGame />
      </GameGate>
    </>
  );
}
