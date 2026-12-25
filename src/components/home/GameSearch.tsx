"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, Search, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useAppGames } from '@/components/playApp/usePlayApp';
import { GENRE, GENRE_LABEL } from '@/lib/gameGenre';
import { GAME_NAMES, matchName } from '@/lib/gameSearch';
import { byChart, isNewGame } from '@/lib/homeToday';
import { useNow } from '@/lib/useNow';
import { pushRecent } from '@/lib/recentGames';
import { FitTile } from '../FitTile';
import { GameArt } from '../GamePicture';
import { homeClick } from './homeClick';

/** Not in the catalogue, but what people look for by name too. */
const PLACES = [
  { href: '/puzzle-tower', ko: '퍼즐의 탑', en: 'Puzzle Tower', also: 'tower 100층', color: '#f5c451' },
  { href: '/puzzle-crime', ko: '퍼즐 크라임', en: 'Puzzle Crime', also: '방탈출 추리 mystery escape', color: '#e8c77a' },
  { href: '/region-war', ko: '퍼즐띵크 지역대전', en: 'PUZZLTHINK Region War', also: '땅따먹기 region', color: '#8f7cff' },
  { href: '/shows', ko: '방송별 게임', en: 'Games by show', also: '데블스 플랜 더 지니어스 소사이어티 게임 devils plan the genius society', color: '#ff4a38' },
] as const;

/** 게임 찾기: every game by its Korean or English name, in the browser only (nothing typed leaves the page). */
export default function GameSearch({ onClose }: { onClose: () => void }) {
  const t = useTranslations('Common');
  const locale = useLocale();
  const lang = locale === 'en' ? 1 : 0;
  const games = useAppGames();
  const now = useNow();
  const [typed, setTyped] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    input.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !box.current) return; // Tab stays inside
      const all = box.current.querySelectorAll<HTMLElement>('a[href], button, input');
      const first = all[0], last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; before?.focus?.(); };
  }, [onClose]);

  const order = useMemo(() => byChart(games, undefined), [games]);
  const asked = typed.trim() !== '';
  const found = asked ? order.map((g) => ({ g, k: matchName(typed, GAME_NAMES[g.id]) })).filter((x) => x.k > 0).sort((a, b) => b.k - a.k).map((x) => x.g) : order.slice(0, 8);
  const places = asked ? PLACES.filter((p) => matchName(typed, [p.ko, p.en, p.also]) > 0) : [];
  const ROW = 'flex min-h-14 items-center gap-3 rounded-2xl px-2 py-1.5 transition hover:bg-white active:bg-white focus-visible:bg-white';
  return (
    <div className="fixed inset-0 z-[70] bg-[#f3f0e8] sm:flex sm:items-start sm:justify-center sm:bg-black/45 sm:p-6 sm:pt-[9vh] sm:backdrop-blur-sm" onClick={onClose}>
      <section ref={box} role="dialog" aria-modal="true" aria-label={t('gameSearch')} onClick={(e) => e.stopPropagation()} className="flex h-dvh w-full flex-col bg-[#f3f0e8] text-[#17201e] sm:h-auto sm:max-h-[76vh] sm:max-w-xl sm:rounded-[28px] sm:shadow-2xl">
        <div className="flex items-center gap-1 px-4 pb-2 pt-3 sm:px-5 sm:pt-5">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-white px-4 ring-2 ring-[#17201e]">
            <Search size={18} strokeWidth={2.6} className="shrink-0" />
            <input ref={input} value={typed} onChange={(e) => setTyped(e.target.value)} type="search" enterKeyHint="search" autoComplete="off" placeholder={t('gameSearchHint')} aria-label={t('gameSearchHint')} className="min-w-0 flex-1 bg-transparent text-[16px] font-bold tracking-[-0.03em] outline-none placeholder:text-black/45" />
          </label>
          <button type="button" onClick={onClose} aria-label={t('gameSearchClose')} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-black/60 hover:text-black"><X size={20} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-8 sm:px-4 sm:pb-5" aria-live="polite">
          {!asked && <p className="px-2 pb-1 pt-2 text-[12px] font-black text-black/55">{t('gameSearchPopular')}</p>}
          {asked && !found.length && !places.length && <p className="px-2 py-10 text-center text-[14px] font-bold text-black/60">{t('gameSearchNone')}</p>}
          <ul>
            {found.map((g) => (
              <li key={g.id} data-play-game={g.id}>
                <Link href={g.href} onClick={() => { pushRecent(g.href); homeClick('search', g.href); onClose(); }} className={ROW}>
                  <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[13px] bg-[#17201e]" style={{ boxShadow: `0 0 0 2px ${g.color}` }}><FitTile title={t(g.id)} className="h-full w-full"><GameArt id={g.id} /></FitTile></span>
                  <span className="min-w-0 flex-1"><b className="flex items-center gap-1.5 text-[15px] font-black tracking-[-0.04em]"><span className="truncate">{t(g.id)}</span>{isNewGame(g.id, now) && <span className="shrink-0 rounded-full bg-[#e0362a] px-1.5 py-[3px] text-[9px] leading-none tracking-[0.08em] text-white">NEW</span>}</b><span className="block truncate text-[12px] font-bold text-black/55">{GENRE_LABEL[GENRE[g.id]][lang ? 'en' : 'ko']}</span></span>
                  <ChevronRight size={16} className="shrink-0 text-black/30" />
                </Link>
              </li>
            ))}
            {places.map((p) => (
              <li key={p.href}>
                <Link href={p.href} onClick={() => { homeClick('search', p.href); onClose(); }} className={ROW}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[#17201e]"><i className="h-4 w-4 rounded-full" style={{ background: p.color }} /></span>
                  <b className="min-w-0 flex-1 truncate text-[15px] font-black tracking-[-0.04em]">{lang ? p.en : p.ko}</b>
                  <ChevronRight size={16} className="shrink-0 text-black/30" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
