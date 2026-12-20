// 「게임 해보러 가기」: the games an article talks about, as cards that open each game's page. Names, routes and colours
// come from the game catalog (src/lib/gameCatalog.ts); each card's icon is the game's home-card picture (GamePlayIcon).
import { getTranslations } from 'next-intl/server';
import { ArrowRight, Gamepad2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import type { DevlogArticle } from '@/content/devlog/types';
import GamePlayIcon from './GamePlayIcon';

const UI = {
  ko: { title: '게임 해보러 가기', lead: '이 글에서 다룬 게임이에요. 눌러서 바로 해 보세요.' },
  en: { title: 'Play the games', lead: 'The games in this note. Tap one to play.' },
} as const;

export default async function GamePlayLinks({ article, locale }: { article: DevlogArticle; locale: string }) {
  const loc = locale === 'en' ? 'en' : 'ko';
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const ids: GameId[] = article.play ?? article.games;
  const cards = [
    ...ids.map((id) => GAMES.find((g) => g.id === id)).filter((g) => g !== undefined).map((g) => ({ key: g.id, href: g.href as string, name: tc(g.id), id: g.id })),
    ...(article.playExtras ?? []).map((x) => {
      const g = GAMES.find((c) => c.id === x.game);
      return g ? { key: `${g.id}${x.sub}`, href: `${g.href}${x.sub}`, name: x[loc], id: g.id } : null;
    }).filter((c) => c !== null),
  ];
  if (!cards.length) return null;
  return (
    <section id="play" className="mt-16 scroll-mt-20" aria-labelledby="play-title">
      <h2 id="play-title" className="flex items-center gap-2 text-2xl font-black tracking-[-0.03em]"><Gamepad2 size={20} className="text-(--accent)" />{UI[loc].title}</h2>
      <p className="mt-3 break-keep text-[14px] leading-7 text-white/50">{UI[loc].lead}</p>
      <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.key}>
            <Link href={c.href} className="group flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/[0.035] px-3.5 py-3 transition hover:border-white/25 hover:bg-white/[0.07]">
              <GamePlayIcon id={c.id} title={c.name} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-black text-white/90">{c.name}</span>
              <ArrowRight size={16} className="shrink-0 text-white/35 transition group-hover:translate-x-0.5 group-hover:text-white/80" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
