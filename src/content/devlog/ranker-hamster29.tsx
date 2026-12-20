// 고수들의 비법: 불쌍한 햄스터29님의 누리카베·스타배틀·러시아장기. Built around 결정적 장면: moments from the player's
// own records (2026-12-20). Logic maps stay live, so the puzzle moments show small crops of the real position (only
// what was on the board) and the drills are practice boards; each was checked with the site's own rules
// (src/lib/nurikabe.ts plain rules, src/lib/starbattle.ts rules and solution counter). The Russian Janggi boards are
// games against the 매우 어려움 AI, shown whole, every candidate move read with src/lib/russianJanggiHell.ts.
// Aggregates are the player's own clears and games and other players' (comparisons are aggregates only). No ids of
// any kind. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import type { GridCell, GridData, GridFrame } from '@/components/devlog/boards';
import { type Action, type RJState, applyAction, initialState } from '@/lib/russianJanggi';
import { STAR_TINTS } from '@/lib/starbattle';
import { HAMSTER_RJ_COVER, HAMSTER_RJ_DRILL, HAMSTER_RJ_LIFT } from './data/replays/hamster29-rj';
import { type Loc, baseSources, closing, momentSection, versus, weekly } from './masters-kit';

const NURI = { clears: 171, med: 39, best: 21, others: 106, weeks: [47, 37], first: 1.2 };
const STAR = { clears: 573, med: 46, best: 16, others: 71, weeks: [66, 51, 41, 30, 23], first10: 80, last10: 28, firstMove: 1.8, firstMoveS: 2.4, drag: 49, dragS: 41, burst: 67, burstS: 60, wrong: 0, wrongS: 1, erase: 1, eraseS: 2 };
const RJ = { hard: [97, 72], hardAvg: 32.3, hell: [21, 11], hellAvg: 17.4, hellWeeks: [[8, 2], [13, 9]] };
const AI = { gradation: [15, 15, 41.2], morris: [13, 13, 56], monorail: [27, 25, 54] };
const PROP = { days: 22, perfect: 18 };
const TOP = { top10: 15, top3: 5 };
const pct = (w: number, n: number) => Math.round((100 * w) / n);
const sec = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };

// ── Read off the move records (counts and seconds)
// 누리카베, all 171 clears (10×10): painted the whole board with stones before the first dot, the paint time, the
// clears whose paint starts on row 1, whose first dot is on rows 9–10, gaps while carving, 2 s+ pauses, dots put on a
// sea cell and taken back (medians per board).
const NT = { clears: 171, fillFirst: 169, fillS: 7.6, fromTop: 168, carveBottom: 110, carveGap: 0.57, longs: 4, longPct: 36, wrongDots: 3 };
// 스타배틀, the 377 clears with move records: first moves that are a ✕ on a cell whose stone would wipe out a whole
// region, boards with a ✕ that needs two (or three) lines read together, 2 s+ pauses per board, and the share of moves
// after such a pause that are ✕.
const ST = { runs: 377, touchFirst: 263, groupBoards: 218, longs: 6, thinkX: 82 };
// 러시아장기, the 11 매우 어려움 wins with a record: the player's moves after the first, all winning by the engine; the
// positions with a single winning move; of those, lifts of the centre large; the AI's small cups and how many were
// covered with a medium on the next move.
const RJE = { wins: 11, moves: 63, only: 15, lifts: 6, small: 17, coveredM: 7 };
// The moments: 1 a quick clear (paint 7.6 s, J9 at 8.8 s, 21 dots), 2 another clear (F8 at 10.1 s, taken back
// 1.2 s later; E8–E7–E6 0.25 s apart), 3 a Star Battle clear (first move at 4.3 s, 11 ✕ in 1.2 s, A3 at 6.6 s);
// 4, 5 and the drill: legal moves read by the engine (23 / 22 / 23), how many lose on the AI's very next move.
const M1 = { fill: 7.6, j9: 8.8, after: 1.2, dots: 21 };
const M2 = { f8: 10.1, back: 1.2, gap: 0.25 };
const M3 = { look: 4.3, xs: 11, xsS: 1.2, star: 6.6 };
const E4 = { n: 23, next: 18 };
const E5 = { n: 22, next: 18 };
const ED = { n: 23 };

// ── Boards ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const LET = 'ABCDEFGHIJ';
const span = (from: number, len: number) => Array.from({ length: len }, (_, i) => String(from + i));
const cols = (from: string, len: number) => LET.slice(LET.indexOf(from), LET.indexOf(from) + len).split('');

// 누리카베: one string per row; '#' a stone (sea), 'o' a dot (land), a digit a number, '.' empty.
const DOT = '#6fae3a';
const nuriFrame = (rows: string[]): GridFrame => ({
  cells: rows.join('').split('').map((ch): GridCell => (ch === '#' ? { k: 'black' } : ch === 'o' ? { k: 'dot', color: DOT } : ch >= '1' && ch <= '9' ? { t: ch } : null)),
});
const nuri = (data: Omit<GridData, 'frames'>, frames: string[][]) => ({ kind: 'grid' as const, data: { ...data, frames: frames.map(nuriFrame) } });

// 스타배틀: region letters per row (a–j: tinted by region), and marks per row ('x' ✕, '*' a stone, '.' empty).
const starData = (regions: string[], marks: string[][], labels: { colLabels?: string[]; rowLabels?: string[] }) => {
  const reg = regions.join('').split('').map((ch) => ch.charCodeAt(0) - 97);
  return {
    kind: 'grid' as const,
    data: {
      rows: regions.length, cols: regions[0].length, regions: reg, ...labels,
      frames: marks.map((m) => ({ cells: m.join('').split('').map((ch, i): GridCell => ({ fill: STAR_TINTS[reg[i] % STAR_TINTS.length], ...(ch === 'x' ? { k: 'cross' as const, color: '#5b5f6b' } : ch === '*' ? { k: 'discB' as const } : {}) })) })),
    } satisfies GridData,
  };
};

// 러시아장기: the cups on top of each cell (bottom row = row 1); red = 햄스터29님, blue = the AI.
const RED = '#e5484d', BLUE = '#2f6fe8';
const CUP = { ko: ['소', '중', '대'], en: ['S', 'M', 'L'] };
const rjStates = (moves: readonly Action[]) => { const out: RJState[] = [initialState(0)]; for (const m of moves) out.push(applyAction(out[out.length - 1], m)); return out; };
const rjSpec = (moves: readonly Action[], at: number[], loc: Loc) => {
  const st = rjStates(moves);
  return {
    kind: 'grid' as const,
    data: {
      rows: 3, cols: 3, rowLabels: ['3', '2', '1'], theme: 'dark' as const,
      frames: at.map((k): GridFrame => ({ cells: st[k].board.map((stack): GridCell => { const p = stack[stack.length - 1]; return p ? { k: 'piece', t: CUP[loc][p.size], color: p.owner === 0 ? RED : BLUE } : null; }) })),
    } satisfies GridData,
  };
};
const A3 = [0, 0], B3 = [0, 1], C3 = [0, 2], B2 = [1, 1], C2 = [1, 2], A1 = [2, 0], B1 = [2, 1], C1 = [2, 2];

// ── 결정적 장면 1: a quick clear, the corner 2×2 after painting (crop F–J, rows 6–10)
const N1 = { colLabels: cols('F', 5), rowLabels: span(6, 5) };
const N1B = ['#####', '##3##', '2###2', '##1##', '2####'];
const N1A = ['#####', '##3##', '2###2', '##1#o', '2####'];
const paintCarve = (loc: Loc) => (
  <KeyMoment locale={loc} spec={nuri({ rows: 5, cols: 5, ...N1 }, [N1B, N1A])} before={0} after={1}
    hlBefore={{ cells: [[3, 3], [4, 3], [4, 4], [3, 2]], move: [[3, 4]] }}
    hlAfter={{ cells: [[2, 4]] }}
    caption={loc === 'ko'
      ? ['칠하기가 끝난 판이에요. 구석의 2×2(I9·J9·I10·J10)가 찡그려요. H9는 1, J8은 2예요.', 'J9에 점. J8의 2와 이어지는 섬 칸이에요.']
      : ['The board right after the paint. The corner 2×2 (I9, J9, I10, J10) is frowning. H9 is a 1, J8 a 2.', 'A dot on J9: the island cell that joins the 2 on J8.']} />
);
// Drill 1: a 5×5 practice board, every cell but the numbers painted.
const paintDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={nuri({ rows: 5, cols: 5 }, [['#1###', '#####', '2##3#', '####2', '##1##']])}
      hl={{ cells: [[3, 0], [3, 1], [4, 0], [4, 1]], labels: [{ cell: [4, 1], text: 'A' }, { cell: [3, 0], text: 'B' }, { cell: [4, 0], text: 'C' }] }}
      question={ko ? '작은 연습 판이에요. 숫자 칸만 빼고 모두 돌로 칠했어요. 왼쪽 아래 2×2(A4·B4·A5·B5)에서 섬이 되는 칸은?' : 'A small practice board, every cell but the numbers painted with stones. In the bottom-left 2×2 (A4, B4, A5, B5), which cell is island?'}
      choices={ko ? [
        { label: 'A', correct: false, text: 'B5', why: 'B5는 C5의 1 바로 옆이라 바다예요. 1은 숫자 칸 하나로 섬이 끝나서 둘레가 모두 바다예요.' },
        { label: 'B', correct: true, text: 'A4', why: 'B5는 1 옆이라 바다, B4와 A5는 어느 숫자도 닿지 않아 바다예요(A3의 2는 한 칸만 더 갈 수 있어요). 세 칸이 바다니 2×2를 깨는 A4가 섬이에요. 장면 1과 같은 모양이에요.' },
        { label: 'C', correct: false, text: 'A5', why: 'A5는 A3의 2에서 두 칸 떨어져 있어요. 2는 한 칸만 더 늘 수 있으니 닿지 않아요. 바다예요.' },
      ] : [
        { label: 'A', correct: false, text: 'B5', why: 'B5 is right next to the 1 on C5, so it is sea: a 1 is a whole island by itself, and everything around it is sea.' },
        { label: 'B', correct: true, text: 'A4', why: 'B5 is next to the 1, and no number reaches B4 or A5 (the 2 on A3 grows by one cell only): all three are sea. So A4, the cell that breaks the 2×2, is island. The same shape as moment 1.' },
        { label: 'C', correct: false, text: 'A5', why: 'A5 is two steps from the 2 on A3, which grows by one cell only. Nothing reaches it: sea.' },
      ]} />
  );
};

// ── 결정적 장면 2: the 4 with one way out (crop C–H, rows 6–10); F8 was tried first and taken back
const N2 = { colLabels: cols('C', 6), rowLabels: span(6, 5) };
const N2B = ['######', '2#####', '#4##2#', '#####2', '#3oo##'];
const N2A = ['##o###', '2#o#o#', '#4o#2#', '#####2', '#3oo##'];
const oneWay = (loc: Loc) => (
  <KeyMoment locale={loc} spec={nuri({ rows: 5, cols: 6, ...N2 }, [N2B, N2A])} before={0} after={1}
    hlBefore={{ cells: [[2, 0], [1, 1], [3, 1]], move: [[2, 2]], labels: [{ cell: [2, 3], text: '✕', tone: 'q' }] }}
    hlAfter={{ cells: [[2, 1]], move: [[1, 4]] }}
    caption={loc === 'ko'
      ? ['D8의 4 둘레예요. C8과 D7은 C7의 2에도, D9는 D10의 3에도 닿아요(하늘색). 핑크 ✕는 먼저 점을 찍었다가 되돌린 F8이에요.', 'G7에 점, 이어서 E8·E7·E6. 4는 E열을 따라 위로 자랐어요.']
      : ['Around the 4 on D8. C8 and D7 also touch the 2 on C7, and D9 the 3 on D10 (cyan). The pink ✕ is F8, dotted first and then taken back.', 'A dot on G7, then E8, E7, E6: the 4 grows up column E.']} />
);

// ── 결정적 장면 3: two regions inside two rows (crop D–J, rows 1–3)
const SBR = ['ccbaaaa', 'fbbdadd', 'fdddddd'];
const SBB = ['.......', '...x...', '.......'];
const SBA = ['xx.....', 'x..x.xx', '.......'];
const twoRows = (loc: Loc) => (
  <KeyMoment locale={loc} spec={starData(SBR, [SBB, SBA], { colLabels: cols('D', 7), rowLabels: span(1, 3) })} before={0} after={1}
    hlBefore={{ cells: [[0, 2], [1, 1], [1, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 4]], move: [[0, 0], [0, 1], [1, 0], [1, 5], [1, 6]] }}
    hlAfter={{ cells: [[0, 2], [1, 1], [1, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 4]] }}
    caption={loc === 'ko'
      ? ['하늘색이 두 구역이에요. G1–J1·H2 구역과 F1·E2·F2 구역은 둘 다 1·2행 안에만 있어요. G2의 ✕는 첫 수예요.', '1·2행에서 두 구역 밖의 칸은 모두 ✕. 그림 밖의 A1–C1, A2–C2까지 11칸을 1.2초 만에 쳤어요.']
      : ['Cyan marks the two regions. G1–J1 + H2 and F1 + E2 + F2 both lie inside rows 1 and 2 only. The ✕ on G2 was the first move.', 'Every cell of rows 1–2 outside the two regions is ✕. Counting A1–C1 and A2–C2, off the picture, that is 11 cells in 1.2 s.']} />
);
// Drill 2: a 6×6 practice board with several answers.
const DR = ['aaaaaa', 'aeeeef', 'adddef', 'ddddcc', 'dbddcc', 'dbbbcc'];
const twoRowsDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={starData(DR, [['......', '......', '......', '......', '......', '......']], {})}
      hl={{ labels: [{ cell: [1, 2], text: 'A' }, { cell: [3, 0], text: 'B' }, { cell: [2, 2], text: 'C' }] }}
      question={ko ? '작은 연습 판이에요(6×6, 줄·세로줄·구역마다 바둑알 하나). 2·3행을 보세요. 확실히 ✕인 칸은?' : 'A small practice board (6×6, one stone per row, column and region). Look at rows 2 and 3. Which cell is surely ✕?'}
      choices={ko ? [
        { label: 'A', correct: false, text: 'C2', why: 'C2는 B2–E2·E3 구역의 칸이라 바둑알이 올 수 있어요. 실제로 C2에 바둑알이 놓이는 답도 있어요.' },
        { label: 'B', correct: false, text: 'A4', why: 'A4는 2·3행 밖이라 이 기술과 상관없어요. A4에 바둑알이 놓이는 답도 있어요.' },
        { label: 'C', correct: true, text: 'C3', why: 'B2–E2·E3 구역과 F2·F3 구역은 2·3행 안에만 있어요. 두 줄에 들어가는 바둑알 두 개를 이 두 구역이 다 쓰니, 2·3행의 나머지(A2, A3–D3)는 모두 ✕예요. 장면 3과 같은 모양이에요.' },
      ] : [
        { label: 'A', correct: false, text: 'C2', why: 'C2 belongs to the B2–E2 + E3 region, so a stone can go there. Some answers do put it on C2.' },
        { label: 'B', correct: false, text: 'A4', why: 'A4 is outside rows 2–3, so this technique says nothing about it. Some answers put a stone on A4.' },
        { label: 'C', correct: true, text: 'C3', why: 'The B2–E2 + E3 region and the F2 + F3 region lie only in rows 2–3. They use up both stones of those two rows, so the rest of rows 2–3 (A2, A3–D3) is ✕. The same shape as moment 3.' },
      ]} />
  );
};

// ── 결정적 장면 4: cover the AI's small cup with a medium (before move 4 / after it)
const cover = (loc: Loc) => (
  <KeyMoment locale={loc} spec={rjSpec(HAMSTER_RJ_COVER, [4, 5], loc)} before={0} after={1}
    hlBefore={{ cells: [A3, C3], move: [C3] }}
    hlAfter={{ cells: [C2, A1] }}
    caption={loc === 'ko'
      ? ['AI(파랑)가 A3(대)·C3(소)를 잡고 B3를 노려요. B2와 C1의 빨강은 햄스터29님의 큰 말이에요.', 'C3를 중간 말로 덮었어요. 3행이 끊기고, C1·C3(C2가 빔)와 B2·C3(A1이 빔), 두 줄이 동시에 생겼어요.']
      : ['The AI (blue) holds A3 (L) and C3 (S) and wants B3. The red cups on B2 and C1 are 햄스터29\'s larges.', 'C3 covered with a medium: row 3 is broken, and two lines appear at once, C1–C3 (C2 open) and B2–C3 (A1 open).']} />
);
// Drill 4: another win, before move 8. The AI wants C1 (A3–B2–C1).
const coverDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={0} spec={rjSpec(HAMSTER_RJ_DRILL, [8], loc)}
      hl={{ cells: [A3, B2], labels: [{ cell: C1, text: 'A' }, { cell: A3, text: 'B' }, { cell: B3, text: 'C' }] }}
      question={ko
        ? '다른 승리 판의 한 장면이에요. AI(파랑)가 A3(소)·B2(대)로 대각선의 C1을 노려요. AI 손에는 큰 말 1·작은 말 1, 햄스터29님 손에는 중간 2·작은 1이 남았어요. B3·B1의 빨강 큰 말 밑에는 파랑 중간 말이 깔려 있어요. 이기는 수는?'
        : 'A moment from another win. The AI (blue) holds A3 (S) and B2 (L) and wants C1 on the diagonal. The AI has one large and one small in hand; 햄스터29 has two mediums and a small. Under the red larges on B3 and B1 sit blue mediums. Which move wins?'}
      choices={ko ? [
        { label: 'A', correct: false, text: 'C1을 중간 말로 막기', why: 'AI가 마지막 큰 말로 C1을 덮으면 대각선이 완성돼요. 엔진으로 보면 바로 다음 수에 져요.' },
        { label: 'B', correct: true, text: 'A3의 작은 말을 중간 말로 덮기', why: `대각선이 끊기고, A3·B3로 3행에 빨강이 둘이 돼요(C3가 빔). AI는 마지막 큰 말을 써야 해요(C3를 막거나 A3를 덮거나). 실제 판에서는 C3를 막았고, 햄스터29님은 A1에 중간 말을 두어 A2와 C1 두 곳을 노렸어요. 엔진으로 보면 ${ED.n}가지 수 가운데 이기는 수는 이것 하나예요. 실제 판도 이렇게 이겼어요(마지막은 B3의 큰 말을 C1로).` },
        { label: 'C', correct: false, text: 'B3의 큰 말을 C1로 옮겨 막기', why: 'B3를 들면 밑의 파랑 중간 말이 드러나요. A3·B3가 파랑이 되고 C3가 비어서, AI가 작은 말을 C3에 놓으면 3행이 완성돼요.' },
      ] : [
        { label: 'A', correct: false, text: 'Block C1 with a medium', why: 'The AI covers C1 with its last large and the diagonal is complete. By the engine it loses on the very next move.' },
        { label: 'B', correct: true, text: 'Cover the small on A3 with a medium', why: `The diagonal is broken, and A3 + B3 give red two in row 3 (C3 open). The AI has to spend its last large (block C3 or cover A3). In the game it blocked C3, and 햄스터29 put a medium on A1, threatening two cells, A2 and C1. By the engine it is the only winning move of ${ED.n}. The real game was won this way (the last move: the large from B3 to C1).` },
        { label: 'C', correct: false, text: 'Move the large from B3 to block C1', why: 'Lifting B3 shows the blue medium under it: A3 and B3 turn blue with C3 open, and the AI drops its small on C3 to finish row 3.' },
      ]} />
  );
};

// ── 결정적 장면 5: lift the centre large onto the AI's medium (before move 8 / after it)
const lift = (loc: Loc) => (
  <KeyMoment locale={loc} spec={rjSpec(HAMSTER_RJ_LIFT, [8, 9], loc)} before={0} after={1}
    hlBefore={{ cells: [A3, B1], move: [B2, B3] }}
    hlAfter={{ cells: [B2] }}
    caption={loc === 'ko'
      ? ['AI가 A3(대)·B3(중)로 C3를 노려요. 빨강 큰 말은 B2(밑이 빔)와 B1(밑에 파랑 중간 말)에 있어요.', 'B2의 큰 말을 B3로 옮겨 파랑 중간 말을 덮었어요. B3·B1에 빨강 큰 말, 가운데 B2가 비었어요.']
      : ['The AI wants C3 with A3 (L) and B3 (M). The red larges sit on B2 (nothing under it) and B1 (a blue medium under it).', 'The large on B2 moves onto the blue medium on B3. Red larges on B3 and B1, and the centre B2 is now empty.']} />
);

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko
        ? '불쌍한 햄스터29님의 누리카베·스타배틀·러시아장기 공략법 — 다 칠하고 파내기, 두 줄에 갇힌 두 구역, 막지 말고 덮기: 결정적 장면 5개 | 고수들의 비법'
        : "불쌍한 햄스터29's Nurikabe, Star Battle & Russian Janggi playbook: paint then carve, two regions in two rows, cover don't block, five key moments | Masters' secrets",
      description: ko
        ? '누리카베 1위, 러시아장기 2위, 스타배틀 3위 불쌍한 햄스터29님의 실제 판에서 고른 결정적 장면 5개. 판을 다 칠하고 섬을 파내는 누리카베, 두 줄 안에 갇힌 두 구역, 매우 어려움 AI를 이긴 "막지 말고 덮기"를 판 그림과 풀이 규칙·엔진 확인으로 짚고, 따라 해 보는 연습 판을 붙였어요.'
        : 'Five key moments from real games of 불쌍한 햄스터29, #1 in Nurikabe, #2 in Russian Janggi and #3 in Star Battle: painting the whole board and carving the islands, two regions locked in two rows, and "cover, don\'t block" against the hardest AI, with the board, the rule or engine check, and practice boards.',
      keywords: ko ? ['누리카베 공략', '누리카베 잘하는 법', '스타배틀 공략', '스타배틀 두 줄 두 구역', '러시아장기 공략', '러시아장기 매우 어려움 이기는 법', '불쌍한 햄스터29', '고수들의 비법'] : ['Nurikabe strategy', 'Star Battle tips', 'Russian Janggi strategy', 'Gobblet strategy', 'PUZZLTHINK'],
    },
    title: ko ? '불쌍한 햄스터29님의 누리카베·스타배틀·러시아장기 공략법' : "불쌍한 햄스터29's Nurikabe, Star Battle & Russian Janggi playbook",
    lead: ko ? '바다를 먼저 다 칠하고, 줄 두 개를 함께 보고, 막는 대신 덮어요.' : 'Paint the whole sea first, read two lines together, and cover instead of blocking.',
    intro: ko ? [
      `불쌍한 햄스터29님은 **누리카베 1위, 러시아장기 2위, 히토리 2위, 스타배틀 3위**예요. 10위 안에 든 순위표가 ${TOP.top10}개예요. 퍼즐만 잘하는 사람, 대전만 잘하는 사람은 많지만 둘 다 상위권인 경우는 드물어요.`,
      `러시아장기 매우 어려움 AI를 상대로 모든 플레이어의 승률은 ${RJ.hellAvg}%인데, 햄스터29님은 ${RJ.hell[0]}판 중 **${RJ.hell[1]}판**을 이겼어요. 스타배틀은 5주 동안 주별 중앙값이 ${sec(STAR.weeks[0], 'ko')}에서 **${sec(STAR.weeks[4], 'ko')}**로 줄었어요. 이 글은 세 게임의 실제 기록에서 고른 **결정적 장면 다섯 개**로, 그 수가 왜 정답인지와 무엇을 보고 정했는지를 짚어요.`,
    ] : [
      `불쌍한 햄스터29 is **#1 in Nurikabe, #2 in Russian Janggi and Hitori, #3 in Star Battle**, and top 10 on ${TOP.top10} rankings. Plenty of players are strong at puzzles or at matches; being near the top in both is rare.`,
      `Against Russian Janggi's hardest AI, players win ${RJ.hellAvg}% of games; 햄스터29 won **${RJ.hell[1]} of ${RJ.hell[0]}**. In Star Battle their weekly median fell from ${sec(STAR.weeks[0], 'en')} to **${sec(STAR.weeks[4], 'en')}** over five weeks. This post walks through **five key moments** from real records of the three games: why each move was right and what it was read from.`,
    ],
    summary: ko
      ? `누리카베 1위·러시아장기 2위·스타배틀 3위. 결정적 장면 5개와 연습 판 3개. 스타배틀 5주 만에 ${sec(STAR.weeks[0], 'ko')} → ${sec(STAR.weeks[4], 'ko')}, 러시아장기 매우 어려움 ${RJ.hell[1]}/${RJ.hell[0]}승.`
      : `#1 Nurikabe, #2 Russian Janggi, #3 Star Battle. Five key moments and three practice boards; Star Battle ${sec(STAR.weeks[0], 'en')} → ${sec(STAR.weeks[4], 'en')} in five weeks, ${RJ.hell[1]}/${RJ.hell[0]} vs the hardest Russian Janggi AI.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '누리카베 클리어 (중앙값)' : 'Nurikabe clear (median)', me: sec(NURI.med, loc), all: sec(NURI.others, loc) },
            { label: ko ? '스타배틀 클리어 (중앙값)' : 'Star Battle clear (median)', me: sec(STAR.med, loc), all: sec(STAR.others, loc) },
            { label: ko ? '러시아장기 매우 어려움 승률' : 'Russian Janggi, hardest AI', me: `${pct(RJ.hell[1], RJ.hell[0])}%`, all: `${RJ.hellAvg}%` },
            { label: ko ? '러시아장기 어려움 승률' : 'Russian Janggi, hard AI', me: `${pct(RJ.hard[1], RJ.hard[0])}%`, all: `${RJ.hardAvg}%` },
          ], ko ? ['햄스터29님', '다른 플레이어'] : ['this player', 'others']) },
          { type: 'p', text: ko ? `누리카베는 ${NURI.clears}판을 깼고 가장 빠른 판은 ${sec(NURI.best, 'ko')}, 스타배틀은 ${STAR.clears}판에 가장 빠른 판 ${sec(STAR.best, 'ko')}이에요. 어려움 AI를 상대로는 그라데이션 ${AI.gradation[0]}전 ${AI.gradation[1]}승(평균 ${AI.gradation[2]}%), 나인 멘스 모리스 ${AI.morris[0]}전 ${AI.morris[1]}승(평균 ${AI.morris[2]}%), 모노레일 ${AI.monorail[0]}전 ${AI.monorail[1]}승(평균 ${AI.monorail[2]}%)이에요. 명제 바둑 오늘의 3문제는 ${PROP.days}일 중 ${PROP.perfect}일을 모두 맞혔어요.` : `${NURI.clears} Nurikabe clears, the fastest in ${sec(NURI.best, 'en')}; ${STAR.clears} Star Battle clears, the fastest in ${sec(STAR.best, 'en')}. Against the hard AI: Gradation ${AI.gradation[1]}–0 in ${AI.gradation[0]} (average ${AI.gradation[2]}%), Nine Men's Morris ${AI.morris[1]} of ${AI.morris[0]} (average ${AI.morris[2]}%), Monorail ${AI.monorail[1]} of ${AI.monorail[0]} (average ${AI.monorail[2]}%). In Proposition Go's daily three, they got all three on ${PROP.perfect} of ${PROP.days} days.` },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-paint-carve', title: '누리카베: 판을 다 칠하고, 찡그린 구석부터 파내요', lead: '숫자 칸만 빼고 판 전체를 돌로 칠한 뒤, 첫 점은 오른쪽 아래 구석의 2×2에 찍었어요.',
        situation: [
          `빨리 깬 판 하나의 시작이에요. 햄스터29님은 판을 열자마자 숫자 칸만 빼고 모든 칸을 돌(바다)로 칠해요. 대개 손을 떼지 않고 한 번에 끌어요. 이 판에서는 칠하기에 ${M1.fill}초가 걸렸어요.`,
          `돌로 가득 찬 판에서는 2×2로 뭉친 돌이 모두 찡그려요. 이제 할 일은 섬이 될 칸에 점을 찍어 찡그림을 하나씩 지우는 거예요. 첫 점은 칠하기를 마치고 ${M1.after}초 뒤, 오른쪽 아래 구석이었어요.`,
        ],
        figure: paintCarve('ko'),
        caption: '판의 일부(F–J열, 6–10행)를 잘라 보여요. "둔 뒤"를 누르면 점이 찍힌 판이 보여요.',
        why: [
          'I9는 H9의 1 바로 옆이에요. 1은 숫자 칸 하나로 섬이 끝나니, 둘레는 모두 바다예요.',
          'I10과 J10은 어느 숫자에서도 닿지 않아요. J8의 2와 F10의 2는 한 칸씩만 더 갈 수 있어 거기까지 못 가요. 닿지 않는 칸은 바다예요.',
          '그러면 구석 2×2의 네 칸 중 세 칸이 바다로 정해져요. 넷 다 바다면 규칙 위반이니, 남은 J9는 섬이어야 해요.',
        ],
        engine: `사이트의 누리카베 풀이기 규칙으로 확인했어요. 숫자만 있는 판에서 풀이기도 I9를 "1의 둘레", I10·J10을 "닿지 않는 칸"으로 바다로 정한 뒤, J9를 "2×2 금지"로 섬으로 정해요. J9를 바다로 두면 바로 모순이에요. 이 판은 점 ${M1.dots}개를 하나도 틀리지 않고 끝났어요.`,
        pattern: { see: '돌로 다 칠한 판의 구석에서 찡그리는 2×2', act: '네 칸 중 1 옆 칸과 숫자가 못 닿는 칸을 지우고, 남은 한 칸에 점' },
        note: `기록으로 보면 햄스터29님은 칠하기가 끝난 아래쪽에서 바로 파내기를 시작하는 것 같아요. ${NT.clears}판 중 ${NT.carveBottom}판에서 첫 점이 9·10행이었어요. 칠하기는 ${NT.fromTop}판이 1행에서 시작해 아래로 내려가요.`,
        drill: paintDrill('ko'),
      } : {
        id: 'moment-paint-carve', title: 'Nurikabe: paint the whole board, carve from the frowning corner', lead: 'Every cell but the numbers painted as stones, then the first dot on the 2×2 in the bottom-right corner.',
        situation: [
          `The start of one of their quick clears. 햄스터29 opens every board by painting every cell except the numbers as stones (sea), usually in one drag without lifting the finger. On this board the paint took ${M1.fill} s.`,
          `On a board full of stones, every 2×2 block of stones frowns. What is left is to dot the island cells and clear the frowns one by one. The first dot came ${M1.after} s after the paint, in the bottom-right corner.`,
        ],
        figure: paintCarve('en'),
        caption: 'A crop of the board (columns F–J, rows 6–10). Press "After" to see the dot.',
        why: [
          'I9 is right next to the 1 on H9. A 1 is a whole island by itself, so everything around it is sea.',
          'No number reaches I10 or J10. The 2s on J8 and F10 grow by one cell each, not far enough. Cells nothing can reach are sea.',
          'That settles three of the corner 2×2\'s four cells as sea. Four would break the rule, so the last one, J9, must be island.',
        ],
        engine: `Checked with the rules of the site's Nurikabe solver. From the numbers alone it also makes I9 sea ("around a 1") and I10, J10 sea ("out of reach"), then J9 island ("no 2×2 sea"). J9 as sea is an immediate contradiction. This board ended with ${M1.dots} dots and not one of them wrong.`,
        pattern: { see: 'A frowning 2×2 in a corner of the painted board', act: 'Strike the cell by a 1 and the cells no number reaches; dot the one that is left' },
        note: `Going by the record, 햄스터29 starts carving right where the paint ends, at the bottom: on ${NT.carveBottom} of ${NT.clears} clears the first dot is on row 9 or 10. The paint starts on row 1 on ${NT.fromTop} of them and runs down.`,
        drill: paintDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-one-way', title: '누리카베: 숫자 옆이 셋 막히면, 남은 한 칸이 섬이에요', lead: `2에 점을 먼저 찍었다가 ${M2.back}초 만에 되돌렸어요. 옆의 4에 나갈 길이 하나뿐이었거든요.`,
        situation: [
          `다른 판의 중반, 다 칠한 판을 파내는 중이에요. 아래쪽 D10의 3은 E10·F10과 함께 이미 섬을 다 채웠어요.`,
          `햄스터29님은 G8의 2에 F8로 점을 찍었어요. 2는 두 칸이 되자 웃었지만, ${M2.back}초 뒤 F8을 다시 돌로 되돌리고 G7에 점을 찍었어요. 이어서 E8·E7·E6에 ${M2.gap}초 간격으로 점을 찍었어요.`,
        ],
        figure: oneWay('ko'),
        caption: '판의 일부(C–H열, 6–10행)를 잘라 보여요.',
        why: [
          'D8의 4 둘레는 C8, D7, D9, E8 네 칸이에요. C8과 D7은 C7의 2에도, D9는 D10의 3에도 닿아요. 섬이 되면 두 숫자가 붙어 버리니 셋 다 바다예요.',
          '그래서 4가 자랄 길은 E8 하나뿐이에요. E8은 섬이에요.',
          'E8이 4의 섬이 되면 F8은 4의 섬과 G8의 2 사이에 끼어요. 그래서 F8은 바다이고, 처음 찍은 점은 틀린 수였어요. G8의 2는 H8·G9도 H9의 2와 닿아 막혀 있어서, 남은 G7로 가요.',
          '4의 섬(D8·E8)에서 다시 나갈 곳은 E7뿐이에요. E9는 다 찬 3의 둘레, D7과 F8은 바다예요. E7 다음에도 F7이 G7(2의 섬)과 닿아 막히니 E6이에요. 길이 하나씩만 열린 통로라 끝까지 따라가면 돼요.',
        ],
        engine: '사이트 풀이기 규칙으로 확인했어요. 그때 판에서 E8은 "나갈 길이 하나뿐인 섬"으로 섬이 되고, F8에 점을 두면 풀이기가 모순을 찾아요. E7, E6도 같은 규칙이 이어서 정해요. F8은 틀린 시도였지만, 다른 수를 두기 전에 스스로 되돌렸어요.',
        pattern: { see: '숫자 둘레 네 칸 중 셋이 다른 숫자와도 닿아 있음', act: '남은 한 칸에 점. 그다음 칸도 길이 하나뿐인지 이어서 세어 봐요' },
        note: `기록으로 보면 햄스터29님은 한 판에 바다 칸에 점을 찍었다가 되돌리는 일이 중앙값 ${NT.wrongDots}번 있어요. 다 칠한 판에서는 점 하나를 찍고 지우는 데 드는 손이 적어서, 찍어 보고 둘레를 다시 세는 식으로 확인하는 것 같아요.`,
      } : {
        id: 'moment-one-way', title: 'Nurikabe: three sides of a number blocked, the fourth is island', lead: `A dot went on the 2 first and was taken back ${M2.back} s later: the 4 next door had only one way out.`,
        situation: [
          `Midway through another clear, carving the painted board. At the bottom, the 3 on D10 has already filled its island with E10 and F10.`,
          `햄스터29 gave the 2 on G8 a dot on F8. The 2 smiled at two cells, but ${M2.back} s later F8 went back to a stone and the dot went on G7. Then E8, E7 and E6, ${M2.gap} s apart.`,
        ],
        figure: oneWay('en'),
        caption: 'A crop of the board (columns C–H, rows 6–10).',
        why: [
          'The 4 on D8 has four neighbours: C8, D7, D9, E8. C8 and D7 also touch the 2 on C7, and D9 the 3 on D10. As island they would join two numbers, so all three are sea.',
          'So the 4 can only grow through E8: E8 is island.',
          'With E8 in the 4\'s island, F8 sits between that island and the 2 on G8, so F8 is sea: the first dot was wrong. The 2 on G8 is also blocked at H8 and G9 (both touch the 2 on H9), so it takes G7.',
          'From the 4\'s island (D8, E8) the only way on is E7: E9 borders the full 3, and D7 and F8 are sea. After E7, F7 touches G7 (the 2\'s island), so E6. A corridor that opens one cell at a time: follow it to the end.',
        ],
        engine: 'Checked with the site\'s solver rules. On that board E8 becomes island by "an island with one way out", and a dot on F8 leads the solver into a contradiction. The same rule then settles E7 and E6. F8 was a wrong try, but it was taken back before any other move.',
        pattern: { see: 'Three of a number\'s four neighbours also touch another number', act: 'Dot the fourth. Then count the ways out again for the next cell' },
        note: `Going by the record, 햄스터29 dots a sea cell and takes it back a median of ${NT.wrongDots} times per board. On a painted board a dot is cheap to put down and remove, so they seem to try one and recount the neighbours.`,
      }),
      momentSection(loc, 3, ko ? {
        id: 'moment-two-rows', title: '스타배틀: 두 구역이 두 줄 안에 갇히면, 나머지는 ✕', lead: `판을 ${M3.look}초 동안 본 뒤, 1·2행의 ✕ ${M3.xs}개를 ${M3.xsS}초 만에 쳤어요.`,
        situation: [
          `스타배틀 한 판의 시작이에요. 첫 수는 ${M3.look}초에 나왔어요. 평소(중앙값 ${STAR.firstMove}초)보다 오래 봤어요.`,
          `첫 수는 G2의 ✕였어요. 이어서 1·2행의 ✕ ${M3.xs}개를 왼쪽 끝까지 드래그로 쳤고, ${M3.star}초에 A3에 바둑알을 놓았어요.`,
        ],
        figure: twoRows('ko'),
        caption: '판의 일부(D–J열, 1–3행)를 잘라 보여요. 판 왼쪽의 A–C열은 잘렸어요.',
        why: [
          'G1–J1·H2 구역과 F1·E2·F2 구역은 모두 1행과 2행 안에만 있어요. 두 구역의 바둑알은 반드시 1·2행에 놓여요.',
          '1행과 2행에는 바둑알이 하나씩, 모두 두 개만 들어가요. 그 두 자리를 이 두 구역이 다 써요.',
          '그래서 1·2행에서 두 구역 밖의 칸에는 바둑알이 올 수 없어요. 모두 ✕예요.',
          'D1·E1이 속한 구역은 이제 3행의 A3 한 칸만 남아요. 바로 바둑알이에요.',
        ],
        engine: `사이트의 스타배틀 규칙(가로줄·세로줄·구역마다 하나, 맞닿기 금지)으로 확인했어요. 햄스터29님이 친 ✕ 12개(첫 수 G2 포함)는 정확히 "1·2행에서 두 구역 밖의 칸"과 같아요. G2와 E1은 바둑알을 두면 F1·E2·F2 구역이 통째로 지워지니 한 구역만 봐도 ✕예요. 나머지 10칸은 두 줄을 함께 봐야 정해져요.`,
        pattern: { see: '두 구역이 두 가로줄(또는 두 세로줄) 안에만 있음', act: '그 두 줄에서 두 구역 밖의 칸을 모두 ✕' },
        note: `기록으로 보면 이 기술은 햄스터29님 판에 자주 나와요. 저희 규칙 검사로 보면 수 기록이 있는 ${ST.runs}판 중 ${ST.groupBoards}판에서, 두 줄·두 구역(또는 세 줄·세 구역)을 함께 봐야 나오는 ✕를 쳤어요. 아주 빨리 끝난 다른 판도 세 구역이 세 세로줄 안에 갇힌 모양으로 시작했어요.`,
        drill: twoRowsDrill('ko'),
      } : {
        id: 'moment-two-rows', title: 'Star Battle: two regions locked in two rows, the rest is ✕', lead: `A ${M3.look} s look at the board, then ${M3.xs} ✕ across rows 1–2 in ${M3.xsS} s.`,
        situation: [
          `The start of a Star Battle clear. The first move came at ${M3.look} s, a longer look than usual (median ${STAR.firstMove} s).`,
          `That first move was a ✕ on G2. Then ${M3.xs} ✕ dragged across rows 1–2 to the left edge, and a stone on A3 at ${M3.star} s.`,
        ],
        figure: twoRows('en'),
        caption: 'A crop of the board (columns D–J, rows 1–3). Columns A–C, on the left, are cut off.',
        why: [
          'The G1–J1 + H2 region and the F1 + E2 + F2 region both lie inside rows 1 and 2. Their stones must go in rows 1–2.',
          'Rows 1 and 2 hold one stone each, two in all. These two regions take both.',
          'So no other cell of rows 1–2 can hold a stone: all of them are ✕.',
          'The region D1 and E1 belong to is left with one cell, A3 on row 3: a stone.',
        ],
        engine: 'Checked with the site\'s Star Battle rules (one per row, column and region; no touching). The 12 ✕ 햄스터29 laid (the first move, G2, included) are exactly "the cells of rows 1–2 outside the two regions". G2 and E1 fall to one region: a stone on either would wipe out the whole F1 + E2 + F2 region. The other 10 need the two rows read together.',
        pattern: { see: 'Two regions that lie only in two rows (or two columns)', act: 'Cross every other cell of those two lines' },
        note: `Going by the record, this comes up often on 햄스터29's boards. By our rule check, on ${ST.groupBoards} of the ${ST.runs} clears with move records they laid a ✕ that needs two lines and two regions (or three and three) read together. Another very quick board also opened with three regions locked in three columns.`,
        drill: twoRowsDrill('en'),
      }),
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 손이 먼저 하는 일과, 오래 생각하는 곳' : 'Why it\'s fast: what the hand does first, and where the long thinks go',
        blocks: [
          { type: 'p', text: ko ? '수와 수 사이 시간을 재 보면 두 퍼즐 모두 순서가 보여요.' : 'Time the gaps between moves and both puzzles show an order.' },
          { type: 'list', ordered: true, items: ko ? [
            `**누리카베는 칠하기부터, 한 번에.** ${NT.clears}판 중 ${NT.fillFirst}판에서 점을 하나도 찍기 전에 숫자 칸만 빼고 판 전체를 돌로 칠했어요. 대부분 손을 떼지 않는 한 번의 드래그로, 위에서 아래로 칠해요(중앙값 ${NT.fillS}초). 칠하는 데는 생각이 필요 없고, 남는 일은 섬 칸 20여 개를 고르는 것뿐이에요.`,
            `**찡그린 2×2가 다음 할 일을 알려 줘요.** 파내는 동안 점과 점 사이는 중앙값 ${NT.carveGap}초예요. 2초 넘게 멈춘 건 한 판에 ${NT.longs}번쯤으로, 파내는 시간의 ${NT.longPct}%를 써요. 기록으로 보면 장면 1·2처럼 바로 정해지는 칸은 그냥 찍고, 생각은 몇 군데에 몰아서 하는 것 같아요.`,
            `**스타배틀은 ✕가 먼저예요.** 첫 수까지 ${STAR.firstMove}초(다른 플레이어 ${STAR.firstMoveS}초). ${ST.runs}판 중 ${ST.touchFirst}판의 첫 수가 "바둑알을 두면 한 구역이 통째로 지워지는 칸"의 ✕였어요(장면 3의 G2). 수의 약 90%가 ✕예요.`,
            `**표시는 드래그로, 생각은 지울 칸을 찾는 데.** 바둑알을 두면 그 줄과 둘레의 ✕를 드래그로 지워요. 드래그로 둔 수가 ${STAR.drag}%(다른 플레이어 ${STAR.dragS}%)예요. 2초 넘게 멈춘 건 한 판에 ${ST.longs}번쯤인데, 멈춘 뒤에 둔 수의 ${ST.thinkX}%가 ✕였어요. 오래 생각하는 건 바둑알 자리가 아니라 지울 칸을 찾을 때예요.`,
          ] : [
            `**Nurikabe starts with the paint, in one go.** On ${NT.fillFirst} of ${NT.clears} clears the whole board but the numbers was painted with stones before the first dot, mostly in a single drag from top to bottom (median ${NT.fillS} s). Painting takes no thought; what is left is picking twenty-odd island cells.`,
            `**The frowning 2×2s say what to do next.** While carving, the median gap between dots is ${NT.carveGap} s. Pauses over 2 s come about ${NT.longs} times a board and take ${NT.longPct}% of the carving time. Going by the record, cells that settle at once (moments 1 and 2) are just dotted, and the thinking is saved for a few spots.`,
            `**Star Battle starts with ✕.** First move at ${STAR.firstMove} s (others ${STAR.firstMoveS} s). On ${ST.touchFirst} of ${ST.runs} clears the first move is a ✕ on a cell whose stone would wipe out a whole region (G2 in moment 3). About 90% of the moves are ✕.`,
            `**Drag the marks, think about what to cross.** After a stone, the ✕ along its lines and around it go down by drag: ${STAR.drag}% of moves are drags (others ${STAR.dragS}%). Pauses over 2 s come about ${ST.longs} times a board, and ${ST.thinkX}% of the moves right after one are ✕. The long thinks go into finding cells to cross, not into placing stones.`,
          ] },
        ],
      },
      momentSection(loc, 4, ko ? {
        id: 'moment-cover', title: '러시아장기: 막지 말고, 작은 말을 덮어요', lead: `매우 어려움 AI가 줄을 노릴 때, 빈칸을 막지 않고 AI의 작은 말을 중간 말로 덮었어요. ${E4.n}가지 수 가운데 이기는 수는 이것 하나였어요.`,
        situation: [
          '러시아장기 매우 어려움을 이긴 판이에요. 햄스터29님(빨강)이 먼저, 큰 말을 가운데 B2에 놓았어요. AI(파랑)는 A3에 큰 말, 햄스터29님은 C1에 큰 말, 그리고 AI가 C3에 작은 말을 놓았어요.',
          'AI는 B3만 채우면 3행이 한 줄이 돼요. 손에는 햄스터29님이 중간 2·작은 2, AI가 큰 1·중간 2·작은 1을 쥐고 있어요.',
        ],
        figure: cover('ko'),
        caption: '복기가 남은 매우 어려움 승리 판이라 판 전체를 보여 줘요. 대·중·소는 큰·중간·작은 말이에요.',
        why: [
          'B3를 막으면 질 수밖에 없어요. AI 손에 큰 말이 하나 남아 있어서, 무엇으로 막든 AI가 큰 말로 덮어 3행을 완성해요.',
          'C3의 파랑은 작은 말이라 중간 말로 덮을 수 있어요. 덮으면 C3가 빨강이 되어 AI의 3행이 끊겨요.',
          '동시에 C1·C3로 C열(C2가 빔), B2·C3로 대각선(A1이 빔)이 생겨요. 두 곳을 한 번에 막는 길은 C3를 큰 말로 다시 덮는 것뿐이에요.',
          'AI는 실제로 마지막 큰 말로 C3를 덮었어요. 3행 위협이 다시 생기지만, 이제 AI 손에는 큰 말이 없어요. 햄스터29님은 B3를 중간 말로 막아 B열(B2·B3)을 만들었고, 다음 수에 B1로 이겼어요.',
        ],
        engine: `사이트의 매우 어려움 엔진으로 둘 수 있는 ${E4.n}가지 수를 모두 읽었어요. 이기는 수는 C3 덮기 하나뿐이고, 나머지는 모두 져요. 그중 ${E4.next}가지는 AI가 바로 다음 수에 줄을 만들어요. B3를 중간 말이나 작은 말로 막는 수도 여기에 들어가요.`,
        pattern: { see: 'AI가 줄을 노리는데 AI 손에 큰 말이 남아 있음', act: '빈칸을 막지 말고, AI 줄의 말을 한 단계 큰 말로 덮어요. 덮은 칸으로 내 줄도 만들어요' },
        note: `기록으로 보면 햄스터29님은 이 수를 자주 써요. 복기가 남은 ${RJE.wins}판에서 AI가 작은 말을 놓은 ${RJE.small}번 가운데 ${RJE.coveredM}번을 바로 다음 수에 중간 말로 덮었어요.`,
        drill: coverDrill('ko'),
      } : {
        id: 'moment-cover', title: 'Russian Janggi: don\'t block, cover the small cup', lead: `With the hardest AI threatening a line, 햄스터29 didn't block the open cell but covered the AI's small cup with a medium: the only winning move of ${E4.n}.`,
        situation: [
          'A win against the hardest Russian Janggi AI. 햄스터29 (red) went first with a large cup in the centre, B2. The AI (blue) put a large on A3, 햄스터29 a large on C1, and then the AI a small on C3.',
          'One more cup on B3 and the AI has row 3. In hand: 햄스터29 two mediums and two smalls; the AI one large, two mediums, one small.',
        ],
        figure: cover('en'),
        caption: 'A recorded win against the hardest AI, so the whole board is shown. L, M and S are large, medium and small cups.',
        why: [
          'Blocking B3 can only lose. The AI still holds a large, and whatever blocks B3, it covers that with the large and completes row 3.',
          'The blue cup on C3 is small, so a medium covers it. Covered, C3 turns red and the AI\'s row 3 is broken.',
          'At the same time C1 + C3 make column C (C2 open) and B2 + C3 the diagonal (A1 open). The only way to stop both at once is to cover C3 again with a large.',
          'The AI did cover C3 with its last large. That brings back the row-3 threat, but now the AI has no large. 햄스터29 blocked B3 with a medium, making column B (B2, B3), and won on B1 next move.',
        ],
        engine: `All ${E4.n} legal moves read with the site's hardest-level engine. Covering C3 is the only win; every other move loses, ${E4.next} of them to a line on the AI's very next move, blocking B3 with a medium or a small among them.`,
        pattern: { see: 'The AI threatens a line and still holds a large', act: 'Don\'t block the open cell. Cover a cup of its line with the next size up, and build your own line with it' },
        note: `Going by the record, this is a move 햄스터29 plays often: in the ${RJE.wins} recorded wins the AI placed a small cup ${RJE.small} times, and ${RJE.coveredM} of those were covered with a medium on the very next move.`,
        drill: coverDrill('en'),
      }),
      momentSection(loc, 5, ko ? {
        id: 'moment-lift', title: '러시아장기: 가운데 큰 말을 들어, AI의 말을 덮어요', lead: '이번엔 손의 말이 아니라 판 위의 큰 말로 덮었어요. 가운데 B2 밑은 비어 있어서, 들어도 드러날 게 없어요.',
        situation: [
          '다른 매우 어려움 승리 판의 중반이에요. AI(파랑)가 A3에 큰 말, B3에 중간 말을 두고 C3를 노려요. AI 손에는 큰 말 1·작은 말 1이 남았어요.',
          '햄스터29님(빨강)은 가운데 B2와 B1에 큰 말이 있어요. B1의 큰 말 밑에는 AI의 중간 말이 깔려 있고, B2 밑은 비어 있어요. 손에는 중간 1·작은 2가 남았어요.',
        ],
        figure: lift('ko'),
        caption: '복기가 남은 매우 어려움 승리 판이에요. "둔 뒤"에서 B2가 빈 것을 볼 수 있어요.',
        why: [
          'C3를 손의 말로 막으면, AI가 큰 말로 덮어 3행을 완성해요. 앞 장면과 같은 이유예요.',
          'B3의 파랑은 중간 말이라 큰 말로만 덮을 수 있어요. 손에 큰 말이 없으니 판 위의 큰 말을 옮겨야 해요.',
          'B1의 큰 말을 들면 밑의 파랑 중간 말이 드러나요. B2의 큰 말은 밑이 비어 있어서, 들어도 상대 말이 드러날 일이 없어요.',
          'B2→B3로 덮으면 AI의 3행이 끊기고, B3·B1의 빨강 큰 말 사이 B2가 비어 B열 위협이 생겨요. AI는 마지막 큰 말을 B2에 넣었고, 햄스터29님은 C1에 중간 말을 두어 AI의 대각선을 막으면서 1행(B1·C1)을 노려 A1로 이겼어요.',
        ],
        engine: `엔진으로 ${E5.n}가지 수를 모두 읽으면 이기는 수는 B2→B3 하나예요. C3를 손의 말로 막는 수는 모두 바로 다음 수에 지고(${E5.next}가지가 이렇게 바로 져요), B1의 큰 말로 C3를 막으면 3수 뒤에, 가운데 큰 말로 C3를 막아도 결국 져요.`,
        pattern: { see: '덮어야 할 AI 말이 중간 말인데 손에 큰 말이 없음', act: '판 위의 큰 말을 옮겨 덮어요. 밑이 빈 큰 말(대개 가운데)을 골라요' },
        note: `기록으로 보면 이 수도 햄스터29님 승리에 자주 나와요. 엔진으로 보면 복기가 남은 ${RJE.wins}판에서 햄스터29님이 둔 수(첫 수 제외) ${RJE.moves}수가 모두 이기는 수였고, 그중 ${RJE.only}수는 이기는 수가 하나뿐인 자리였어요. 그 ${RJE.only}수 가운데 ${RJE.lifts}수가 가운데 큰 말을 들어 옮긴 수예요.`,
      } : {
        id: 'moment-lift', title: 'Russian Janggi: lift the centre large onto the AI\'s cup', lead: 'This time the cover comes from the board, not the hand. Nothing is under the centre cup on B2, so lifting it reveals nothing.',
        situation: [
          'Midway through another win against the hardest AI. The AI (blue) has a large on A3 and a medium on B3 and wants C3. It holds one large and one small.',
          '햄스터29 (red) has larges on the centre B2 and on B1. Under the large on B1 lies an AI medium; under B2 there is nothing. In hand: one medium, two smalls.',
        ],
        figure: lift('en'),
        caption: 'A recorded win against the hardest AI. "After" shows B2 left empty.',
        why: [
          'Block C3 with a cup from hand and the AI covers it with its large to finish row 3, as in the last moment.',
          'The blue cup on B3 is a medium, so only a large covers it. With no large in hand, one has to move from the board.',
          'Lifting the large on B1 would show the blue medium under it. The large on B2 has nothing under it, so lifting it can\'t reveal an opponent cup.',
          'B2→B3 breaks the AI\'s row 3 and leaves B2 empty between the red larges on B3 and B1: a column-B threat. The AI put its last large on B2; 햄스터29 then blocked its diagonal with a medium on C1, which also lined up row 1 (B1, C1), and won on A1.',
        ],
        engine: `With all ${E5.n} legal moves read by the engine, B2→B3 is the only win. Blocking C3 from hand loses on the AI's very next move (${E5.next} moves lose that fast), blocking it with the large from B1 loses three moves later, and blocking it with the centre large loses in the end too.`,
        pattern: { see: 'The AI cup to cover is a medium and you hold no large', act: 'Move a large from the board onto it. Pick one with nothing under it (usually the centre)' },
        note: `Going by the record, this one comes up often in 햄스터29's wins too. By the engine, all ${RJE.moves} of their moves after the first in the ${RJE.wins} recorded wins were winning moves, and ${RJE.only} came where only one move wins. ${RJE.lifts} of those ${RJE.only} lifted the centre large.`,
      }),
      {
        id: 'growth',
        title: ko ? '몇 주 동안의 변화' : 'Growth over the weeks',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '햄스터29님의 스타배틀 주별 클리어 시간 (중앙값, 초)' : "햄스터29's Star Battle clear time by week (median, seconds)", STAR.weeks, { x: ko ? '처음 기록이 있는 주부터 차례로' : 'from the first week with records, in order' }) },
          { type: 'p', text: ko
            ? `스타배틀은 5주 동안 한 주도 빠짐없이 빨라졌어요. 처음 10판은 ${sec(STAR.first10, 'ko')}, 마지막 10판은 ${sec(STAR.last10, 'ko')}이에요. 누리카베는 두 주 동안 ${sec(NURI.weeks[0], 'ko')} → ${sec(NURI.weeks[1], 'ko')}, 러시아장기 매우 어려움은 첫 주 ${RJ.hellWeeks[0][0]}판 중 ${RJ.hellWeeks[0][1]}승에서 둘째 주 ${RJ.hellWeeks[1][0]}판 중 ${RJ.hellWeeks[1][1]}승이 됐어요.`
            : `Star Battle got faster every single week for five weeks: the first ten clears took ${sec(STAR.first10, 'en')}, the last ten ${sec(STAR.last10, 'en')}. Nurikabe went ${sec(NURI.weeks[0], 'en')} → ${sec(NURI.weeks[1], 'en')} over two weeks, and against the hardest Russian Janggi AI it went from ${RJ.hellWeeks[0][1]} wins in ${RJ.hellWeeks[0][0]} in the first week to ${RJ.hellWeeks[1][1]} in ${RJ.hellWeeks[1][0]} in the second.` },
        ],
      },
      closing(loc, {
        slug: 'ranker-hamster29',
        key: ko ? '칠해 놓고 지우기, 두 줄을 함께 보기, 막지 말고 덮기.' : 'Paint then carve, read two lines together, cover instead of blocking.',
        why: ko
          ? `누리카베는 판을 다 칠한 뒤 찡그린 2×2와 길이 하나뿐인 숫자부터 파냈고, 스타배틀은 구역 둘을 줄 둘과 함께 봐서 ✕ ${M3.xs}개를 한 번에 쳤어요. 러시아장기에서는 AI 손에 큰 말이 남은 동안 빈칸을 막지 않고 덮었어요. 엔진으로 본 ${RJE.moves}수가 모두 이기는 수였어요.`
          : `In Nurikabe the board was painted first, then carved from the frowning 2×2s and the numbers with one way out; in Star Battle two regions read with two rows gave ${M3.xs} ✕ in one sweep. In Russian Janggi, while the AI still held a large, they covered instead of blocking: all ${RJE.moves} moves checked by the engine were winning moves.`,
        games: [
          { href: '/nurikabe', label: ko ? '누리카베 하러 가기' : 'Play Nurikabe' },
          { href: '/star-battle', label: ko ? '스타배틀 하러 가기' : 'Play Star Battle' },
          { href: '/russian-janggi', label: ko ? '러시아장기 하러 가기' : 'Play Russian Janggi' },
          { href: '/nurikabe/guide', label: ko ? '누리카베 공략' : 'Nurikabe guide' },
          { href: '/star-battle/guide', label: ko ? '스타배틀 공략' : 'Star Battle guide' },
          { href: '/russian-janggi/guide', label: ko ? '러시아장기 공략' : 'Russian Janggi guide' },
        ],
        related: ['ranker-goguma', 'ranker-xogh', 'ranker-baksudal'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `햄스터29님의 누리카베 ${NURI.clears}판, 스타배틀 ${STAR.clears}판(수 기록이 있는 판 ${ST.runs}판) 클리어의 수 순서와 시간, 러시아장기·그라데이션·나인 멘스 모리스·모노레일 AI 대국 기록과 러시아장기 매우 어려움 승리 ${RJE.wins}판의 복기.`,
      '장면 1–3의 판은 지금도 쓰이는 맵이라 일부만 잘라 보여요. 장면 4·5와 연습 문제의 러시아장기 판은 AI와 둔 판이라 전체를 보여요. 연습 판 두 개(누리카베, 스타배틀)는 이 글을 위해 만든 판이에요.',
      '확인 방법: 누리카베는 사이트 풀이기의 규칙, 스타배틀은 사이트의 규칙과 답 세기, 러시아장기는 사이트의 매우 어려움 엔진으로 둘 수 있는 수를 모두 읽었어요. 러시아장기 첫 수(가운데 큰 말)는 엔진이 수 읽기 없이 정해 두는 자리라 따로 확인하지 않았어요.',
      '비교: 다른 플레이어들의 같은 게임 기록(스타배틀 수 분석은 2,500판 표본).',
    ] : [
      `Move order and timing of 햄스터29's ${NURI.clears} Nurikabe and ${STAR.clears} Star Battle clears (${ST.runs} with move records); Russian Janggi, Gradation, Nine Men's Morris and Monorail AI games; replays of ${RJE.wins} hardest-level Russian Janggi wins.`,
      'The boards in moments 1–3 are maps still in play, so only crops are shown. The Russian Janggi boards in moments 4–5 and the drill are games against the AI, shown whole. The two practice boards (Nurikabe, Star Battle) were made for this post.',
      'How it was checked: Nurikabe with the rules of the site\'s solver, Star Battle with the site\'s rules and solution counter, Russian Janggi by reading every legal move with the site\'s hardest-level engine. The first Russian Janggi move (a large in the centre) is a position the engine plays from its book without searching, so it was not checked separately.',
      'Comparison: other players\' records of the same games (Star Battle moves: a 2,500-clear sample).',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-hamster29',
  category: 'players',
  games: ['nurikabe', 'starbattle', 'russianJanggi'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
