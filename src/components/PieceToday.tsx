"use client";

import { type ReactNode, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { GAMES } from '@/lib/gameCatalog';
import { RESULT_EVENT } from '@/lib/perks';
import { PUZZLE_PAY } from '@/lib/puzzlePiece';
import { readRecent } from '@/lib/recentGames';
import { getSupabase } from '@/lib/supabase';
import { useNow } from '@/lib/useNow';
import { useAuth } from './AuthProvider';
import { homeClick } from './home/homeClick';
import { Piece } from './Piece';
import { PuzzlePiece } from './PuzzlePiece';

type Today = { day: string; ox: number; half: number; puzzle: number; ai: number };
type Game = (typeof GAMES)[number];
const kstDay = (at: number) => new Date(at + 9 * 3_600_000).toISOString().slice(0, 10);
const statOf = (g: Game) => g.id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
/** Any clear of these pays, so one of them can stand for 「퍼즐 한 판」 (not the dailies, nor the runs that ask for a score). */
const EASY = new Set(['slitherlink', 'hexslither', 'nonogram', 'starbattle', 'colorlink', 'binairo', 'lightup', 'kakuro', 'kenken', 'hitori', 'masyu', 'nurikabe', 'onestroke', 'fog_slither', 'puzzle_snug', 'sudoku', 'hidden_word', 'hidden_word_plus'].filter((id) => PUZZLE_PAY[id]));
/** 어려움 AI, one tap from the game's page. */
const RIVALS = new Set(['wallgo', 'wallgo2', 'janggi', 'russian_janggi', 'blind_gomoku', 'black_white', 'black_white_2', 'color_link_duel', 'heavy13', 'indian_poker', 'point_omok', 'three_story_omok', 'monorail', 'hit_stay', 'sniper_holdem', 'choice_holdem']);

/**
 * 「오늘 받을 수 있는 피스」 (owner, 12/31): four pieces within anyone's reach today, marked once they are in (my_pieces_today). On the
 * home under 오늘의 도전 and on top of the 피스 경쟁전. 퍼즐 and AI point at the game this browser played last. A guest sees what there
 * is without marks; so does a member if the server cannot say.
 */
export default function PieceToday({ from, className = '' }: { from: 'home' | 'race'; className?: string }) {
  const en = useLocale() === 'en';
  const tc = useTranslations('Common');
  const { user, ready } = useAuth();
  const uid = user?.id ?? null, now = useNow(), day = now ? kstDay(now) : '';
  const [got, setGot] = useState<{ uid: string; today: Today } | null>(null);
  useEffect(() => {
    if (!uid || !day) return;
    let alive = true, timer = 0;
    const load = () => { getSupabase()?.rpc('my_pieces_today').then(({ data }) => { if (alive && data) setGot({ uid, today: data as Today }); }); };
    const back = () => { if (document.visibilityState === 'visible') load(); };
    const soon = () => { window.clearTimeout(timer); timer = window.setTimeout(load, 2500); };
    load();
    document.addEventListener('visibilitychange', back);
    window.addEventListener(RESULT_EVENT, soon);
    return () => { alive = false; window.clearTimeout(timer); document.removeEventListener('visibilitychange', back); window.removeEventListener(RESULT_EVENT, soon); };
  }, [uid, day]);
  const mine = got && got.uid === uid && got.today.day === day ? got.today : null; // yesterday's marks go at midnight
  const recent = now ? readRecent() : []; // the browser's own list, after the first paint
  const last = (set: Set<string>, otherwise: string): Game => recent.map((href) => GAMES.find((g) => g.href === href)).find((g) => g && set.has(statOf(g))) ?? GAMES.find((g) => statOf(g) === otherwise)!;
  const puzzle = last(EASY, 'fog_slither'), rival = last(RIVALS, 'wallgo');

  const tiles: { key: keyof Omit<Today, 'day'>; href: Game['href']; title: string; sub: string; icon: ReactNode; gold?: boolean }[] = [
    { key: 'ox', href: '/ox-quiz', title: en ? "Today's OX" : '오늘의 OX', sub: en ? 'Finish it' : '끝까지 풀기', icon: <PuzzlePiece size={25} /> },
    { key: 'half', href: '/puzzle-half', title: en ? "Today's cuts" : '오늘의 하프', sub: en ? 'All 10 cuts' : '10개 자르기', icon: <PuzzlePiece size={25} /> },
    { key: 'puzzle', href: puzzle.href, title: en ? '1 puzzle' : '퍼즐 한 판', sub: tc(puzzle.id), icon: <PuzzlePiece size={25} /> },
    { key: 'ai', href: rival.href, title: en ? 'Beat Hard AI' : 'AI 어려움', sub: tc(rival.id), icon: <Piece size={18} />, gold: true },
  ];
  const n = mine ? tiles.filter((x) => mine[x.key] > 0).length : 0;
  const note = mine ? (n === tiles.length ? (en ? 'All done today!' : '오늘 다 받았어요!') : en ? `${n}/${tiles.length} today` : `오늘 ${n}/${tiles.length}`)
    : ready && !user ? (en ? 'Sign in to collect' : '로그인하면 모여요') : ' ';
  return (
    <section data-piece-today className={`rounded-[24px] bg-white p-3.5 text-[#17201e] ring-1 ring-black/[.07] ${className}`}>
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="break-keep text-[15px] font-black leading-5 tracking-[-0.04em]">{en ? 'Pieces you can earn today' : '오늘 받을 수 있는 피스'}</h2>
        <span className={`shrink-0 text-[13px] font-extrabold leading-5 tabular-nums ${mine && n === tiles.length ? 'text-[#0b7a4b]' : 'text-black/60'}`}>{note}</span>
      </div>
      <ul className="mt-2.5 grid grid-cols-4 gap-1.5">
        {tiles.map((x) => {
          const done = !!mine && mine[x.key] > 0;
          return (
            <li key={x.key} className="min-w-0">
              <Link href={x.href} onClick={() => homeClick('daily', `piece-${from}-${x.key}`)} aria-label={`${x.title} · ${x.sub}${done ? (en ? ' · done' : ' · 받았어요') : ''}`} data-done={done ? '' : undefined}
                className="flex min-h-[104px] flex-col items-center rounded-[16px] px-0.5 pb-1.5 pt-2 text-center transition hover:bg-black/[.03] active:scale-[.97]">
                <span className={`relative grid h-12 w-12 place-items-center rounded-[14px] border-2 ${done ? (x.gold ? 'border-[#d9a92e] bg-[#fff3cf]' : 'border-[#a06bff] bg-[#f0e7ff]') : `border-dashed ${x.gold ? 'border-[#d9a92e]/60' : 'border-[#a06bff]/55'}`}`}>
                  <span className={done ? '' : 'opacity-60'}>{x.icon}</span>
                  {done && <span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-[#16a566] text-white"><Check size={12} strokeWidth={4} aria-hidden /></span>}
                </span>
                <b className="mt-1.5 w-full truncate text-[12.5px] font-black leading-4 tracking-[-0.05em]">{x.title}</b>
                <span className={`w-full truncate text-[11.5px] font-bold leading-4 tracking-[-0.04em] ${done ? 'text-[#0b7a4b]' : 'text-black/60'}`}>{done ? (en ? 'Got it' : '받았어요') : x.sub}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
