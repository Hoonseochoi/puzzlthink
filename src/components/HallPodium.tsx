"use client";

import { useEffect, useState } from 'react';
import StoneAvatar from './StoneAvatar';
import RankBlock from './merge2048/RankBlock';
import { blockOfSub } from '@/lib/merge2048';
import { fmtCube } from '@/lib/cube/time';
import { CERT_GAMES } from '@/lib/hardClear';
import { getSupabase } from '@/lib/supabase';
import { fetchHallOfFame, type GameId } from '@/lib/stats';
import { accOf } from '@/lib/half/share';

/** What the number under each name means: AI wins, or a solo challenge's score. */
export type PodiumKind = 'wins' | 'maps' | 'lots' | 'score' | 'correct' | 'time' | 'rooms';
export type PodiumEntry = { rank: number; nickname: string; n: number; block?: number | null; label?: string }; // block: a 2048 ranker's final block; label: shown instead of the number (a time, '2:06')
export type GamePodium = { kind: PodiumKind; entries: PodiumEntry[] };
type Podium = Map<string, GamePodium>; // game href → its top three

// Solo-challenge games: their challenge board stands in for the AI Hall of Fame (네모 세기 takes the first level with a full podium).
const CHALLENGES: { game: GameId; boards: string[]; kind: PodiumKind }[] = [
  { game: 'slitherlink', boards: ['slither'], kind: 'maps' },
  { game: 'binairo', boards: ['binairo'], kind: 'maps' },
  { game: 'onestroke', boards: ['onestroke'], kind: 'maps' },
  { game: 'colorlink', boards: ['colorlink'], kind: 'maps' },
  { game: 'magicswap', boards: ['magicswap'], kind: 'maps' },
  { game: 'blockstack', boards: ['blockstack'], kind: 'maps' },
  { game: 'blockglass', boards: ['blockglass'], kind: 'maps' },
  { game: 'starbattle', boards: ['starbattle'], kind: 'maps' },
  { game: 'nurikabe', boards: ['nurikabe'], kind: 'maps' },
  { game: 'hitori', boards: ['hitori'], kind: 'maps' },
  { game: 'kenken', boards: ['kenken'], kind: 'maps' },
  { game: 'hexslither', boards: ['hexslither'], kind: 'maps' },
  { game: 'lightup', boards: ['lightup'], kind: 'maps' },
  { game: 'kakuro', boards: ['kakuro'], kind: 'maps' },
  { game: 'masyu', boards: ['masyu'], kind: 'maps' },
  { game: 'nonogram', boards: ['nonogram'], kind: 'maps' },
  { game: 'gyulhap', boards: ['gyulhap10'], kind: 'score' },
  { game: 'nemo_count', boards: ['nemo_hard', 'nemo_normal', 'nemo_easy'], kind: 'correct' },
  { game: 'hexagon', boards: ['hexagon'], kind: 'score' },
  { game: 'equation_signal', boards: ['eqsignal'], kind: 'score' },
  { game: 'equation_tower', boards: ['eqtower'], kind: 'score' },
  { game: 'mystery_sign', boards: ['mystery_sign'], kind: 'score' },
  { game: 'three_doors', boards: ['three_doors'], kind: 'rooms' },
  { game: 'fog_slither', boards: ['fog_slither'], kind: 'maps' },
  { game: 'puzzle_cube', boards: ['puzzle_cube'], kind: 'time' }, // this 3-day period's best times
  { game: 'ox_quiz', boards: ['ox_quiz'], kind: 'score' }, // each member's best day, questions passed
  { game: 'puzzle_half', boards: ['puzzle_half'], kind: 'score' }, // each member's best day, accuracy
  { game: 'puzzle_snug', boards: ['puzzle_snug'], kind: 'score' }, // points held (map 1 · 블랙홀 3)
  { game: 'parking', boards: ['parking'], kind: 'score' }, // points held (easy 1 · normal 2 · hard 3 · special 6)
  { game: 'merge2048', boards: ['merge2048'], kind: 'score' },
  { game: 'hidden_word_plus', boards: ['hidden_word_plus'], kind: 'score' },
  { game: 'hidden_word', boards: ['hidden_word'], kind: 'score' },
];

async function challengePodiums(): Promise<[string, GamePodium][]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const boards = [...new Set(CHALLENGES.flatMap((c) => c.boards))];
  const tops = new Map(await Promise.all(boards.map(async (b) => {
    const { data } = await supabase.rpc('challenge_top', { p_board: b, p_limit: 3 });
    // Ties share a rank (two players on 15 maps are both 1st): the podium places them in list order instead.
    return [b, ((data as { rank: number; nickname: string; score: number; sub: number | null }[] | null) ?? []).map((r, i) => ({ rank: i + 1, nickname: r.nickname, n: b === 'hidden_word' || b === 'hidden_word_plus' ? r.score / 10 : r.score, block: b === 'merge2048' ? blockOfSub(r.sub) : null, ...(b === 'puzzle_cube' ? { label: fmtCube(r.score) } : b === 'ox_quiz' ? { label: `${r.score}/20` } : b === 'puzzle_half' ? { label: accOf(r.score) } : {}) }))] as const;
  })));
  const out: [string, GamePodium][] = [];
  for (const c of CHALLENGES) {
    const lists = c.boards.map((b) => tops.get(b) ?? []);
    const entries = lists.find((l) => l.length >= 3) ?? lists.find((l) => l.length) ?? [];
    if (entries.length) out.push([CERT_GAMES[c.game].href, { kind: c.kind, entries }]);
  }
  return out;
}

/** 명제 바둑: today's fastest three (yesterday's until someone clears today), shown with their times. */
async function propositionPodium(): Promise<[string, GamePodium][]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  type Row = { rank: number; nickname: string; total: number };
  const top = async (day?: string) => {
    const { data } = await supabase.rpc('prop_ranking', day ? { p_day: day, p_limit: 3 } : { p_limit: 3 });
    return ((data as Row[] | null) ?? []).filter((r) => r.rank <= 3).slice(0, 3);
  };
  let rows = await top();
  if (!rows.length) rows = await top(new Date(Date.now() + 9 * 3600_000 - 86_400_000).toISOString().slice(0, 10)); // yesterday, KST
  const clock = (ms: number) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const entries = rows.map((r, i) => ({ rank: i + 1, nickname: r.nickname, n: Math.round(r.total / 1000), label: clock(r.total) }));
  return entries.length ? [['/proposition-go', { kind: 'time', entries }]] : [];
}

/** 히든 워드: 라이어 (no AI games): its 공개방 승점 top three stand in for the Hall of Fame. */
async function liarPodium(): Promise<[string, GamePodium][]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data } = await supabase.rpc('hwl_ranking', { p_limit: 3 });
  const entries = ((data as { rank: number; nickname: string; points: number }[] | null) ?? []).filter((r) => r.rank <= 3)
    .map((r) => ({ rank: r.rank, nickname: r.nickname, n: r.points }));
  return entries.length ? [[CERT_GAMES.hidden_word_liar.href, { kind: 'score', entries }]] : [];
}

let cache: Promise<Podium> | null = null;
/** The top three of every game (AI Hall of Fame, or the solo challenge), keyed by the game's page, loaded once per visit. */
function loadPodiums(): Promise<Podium> {
  cache ??= Promise.all([
    fetchHallOfFame().then(({ entries }) => entries).catch(() => []),
    challengePodiums().catch(() => []),
    propositionPodium().catch(() => []),
    liarPodium().catch(() => []),
  ]).then(([hall, challenges, proposition, liar]) => {
    const map: Podium = new Map([...challenges, ...proposition, ...liar]);
    for (const e of hall) {
      const href = CERT_GAMES[e.game as GameId]?.href;
      const cur = href ? map.get(href) : undefined;
      if (!href || (cur && cur.kind !== 'wins')) continue; // a challenge board already stands for this game
      const entries = [...(cur?.entries ?? []), { rank: e.rank, nickname: e.nickname, n: e.wins }].sort((a, b) => a.rank - b.rank).slice(0, 3);
      map.set(href, { kind: 'wins', entries });
    }
    return map;
  });
  return cache;
}

export function useHallPodiums() {
  const [podiums, setPodiums] = useState<Podium | null>(null);
  useEffect(() => { let alive = true; loadPodiums().then((m) => { if (alive) setPodiums(m); }); return () => { alive = false; }; }, []);
  return podiums;
}

const STEP: Record<number, { h: string; medal: string; stone: number }> = {
  1: { h: 'h-[14px]', medal: 'from-[#ffe48a] to-[#d9a520]', stone: 19 },
  2: { h: 'h-[10px]', medal: 'from-[#f1f3f7] to-[#aab1bd]', stone: 16 },
  3: { h: 'h-[8px]', medal: 'from-[#f3c79c] to-[#b9773f]', stone: 16 },
};

/** A tiny 2-1-3 podium of a game's top three (shown at the top right of its home card). */
export function HallPodium({ entries, label, stat }: { entries: PodiumEntry[]; label: string; stat: (n: number) => string }) {
  const byRank = new Map(entries.map((e) => [e.rank, e]));
  return (
    <div className="flex shrink-0 translate-y-2 items-end gap-[3px]" aria-label={label} title={label}>
      {[2, 1, 3].map((rank) => {
        const e = byRank.get(rank);
        const s = STEP[rank];
        return (
          <div key={rank} className={`flex flex-col items-center ${rank === 1 ? 'w-[42px] sm:w-[50px]' : 'w-[36px] sm:w-[44px]'}`}>
            {e ? <>
              {e.block ? <RankBlock block={e.block} name={e.nickname} size={s.stone + 3} /> : <StoneAvatar name={e.nickname} size={s.stone} />}
              <span className="mt-0.5 w-full truncate text-center text-[8.5px] font-black leading-tight tracking-tight text-black/70">{e.nickname}</span>
              <span className="text-[8px] font-bold leading-tight text-black/35">{stat(e.n)}</span>
            </> : <span className="mb-[22px] h-[17px] w-[17px] rounded-full border border-dashed border-black/15" />}
            <span className={`mt-0.5 flex w-full items-center justify-center rounded-t-[4px] bg-gradient-to-b ${s.medal} ${s.h}`}>
              <span className="text-[7px] font-black leading-none text-black/55">{rank}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
