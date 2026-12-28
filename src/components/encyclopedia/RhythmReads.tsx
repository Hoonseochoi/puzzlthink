// 게임의 공략 글과 첫 화면 아래 글에서 리듬게임 백과 글로 가는 길. 해당하는 글이 없는 게임에서는 아무것도 그리지 않아요.
import { Link } from '@/i18n/routing';
import { card } from '@/components/guide/GuideBlocks';
import { rhythmReads, wikiLocale, wikiPath } from '@/content/encyclopedia';
import type { GameId } from '@/lib/gameCatalog';

export default function RhythmReads({ game, locale }: { game: GameId; locale: string }) {
  const loc = wikiLocale(locale), reads = rhythmReads(game);
  if (!reads.length) return null;
  return (
    <section data-play-hide="articles" className="mt-16">
      <h2 className="text-xl font-black tracking-[-0.03em]">{loc === 'en' ? 'More on rhythm games' : '리듬게임 더 알아보기'}</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {reads.map((a) => (
          <li key={a.slug} className={`p-5 ${card}`}>
            <h3 className="break-keep font-black"><Link href={wikiPath(a.slug)} className="hover:text-(--accent)">{a[loc].title}</Link></h3>
            <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/55">{a[loc].summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
