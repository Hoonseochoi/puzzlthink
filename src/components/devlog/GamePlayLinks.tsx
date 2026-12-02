// 「게임 해보러 가기」: the games an article talks about, as cards that open each game's page. Names, routes and colours
// come from the game catalog (src/lib/gameCatalog.ts); the catalog has no icon field, so each card's mark is a go
// stone in the game's catalog colour (the site's icon style), with the first letter of its name.
import { getTranslations } from 'next-intl/server';
import { ArrowRight, Gamepad2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import type { DevlogArticle } from '@/content/devlog/types';

const UI = {
  ko: { title: '게임 해보러 가기', lead: '이 글에서 다룬 게임이에요. 눌러서 바로 해 보세요.' },
  en: { title: 'Play the games', lead: 'The games in this note. Tap one to play.' },
} as const;

function Stone({ color, letter }: { color: string; letter: string }) {
  return (
    <span aria-hidden className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-[15px] font-black text-black/75 shadow-[inset_-3px_-4px_8px_rgba(0,0,0,.28),inset_3px_3px_6px_rgba(255,255,255,.45),0_3px_10px_rgba(0,0,0,.35)]"
      style={{ background: `radial-gradient(circle at 34% 28%, #ffffff 0%, ${color} 45%, ${color} 70%, rgba(0,0,0,.35) 140%)` }}>
      {letter}
    </span>
  );
}

export default async function GamePlayLinks({ article, locale }: { article: DevlogArticle; locale: string }) {
  const loc = locale === 'en' ? 'en' : 'ko';
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const ids: GameId[] = article.play ?? article.games;
  const cards = [
    ...ids.map((id) => GAMES.find((g) => g.id === id)).filter((g) => g !== undefined).map((g) => ({ key: g.id, href: g.href as string, name: tc(g.id), color: g.color })),
    ...(article.playExtras ?? []).map((x) => {
      const g = GAMES.find((c) => c.id === x.game);
      return g ? { key: `${g.id}${x.sub}`, href: `${g.href}${x.sub}`, name: x[loc], color: g.color } : null;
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
              <Stone color={c.color === '#2b2b31' ? '#9aa0ad' : c.color} letter={c.name.slice(0, 1)} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-black text-white/90">{c.name}</span>
              <ArrowRight size={16} className="shrink-0 text-white/35 transition group-hover:translate-x-0.5 group-hover:text-white/80" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
