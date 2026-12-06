// 퍼즐의 게임이론 「히든 워드 — 사람들은 어떻게 단어를 좁혀 가나」: how players set hints and hunt for words against
// the AI 모라, from the permanent play log.
//
//   node scripts/game-theory/hidden-word-search.ts                 # JSON on stdout
//   node scripts/game-theory/hidden-word-search.ts --ts src/content/game-theory/data/hidden-word-search.ts
//
// Rules (src/content/guides/hidden-word.ts, hw_* functions): a turn has up to 3 stages. In a stage the setter gives
// up to 5 hints, each shown with its 0–100 closeness to the hidden word; a hint at 95+ ends the hints at once, and
// 5 hints without one reveal the closest listed word instead. Then the guesser gives one answer (any noun; a 2nd costs
// a piece). Points: setter 1/2/3 for each stage survived, guesser 6/3/1 by the stage of the right answer; round 2 doubles.
// The hidden word always comes from the game's word list (60 words in 11 groups for 기본, 186 in 30 for 확장).
//
// Data: hw_log_hints / hw_log_answers (no user id, nickname or IP is stored there; match_id is a keyed hash), AI
// matches only (turn 'set' = the player hides and gives hints, 모라 answers; turn 'guess' = 모라 hides and hints, the
// player answers), both levels, up to a fixed cut-off so a rerun gives the same numbers. Word groups from hw_targets.
// Read-only. Only counts and averages leave this script: no hidden word is printed, and the hint words listed are
// those a player opened with for many different hidden words (none of them a listed word), so they point at no target;
// how often 모라 solved each one is not printed (it would read as a recipe for beating the AI in ranked matches).
import { psqlJson, pct, round, wilson, writeData, argOf } from './db.ts';

const TS_OUT = argOf('--ts');
const CUT = '2026-12-05 15:00:00+00'; // 2026-12-06 00:00 KST

// ── setter side: the player hides, 모라 answers ──────────────────────────────────────────────────────────────────
const SET_STAGES = `
  with h as (
    select match_id, round, stage, pos, score, word, target, level,
           row_number() over (partition by match_id, round, stage order by pos) k
    from public.hw_log_hints where turn = 'set' and who = 'player' and at < '${CUT}' and stage is not null and score is not null),
  st as (
    select match_id, round, stage, level, target, count(*) n, max(score) mx,
           max(score) filter (where k = 1) first, max(word) filter (where k = 1) first_word
    from h group by 1, 2, 3, 4, 5),
  a as (
    select match_id, round, stage, bool_or(correct) ok from public.hw_log_answers
    where turn = 'set' and who = 'mora' and at < '${CUT}' group by 1, 2, 3)
  select st.*, a.ok from st join a using (match_id, round, stage)`;

const setter = psqlJson<Record<string, unknown>>(`
  with s as (${SET_STAGES})
  select json_build_object(
    'stages', count(*), 'matches', count(distinct match_id),
    'byHints', (select json_agg(json_build_object('n', n, 'stages', c, 'reached95', r, 'moraRight', ok) order by n)
                from (select n, count(*) c, count(*) filter (where mx >= 95) r, count(*) filter (where ok) ok from s group by n) z),
    'firstBuckets', (select json_agg(json_build_object('b', b, 'stages', c, 'moraRight', ok) order by b)
                from (select case when first >= 95 then 5 when first >= 85 then 4 when first >= 70 then 3 when first >= 50 then 2 else 1 end b,
                             count(*) c, count(*) filter (where ok) ok from s group by 1) z),
    'oneShot', (select json_build_object('n', count(*), 'moraRight', count(*) filter (where ok)) from s where n = 1 and mx >= 95),
    'multi95', (select json_build_object('n', count(*), 'moraRight', count(*) filter (where ok)) from s where n > 1 and mx >= 95),
    'never95', (select json_build_object('n', count(*), 'moraRight', count(*) filter (where ok)) from s where mx < 95),
    'byStage', (select json_agg(json_build_object('stage', stage, 'stages', c, 'meanHints', mh, 'moraRight', ok) order by stage)
                from (select stage, count(*) c, round(avg(n), 2) mh, count(*) filter (where ok) ok from s group by 1) z),
    'byLevel', (select json_object_agg(level, json_build_object('stages', c, 'oneShot', o, 'moraRight', ok))
                from (select level, count(*) c, count(*) filter (where n = 1 and mx >= 95) o, count(*) filter (where ok) ok from s group by 1) z),
    'pooling', (select json_agg(z order by uses desc) from (
                  select first_word word, count(*) uses, count(distinct target) targets, round(avg(first), 1) score
                  from s where first_word not in (select word from public.hw_targets)
                  group by 1 having count(distinct target) >= 10 order by count(*) desc limit 10) z)
  ) from s`);

// The climb: mean closeness of the k-th hint of a stage, for stages with at least k hints (setter = player).
const climb = psqlJson<{ k: number; n: number; mean: number }[]>(`
  with h as (select match_id, round, stage, score, row_number() over (partition by match_id, round, stage order by pos) k
             from public.hw_log_hints where turn = 'set' and who = 'player' and at < '${CUT}' and stage is not null and score is not null)
  select json_agg(json_build_object('k', k, 'n', n, 'mean', m) order by k)
  from (select k, count(*) n, round(avg(score), 1) m from h group by 1) z`);
// The same for 모라's hints when the player guesses.
const moraClimb = psqlJson<{ k: number; n: number; mean: number }[]>(`
  with h as (select match_id, round, stage, score, row_number() over (partition by match_id, round, stage order by pos) k
             from public.hw_log_hints where turn = 'guess' and who = 'mora' and at < '${CUT}' and stage is not null and score is not null)
  select json_agg(json_build_object('k', k, 'n', n, 'mean', m) order by k)
  from (select k, count(*) n, round(avg(score), 1) m from h group by 1) z`);

// ── guesser side: 모라 hides, the player answers ─────────────────────────────────────────────────────────────────
type Turn = { level: string; stages: { stage: number; ok: boolean; inList: boolean; sameGroup: boolean; group: string | null; score: number | null }[]; tgroup: string };
// One row per turn; each answer reduced to: right?, a listed word?, in the hidden word's group?, its closeness.
// The answer's group name is replaced by a per-turn index so the output never carries words.
const turns = psqlJson<Turn[]>(`
  with a as (
    select a.match_id, a.round, a.level, a.stage, a.correct, a.target, a.words[1] w, a.scores[1] sc
    from public.hw_log_answers a where a.turn = 'guess' and a.who = 'player' and a.at < '${CUT}' and a.stage is not null)
  select coalesce(json_agg(json_build_object('level', level, 'tgroup', tg, 'stages', st)), '[]') from (
    select a.match_id, a.round, a.level, max(tt.cluster) tg,
           json_agg(json_build_object('stage', a.stage, 'ok', a.correct, 'inList', wt.word is not null,
             'sameGroup', wt.cluster is not null and wt.cluster = tt.cluster, 'group', md5(coalesce(wt.cluster, '')), 'score', a.sc) order by a.stage) st
    from a join public.hw_targets tt on tt.word = a.target left join public.hw_targets wt on wt.word = a.w
    group by 1, 2, 3) z`) ?? [];

const POINTS = [6, 3, 1];
const solveAt = [0, 0, 0, 0]; // index 0 = not solved
let pts = 0;
const stageAcc = [1, 2, 3].map(() => ({ n: 0, ok: 0, inList: 0, okInList: 0 }));
const firstType = { inList: { n: 0, pts: 0, solved: 0, laterOk: 0, laterN: 0 }, offList: { n: 0, pts: 0, solved: 0, laterOk: 0, laterN: 0 } };
const missKinds = { sameGroup: 0, otherGroup: 0, offList: 0 };
const missScore = { sameGroup: [0, 0], otherGroup: [0, 0], offList: [0, 0] } as Record<string, [number, number]>;
// After a wrong listed answer, the next stage: stay in that answer's group or move; split by whether the miss was in
// the hidden word's own group (a "near miss") or not.
const nextMove: Record<string, { n: number; ok: number }> = {};
const bump = (k: string, ok: boolean) => { nextMove[k] ??= { n: 0, ok: 0 }; nextMove[k].n++; if (ok) nextMove[k].ok++; };
// The miss's own number as the signal: by closeness band, how often the miss was in the hidden word's group (the
// truth) and how often the player stayed in that group next stage (the behaviour).
const BANDS = ['<70', '70–79', '80–89', '90+'];
const bandOf = (x: number) => (x < 70 ? 0 : x < 80 ? 1 : x < 90 ? 2 : 3);
const calib = BANDS.map(() => ({ n: 0, same: 0, stay: 0, nextOk: 0 }));
const answerScore = [1, 2, 3].map(() => ({ n: 0, sum: 0 }));
for (const t of turns) {
  const s = t.stages.filter((x, i, arr) => arr.findIndex((y) => y.stage === x.stage) === i).sort((a, b) => a.stage - b.stage);
  const hit = s.find((x) => x.ok);
  solveAt[hit ? hit.stage : 0]++;
  const p = hit ? POINTS[hit.stage - 1] : 0;
  pts += p;
  for (const x of s) {
    const a = stageAcc[x.stage - 1]; a.n++; if (x.ok) a.ok++; if (x.inList) { a.inList++; if (x.ok) a.okInList++; }
    if (!x.ok && x.score !== null) { answerScore[x.stage - 1].n++; answerScore[x.stage - 1].sum += x.score; }
    if (!x.ok) {
      const kind = !x.inList ? 'offList' : x.sameGroup ? 'sameGroup' : 'otherGroup';
      missKinds[kind]++;
      if (x.score !== null) { missScore[kind][0] += x.score; missScore[kind][1]++; }
    }
  }
  const f = s[0];
  if (f && f.stage === 1) {
    const ft = f.inList ? firstType.inList : firstType.offList;
    ft.n++; ft.pts += p; if (hit) ft.solved++;
    if (!f.ok && s[1]) { ft.laterN++; if (s.slice(1).some((x) => x.ok)) ft.laterOk++; }
  }
  for (let i = 0; i + 1 < s.length; i++) {
    const a = s[i], b = s[i + 1];
    if (a.ok || !a.inList || b.stage !== a.stage + 1) continue;
    const near = a.sameGroup ? 'near' : 'far';
    const move = b.group === a.group ? 'stay' : 'jump';
    bump(`${near}-${move}`, b.ok);
    if (a.score !== null) { const c = calib[bandOf(a.score)]; c.n++; if (a.sameGroup) c.same++; if (move === 'stay') c.stay++; if (b.ok) c.nextOk++; }
  }
}
const nTurns = turns.length;
const guesser = {
  turns: nTurns,
  byLevel: Object.fromEntries(['basic', 'plus'].map((lv) => [lv, turns.filter((t) => t.level === lv).length])),
  solveAt: solveAt.map((n, i) => ({ stage: i, n, pct: pct(n, nTurns) })),
  meanPoints: round(pts / nTurns, 2),
  stageAcc: stageAcc.map((a, i) => ({ stage: i + 1, n: a.n, okPct: pct(a.ok, a.n), inListPct: pct(a.inList, a.n), okWhenInListPct: pct(a.okInList, a.inList) })),
  firstType: Object.fromEntries(Object.entries(firstType).map(([k, v]) => [k, {
    n: v.n, meanPoints: round(v.pts / v.n, 2), solvedPct: pct(v.solved, v.n), laterOkPct: pct(v.laterOk, v.laterN), laterN: v.laterN }])),
  misses: Object.fromEntries(Object.entries(missKinds).map(([k, n]) => [k, { n, meanScore: missScore[k][1] ? round(missScore[k][0] / missScore[k][1], 1) : null }])),
  missScoreByStage: answerScore.map((a, i) => ({ stage: i + 1, n: a.n, mean: round(a.sum / a.n, 1) })),
  calibration: calib.map((c, i) => ({ band: BANDS[i], n: c.n, sameGroupPct: pct(c.same, c.n), stayPct: pct(c.stay, c.n), nextOkPct: pct(c.nextOk, c.n) })),
  nextMove: Object.fromEntries(Object.entries(nextMove).map(([k, v]) => [k, { n: v.n, ok: v.ok, okPct: pct(v.ok, v.n), ci: wilson(v.ok, v.n) }])),
};

const range = psqlJson<{ from: string; to: string; hints: number; answers: number }>(`
  select json_build_object('from', (select min(at) from public.hw_log_hints where turn in ('set', 'guess')),
    'to', '${CUT}',
    'hints', (select count(*) from public.hw_log_hints where turn in ('set', 'guess') and at < '${CUT}'),
    'answers', (select count(*) from public.hw_log_answers where turn in ('set', 'guess') and at < '${CUT}'))`);
const lists = psqlJson<Record<string, { words: number; groups: number }>>(`
  select json_object_agg(level, json_build_object('words', w, 'groups', g)) from (select level, count(*) w, count(distinct cluster) g from public.hw_targets group by 1) z`);

const data = { range, lists, setter: { ...setter, climb }, moraClimb, guesser };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/hidden-word-search.ts', 'HW_SEARCH', data,
  'Aggregates from hw_log_hints / hw_log_answers (AI matches, both levels, up to the cut-off). No hidden words.');
console.log(JSON.stringify(data, null, 2));
