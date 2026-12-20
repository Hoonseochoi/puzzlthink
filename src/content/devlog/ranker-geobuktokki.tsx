// 고수들의 비법: 거북토끼님의 노노그램 (15×15). Aggregates of the player's own clears and of a sample of other players'
// clears (2026-12-20). The column is built around 결정적 장면: five moments from real clears, each re-solved with the
// site's own line solver (solveLine in src/lib/nonogram.ts): which line forces the cells, whether that line alone does
// or a crossing line has to settle a cell first, and where a drag went one cell too far. The challenge boards are live
// maps, so each figure is a crop of a few lines with their clues, never a whole board. Drills are single practice lines
// built for the pattern. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import type { GridCell, GridData, GridFrame } from '@/components/devlog/boards';
import { type Loc, baseSources, closing, momentSection, versus, weekly } from './masters-kit';

const P = {
  clears: 468, rank: 2, med: 214, best: 92, first10: 462, last10: 148,
  weeks: [311, 246, 183, 159], weekClears: [140, 55, 193, 80], xUse: [99, 15, 7, 12], pauses: [11, 10, 6, 5],
  xUseAll: 36, zeroFirst: 93, slackFirst: 0.13, drag: 44, burst: 46, gap: 0.48, pausesAll: 7, wrong: 11, moves: 190,
};
const S = { med: 352, xUse: 90, zeroFirst: 80, slackFirst: 0.47, drag: 34, burst: 38, gap: 0.62, pauses: 13.5, wrong: 5, moves: 247 };
// Read off the 468 clears, each move re-solved with solveLine (seconds and percents).
const T = {
  firstS: 2.5, firstZero: 356, firstZeroPct: 76, firstZeroPctS: 57, firstTight: 461, zeroLines: 4, zeroDoneS: 24, zeroDonePct: 12,
  oneLinePct: 79, crossPct: 18, deepPct: 3.5, gapOne: 1.07, gapOneS: 1.1, gapCross: 1.6, gapCrossS: 1.69,
  follow: 74, followS: 68, followPause: 40, dragStroke: 41, dragStrokeS: 28, pauseTime: 30, pauseTimeS: 45, pauseOne: 53,
  overshootPct: 41, fixS: 1.6, fix3Pct: 65,
};
const mmss = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };
const sec = (s: number, loc: Loc) => (loc === 'ko' ? `${s}초` : `${s} s`);

// ── Crops ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// One frame from strings, a row each: '#' filled on the player's board, '.' blank, 'o' a cell that is surely empty but
// was left blank (거북토끼 draws no ✕; shown as a pale cyan ✕), 'x' a ✕ drawn on a practice line.
const SURE = '#1aa3d4';
const fr = (rows: string[]): GridFrame => ({
  cells: rows.join('').split('').map((ch): GridCell => (ch === '#' ? { k: 'black' } : ch === 'o' ? { k: 'cross', color: SURE } : ch === 'x' ? { k: 'cross' } : null)),
});
/** Cell indexes that are '#' in `after` but not in `before`. */
const added = (before: string[], after: string[]) => {
  const a = before.join(''), b = after.join('');
  return [...b].flatMap((ch, i) => (ch === '#' && a[i] !== '#' ? [i] : []));
};
const grid = (data: Omit<GridData, 'frames'>, before: string[], after: string[]) => ({ kind: 'grid' as const, data: { ...data, frames: [fr(before), fr(after)] } });
const nums = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));

// 1. A quick clear: rows 3 and 4 have no room; rows 2 and 5 have lots.
const M1B = ['...............', '...............', '...............', '...............'];
const M1A = ['...............', '###.#######.###', '#.##########.##', '...............'];
const zeroRows = (loc: Loc) => (
  <KeyMoment locale={loc} before={0} after={1}
    spec={grid({ rows: 4, cols: 15, rowClues: ['2 2', '3 7 3', '1 10 2', '2 1 1 1'], rowLabels: ['2', '3', '4', '5'] }, M1B, M1A)}
    hlBefore={{ move: added(M1B, M1A) }}
    caption={loc === 'ko'
      ? ['2–5행만 잘라 보여요. 3행 [3 7 3]은 3+7+3에 사이 칸 2개를 더하면 딱 15칸, 4행 [1 10 2]도 1+10+2+2=15칸이에요. 2행은 여유가 10칸, 5행은 7칸이에요.', '두 줄 26칸을 5.7초 만에 칠했어요. 2행·5행은 그대로 두고, 다음 여유 0인 줄(9행)로 갔어요.']
      : ['Rows 2–5 only. Row 3 [3 7 3] is 3+7+3 plus 2 gaps, exactly 15 cells; row 4 [1 10 2] is 1+10+2+2 = 15 too. Row 2 has 10 cells of room, row 5 has 7.', 'Both lines, 26 cells, in 5.7 s. Rows 2 and 5 stay untouched; next came the next zero-room line (row 9).']} />
);
const zeroDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  const blank = ['...............', '...............', '...............'];
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={grid({ rows: 3, cols: 15, rowClues: ['6 6', '2 2 2 2 2', '4 4 5'], rowLabels: ['', '', ''] }, blank, blank)}
      hl={{ labels: [{ cell: 0, text: 'A' }, { cell: 15, text: 'B' }, { cell: 30, text: 'C' }] }}
      question={ko ? '15칸짜리 가로줄 셋이에요. 판을 열자마자 줄 전체를 칠할 수 있는 줄은?' : 'Three 15-cell rows. Which one can be filled completely the moment the board opens?'}
      choices={ko ? [
        { label: 'A', correct: false, text: '[6 6]', why: '6+1+6=13칸이라 여유가 2예요. 겹치는 C–F, J–M 8칸만 바로 칠할 수 있어요(장면 2의 겹침).' },
        { label: 'B', correct: false, text: '[2 2 2 2 2]', why: '2×5에 사이 칸 4개를 더하면 14칸, 여유가 1이에요. 숫자마다 한 칸씩, 5칸만 정해져요.' },
        { label: 'C', correct: true, text: '[4 4 5]', why: '4+4+5에 사이 칸 2개를 더하면 딱 15칸이에요. 놓을 자리가 하나뿐이라 줄 전체가 정해져요.' },
      ] : [
        { label: 'A', correct: false, text: '[6 6]', why: '6+1+6 = 13 cells, so 2 of room. Only the overlaps, C–F and J–M, 8 cells, are sure (moment 2).' },
        { label: 'B', correct: false, text: '[2 2 2 2 2]', why: '2×5 plus 4 gaps is 14 cells, 1 of room: one sure cell per number, 5 in all.' },
        { label: 'C', correct: true, text: '[4 4 5]', why: '4+4+5 plus 2 gaps is exactly 15. There is only one way to place it, so the whole line is settled.' },
      ]} />
  );
};

// 2. Another clear: the first move is the 13 on row 6 (overlap C–M); columns B and N have no room and give B6, N6.
const M2B = ['...............'];
const M2A = ['.#############.'];
const M2COLS = ['', '4 1 3 1 2', '', '', '', '', '', '', '', '', '', '', '', '6 1 3 2', ''];
const overlap = (loc: Loc) => (
  <KeyMoment locale={loc} before={0} after={1}
    spec={grid({ rows: 1, cols: 15, rowClues: ['13'], colClues: M2COLS, rowLabels: ['6'] }, M2B, M2A)}
    hlBefore={{ move: added(M2B, M2A), cells: [1, 13] }}
    caption={loc === 'ko'
      ? ['6행만 잘라 보여요. 위의 숫자는 B열과 N열의 숫자예요. 13을 왼쪽 끝에 붙이면 A–M, 오른쪽 끝에 붙이면 C–O. 어느 쪽이든 C–M 11칸은 칠해져요.', 'C–M을 한 번에 긋고(0.6초), N6, B6을 차례로 칠했어요. 시작 4.2초 만에 6행이 끝났어요.']
      : ['Row 6 only; the numbers above are columns B and N. Push the 13 to the left and it covers A–M, to the right C–O. Either way C–M, 11 cells, are filled.', 'C–M in one stroke (0.6 s), then N6 and B6. Row 6 was done 4.2 s into the board.']} />
);
const overlapDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  const blank = ['...............'];
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={grid({ rows: 1, cols: 15, rowClues: ['11'], rowLabels: [''] }, blank, blank)}
      hl={{ labels: [{ cell: 3, text: 'A' }, { cell: 4, text: 'B' }, { cell: 11, text: 'C' }] }}
      question={ko ? '15칸 줄에 숫자 11 하나. 확실히 칠해지는 칸은?' : 'A 15-cell line with a single 11. Which cell is surely filled?'}
      choices={ko ? [
        { label: 'A', correct: false, text: 'D칸', why: '11이 E에서 시작하면(E–O) D는 비어요. 아직 몰라요.' },
        { label: 'B', correct: true, text: 'E칸', why: '왼쪽 끝에 붙이면 A–K, 오른쪽 끝에 붙이면 E–O예요. 둘이 겹치는 E–K 7칸은 어디에 놓아도 칠해져요. 11에서 여유 4를 뺀 7칸이에요.' },
        { label: 'C', correct: false, text: 'L칸', why: '11이 A에서 시작하면(A–K) L은 비어요. 아직 몰라요.' },
      ] : [
        { label: 'A', correct: false, text: 'Cell D', why: 'If the 11 starts at E (E–O), D is empty. Not known yet.' },
        { label: 'B', correct: true, text: 'Cell E', why: 'Pushed left it covers A–K, pushed right E–O. The overlap, E–K, 7 cells, is filled wherever it goes: 11 minus the 4 of room.' },
        { label: 'C', correct: false, text: 'Cell L', why: 'If the 11 starts at A (A–K), L is empty. Not known yet.' },
      ]} />
  );
};

// 3. Another clear: row 1 has no room; once it is down, columns push down from the top edge.
const M3B = ['##o###', 'o..o..', '......', '......', '......'];
const M3A = ['##o###', 'o#.o##', '....##', '.....#', '......'];
const edgePush = (loc: Loc) => (
  <KeyMoment locale={loc} before={0} after={1}
    spec={grid({ rows: 5, cols: 6, colClues: ['1 6 3', '2 1 6', '1 2 1 1', '1 3 3 1', '3 2 2 2', '4 2 3'], rowClues: ['1 3 3 3 1', '', '', '', ''], colLabels: ['H', 'I', 'J', 'K', 'L', 'M'] }, M3B, M3A)}
    hlBefore={{ cells: [1, 4, 5], move: added(M3B, M3A) }}
    caption={loc === 'ko'
      ? ['1–5행, H–M열만 잘라 보여요. 1행 [1 3 3 3 1]은 여유 0이라 이미 다 칠했어요. 하늘색 ✕는 확실히 빈칸이지만 거북토끼님이 ✕를 찍지 않은 칸이에요.', 'L열은 L1부터 3칸, M열은 M1부터 4칸, I열은 I1부터 2칸. 1.6초 동안 세 열을 밀었어요.']
      : ['Rows 1–5, columns H–M. Row 1 [1 3 3 3 1] has no room and is already filled. The pale cyan ✕ are cells that are surely empty but that 거북토끼 left blank.', 'Column L takes 3 cells from L1, M takes 4 from M1, I takes 2 from I1: three columns in 1.6 s.']} />
);

// 4. Another clear: row 1 is done; ten columns start with a 1 on row 1, so row 2's 3 can only be G–I; then G, H, I push down.
const M4B = ['#ooo#', 'o...o', '.....', '.....', '.....', '.....'];
const M4A = ['#ooo#', 'o###o', '.###.', '.###.', '..#..', '..#..'];
const wall = (loc: Loc) => (
  <KeyMoment locale={loc} before={0} after={1}
    spec={grid({ rows: 6, cols: 5, colClues: ['1 1 2 2', '3 1 2 1', '5 1 1 1 1', '3 2 1', '1 1 2 2'], rowClues: ['5 5', '3', '', '', '', ''], colLabels: ['F', 'G', 'H', 'I', 'J'] }, M4B, M4A)}
    hlBefore={{ cells: [1, 2, 3, 5, 9], move: added(M4B, M4A) }}
    caption={loc === 'ko'
      ? ['1–6행, F–J열만 잘라 보여요. 1행 [5 5]가 끝나서 G1–I1은 빈칸. F열·J열은 맨 위 숫자가 1이고 1행이 칠해져 있어서 F2·J2도 빈칸이에요(하늘색 ✕, 실제로는 찍지 않았어요).', '2행의 3을 G–I에 긋고, H열 5칸, G열·I열 3칸을 아래로 밀었어요. 모두 3초 안이에요.']
      : ['Rows 1–6, columns F–J. Row 1 [5 5] is done, so G1–I1 are empty. Columns F and J start with a 1 that sits on row 1, so F2 and J2 are empty too (pale cyan ✕, never actually drawn).', 'Row 2\'s 3 goes on G–I, then column H gets 5 cells and G and I get 3 each, pushed down. All within 3 s.']} />
);
const wallDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  const line = ['x#........'];
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={grid({ rows: 1, cols: 10, rowClues: ['3 2'], rowLabels: [''], colLabels: nums(10) }, line, line)}
      hl={{ labels: [{ cell: 3, text: 'A' }, { cell: 4, text: 'B' }, { cell: 6, text: 'C' }] }}
      question={ko ? '10칸 줄, 숫자 [3 2]. 1번 칸은 엇갈리는 줄이 끝나서 비어 있고(✕), 2번 칸이 칠해져 있어요. 확실히 칠해지는 칸은?' : 'A 10-cell line, clue [3 2]. Cell 1 is empty because its crossing line is done (✕), and cell 2 is filled. Which cell is surely filled?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '4번 칸', why: '1번이 비었으니 3은 2번에서 시작해 2–4번이에요. 1번이 빈칸인 걸 모르면 3이 1–3번일 수도 있어서 4번을 몰라요. 빈칸 하나가 벽이 된 거예요.' },
        { label: 'B', correct: false, text: '5번 칸', why: '3이 2–4번으로 정해지면 5번은 그 바로 다음이라 비어요.' },
        { label: 'C', correct: false, text: '7번 칸', why: '2는 6–10번 어디에든 갈 수 있어서 7번은 아직 몰라요.' },
      ] : [
        { label: 'A', correct: true, text: 'Cell 4', why: 'Cell 1 is empty, so the 3 starts at cell 2: cells 2–4. Without knowing cell 1 is empty, the 3 could be cells 1–3 and cell 4 would be open. One empty cell works as a wall.' },
        { label: 'B', correct: false, text: 'Cell 5', why: 'With the 3 on cells 2–4, cell 5 comes right after it and is empty.' },
        { label: 'C', correct: false, text: 'Cell 7', why: 'The 2 can sit anywhere in cells 6–10, so cell 7 is still open.' },
      ]} />
  );
};

// 5. Another clear: column K [4 4 1], laid on its side (left = top), 73.5 s in.
const M5B = ['.#.##.......#.#'];
const M5A = ['.####....####.#'];
const bothEnds = (loc: Loc) => (
  <KeyMoment locale={loc} before={0} after={1}
    spec={grid({ rows: 1, cols: 15, rowClues: ['4 4 1'], rowLabels: ['K'], colLabels: nums(15) }, M5B, M5A)}
    hlBefore={{ cells: [1, 3, 4, 12, 14], move: [9, 10, 11, 2], labels: [{ cell: 14, text: '1', tone: 'ev' }, { cell: 12, text: '2', tone: 'ev' }, { cell: 2, text: '3', tone: 'ev' }] }}
    caption={loc === 'ko'
      ? ['K열을 눕혀서 보여요. 왼쪽이 1행, 오른쪽이 15행이에요. 2·4·5·13·15행이 칠해져 있어요. 동그라미 숫자는 아래 "왜 이 수인가요"의 순서예요.', 'K10–K12를 한 번에 긋고, 1.4초 뒤 K3을 채웠어요. K열이 끝났어요.']
      : ['Column K laid on its side: row 1 on the left, row 15 on the right. Rows 2, 4, 5, 13 and 15 are filled. The circled numbers follow the steps under "Why this move".', 'K10–K12 in one stroke, then K3 1.4 s later. Column K is done.']} />
);
const bothEndsDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  const line = ['.#.......#.#'];
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={grid({ rows: 1, cols: 12, rowClues: ['3 3 1'], rowLabels: [''], colLabels: nums(12) }, line, line)}
      hl={{ labels: [{ cell: 7, text: 'A' }, { cell: 10, text: 'B' }, { cell: 3, text: 'C' }] }}
      question={ko ? '12칸 줄, 숫자 [3 3 1]. 2번, 10번, 12번 칸이 칠해져 있어요. 확실히 칠해지는 칸은?' : 'A 12-cell line, clue [3 3 1]. Cells 2, 10 and 12 are filled. Which cell is surely filled?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '8번 칸', why: '12번은 줄 끝이라 마지막 1이에요(두 번째 3이 10–12번이면 1이 들어갈 곳이 없어요). 그래서 11번은 비고, 10번은 두 번째 3의 끝이라 8–10번이 칠해져요. 장면 5와 같은 순서예요.' },
        { label: 'B', correct: false, text: '11번 칸', why: '11번은 마지막 1(12번)과 두 번째 3 사이라 비어요.' },
        { label: 'C', correct: false, text: '4번 칸', why: '첫 3은 1–3번일 수도, 2–4번일 수도 있어요. 확실한 건 2·3번뿐이고 4번은 아직 몰라요.' },
      ] : [
        { label: 'A', correct: true, text: 'Cell 8', why: 'Cell 12 is the end of the line, so it is the last 1 (if the second 3 were cells 10–12, the 1 would have nowhere to go). So cell 11 is empty, cell 10 ends the second 3, and cells 8–10 are filled. The same order as moment 5.' },
        { label: 'B', correct: false, text: 'Cell 11', why: 'Cell 11 sits between the last 1 (cell 12) and the second 3, so it is empty.' },
        { label: 'C', correct: false, text: 'Cell 4', why: 'The first 3 can be cells 1–3 or 2–4. Only cells 2 and 3 are sure; cell 4 is still open.' },
      ]} />
  );
};

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '거북토끼님의 노노그램 공략법 — 여유 0, 큰 겹침, 끝에서 밀기, 찍지 않은 ✕: 결정적 장면 5개 | 고수들의 비법' : "거북토끼's Nonogram playbook: zero room, big overlaps, edge pushes and the ✕ never drawn, five key moments | Masters' secrets",
      description: ko
        ? `노노그램 15×15 순위 ${P.rank}위 거북토끼님의 실제 판에서 고른 결정적 장면 5개. 여유 0인 줄, 큰 숫자의 겹침, 판 끝에서 밀기, 끝난 줄의 빈칸을 벽으로 쓰기, 양 끝에서 숫자 맞추기를 줄 그림과 풀이로 짚고, 따라 풀어 보는 연습 줄 4개를 붙였어요.`
        : `Five key moments from real clears by 거북토끼, #${P.rank} on Nonogram 15×15: zero-room lines, the overlap of a big clue, pushing from the edge, using a finished line's blanks as walls, and matching clues from both ends, each with the lines, the reasoning and a practice line.`,
      keywords: ko ? ['노노그램 공략', '노노그램 잘하는 법', '노노그램 빨리 푸는 법', '네모로직 공략', '노노그램 15x15', '노노그램 겹침', '거북토끼', '고수들의 비법'] : ['Nonogram strategy', 'how to solve nonograms fast', 'nonogram overlap technique', 'Picross tips', 'PUZZLTHINK'],
    },
    title: ko ? '거북토끼님의 노노그램 공략법' : "거북토끼's Nonogram playbook",
    lead: ko ? '줄 하나만 보고 칠할 칸을 찾고, 찍지 않은 ✕까지 벽으로 써요.' : 'They find cells one line at a time, and use the ✕ they never draw as walls.',
    intro: ko ? [
      `거북토끼님은 노노그램(15×15) 순위 **${P.rank}위**예요. 클리어 ${P.clears}판의 중앙값은 **${mmss(P.med, 'ko')}**로, 다른 플레이어 표본의 중앙값 ${mmss(S.med, 'ko')}보다 2분 넘게 빨라요. 가장 빠른 판은 ${mmss(P.best, 'ko')}예요.`,
      `처음 10판의 중앙값은 ${mmss(P.first10, 'ko')}, 마지막 10판은 **${mmss(P.last10, 'ko')}**예요. 그 사이에 ✕를 거의 쓰지 않게 됐어요. 이 글은 실제 판에서 고른 **결정적 장면 다섯 개**로, 그 칸이 왜 확실했는지와 무엇을 보고 정했는지를 짚어요.`,
    ] : [
      `거북토끼 is **#${P.rank}** on the Nonogram (15×15) ranking. Their ${P.clears} clears have a median of **${mmss(P.med, 'en')}**, over two minutes faster than the other players' sample (${mmss(S.med, 'en')}). Their best is ${mmss(P.best, 'en')}.`,
      `${mmss(P.first10, 'en')} median over the first ten clears, **${mmss(P.last10, 'en')}** over the last ten, and in between they almost stopped using ✕. This post walks through **five key moments** from real clears: why each cell was certain and what it was read from.`,
    ],
    summary: ko ? `노노그램 ${P.rank}위. 첫 10판 ${mmss(P.first10, 'ko')} → 마지막 10판 ${mmss(P.last10, 'ko')}. 결정적 장면 5개와 연습 줄 4개.` : `#${P.rank} Nonogram: ${mmss(P.first10, 'en')} → ${mmss(P.last10, 'en')}. Five key moments and four practice lines.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '클리어 시간 (중앙값)' : 'Clear time (median)', me: mmss(P.med, loc), all: mmss(S.med, loc) },
            { label: ko ? '✕를 한 번이라도 쓴 판' : 'Clears with any ✕', me: `${P.xUseAll}%`, all: `${S.xUse}%` },
            { label: ko ? '첫 15칸 중 여유 0인 줄 위의 칸' : 'First 15 fills on a line with no room', me: `${P.zeroFirst}%`, all: `${S.zeroFirst}%` },
            { label: ko ? '한 판에 5초 넘게 멈춘 횟수' : 'Pauses over 5 s per board', me: String(P.pausesAll), all: String(S.pauses) },
          ], ko ? ['거북토끼님', '표본'] : ['this player', 'sample']) },
          { type: 'p', text: ko ? '"표본"은 다른 플레이어들의 15×15 클리어예요. "여유"는 줄 길이에서 숫자의 합과 사이 칸 수를 뺀 값이에요. 15칸 줄에 [7 7]이면 7+1+7=15라 여유가 0이고, 칠할 자리가 하나로 정해져요.' : '"Sample" is other players\' 15×15 clears. A line\'s "room" is its length minus the clue sum and the gaps between them: [7 7] on a 15-cell line is 7+1+7 = 15, room 0, so there is only one way to fill it.' },
          { type: 'p', text: ko ? '아래 장면의 판은 지금도 도전할 수 있는 맵이라, 판 전체 대신 줄 몇 개만 잘라 보여요. 열 글자와 행 번호는 실제 판의 것이에요.' : 'The boards below are maps still in play, so each figure is a crop of a few lines, not the whole board. Column letters and row numbers are the real ones.' },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-zero', title: '판을 열면, 여유 0인 줄부터', lead: '빨리 깬 판 하나의 첫 6초. 계산 없이 칠할 수 있는 두 줄을 먼저 칠했어요.',
        situation: [
          `거북토끼님이 빨리 깬 판 하나예요. 판을 열고 1.7초 만에 첫 칸을 칠했어요. ${P.clears}판 전체로 봐도 첫 획은 중앙값 ${sec(T.firstS, 'ko')}에 나와요.`,
          '이 판에서 여유가 0인 줄은 3·4·9·11·14행, 다섯 개였어요. 손은 4행, 3행 순서로 갔어요.',
        ],
        figure: zeroRows('ko'),
        caption: '이 판의 2–5행이에요. "둔 뒤"를 누르면 칠한 칸이 보여요.',
        why: [
          '줄 길이(15)에서 숫자의 합과 숫자 사이의 빈칸 수를 빼면 "여유"가 나와요. 3행은 15 − (3+7+3) − 2 = 0이에요.',
          '여유가 0이면 숫자를 왼쪽부터 한 칸씩 띄워 붙이는 방법 하나뿐이에요. 3행은 A–C, E–K, M–O로 정해져요.',
          '4행도 15 − (1+10+2) − 2 = 0이라 A, C–L, N–O예요. 반대로 2행 [2 2]는 여유 10, 5행 [2 1 1 1]은 여유 7이라 한 칸도 정해지지 않아요.',
          '여유 0인 줄을 칠하면 엇갈리는 세로줄 15개에 칸이 하나씩 생겨요. 다음 줄들이 쉬워지는 이유예요.',
        ],
        engine: '사이트의 줄 풀이기(solveLine)로 빈 줄을 풀면 3행·4행은 15칸이 모두 정해지고, 2행·5행은 한 칸도 정해지지 않아요. 판에서 가장 싼 수예요.',
        pattern: { see: '숫자 합 + (숫자 개수 − 1) = 15인 줄', act: '계산 없이 줄 전체를 칠해요. 판을 열면 이런 줄부터 찾아요' },
        note: '기록으로 보면 이 판에서는 가장 큰 숫자(10)가 있는 4행부터 시작해, 그다음은 위에서 아래로(3·9·11·14행) 여유 0인 줄을 칠해 21.9초에 다섯 줄을 끝냈어요.',
        drill: zeroDrill('ko'),
      } : {
        id: 'moment-zero', title: 'When the board opens: zero-room lines first', lead: 'The first 6 seconds of one of their quick clears: the two lines that need no thinking went first.',
        situation: [
          `One of their quick clears. The first cell went down 1.7 s after the board opened; over all ${P.clears} clears the first stroke comes at a median ${sec(T.firstS, 'en')}.`,
          'This board had five zero-room lines: rows 3, 4, 9, 11 and 14. The hand went to row 4, then row 3.',
        ],
        figure: zeroRows('en'),
        caption: 'Rows 2–5 of this board. Press "After" to see the cells filled.',
        why: [
          'Line length (15) minus the clue sum minus the gaps between clues is the "room". Row 3: 15 − (3+7+3) − 2 = 0.',
          'With zero room there is only one way: the clues packed from the left with one gap each. Row 3 is A–C, E–K, M–O.',
          'Row 4: 15 − (1+10+2) − 2 = 0 as well, so A, C–L, N–O. Row 2 [2 2] has 10 of room and row 5 [2 1 1 1] has 7: not one cell is settled there.',
          'Each zero-room row puts one cell on all 15 crossing columns, which is why the next lines get easier.',
        ],
        engine: 'Run on an empty line, the site\'s line solver (solveLine) settles all 15 cells of rows 3 and 4, and none of rows 2 and 5. The cheapest moves on the board.',
        pattern: { see: 'A line where clue sum + (number of clues − 1) = 15', act: 'Fill the whole line, no thinking. Look for these as soon as the board opens' },
        note: 'Going by the record, on this board they started with row 4, the one with the biggest clue (10), then went top to bottom through the zero-room rows (3, 9, 11, 14) and had all five done at 21.9 s.',
        drill: zeroDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-overlap', title: '큰 숫자는 가운데가 겹쳐요', lead: '여유 0인 줄이 일곱 개나 있는 판에서, 첫 획은 13의 겹침이었어요. 한 획에 11칸이에요.',
        situation: [
          `다른 판이에요. 판을 열고 2.3초 만에 6행 [13]의 C–M 11칸을 한 번에 그었어요. 이어서 N6(3.4초), B6(4.2초)을 칠해 6행을 끝냈어요.`,
        ],
        figure: overlap('ko'),
        caption: '6행만 잘라 보여요. 하늘색 칸 B6·N6은 6행이 아니라 B열·N열이 정해 준 칸이에요.',
        why: [
          '6행 [13]은 15 − 13 = 2, 여유가 2예요. 13은 A–M, B–N, C–O 세 곳 중 하나에 놓여요.',
          '세 곳 모두에 들어가는 칸은 C–M이에요. 13에서 여유 2를 뺀 11칸이 겹쳐서, 어디에 놓든 칠해져요.',
          'B열 [4 1 3 1 2]는 4+1+3+1+2에 사이 칸 4개를 더하면 15칸, 여유 0이에요. 위에서부터 4칸, 빈칸, 1칸이니 B6이 칠해져요.',
          'N열 [6 1 3 2]도 6+1+3+2+3=15, 여유 0이라 첫 6칸(1–6행)에 N6이 들어가요. B6과 N6이 칠해지면 13은 B–N으로 정해지고, A6·O6은 비어요.',
        ],
        engine: '빈 줄에서 풀이기를 돌리면 6행은 C–M 11칸이 정해져요. B열·N열은 여유 0이라 각자 줄 하나로 B6·N6까지 정해지고, 그러면 6행은 B–N으로 끝나요. 세 수 모두 줄 하나로 정해지는 수예요.',
        pattern: { see: '여유가 작은 줄의 큰 숫자 (13, 11, 10…)', act: '숫자에서 여유를 뺀 만큼, 가운데를 바로 칠해요. 13에 여유 2면 11칸' },
        note: '이 판에는 여유 0인 가로줄이 4·5·7·9·10·13·15행, 일곱 개 있었어요. 기록으로 보면 그중 하나 대신 13부터 고른 건 한 획에 가장 많은 칸을 얻을 수 있어서였던 것 같아요. 6행 다음에는 7·9·10행(모두 여유 0)을 차례로 칠했어요.',
        drill: overlapDrill('ko'),
      } : {
        id: 'moment-overlap', title: 'A big clue overlaps in the middle', lead: 'On a board with seven zero-room rows, the first stroke was the overlap of a 13: 11 cells in one go.',
        situation: [
          'Another board. 2.3 s after it opened, row 6 [13] got C–M, 11 cells, in one stroke. Then N6 (3.4 s) and B6 (4.2 s) finished the row.',
        ],
        figure: overlap('en'),
        caption: 'Row 6 only. The cyan cells, B6 and N6, were settled by columns B and N, not by row 6.',
        why: [
          'Row 6 [13]: 15 − 13 = 2 of room. The 13 sits on A–M, B–N or C–O.',
          'The cells in all three are C–M: 13 minus the 2 of room, 11 cells, filled wherever it goes.',
          'Column B [4 1 3 1 2] is 4+1+3+1+2 plus 4 gaps = 15: no room. From the top: 4 cells, a gap, 1 cell, so B6 is filled.',
          'Column N [6 1 3 2]: 6+1+3+2+3 = 15, no room either, and its first 6 (rows 1–6) includes N6. With B6 and N6 filled, the 13 is B–N and A6, O6 are empty.',
        ],
        engine: 'On an empty line the solver settles C–M, 11 cells, on row 6. Columns B and N have no room, so each settles B6 and N6 on its own, and row 6 ends as B–N. Every one of these moves is forced by a single line.',
        pattern: { see: 'A big clue on a line with little room (13, 11, 10…)', act: 'Fill the middle at once: the clue minus the room. A 13 with 2 of room gives 11 cells' },
        note: 'This board had seven zero-room rows (4, 5, 7, 9, 10, 13, 15). Going by the record, the 13 came first because one stroke there gives the most cells. After row 6 came rows 7, 9 and 10, all zero-room.',
        drill: overlapDrill('en'),
      }),
      momentSection(loc, 3, ko ? {
        id: 'moment-edge', title: '판 끝의 칸에서, 첫 숫자만큼 밀어요', lead: '맨 윗줄을 다 칠한 뒤, 세로줄을 위에서부터 하나씩 밀어 내렸어요. 세 열에 1.6초예요.',
        situation: [
          '또 다른 판, 시작 23초쯤이에요. 1행 [1 3 3 3 1]은 여유 0이라 22.9초에 다 칠했어요. 이제 1행의 칸마다, 그 칸이 맨 위에 있는 세로줄의 실마리가 됐어요.',
        ],
        figure: edgePush('ko'),
        caption: '"두기 전"의 하늘색 칸이 실마리(I1, L1, M1)이고, 노란 점선이 이번에 칠한 칸이에요.',
        why: [
          'L1은 판 맨 위 칸이라, L열의 첫 숫자 3은 L1에서 시작할 수밖에 없어요. 그래서 L1–L3이 칠해지고 L4는 비어요.',
          'M열의 첫 숫자는 4예요. 같은 이유로 M1–M4가 칠해져요.',
          'I열 [2 1 6]은 I1–I2. 반대로 H열 [1 6 3]과 K열 [1 3 3 1]은 첫 숫자가 1이라, H1·K1 한 칸으로 끝나고 H2·K2는 비어요(하늘색 ✕).',
          '판 끝은 벽이에요. 벽에 붙은 칸이 칠해져 있으면, 그 줄의 첫 숫자가 어디서 시작하는지 바로 정해져요.',
        ],
        engine: '세 열 모두 그 열 하나로 정해져요. 풀이기로 L열을 풀면 L2·L3이 칠해지고 L4가 비고, M열은 M2–M4가 칠해지고 M5가 비어요. H2·K2가 빈칸인 것도 각자 그 열 하나로 정해져요.',
        pattern: { see: '판 끝에 칠해진 칸과, 그 줄의 첫 숫자', act: '끝에서 안쪽으로 첫 숫자만큼 쭉 칠하고, 그다음 칸은 빈칸. 첫 숫자가 1이면 바로 다음 칸이 빈칸' },
        note: '22.9초에 1행을 끝낸 뒤 30초쯤까지 세로줄 여섯 개(L·M·I·G·N·C열)를 위에서 밀어 내렸어요. 기록으로 보면 한 줄을 끝내면 그 줄에 걸친 세로줄을 차례로 훑는 것 같아요.',
      } : {
        id: 'moment-edge', title: 'From a cell on the edge, push the first clue in', lead: 'With the top row filled, the columns were pushed down from the top one after another: three columns in 1.6 s.',
        situation: [
          'Another board, about 23 s in. Row 1 [1 3 3 3 1] has no room and was filled by 22.9 s. Now every cell of row 1 is a lead for the column it tops.',
        ],
        figure: edgePush('en'),
        caption: 'On "Before", the cyan cells are the leads (I1, L1, M1) and the dashed yellow cells the cells filled.',
        why: [
          'L1 is the top cell of the board, so column L\'s first clue, 3, must start at L1: L1–L3 filled, L4 empty.',
          'Column M starts with a 4, so for the same reason M1–M4 are filled.',
          'Column I [2 1 6] gets I1–I2. Columns H [1 6 3] and K [1 3 3 1] start with a 1, so H1 and K1 are complete and H2, K2 are empty (pale cyan ✕).',
          'The edge of the board is a wall. A filled cell against the wall tells you exactly where that line\'s first clue starts.',
        ],
        engine: 'Each column settles this alone. The solver on column L fills L2, L3 and empties L4; on column M it fills M2–M4 and empties M5. H2 and K2 are empty from their own columns too.',
        pattern: { see: 'A filled cell on the edge, and the line\'s first clue', act: 'Fill inward from the edge as far as the clue, then the next cell is empty. A first clue of 1 makes the very next cell empty' },
        note: 'After finishing row 1 at 22.9 s, they pushed six columns down from the top by about 30 s (L, M, I, G, N, C). Going by the record, once a line is done they seem to sweep the lines crossing it in turn.',
      }),
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 어디를 먼저 보고, 어디서 오래 생각하나' : 'Why it\'s fast: what they look at first, and where the long thinks go',
        blocks: [
          { type: 'p', text: ko ? `${P.clears}판의 칸 순서와 시간을 사이트의 줄 풀이기로 한 칸씩 다시 풀어 봤어요. 빠른 이유는 손보다 순서에 있었어요.` : `We re-solved all ${P.clears} clears, cell by cell, with the site's line solver. The speed comes from the order more than the hand.` },
          { type: 'list', ordered: true, items: ko ? [
            `**시작은 여유가 없는 줄.** ${P.clears}판 중 ${T.firstZero}판(${T.firstZeroPct}%)에서 첫 칸이 여유 0인 줄 위였어요(표본 ${T.firstZeroPctS}%). 여유 2 이하로 넓히면 ${T.firstTight}판이에요. 판마다 여유 0인 줄은 중앙값 ${T.zeroLines}개이고, 판 시간의 처음 ${T.zeroDonePct}%(중앙값 ${T.zeroDoneS}초) 안에 끝나요.`,
            `**줄 하나로 정해지는 칸은 보자마자.** 칠한 칸의 ${T.oneLinePct}%는 그 순간 화면에 칠해진 칸과 그 줄의 숫자만으로 정해지는 칸이었어요(장면 1·2·3·5). ${T.crossPct}%는 엇갈리는 줄이 먼저 정해 주는 칸이 하나 더 필요했고(장면 4), 그보다 깊은 칸은 ${T.deepPct}%뿐이에요.`,
            `**손이 빠른 게 아니에요.** 줄 하나로 정해지는 획 앞의 간격은 중앙값 ${sec(T.gapOne, 'ko')}로 표본(${sec(T.gapOneS, 'ko')})과 거의 같아요. 엇갈리는 줄이 필요한 획은 ${sec(T.gapCross, 'ko')}(표본 ${sec(T.gapCrossS, 'ko')}). 차이는 수의 개수와 멈춤이에요. ✕를 찍지 않으니 한 판의 수가 중앙값 ${P.moves}번(표본 ${S.moves}번)이고, 5초 넘게 멈춘 시간은 판의 ${T.pauseTime}%(표본 ${T.pauseTimeS}%)예요.`,
            `**방금 칠한 칸에서 다음 줄로.** 다음 획이 직전 획과 같은 가로줄이나 세로줄에 걸친 경우가 ${T.follow}%(표본 ${T.followS}%)예요. 칠하는 획의 ${T.dragStroke}%는 두 칸 이상을 한 번에 그은 드래그였어요(표본 ${T.dragStrokeS}%).`,
            `**오래 멈추는 건 "어디를 볼지" 찾을 때예요.** 5초 넘게 멈춘 뒤 둔 획의 ${T.pauseOne}%는 줄 하나만 봐도 되는 칸이었고, 직전 획과 이어진 건 ${T.followPause}%뿐이에요. 기록으로 보면 어려운 계산보다 다음에 볼 줄을 찾는 데 시간을 쓰는 것 같아요. 막히면 방금 끝난 줄과 엇갈리는 줄부터 다시 보세요(장면 3·4).`,
          ] : [
            `**Start on a line with no room.** In ${T.firstZero} of ${P.clears} clears (${T.firstZeroPct}%) the first cell was on a zero-room line (sample ${T.firstZeroPctS}%); widen it to room 2 or less and it is ${T.firstTight}. A board has a median of ${T.zeroLines} zero-room lines, and they are done within the first ${T.zeroDonePct}% of the time (median ${T.zeroDoneS} s).`,
            `**Cells one line settles, on sight.** ${T.oneLinePct}% of the cells they filled were settled by the filled cells on screen and that one line's clue (moments 1, 2, 3, 5). ${T.crossPct}% needed one more cell settled first by a crossing line (moment 4), and only ${T.deepPct}% went deeper.`,
            `**It isn't the hand.** The median gap before a stroke one line settles is ${sec(T.gapOne, 'en')}, about the sample's ${sec(T.gapOneS, 'en')}; before one that needs a crossing line, ${sec(T.gapCross, 'en')} (sample ${sec(T.gapCrossS, 'en')}). The difference is the number of moves and the stops: with no ✕, a board takes a median ${P.moves} moves (sample ${S.moves}), and pauses over 5 s take ${T.pauseTime}% of the time (sample ${T.pauseTimeS}%).`,
            `**From the cells just filled to the next line.** ${T.follow}% of strokes share a row or column with the stroke before (sample ${T.followS}%), and ${T.dragStroke}% of fill strokes are drags of two cells or more (sample ${T.dragStrokeS}%).`,
            `**The long stops are about where to look.** After a pause over 5 s, ${T.pauseOne}% of the strokes needed only one line, and only ${T.followPause}% continued from the stroke before. Going by the record, the time goes into finding the next line rather than hard reasoning. When stuck, look again at the lines crossing the one you just finished (moments 3 and 4).`,
          ] },
          { type: 'p', text: ko ? `대신 틀린 칸이 표본보다 많아요(한 판 중앙값 ${P.wrong}칸, 표본 ${S.wrong}칸). 틀린 칸의 ${T.overshootPct}%는 맞게 긋던 드래그의 끝에서 한 칸 더 나간 칸이고, 중앙값 ${sec(T.fixS, 'ko')} 만에 지웠어요(${T.fix3Pct}%가 3초 안). 장면 4의 J2가 그런 칸이에요. 빨리 그리고 바로 고치는 방식이라, 따라 할 때는 드래그 끝만 조심하면 돼요.` : `The price is more wrong cells than the sample (a median ${P.wrong} per board, sample ${S.wrong}). ${T.overshootPct}% of them are one cell too far at the end of an otherwise right drag, erased after a median ${sec(T.fixS, 'en')} (${T.fix3Pct}% within 3 s). J2 in moment 4 is one. It is a draw-fast, fix-fast style; if you copy it, watch the end of each drag.` },
        ],
      },
      momentSection(loc, 4, ko ? {
        id: 'moment-wall', title: '끝난 줄의 빈칸은, ✕를 안 찍어도 벽이에요', lead: '화면에 ✕는 하나도 없어요. 그래도 끝난 줄의 빈칸을 벽으로 써서, 2행과 세로줄 셋을 3초 만에 풀었어요.',
        situation: [
          '또 다른 판, 시작 39초쯤이에요. 방금 1행 [5 5]를 B–F, J–N으로 다 칠했어요. 다음 2행의 숫자는 [3] 하나뿐이에요. 여유가 12라, 2행만 보면 한 칸도 못 정해요.',
          '1.8초 뒤 거북토끼님은 2행의 G–I를 그었어요.',
        ],
        figure: wall('ko'),
        caption: '하늘색 ✕는 확실히 빈칸이지만 실제로는 찍지 않은 칸이에요. "둔 뒤"는 그다음 3초 동안의 칸까지 보여 줘요.',
        why: [
          'B–F열과 J–N열, 열 개 모두 맨 위 숫자가 1이에요. 1행의 그 칸이 칠해졌으니 1은 거기서 끝나고, 바로 아래 2행 칸은 비어요(F2, J2가 그 예예요). A열은 이미 다 칠해서 A2도 빈칸이에요.',
          '그러면 2행에서 칠할 수 있는 칸은 G·H·I와 O뿐이에요. O는 한 칸이라 3이 못 들어가니, 3은 G–I예요.',
          '이제 H열 [5 1 1 1 1]: H1은 1행이 끝나서 빈칸, H2는 칠해졌어요. 5는 H2에서 시작해 H2–H6이에요. G열 [3 …]은 G2–G4, I열 [3 …]은 I2–I4예요.',
          'H1이 빈칸인 걸 모르면 5는 H1–H5일 수도 있어서 H3–H5까지만 확실해요. H6은 그 빈칸이 벽이 되어 줘서 정해져요.',
        ],
        engine: '2행 [3]은 2행만 보면 풀이기도 한 칸도 못 정해요. 세로줄들이 각자 정해 주는 2행의 빈칸을 넣고 나서야 G2–I2가 정해져요. 엇갈리는 줄을 한 번 거치는 수예요. H열도 H1을 빈칸으로 넣어야 H6까지 정해지고(넣지 않으면 H3–H5만), G4·I4도 같아요.',
        pattern: { see: '끝난 줄, 그리고 끝에 1이 놓인 줄들', act: '그 옆 칸을 빈칸(벽)으로 여기고 다시 밀어요. ✕를 찍지 않아도 벽은 벽이에요' },
        note: '2행을 그을 때 G–J까지 한 칸 더 나갔다가, H열을 민 직후(그은 지 1.2초 만에) J2를 지웠어요. 기록으로 보면 ✕를 찍지 않는 대신 이런 빈칸을 머릿속으로 들고 있는 것 같아요. 처음 따라 할 때는 이런 칸에만 ✕를 찍어 보는 것도 방법이에요.',
        drill: wallDrill('ko'),
      } : {
        id: 'moment-wall', title: 'A finished line\'s blanks are walls, ✕ or no ✕', lead: 'Not one ✕ on screen, yet the blanks of a finished line worked as walls: row 2 and three columns in 3 s.',
        situation: [
          'Another board, about 39 s in. Row 1 [5 5] has just been filled as B–F and J–N. Row 2\'s clue is a single [3]: 12 of room, so row 2 alone settles nothing.',
          '1.8 s later 거북토끼 drew G–I on row 2.',
        ],
        figure: wall('en'),
        caption: 'The pale cyan ✕ are surely empty but were never drawn. "After" shows the cells of the next 3 s too.',
        why: [
          'Columns B–F and J–N, ten of them, all start with a 1. Their row-1 cell is filled, so each 1 ends there and the row-2 cell below is empty (F2 and J2 are two of them). Column A is already complete, so A2 is empty too.',
          'That leaves G, H, I and O open on row 2. O is a single cell and can\'t hold a 3, so the 3 is G–I.',
          'Now column H [5 1 1 1 1]: H1 is empty (row 1 is done) and H2 is filled, so the 5 starts at H2: H2–H6. Column G [3 …] gets G2–G4, column I [3 …] I2–I4.',
          'Without knowing H1 is empty, the 5 could be H1–H5 and only H3–H5 would be sure. H6 is settled because that blank works as a wall.',
        ],
        engine: 'Row 2 [3] on its own: the solver settles nothing. Only after adding the row-2 blanks each column settles does it place G2–I2, so this takes one pass through crossing lines. Column H needs H1 as a blank to reach H6 (without it, only H3–H5), and the same goes for G4 and I4.',
        pattern: { see: 'A finished line, and lines whose end clue of 1 sits on it', act: 'Treat the cells next to them as blanks (walls) and push again. A wall is a wall even with no ✕ drawn' },
        note: 'The row-2 stroke ran one cell too far, to J2, erased right after column H was pushed (1.2 s after the stroke). Going by the record, instead of drawing ✕ they keep blanks like these in their head. When you first try this, drawing ✕ only on such cells is a fair middle way.',
        drill: wallDrill('en'),
      }),
      momentSection(loc, 5, ko ? {
        id: 'moment-ends', title: '양 끝에서부터, 숫자를 칠한 칸에 맞춰요', lead: '칠한 칸이 흩어진 긴 줄. 끝의 숫자부터 짝을 맞추니 남은 칸이 정해졌어요.',
        situation: [
          '또 다른 판, 시작 73초쯤이에요. 세로줄 K [4 4 1]에 2·4·5·13·15행이 칠해져 있어요. 여유가 4라 겹침만으로는 정해지는 칸이 없고, 칠한 칸이 위아래로 흩어져 있어요.',
          '거북토끼님은 2.8초 멈춘 뒤 K10–K12를 한 번에 긋고, 이어서 K3을 채웠어요.',
        ],
        figure: bothEnds('ko'),
        caption: '세로줄을 눕혀서 보여요. 열 번호가 실제 판의 행 번호예요.',
        why: [
          '① 맨 끝 15행이 칠해져 있어요. 두 번째 4가 12–15행이라면 그 뒤에 1이 들어갈 곳이 없어요. 그래서 15행이 마지막 1이고, 14행은 비어요.',
          '② 13행은 첫 4일 수 없어요. 2·4·5행이 첫 4를 차지하니까요. 13행은 두 번째 4이고, 14행이 비었으니 4는 13행에서 끝나요: 10–13행.',
          '③ 2·4·5행은 한 덩어리 4예요. 2행에서 5행까지가 딱 4칸이니 2–5행, 그래서 3행이 칠해져요.',
          '남은 1행, 6–9행은 모두 빈칸이에요. 숫자 셋이 모두 제자리를 찾아서 K열이 끝났어요.',
        ],
        engine: '풀이기로 K열 하나만 풀면 K3, K10–K12가 칠해지고 K1, K6–K9, K14가 비어요. 두 번째 4를 12–15행에 놓아 보면 풀이기가 "맞는 배치 없음"을 돌려줘요. 줄 하나로 정해지지만, 숫자 셋을 칠한 칸에 하나씩 맞춰 봐야 하는 수예요.',
        pattern: { see: '양 끝 가까이에 칠한 칸이 흩어진 긴 줄', act: '끝의 숫자부터 칠한 칸에 하나씩 짝지어요. 짝이 하나로 정해지면 그 사이를 채우고, 숫자 밖은 비워요' },
        note: '기록으로 보면 아래쪽(K10–K12)을 먼저, 위쪽(K3)을 나중에 칠한 순서가 위의 ①→②→③과 같아요. 끝에서 짝이 바로 정해지는 쪽부터 푼 것 같아요.',
        drill: bothEndsDrill('ko'),
      } : {
        id: 'moment-ends', title: 'From both ends, match the clues to the filled cells', lead: 'A long line with filled cells scattered. Matching from the end clue settled the rest.',
        situation: [
          'Another board, about 73 s in. Column K [4 4 1] has rows 2, 4, 5, 13 and 15 filled. With 4 of room the overlaps give nothing, and the filled cells are spread top and bottom.',
          '거북토끼 paused 2.8 s, drew K10–K12 in one stroke, then filled K3.',
        ],
        figure: bothEnds('en'),
        caption: 'The column laid on its side: the column numbers are the real board\'s row numbers.',
        why: [
          '① Row 15, the very end, is filled. If the second 4 were rows 12–15, the 1 would have nowhere to go. So row 15 is the last 1 and row 14 is empty.',
          '② Row 13 can\'t be the first 4: rows 2, 4 and 5 take that one. So row 13 is the second 4, and since row 14 is empty the 4 ends at row 13: rows 10–13.',
          '③ Rows 2, 4 and 5 are one block of 4. Row 2 to row 5 is exactly 4 cells, so rows 2–5, and row 3 is filled.',
          'Rows 1 and 6–9 are all empty. Every clue has its place and column K is done.',
        ],
        engine: 'The solver on column K alone fills K3 and K10–K12 and empties K1, K6–K9 and K14. Placing the second 4 on rows 12–15 makes it return "no arrangement fits". One line settles it, but only by matching three clues to the filled cells one by one.',
        pattern: { see: 'A long line with filled cells scattered near both ends', act: 'Pair the clues with the filled cells starting from the ends. Once a pairing is the only one, fill between and empty everything outside the clues' },
        note: 'Going by the record, the bottom (K10–K12) went first and the top (K3) after, the same order as ① → ② → ③ above: they seem to start from the end where the pairing is settled at once.',
        drill: bothEndsDrill('en'),
      }),
      {
        id: 'growth',
        title: ko ? '4주 동안의 변화' : 'Four weeks of growth',
        lead: ko ? '✕를 줄인 2주째와, 멈춤이 줄어든 3주째에 크게 빨라졌어요.' : 'Big steps in week 2, when ✕ dropped, and week 3, when the pauses shrank.',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '거북토끼님의 주별 클리어 시간 (15×15, 중앙값, 초)' : "거북토끼's clear time by week (15×15, median, seconds)", P.weeks, { unit: '' }) },
          { type: 'table', head: ko ? ['주', '클리어', '중앙값', '✕를 쓴 판', '5초+ 멈춤'] : ['Week', 'Clears', 'Median', 'Used ✕', 'Pauses 5 s+'], rows: P.weeks.map((w, i) => [ko ? `${i + 1}주째` : `Week ${i + 1}`, String(P.weekClears[i]), mmss(w, loc), `${P.xUse[i]}%`, String(P.pauses[i])]) },
          { type: 'p', text: ko ? '1주째에서 2주째로 넘어가며 ✕ 사용이 99%에서 15%로 떨어지고 1분쯤 빨라졌어요. 3주째에는 ✕는 그대로인데 멈춤이 10번에서 6번으로 줄며 또 1분쯤 빨라졌어요. 하나씩 바꿔 간 흐름이에요. 같은 기간 다른 플레이어들은 매주 88~94%가 ✕를 썼어요.' : 'From week 1 to 2, ✕ use fell from 99% to 15% and a minute came off. In week 3, ✕ stayed low while pauses fell from 10 to 6, and another minute came off. One change at a time. Over the same weeks, 88–94% of other players\' clears used ✕ every week.' },
        ],
      },
      closing(loc, {
        slug: 'ranker-geobuktokki',
        key: ko ? '한 줄씩: 여유 0 → 큰 겹침 → 끝에서 밀기. 끝난 줄의 빈칸은 ✕ 없이도 벽이에요.' : 'One line at a time: zero room, big overlaps, edge pushes. A finished line\'s blanks are walls, ✕ or not.',
        why: ko ? `거북토끼님이 칠한 칸의 ${T.oneLinePct}%는 그 줄 하나만 보면 정해지는 칸이었고, ${T.crossPct}%는 엇갈리는 줄이 정해 준 빈칸 하나가 더 필요했어요. 기록으로 보면 2위의 비결은 어려운 기술보다, 이 몇 가지 모양을 보자마자 쓰고 방금 칠한 칸에서 다음 줄로 넘어가는 데 있어요.` : `${T.oneLinePct}% of the cells 거북토끼 filled were settled by that one line, and ${T.crossPct}% needed one blank settled by a crossing line. Going by the record, the #2 secret is not a hard technique: it is using these few shapes on sight and moving from the newest cells to the next line.`,
        games: [
          { href: '/nonogram', label: ko ? '노노그램 하러 가기' : 'Play Nonogram', sub: ko ? '15×15 타임 챌린지' : '15×15 time challenge' },
          { href: '/nonogram/guide', label: ko ? '노노그램 공략' : 'Nonogram guide', sub: ko ? '겹침, 끝 밀기, 닿지 않는 칸' : 'Overlap, edge push, unreachable cells' },
        ],
        related: ['ranker-goguma', 'ranker-xogh'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `거북토끼님의 노노그램 15×15 클리어 ${P.clears}판의 칸 순서와 시간.`,
      '비교 표본: 다른 플레이어들의 15×15 클리어 2,500판.',
      '"여유"와 겹침의 정의: 노노그램 공략(/nonogram/guide)의 기술과 같아요.',
      '결정적 장면과 "빠른 이유"의 비율은 모든 칸을 사이트의 줄 풀이기(solveLine)로 다시 풀어 확인했어요. 장면의 판은 지금도 도전할 수 있는 맵이라 줄 몇 개만 잘라 실었고, 연습 줄은 이 글을 위해 따로 만든 줄이에요.',
    ] : [
      `The order and timing of every cell in 거북토끼's ${P.clears} Nonogram 15×15 clears.`,
      'Comparison sample: 2,500 15×15 clears by other players.',
      'Room and overlap are defined as in the Nonogram guide (/nonogram/guide).',
      'The key moments and the shares under "Why it\'s fast" were checked by re-solving every cell with the site\'s line solver (solveLine). The moments\' boards are maps still in play, so only a few lines are shown; the practice lines were made for this post.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-geobuktokki',
  category: 'players',
  games: ['nonogram'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
