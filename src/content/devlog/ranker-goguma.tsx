// 고수들의 비법: 고구마말랭이님의 스타배틀 (10×10, 별 하나씩). Aggregates of the player's own clears and of a sample of
// other players' clears (2026-12-20). Built around 결정적 장면: moments from the player's real clears, each checked with a
// rule-by-rule solver over the site's own Star Battle rules (src/lib/starbattle.ts): which is the simplest rule that
// forces the move, and honestly where a longer path of simpler rules also gets there. Challenge maps are live, so every
// board shown is a 6×6 crop of what was on the board at that moment (with the board's own column letters and row
// numbers), never a whole map; drills are small practice fragments built for the pattern. Inferences are marked.
import type { DevlogArticle } from './types';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import type { GridCell, GridData } from '@/components/devlog/boards';
import { type Loc, baseSources, closing, momentSection, versus, weekly } from './masters-kit';

const P = {
  clears: 1517, med: 44, best: 17, others: 71, first10: 143, last10: 38, q1: 34, q3: 62,
  weeks: [55, 45, 37, 35], weekClears: [448, 578, 162, 329],
  firstMove: 1.8, gap: 0.13, burst: 74, pauses: 1, pauseEarly: 25, wrong: 0, erase: 1, starsEarly: 30, dotsBefore: 20, rankFirst: 0.36, rankLast: 0.58,
};
const S = { firstMove: 2.4, gap: 0.18, burst: 60, pauses: 2, pauseEarly: 40, wrong: 1, erase: 2, starsEarly: 20, dotsBefore: 21, rankFirst: 0.36, rankLast: 0.61 };
const sec = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };

// 「빠른 이유」: 300 of the player's clears and 300 sample clears, spread evenly over the records, every move put through the
// same solver. [player, sample]; times in seconds.
const T = {
  boards: 300,
  startConfined: [57, 55], movesToStar: [17, 18], firstStar: [5.6, 8.9],
  thinkConfined: [0.65, 1.0], thinkTouch: [0.73, 1.14], thinkCount: [0.69, 0.8], afterStar: [0.4, 0.63],
  lastCellStars: [67, 50], longPauses: [2, 5], longCount: [37, 28],
};

// ── Board crops and practice fragments ───────────────────────────────────────────────────────────────────────────────
const mark = (ch: string): GridCell => (ch === 'x' ? { k: 'cross' } : ch === '*' ? { k: 'star' } : null);
/** A grid from strings: `regions` one letter per cell (a letter is a region), each frame '.' empty, 'x' ✕, '*' star. */
function grid(regions: readonly string[], frames: readonly (readonly string[])[], cols?: string, rows?: readonly string[]): GridData {
  const ids = new Map<string, number>();
  const reg = regions.join('').split('').map((ch) => { if (!ids.has(ch)) ids.set(ch, ids.size); return ids.get(ch)!; });
  return { rows: regions.length, cols: regions[0].length, regions: reg, colLabels: cols?.split(''), rowLabels: rows, frames: frames.map((f) => ({ cells: f.join('').split('').map(mark) })) };
}
const COLS = 'ABCDEFGHIJ';
/** Cells by their board names ('H1') → [row, col] inside the grid. */
const at = (d: GridData) => (...names: string[]) => names.map((n) => [(d.rowLabels ?? COLS.split('').map((_, i) => String(i + 1))).indexOf(n.slice(1)), (d.colLabels ?? COLS.split('')).indexOf(n[0])] as const);
const ROWS_1_6 = ['1', '2', '3', '4', '5', '6'];

// 장면 1–2: one board's opening, columns E–J × rows 1–6. Frames: just before H1–J1 (2.56 s) · after row 3 (3.67 s) ·
// after the first star J4 (4.66 s).
const OPEN = grid(['aaabbb', 'cbbbbb', 'dddbbe', 'ffdeee', 'fddggg', 'ffdddg'], [
  ['......', '.xxxxx', '......', '......', '......', '......'],
  ['...xxx', '.xxxxx', 'xxx..x', '......', '......', '......'],
  ['...xxx', '.xxxxx', 'xxx..x', '...xx*', '......', '......'],
], 'EFGHIJ', ROWS_1_6);
// 장면 3: another board, columns E–J × rows 5–10, just before I7·J7 (5.91 s) and after I8·J8 (6.21 s).
const PAIR = grid(['aaaaaa', 'aabbba', 'ccbdba', 'ecddbe', 'eebbbe', 'feeeee'], [
  ['......', '......', '..x...', 'x.....', 'xxxxxx', '......'],
  ['......', '......', '..x.xx', 'x...xx', 'xxxxxx', '......'],
], 'EFGHIJ', ['5', '6', '7', '8', '9', '10']);
// 장면 4: a third board, columns E–J × rows 1–6, just before the 9.2 s pause ended (21.8 s) and after the star F4 (23.3 s).
const STUCK = grid(['abbbcc', 'accccc', 'accccc', 'ddcccc', 'dddccc', 'edfffc'], [
  ['x...xx', '.xx...', '.x....', 'x.....', 'x.....', 'x.....'],
  ['x...xx', '.xx...', '.x....', 'x*xxxx', 'x..xxx', 'x....x'],
], 'EFGHIJ', ROWS_1_6);
// Drills (checked by brute force over every star placement: see the private notes).
const D1 = grid(['UUUUUU', 'UXXXXV', 'WWWWWV', 'WWWWVV'], [['......', '......', '......', '......']]);
const D2 = grid(['ZZZZZ', 'QQXXY', 'QQYYY', 'QQQQQ'], [['.....', '....x', '.....', '.....']]);
const D4 = grid(['PPPQQQ', 'PPPQQQ', 'RRRQQT', 'RSSSQT'], [['x..x..', 'x.x..x', '......', '......']]);

const g = (data: GridData) => ({ kind: 'grid' as const, data });
const lab = (d: GridData, pairs: [string, string][]) => pairs.map(([cell, text]) => ({ cell: at(d)(cell)[0], text }));

// 1. A region inside one row (E1·F1·G1) → H1·I1·J1; then the big region left with H3·I3 → the rest of row 3.
const rowMoment = (loc: Loc) => {
  const c = at(OPEN);
  return (
    <KeyMoment locale={loc} spec={g(OPEN)} before={0} after={1}
      hlBefore={{ cells: c('E1', 'F1', 'G1'), move: c('H1', 'I1', 'J1') }}
      hlAfter={{ cells: c('H3', 'I3'), move: c('E3', 'F3', 'G3', 'J3') }}
      caption={loc === 'ko'
        ? ['E1·F1·G1 세 칸이 한 구역이에요. 이 구역은 1행 안에만 있어요. 2행의 F2~J2는 이미 ✕예요.', 'H1~J1에 ✕. 그러자 오른쪽 위 큰 구역에 남은 칸이 H3·I3 둘, 둘 다 3행이라 3행의 나머지도 ✕예요.']
        : ['E1, F1 and G1 make one region, and it lies entirely in row 1. F2–J2 in row 2 are already ✕.', 'H1–J1 get ✕. Now the big top-right region has only H3 and I3 left, both in row 3, so the rest of row 3 goes too.']} />
  );
};
const rowDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={g(D1)} idx={0}
      hl={{ labels: lab(D1, [['F2', 'A'], ['C1', 'B'], ['D3', 'C']]) }}
      question={ko ? '판의 일부를 떼어 낸 연습 판이에요. 2행의 B2~E2가 한 구역이고, 이 구역은 그림 안에서 끝나요. 확실히 ✕인 칸은?' : 'A practice piece cut from a board. B2–E2 in row 2 form one region, and it ends inside the picture. Which cell is surely ✕?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'F2', why: '네 칸짜리 구역의 별은 어디에 가든 2행에 있어요. 2행의 별은 하나뿐이니 F2(그리고 A2)에는 별이 못 와요. 장면 1과 같은 모양이에요.' },
        { label: 'B', correct: false, text: 'C1', why: 'C1은 B2·C2·D2와는 닿지만 E2와는 안 닿아요. 구역의 별이 E2에 가면 C1에 별이 올 수 있어요.' },
        { label: 'C', correct: false, text: 'D3', why: 'D3은 B2와 닿지 않아요. 구역의 별이 B2에 가면 D3에 별이 올 수 있어요.' },
      ] : [
        { label: 'A', correct: true, text: 'F2', why: 'Wherever the four-cell region puts its star, it is in row 2. Row 2 holds one star, so F2 (and A2) can\'t have one. The same shape as moment 1.' },
        { label: 'B', correct: false, text: 'C1', why: 'C1 touches B2, C2 and D2 but not E2. If the region\'s star goes on E2, C1 can still hold a star.' },
        { label: 'C', correct: false, text: 'D3', why: 'D3 doesn\'t touch B2. If the region\'s star goes on B2, D3 can still hold a star.' },
      ]} />
  );
};

// 2. Row 3 down to H3·I3 → H4·I4 (they touch both) → the small region J3·H4·I4·J4 has only J4: the first star.
const touchMoment = (loc: Loc) => {
  const c = at(OPEN);
  return (
    <KeyMoment locale={loc} spec={g(OPEN)} before={1} after={2}
      hlBefore={{ cells: c('H3', 'I3'), move: c('H4', 'I4', 'J4') }}
      hlAfter={{ cells: c('J4') }}
      caption={loc === 'ko'
        ? ['3행에 남은 칸은 H3·I3 둘뿐이에요. 그 아래 J3·H4·I4·J4가 작은 구역이에요(J3은 ✕).', 'H4·I4에 ✕, 이어서 J4에 별. 이 판의 첫 별이에요.']
        : ['Row 3 has only H3 and I3 left. Below them, J3, H4, I4 and J4 form a small region (J3 is ✕).', '✕ on H4 and I4, then a star on J4: the board\'s first star.']} />
  );
};
const touchDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={g(D2)} idx={0}
      hl={{ labels: lab(D2, [['C3', 'A'], ['D3', 'B'], ['E3', 'C']]) }}
      question={ko ? '판의 일부를 떼어 낸 연습 판이에요. C2·D2가 두 칸짜리 구역, 그 옆 E2·C3·D3·E3이 또 한 구역이에요(E2는 ✕). 두 번째 구역의 별은 어디에?' : 'A practice piece cut from a board. C2 and D2 are a two-cell region; E2, C3, D3 and E3 are another (E2 is ✕). Where does the second region\'s star go?'}
      choices={ko ? [
        { label: 'A', correct: false, text: 'C3', why: 'C3은 C2·D2 둘 다와 닿아요. 두 칸짜리 구역의 별이 어디에 가든 C3과 붙어요. 그래서 C3은 ✕예요.' },
        { label: 'B', correct: false, text: 'D3', why: 'D3도 C2·D2 둘 다와 닿아서 ✕예요.' },
        { label: 'C', correct: true, text: 'E3', why: '두 칸짜리 구역(C2·D2) 둘 다에 닿는 C3·D3을 지우면, 이 구역에 남은 칸은 E3 하나예요. 장면 2와 같은 순서예요.' },
      ] : [
        { label: 'A', correct: false, text: 'C3', why: 'C3 touches both C2 and D2. Wherever the two-cell region\'s star goes, it touches C3. So C3 is ✕.' },
        { label: 'B', correct: false, text: 'D3', why: 'D3 touches both C2 and D2 too, so it is ✕.' },
        { label: 'C', correct: true, text: 'E3', why: 'Cross out C3 and D3, which touch both cells of the C2·D2 region, and E3 is the only cell left in this region. The same order as moment 2.' },
      ]} />
  );
};

// 3. Two regions (E7·F7·F8 and H7·G8·H8) inside rows 7–8 → I7·J7·I8·J8.
const pairMoment = (loc: Loc) => {
  const c = at(PAIR);
  return (
    <KeyMoment locale={loc} spec={g(PAIR)} before={0} after={1}
      hlBefore={{ cells: c('E7', 'F7', 'F8', 'H7', 'G8', 'H8'), move: c('I7', 'J7', 'I8', 'J8') }}
      hlAfter={{ cells: c('E7', 'F7', 'F8', 'H7', 'G8', 'H8') }}
      caption={loc === 'ko'
        ? ['작은 구역 두 개(E7·F7·F8, H7·G8·H8)가 모두 7·8행 안에 있어요. 7·8행의 왼쪽(A~D열, 그림 밖)은 이미 ✕예요.', 'I7·J7·I8·J8에 ✕. 0.3초 동안 네 칸을 지웠어요.']
        : ['Two small regions (E7·F7·F8 and H7·G8·H8) lie entirely in rows 7–8. The left part of rows 7–8 (columns A–D, outside the picture) is already ✕.', '✕ on I7, J7, I8 and J8: four cells in 0.3 s.']} />
  );
};

// 4. Rows 2–3 hold only two regions (E2·E3 and the big one) → the big region's cells below row 3 → F4 is row 4's last cell.
const stuckMoment = (loc: Loc) => {
  const c = at(STUCK);
  return (
    <KeyMoment locale={loc} spec={g(STUCK)} before={0} after={1}
      hlBefore={{ cells: c('E2', 'E3', 'H2', 'I2', 'J2', 'G3', 'H3', 'I3', 'J3'), move: c('G4', 'H4', 'I4', 'J4', 'H5', 'I5', 'J5', 'J6') }}
      hlAfter={{ cells: c('F4') }}
      caption={loc === 'ko'
        ? ['2·3행에 남은 칸은 E2·E3(작은 구역)과 오른쪽 큰 구역의 칸뿐이에요. 2·3행 왼쪽(A~D열, 그림 밖)은 이미 ✕예요.', '큰 구역이 4행 아래로 뻗은 여덟 칸에 ✕. 4행에 남은 F4에 별.']
        : ['Rows 2–3 have only E2·E3 (a small region) and cells of the big region on the right left. The left part of rows 2–3 (columns A–D, outside the picture) is already ✕.', '✕ on the eight cells where the big region reaches below row 3, then a star on F4, the last cell of row 4.']} />
  );
};
const stuckDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={g(D4)} idx={0}
      hl={{ labels: lab(D4, [['E3', 'A'], ['B3', 'B'], ['C1', 'C']]) }}
      question={ko ? '6칸 너비 연습 판의 위 네 줄이에요(가로줄은 끝에서 끝까지 다 보여요). 1·2행에 남은 칸은 두 구역 것뿐이에요. 확실히 ✕인 칸은?' : 'The top four rows of a practice board six cells wide (each row is shown end to end). Rows 1–2 have cells of only two regions left. Which cell is surely ✕?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'E3', why: '1·2행의 별 두 개는 1·2행에 칸이 남은 두 구역이 하나씩 가져요. 그러니 오른쪽 구역의 별은 1·2행에 있고, 이 구역이 아래로 뻗은 D3·E3·E4는 모두 ✕예요. 장면 4와 같은 세기예요.' },
        { label: 'B', correct: false, text: 'B3', why: 'B3은 1·2행 구역과 상관없는 구역이에요. 아직 별이 올 수 있어요.' },
        { label: 'C', correct: false, text: 'C1', why: 'C1은 왼쪽 구역의 후보예요. 왼쪽 구역의 별은 B1·C1·B2 중 하나라 아직 몰라요.' },
      ] : [
        { label: 'A', correct: true, text: 'E3', why: 'The two stars of rows 1–2 go one each to the two regions with cells left there. So the right region\'s star is in rows 1–2, and its cells further down (D3, E3, E4) are all ✕. The same count as moment 4.' },
        { label: 'B', correct: false, text: 'B3', why: 'B3 belongs to a region that has nothing in rows 1–2. It can still hold a star.' },
        { label: 'C', correct: false, text: 'C1', why: 'C1 is one of the left region\'s spots: its star is on B1, C1 or B2, not settled yet.' },
      ]} />
  );
};

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const two = (a: number[], f: (x: number) => string) => ko ? `${f(a[0])}(표본 ${f(a[1])})` : `${f(a[0])} (sample ${f(a[1])})`;
  const s = (x: number) => (ko ? `${x}초` : `${x} s`);
  const pc = (x: number) => `${x}%`;
  return {
    meta: {
      title: ko ? '고구마말랭이님의 스타배틀 공략법 — 한 줄에 갇힌 구역, 두 칸에 닿는 칸, 두 줄 세기: 결정적 장면 4개 | 고수들의 비법' : "고구마말랭이's Star Battle playbook: regions stuck in a row, cells touching both, counting two rows, four key moments | Masters' secrets",
      description: ko
        ? `스타배틀 1위 고구마말랭이님(클리어 ${P.clears.toLocaleString('en-US')}판)의 실제 판에서 고른 결정적 장면 4개. 한 줄에 갇힌 구역, 두 칸에 모두 닿는 칸, 두 구역·두 줄, 막혔을 때의 세기를 판 그림과 풀이 규칙으로 짚고, 따라 해 보는 연습 판을 붙였어요.`
        : `Four key moments from real boards of 고구마말랭이, #1 in Star Battle with ${P.clears.toLocaleString('en-US')} clears: a region stuck in one row, cells touching both of two, two regions in two rows and counting when stuck, with the board, the rule behind each move and practice boards.`,
      keywords: ko ? ['스타배틀 공략', '스타배틀 잘하는 법', '스타배틀 빨리 푸는 법', '스타 배틀 퍼즐', '한 줄에 갇힌 구역', '고구마말랭이', '고수들의 비법'] : ['Star Battle strategy', 'how to solve Star Battle fast', 'Two Not Touch tips', 'PUZZLTHINK'],
    },
    title: ko ? '고구마말랭이님의 스타배틀 공략법' : "고구마말랭이's Star Battle playbook",
    lead: ko ? '한 줄에 갇힌 구역은 줄을 지우고, 두 칸만 남으면 둘 다에 닿는 칸을 지우고, 막히면 세요.' : 'A region stuck in a row clears the row; two cells left clear what touches both; stuck, you count.',
    intro: ko ? [
      `고구마말랭이님은 스타배틀 순위 **1위**예요. 클리어가 **${P.clears.toLocaleString('en-US')}판**이고, 기록이 있는 25일 동안 하루 평균 60판쯤 풀었어요. 중앙값은 ${sec(P.med, 'ko')}로 다른 플레이어 표본(${sec(P.others, 'ko')})보다 27초 빠르고, 가장 빠른 판은 ${sec(P.best, 'ko')}예요.`,
      `처음 10판의 중앙값은 ${sec(P.first10, 'ko')}였고, 마지막 10판은 **${sec(P.last10, 'ko')}**예요. 기록으로 보면 쓰는 규칙은 다른 사람들과 같아요. 다른 건 같은 규칙을 더 짧게 생각하고 둔다는 거예요. 이 글은 실제 판에서 고른 **결정적 장면 네 개**로, 그 수가 왜 정답인지와 무엇을 보고 정했는지를 짚어요.`,
    ] : [
      `고구마말랭이 is **#1** on the Star Battle ranking with **${P.clears.toLocaleString('en-US')} clears**, about 60 a day over the 25 days they played. Their median is ${sec(P.med, 'en')}, 27 s faster than the other players' sample (${sec(P.others, 'en')}); their best is ${sec(P.best, 'en')}.`,
      `Their first ten clears had a median of ${sec(P.first10, 'en')}, the last ten **${sec(P.last10, 'en')}**. Going by the record, the rules they use are everyone's rules; what differs is how little they think before using them. This post walks through **four key moments** from real boards: why each move was right and what it was read from.`,
    ],
    summary: ko ? `1위, ${P.clears.toLocaleString('en-US')}판. 처음 10판 ${sec(P.first10, 'ko')} → 마지막 10판 ${sec(P.last10, 'ko')}. 결정적 장면 4개와 연습 판 3개.` : `#1 with ${P.clears.toLocaleString('en-US')} clears: ${sec(P.first10, 'en')} → ${sec(P.last10, 'en')}. Four key moments and three practice boards.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '클리어 시간 (중앙값)' : 'Clear time (median)', me: sec(P.med, loc), all: sec(P.others, loc) },
            { label: ko ? '수와 수 사이 (중앙값)' : 'Gap between moves (median)', me: `${P.gap}${ko ? '초' : ' s'}`, all: `${S.gap}${ko ? '초' : ' s'}` },
            { label: ko ? '판의 앞 절반에 둔 별' : 'Stars placed in the first half', me: `${P.starsEarly}%`, all: `${S.starsEarly}%` },
            { label: ko ? '정답이 아닌 칸에 둔 별 (한 판)' : 'Stars on a wrong cell (per board)', me: String(P.wrong), all: String(S.wrong) },
          ], ko ? ['고구마말랭이님', '표본'] : ['this player', 'sample']) },
          { type: 'p', text: ko ? '스타배틀 챌린지는 10×10 판에 가로줄·세로줄·구역마다 별이 하나씩, 별끼리는 대각선으로도 닿으면 안 돼요(게임에서는 별 대신 바둑알 캐릭터를 놓아요). 별이 못 오는 칸은 ✕로 지워요. "표본"은 다른 플레이어들의 같은 크기 클리어 2,500판이에요.' : 'The Star Battle challenge is 10×10 with one star per row, column and region, and stars may not touch, even diagonally (the game draws a stone character instead of a star). Cells that can\'t hold a star get a ✕. "Sample" is 2,500 clears by other players on the same board size.' },
          { type: 'p', text: ko ? '아래 장면의 판은 모두 지금도 주인이 있는 맵이라, 판의 일부(6×6)만 잘라 그 순간 놓여 있던 것만 보여요. 칸 이름은 원래 판의 것(열 A~J, 행 1~10)이에요.' : 'Every board below is a map that is still in play, so each picture is a 6×6 crop showing only what was on the board at that moment. Cell names are the full board\'s (columns A–J, rows 1–10).' },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-row', title: '구역이 한 줄에 갇히면, 그 줄의 나머지는 ✕', lead: '판을 연 지 2.6초. 세 칸짜리 구역 하나가 1행을, 이어서 3행을 정리했어요.',
        situation: [
          '10×10 챌린지 한 판의 시작이에요. 첫 수는 1.05초, 1행 왼쪽 A1~D1의 ✕였어요. 1행 가운데 E1·F1·G1이 한 구역인데, 이 구역은 1행 밖으로 안 나가거든요.',
          '그 바람에 A1~D1을 품은 왼쪽 구역은 2행에만 칸이 남아서, 2행의 나머지(F2~J2 등)도 2.2초에 지웠어요. 이 그림은 그다음, 2.56초의 수예요.',
        ],
        figure: rowMoment('ko'),
        caption: '판의 일부(E~J열, 1~6행)를 잘라 보여요. "둔 뒤"는 3행까지 정리된 3.7초의 판이에요.',
        why: [
          'E1·F1·G1 세 칸이 한 구역이에요(파란 칸). 이 구역의 별은 셋 중 어디에 놓이든 1행에 있어요.',
          '1행에는 별이 하나뿐이에요. 그 하나를 이 구역이 가져가니, 1행의 다른 칸 H1·I1·J1에는 별이 올 수 없어요.',
          '0.4초 뒤에도 같은 규칙이에요. H1~J1과 F2~J2가 ✕가 되자 오른쪽 위 큰 구역에 남은 칸이 H3·I3 둘뿐이고, 둘 다 3행이에요. 그래서 3행의 나머지(E3·F3·G3·J3과 그림 밖의 A3~D3)도 ✕예요.',
        ],
        engine: '사이트의 스타배틀 규칙(starbattle.ts)으로 판을 다시 세우고, 쉬운 규칙부터 차례로 써 보는 풀이기로 확인했어요. H1·I1·J1은 "줄·구역에 하나"나 "별 둘레 8칸" 같은 기본 규칙으로는 안 지워지고, "한 줄에 갇힌 구역" 한 번으로 지워져요. 3행의 여덟 칸도 같은 규칙 한 번이에요. 두 묶음 모두 정답과 맞아요.',
        pattern: { see: '한 구역의 남은 칸이 모두 한 가로줄(또는 세로줄) 안', act: '그 줄의 다른 칸을 드래그로 한 번에 ✕' },
        drill: rowDrill('ko'),
      } : {
        id: 'moment-row', title: 'A region stuck in one row: the rest of the row is ✕', lead: '2.6 s into the board. One three-cell region cleared row 1, and then row 3.',
        situation: [
          'The start of a 10×10 challenge board. The first move, at 1.05 s, crossed A1–D1 on the left of row 1: E1, F1 and G1 in the middle of row 1 are one region, and that region never leaves row 1.',
          'That left the region holding A1–D1 with cells in row 2 only, so the rest of row 2 (F2–J2 and more) went at 2.2 s. The picture shows the next move, at 2.56 s.',
        ],
        figure: rowMoment('en'),
        caption: 'A crop of the board (columns E–J, rows 1–6). "After" is the board at 3.7 s, with row 3 cleared too.',
        why: [
          'E1, F1 and G1 are one region (blue cells). Whichever of the three holds its star, the star is in row 1.',
          'Row 1 holds one star. This region takes it, so H1, I1 and J1 can\'t hold one.',
          'The same rule fires again 0.4 s later. With H1–J1 and F2–J2 crossed, the big top-right region has only H3 and I3 left, both in row 3. So the rest of row 3 (E3, F3, G3, J3, and A3–D3 outside the picture) is ✕.',
        ],
        engine: 'Checked by rebuilding the board with the site\'s Star Battle rules (starbattle.ts) and a solver that tries the simplest rules first. H1, I1 and J1 don\'t follow from the basic rules ("one per row and region", "the eight cells around a star"); they follow from one use of "a region stuck in a row". The eight cells of row 3 take one more use of the same rule. Both batches match the answer.',
        pattern: { see: 'A region whose cells left are all in one row (or column)', act: 'Drag ✕ over the rest of that line in one go' },
        drill: rowDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-two-cells', title: '두 칸만 남으면, 두 칸에 모두 닿는 칸은 ✕', lead: '같은 판 4.2초. ✕ 두 개를 치자 이웃 구역의 별 자리가 하나만 남았어요. 이 판의 첫 별이에요.',
        situation: [
          '장면 1 바로 뒤예요. 3행에 남은 칸은 H3·I3 둘뿐이에요. 이 두 칸은 오른쪽 위 큰 구역의 마지막 두 칸이기도 해요.',
          '그 아래 J3·H4·I4·J4가 작은 구역이고, J3은 3행을 지울 때 이미 ✕가 됐어요.',
        ],
        figure: touchMoment('ko'),
        caption: '장면 1과 같은 자리예요. "둔 뒤"는 4.7초, 첫 별을 둔 판이에요.',
        why: [
          '3행의 별은 H3 아니면 I3이에요. 어느 쪽이든, 두 칸 모두와 맞닿는 칸에는 별이 올 수 없어요.',
          'H3·I3 둘 다와 맞닿는 칸은 위의 H2·I2(이미 ✕)와 아래의 H4·I4예요. 그래서 H4·I4는 ✕예요.',
          '그러면 작은 구역(J3·H4·I4·J4)에 남은 칸은 J4 하나뿐이에요. 거기에 별을 둬요.',
          '별을 두자마자 J열 아래쪽(J5~J10)과 4행을 드래그로 지웠어요. 별이 지워 주는 칸을 바로 정리하는 거예요.',
        ],
        engine: `H4·I4는 "두 칸에 모두 닿는 칸" 한 번으로, J4는 그다음 "구역에 남은 칸이 하나" 한 번으로 정해져요. 더 쉬운 규칙(줄·구역에 하나, 한 줄에 갇힌 구역)만으로는 이 순간 H4·I4가 안 지워져요. 첫 ✕(4.18초)에서 별(4.66초)까지 0.5초였어요. 고구마말랭이님의 첫 별은 보통 판 시작 ${T.firstStar[0]}초쯤인데(${T.boards}판 중앙값), 이 판은 4.7초였어요.`,
        pattern: { see: '줄이나 구역에 나란히 붙은 두 칸만 남음', act: '두 칸 모두와 닿는 칸(옆 줄의 두 칸)에 ✕. 그다음 이웃 구역에 한 칸만 남았는지 보기' },
        drill: touchDrill('ko'),
      } : {
        id: 'moment-two-cells', title: 'Two cells left: what touches both is ✕', lead: 'Same board, 4.2 s. Two ✕ marks left the neighbouring region with one spot: the board\'s first star.',
        situation: [
          'Right after moment 1. Row 3 has only H3 and I3 left, and they are also the last two cells of the big top-right region.',
          'Below them, J3, H4, I4 and J4 form a small region; J3 was crossed when row 3 was cleared.',
        ],
        figure: touchMoment('en'),
        caption: 'The same crop as moment 1. "After" is the board at 4.7 s, with the first star down.',
        why: [
          'Row 3\'s star is on H3 or I3. Either way, a cell touching both can\'t hold a star.',
          'The cells touching both H3 and I3 are H2 and I2 above (already ✕) and H4 and I4 below. So H4 and I4 are ✕.',
          'Now the small region (J3, H4, I4, J4) has only J4 left. The star goes there.',
          'Right after the star, they dragged ✕ down column J (J5–J10) and along row 4: the cells the star rules out, cleared at once.',
        ],
        engine: `H4 and I4 follow from one use of "a cell touching both", and J4 from one use of "a region with one cell left". The simpler rules (one per row and region, a region stuck in a row) don\'t remove H4 or I4 at this point. From the first ✕ (4.18 s) to the star (4.66 s): 0.5 s. 고구마말랭이\'s first star usually lands about ${T.firstStar[0]} s in (median of ${T.boards} boards); here it came at 4.7 s.`,
        pattern: { see: 'A line or region down to two neighbouring cells', act: '✕ the cells touching both (the two beside them in the next line), then check whether a neighbouring region is down to one cell' },
        drill: touchDrill('en'),
      }),
      momentSection(loc, 3, ko ? {
        id: 'moment-two-regions', title: '두 구역이 두 줄 안에: 그 두 줄의 나머지는 ✕', lead: '다른 판, 시작 5.9초. 앞 수에서 0.27초 만에 네 칸을 지웠어요.',
        situation: [
          '다른 판의 시작이에요. 7·8행의 왼쪽 칸들(그림 밖 A~D열)은 이미 ✕예요. 남은 칸은 그림 안 E~J열에 있어요.',
          '왼쪽의 작은 구역(E7·F7·F8)과 가운데 작은 구역(H7·G8·H8)이 둘 다 7·8행 안에만 칸이 있어요.',
        ],
        figure: pairMoment('ko'),
        caption: '판의 일부(E~J열, 5~10행)를 잘라 보여요.',
        why: [
          '두 구역 모두 7·8행 안에만 칸이 있어요. 그러니 두 구역의 별 두 개는 모두 7·8행에 놓여요.',
          '7행과 8행에는 별이 하나씩, 합쳐 두 개뿐이에요. 그 두 개를 두 구역이 다 가져가요.',
          '그래서 7·8행의 다른 구역 칸(I7·J7·I8·J8)에는 별이 올 수 없어요.',
        ],
        engine: '이 네 칸은 "두 구역, 두 줄" 세기 한 번으로 지워져요. 풀이기는 더 쉬운 규칙만으로도 세 번을 거치면 같은 칸에 닿는다고 해요(H7이 위 구역의 남은 칸 모두와 닿아 ✕ → 가운데 구역이 8행에 갇힘 → 왼쪽 구역이 7행에 갇힘). 기록으로 보면 고구마말랭이님은 H7을 먼저 지우지 않고 곧바로 네 칸을 지웠으니, 두 구역을 한 번에 센 것으로 보여요.',
        pattern: { see: '두 구역의 남은 칸이 모두 같은 두 줄 안', act: '그 두 줄의 다른 구역 칸은 전부 ✕. 세 구역·세 줄도 같아요' },
      } : {
        id: 'moment-two-regions', title: 'Two regions inside two rows: the rest of those rows is ✕', lead: 'Another board, 5.9 s in. Four cells crossed 0.27 s after the move before.',
        situation: [
          'The start of another board. The left part of rows 7–8 (columns A–D, outside the picture) is already ✕; what is left lies in columns E–J.',
          'The small region on the left (E7, F7, F8) and the one in the middle (H7, G8, H8) both have cells in rows 7–8 only.',
        ],
        figure: pairMoment('en'),
        caption: 'A crop of the board (columns E–J, rows 5–10).',
        why: [
          'Both regions have cells only in rows 7–8, so both their stars are in rows 7–8.',
          'Rows 7 and 8 hold one star each, two in all, and the two regions take both.',
          'So the other cells of rows 7–8 (I7, J7, I8, J8) can\'t hold a star.',
        ],
        engine: 'These four cells follow from one count, "two regions in two rows". The solver says the simpler rules reach the same cells too, in three steps (H7 touches every cell left in the region above, so it is ✕ → the middle region is stuck in row 8 → the left region is stuck in row 7). Going by the record, 고구마말랭이 crossed the four cells straight away without first crossing H7, so they seem to have counted the two regions at once.',
        pattern: { see: 'Two regions whose cells left all lie in the same two rows', act: '✕ every other cell of those two rows. Three regions in three rows work the same way' },
      }),
      momentSection(loc, 4, ko ? {
        id: 'moment-stuck', title: '막히면 세요: 두 줄에 구역이 둘뿐이면', lead: '이 판에서 가장 오래 멈춘 자리(9.2초)예요. 쉬운 규칙이 다 떨어진 순간이었어요.',
        situation: [
          '또 다른 판이에요. 시작 12.6초부터 21.8초까지 9.2초 동안 수가 없었어요. 이 판에서 가장 긴 멈춤이에요.',
          '2·3행은 왼쪽(그림 밖 A~D열)과 F2·G2·F3이 이미 ✕예요. 남은 칸은 E2·E3(작은 구역)과 H2·I2·J2·G3·H3·I3·J3(오른쪽 큰 구역)뿐이에요.',
        ],
        figure: stuckMoment('ko'),
        caption: '판의 일부(E~J열, 1~6행)를 잘라 보여요. "둔 뒤"는 1.5초 뒤 F4에 별을 둔 판이에요.',
        why: [
          '2행과 3행에는 별이 하나씩, 두 개가 놓여요.',
          '그런데 두 줄에 남은 칸은 두 구역(E열의 작은 구역, 오른쪽 큰 구역) 것뿐이에요. 그러니 두 줄의 별 두 개는 이 두 구역이 하나씩 가져요.',
          '오른쪽 큰 구역의 별은 2·3행에 있어요. 그래서 이 구역이 4행 아래로 뻗은 칸(G4~J4, H5~J5, J6)은 모두 ✕예요.',
          '그러자 4행에 남은 칸은 F4 하나. 거기에 별을 뒀어요.',
        ],
        engine: '멈추기 직전의 판을 풀이기에 넣어 보면, 쉬운 규칙(줄·구역에 하나, 별 둘레, 한 줄에 갇힌 구역, 두 칸에 모두 닿는 칸)으로는 더 지울 칸이 하나도 없었어요. 세기가 꼭 필요한 자리예요. 풀이기는 이때 판 아래쪽(7~10행)에서 "네 구역, 네 줄"도 찾지만, 고구마말랭이님은 더 작은 두 줄짜리 세기를 골랐어요. 여덟 칸의 ✕는 0.6초 동안 드래그로 그었어요.',
        pattern: { see: '쉬운 규칙으로 더 지울 칸이 없음', act: '두 줄씩 묶어 남은 칸의 구역을 세기. 구역이 둘뿐이면, 그 구역들이 두 줄 밖으로 뻗은 칸은 ✕' },
        note: '기록으로 보면 고구마말랭이님이 오래 멈추는 자리는 대개 이런 세기 자리예요. 아래 「빠른 이유」에 숫자가 있어요.',
        drill: stuckDrill('ko'),
      } : {
        id: 'moment-stuck', title: 'Stuck? Count: two rows with only two regions', lead: 'The longest pause on this board (9.2 s), at the moment the simple rules ran out.',
        situation: [
          'A third board. From 12.6 s to 21.8 s there was no move for 9.2 s, the longest pause on this board.',
          'In rows 2–3, the left part (columns A–D, outside the picture) and F2, G2 and F3 are already ✕. What is left is E2·E3 (a small region) and H2, I2, J2, G3, H3, I3, J3 (the big region on the right).',
        ],
        figure: stuckMoment('en'),
        caption: 'A crop of the board (columns E–J, rows 1–6). "After" is the board 1.5 s later, with a star on F4.',
        why: [
          'Rows 2 and 3 hold one star each: two stars.',
          'But the only cells left in those rows belong to two regions (the small one in column E and the big one on the right). So those two regions take the two stars, one each.',
          'The big region\'s star is in rows 2–3. So every cell where it reaches below row 3 (G4–J4, H5–J5, J6) is ✕.',
          'That leaves F4 as the only cell in row 4. The star goes there.',
        ],
        engine: 'Put the board just before the pause into the solver and the simple rules (one per row and region, around a star, a region stuck in a row, a cell touching both) remove nothing more: this spot needs a count. The solver also finds "four regions in four rows" lower on the board (rows 7–10) at this point, but 고구마말랭이 picked the smaller two-row count. The eight ✕ went down in one 0.6 s drag.',
        pattern: { see: 'The simple rules remove nothing more', act: 'Take the rows two at a time and count the regions left in them. If there are only two, ✕ where those regions reach outside the two rows' },
        note: 'Going by the record, the long pauses on 고구마말랭이\'s boards mostly sit at counts like this one. The numbers are in "Why it\'s fast" below.',
        drill: stuckDrill('en'),
      }),
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 쉬운 규칙은 보자마자, 생각은 세기에' : 'Why it\'s fast: simple rules on sight, the thinking goes to counts',
        blocks: [
          { type: 'p', text: ko ? `고르게 뽑은 고구마말랭이님의 ${T.boards}판과 표본 ${T.boards}판을 같은 풀이기에 넣고, 수마다 "어떤 규칙으로 정해지는 수인지"와 앞 수와의 시간 차이를 쟀어요.` : `We put ${T.boards} of 고구마말랭이's boards and ${T.boards} sample boards, picked evenly across the records, through the same solver, and timed each move against the rule that settles it.` },
          { type: 'list', ordered: true, items: ko ? [
            `**시작은 남들과 같아요.** 첫 수들이 "한 줄에 갇힌 구역"(거꾸로 "한 구역뿐인 줄"도 포함)인 판이 ${two(T.startConfined, pc)}, 첫 별 전까지 둔 수도 ${T.movesToStar[0]}수(표본 ${T.movesToStar[1]}수)로 거의 같아요. 다른 건 시간이에요. 첫 별이 판 시작 ${two(T.firstStar, s)}에 나와요.`,
            `**규칙마다 생각하는 시간이 짧아요.** ✕ 한 묶음을 시작하기 전에 멈춘 시간(중앙값)이 "한 줄에 갇힌 구역" ${two(T.thinkConfined, s)}, "두 칸에 모두 닿는 칸" ${two(T.thinkTouch, s)}, 세기 ${two(T.thinkCount, s)}예요. 장면 1~3처럼 이 모양들은 거의 보자마자 둬요.`,
            `**별은 마지막 한 칸이 될 때.** 별의 ${two(T.lastCellStars, pc)}를, 자기 ✕로 줄이나 구역에 한 칸만 남긴 바로 그때 뒀어요. 별을 두면 그 둘레와 줄의 ✕가 ${two(T.afterStar, s)} 뒤에 따라와요. 확실해진 별을 바로 두고, 별이 지워 주는 칸도 바로 정리하는 거예요.`,
            `**오래 멈추는 곳은 세기.** 3초 넘게 멈춘 횟수는 한 판에 ${T.longPauses[0]}번(표본 ${T.longPauses[1]}번)이에요. 그 멈춤 뒤에 둔 수의 ${two(T.longCount, pc)}가 "두 구역·두 줄" 같은 세기였어요. 기록으로 보면 쉬운 규칙은 손이 먼저 처리하고, 생각하는 시간은 장면 4 같은 세기에 쓰는 것 같아요.`,
          ] : [
            `**The start is everyone's.** The first moves are "a region stuck in a row" (or its mirror, "a row that is one region") on ${two(T.startConfined, pc)} of boards, and the moves before the first star are about the same, ${T.movesToStar[0]} (sample ${T.movesToStar[1]}). What differs is time: the first star comes ${two(T.firstStar, s)} into the board.`,
            `**Less thinking per rule.** The median pause before starting a batch of ✕: ${two(T.thinkConfined, s)} for "a region stuck in a row", ${two(T.thinkTouch, s)} for "a cell touching both", ${two(T.thinkCount, s)} for counts. As in moments 1–3, these shapes are played almost on sight.`,
            `**A star when it's the last cell.** ${two(T.lastCellStars, pc)} of their stars went down right as their own ✕ left a line or region with one cell. After a star, the ✕ around it and along its lines follow ${two(T.afterStar, s)} later: a certain star goes down at once, and so does what it rules out.`,
            `**The long pauses go to counting.** Pauses over 3 s: ${T.longPauses[0]} per board (sample ${T.longPauses[1]}). ${two(T.longCount, pc)} of the moves after such a pause were counts like "two regions in two rows". Going by the record, the hand handles the simple rules and the thinking time goes to counts like moment 4.`,
          ] },
        ],
      },
      {
        id: 'growth',
        title: ko ? '1,517판이 만든 변화' : 'What 1,517 boards changed',
        lead: ko ? '처음 10판과 마지막 10판 사이, 시간이 4분의 1이 됐어요.' : 'Between the first ten boards and the last ten, the time fell to a quarter.',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '고구마말랭이님의 주별 클리어 시간 (중앙값, 초)' : "고구마말랭이's clear time by week (median, seconds)", P.weeks) },
          { type: 'p', text: ko ? `주별 클리어 수는 ${P.weekClears.join(' · ')}판이에요. 첫 주에 이미 448판을 풀었어요. 처음 10판은 ${sec(P.first10, 'ko')}였지만 첫 주 전체의 중앙값은 ${sec(P.weeks[0], 'ko')}예요. 첫 주 안에 크게 빨라졌다는 뜻이에요. 이후 3주 동안은 매주 몇 초씩 줄었어요. 판의 절반은 ${sec(P.q1, 'ko')}~${sec(P.q3, 'ko')} 사이에 끝나요.` : `Weekly clears: ${P.weekClears.join(' · ')}. They solved 448 boards in week one alone. Their first ten took ${sec(P.first10, 'en')}, yet week one's median was ${sec(P.weeks[0], 'en')}: most of the speed came inside that first week. The next three weeks each shaved off a few seconds. Half their boards finish between ${sec(P.q1, 'en')} and ${sec(P.q3, 'en')}.` },
        ],
      },
      closing(loc, {
        slug: 'ranker-goguma',
        key: ko ? '쉬운 규칙은 보자마자, 생각은 세기에.' : 'Simple rules on sight; save the thinking for counts.',
        why: ko ? `네 장면 모두 "별이 못 오는 칸"을 먼저 지워서 별 자리가 정해졌어요. 한 줄에 갇힌 구역과 두 칸에 닿는 칸은 1초 안에 처리하고, 막히면 두 줄씩 묶어 구역을 세요. 고구마말랭이님 별의 ${T.lastCellStars[0]}%가 마지막 한 칸이 된 순간에 놓였어요.` : `In all four moments the star's spot was settled by first crossing out where it can't go. Regions stuck in a row and cells touching both take under a second; when stuck, take the rows two at a time and count the regions. ${T.lastCellStars[0]}% of 고구마말랭이's stars went down the moment they were the last cell.`,
        games: [
          { href: '/star-battle', label: ko ? '스타배틀 하러 가기' : 'Play Star Battle', sub: ko ? '10×10 타임 챌린지' : '10×10 time challenge' },
          { href: '/star-battle/guide', label: ko ? '스타배틀 공략' : 'Star Battle guide', sub: ko ? '한 줄에 갇힌 구역, 두 칸짜리 구역, 두 구역·두 줄' : 'Regions in a row, two-cell regions, two regions in two rows' },
        ],
        related: ['ranker-hamster29', 'ranker-geobuktokki'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `고구마말랭이님의 스타배틀 10×10 클리어 ${P.clears.toLocaleString('en-US')}판의 칸 순서와 시간.`,
      '비교 표본: 다른 플레이어들의 10×10 클리어 2,500판(시간 비교는 전체 클리어의 중앙값).',
      `결정적 장면과 「빠른 이유」: 판을 사이트의 스타배틀 규칙(src/lib/starbattle.ts)으로 다시 세우고, 쉬운 규칙부터 차례로 쓰는 풀이기로 수마다 규칙을 매겼어요. 「빠른 이유」는 고르게 뽑은 고구마말랭이님의 ${T.boards}판과 표본 ${T.boards}판으로 셌어요.`,
      '판 그림은 지금도 쓰이는 맵의 일부(6×6)만 잘라 보여요. 연습 판은 이 글을 위해 만든 작은 조각이에요.',
    ] : [
      `The order and timing of every cell in 고구마말랭이's ${P.clears.toLocaleString('en-US')} Star Battle 10×10 clears.`,
      'Comparison sample: 2,500 10×10 clears by other players (times: the median of all their clears).',
      `Key moments and "Why it's fast": each board was rebuilt with the site's Star Battle rules (src/lib/starbattle.ts) and every move labelled by a solver that tries the simplest rules first. "Why it's fast" counts ${T.boards} of 고구마말랭이's boards and ${T.boards} sample boards, picked evenly.`,
      'Board pictures are 6×6 crops of maps still in play. The practice boards are small pieces made for this post.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-goguma',
  category: 'players',
  games: ['starbattle'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
