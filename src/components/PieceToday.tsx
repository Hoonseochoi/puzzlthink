"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

type Tile = { key: keyof Omit<Today, 'day'>; href: Game['href']; title: string; sub: string; icon: ReactNode; gold?: boolean };

/**
 * 「오늘 받을 수 있는 피스」 (owner, 12/31): four pieces within anyone's reach today, marked once they are in (my_pieces_today). A card on
 * top of the 피스 경쟁전 (PieceToday), a small tag beside 오늘의 도전 on the home (PieceTodayTag). 퍼즐 and AI point at the game this
 * browser played last. A guest sees what there is without marks; so does a member if the server cannot say.
 */
function usePieceToday() {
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

  const tiles: Tile[] = [
    { key: 'ox', href: '/ox-quiz', title: en ? "Today's OX" : '오늘의 OX', sub: en ? 'Finish it' : '끝까지 풀기', icon: <PuzzlePiece size={25} /> },
    { key: 'half', href: '/puzzle-half', title: en ? 'Puzzle Half' : '오늘의 하프', sub: en ? 'All 10 cuts' : '10개 자르기', icon: <PuzzlePiece size={25} /> },
    { key: 'puzzle', href: puzzle.href, title: en ? '1 puzzle' : '퍼즐 한 판', sub: tc(puzzle.id), icon: <PuzzlePiece size={25} /> },
    { key: 'ai', href: rival.href, title: en ? 'Beat Hard AI' : 'AI 어려움', sub: tc(rival.id), icon: <Piece size={18} />, gold: true },
  ];
  const n = mine ? tiles.filter((x) => mine[x.key] > 0).length : 0;
  const note = mine ? (n === tiles.length ? (en ? 'All done today!' : '오늘 다 받았어요!') : en ? `${n}/${tiles.length} today` : `오늘 ${n}/${tiles.length}`)
    : ready && !user ? (en ? 'Sign in to collect' : '로그인하면 모여요') : ' ';
  const isDone = (x: Tile) => !!mine && mine[x.key] > 0;
  const label = (x: Tile) => `${x.title} · ${x.sub}${isDone(x) ? (en ? ' · done' : ' · 받았어요') : ''}`;
  return { en, tiles, known: !!mine, n, all: !!mine && n === tiles.length, note, isDone, label };
}

export default function PieceToday({ className = '' }: { className?: string }) {
  const { en, tiles, all, note, isDone, label } = usePieceToday();
  return (
    <section data-piece-today className={`rounded-[24px] bg-white p-3.5 text-[#17201e] ring-1 ring-black/[.07] ${className}`}>
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="break-keep text-[15px] font-black leading-5 tracking-[-0.04em]">{en ? 'Pieces you can earn today' : '오늘 받을 수 있는 피스'}</h2>
        <span className={`shrink-0 text-[13px] font-extrabold leading-5 tabular-nums ${all ? 'text-[#0b7a4b]' : 'text-black/60'}`}>{note}</span>
      </div>
      <ul className="mt-2.5 grid grid-cols-4 gap-1.5">
        {tiles.map((x) => {
          const done = isDone(x);
          return (
            <li key={x.key} className="min-w-0">
              <Link href={x.href} onClick={() => homeClick('daily', `piece-race-${x.key}`)} aria-label={label(x)} data-done={done ? '' : undefined}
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

type Stage = 'pill' | 'open' | 'closing';
/** How long the island stays with nobody on it, and how long it takes to shrink away. */
const STAY_MS = 7000, SHRINK_MS = 420;

/**
 * The home's one-line version (owner, 12/31: the card was clutter there): a tag beside 오늘의 도전. A tap drops a black pill from the
 * top of the screen that grows into the four pieces, like a phone's dynamic island (LiveIsland), and slips back by itself.
 */
export function PieceTodayTag() {
  const today = usePieceToday();
  const { en, tiles, known, n, all } = today;
  const [stage, setStage] = useState<Stage | null>(null);
  const tag = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setStage((s) => (s === null ? s : 'closing')), []);
  const gone = useCallback(() => setStage(null), []);
  return (
    <>
      <button ref={tag} type="button" data-piece-tag aria-haspopup="dialog" aria-expanded={stage === 'open'}
        onClick={() => { if (stage === null) { setStage('pill'); homeClick('daily', 'piece-tag'); } else close(); }}
        className={`relative flex h-7 items-center gap-1 whitespace-nowrap rounded-full pl-1.5 pr-2.5 text-[12px] font-black tracking-[-0.03em] transition after:absolute after:-inset-x-1 after:-inset-y-2 active:scale-95 ${all ? 'bg-[#dff3e7] text-[#0b6a41]' : 'bg-[#2a1063] text-white hover:bg-[#3a1a85]'}`}>
        <PuzzlePiece size={15} />{en ? "Today's pieces" : '오늘 피스'}{known && <span className="tabular-nums">{n}/{tiles.length}</span>}
      </button>
      {stage && createPortal(<PieceIsland today={today} stage={stage} setStage={setStage} close={close} gone={gone} tag={tag} />, document.body)}
    </>
  );
}

function PieceIsland({ today, stage, setStage, close, gone, tag }: { today: ReturnType<typeof usePieceToday>; stage: Stage; setStage: (s: Stage) => void; close: () => void; gone: () => void; tag: React.RefObject<HTMLButtonElement | null> }) {
  const { en, tiles, note, all, isDone, label } = today;
  const box = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState(false); // a mouse over it, or the keyboard inside: it waits
  const open = stage === 'open';

  useEffect(() => {
    if (stage === 'pill') { const id = window.setTimeout(() => setStage('open'), 60); return () => window.clearTimeout(id); }
    if (stage === 'closing') { const id = window.setTimeout(gone, SHRINK_MS); return () => window.clearTimeout(id); }
  }, [stage, setStage, gone]);
  useEffect(() => {
    if (!open || held) return;
    const id = window.setTimeout(close, STAY_MS);
    return () => window.clearTimeout(id);
  }, [open, held, close]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { const at = e.target as Node; if (!box.current?.contains(at) && !tag.current?.contains(at)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { close(); tag.current?.focus(); } };
    box.current?.focus({ preventScroll: true });
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open, close, tag]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-2 z-[125] flex justify-center px-3">
      <div ref={box} role="dialog" tabIndex={-1} aria-label={en ? 'Pieces you can earn today' : '오늘 받을 수 있는 피스'} data-piece-island={stage}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHeld(true); }} onPointerLeave={() => setHeld(false)}
        onFocus={(e) => { if (e.target !== e.currentTarget && e.target.matches(':focus-visible')) setHeld(true); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
        className={`relative overflow-hidden bg-black text-white shadow-[0_18px_50px_rgba(0,0,0,.42)] outline-none ring-1 ring-white/10 transition-all duration-500 ease-[cubic-bezier(.2,.9,.25,1.12)] motion-reduce:transition-opacity motion-reduce:duration-150 ${open ? 'pointer-events-auto h-[164px] w-[min(94vw,410px)] rounded-[34px] opacity-100' : stage === 'closing' ? 'h-9 w-[124px] -translate-y-3 rounded-[18px] opacity-0' : 'h-9 w-[124px] rounded-[18px] opacity-100'}`}>
        <div className={`absolute left-1/2 top-0 w-[min(94vw,410px)] -translate-x-1/2 px-3 pt-4 transition duration-300 motion-reduce:transition-none ${open ? 'scale-100 opacity-100 delay-150' : 'scale-90 opacity-0'}`}>
          <div className="flex items-center justify-between gap-2 px-2">
            <b className="whitespace-nowrap text-[15px] font-black leading-5 tracking-[-0.04em]">{en ? "Today's pieces" : '오늘 받을 수 있는 피스'}</b>
            <span className={`shrink-0 text-[13px] font-extrabold leading-5 tabular-nums ${all ? 'text-[#5fe0a3]' : 'text-white/75'}`}>{note}</span>
          </div>
          <ul className="mt-2.5 grid grid-cols-4 gap-1">
            {tiles.map((x) => {
              const done = isDone(x);
              return (
                <li key={x.key} className="min-w-0">
                  <Link href={x.href} onClick={() => { homeClick('daily', `piece-home-${x.key}`); close(); }} aria-label={label(x)} data-done={done ? '' : undefined}
                    className="flex min-h-[104px] flex-col items-center rounded-[20px] px-0.5 pt-2 text-center outline-none transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white active:scale-[.96]">
                    <span className={`relative grid h-12 w-12 place-items-center rounded-full ${x.gold ? 'bg-[#d9a92e]/25' : 'bg-[#a06bff]/25'}`}>
                      {x.icon}
                      {done && <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#16a566] text-white ring-2 ring-black"><Check size={12} strokeWidth={4} aria-hidden /></span>}
                    </span>
                    <b className="mt-1.5 w-full truncate text-[12.5px] font-black leading-4 tracking-[-0.05em]">{x.title}</b>
                    <span className={`w-full truncate text-[11.5px] font-bold leading-4 tracking-[-0.04em] ${done ? 'text-[#5fe0a3]' : 'text-white/70'}`}>{done ? (en ? 'Got it' : '받았어요') : x.sub}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
