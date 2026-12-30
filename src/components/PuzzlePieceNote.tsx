"use client";

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { RESULT_EVENT } from '@/lib/perks';
import { PUZZLE_PAY, puzzleDayCap } from '@/lib/puzzlePiece';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from './AuthProvider';
import { PuzzlePiece } from './PuzzlePiece';

/**
 * On a puzzle's first screen (owner 12/30: 「퍼즐피스 지급에대한 안내를 퍼즐별로」): what this game pays and, for a member, how
 * many of today's they have. Nothing for a game that pays no 퍼즐피스. `game` = records id (snake_case).
 */
export default function PuzzlePieceNote({ game, tone = 'dark', className = '' }: { game: string; tone?: 'dark' | 'light'; className?: string }) {
  const en = useLocale() === 'en';
  const { user } = useAuth();
  const [mine, setMine] = useState<{ today: number; total: number } | null>(null);
  const pay = PUZZLE_PAY[game], cap = puzzleDayCap(game), dark = tone === 'dark';
  useEffect(() => {
    if (!user || !pay) return;
    let alive = true, id = 0;
    const load = () => { getSupabase()?.rpc('my_puzzle_pieces', { p_game: game }).then(({ data }) => { if (alive && data) setMine(data as { today: number; total: number }); }); };
    const soon = () => { window.clearTimeout(id); id = window.setTimeout(load, 2500); };
    load();
    window.addEventListener(RESULT_EVENT, soon);
    return () => { alive = false; window.clearTimeout(id); window.removeEventListener(RESULT_EVENT, soon); };
  }, [user, pay, game]);
  if (!pay) return null;
  const got = user ? Math.min(mine?.today ?? 0, cap) : 0;
  return (
    <div data-puzzle-piece-note className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left ${dark ? 'border-[#a06bff]/35 bg-[#a06bff]/[0.13] text-white' : 'border-[#a06bff]/40 bg-[#f3ecff] text-[#2a1358]'} ${className}`}>
      <PuzzlePiece size={27} />
      <p className="min-w-0 flex-1 break-keep">
        <b className="block text-[13px] font-black leading-[1.35] tracking-[-0.02em]">{en ? 'Puzzle Pieces' : '퍼즐피스'} <span className={dark ? 'text-[#d3baff]' : 'text-[#6d35dd]'}>{en ? pay.en : pay.ko}</span></b>
        <span className={`mt-0.5 block text-[11px] font-bold leading-[1.35] ${dark ? 'text-white/55' : 'text-[#2a1358]/60'}`}>{en ? `${cap === 1 ? 'Once a day' : `Up to ${cap} a day`}${user ? '' : ' · sign in to collect'}` : `${cap === 1 ? '하루 한 번' : `하루 ${cap}개까지`}${user ? '' : ' · 로그인하면 모여요'}`}</span>
      </p>
      {user && <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="font-mono text-[12px] font-black leading-none">{en ? 'today' : '오늘'} {got}/{cap}</span>
        <span className="flex gap-[3px]" aria-hidden>{Array.from({ length: cap }, (_, i) => <span key={i} className={`h-[5px] w-[9px] rounded-full ${i < got ? 'bg-[#a06bff]' : dark ? 'bg-white/20' : 'bg-[#2a1358]/15'}`} />)}</span>
      </span>}
    </div>
  );
}
