import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import FogSlitherGame from '@/components/fogSlither/FogSlitherGame';
import { FogTutorialSteps } from '@/components/fogSlither/FogTutorial';
import { FOG_ACCENT, FOG_INK, FogTile, Keeper } from '@/components/fogSlither/FogParts';
import { hasTitleScreen } from '@/lib/gameTheme';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/fog-slither',
    title: korean ? '안개 슬리더 — 숫자가 안개에 숨은 슬리더링크, 맵 차지·맵 뺏기 온라인 무료' : 'Fog Slither — a slitherlink with its numbers hidden in fog: claim and steal maps, free online',
    description: korean
      ? '숫자 대부분이 안개에 가려진 새로운 슬리더링크. 선이나 ✕를 확정하면 닿은 칸의 숫자가 드러나고, 틀리면 등불이 꺼져요. 아무도 풀지 않은 맵을 차지하고 남의 맵을 더 빨리 풀어 뺏는 맵 개수 랭킹, 5×5·7×7·10×10 연습까지 무료. PUZZLTHINK 오리지널 퍼즐.'
      : 'A new slitherlink with most numbers hidden in fog. Settle a line or an ✕ and the cells it touches are revealed; a wrong move puts out a lamp. Claim maps nobody has solved, steal others by solving faster, ranked by maps held, plus 5×5 · 7×7 · 10×10 practice, free. A PUZZLTHINK original.',
    keywords: korean
      ? ['안개 슬리더', '안개 슬리더링크', '슬리더링크', '슬리더링크 온라인', '슬리더링크 맵 뺏기', '논리 퍼즐', '고리 퍼즐', '퍼즐띵크 오리지널']
      : ['Fog Slither', 'Fog Slitherlink', 'slitherlink', 'slitherlink online', 'map challenge', 'loop puzzle', 'logic puzzle', 'PUZZLTHINK original'],
  });
}

/** The hero's art: the sample board with the keeper standing at its corner. */
function HeroArt() {
  return (
    <div className="relative mx-auto w-[240px] md:w-[280px]" aria-hidden>
      <div className="overflow-hidden rounded-[22px] border border-[#ffb547]/25 shadow-[0_0_60px_rgba(255,181,71,0.18)]"><FogTile className="block h-full w-full" /></div>
      <Keeper size={92} className="absolute -bottom-7 -left-6" />
    </div>
  );
}

export default async function FogSlitherPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('fogSlither', locale);
  const name = tc('fogSlither');
  // On its title screen the key art is the fog lifting off a board (src/components/titleScreen/KeyArt.tsx).
  const hero = hasTitleScreen('fogSlither') ? <GameIntroHero locale={locale} id="fogSlither" /> : (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="fogSlither" />
      <HeroArt />
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/fog-slither', name, alternateName: ['안개 슬리더', 'Fog Slither', '안개 슬리더링크', 'Fog Slitherlink', 'PUZZLTHINK ORIGINAL'], description: tg('games.fogSlither.tagline'), genre: ['Puzzle', 'Logic puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name, path: '/fog-slither' }]),
      ] }} />
      <GameGate game="fogSlither" accent={FOG_ACCENT} ink={FOG_INK} tutorial={<FogTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="fogSlither" />}>
        <FogSlitherGame />
      </GameGate>
    </>
  );
}
