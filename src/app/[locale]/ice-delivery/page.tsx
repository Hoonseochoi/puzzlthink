import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import IceGame from '@/components/iceDelivery/IceGame';
import { IcePreview, IceTutorialSteps } from '@/components/iceDelivery/IceShowcase';
import { hasTitleScreen } from '@/lib/gameTheme';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/ice-delivery',
    title: korean ? '산타의 빙판 배달 — 쭉 미끄러지는 산타로 모든 집에 선물 배달 (무료 크리스마스 얼음 퍼즐)' : "Santa's Ice Delivery — Christmas Ice Sliding Puzzle, Play Free Online",
    description: korean
      ? '한 번 밀면 나무나 집에 닿을 때까지 쭉 미끄러지는 산타를 밀어 모든 집에 선물을 배달하는 크리스마스 퍼즐. 금 간 얼음은 한 번 지나가면 깨져요. 매일 33곳의 배달길이 열리고 가장 빨리 배달한 사람이 집의 주인, 밤하늘 은하수의 우주산타는 3점! 연습과 튜토리얼은 로그인 없이. PUZZLTHINK 오리지널, 무료.'
      : 'Push Santa and he slides until a tree or a house stops him: deliver a present to every house in this Christmas ice puzzle. Cracked ice breaks once crossed. 33 houses open every day, the fastest delivery owns each one, and Space Santa houses under the Milky Way are worth 3 points. Practice and tutorial without signing in. A PUZZLTHINK original, free.',
    keywords: korean
      ? ['산타의 빙판 배달', '산타 게임', '크리스마스 게임', '크리스마스 퍼즐', '얼음 퍼즐', '미끄러지기 퍼즐', '빙판 퍼즐', '우주산타', '퍼즐 게임 무료', 'PUZZLTHINK 오리지널']
      : ["Santa's Ice Delivery", 'Santa game', 'Christmas game', 'Christmas puzzle', 'ice sliding puzzle', 'sliding puzzle', 'ice puzzle', 'free puzzle game', 'PUZZLTHINK original'],
  });
}

export default async function IceDeliveryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('iceDelivery', locale);
  const name = tc('iceDelivery');
  const hero = hasTitleScreen('iceDelivery') ? <GameIntroHero locale={locale} id="iceDelivery" /> : (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="iceDelivery" />
      <div className="mx-auto w-[260px] md:w-[300px]" aria-hidden><IcePreview /></div>
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/ice-delivery', name, alternateName: ['산타의 빙판 배달', "Santa's Ice Delivery", 'Ice sliding puzzle', '얼음 미끄러지기 퍼즐', 'PUZZLTHINK ORIGINAL'], description: tg('games.iceDelivery.tagline'), genre: ['Puzzle', 'Logic puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: 'ORIGINAL', path: '/originals' }, { name, path: '/ice-delivery' }]),
      ] }} />
      <GameGate game="iceDelivery" accent="#ff5a5f" ink="#ffffff" tutorial={<IceTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="iceDelivery" />}>
        <IceGame />
      </GameGate>
    </>
  );
}
