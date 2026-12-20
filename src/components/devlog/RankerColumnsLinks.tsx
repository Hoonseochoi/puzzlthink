// 「랭커 플레이 분석」 links for a game's guide page: the dev-blog posts in category 'players' about this game (the hub
// post first). Renders nothing when there are none. Server component.
import { Link } from '@/i18n/routing';
import { devlogArticles, devlogLocale, devlogPath } from '@/content/devlog';
import type { GameId } from '@/lib/gameCatalog';

const UI = {
  ko: { title: '랭커 플레이 분석', lead: '순위표 위쪽 플레이어들의 실제 수 순서와 시간으로 본, 빨리 푸는 법이에요.' },
  en: { title: 'How the rankers play', lead: 'How top-ranked players solve fast, from their real move order and timing.' },
};

export default function RankerColumnsLinks({ game, locale }: { game: GameId; locale: string }) {
  const loc = devlogLocale(locale);
  const posts = devlogArticles().filter((a) => a.category === 'players' && a.games.includes(game));
  if (!posts.length) return null;
  return (
    <section id="rankers" className="mt-16 scroll-mt-20">
      <h2 className="text-xl font-black tracking-[-0.03em]">{UI[loc].title}</h2>
      <p className="mt-2 break-keep text-sm leading-7 text-white/55">{UI[loc].lead}</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {posts.map((a) => (
          <li key={a.slug}>
            <Link href={devlogPath(a.slug)} className="block h-full rounded-[18px] border border-white/10 bg-white/[0.035] p-5 transition hover:border-white/30">
              <p className="font-black text-white/90">{a[loc].title}</p>
              <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/55">{a[loc].summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
