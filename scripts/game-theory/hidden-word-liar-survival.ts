// 퍼즐의 게임이론 「히든 워드: 라이어 — 라이어는 얼마나 살아남나」: how often the liar wins, and how, in real games.
//
//   node scripts/game-theory/hidden-word-liar-survival.ts                 # JSON on stdout
//   node scripts/game-theory/hidden-word-liar-survival.ts --ts src/content/game-theory/data/hidden-word-liar-survival.ts
//
// Rules (supabase/migrations/20271205100000_hidden_word_liar.sql and later hwl_* migrations; the guide
// src/content/guides/hidden-word-liar.ts): 4–10 players, one liar; each says a noun in turn and every clue shows its
// closeness to the citizens' word. After each lap the table votes 지목하자 / 한 바퀴 더; the most-voted player defends,
// then the rest choose 검거 / 다시 투표. The liar wins if a citizen is arrested ('wrong'), the accused is let go
// ('released'), the vote ties twice ('tie'), or an arrested liar names the citizens' word ('guessed'); otherwise the
// citizens win ('missed' = the arrested liar's guess was wrong).
//
// Data: hwl_results only — one row per finished game (outcome, reason, players, friend/open room, the liar's account).
// The clue and vote tables (hwl_clues, hwl_votes) are deleted with the room six hours after it closes, so speaking
// order, votes and clue numbers are not kept anywhere and are not used. The chat is never read. Only counts leave this
// script; the liar's account is used inside the query to number each liar's games and is never selected.
// Read-only. Fixed cut-off so a rerun gives the same numbers.
import { psqlJson, pct, wilson, writeData, argOf } from './db.ts';

const TS_OUT = argOf('--ts');
const CUT = '2026-12-05 15:00:00+00'; // 2026-12-06 00:00 KST

type G = { players: number; kind: string; outcome: string; reason: string; valid: boolean; nth: number | null; day: string; decoy: boolean };
const games = psqlJson<G[]>(`
  select coalesce(json_agg(json_build_object('players', players, 'kind', kind, 'outcome', outcome, 'reason', reason,
    'valid', valid, 'decoy', decoy is not null, 'day', to_char(at at time zone 'Asia/Seoul', 'MM-DD'),
    'nth', nth)), '[]')
  from (select *, case when liar_uid is null then null else row_number() over (partition by liar_uid order by at) end nth
        from public.hwl_results where at < '${CUT}' and outcome <> 'void') z`) ?? [];
const meta = psqlJson<{ from: string; all: number; voids: number }>(`
  select json_build_object('from', min(at), 'all', count(*), 'voids', count(*) filter (where outcome = 'void'))
  from public.hwl_results where at < '${CUT}'`);

const REASONS = ['missed', 'guessed', 'wrong', 'tie', 'released'] as const;
function summary(list: G[]) {
  const n = list.length;
  const liar = list.filter((g) => g.outcome === 'liar').length;
  const r = Object.fromEntries(REASONS.map((k) => [k, list.filter((g) => g.reason === k).length])) as Record<(typeof REASONS)[number], number>;
  const caught = r.missed + r.guessed;
  return {
    n, liarWins: liar, liarWinPct: pct(liar, n), liarWinCI: wilson(liar, n), reasons: r,
    caughtPct: pct(caught, n), guessWhenCaughtPct: pct(r.guessed, caught),
  };
}
const valid = games.filter((g) => g.valid);
const groupsOf = (p: number) => (p >= 7 ? '7+' : String(p));
const byPlayers = ['4', '5', '6', '7+'].map((k) => {
  const list = valid.filter((g) => groupsOf(g.players) === k);
  const ps = list.map((g) => g.players);
  // If the table picked one of the n players at random, the liar would be caught 1/n of the time.
  const randomCatch = ps.length ? pct(ps.reduce((a, p) => a + 1 / p, 0), ps.length) : 0;
  return { players: k, ...summary(list), randomCatchPct: randomCatch };
});
const byKind = Object.fromEntries(['house', 'friend'].map((k) => [k, summary(valid.filter((g) => g.kind === k))]));
// The liar's own experience: the k-th finished game in which this account was the liar (signed-in liars only).
const exp = [[1, 1], [2, 3], [4, 9], [10, 1e9]].map(([lo, hi]) => {
  const list = valid.filter((g) => g.nth !== null && g.nth >= lo && g.nth <= hi);
  return { from: lo, to: hi >= 1e9 ? null : hi, ...summary(list) };
});
const days = [...new Set(valid.map((g) => g.day))].sort();
const byDay = days.map((d) => ({ day: d, ...summary(valid.filter((g) => g.day === d)) })).map(({ day, n, liarWinPct }) => ({ day, n, liarWinPct }));
// The ranking's points: liar win +3, liar loss −1, citizen win +1, citizen loss 0. With liar win rate w, a liar
// expects 4w − 1 and a citizen 1 − w; the two are equal at w = 0.4.
const all = summary(valid);
const w = all.liarWins / all.n;
const points = { liarEV: Math.round((4 * w - 1) * 100) / 100, citizenEV: Math.round((1 - w) * 100) / 100, fairW: 40 };

const data = {
  period: { from: meta.from, to: CUT }, allRows: meta.all, voids: meta.voids, finished: games.length, valid: valid.length,
  invalid: summary(games.filter((g) => !g.valid)),
  all, byPlayers, byKind, experience: exp, byDay, points,
  decoy: summary(valid.filter((g) => g.decoy)), noDecoy: summary(valid.filter((g) => !g.decoy)),
};
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/hidden-word-liar-survival.ts', 'HWL_SURVIVAL', data,
  'Aggregate counts from hwl_results (finished games up to the cut-off). No accounts, rooms, clues, votes or chat.');
console.log(JSON.stringify(data, null, 2));
