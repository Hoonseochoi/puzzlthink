import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import PaintGame from '@/components/paintIt/PaintGame';
import { PaintPreview, PaintTutorialSteps } from '@/components/paintIt/PaintShowcase';
import { hasTitleScreen } from '@/lib/gameTheme';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/paint-it',
    title: korean ? 'Paint it — 쭉 미끄러지며 칠하는 은하 색칠 퍼즐 (무료)' : 'Paint it — Free Galaxy Paint Puzzle, Slide to Color Every Cell',
    description: korean
      ? '한 번 밀면 벽에 닿을 때까지 미끄러지고 지나간 칸이 모두 칠해지는 은하 색칠 퍼즐. 빈 칸을 전부 칠하면 판이 은하로 피어나요. 매일 새 별 33개가 열리고, 가장 빨리 칠한 사람이 별의 주인이에요. 두 가지 색으로 칠하는 은하 판은 3점! 연습과 튜토리얼은 로그인 없이. PUZZLTHINK 오리지널, 무료.'
      : 'A free paint puzzle in space: one push slides the painter until a wall stops them, and every cell on the way takes the color. Paint them all and the board blooms into a galaxy. 33 new stars open every day, the fastest painter owns each one, and two-color Galaxy boards are worth 3 points. Practice and tutorial without signing in. A PUZZLTHINK original.',
    keywords: korean
      ? ['Paint it', '페인트잇', '색칠 퍼즐', '은하 색칠 퍼즐', '색칠하기 게임', '칸 칠하기 퍼즐', '미끄러지기 퍼즐', '우주 퍼즐', '퍼즐 게임 무료', 'PUZZLTHINK 오리지널']
      : ['Paint it', 'paint puzzle', 'color puzzle', 'paint every cell', 'sliding puzzle', 'galaxy puzzle', 'slide and paint game', 'free puzzle game', 'PUZZLTHINK original'],
  });
}

export default async function PaintItPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('paintIt', locale);
  const name = tc('paintIt');
  const hero = hasTitleScreen('paintIt') ? <GameIntroHero locale={locale} id="paintIt" /> : (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="paintIt" />
      <div className="mx-auto w-[260px] md:w-[300px]" aria-hidden><PaintPreview /></div>
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/paint-it', name, alternateName: ['페인트 잇', '은하 색칠 퍼즐', 'Galaxy paint puzzle', 'PUZZLTHINK ORIGINAL'], description: tg('games.paintIt.tagline'), genre: ['Puzzle', 'Logic puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: 'ORIGINAL', path: '/originals' }, { name, path: '/paint-it' }]),
      ] }} />
      <GameGate game="paintIt" accent="#b06bff" ink="#ffffff" tutorial={<PaintTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="paintIt" />}>
        <PaintGame />
      </GameGate>
    </>
  );
}
