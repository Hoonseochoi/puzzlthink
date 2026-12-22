import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import CubeGame from '@/components/puzzleCube/CubeGame';
import { CubeTutorialSteps } from '@/components/puzzleCube/CubeShowcase';
import CubeColumns from '@/components/puzzleCube/CubeColumns';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/puzzle-cube',
    title: korean ? '퍼즐띵크 큐브 — 온라인 3D 큐브 맞추기, 3일마다 새로 열리는 타임어택 (무료, 3×3)' : 'Puzzlthink Cube — a 3D cube online, with a time attack every three days (free, 3×3)',
    description: korean
      ? '손끝으로 휙휙 돌리는 3×3 큐브를 브라우저에서 바로. 번호가 붙은 큐브로 겨루는 3일 타임어택 랭킹, 처음이어도 끝까지 맞추게 해 주는 단계별 가이드, 키보드 조작까지. 연습은 로그인 없이, 설치 없이 무료예요.'
      : 'Flick a 3×3 cube right in your browser. A three-day time-attack ranking on numbered cubes, a step-by-step guide that takes beginners all the way to a solved cube, and keyboard controls. Practice needs no sign-in or install, and it is free.',
    keywords: korean
      ? ['큐브 맞추기', '온라인 큐브', '큐브 게임', '3x3 큐브', '큐브 맞추는 법', '큐브 공식', '3D 큐브', '큐브 타이머', '스피드 큐빙', '무료 큐브 게임']
      : ['online cube', '3x3 cube online', 'cube puzzle game', 'virtual cube', 'how to solve a 3x3 cube', 'cube timer', 'speedcubing', 'cube solver practice', 'free puzzle game'],
  });
}

export default async function PuzzleCubePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('puzzleCube', locale);
  const name = tc('puzzleCube');
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/puzzle-cube', name, alternateName: ['퍼즐띵크 큐브', '3×3 큐브', 'Puzzlthink Cube', '3×3 cube'], description: tg('games.puzzleCube.tagline'), genre: ['Puzzle', 'Twisty puzzle'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name, path: '/puzzle-cube' }]),
      ] }} />
      <GameGate game="puzzleCube" accent="#3d8bff" ink="#ffffff" tutorial={<CubeTutorialSteps locale={locale} />} hero={<GameIntroHero locale={locale} id="puzzleCube" />}
        guide={<GameArticle locale={locale} game="puzzleCube" extra={<CubeColumns locale={locale} />} />}>
        <CubeGame />
      </GameGate>
    </>
  );
}
