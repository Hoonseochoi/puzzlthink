// Shared pieces of the 랭커 플레이 분석 posts (category 'players'): labels, charts and closing lines built from
// ./data/ranker-columns.ts. Every number on those pages comes from that file; nothing here is invented.
import type { ReactNode } from 'react';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { PatternBoard, type PatternSeg, StackedRows } from '@/components/devlog/figures';
import type { GuideBlock } from '@/content/guides/types';
import { RANKER_DATA, type RankerSlither } from './data/ranker-columns';

export type Loc = 'ko' | 'en';
export const D = RANKER_DATA;
export const SB = RANKER_DATA.slitherBase;
export const FB = RANKER_DATA.fogBase;
export const TAKEN = RANKER_DATA.takenAt;

/** Minutes as "3분 12초" / "3 min 12 s". */
export function mmss(min: number, loc: Loc) {
  const total = Math.round(min * 60);
  const m = Math.floor(total / 60), s = total % 60;
  if (loc === 'ko') return m ? (s ? `${m}분 ${s}초` : `${m}분`) : `${s}초`;
  return m ? (s ? `${m} min ${s} s` : `${m} min`) : `${s} s`;
}
/** Percent drop from a to b, rounded. */
export const drop = (a: number, b: number) => Math.round(100 * (1 - b / a));
export const r0 = (x: number) => Math.round(x);

// ── Move kinds (the order of `mix` and `slices` in the data) ─────────────────────────────────────────────────────────
const KINDS = {
  ko: ['공짜 패턴(0·3)', '숫자 세기', '점 규칙', '꼭짓점', '고리·짝수', '연쇄', '그 이상', '정답에 없는 선'],
  en: ['Free patterns (0s, 3s)', 'Counting', 'Dot rules', 'Corners', 'Loop, parity', 'Chains', 'Beyond these', 'Lines not in the answer'],
};
const KIND_COLORS = ['#2a78d6', '#1fa187', '#8f7cff', '#e8b500', '#d4699f', '#5aa9e6', '#8b90a0', '#e0533f'];
export const kindParts = (loc: Loc) => KINDS[loc].map((label, i) => ({ label, color: KIND_COLORS[i] }));

/** Five fifths of a clear: what kind of move each fifth was made of. */
export function phaseChart(p: RankerSlither, loc: Loc, note?: string): ReactNode {
  const rows = p.slices.map((values, i) => ({ label: loc === 'ko' ? `${i + 1}번째 토막` : `Fifth ${i + 1}`, values: [...values] }));
  return (
    <StackedRows
      title={loc === 'ko' ? `${p.nick}님의 한 판을 다섯 토막으로 나눴을 때, 토막마다 수의 종류` : `${p.nick}'s clears cut into five equal parts: the kind of each move`}
      rows={rows}
      parts={kindParts(loc)}
      note={note}
    />
  );
}

/** Weekly median time on 11×11-dot boards, counted from the player's first week. */
export function weekChart(p: RankerSlither, loc: Loc): ReactNode {
  return (
    <GTBarChart
      label={loc === 'ko' ? `${p.nick}님의 주별 풀이 시간 (11×11 점 판, 중앙값, 분)` : `${p.nick}'s solve time by week (11×11-dot boards, median, minutes)`}
      categories={p.weeks.map((_, i) => (loc === 'ko' ? `${i + 1}주째` : `Week ${i + 1}`))}
      series={[{ name: loc === 'ko' ? '중앙값' : 'median', values: p.weeks.map((w) => w[1]) }]}
      unit=""
      decimals={2}
      xLabel={loc === 'ko' ? '5판 이상 푼 주만, 처음부터 차례로' : 'weeks with 5+ clears, in order'}
    />
  );
}

/** The player against the anonymous sample of everyone's 11×11-dot clears. */
export function vsTable(p: RankerSlither, loc: Loc): GuideBlock {
  const ko = loc === 'ko';
  return {
    type: 'table',
    caption: ko
      ? `${p.nick}님의 클리어 ${p.clears}판과, 다른 플레이어들의 11×11 점 클리어 ${SB.clears.toLocaleString('en-US')}판 표본 (판별 중앙값, ${TAKEN} 기준)`
      : `${p.nick}'s ${p.clears} clears against a sample of ${SB.clears.toLocaleString('en-US')} other players' 11×11-dot clears (median per clear, as of ${TAKEN})`,
    head: ko ? ['', `${p.nick}님`, '표본'] : ['', p.nick, 'Sample'],
    rows: ko ? [
      ['풀이 시간 (11×11)', mmss(p.med11, 'ko'), mmss(SB.med11, 'ko')],
      ['첫 수까지', `${p.firstMoveS}초`, `${SB.firstMoveS}초`],
      ['놓은 수 가운데 ✕', `${p.xSharePct}%`, `${SB.xSharePct}%`],
      ['정답에 없는 선 (한 판 평균)', `${p.wrongLinesPerRun}개`, `${SB.wrongLinesPerRun}개`],
      ['5초 넘게 멈춘 횟수 (한 판 평균)', `${p.pausesPerRun}번`, `${SB.pausesPerRun}번`],
      ['수와 수 사이 (중앙값)', `${p.medGapS}초`, `${SB.medGapS}초`],
    ] : [
      ['Solve time (11×11)', mmss(p.med11, 'en'), mmss(SB.med11, 'en')],
      ['Time to the first move', `${p.firstMoveS} s`, `${SB.firstMoveS} s`],
      ['Share of moves that are ✕', `${p.xSharePct}%`, `${SB.xSharePct}%`],
      ['Lines not in the answer (per clear)', String(p.wrongLinesPerRun), String(SB.wrongLinesPerRun)],
      ['Pauses over 5 s (per clear)', String(p.pausesPerRun), String(SB.pausesPerRun)],
      ['Time between moves (median)', `${p.medGapS} s`, `${SB.medGapS} s`],
    ],
  };
}

// ── Small pattern boards (h: [dot row, cell col], v: [cell row, dot col]) ───────────────────────────────────────────
const cells = (rows: number, cols: number, at: Record<number, number>) => Array.from({ length: rows * cols }, (_, i) => (i in at ? at[i] : null));
export const board = (rows: number, cols: number, clues: Record<number, number>, segs: PatternSeg[], label: string, edge?: ('top' | 'left' | 'right' | 'bottom')[]) =>
  <PatternBoard rows={rows} cols={cols} clues={cells(rows, cols, clues)} segs={segs} edge={edge} label={label} />;

export const FIG = {
  /** A 0 in the middle: its four sides are ✕. */
  zero: (l: string) => board(3, 3, { 4: 0 }, [{ h: [1, 1], s: 'x' }, { h: [2, 1], s: 'x' }, { v: [1, 1], s: 'x' }, { v: [1, 2], s: 'x' }], l),
  /** A 0 beside a 3: the 3 takes its other three sides. */
  threeZero: (l: string) => board(3, 4, { 5: 3, 6: 0 }, [
    { h: [1, 2], s: 'x' }, { h: [2, 2], s: 'x' }, { v: [1, 2], s: 'x' }, { v: [1, 3], s: 'x' },
    { h: [1, 1], s: 'line' }, { h: [2, 1], s: 'line' }, { v: [1, 1], s: 'line' }], l),
  /** Two 3s side by side: three parallel lines. */
  adj3: (l: string) => board(3, 4, { 5: 3, 6: 3 }, [{ v: [1, 1], s: 'line' }, { v: [1, 2], s: 'line' }, { v: [1, 3], s: 'line' }, { v: [0, 2], s: 'x' }, { v: [2, 2], s: 'x' }], l),
  /** Diagonal 3s: their two outer corners. */
  diag3: (l: string) => board(4, 4, { 5: 3, 10: 3 }, [{ h: [1, 1], s: 'line' }, { v: [1, 1], s: 'line' }, { h: [3, 2], s: 'line' }, { v: [2, 3], s: 'line' }], l),
  /** A 3 in the board's corner: its two outer sides. */
  corner3: (l: string) => board(2, 2, { 0: 3 }, [{ h: [0, 0], s: 'line' }, { v: [0, 0], s: 'line' }], l, ['top', 'left']),
  /** Two lines meet at a dot: the dot's other edges are ✕. */
  dot2: (l: string) => board(3, 3, {}, [{ h: [1, 0], s: 'given' }, { v: [1, 1], s: 'given' }, { v: [0, 1], s: 'x' }, { h: [1, 1], s: 'x' }], l),
  /** A line end with one way out continues there. */
  cont: (l: string) => board(3, 3, {}, [{ h: [1, 0], s: 'given' }, { v: [0, 1], s: 'givenx' }, { h: [1, 1], s: 'givenx' }, { v: [1, 1], s: 'line' }], l),
  /** A dot with three ✕ around it (and no line): its last edge is ✕ too. */
  deadend: (l: string) => board(3, 3, {}, [{ h: [1, 0], s: 'givenx' }, { v: [0, 1], s: 'givenx' }, { h: [1, 1], s: 'givenx' }, { v: [1, 1], s: 'x' }], l),
  /** A number that already has its lines: its other sides are ✕. */
  full: (l: string) => board(3, 3, { 4: 2 }, [{ h: [1, 1], s: 'given' }, { v: [1, 2], s: 'given' }, { h: [2, 1], s: 'x' }, { v: [1, 1], s: 'x' }], l),
  /** A number with just enough open sides left: they are all lines. */
  need: (l: string) => board(3, 3, { 4: 2 }, [{ h: [1, 1], s: 'givenx' }, { v: [1, 1], s: 'givenx' }, { h: [2, 1], s: 'line' }, { v: [1, 2], s: 'line' }], l),
};

/** Pattern boards side by side, each with a caption. */
export function boards(items: [ReactNode, string][]): ReactNode {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map(([node, cap]) => (
        <figure key={cap} className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
          <div className="mx-auto max-w-[160px]">{node}</div>
          <figcaption className="mt-2 break-keep text-center text-[12px] font-bold leading-5 text-white/60">{cap}</figcaption>
        </figure>
      ))}
    </div>
  );
}

// ── Closing lines every column carries ───────────────────────────────────────────────────────────────────────────────
export const CONTACT: Record<Loc, GuideBlock> = {
  ko: { type: 'callout', tone: 'note', title: '이 글의 주인공께', text: '이 글은 순위표에 보이는 닉네임과 플레이 기록의 집계만으로 썼어요. 내용을 고치거나 내리고 싶으시면 **contact@puzzlthink.com**으로 알려 주세요. 바로 반영할게요.' },
  en: { type: 'callout', tone: 'note', title: 'To the player in this post', text: 'This post uses only the nickname shown on the rankings and aggregate numbers from the play records. If you would like anything changed or the post taken down, write to **contact@puzzlthink.com** and we will do it right away.' },
};

export const HOW_READ: Record<Loc, GuideBlock> = {
  ko: { type: 'callout', tone: 'tip', title: '숫자를 읽는 법', text: '수 하나하나를 "그 순간 판에서 어떤 규칙으로 확실해졌나"로 나눴어요. 0 둘레나 나란한 3처럼 숫자만 보고 아는 수는 **공짜 패턴**, 숫자의 남은 변을 세서 아는 수는 **숫자 세기**, 선 끝·두 선이 만난 점처럼 점을 보고 아는 수는 **점 규칙**, 규칙을 몇 번 이어야 아는 수는 **연쇄**, 그것으로도 안 되는 수는 **그 이상**이에요. 생각한 과정은 기록에 남지 않으니, "왜 그렇게 뒀는지"는 기록으로 보이는 데까지만 짐작해서 적었어요.' },
  en: { type: 'callout', tone: 'tip', title: 'How to read the numbers', text: 'Every move is sorted by the rule that made it certain on the board at that moment. Moves known from the numbers alone (around a 0, two 3s side by side) are **free patterns**; moves from counting a number\'s open sides are **counting**; moves from a dot (a line end, two lines meeting) are **dot rules**; moves that need several rules in a row are **chains**; anything past that is **beyond these**. The records hold moves, not thoughts, so any "why" below is an inference from the record, and says so.' },
};

export function sources(loc: Loc, game: 'slither' | 'fog' | 'both'): string[] {
  const ko = loc === 'ko';
  const s = ko ? [
    `슬리더링크 클리어 기록의 수 순서와 시간 (${TAKEN}, 읽기 전용 집계). 힌트를 쓴 판, 기록 미인정 판, 끝까지 정답으로 재생되지 않는 판은 빼고 셌어요.`,
    `비교 표본: 기록 미인정 이력이 없는 다른 플레이어들의 11×11 점 클리어 ${SB.clears.toLocaleString('en-US')}판.`,
    '수의 종류를 나눈 규칙: scripts/devlog/slither-patterns.ts와 같은 규칙 목록 (개발 blog 「플레이 기록으로 본 슬리더링크 쉽게 푸는 법」).',
  ] : [
    `Move order and timing of the Slitherlink clears (${TAKEN}, read-only aggregates). Hinted, flagged and clears that do not replay to the answer are left out.`,
    `Comparison sample: ${SB.clears.toLocaleString('en-US')} 11×11-dot clears by other players with no flagged runs.`,
    'Move kinds: the same rule list as scripts/devlog/slither-patterns.ts (the dev blog post on Slitherlink patterns from real clears).',
  ];
  const f = ko ? [
    `안개 슬리더 판마다 확정한 변의 순서·시간과 그때 보이던 숫자 (${TAKEN}, 읽기 전용 집계). 안개 슬리더는 12월 15일에 열려서 기록이 아직 일주일 치예요.`,
    `비교 표본: 기록 미인정 이력이 없는 다른 플레이어들의 안개 슬리더 판 ${FB.runs.toLocaleString('en-US')}개 (클리어 ${FB.clears}판).`,
  ] : [
    `The order and timing of every settled edge in Fog Slither, with the numbers in sight at the time (${TAKEN}, read-only aggregates). Fog Slither opened on 15 December, so this is about a week of records.`,
    `Comparison sample: ${FB.runs.toLocaleString('en-US')} Fog Slither runs (${FB.clears} clears) by other players with no flagged runs.`,
  ];
  return game === 'slither' ? s : game === 'fog' ? f : [...s, ...f];
}
