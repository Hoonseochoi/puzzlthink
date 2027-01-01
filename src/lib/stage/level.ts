// 난이도 기준. 별점은 손으로 매기지 않고 채보에서 계산해요. 그래야 다른 곡, 다른 난이도끼리 그대로 비교돼요.
//
// 1. 난이도마다 지키는 틀 (RULES): 초 단위라서 빠른 곡과 느린 곡에 똑같이 걸려요. 줄은 셋 다 네 줄이에요.
//      쉬움    한 번에 하나씩, 큰 박에만. 노트 사이가 0.3초보다 좁지 않아요.
//      중간    반 박까지. 노트 사이 0.161초까지 (186 BPM의 반 박), 동시에 두 개는 드물게.
//      어려움  곡에 들리는 소리를 가득. 노트 사이 0.083초까지 (180 BPM의 16분), 동시에 두 개도 나와요.
//    셋 다 엄지 두 개로 칠 수 있어야 해요: 왼쪽 두 줄은 왼손, 오른쪽 두 줄은 오른손. 한 손이 다음 노트까지 쉬는 시간(hand)을 지키고, 누르고 있는 손으로는 다른 것을 치지 않아요.
//    튕김돌과 흐름돌은 쉬움에 없고, 중간과 어려움에는 드물게만 나와요 (휴대폰에서 옆으로 밀기가 어려워요. 오너 12/29). 화면 가장자리 쪽으로는 밀지 않아요. 손가락이 옆으로 가 버리는 노트라 다음까지 더 쉬어야 해요 (REST).
//    흐름돌이 넘어갈 줄은 끝날 때까지 비워 두고, 가운데를 건너 반대편으로 가는 것은 그쪽 손이 쉴 때만이에요.
// 2. 내려오는 속도 (fallOf): 박 수로 정해요. 빠른 곡은 저절로 빨라지고, 눈이 못 따라갈 만큼 빨라지지는 않게 바닥을, 느린 곡이 늘어지지 않게 천장을 뒀어요.
// 3. 별점 1~5 (ratingOf): 1초에 손이 하는 일의 양이에요. 곡 전체 평균과 가장 바쁜 8초를 반씩 봐요.
//      노트 하나 1 · 동시에 치는 둘째 노트 0.7 · 이음돌 떼기 0.3 · 튕기기와 옮겨 가기 +0.3 · 누른 채 다른 줄 치기 +0.3 · 같은 줄을 0.25초 안에 다시 치기 +0.3
import type { Note } from './chart';
import type { Diff } from './songs';

export const RATING_MAX = 5;
/**
 * 손이 하는 일이 1초에 이만큼을 넘으면 별이 하나씩 늘어요 (2점, 3점, 4점, 5점).
 * 난이도 이름이 아니라 채보로 매겨요: 느긋한 「Knock Knock」은 어려움도 3점이고, 한 단계 아래인 1 · 2 · 3이에요.
 * 4점은 6부터예요. 「Our Galaxy」 어려움(6.36)이 4점의 본보기이고, 5점대는 3점이에요 (오너 2027-01-01).
 */
const STEPS = [1.6, 2.8, 6, 6.6];
const WINDOW_S = 8;

export const RULES: Record<Diff, { gap: number; hand: number; perSecond: [number, number]; chords: number; moves: number; beats: number; floor: number; ceil: number }> = {
  /** gap 가장 좁은 사이(초) · hand 한 손이 이어 치는 가장 좁은 사이(초) · perSecond 1초에 몇 개 · chords 동시치기 비율의 위쪽 끝 · moves 튕김돌과 흐름돌을 더한 비율의 위쪽 끝 · beats 몇 박에 걸쳐 내려오나 · floor 아무리 빨라도 이 시간(초) · ceil 아무리 느려도 이 시간(초) */
  easy: { gap: 0.3, hand: 0.3, perSecond: [0.9, 1.9], chords: 0, moves: 0, beats: 4.4, floor: 1.5, ceil: 2 },
  normal: { gap: 0.161, hand: 0.161, perSecond: [2, 3.8], chords: 0.1, moves: 0.06, beats: 3.2, floor: 1.1, ceil: 1.46 },
  hard: { gap: 0.083, hand: 0.15, perSecond: [4, 9], chords: 0.35, moves: 0.045, beats: 2.2, floor: 0.85, ceil: 1 },
};

/** 튕기거나 옆 줄로 옮겨 간 손이 다음 노트까지 쉬는 시간 (초). */
export const REST = 0.3;

/** 노트가 레일 끝에서 판정선까지 오는 시간 (초). */
export const fallOf = (bpm: number, diff: Diff) => Math.min(RULES[diff].ceil, Math.max(RULES[diff].floor, (60 / bpm) * RULES[diff].beats));

export type Measure = { notes: number; seconds: number; perSecond: number; peak: number; gap: number; chords: number; /** 튕김돌과 흐름돌의 수 */ flicks: number; slides: number; work: number; rating: number };
export function measure(notes: readonly Note[]): Measure {
  if (!notes.length) return { notes: 0, seconds: 0, perSecond: 0, peak: 0, gap: 0, chords: 0, flicks: 0, slides: 0, work: 0, rating: 0 };
  const jobs: [number, number][] = [], lastIn = [-9, -9, -9, -9], held = notes.filter((n) => n.end);
  let gap = Infinity, pairs = 0;
  notes.forEach((n, i) => {
    const p = notes[i - 1], same = !!p && n.t - p.t < 0.002;
    if (same) pairs += 1; else if (p) gap = Math.min(gap, n.t - p.t);
    let w = same ? 0.7 : 1;
    if (n.t - lastIn[n.lane] < 0.25) w += 0.3;
    if (n.kind === 'flick' || n.kind === 'slide') w += 0.3;
    if (held.some((o) => o.end && o !== n && o.t < n.t - 0.002 && o.end > n.t + 0.002)) w += 0.3;
    lastIn[n.lane] = n.t; jobs.push([n.t, w]);
    if (n.end) jobs.push([n.end, 0.3]);
  });
  jobs.sort((a, b) => a[0] - b[0]);
  const seconds = Math.max(1, jobs[jobs.length - 1][0] - jobs[0][0]), sum = jobs.reduce((n, j) => n + j[1], 0);
  let peak = 0;
  for (let a = 0, b = 0, run = 0; b < jobs.length; b += 1) { run += jobs[b][1]; while (jobs[b][0] - jobs[a][0] > WINDOW_S) { run -= jobs[a][1]; a += 1; } peak = Math.max(peak, run / WINDOW_S); }
  const work = (sum / seconds + peak) / 2;
  return { notes: notes.length, seconds, perSecond: notes.length / seconds, peak, gap, chords: pairs / notes.length, flicks: notes.filter((n) => n.kind === 'flick').length, slides: notes.filter((n) => n.kind === 'slide').length, work, rating: 1 + STEPS.filter((s) => work >= s).length };
}
/** 한 손으로 이어 치는 가장 좁은 사이(초)와, 엄지 두 개로는 못 치는 노트들. */
export function hands(notes: readonly Note[]): { gap: number; stuck: Note[] } {
  const side = (n: Note) => (n.lane < 2 ? 0 : 1), last: (Note | null)[] = [null, null], stuck: Note[] = [];
  let gap = Infinity;
  for (const n of notes) {
    const p = last[side(n)];
    if (p) { if (n.t < (p.end ?? p.t) + (p.kind === 'flick' || p.kind === 'slide' ? REST - 0.001 : 0.002)) stuck.push(n); gap = Math.min(gap, n.t - p.t); }
    if (!p || (n.end ?? n.t) >= (p.end ?? p.t)) last[side(n)] = n;
  }
  for (const s of notes) {
    if (s.toLane === undefined) continue;
    const from = s.t, to = s.end! + REST - 0.001, over = (s.lane < 2) !== (s.toLane < 2);
    for (const n of notes) if (n !== s && (n.end ?? n.t) > from - 0.002 && n.t < to && (n.lane === s.toLane || (over && (n.lane < 2) === (s.toLane < 2)))) stuck.push(n);
  }
  return { gap, stuck };
}
export const ratingOf = (notes: readonly Note[]) => measure(notes).rating;

/** 틀을 벗어난 곳. 비어 있어야 해요 (scripts/stage/check.ts 가 봐요). */
export function ruleBreaks(notes: readonly Note[], diff: Diff): string[] {
  const m = measure(notes), r = RULES[diff], out: string[] = [];
  if (m.gap < r.gap - 0.001) out.push(`노트 사이가 ${m.gap.toFixed(3)}초까지 좁아요 (${r.gap}초부터)`);
  if (m.perSecond < r.perSecond[0] || m.perSecond > r.perSecond[1]) out.push(`1초에 ${m.perSecond.toFixed(2)}개예요 (${r.perSecond.join('~')}개)`);
  if (m.chords > r.chords) out.push(`동시치기가 ${(m.chords * 100).toFixed(0)}%예요 (${r.chords * 100}%까지)`);
  if (m.flicks + m.slides > r.moves * m.notes) out.push(`튕김돌과 흐름돌이 ${(((m.flicks + m.slides) / m.notes) * 100).toFixed(1)}%예요 (${r.moves * 100}%까지)`);
  const h = hands(notes);
  if (h.gap < r.hand - 0.001) out.push(`한 손이 ${h.gap.toFixed(3)}초 만에 또 쳐야 해요 (${r.hand}초부터)`);
  if (h.stuck.length) out.push(`엄지 두 개로 못 쳐요: ${h.stuck.map((n) => n.t.toFixed(2)).slice(0, 5).join(', ')}초`);
  return out;
}
