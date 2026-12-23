import { getTranslations } from 'next-intl/server';
import { ArrowRight, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { SHOWS_WRITTEN, showPath } from '@/content/shows';

/** The two series people search by name, newest season first. The other shows with a playable game follow as a short list. */
const SERIES = [
  { id: 'devils-plan', title: "The Devil's Plan games", lead: (all: number, play: number) => `The Devil's Plan is Netflix's Korean brain-survival show. Its three seasons used ${all} games, and ${play} of them have a free playable version here. Pick a season for every game and its rules, or a game to play it now.` },
  { id: 'the-genius', title: 'The Genius games', lead: (all: number, play: number) => `The Genius (tvN, from 2013) made brain-survival shows popular in Korea. Its four seasons used ${all} games, and ${play} of them are playable here.` },
] as const;

/** Season number from the show's slug ('devils-plan-3' → 3); null for the British remake, which is not a season. */
const season = (slug: string) => Number(/-(\d)$/.exec(slug)?.[1] ?? 0) || null;

const playable = (games: { site?: GameId }[]) => [...new Set(games.flatMap((g) => (g.site ? [g.site] : [])))];

/**
 * English /games only: an index of the TV-show games by season, above the full game list, so "devil's plan games" lands
 * on a page that answers it at once. Built from src/content/shows, so a newly added game or season joins by itself.
 */
export default async function PlayableShowGames({ locale }: { locale: string }) {
  const tc = await getTranslations({ locale, namespace: 'Common' });
  const hrefOf = (id: GameId) => GAMES.find((g) => g.id === id)?.href;
  const chip = (id: GameId) => {
    const href = hrefOf(id);
    return href && (
      <li key={id} data-play-game={id}>
        <Link href={href} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/70 px-3.5 py-2 text-[13px] font-extrabold transition hover:bg-white"><Play size={11} fill="currentColor" className="shrink-0 text-black/45" />{tc(id)}</Link>
      </li>
    );
  };
  const others = SHOWS_WRITTEN.filter((s) => !(season(s.slug) && SERIES.some((x) => x.id === s.series)) && playable(s.games).length);

  return (
    <div className="mx-auto mt-10 max-w-3xl space-y-10">
      {SERIES.map((series) => {
        const shows = SHOWS_WRITTEN.filter((s) => s.series === series.id && season(s.slug));
        const ids = new Set(shows.flatMap((s) => playable(s.games)));
        return (
          <section key={series.id}>
            <h2 className="text-2xl font-black tracking-[-0.04em] sm:text-3xl">{series.title}</h2>
            <p className="mt-2 text-sm leading-7 text-black/60">{series.lead(shows.reduce((n, s) => n + s.games.length, 0), ids.size)}</p>
            <div className="mt-4 space-y-3">
              {shows.map((show) => {
                const here = playable(show.games);
                return (
                  <div key={show.slug} className="rounded-[20px] border border-black/10 bg-[#f9f7f1] p-4 sm:p-5">
                    <h3 className="text-[15px] font-black"><Link href={showPath(show)} className="inline-flex items-center gap-1 underline-offset-2 hover:underline">Season {season(show.slug)}: {show.en.name.replace(/ \(season \d\)$/, '')}<ArrowRight size={14} className="shrink-0" /></Link></h3>
                    <p className="mt-0.5 text-xs font-bold text-black/50">{show.aired.start.slice(0, 4)} · {show.games.length} games explained{here.length ? ` · ${here.length} playable here` : ''}</p>
                    {here.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{here.map(chip)}</ul>}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {others.length > 0 && (
        <section>
          <h2 className="text-xl font-black tracking-[-0.04em] sm:text-2xl">Games from other survival shows</h2>
          <ul className="mt-3 space-y-3">
            {others.map((show) => (
              <li key={show.slug} className="text-sm">
                <Link href={showPath(show)} className="font-extrabold underline-offset-2 hover:underline">{show.en.name}</Link>
                <ul className="mt-1.5 flex flex-wrap gap-2">{playable(show.games).map(chip)}</ul>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-xs leading-6 text-black/50">These are unofficial, fan-made versions. PUZZLTHINK is not affiliated with the shows or their broadcasters.</p>
    </div>
  );
}
