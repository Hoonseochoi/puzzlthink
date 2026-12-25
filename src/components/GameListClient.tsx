"use client";

import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Skull } from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import { GAMES } from '@/lib/gameCatalog';
import { GENRE, GENRES, GENRE_EVENT, GENRE_LABEL, genreOfHash, type Genre } from '@/lib/gameGenre';
import { hellGames, hellUpdated, isHellNow } from '@/lib/hell';
import { useNow } from '@/lib/useNow';
import { GamePreview } from './HomeClient';
import { FitTile } from './OpenMatchCard';
import AdSlot from './AdSlot';

/** The genre picked by the address ('/game-list#board': the phone menu's 전체 보기), a chip, or the menu while on this page. */
function useGenre() {
  const [genre, setGenre] = useState<Genre | null>(null);
  useEffect(() => {
    const read = () => setGenre(genreOfHash(window.location.hash));
    const told = (e: Event) => setGenre((e as CustomEvent<Genre | null>).detail);
    read();
    window.addEventListener('hashchange', read);
    window.addEventListener('popstate', read);
    window.addEventListener(GENRE_EVENT, told);
    return () => { window.removeEventListener('hashchange', read); window.removeEventListener('popstate', read); window.removeEventListener(GENRE_EVENT, told); };
  }, []);
  const pick = (g: Genre | null) => { setGenre(g); window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${g ? `#${g}` : ''}`); };
  return [genre, pick] as const;
}

/**
 * Two columns (four on wide screens) of game tiles: the home-card picture fitted to a square, and the name. The chips
 * narrow it to one genre; the ad rows belong to the whole list and stay where they were in it.
 */
export default function GameListClient() {
  const tc = useTranslations('Common');
  const th = useTranslations('Hell');
  const tm = useTranslations('Menu');
  const lang = useLocale() === 'en' ? 'en' : 'ko';
  const [genre, pick] = useGenre();
  const now = useNow();
  const games = genre ? GAMES.filter((g) => GENRE[g.id] === genre) : GAMES;
  return (
    <>
    {/* 게임 카테고리: only the games with a 매우 어려움 AI, on the hell page. */}
    {hellGames().some((g) => g.hell.live) && <Link href="/hell" className="hell-surface hell-scan mt-4 flex items-center gap-3 rounded-[18px] border border-[#ff3355]/45 px-4 py-3 text-white shadow-[0_0_24px_rgba(255,36,72,.2)] transition hover:-translate-y-0.5">
      <Skull size={20} className="shrink-0 text-[#ff3355]" />
      <span className="min-w-0 flex-1"><span className="block text-sm font-black">{th('listTitle')}</span><span className="block truncate text-[11px] text-white/55">{th('listDesc', { n: hellGames().filter((g) => g.hell.live).length })}</span></span>
      <span className="hell-btn shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black">{tc('hellModeGo')}</span>
    </Link>}
    <div role="group" aria-label={tm('kinds')} className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {[null, ...GENRES].map((g) => (
        <button key={g ?? 'all'} type="button" aria-pressed={genre === g} onClick={() => pick(g)}
          className={`flex h-11 shrink-0 items-center rounded-full px-4 text-[13px] font-black tracking-[-0.03em] transition active:scale-95 ${genre === g ? 'bg-[#17201e] text-white' : 'bg-white text-black/65 ring-1 ring-inset ring-black/[.07] hover:text-black'}`}>
          {g ? GENRE_LABEL[g][lang] : tm('all')}<span className={`ml-1.5 text-[11.5px] ${genre === g ? 'text-white/65' : 'text-black/50'}`}>{g ? GAMES.filter((x) => GENRE[x.id] === g).length : GAMES.length}</span>
        </button>
      ))}
    </div>
    <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
      {games.map((game, i) => (
        <Fragment key={game.id}>
        <li data-play-game={game.id}>
          <Link href={game.href} className="group block rounded-[18px] border border-black/10 bg-[#f9f7f1] p-2 shadow-[0_8px_24px_rgba(30,38,36,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(30,38,36,0.12)]">
            <FitTile title={tc(game.id)} className="rounded-[12px] bg-white/70">
              <GamePreview id={game.id} />
            </FitTile>
            <p className="mt-2 flex items-center gap-1.5 truncate px-1 pb-0.5 text-[13px] font-black tracking-[-0.02em] sm:text-sm">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: game.color }} />{tc(game.id)}
              {hellUpdated(game.id, now) ? <span title={th('updateNote')} className="ml-auto shrink-0 rounded-full bg-[#ff3355] px-1.5 py-0.5 text-[9px] font-black text-white ring-1 ring-[#ff3355]/50">{th('updateTag')}</span>
                : isHellNow(game.id) && <span className="ml-auto shrink-0 rounded-full bg-[#07060a] px-1.5 py-0.5 text-[9px] font-black text-[#ff3355] ring-1 ring-[#ff3355]/50">HELL</span>}
            </p>
          </Link>
        </li>
        {/* A full-width ad row after every 20 tiles (10 rows on a phone, 5 on wide screens), as on the home page. */}
        {!genre && (i + 1) % 20 === 0 && i + 1 < GAMES.length && <li className="ad-row col-span-full"><AdSlot placement="list" card="h-[250px]" /></li>}
        </Fragment>
      ))}
    </ul>
    </>
  );
}
