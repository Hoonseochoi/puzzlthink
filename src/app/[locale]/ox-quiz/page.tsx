import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import GameGate from '@/components/GameGate';
import GameIntroHero from '@/components/GameIntroHero';
import JsonLd from '@/components/JsonLd';
import GameArticle, { guideFaq } from '@/components/guide/GameArticle';
import OxGame from '@/components/oxQuiz/OxGame';
import { OxPreview, OxTutorialSteps } from '@/components/oxQuiz/OxShowcase';
import { hasTitleScreen } from '@/lib/gameTheme';
import { breadcrumbJsonLd, faqJsonLd, gameJsonLd, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const korean = locale !== 'en';
  return pageMetadata({
    locale, path: '/ox-quiz',
    title: korean ? 'OX:실력과운 — 매일 20문제 OX 퀴즈, 10초 스피드 상식 퀴즈 (무료)' : 'OX: Skill & Luck — Daily True or False Quiz, 10 Seconds Each (Free)',
    description: korean
      ? '한 문제에 10초, 하루 20문제 OX 퀴즈. 쉬운 상식에서 시작해 알고 보면 신기한 잡학, 마지막엔 찍기 대결까지. 틀리면 거기서 끝나고, 몇 번까지 갔는지로 매일 순위를 겨뤄요. 정답률로 겨루는 솔로 모드와 로그인 없이 푸는 지난 퀴즈도 있어요. 무료.'
      : 'Twenty true-or-false questions a day, ten seconds each. It starts with things you know, moves on to facts too odd to believe, and ends in pure luck. One wrong answer and the run is over. Daily ranking, a solo mode ranked by accuracy, and past quizzes with no sign-in. Free.',
    keywords: korean
      ? ['OX퀴즈', 'OX 퀴즈', '상식 퀴즈', 'OX 게임', '스피드 퀴즈', '잡학 퀴즈', '매일 퀴즈', '오늘의 퀴즈', '알쓸신잡 퀴즈', '실력과 운']
      : ['true or false quiz', 'daily quiz', 'trivia quiz', 'speed quiz', 'useless facts quiz', 'OX quiz', 'general knowledge quiz', '10 second quiz'],
  });
}

export default async function OxQuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const tg = await getTranslations({ locale, namespace: 'Games' });
  const faq = guideFaq('oxQuiz', locale), name = tc('oxQuiz');
  const hero = hasTitleScreen('oxQuiz') ? <GameIntroHero locale={locale} id="oxQuiz" /> : (
    <div className="grid items-center gap-10 md:grid-cols-[1fr_300px]">
      <GameIntroHero locale={locale} id="oxQuiz" />
      <div className="mx-auto w-[260px] md:w-[300px]" aria-hidden><OxPreview /></div>
    </div>
  );
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        gameJsonLd({ locale, path: '/ox-quiz', name, alternateName: ['OX:실력과운', 'OX: Skill & Luck', 'OX 퀴즈', 'True or false quiz'], description: tg('games.oxQuiz.tagline'), genre: ['Quiz', 'Trivia game'], players: { min: 1, max: 1 } }),
        ...(faq ? [faqJsonLd(faq)] : []),
        breadcrumbJsonLd(locale, [{ name: 'PUZZLTHINK', path: '' }, { name: korean(locale) ? '게임' : 'Games', path: '/games' }, { name, path: '/ox-quiz' }]),
      ] }} />
      <GameGate game="oxQuiz" accent="#e4203a" ink="#ffffff" tutorial={<OxTutorialSteps locale={locale} />} hero={hero} guide={<GameArticle locale={locale} game="oxQuiz" />}>
        <OxGame />
      </GameGate>
    </>
  );
}
const korean = (locale: string) => locale !== 'en';
