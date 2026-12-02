// 개발 이야기 #2: a 슬리더링크 strategy guide built from real clears. Every number comes from
// scripts/devlog/slither-patterns.ts (read-only DB, aggregates only), run 2026-12-02 23:35 KST. No player is named or
// identifiable, and no flagged run (or run from a voided account) is in the data or the replay.
import type { DevlogArticle } from './types';
import SlitherReplay from '@/components/devlog/SlitherReplay';
import { Bars, Formula, Legend, PATTERN_KEY, PatternBoard, type PatternSeg, StackedRows } from '@/components/devlog/figures';
import { OPENING_BOARD, OPENING_RUN } from './data/slither-opening-replay';

// ── Pattern boards (h: [dot row, cell col], v: [cell row, dot col]) ─────────────────────────────────────────────────
const n = (rows: number, cols: number, at: Record<number, number>) => Array.from({ length: rows * cols }, (_, i) => (i in at ? at[i] : null));
const B = (rows: number, cols: number, clues: Record<number, number>, segs: PatternSeg[], label: string, edge?: ('top' | 'left' | 'right' | 'bottom')[]) =>
  <PatternBoard rows={rows} cols={cols} clues={n(rows, cols, clues)} segs={segs} edge={edge} label={label} />;

const FIG = {
  zero: (l: string) => B(3, 3, { 4: 0 }, [{ h: [1, 1], s: 'x' }, { h: [2, 1], s: 'x' }, { v: [1, 1], s: 'x' }, { v: [1, 2], s: 'x' }], l),
  adj3: (l: string) => B(3, 4, { 5: 3, 6: 3 }, [{ v: [1, 1], s: 'line' }, { v: [1, 2], s: 'line' }, { v: [1, 3], s: 'line' }, { v: [0, 2], s: 'x' }, { v: [2, 2], s: 'x' }], l),
  diag3: (l: string) => B(4, 4, { 5: 3, 10: 3 }, [{ h: [1, 1], s: 'line' }, { v: [1, 1], s: 'line' }, { h: [3, 2], s: 'line' }, { v: [2, 3], s: 'line' }], l),
  threeZero: (l: string) => B(3, 4, { 5: 3, 6: 0 }, [
    { h: [1, 2], s: 'x' }, { h: [2, 2], s: 'x' }, { v: [1, 2], s: 'x' }, { v: [1, 3], s: 'x' },
    { h: [1, 1], s: 'line' }, { h: [2, 1], s: 'line' }, { v: [1, 1], s: 'line' }, { v: [0, 2], s: 'line' }, { v: [2, 2], s: 'line' }], l),
  corner3: (l: string) => B(2, 2, { 0: 3 }, [{ h: [0, 0], s: 'line' }, { v: [0, 0], s: 'line' }], l, ['top', 'left']),
  corner1: (l: string) => B(2, 2, { 0: 1 }, [{ h: [0, 0], s: 'x' }, { v: [0, 0], s: 'x' }], l, ['top', 'left']),
  threeIn: (l: string) => B(3, 3, { 4: 3 }, [{ v: [0, 1], s: 'given' }, { h: [1, 0], s: 'x' }, { h: [2, 1], s: 'line' }, { v: [1, 2], s: 'line' }], l),
  oneIn: (l: string) => B(3, 3, { 4: 1 }, [{ v: [0, 1], s: 'given' }, { h: [1, 0], s: 'givenx' }, { h: [2, 1], s: 'x' }, { v: [1, 2], s: 'x' }], l),
  need: (l: string) => B(3, 3, { 4: 2 }, [{ h: [1, 1], s: 'givenx' }, { v: [1, 1], s: 'givenx' }, { h: [2, 1], s: 'line' }, { v: [1, 2], s: 'line' }], l),
  full: (l: string) => B(3, 3, { 4: 1 }, [{ h: [1, 1], s: 'given' }, { h: [2, 1], s: 'x' }, { v: [1, 1], s: 'x' }, { v: [1, 2], s: 'x' }], l),
  cont: (l: string) => B(3, 3, {}, [{ h: [1, 0], s: 'given' }, { v: [0, 1], s: 'givenx' }, { h: [1, 1], s: 'givenx' }, { v: [1, 1], s: 'line' }], l),
  dot2: (l: string) => B(3, 3, {}, [{ h: [1, 0], s: 'given' }, { v: [1, 1], s: 'given' }, { v: [0, 1], s: 'x' }, { h: [1, 1], s: 'x' }], l),
  loop: (l: string) => B(2, 3, {}, [{ h: [0, 0], s: 'given' }, { h: [0, 1], s: 'given' }, { v: [0, 2], s: 'given' }, { h: [1, 1], s: 'given' }, { h: [1, 0], s: 'given' }, { v: [1, 3], s: 'given' }, { v: [0, 0], s: 'x' }], l),
  parity: (l: string) => B(3, 3, {}, [{ h: [0, 1], s: 'given' }, { h: [1, 1], s: 'givenx' }, { h: [2, 1], s: 'givenx' }, { h: [3, 1], s: 'line' }], l),
};

// ── Data (patterns.json, 2026-12-02 23:35 KST) ──────────────────────────────────────────────────────────────────────
const SHARE: [string, string, number][] = [ // key, ko, en, share of correct moves (%)
  ['continue', '갈 곳이 하나뿐인 선 끝|A line end with one way out', 23.2],
  ['need', '남은 변이 딱 맞는 숫자|A number with just enough sides left', 19.7],
  ['zero', '0 둘레|Around a 0', 10.4],
  ['chain', '규칙 여러 번 연쇄|A chain of these rules', 9.4],
  ['full', '다 찬 숫자|A number already satisfied', 8.7],
  ['deep', '그 이상(전역 추론·짐작)|Beyond these rules', 8.1],
  ['dot2', '두 선이 만난 점|A dot with two lines', 5.0],
  ['adj3', '나란한 3|Two 3s side by side', 3.4],
  ['deadend', '막다른 점|A dead-end dot', 3.3],
  ['diag3', '대각선 3|Diagonal 3s', 2.8],
  ['corner3', '모서리 3|A 3 in a closed corner', 2.1],
  ['three-in', '3으로 들어오는 선|A line arriving at a 3', 1.0],
  ['parity', '짝수 규칙|Parity', 1.0],
  ['three-zero', '3 옆의 0|A 3 beside a 0', 0.6],
  ['corner1', '모서리 1|A 1 in a closed corner', 0.6],
  ['one-in', '1로 들어오는 선|A line arriving at a 1', 0.5],
  ['loop', '일찍 닫히는 고리|A loop that would close early', 0.2],
].map(([k, label, v]) => [k as string, label as string, v as number]);
const bars = (loc: 0 | 1) => SHARE.map(([, label, value]) => ({ label: label.split('|')[loc], value }));

const PARTS = (loc: 0 | 1) => [
  { label: ['공짜 패턴(0·3)', 'Free patterns (0, 3s)'][loc], color: '#2a78d6' },
  { label: ['숫자 세기', 'Counting'][loc], color: '#1fa187' },
  { label: ['점 규칙', 'Dot rules'][loc], color: '#8f7cff' },
  { label: ['꼭짓점·고리·짝수', 'Corners, loop, parity'][loc], color: '#e8b500' },
  { label: ['연쇄·그 이상', 'Chains and beyond'][loc], color: '#8b90a0' },
  { label: ['정답에 없는 선·✕', 'Wrong line or ✕'][loc], color: '#eb6834' },
];
const FAST = [[59.6, 10.2, 16.7, 4.4, 5.5, 3.6], [23.9, 25.6, 28.3, 5.5, 10.6, 6.1], [10.3, 29.2, 31.5, 5.8, 14.7, 8.6], [4.1, 28.1, 33.1, 4.9, 17.5, 12.3], [1.4, 26.6, 36.4, 5.4, 19.0, 11.3]];
const SLOW = [[31.3, 17.7, 18.6, 4.0, 11.4, 16.9], [8.9, 22.4, 21.8, 3.9, 15.6, 27.4], [6.0, 23.0, 20.9, 3.6, 16.3, 30.1], [4.8, 23.1, 21.6, 3.6, 16.8, 30.1], [2.4, 25.0, 26.0, 4.2, 16.9, 25.4]];
const phaseRows = (loc: 0 | 1) => [
  ...FAST.map((values, i) => ({ label: [`빠른 · ${i + 1}/5`, `Fast · ${i + 1}/5`][loc], values })),
  ...SLOW.map((values, i) => ({ label: [`느린 · ${i + 1}/5`, `Slow · ${i + 1}/5`][loc], values })),
];
const PAUSE: [string, number][] = [['모서리 1|A 1 in a closed corner', 5.0], ['그 이상(전역 추론·짐작)|Beyond these rules', 2.7], ['일찍 닫히는 고리|A loop that would close early', 2.5], ['모서리 3|A 3 in a closed corner', 2.3], ['1로 들어오는 선|A line arriving at a 1', 2.2], ['규칙 여러 번 연쇄|A chain of these rules', 1.7], ['남은 변이 딱 맞는 숫자|A number with just enough sides left', 0.5], ['0 둘레|Around a 0', 0.2]];

const LIFT = <>lift(R) = P(R | 5초 넘게 멈춘 뒤) ÷ P(R)</>;
const LIFT_EN = <>lift(R) = P(R | after a pause over 5 s) ÷ P(R)</>;
const PARITY = <>x(h<sub>0,c</sub>) + x(h<sub>1,c</sub>) + … + x(h<sub>R,c</sub>) <span className="whitespace-nowrap">≡ 0 (mod 2)</span></>;
const SHARE_F = <>p(R) = N<sub>R</sub> / N</>;
const RISK = <>risk(k) = (k 옆의 틀린 선 / 전체 틀린 선) ÷ (k 옆의 정답 선 / 전체 정답 선)</>;
const RISK_EN = <>risk(k) = (wrong lines beside k / all wrong lines) ÷ (correct lines beside k / all correct lines)</>;

const replay = (loc: 'ko' | 'en') => (
  <SlitherReplay locale={loc} speed={4} board={OPENING_BOARD} endMs={OPENING_RUN.steps[OPENING_RUN.steps.length - 1].t + 1500}
    runs={[{ label: loc === 'ko' ? '빠른 그룹 플레이어의 첫 51초 (전체 3:03)' : 'A fast solver’s first 51 s (of 3:03)', tone: 'honest', ...OPENING_RUN }]} />
);

const article: DevlogArticle = {
  slug: 'making-slitherlink-patterns',
  category: 'making',
  games: ['slitherlink'],
  playExtras: [{ game: 'slitherlink', sub: '/region', ko: '슬리더링크 지역대항전', en: 'Slitherlink Region War' }],
  published: '2026-12-02',
  updated: '2026-12-02',
  ko: {
    meta: {
      title: '플레이 기록으로 본 슬리더링크 쉽게 푸는 법 — 실제 클리어 2,568판, 68만 수 분석 | 개발 이야기',
      description: '슬리더링크 실제 클리어 2,568판의 모든 수를 "그 순간 그 변을 확정한 규칙"으로 나눠 봤어요. 0 둘레, 나란한 3, 대각선 3, 모서리 1·3 같은 패턴이 어디서 얼마나 쓰이는지, 빨리 푸는 사람들이 어떤 순서로 판을 공략하는지, 틀린 선은 어디서 나오는지 그림과 숫자로 정리한 공략이에요.',
      keywords: ['슬리더링크 공략', '슬리더링크 푸는 법', '슬리더링크 패턴', '슬리더링크 팁', '데블스플랜 슬리더링크', '논리 퍼즐 풀이법', '개발 이야기'],
    },
    title: '플레이 기록으로 본 슬리더링크 쉽게 푸는 법',
    lead: '실제 클리어 2,568판, 68만 수를 "그 수를 확정한 규칙"별로 나눠 봤어요.',
    intro: [
      '슬리더링크 공략은 보통 "이런 모양이 나오면 이렇게 그어라"로 시작해요. 그런데 실제로 그 모양이 얼마나 자주 나오는지, 잘 푸는 사람들이 정말 그걸 먼저 하는지는 잘 알려져 있지 않아요. PUZZLTHINK 서버에는 모든 클리어의 수가 순서와 시각까지 남아 있어서, 이번에 그걸 세어 봤어요.',
      '방법은 단순해요. 플레이어가 선이나 ✕를 하나 놓을 때마다, **그 직전의 판**에서 어떤 규칙이 그 변을 확정했는지 찾았어요. 그렇게 모은 68만 수가 이 글의 재료예요. 결론부터 말하면, 정답 수의 80% 넘게가 한 단계짜리 국소 규칙이고, 빨리 푸는 사람일수록 "공짜로 확정되는 곳"을 먼저 다 치워요.',
    ],
    summary: '실제 클리어 2,568판의 68만 수를 규칙별로 분류해 만든 슬리더링크 공략: 자주 나오는 패턴 그림, 빨리 푸는 사람의 공략 순서, 틀린 선이 잘 나오는 곳.',
    sections: [
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'p', text: '데이터는 슬리더링크 맵 챌린지(새 맵·맵 뺏기)와 지역대항전의 클리어 기록이에요. 클리어 4,442판 가운데 수 기록이 있는 4,312판, 그중 힌트를 쓰지 않은 2,596판에서 시작했어요. 여기서 무효 처리된 기록이 있는 계정, 같은 사람의 평소 기록보다 5배 넘게 빠른 판, 지금의 검사 기준으로 다시 돌렸을 때 걸리는 판을 모두 뺐어요. 남은 건 **2,568판, 판 1,478개, 수 681,794개**예요(2026-12-02 23:35 기준).' },
          { type: 'p', text: '판은 시드에서 다시 만들고, 기록된 수를 처음부터 다시 놓아 봤어요. 그리고 수 하나하나를 아래 규칙 목록에 **간단한 것부터** 대 보고, 처음 맞는 규칙의 이름을 붙였어요.' },
          { type: 'list', items: [
            '**공짜 패턴**: 숫자만 보고 처음부터 확정되는 곳. 0 둘레, 나란한 3, 대각선 3, 3 옆의 0.',
            '**숫자 세기**: 숫자가 이미 다 찼으면 나머지는 ✕, 남은 변이 딱 모자란 만큼이면 전부 선.',
            '**점 규칙**: 한 점에는 선이 0개 아니면 2개. 그래서 두 선이 만나면 나머지는 ✕, 선 끝에 갈 곳이 하나면 선, 들어갈 수 없는 점에는 ✕.',
            '**꼭짓점 규칙**: 숫자 칸의 한 모서리가 바깥으로 막혔을 때(모서리 1·3), 선이 모서리로 들어올 때(1·3으로 들어오는 선).',
            '**고리·짝수**: 일찍 닫히는 작은 고리 금지, 그리고 한 줄을 가로지르는 선은 짝수 개.',
            '이 규칙들을 여러 번 이어 붙여야 나오는 수는 **연쇄**, 그래도 안 나오면 **그 이상**(여기 없는 규칙, 전역 추론, 또는 짐작)으로 셌어요. 정답에 없는 선이나 고리 위의 ✕는 **틀린 수**예요.',
          ] },
          { type: 'callout', tone: 'note', title: '"당연한 ✕"는 그린 걸로 봤어요', text: '많은 사람이 ✕를 다 그리지는 않아요. 그래서 0 둘레, 이미 다 찬 숫자의 나머지 변, 두 선이 만난 점의 나머지 변, 이 세 가지 ✕는 **안 그렸어도 아는 것**으로 쳤어요. 그 밖의 ✕는 그린 것만 셌어요.' },
          { type: 'figure', wide: true, node: <Formula note="R은 규칙, N은 정답 수(틀린 수 제외)의 개수, N(R)은 그중 규칙 R이 처음 확정한 수의 개수예요.">규칙 R의 비율 &nbsp;{SHARE_F}</Formula> },
        ],
      },
      {
        id: 'top-rules',
        title: '가장 많이 쓰인 규칙',
        blocks: [
          { type: 'figure', wide: true, node: <Bars title="정답 수 가운데 각 규칙이 확정한 비율 (2,568판, 정답 수 55만여 개)" items={bars(0)} note="같은 수를 여러 규칙이 설명하면 목록에서 더 간단한 규칙으로 셌어요." /> },
          { type: 'p', text: '1등과 2등이 수의 **43%**예요. "선 끝에 갈 곳이 하나뿐이면 잇는다"(23.2%)와 "남은 변이 숫자만큼뿐이면 다 긋는다"(19.7%). 여기에 0 둘레와 다 찬 숫자까지 더하면 62%예요. 연쇄(9.4%)와 그 이상(8.1%)을 빼면 **정답 수의 82%가 한 단계짜리 국소 규칙**이었어요. 슬리더링크가 어려워 보이는 건 규칙이 어려워서가 아니라, 그 쉬운 규칙을 **어디에** 쓸지 찾는 게 어려워서예요.' },
          { type: 'p', text: '✕만 따로 보면 0 둘레가 34%, 다 찬 숫자가 29%, 두 선이 만난 점이 16%예요. 선만 따로 보면 선 끝 잇기가 33%, 남은 변 채우기가 28%예요.' },
        ],
      },
      {
        id: 'patterns',
        title: '이럴 땐 이 길밖에 없다: 패턴 도감',
        lead: '그림의 검은 선과 ✕는 이미 그은 것, 파란 선과 빨간 ✕는 그 때문에 확정되는 것이에요. 회색 띠는 판의 가장자리예요.',
        blocks: [
          { type: 'figure', wide: true, node: <Legend items={PATTERN_KEY.ko} /> },
          { type: 'h3', text: '판을 열자마자: 공짜 패턴' },
          { type: 'cards', items: [
            { tag: '판 99%', title: '0 둘레', body: '0은 둘레에 선이 하나도 없다는 뜻이니 네 변 모두 ✕예요. 판마다 평균 6.1개가 있어요. 정답 수의 10.4%, ✕의 34%가 여기서 나와요. 빨리 푸는 사람들의 첫 수 묶음은 거의 다 이거예요.', figure: FIG.zero('0 둘레의 네 변이 ✕') },
            { tag: '판 77%', title: '나란한 3', body: '3 두 개가 붙어 있으면 둘 사이의 변과 양쪽 바깥 변, 세 줄이 모두 선이에요. 가운데를 비우면 두 3이 바깥 여섯 변을 다 써서 두 칸을 감싸는 작은 고리가 닫혀 버리고, 바깥 변을 비우면 가운데 변의 한쪽 끝에 선이 세 개 모여요. 가운데 선의 연장선은 ✕예요.', figure: FIG.adj3('나란한 3: 세 줄의 선과 가운데 연장선의 ✕') },
            { tag: '판 66%', title: '대각선 3', body: '3 두 개가 대각선으로 맞닿아 있으면 각자의 **바깥쪽 모서리 두 변**이 선이에요. 맞닿은 꼭짓점 쪽은 두 3이 나눠 써야 해서, 바깥쪽이 반드시 쓰여요.', figure: FIG.diag3('대각선 3: 바깥 모서리 네 변이 선') },
            { tag: '판 41%', title: '3 옆의 0', body: '0 쪽 변이 ✕이니 3은 나머지 세 변을 다 써요. 그리고 0과 맞닿은 두 꼭짓점에서 선이 0 쪽으로 못 가니 바깥으로 꺾여 나가요. ㄷ자에 다리 두 개가 붙은 모양이에요.', figure: FIG.threeZero('3 옆의 0: ㄷ자와 두 다리') },
          ] },
          { type: 'h3', text: '판의 대부분: 숫자 세기와 점 규칙' },
          { type: 'cards', items: [
            { tag: '19.7%', title: '남은 변이 딱 맞는 숫자', body: '숫자는 둘레 선의 개수예요. 남은 변이 모자란 만큼뿐이면 전부 선이에요. 2에 ✕가 둘이면 나머지 둘이, 3에 ✕가 하나면 나머지 셋이 선이에요.', figure: FIG.need('2에 ✕가 둘이면 나머지 두 변이 선') },
            { tag: '8.7%', title: '다 찬 숫자', body: '이미 숫자만큼 그었으면 나머지는 모두 ✕예요. 1에 선이 하나 생기는 순간 나머지 세 변이 닫혀요. 이 둘을 합치면 정답 수의 28%예요.', figure: FIG.full('1에 선이 하나면 나머지는 ✕') },
            { tag: '23.2%', title: '갈 곳이 하나뿐인 선 끝', body: '고리는 한 점을 지나거나(선 2개) 안 지나요(0개). 그래서 선 끝에서 열린 길이 하나뿐이면 그리로 이어져요. 정답 수의 23%로, 모든 규칙 가운데 1등이에요.', figure: FIG.cont('선 끝에 갈 곳이 하나면 그리로 이어짐') },
            { tag: '5.0%', title: '두 선이 만난 점', body: '같은 이유로, 두 선이 만난 점의 다른 변은 모두 ✕예요. 막다른 점(✕에 둘러싸여 선이 들어갈 수 없는 점, 3.3%)까지 합치면 점 규칙이 정답 수의 32%예요.', figure: FIG.dot2('두 선이 만난 점의 나머지 변은 ✕') },
          ] },
          { type: 'h3', text: '막혔을 때: 꼭짓점 규칙' },
          { type: 'p', text: '아래 네 가지는 자주 쓰이지는 않지만(합쳐서 4%), **오래 멈춘 뒤에 나오는 수**예요. 막혔을 때 찾아볼 곳이라는 뜻이에요.' },
          { type: 'cards', items: [
            { tag: '판 모서리 3: 57%', title: '모서리 3', body: '3의 한 꼭짓점이 바깥으로 막혀 있으면(판의 귀퉁이이거나 바깥 변이 ✕) 그 꼭짓점의 두 변이 모두 선이에요. 3은 그 두 변 중 적어도 하나를 쓰는데, 막힌 점에 선이 하나만 들어오면 나갈 곳이 없으니까요.', figure: FIG.corner3('판 귀퉁이의 3: 바깥 두 변이 선') },
            { tag: '판 모서리 1: 28%', title: '모서리 1', body: '같은 이유로, 막힌 꼭짓점의 1은 그 두 변을 둘 다 못 써요. 하나만 쓰면 막힌 점에서 나갈 곳이 없고, 둘 다 쓰면 1이 아니니까요. 그래서 둘 다 ✕예요. **5초 넘게 멈춘 뒤 나오는 비율이 평소의 5배**로, 가장 오래 생각하게 만드는 규칙이었어요.', figure: FIG.corner1('판 귀퉁이의 1: 바깥 두 변이 ✕') },
            { tag: '1.0%', title: '3으로 들어오는 선', body: '바깥에서 선이 3의 꼭짓점에 닿으면, 그 꼭짓점의 두 변을 둘 다 쓸 수는 없어요(점에 선이 3개). 그러니 3은 **반대편 두 변**을 반드시 써요. 들어온 선은 3 쪽으로 꺾이고, 옆의 다른 길은 ✕예요.', figure: FIG.threeIn('3으로 들어오는 선: 반대편 두 변이 선') },
            { tag: '0.5%', title: '1로 들어오는 선', body: '선이 1의 꼭짓점에 닿았는데 바깥 길이 ✕로 막혔으면, 선은 1의 변으로 꺾일 수밖에 없어요. 1은 거기서 다 차니 **반대편 두 변**은 ✕예요.', figure: FIG.oneIn('1로 들어오는 선: 반대편 두 변이 ✕') },
          ] },
          { type: 'h3', text: '판 전체를 보는 규칙' },
          { type: 'cards', items: [
            { tag: '0.2%', title: '일찍 닫히는 고리', body: '선 조각의 양 끝을 이으면 작은 고리가 닫히는데 판에 다른 선이 남아 있다면, 그 변은 ✕예요. 답은 고리 하나뿐이니까요. 드물지만 5초 넘게 멈춘 뒤에 나오는 비율이 평소의 2.5배예요.', figure: FIG.loop('작은 고리를 닫는 변은 ✕') },
            { tag: '1.0%', title: '짝수 규칙', body: '판을 세로로 한 줄 자르면, 고리는 그 칼선을 **짝수 번** 지나요. 고리 안에서 밖으로 나갔으면 다시 들어와야 하니까요(조르당 곡선 정리). 그래서 한 줄의 가로 변들 중 하나만 남았으면 그 변의 상태가 정해져요.', figure: FIG.parity('한 줄에 선이 하나면 마지막 변도 선') },
          ] },
          { type: 'figure', wide: true, node: <Formula note="h(r,c)는 c번째 열의 r번째 가로 변, x는 선이면 1, 아니면 0이에요. 가로줄의 세로 변들도 마찬가지예요.">{PARITY}</Formula> },
        ],
      },
      {
        id: 'order',
        title: '빨리 푸는 사람의 공략 순서',
        blocks: [
          { type: 'p', text: '11×11 판 기록 2,502판을 풀이 시간으로 줄 세워 빠른 4분의 1(4.4분 이하, 626판)과 느린 4분의 1(10.7분 이상, 626판)을 비교했어요. 각 판의 수를 순서대로 다섯 토막으로 나누고, 토막마다 어떤 종류의 수였는지 봤어요.' },
          { type: 'figure', wide: true, node: <StackedRows title="한 판을 다섯 토막으로 나눴을 때, 토막마다 수의 종류" rows={phaseRows(0)} parts={PARTS(0)} note="빠른 그룹은 첫 토막의 60%가 공짜 패턴이고 틀린 수는 4%예요. 느린 그룹은 첫 토막의 공짜 패턴이 31%, 틀린 수가 17%예요." /> },
          { type: 'table', caption: '빠른 그룹과 느린 그룹 (판별 중앙값)', head: ['', '빠른 1/4', '느린 1/4'], rows: [
            ['풀이 시간', '3.4분', '15.6분'],
            ['놓은 수', '171개', '348개'],
            ['그중 ✕', '55개 · 32%', '73.5개 · 21%'],
            ['정답에 없는 선', '10개', '75.5개'],
            ['5초 넘게 멈춘 횟수', '4번', '27번'],
            ['첫 수까지', '1.8초', '2.9초'],
            ['첫 연쇄 전에 끝낸 공짜 패턴', '65%', '45%'],
          ] },
          { type: 'p', text: '빠른 사람들의 판은 대략 이런 순서로 흘러가요.' },
          { type: 'steps', items: [
            { title: '판 전체를 한 번 훑으며 공짜부터', body: '0 둘레에 ✕, 나란한 3과 대각선 3에 선, 판 귀퉁이의 1과 3. 첫 토막의 60%가 이거예요. 어디서부터 풀지 고민하기 전에, 생각 없이 확정되는 곳을 다 치워 둬요.' },
            { title: '조각 키우기', body: '그어 둔 선의 끝을 따라 "갈 곳이 하나뿐인 길"을 잇고, 숫자가 다 차면 ✕로 닫아요. 둘째·셋째 토막은 숫자 세기와 점 규칙이 절반이 넘어요.' },
            { title: '✕를 아끼지 않기', body: '빠른 그룹은 수의 32%가 ✕예요(느린 그룹 21%). ✕는 다음 수의 재료예요. 점 규칙과 꼭짓점 규칙은 "여기는 막혔다"를 알아야 쓸 수 있어요.' },
            { title: '막히면 꼭짓점과 고리', body: '모서리 1·3, 들어오는 선, 일찍 닫히는 고리는 막혔을 때 찾는 규칙이에요. 연쇄와 짐작은 맨 뒤로 미뤄요. 빠른 그룹에서 "그 이상"은 수의 4.9%, 느린 그룹은 10.8%예요.' },
          ] },
          { type: 'p', text: '아래는 빠른 그룹에 속한 한 판(전체 3분 3초)의 처음 51초예요. 가장 먼저 왼쪽에 대각선으로 이어진 3들의 바깥 변(가장 밝은 선)이 깔리고, 이어서 0 둘레에 ✕를 치며 아래쪽과 오른쪽에서 조각이 자라는 게 보여요.' },
          { type: 'figure', wide: true, node: replay('ko') },
        ],
      },
      {
        id: 'mistakes',
        title: '틀린 선은 어디서 나오나',
        blocks: [
          { type: 'p', text: '정답에 없는 선은 모두 113,614번 그어졌어요(정답 선 387,421번). 같은 숫자 옆이라도 틀리기 쉬운 곳과 아닌 곳이 있어요.' },
          { type: 'figure', wide: true, node: <Formula note="1보다 크면 그 숫자 옆에서 틀린 선이 정답 선보다 잘 나온다는 뜻이에요.">{RISK}</Formula> },
          { type: 'table', caption: '숫자 옆 변의 틀린 선 위험도', head: ['변 옆의 숫자', '틀린 선 중', '정답 선 중', '위험도'], rows: [
            ['1', '18.1%', '11.9%', '1.53'],
            ['2', '44.4%', '37.2%', '1.19'],
            ['숫자 없음', '26.6%', '26.9%', '0.99'],
            ['3', '10.3%', '24.0%', '0.43'],
          ] },
          { type: 'list', items: [
            '**1 옆이 가장 위험해요**(1.5배). 1은 네 변 중 한 변만 쓰니, "여기 한 줄쯤 지나가겠지" 하고 그은 선이 틀리기 쉬워요. 1 옆에서는 선보다 ✕를 먼저 찾으세요.',
            '**3 옆은 안전해요**(0.4배). 네 변 중 세 변이 선이니 아무렇게나 그어도 맞을 확률이 높아요. 그래서 3 근처부터 푸는 게 유리해요.',
            '틀린 선 바로 앞의 정답 수는 56%가 선 끝 잇기나 남은 변 채우기였어요. 조각을 신나게 키우다가 한 칸 더 나가는 실수가 많다는 뜻이에요.',
            '판의 첫 토막(수의 처음 5분의 1)에서는 수의 9.6%가 틀린 수지만, 셋째·넷째 토막에서는 21~23%로 늘어요. 공짜 패턴이 떨어지면 짐작이 시작돼요.',
          ] },
        ],
      },
      {
        id: 'pauses',
        title: '생각하는 시간',
        blocks: [
          { type: 'p', text: '수와 수 사이의 간격은 중앙값이 0.3초(0 둘레)에서 2.5초(모서리 1)까지예요. 그런데 사람은 한참 생각한 뒤에 보이는 길을 빠르게 연달아 긋기 때문에, 간격만으로는 "어려운 수"가 잘 안 보여요. 그래서 반대로, **5초 넘게 멈춘 직후**에 어떤 수가 나오는지 셌어요(38,725번).' },
          { type: 'figure', wide: true, node: <Formula note="1보다 크면 오래 생각한 뒤에 평소보다 자주 나오는 규칙이에요.">{LIFT}</Formula> },
          { type: 'figure', wide: true, node: <Bars title="5초 넘게 멈춘 직후에 나오는 비율 ÷ 평소 비율 (배)" color="#e8b500" items={PAUSE.map(([l, v]) => ({ label: l.split('|')[0], value: v }))} note="막대 끝의 숫자는 배수예요(%가 아니에요). 0 둘레는 멈춘 뒤에 거의 안 나와요(0.2배)." /> },
          { type: 'p', text: '모서리 1(5.0배), 그 이상(2.7배), 일찍 닫히는 고리(2.5배), 모서리 3(2.3배), 1로 들어오는 선(2.2배). 사람들이 막혔다가 찾아내는 수는 대부분 **꼭짓점**과 **고리 전체**에 관한 거예요. 막혔다면 판 귀퉁이와 1·3의 모서리, 그리고 닫힐락 말락 하는 선 조각부터 보세요. 빠른 그룹이 한 판에 5초 넘게 멈추는 횟수는 4번, 느린 그룹은 27번이었어요.' },
        ],
      },
      {
        id: 'limits',
        title: '이 분석의 한계',
        blocks: [
          { type: 'list', items: [
            '**규칙 목록은 일부예요.** 여기 넣은 규칙만으로는 빈 판의 변 절반쯤(중앙값 50.5%)이 정해지고, 판을 끝까지 푸는 경우는 2.7%뿐이에요. 안팎 칠하기, 2에 관한 꼭짓점 규칙 같은 것은 넣지 않았어요. 그래서 "그 이상"에는 그런 규칙과 진짜 짐작이 섞여 있어요.',
            '**사람의 머릿속은 모르니까요.** "그 순간 이 규칙으로 확정됐다"는 건 판의 상태로 본 거예요. 플레이어가 실제로 다른 이유로 그었을 수도 있어요. 안 그린 ✕도 세 가지만 아는 것으로 쳤어요.',
            '**판 단위로 셌어요.** 많이 푼 사람의 판이 더 많이 들어가 있어요. 빠른/느린 그룹도 사람이 아니라 판을 나눈 거예요.',
            '**힌트를 쓴 판(약 40%)은 뺐어요.** 힌트가 칠한 변은 규칙으로 나눌 수 없어서예요. 그래서 이 데이터는 힌트 없이 끝까지 푼 판에 치우쳐 있어요.',
            '**함께 나타날 뿐, 원인은 아닐 수 있어요.** 빠른 사람이 공짜 패턴을 먼저 쓰는 건 분명하지만, 그 순서만 따라 한다고 같은 속도가 나는지는 이 데이터로 알 수 없어요. 다만 손해 볼 일은 없는 순서예요.',
          ] },
        ],
      },
      {
        id: 'summary',
        title: '한 줄씩 정리하면',
        blocks: [
          { type: 'callout', tone: 'tip', title: '데이터가 말하는 슬리더링크 공략', text: '① 판을 열면 0 둘레, 나란한 3, 대각선 3, 귀퉁이의 1과 3부터 다 처리하세요. ② 그다음은 선 끝 잇기와 숫자 세기로 조각을 키우세요. 수의 절반이 이 둘이에요. ③ ✕를 아끼지 마세요. ④ 1 옆에서는 선을 서두르지 마세요. ⑤ 막히면 꼭짓점과 닫힐락 말락 하는 고리를 보세요.' },
          { type: 'p', text: '이 공략을 맵 챌린지에서 직접 시험해 보고, 맞는지 틀린지 댓글로 알려 주세요. 다음 분석에 반영할게요.' },
        ],
      },
    ],
    sources: [
      '분석 스크립트 `scripts/devlog/slither-patterns.ts` (DB를 읽기 전용으로 읽고 집계 숫자만 출력). 2026-12-02 23:35 KST에 실행.',
      '대상: slither_runs의 클리어(새 맵·맵 뺏기·지역대항전) 중 수 기록이 있고 힌트를 쓰지 않은 판. 무효 처리된 기록이 있는 계정, 차단된 계정, 본인 중앙값보다 5배 넘게 빠른 판, 현재 검사(checkRun)로 걸리는 판은 제외. 2,568판, 판 1,478개, 수 681,794개.',
      '판은 `supabase/functions/slither-finish/slitherlink.ts`의 generatePuzzle로 시드에서 다시 만들었어요. 수를 다시 놓은 마지막 판이 정답과 다르면 제외(0판).',
      '복기에 쓴 판: 빠른 4분의 1 가운데 ✕ 15개 이상, 틀린 선 3개 이하인 판의 중앙값. 수(변 번호, 선/✕, 시각)만 남겼어요.',
      '개인을 알아볼 수 있는 정보(이름, 아이디, 판 번호)는 읽지도 싣지도 않았어요.',
    ],
  },
  en: {
    meta: {
      title: 'How to solve Slitherlink faster, from real play data — 2,568 clears, 680,000 moves | Making of',
      description: 'Every move of 2,568 real Slitherlink clears, sorted by the rule that made that edge certain at that moment: how often the 0, adjacent-3, diagonal-3 and corner patterns come up, the order fast solvers attack a board in, and where wrong lines come from — a strategy guide with diagrams and numbers.',
      keywords: ['Slitherlink strategy', 'how to solve Slitherlink', 'Slitherlink patterns', 'Slitherlink tips', "Devil's Plan Slitherlink", 'logic puzzle techniques', 'making of'],
    },
    title: 'How to solve Slitherlink faster, from real play data',
    lead: '2,568 real clears and 680,000 moves, sorted by the rule that forced each one.',
    intro: [
      'Slitherlink guides usually start with "when you see this shape, draw that". How often that shape actually appears, and whether strong solvers really do it first, is rarely measured. PUZZLTHINK keeps every move of every clear with its order and time, so we counted.',
      'The method is simple. Each time a player put down a line or a ✕, we took **the board just before that move** and looked for the rule that made that edge certain. Those 680,000 moves are the material for this note. The short version: over 80% of correct moves are one-step local rules, and the faster the solver, the sooner they clear away everything that is free.',
    ],
    summary: 'A Slitherlink strategy guide from 680,000 classified moves of 2,568 real clears: the common patterns in pictures, the order fast solvers work in, and where wrong lines happen.',
    sections: [
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'p', text: 'The data is clears from the Slitherlink map challenges (new map, take a map) and the Region War. Of 4,442 clears, 4,312 have a move log and 2,596 of those used no hint. We then removed every account with a voided run, any clear more than 5× faster than the same player’s usual time, and any clear today’s checks would flag. That leaves **2,568 clears on 1,478 boards, 681,794 moves** (taken 2026-12-02 23:35 KST).' },
          { type: 'p', text: 'Each board was rebuilt from its seed and the moves were replayed from the start. Every move was then tested against the list below, **simplest first**, and named after the first rule that fits.' },
          { type: 'list', items: [
            '**Free patterns**: certain from the numbers alone — around a 0, two 3s side by side, diagonal 3s, a 3 beside a 0.',
            '**Counting**: a number that already has its lines gets ✕ on the rest; a number with just enough sides left gets all of them.',
            '**Dot rules**: every dot has 0 or 2 lines. Two lines meeting → ✕ the rest; a line end with one way out → continue; a dot you cannot leave → ✕.',
            '**Corner rules**: a corner of a number closed off from outside (corner 1, corner 3), or a line arriving at a corner (a line into a 1 or a 3).',
            '**Loop and parity**: no small loop may close early, and a straight cut crosses the loop an even number of times.',
            'A move only reachable by applying these rules several times in a row is a **chain**; anything else is **beyond these rules** (a rule not listed, global reasoning, or a guess). A line off the loop or a ✕ on it is a **wrong move**.',
          ] },
          { type: 'callout', tone: 'note', title: 'Obvious ✕ count as drawn', text: 'Many players do not draw every ✕. So three kinds count as **known even if undrawn**: the sides of a 0, the free sides of a number that already has its lines, and the free sides of a dot where two lines meet. Any other ✕ counts only if drawn.' },
          { type: 'figure', wide: true, node: <Formula note="R is a rule, N the number of correct moves (wrong ones excluded), N(R) the moves that R was the first to explain.">Share of rule R &nbsp;{SHARE_F}</Formula> },
        ],
      },
      {
        id: 'top-rules',
        title: 'The rules used most',
        blocks: [
          { type: 'figure', wide: true, node: <Bars title="Share of correct moves each rule made certain (2,568 clears, about 550,000 correct moves)" items={bars(1)} note="When several rules explain a move, the simpler one in the list gets it." /> },
          { type: 'p', text: 'The top two account for **43%** of moves: "a line end with one way out continues" (23.2%) and "a number with just enough sides left takes them all" (19.7%). Add the sides of a 0 and satisfied numbers and it is 62%. Leave out chains (9.4%) and beyond (8.1%) and **82% of correct moves are one-step local rules**. Slitherlink looks hard not because the rules are hard, but because finding **where** to apply the easy ones is.' },
          { type: 'p', text: 'Among ✕ alone: around a 0 34%, satisfied numbers 29%, two lines at a dot 16%. Among lines alone: continuing a line end 33%, filling a number 28%.' },
        ],
      },
      {
        id: 'patterns',
        title: 'Only one way to go: the pattern book',
        lead: 'Black lines and ✕ are already drawn; blue lines and red ✕ are what that makes certain. A grey band is the edge of the board.',
        blocks: [
          { type: 'figure', wide: true, node: <Legend items={PATTERN_KEY.en} /> },
          { type: 'h3', text: 'As soon as the board opens: free patterns' },
          { type: 'cards', items: [
            { tag: '99% of boards', title: 'Around a 0', body: 'A 0 has no lines around it, so all four sides are ✕. Boards have 6.1 on average. They give 10.4% of correct moves and 34% of all ✕ — nearly all of a fast solver’s first burst.', figure: FIG.zero('All four sides of a 0 are ✕') },
            { tag: '77% of boards', title: 'Two 3s side by side', body: 'Two touching 3s need the shared side and both outer sides: three parallel lines. Leave the middle out and the two 3s use all six outer sides, closing a tiny loop around the pair; leave an outer side out and three lines meet at one end of the middle side. The middle line’s extensions are ✕.', figure: FIG.adj3('Adjacent 3s: three lines, ✕ on the middle line’s extensions') },
            { tag: '66% of boards', title: 'Diagonal 3s', body: 'Two 3s touching at a corner use their **two outer corner sides** each. At the shared corner they have to split the sides, so the outer ones are always used.', figure: FIG.diag3('Diagonal 3s: the four outer corner sides are lines') },
            { tag: '41% of boards', title: 'A 3 beside a 0', body: 'The side toward the 0 is ✕, so the 3 uses its other three. At the two corners touching the 0 the line cannot go toward the 0, so it bends outward: a U with two legs.', figure: FIG.threeZero('A 3 beside a 0: a U with two legs') },
          ] },
          { type: 'h3', text: 'Most of the board: counting and dot rules' },
          { type: 'cards', items: [
            { tag: '19.7%', title: 'Just enough sides left', body: 'A number counts its lines. When only as many sides are open as it still needs, they are all lines: a 2 with two ✕ takes the other two, a 3 with one ✕ the other three.', figure: FIG.need('A 2 with two ✕: the other two sides are lines') },
            { tag: '8.7%', title: 'A satisfied number', body: 'Once a number has its lines, the rest are ✕. The moment a 1 gets a line, its other three sides close. These two together are 28% of correct moves.', figure: FIG.full('A 1 with a line: the rest are ✕') },
            { tag: '23.2%', title: 'A line end with one way out', body: 'The loop passes a dot (2 lines) or misses it (0). So a line end with only one open way continues there. At 23% of correct moves it is the top rule of all.', figure: FIG.cont('A line end with one way out continues') },
            { tag: '5.0%', title: 'Two lines at a dot', body: 'For the same reason, a dot where two lines meet has ✕ on its other sides. With dead-end dots (✕ all round, so no line can enter, 3.3%) the dot rules make 32% of correct moves.', figure: FIG.dot2('Two lines at a dot: the rest are ✕') },
          ] },
          { type: 'h3', text: 'When you are stuck: corner rules' },
          { type: 'p', text: 'These four are not common (4% together), but they are **what comes after a long pause** — where people look when they are stuck.' },
          { type: 'cards', items: [
            { tag: '3 in a board corner: 57%', title: 'Corner 3', body: 'If a corner of a 3 is closed off from outside (a board corner, or the outside sides are ✕), both sides at that corner are lines. The 3 uses at least one of them, and a line entering a closed dot alone has nowhere to go.', figure: FIG.corner3('A 3 in the board corner: both outer sides are lines') },
            { tag: '1 in a board corner: 28%', title: 'Corner 1', body: 'For the same reason a 1 at a closed corner can use neither side there: one alone dead-ends, both would make it a 2. Both are ✕. It shows up **5× more often than usual right after a pause of 5 s or more** — the rule that makes people think longest.', figure: FIG.corner1('A 1 in the board corner: both outer sides are ✕') },
            { tag: '1.0%', title: 'A line into a 3', body: 'When a line from outside reaches a corner of a 3, the 3 cannot use both sides at that corner (3 lines at one dot). So it must use **the two far sides**. The incoming line turns into the 3 and its other way is ✕.', figure: FIG.threeIn('A line into a 3: the two far sides are lines') },
            { tag: '0.5%', title: 'A line into a 1', body: 'When a line reaches a corner of a 1 and its outside way is ✕, it has to turn along the 1. That fills the 1, so **the two far sides** are ✕.', figure: FIG.oneIn('A line into a 1: the two far sides are ✕') },
          ] },
          { type: 'h3', text: 'Rules about the whole board' },
          { type: 'cards', items: [
            { tag: '0.2%', title: 'A loop that would close early', body: 'If joining the two ends of a fragment would close a small loop while other lines remain on the board, that side is ✕: the answer is one loop. Rare, but 2.5× more common than usual right after a long pause.', figure: FIG.loop('The side that would close a small loop is ✕') },
            { tag: '1.0%', title: 'Parity', body: 'Cut the board along one column and the loop crosses the cut an **even** number of times: whatever goes out must come back in (the Jordan curve theorem). So when only one horizontal side in a column is undecided, its state is fixed.', figure: FIG.parity('One line in the column so far: the last side is a line') },
          ] },
          { type: 'figure', wide: true, node: <Formula note="h(r,c) is the r-th horizontal side in column c; x is 1 for a line, 0 otherwise. The same holds for the vertical sides along a row.">{PARITY}</Formula> },
        ],
      },
      {
        id: 'order',
        title: 'How fast solvers work through a board',
        blocks: [
          { type: 'p', text: 'We ranked the 2,502 clears of 11×11 boards by time and compared the fastest quarter (4.4 min or less, 626 clears) with the slowest (10.7 min or more, 626 clears). Each clear’s moves were cut into five equal slices in order, and we looked at what kind of moves each slice held.' },
          { type: 'figure', wide: true, node: <StackedRows title="Kinds of move in each fifth of a clear" rows={phaseRows(1)} parts={PARTS(1)} note="Fast solvers: 60% of the first fifth is free patterns and 4% is wrong. Slow solvers: 31% free patterns and 17% wrong." /> },
          { type: 'table', caption: 'Fast and slow quarters (median per clear)', head: ['', 'Fast 1/4', 'Slow 1/4'], rows: [
            ['Solve time', '3.4 min', '15.6 min'],
            ['Moves', '171', '348'],
            ['…of them ✕', '55 (32%)', '73.5 (21%)'],
            ['Lines not in the answer', '10', '75.5'],
            ['Pauses over 5 s', '4', '27'],
            ['Time to the first move', '1.8 s', '2.9 s'],
            ['Free patterns done before the first chain', '65%', '45%'],
          ] },
          { type: 'p', text: 'A fast clear tends to go like this.' },
          { type: 'steps', items: [
            { title: 'Sweep the board for free moves', body: '✕ around every 0, lines for adjacent and diagonal 3s, 1s and 3s in the board corners. That is 60% of the first fifth. Before deciding where to start thinking, they clear away everything that needs no thought.' },
            { title: 'Grow the fragments', body: 'Follow line ends where there is only one way to go, and close numbers with ✕ once they are full. Counting and dot rules make up over half of the second and third fifths.' },
            { title: 'Spend ✕ freely', body: '32% of fast solvers’ moves are ✕ (21% for slow ones). ✕ are what the next move is built from: dot and corner rules need to know where the way is closed.' },
            { title: 'Stuck? Corners and the loop', body: 'Corner 1 and 3, lines arriving at a number and early loops are the rules people find when stuck. Chains and guesses come last: "beyond these rules" is 4.9% of a fast solver’s moves and 10.8% of a slow solver’s.' },
          ] },
          { type: 'p', text: 'Below are the first 51 seconds of one clear from the fast quarter (3 min 3 s in all). First come the outer sides of the diagonal run of 3s on the left (the lightest lines), then ✕ around the 0s, and fragments grow along the bottom and on the right.' },
          { type: 'figure', wide: true, node: replay('en') },
        ],
      },
      {
        id: 'mistakes',
        title: 'Where wrong lines come from',
        blocks: [
          { type: 'p', text: 'Lines that are not in the answer were drawn 113,614 times (against 387,421 correct lines). Some numbers invite them more than others.' },
          { type: 'figure', wide: true, node: <Formula note="Above 1 means wrong lines are more common beside that number than correct ones.">{RISK_EN}</Formula> },
          { type: 'table', caption: 'Wrong-line risk by the number beside the side', head: ['Number beside', 'Of wrong lines', 'Of correct lines', 'Risk'], rows: [
            ['1', '18.1%', '11.9%', '1.53'],
            ['2', '44.4%', '37.2%', '1.19'],
            ['None', '26.6%', '26.9%', '0.99'],
            ['3', '10.3%', '24.0%', '0.43'],
          ] },
          { type: 'list', items: [
            '**Beside a 1 is riskiest** (1.5×). A 1 uses one side of four, so a "surely the loop passes here" line is easily wrong. Look for ✕ around a 1 before lines.',
            '**Beside a 3 is safe** (0.4×). Three of four sides are lines, so even a hasty line is probably right — one more reason to start near 3s.',
            '56% of wrong lines came right after continuing a line end or filling a number: growing a fragment one step too far.',
            'In the first fifth of a clear 9.6% of moves are wrong; in the third and fourth fifths it is 21–23%. When the free patterns run out, the guessing starts.',
          ] },
        ],
      },
      {
        id: 'pauses',
        title: 'Thinking time',
        blocks: [
          { type: 'p', text: 'The median gap between moves runs from 0.3 s (around a 0) to 2.5 s (corner 1). But people think for a while and then draw what they found in a quick run, so gaps alone hide the hard moves. So we turned it round and counted which move comes **right after a pause of over 5 s** (38,725 pauses).' },
          { type: 'figure', wide: true, node: <Formula note="Above 1: a rule that turns up after long thinking more often than usual.">{LIFT_EN}</Formula> },
          { type: 'figure', wide: true, node: <Bars title="Share right after a pause over 5 s ÷ usual share (×)" color="#e8b500" items={PAUSE.map(([l, v]) => ({ label: l.split('|')[1], value: v }))} note="The figures are multiples, not %. Around a 0 hardly ever follows a pause (0.2×)." /> },
          { type: 'p', text: 'Corner 1 (5.0×), beyond these rules (2.7×), early loops (2.5×), corner 3 (2.3×), a line into a 1 (2.2×). What people find after being stuck is mostly about **corners** and **the loop as a whole**. If you are stuck, look at the board’s corners, the corners of 1s and 3s, and fragments that are close to closing. Fast solvers pause over 5 s 4 times a clear; slow solvers 27 times.' },
        ],
      },
      {
        id: 'limits',
        title: 'Limits of this analysis',
        blocks: [
          { type: 'list', items: [
            '**The rule list is partial.** On their own these rules settle about half of an empty board’s sides (median 50.5%) and finish only 2.7% of boards. Inside/outside colouring and corner rules for 2s are not in it, so "beyond these rules" mixes such rules with real guesses.',
            '**We cannot see inside heads.** "This rule made it certain" is read off the board state; a player may have drawn it for another reason. Only three kinds of undrawn ✕ are assumed known.',
            '**Counted per clear.** People who play a lot weigh more, and the fast/slow groups split clears, not people.',
            '**Clears with a hint (about 40%) are left out**, because hinted sides cannot be put down to a rule. The data leans toward clears finished unaided.',
            '**Together is not because.** Fast solvers clearly use free patterns first, but this data cannot say that copying the order makes you as fast. It is an order that costs nothing, though.',
          ] },
        ],
      },
      {
        id: 'summary',
        title: 'In one line each',
        blocks: [
          { type: 'callout', tone: 'tip', title: 'Slitherlink strategy, according to the data', text: '① When the board opens, do every 0, adjacent and diagonal 3s, and the 1s and 3s in the board corners. ② Then grow fragments by continuing line ends and counting; that is half of all moves. ③ Spend ✕ freely. ④ Don’t rush lines beside a 1. ⑤ Stuck? Look at corners and almost-closed loops.' },
          { type: 'p', text: 'Try it in the map challenge and tell us in the comments whether it holds up. It will feed the next analysis.' },
        ],
      },
    ],
    sources: [
      'Analysis script `scripts/devlog/slither-patterns.ts` (reads the DB read-only and prints aggregates only), run 2026-12-02 23:35 KST.',
      'Scope: slither_runs clears (new map, take a map, Region War) with a move log and no hint. Excluded: accounts with a voided run, held accounts, clears over 5× faster than the player’s own median, and clears today’s check (checkRun) would flag. 2,568 clears, 1,478 boards, 681,794 moves.',
      'Boards rebuilt from their seeds with generatePuzzle in `supabase/functions/slither-finish/slitherlink.ts`; a replay whose final board was not the answer would be dropped (none were).',
      'Replay: the median clear among the fastest quarter with 15+ ✕ and at most 3 wrong lines; moves (edge, line/✕, time) only.',
      'Nothing that identifies a person (name, id, board number) was read or published.',
    ],
  },
};

export default article;
