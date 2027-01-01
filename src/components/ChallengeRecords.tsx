"use client";

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, Flame, Medal } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { GameId, ResultRow } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { CERT_GAMES } from '@/lib/hardClear';
import { GAME_LABEL } from './HallCelebration';
import RankMove from './RankMove';
import { byGameOrder } from './recordOrder';
import RankBlock from './merge2048/RankBlock';
import { blockOfSub } from '@/lib/merge2048';
import { fmtCube } from '@/lib/cube/time';
import { accOf } from '@/lib/half/share';

export type Board = 'ox_quiz' | 'puzzle_half' | 'paint_it' | 'ice_delivery' | 'puzzle_cube' | 'puzzle_snug' | 'parking' | 'three_doors' | 'hidden_word' | 'hidden_word_plus' | 'merge2048' | 'magicswap' | 'blockstack' | 'blockglass' | 'binairo' | 'onestroke' | 'colorlink' | 'starbattle' | 'nurikabe' | 'hitori' | 'kenken' | 'hexslither' | 'lightup' | 'kakuro' | 'masyu' | 'nonogram' | 'slither' | 'gyulhap10' | 'gyulhap5' | 'hexagon' | 'eqsignal' | 'eqtower' | 'mystery_sign' | 'fog_slither' | 'fog_slither_8' | 'fog_slither_9' | 'fog_slither_10' | 'nemo_easy' | 'nemo_normal' | 'nemo_hard';
export type Row = { rank: number; nickname: string; avatar_url: string | null; score: number; sub: number | null; prev_rank?: number | null };
export type Card = { key: string; game: GameId; boards: Board[]; title: string };

const MEDALS = ['🥇', '🥈', '🥉'];
export const NEMO: Board[] = ['nemo_hard', 'nemo_normal', 'nemo_easy'];
export const FOG: Board[] = ['fog_slither', 'fog_slither_8', 'fog_slither_9', 'fog_slither_10']; // maps held: every size together (the main one), then 8×8, 9×9, 10×10
/** '8×8' of a size's board; null for the overall one. */
export const fogBoardSize = (b: Board) => { const n = b.split('_')[2]; return n ? `${n}×${n}` : null; };
const BOARDS: Board[] = ['magicswap', 'blockstack', 'blockglass', 'slither', 'binairo', 'onestroke', 'colorlink', 'starbattle', 'nurikabe', 'hitori', 'kenken', 'hexslither', 'lightup', 'kakuro', 'masyu', 'nonogram', 'gyulhap10', 'gyulhap5', 'hexagon', 'eqsignal', 'eqtower', 'mystery_sign', 'three_doors', ...FOG, 'paint_it', 'ice_delivery', 'ox_quiz', 'puzzle_half', 'puzzle_cube', 'puzzle_snug', 'parking', 'merge2048', 'hidden_word', 'hidden_word_plus', ...NEMO];
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

/** Cards shown before 모두 보기. */
const FIRST_CARDS = 6;

/**
 * Solo challenges in 기록실: part 'top' is a top-3 board per challenge (전체 기록), part 'mine' my own best runs (내 기록).
 * Games follow the site order; boards nobody is on yet go last, and challenges I have not played are left out of mine.
 */
export default function ChallengeRecords(props: { part: 'top' } | { part: 'mine'; results: ResultRow[] }) {
  return props.part === 'top' ? <Tops /> : <Mine results={props.results} />;
}

/** The cube's ranking starts over every three days: until somebody is on the new one, the one that just closed is shown. */
export async function lastCubeTop(): Promise<Row[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const read = async (period: number | null) => (await supabase.rpc('cube_ranking', { p_period: period, p_limit: 3 })).data as { period: number; ranking: { rank: number; name: string; ms: number; no: number | null }[] } | null;
  const now = await read(null);
  const last = now && !now.ranking.length ? await read(now.period - 1) : null;
  return (last?.ranking ?? []).map((r) => ({ rank: r.rank, nickname: r.name, avatar_url: null, score: r.ms, sub: r.no }));
}

/** Every challenge board, with its name and how its number reads. `cubeLast`: the cube card shows the three days that just closed. */
export function useChallengeCards(cubeLast = false) {
  const t = useTranslations('Records');
  const cards: Card[] = [
    { key: 'slither', game: 'slitherlink', boards: ['slither'], title: t('chSlither') },
    { key: 'binairo', game: 'binairo', boards: ['binairo'], title: t('chBinairo') },
    { key: 'onestroke', game: 'onestroke', boards: ['onestroke'], title: t('chOnestroke') },
    { key: 'colorlink', game: 'colorlink', boards: ['colorlink'], title: t('chColorlink') },
    { key: 'magicswap', game: 'magicswap', boards: ['magicswap'], title: t('chMagicswap') },
    { key: 'blockstack', game: 'blockstack', boards: ['blockstack'], title: t('chBlockstack') },
    { key: 'blockglass', game: 'blockglass', boards: ['blockglass'], title: t('chBlockglass') },
    { key: 'starbattle', game: 'starbattle', boards: ['starbattle'], title: t('chStarbattle') },
    { key: 'nurikabe', game: 'nurikabe', boards: ['nurikabe'], title: t('chNurikabe') },
    { key: 'hitori', game: 'hitori', boards: ['hitori'], title: t('chHitori') },
    { key: 'kenken', game: 'kenken', boards: ['kenken'], title: t('chKenken') },
    { key: 'hexslither', game: 'hexslither', boards: ['hexslither'], title: t('chHexslither') },
    { key: 'lightup', game: 'lightup', boards: ['lightup'], title: t('chLightup') },
    { key: 'kakuro', game: 'kakuro', boards: ['kakuro'], title: t('chKakuro') },
    { key: 'masyu', game: 'masyu', boards: ['masyu'], title: t('chMasyu') },
    { key: 'nonogram', game: 'nonogram', boards: ['nonogram'], title: t('chNonogram') },
    { key: 'gyulhap10', game: 'gyulhap', boards: ['gyulhap10'], title: t('chGyul10') },
    { key: 'gyulhap5', game: 'gyulhap', boards: ['gyulhap5'], title: t('chGyul5') },
    { key: 'nemo', game: 'nemo_count', boards: NEMO, title: t('chNemo') },
    { key: 'hexagon', game: 'hexagon', boards: ['hexagon'], title: t('chHexagon') },
    { key: 'eqsignal', game: 'equation_signal', boards: ['eqsignal'], title: t('chEqSignal') },
    { key: 'eqtower', game: 'equation_tower', boards: ['eqtower'], title: t('chEqTower') },
    { key: 'mystery_sign', game: 'mystery_sign', boards: ['mystery_sign'], title: t('chMysterySign') },
    { key: 'three_doors', game: 'three_doors', boards: ['three_doors'], title: t('chThreeDoors') },
    { key: 'fog_slither', game: 'fog_slither', boards: FOG, title: t('chFogSlither') },
    { key: 'paint_it', game: 'paint_it', boards: ['paint_it'], title: t('chPaintIt') },
    { key: 'ox_quiz', game: 'ox_quiz', boards: ['ox_quiz'], title: t('chOxQuiz') },
    { key: 'puzzle_half', game: 'puzzle_half', boards: ['puzzle_half'], title: t('chPuzzleHalf') },
    { key: 'puzzle_cube', game: 'puzzle_cube', boards: ['puzzle_cube'], title: t(cubeLast ? 'chPuzzleCubeLast' : 'chPuzzleCube') },
    { key: 'puzzle_snug', game: 'puzzle_snug', boards: ['puzzle_snug'], title: t('chPuzzleSnug') },
    { key: 'parking', game: 'parking', boards: ['parking'], title: t('chParking') },
    { key: 'merge2048', game: 'merge2048', boards: ['merge2048'], title: t('chMerge2048') },
    { key: 'hidden_word', game: 'hidden_word', boards: ['hidden_word'], title: t('chHiddenWord') },
    { key: 'hidden_word_plus', game: 'hidden_word_plus', boards: ['hidden_word_plus'], title: t('chHiddenWordPlus') },
    // over since 2026-12-31 (Paint it took its place): the final ranking stays here, last in the list (it has left the catalogue)
    { key: 'ice_delivery', game: 'ice_delivery', boards: ['ice_delivery'], title: t('chIceDelivery') },
  ];
  const stat = (b: Board, r: Row) => b === 'puzzle_cube' ? fmtCube(r.score) : b === 'puzzle_half' ? accOf(r.score) : b === 'ox_quiz' ? `${r.score}/20` : b === 'parking' || b === 'puzzle_snug' || b === 'paint_it' || b === 'ice_delivery' ? t('chParkPts', { n: r.score }) : b === 'slither' || b === 'binairo' || b === 'onestroke' || b === 'colorlink' || b === 'magicswap' || b === 'blockstack' || b === 'blockglass' || b === 'starbattle' || b === 'nurikabe' || b === 'hitori' || b === 'kenken' || b === 'hexslither' || b === 'lightup' || b === 'kakuro' || b.startsWith('fog_slither') || b === 'masyu' || b === 'nonogram' ? t('chMaps', { n: r.score })
    : b.startsWith('nemo') ? t('chCorrect', { n: r.score }) : b === 'hidden_word' || b === 'hidden_word_plus' ? t('chRankScore', { n: (r.score / 10).toFixed(1) }) : b === 'mystery_sign' ? t('chSolved', { n: r.score }) : b === 'three_doors' ? t('chRooms', { n: r.score }) : t('chScore', { n: r.score });
  return { cards, stat };
}

function Tops() {
  const t = useTranslations('Records');
  const [tops, setTops] = useState<Partial<Record<Board, Row[]>>>({});
  const [cubeLast, setCubeLast] = useState(false);
  const [nemoLevel, setNemoLevel] = useState<Board>('nemo_hard');
  const [fogSize, setFogSize] = useState<Board>('fog_slither');

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    Promise.all(BOARDS.map(async (b) => {
      const { data } = await supabase.rpc('challenge_top', { p_board: b, p_limit: 3 });
      return [b, (data as Row[] | null) ?? []] as const;
    })).then(async (entries) => {
      if (!alive) return;
      const all: Partial<Record<Board, Row[]>> = Object.fromEntries(entries);
      setTops(all);
      if (all.puzzle_cube?.length) return;
      const last = await lastCubeTop();
      if (!alive || !last.length) return;
      setCubeLast(true);
      setTops({ ...all, puzzle_cube: last });
    });
    return () => { alive = false; };
  }, []);

  const { cards, stat } = useChallengeCards(cubeLast);
  const filled = (c: Card) => c.boards.some((b) => (tops[b]?.length ?? 0) > 0);
  const ordered = byGameOrder(cards, (c) => c.game, filled);

  return (
    <section className="mt-10">
      <h2 className="flex items-center gap-2 text-xl font-black"><Flame size={20} className="text-[#8f7cff]" />{t('chTitle')}</h2>
      <p className="mt-1 text-xs text-black/45">{t('chDesc')}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ordered.map((card) => {
          const board = card.key === 'nemo' ? nemoLevel : card.key === 'fog_slither' ? fogSize : card.boards[0];
          const rows = tops[board] ?? [];
          return (
            <section key={card.key} className="rounded-[24px] border border-black/10 bg-[#f9f7f1] p-4">
              <div className="flex items-center justify-between gap-2">
                <Link href={CERT_GAMES[card.game].href} className="min-w-0 truncate text-sm font-black hover:underline">{card.title}</Link>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CERT_GAMES[card.game].color }} />
              </div>
              {card.key === 'nemo' && (
                <div className="mt-2 grid grid-cols-3 gap-1">
                  {NEMO.map((b) => <button key={b} type="button" onClick={() => setNemoLevel(b)} className={`rounded-lg py-1 text-[10px] font-black ${nemoLevel === b ? 'bg-[#17201e] text-white' : 'bg-white/70 text-black/50'}`}>{t(`ch_${b}`)}</button>)}
                </div>
              )}
              {card.key === 'fog_slither' && (
                <div className="mt-2 grid grid-cols-4 gap-1">
                  {FOG.map((b) => <button key={b} type="button" onClick={() => setFogSize(b)} className={`rounded-lg py-1 text-[10px] font-black ${fogSize === b ? 'bg-[#17201e] text-white' : 'bg-white/70 text-black/50'}`}>{fogBoardSize(b) ?? t('ch_fogAll')}</button>)}
                </div>
              )}
              <ol className="mt-3 space-y-2">
                {[0, 1, 2].map((i) => {
                  const r = rows[i];
                  return (
                    <li key={i} className={`flex items-center gap-2.5 rounded-2xl px-2.5 py-2 ${r ? 'bg-white' : 'border border-dashed border-black/10'}`}>
                      <span className="w-6 text-center text-lg">{MEDALS[i]}</span>
                      {r ? <>
                        {board === 'merge2048' && <RankBlock block={blockOfSub(r.sub)} name={r.nickname} size={26} />}
                        <span className="min-w-0 flex-1 truncate text-xs font-extrabold">{r.nickname}</span>
                        <span className="shrink-0 font-mono text-[11px] font-black text-black/55">{stat(board, r)}</span>
                        <RankMove rank={r.rank} prev={r.prev_rank} />
                      </> : <span className="text-[11px] text-black/30">{t('emptySpot')}</span>}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </section>
  );
}

/** My own best runs, one line per challenge I have played, in the site's order. */
export function useMyChallenges(results: ResultRow[]) {
  const t = useTranslations('Records');
  const tc = useTranslations('Common');
  // My best runs, from my own results.
  const mine = useMemo(() => {
    const best = (list: number[]) => (list.length ? Math.max(...list) : null);
    const solo = results.filter((r) => r.mode === 'solo');
    const num = (v: unknown) => (typeof v === 'number' ? v : Number.NaN);
    const pick = (game: GameId, test: (d: Record<string, unknown>) => boolean, field: string) =>
      best(solo.filter((r) => r.game === game && test(r.detail)).map((r) => num(r.detail[field])).filter((n) => Number.isFinite(n)));
    const slitherClears = solo.filter((r) => r.game === 'slitherlink' && r.result === 'win');
    const fastest = slitherClears.map((r) => num(r.detail.ms)).filter((n) => Number.isFinite(n));
    const clearsOf = (game: GameId) => {
      const wins = solo.filter((r) => r.game === game && r.result === 'win');
      const times = wins.map((r) => num(r.detail.ms)).filter((n) => Number.isFinite(n));
      return { clears: wins.length, fastest: times.length ? Math.min(...times) : null };
    };
    return {
      binairo: clearsOf('binairo'), onestroke: clearsOf('onestroke'), colorlink: clearsOf('colorlink'), magicswap: clearsOf('magicswap'), blockstack: clearsOf('blockstack'), blockglass: clearsOf('blockglass'), starbattle: clearsOf('starbattle'), nurikabe: clearsOf('nurikabe'), hitori: clearsOf('hitori'), kenken: clearsOf('kenken'), hexslither: clearsOf('hexslither'), lightup: clearsOf('lightup'), kakuro: clearsOf('kakuro'), masyu: clearsOf('masyu'), nonogram: clearsOf('nonogram'),
      slither: { clears: slitherClears.length, fastest: fastest.length ? Math.min(...fastest) : null },
      gyulhap10: pick('gyulhap', (d) => d.mode === 'challenge10', 'score'),
      gyulhap5: pick('gyulhap', (d) => d.mode === 'challenge5', 'score'),
      hexagon: pick('hexagon', (d) => d.mode === 'challenge', 'score'),
      eqsignal: pick('equation_signal', (d) => d.mode === 'challenge', 'score'),
      // the challenge is 어려움 only; runs from before levels still count, 보통 runs from the day both existed do not
      eqtower: pick('equation_tower', (d) => d.mode === 'challenge' && d.level !== 'normal', 'score'),
      merge2048: pick('merge2048', (d) => d.mode === 'endless', 'score'),
      mysterySign: pick('mystery_sign', (d) => d.mode === 'challenge', 'score'),
      threeDoors: pick('three_doors', (d) => d.mode === 'run', 'rooms'),
      // 안개 슬리더: map clears, and the best score among them (time + penalties)
      fog: (() => {
        const wins = solo.filter((r) => r.game === 'fog_slither' && r.result === 'win' && r.detail.mode === 'map');
        const scores = wins.map((r) => num(r.detail.scoreMs)).filter((v) => Number.isFinite(v));
        return { clears: wins.length, fastest: scores.length ? Math.min(...scores) : null };
      })(),
      // 퍼즐하프: days of ten cuts made, and the best accuracy (hundredths)
      half: (() => {
        const days = solo.filter((r) => r.game === 'puzzle_half' && !r.detail.flag && !r.detail.voided);
        const accs = days.map((r) => num(r.detail.score)).filter((v) => Number.isFinite(v));
        return { days: days.length, best: accs.length ? Math.max(...accs) : null };
      })(),
      // OX:실력과운: days played, and the most questions passed
      ox: (() => {
        const days = solo.filter((r) => r.game === 'ox_quiz' && !r.detail.flag && !r.detail.voided);
        const scores = days.map((r) => num(r.detail.score)).filter((v) => Number.isFinite(v));
        return { days: days.length, best: scores.length ? Math.max(...scores) : null };
      })(),
      // 퍼즐띵크 큐브: numbered cubes solved, and the fastest
      cube: (() => {
        const wins = solo.filter((r) => r.game === 'puzzle_cube' && r.result === 'win' && !r.detail.flag && !r.detail.voided);
        const times = wins.map((r) => num(r.detail.durationMs)).filter((v) => Number.isFinite(v));
        return { clears: wins.length, fastest: times.length ? Math.min(...times) : null };
      })(),
      // 퍼즐 스너그: map clears, how many took a map, and the fastest of them
      snug: (() => {
        const wins = solo.filter((r) => r.game === 'puzzle_snug' && r.result === 'win' && !r.detail.flag);
        const times = wins.map((r) => num(r.detail.durationMs)).filter((v) => Number.isFinite(v));
        return { clears: wins.length, took: wins.filter((r) => r.detail.took === true).length, fastest: times.length ? Math.min(...times) : null };
      })(),
      // 오늘의 주차장: lots cleared (distinct), and how many clears won a lot
      parking: (() => {
        const wins = solo.filter((r) => r.game === 'parking' && r.result === 'win' && !r.detail.flag);
        const lots = new Set(wins.map((r) => String(r.detail.lot ?? r.detail.day)));
        const took = wins.filter((r) => r.detail.took === true).length;
        return { days: lots.size, took };
      })(),
      // 히든 워드 ranks by average 승점 per match + 0.3 per match played (up to 20)
      hiddenWord: solo.filter((r) => r.game === 'hidden_word').reduce((sum, r) => sum + (Number.isFinite(num(r.detail.score)) ? num(r.detail.score) : 0), 0),
      hiddenWordGames: solo.filter((r) => r.game === 'hidden_word').length,
      hiddenWordPlus: solo.filter((r) => r.game === 'hidden_word_plus').reduce((sum, r) => sum + (Number.isFinite(num(r.detail.score)) ? num(r.detail.score) : 0), 0),
      hiddenWordPlusGames: solo.filter((r) => r.game === 'hidden_word_plus').length,
      sudoku: { win: solo.filter((r) => r.game === 'sudoku' && r.result === 'win').length, loss: solo.filter((r) => r.game === 'sudoku' && r.result === 'loss').length },
      nemo: Object.fromEntries(['easy', 'normal', 'hard'].map((lv) => [lv, pick('nemo_count', (d) => d.difficulty === lv, 'correct')])) as Record<string, number | null>,
    };
  }, [results]);

  return byGameOrder([
    { game: 'slitherlink' as GameId, title: t('chSlither'), line: mine.slither.clears ? t('mySlither', { n: mine.slither.clears, time: mine.slither.fastest ? clock(mine.slither.fastest) : '—' }) : null },
    { game: 'binairo' as GameId, title: t('chBinairo'), line: mine.binairo.clears ? t('mySlither', { n: mine.binairo.clears, time: mine.binairo.fastest ? clock(mine.binairo.fastest) : '—' }) : null },
    { game: 'onestroke' as GameId, title: t('chOnestroke'), line: mine.onestroke.clears ? t('mySlither', { n: mine.onestroke.clears, time: mine.onestroke.fastest ? clock(mine.onestroke.fastest) : '—' }) : null },
    { game: 'colorlink' as GameId, title: t('chColorlink'), line: mine.colorlink.clears ? t('mySlither', { n: mine.colorlink.clears, time: mine.colorlink.fastest ? clock(mine.colorlink.fastest) : '—' }) : null },
    { game: 'magicswap' as GameId, title: t('chMagicswap'), line: mine.magicswap.clears ? t('mySlither', { n: mine.magicswap.clears, time: mine.magicswap.fastest ? clock(mine.magicswap.fastest) : '—' }) : null },
    { game: 'blockstack' as GameId, title: t('chBlockstack'), line: mine.blockstack.clears ? t('mySlither', { n: mine.blockstack.clears, time: mine.blockstack.fastest ? clock(mine.blockstack.fastest) : '—' }) : null },
    { game: 'blockglass' as GameId, title: t('chBlockglass'), line: mine.blockglass.clears ? t('mySlither', { n: mine.blockglass.clears, time: mine.blockglass.fastest ? clock(mine.blockglass.fastest) : '—' }) : null },
    { game: 'starbattle' as GameId, title: t('chStarbattle'), line: mine.starbattle.clears ? t('mySlither', { n: mine.starbattle.clears, time: mine.starbattle.fastest ? clock(mine.starbattle.fastest) : '—' }) : null },
    { game: 'nurikabe' as GameId, title: t('chNurikabe'), line: mine.nurikabe.clears ? t('mySlither', { n: mine.nurikabe.clears, time: mine.nurikabe.fastest ? clock(mine.nurikabe.fastest) : '—' }) : null },
    { game: 'hitori' as GameId, title: t('chHitori'), line: mine.hitori.clears ? t('mySlither', { n: mine.hitori.clears, time: mine.hitori.fastest ? clock(mine.hitori.fastest) : '—' }) : null },
    { game: 'kenken' as GameId, title: t('chKenken'), line: mine.kenken.clears ? t('mySlither', { n: mine.kenken.clears, time: mine.kenken.fastest ? clock(mine.kenken.fastest) : '—' }) : null },
    { game: 'hexslither' as GameId, title: t('chHexslither'), line: mine.hexslither.clears ? t('mySlither', { n: mine.hexslither.clears, time: mine.hexslither.fastest ? clock(mine.hexslither.fastest) : '—' }) : null },
    { game: 'lightup' as GameId, title: t('chLightup'), line: mine.lightup.clears ? t('mySlither', { n: mine.lightup.clears, time: mine.lightup.fastest ? clock(mine.lightup.fastest) : '—' }) : null },
    { game: 'kakuro' as GameId, title: t('chKakuro'), line: mine.kakuro.clears ? t('mySlither', { n: mine.kakuro.clears, time: mine.kakuro.fastest ? clock(mine.kakuro.fastest) : '—' }) : null },
    { game: 'masyu' as GameId, title: t('chMasyu'), line: mine.masyu.clears ? t('mySlither', { n: mine.masyu.clears, time: mine.masyu.fastest ? clock(mine.masyu.fastest) : '—' }) : null },
    { game: 'nonogram' as GameId, title: t('chNonogram'), line: mine.nonogram.clears ? t('mySlither', { n: mine.nonogram.clears, time: mine.nonogram.fastest ? clock(mine.nonogram.fastest) : '—' }) : null },
    { game: 'gyulhap' as GameId, title: t('chGyul10'), line: mine.gyulhap10 !== null ? t('chScore', { n: mine.gyulhap10 }) : null },
    { game: 'gyulhap' as GameId, title: t('chGyul5'), line: mine.gyulhap5 !== null ? t('chScore', { n: mine.gyulhap5 }) : null },
    { game: 'nemo_count' as GameId, title: t('chNemo'), line: Object.values(mine.nemo).some((v) => v !== null) ? t('myNemo', { e: mine.nemo.easy ?? '—', n: mine.nemo.normal ?? '—', h: mine.nemo.hard ?? '—' }) : null },
    { game: 'hexagon' as GameId, title: t('chHexagon'), line: mine.hexagon !== null ? t('chScore', { n: mine.hexagon }) : null },
    { game: 'equation_signal' as GameId, title: t('chEqSignal'), line: mine.eqsignal !== null ? t('chScore', { n: mine.eqsignal }) : null },
    { game: 'equation_tower' as GameId, title: t('chEqTower'), line: mine.eqtower !== null ? t('chScore', { n: mine.eqtower }) : null },
    { game: 'mystery_sign' as GameId, title: t('chMysterySign'), line: mine.mysterySign !== null ? t('chSolved', { n: mine.mysterySign }) : null },
    { game: 'three_doors' as GameId, title: t('chThreeDoors'), line: mine.threeDoors !== null ? t('chRooms', { n: mine.threeDoors }) : null },
    { game: 'fog_slither' as GameId, title: t('chFogSlither'), line: mine.fog.clears ? t('mySlither', { n: mine.fog.clears, time: mine.fog.fastest !== null ? clock(mine.fog.fastest) : '—' }) : null },
    { game: 'ox_quiz' as GameId, title: t('chOxQuiz'), line: mine.ox.best !== null ? t('myOx', { n: mine.ox.days, best: mine.ox.best }) : null },
    { game: 'puzzle_half' as GameId, title: t('chPuzzleHalf'), line: mine.half.best !== null ? t('myHalf', { n: mine.half.days, acc: accOf(mine.half.best) }) : null },
    { game: 'puzzle_cube' as GameId, title: t('chPuzzleCube'), line: mine.cube.fastest !== null ? t('myCube', { n: mine.cube.clears, time: fmtCube(mine.cube.fastest) }) : null },
    { game: 'puzzle_snug' as GameId, title: t('chPuzzleSnug'), line: mine.snug.clears ? t('mySnug', { n: mine.snug.clears, took: mine.snug.took, time: mine.snug.fastest !== null ? clock(mine.snug.fastest) : '—' }) : null },
    { game: 'parking' as GameId, title: t('chParking'), line: mine.parking.days ? t('myParking', { n: mine.parking.days, took: mine.parking.took }) : null },
    { game: 'merge2048' as GameId, title: t('chMerge2048'), line: mine.merge2048 !== null ? t('chScore', { n: mine.merge2048 }) : null },
    { game: 'hidden_word' as GameId, title: t('chHiddenWord'), line: mine.hiddenWordGames ? t('chAvgGames', { n: (mine.hiddenWord / mine.hiddenWordGames + Math.min(mine.hiddenWordGames, 20) * 0.3).toFixed(1), a: (mine.hiddenWord / mine.hiddenWordGames).toFixed(1), g: mine.hiddenWordGames }) : null },
    { game: 'hidden_word_plus' as GameId, title: t('chHiddenWordPlus'), line: mine.hiddenWordPlusGames ? t('chAvgGames', { n: (mine.hiddenWordPlus / mine.hiddenWordPlusGames + Math.min(mine.hiddenWordPlusGames, 20) * 0.3).toFixed(1), a: (mine.hiddenWordPlus / mine.hiddenWordPlusGames).toFixed(1), g: mine.hiddenWordPlusGames }) : null },
    { game: 'sudoku' as GameId, title: tc('sudoku'), line: mine.sudoku.win + mine.sudoku.loss ? t('solvedLine', { s: mine.sudoku.win, f: mine.sudoku.loss }) : null },
  ], (c) => c.game, () => true).filter((c) => c.line !== null);
}

function Mine({ results }: { results: ResultRow[] }) {
  const t = useTranslations('Records');
  const tc = useTranslations('Common');
  const [all, setAll] = useState(false);
  const myCards = useMyChallenges(results);
  const shown = all ? myCards : myCards.slice(0, FIRST_CARDS);

  return (
      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-xl font-black"><Medal size={20} className="text-[#8f7cff]" />{t('chMineTitle')}</h2>
        <p className="mt-1 text-xs text-black/45">{t('chMineDesc')}</p>
        {myCards.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((c) => (
              <Link key={c.title} href={CERT_GAMES[c.game].href} className="rounded-[24px] border border-black/10 bg-[#f9f7f1] p-4 transition hover:-translate-y-0.5 hover:bg-white">
                <div className="flex items-center justify-between"><h3 className="text-sm font-black">{c.title}</h3><span className="h-2.5 w-2.5 rounded-full" style={{ background: CERT_GAMES[c.game].color }} /></div>
                <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-black/40">{tc(GAME_LABEL[c.game])} · {t(c.game === 'sudoku' ? 'soloLabel' : 'chBest')}</p>
                <p className="mt-0.5 text-xl font-black">{c.line}</p>
              </Link>
            ))}
          </div>
        ) : <p className="mt-4 rounded-[24px] border border-black/10 bg-[#f9f7f1] p-5 text-sm text-black/55">{t('chNone')}</p>}
        {myCards.length > shown.length && <button type="button" onClick={() => setAll(true)} className="mx-auto mt-4 flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-5 py-2.5 text-xs font-black text-black/70 hover:bg-black/[0.04]"><ChevronDown size={14} />{t('chAllMine', { n: myCards.length })}</button>}
      </section>
  );
}
