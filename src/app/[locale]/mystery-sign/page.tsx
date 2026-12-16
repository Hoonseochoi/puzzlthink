import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import { hasTitleScreen } from '@/lib/gameTheme';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import MysterySignGame from '@/components/mysterySign/MysterySignGame';
import { MsnTutorialSteps } from '@/components/mysterySign/MsnTutorial';
import { MsnPreview } from '@/components/mysterySign/MsnParts';
import MsnRankers from '@/components/mysterySign/MsnRankers';
import { MSN_ACCENT, MSN_INK } from '@/components/mysterySign/copy';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/mystery-sign',
    title: korean ? '미스터리 사인 — 더 지니어스 그랜드 파이널 결승 게임, 숨은 규칙 찾기 온라인 무료' : 'Mystery Sign — The Genius: Grand Final game, find the hidden rule online',
    description: korean
      ? '더 지니어스: 그랜드 파이널 결승 2회전 미스터리 사인을 무료로. 54 ✦ 76 = ? 가운데 기호의 숨은 규칙을 수를 넣어 보며 찾아내세요. 수 부르기 50번 챌린지 랭킹과 랭커들의 풀이, 친구·공개방 2~6명 버저 대결.'
      : 'Play Mystery Sign, the second game of the final of The Genius: Grand Final, free. Feed numbers to the sign in 54 ✦ 76 = ? and crack its hidden rule. A ranked 50-call challenge with the top players’ replays and 2–6 player buzzer matches.',
    keywords: korean
      ? ['미스터리 사인', '미스터리 사인 게임', '더 지니어스 미스터리 사인', '더 지니어스 그랜드 파이널', '더 지니어스 결승', '더지니어스 결승 게임', '숨은 규칙 찾기', '규칙 추리 게임', '숫자 넌센스 퀴즈']
      : ['Mystery Sign', 'The Genius Grand Final', 'The Genius final game', 'hidden rule game', 'number riddle', 'induction puzzle'],
  });
}

export default async function MysterySignPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('mysterySign', locale)!; // the FAQ GameArticle shows below the board
  const name = tc('mysterySign');
  // 랭커들의 풀이 (top-3 replays and comments) right under the hero and its ranking card.
  const hero = hasTitleScreen('mysterySign') ? <GameIntroHero locale={locale} id="mysterySign" extra={<MsnRankers />} /> : (
    <>
      <div className="grid items-center gap-8 md:grid-cols-[1fr_280px]">
        <GameIntroHero locale={locale} id="mysterySign" />
        <MsnPreview />
      </div>
      <MsnRankers />
    </>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/mystery-sign', name, alternateName: ['미스터리 사인', 'Mystery Sign', '미스터리 사인 게임', '더 지니어스 미스터리 사인'], description: tg('games.mysterySign.tagline'), genre: ['Puzzle', 'Deduction', 'Number game'], players: { min: 1, max: 6 }, show: 'genius34' }),
        faqJsonLd(faq),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name, path: '/mystery-sign' }]),
      ] }} />
      <GameGate game="mysterySign" accent={MSN_ACCENT} ink={MSN_INK} tutorial={<MsnTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="mysterySign" />}>
        <MysterySignGame />
      </GameGate>
    </>
  );
}
