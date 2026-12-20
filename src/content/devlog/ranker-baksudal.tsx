// 고수들의 비법: 박수달님의 벽바둑 II (1:1 vs the 매우 어려움 AI). Built around 결정적 장면: real turns of the player's
// recorded wins, each checked with the site's own 매우 어려움 engine (src/lib/wallgoHell.ts): every legal turn is played
// and the position after it searched with the AI to move, so all candidates are compared at the same parity. The
// finishing move is searched to the end (few open squares left, the engine reads the whole tree). Drills are the same
// real positions mirrored left↔right, re-checked the same way. Numbers are aggregates of the player's own AI games
// (2026-12-20): the 10 매우 어려움 wins (replays) and the win rates by difficulty. The records keep the moves and when
// each game ended, not the time of each move. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import LazyReplay from '@/components/devlog/LazyReplay';
import type { Moment } from '@/components/devlog/ColumnReplay';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import type { WallgoData } from '@/components/devlog/boards';
import { BAKSUDAL_WALLGO_2 as G2 } from './data/replays/baksudal-wallgo-2';
import { BAKSUDAL_WALLGO as G4 } from './data/replays/baksudal-wallgo';
import { type Loc, REPLAY_NOTE, baseSources, closing, momentSection, versus } from './masters-kit';

// ── Records (2026-12-20)
const HELL = { games: 31, wins: 10, avg: 8.3 };
const HARD = { games: 126, wins: 90, avg: 43.1 };
// Final scores of the ten 매우 어려움 wins, in the order they were won.
const ME = [9, 11, 11, 25, 27, 23, 14, 21, 25, 26];
const AI = [6, 7, 10, 12, 14, 19, 14, 10, 15, 20];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const pct = (a: number, b: number) => Math.round((100 * a) / b);
// Across the ten wins: placements, the halfway estimate, AI pieces sealed at the end.
const WINS = { c5f3: 7, c5e3: 2, c4f4: 1, notAheadHalf: 9, worstHalf: 21, sealedAvg: 1.6 };
// Engine checks (the same position, every legal turn valued after it is played, the AI to move).
const ENG = {
  place: { n: 43, overMedian: 2.5 },
  door: { n: 44, best: 2.2, second: 0.4, wrongWall: -2.6, median: -5 },
  trap: { n: 28, best: 2.0, second: -0.2, wrongWall: -0.3, median: -4.1 },
  close: { n: 15, margin: 13, next: 12, sideWall: 10, losing: 2 },
  // every move of the ten wins: the engine's own first choice / not more than one cell below it
  agree: { moves: 232, same: 55, within1: 154 },
};
// Timing: the records keep when each game ended, not each move. (KST, 12/09)
const TIME = { session: 21, sessionWins: 8, sessionMin: 73, fastest: { ko: '2분 23초', en: '2 min 23 s' }, fastestActs: 25, fastestAi: 23, perAct: 5 };

// ── Replays
const R1_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '시작: 박수달님의 ○(빨강)는 B2·F6, AI의 ○(파랑)는 F2·B6에 고정이에요. 이 판은 AI가 먼저 놓아요.', en: 'Start: 박수달\'s circles (red) are fixed on B2 and F6, the AI\'s (blue) on F2 and B6. Here the AI places first.' },
  { at: G2.moments.placed, tag: { ko: '배치', en: 'Placement' }, ko: '배치 끝: □는 C5와 F3(장면 1). AI는 E5·C2.', en: 'Placement done: the squares go on C5 and F3 (moment 1). The AI took E5 and C2.' },
  { at: G2.moments.door + 2, tag: { ko: '장면 2', en: 'Moment 2' }, ko: 'F5→G5, G4/G5 벽. AI □(G4)가 아래쪽 빈 땅으로 내려오는 문을 닫아요.', en: 'F5→G5 and a wall on G4/G5: the AI square on G4 loses its door into the empty bottom.' },
  { at: G2.moments.trap + 2, tag: { ko: '장면 3', en: 'Moment 3' }, ko: 'C1→B1, A1/B1 벽. A1의 AI □는 끝까지 한 칸에서 못 나와요.', en: 'C1→B1 and a wall on A1/B1: the AI square on A1 never leaves that cell again.' },
  { at: G2.moments.flip, tag: { ko: '역전', en: 'Ahead' }, ko: '땅 어림으로 여기서부터 끝까지 박수달님이 앞서요.', en: 'By the territory estimate, 박수달 stays ahead from here on.' },
  { at: G2.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${G2.score[0]} 대 ${G2.score[1]}. AI 말 넷 중 셋이 한 칸짜리 방에 갇혀 끝났어요.`, en: `End: ${G2.score[0]}–${G2.score[1]}. Three of the AI's four pieces end sealed in one-cell rooms.` },
];
const R2_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '이번에는 박수달님이 먼저 놓아요.', en: 'This time 박수달 places first.' },
  { at: G4.moments.placed, tag: { ko: '배치', en: 'Placement' }, ko: '배치 끝: 먼저 놓아도 □는 C5·F3예요.', en: 'Placement done: placing first, the squares still go on C5 and F3.' },
  { at: 37, tag: { ko: '위기', en: 'Trouble' }, ko: `AI가 큰 방 가운데에 벽을 세워 갈라요. 땅 어림으로 AI가 ${-G4.lead[37]}칸 앞서요.`, en: `The AI walls through the middle of the big room. By the estimate the AI leads by ${-G4.lead[37]}.` },
  { at: G4.moments.flip, tag: { ko: '역전', en: 'Turn' }, ko: '여기서부터 끝까지 땅 어림이 계속 앞서요.', en: 'From here to the end the estimate stays ahead.' },
  { at: G4.moments.firstTrap, tag: { ko: '가두기', en: 'Sealed' }, ko: 'AI 말 하나가 네 면이 모두 막혀 더는 움직이지 못해요.', en: 'One AI piece has all four sides closed and can no longer move.' },
  { at: G4.moments.end, tag: { ko: '장면 4', en: 'Moment 4' }, ko: `E5→E6, E5/E6 벽(장면 4). 이 수로 판이 끝나요: ${G4.score[0]} 대 ${G4.score[1]}.`, en: `E5→E6 and a wall on E5/E6 (moment 4) ends the game: ${G4.score[0]}–${G4.score[1]}.` },
];

// ── 결정적 장면: boards (only the frames each figure needs go to the browser)
type Frame = WallgoData['frames'][number];
const wkey = (a: number[], b: number[]) => { const s1 = `${a[0]},${a[1]}`, s2 = `${b[0]},${b[1]}`; return s1 < s2 ? `${s1}|${s2}` : `${s2}|${s1}`; };
/** The same position mirrored left↔right (the drills: same idea, new board). */
const flip = (f: Frame): Frame => ({ p: f.p.map(([pl, k, r, c]) => [pl, k, r, 6 - c]), w: f.w.map((w) => { const [a, b] = w.split('|').map((t) => t.split(',').map(Number)); return wkey([a[0], 6 - a[1]], [b[0], 6 - b[1]]); }) });
const wg = (g: WallgoData, a: number, b: number) => ({ kind: 'wallgo' as const, data: { frames: g.frames.slice(a - 1, b + 1) } });
const wgFlip = (g: WallgoData, i: number) => ({ kind: 'wallgo' as const, data: { frames: [flip(g.frames[i - 1]), flip(g.frames[i])] } });

// 1. Placement (replay 1, frames 1–3): the AI's E5 is down; the squares go on C5 and F3.
const placement = (loc: Loc) => (
  <KeyMoment locale={loc} spec={wg(G2, 1, 3)} before={1} after={3}
    hlBefore={{ cells: [[5, 1], [1, 5]], move: [[4, 2], [2, 5]] }}
    caption={loc === 'ko'
      ? ['AI가 E5에 먼저 □를 놓았어요. 파랑 ○ B6·F2는 처음부터 고정이에요. 박수달님의 □ 두 개가 갈 곳은?', 'C5(AI ○ B6의 대각선 옆)와 F3(AI ○ F2 바로 아래). 10판 중 7판이 이 배치예요.']
      : ['The AI put a square on E5 first. The blue circles on B6 and F2 are fixed from the start. Where do 박수달\'s two squares go?', 'C5 (diagonal to the AI circle on B6) and F3 (right under the AI circle on F2). Seven of the ten wins used this placement.']} />
);

// 2. The door (replay 1, frames 29–31): G5 under the AI square on G4 is the way into the empty bottom.
const door = (loc: Loc) => (
  <KeyMoment locale={loc} spec={wg(G2, 29, 31)} before={1} after={3}
    hlBefore={{ cells: [[3, 6]], walls: ['3,3|4,3', '3,4|4,4', '3,5|4,5'], move: [[4, 6]], moveWalls: ['3,6|4,6'] }}
    hlAfter={{ cells: [[3, 6]] }}
    caption={loc === 'ko'
      ? ['AI □(G4) 아래로 빈 땅(5~7행)이 펼쳐져 있어요. D4·E4·F4 아래는 이미 벽이라, 가까운 문은 G5 하나예요.', 'F5→G5, 그리고 G4/G5 벽. 4행 아래 벽이 D부터 G까지 이어져서 AI □가 아래로 내려올 길이 닫혀요.']
      : ['Empty land (rows 5–7) lies under the AI square on G4. D4, E4 and F4 are already walled below, so the near door is G5 alone.', 'F5→G5 and a wall on G4/G5: the walls under row 4 now run from D to G, and the AI square\'s way down is shut.']} />
);
const doorDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={wgFlip(G2, 29)} idx={1} hl={{ labels: [{ wall: '3,0|4,0', text: 'A' }, { wall: '4,0|5,0', text: 'B' }, { wall: '1,5|2,5', text: 'C' }] }}
      question={ko ? '좌우를 뒤집은 연습 판이에요. 빨강(나)의 차례. 어떻게 둘까요?' : 'A practice board: the same game mirrored. Red (you) to play. What now?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'B5의 ○를 A5로, A4/A5 벽', why: 'A4의 AI □와 아래쪽 빈 땅 사이의 문을 닫아요. B4~D4 아래 벽과 이어져서 AI □는 가까운 길로는 내려올 수 없어요. 실제 판에서 박수달님이 둔 수(뒤집기 전)이고, 엔진 1순위예요(땅 약 +2칸).' },
        { label: 'B', correct: false, text: 'B5의 ○를 A5로, A5/A6 벽', why: '같은 칸으로 가지만 벽이 반대쪽이에요. A4와 A5 사이가 열려 있어서, 내 ○가 비키는 순간 AI □가 내려와요. 엔진 평가는 A보다 약 5칸 낮아요.' },
        { label: 'C', correct: false, text: 'F2의 ○를 F3로, F2/F3 벽', why: '위쪽 일을 먼저 하는 수예요. 그사이 아래쪽 문이 열려 있어요. 엔진 평가는 A보다 약 4칸 낮아요.' },
      ] : [
        { label: 'A', correct: true, text: 'Circle B5 to A5, wall on A4/A5', why: 'It shuts the door between the AI square on A4 and the empty land below. With the walls under B4–D4 the AI square has no near way down. 박수달\'s move in the real game (before mirroring), and the engine\'s first choice (about +2 cells).' },
        { label: 'B', correct: false, text: 'Circle B5 to A5, wall on A5/A6', why: 'The same cell, the wrong side: A4 and A5 stay open, so the AI square walks down the moment your circle leaves. About 5 cells worse than A by the engine.' },
        { label: 'C', correct: false, text: 'Circle F2 to F3, wall on F2/F3', why: 'Work at the top first, with the door below still open. About 4 cells worse than A by the engine.' },
      ]} />
  );
};

// 3. The trap (replay 1, frames 47–49): the AI square on A1 has one side open, B1.
const trap = (loc: Loc) => (
  <KeyMoment locale={loc} spec={wg(G2, 47, 49)} before={1} after={3}
    hlBefore={{ cells: [[0, 0]], walls: ['0,0|1,0'], move: [[0, 1]], moveWalls: ['0,0|0,1'] }}
    hlAfter={{ cells: [[0, 0]] }}
    caption={loc === 'ko'
      ? ['AI □(A1): 위와 왼쪽은 판 끝, 아래(A1/A2)는 AI가 스스로 세운 벽. 열린 곳은 오른쪽 B1 하나예요.', 'C1→B1, 그리고 A1/B1 벽. AI □는 판이 끝날 때까지 A1 한 칸에서 못 나와요.']
      : ['The AI square on A1: the edge above and to the left, and below (A1/A2) a wall the AI built itself. Only the right side, B1, is open.', 'C1→B1 and a wall on A1/B1: the AI square stays on A1 for the rest of the game.']} />
);
const trapDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={wgFlip(G2, 47)} idx={1} hl={{ labels: [{ wall: '0,5|0,6', text: 'A' }, { wall: '0,5|1,5', text: 'B' }, { wall: '0,2|1,2', text: 'C' }] }}
      question={ko ? '좌우를 뒤집은 연습 판이에요. 빨강(나)의 차례. E1의 □를 옮기고 벽을 하나 세운다면?' : 'A practice board: the same game mirrored. Red (you) to play. Move the square on E1 and build one wall:'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'F1로 옮기고 F1/G1 벽', why: 'G1의 AI □는 위·오른쪽이 판 끝, 아래(G1/G2)가 벽이에요. 남은 왼쪽을 막으면 한 칸짜리 방에 갇혀요. 실제 판에서 박수달님이 둔 수(뒤집기 전)이고, 엔진 평가도 가장 높아요(땅 약 +2칸).' },
        { label: 'B', correct: false, text: 'F1로 옮기고 F1/F2 벽', why: '같은 칸으로 가지만 벽이 아래쪽이에요. F1과 G1 사이가 열려 있어서, 내 □가 비키면 AI □가 나와요. 엔진 평가는 A보다 약 2칸 낮아요.' },
        { label: 'C', correct: false, text: 'C1로 옮기고 C1/C2 벽', why: '빈 왼쪽 위로 넓게 나가는 수지만, AI □의 출구 F1이 그대로 열려 있어요. 엔진 평가는 A보다 약 3칸 낮아요.' },
      ] : [
        { label: 'A', correct: true, text: 'To F1, wall on F1/G1', why: 'The AI square on G1 has the edge above and to the right and a wall below (G1/G2). Close the left side and it is sealed in a one-cell room. 박수달\'s move in the real game (before mirroring), and the engine rates it highest (about +2 cells).' },
        { label: 'B', correct: false, text: 'To F1, wall on F1/F2', why: 'The same cell, the wrong side: F1 and G1 stay open, so the AI square comes out once your square moves on. About 2 cells worse than A by the engine.' },
        { label: 'C', correct: false, text: 'To C1, wall on C1/C2', why: 'It reaches into the empty top-left, but the AI square\'s exit, F1, stays open. About 3 cells worse than A by the engine.' },
      ]} />
  );
};

// 4. The finish (replay 2, frames 67–69): the red circle on E5 corks the pocket D5–E5; the game ends on the wall behind it.
const finish = (loc: Loc) => (
  <KeyMoment locale={loc} spec={wg(G4, 67, 69)} before={1} after={3}
    hlBefore={{ cells: [[4, 3], [4, 4]], walls: ['3,3|4,3', '4,2|4,3', '4,3|5,3', '3,4|4,4', '4,4|4,5'], move: [[5, 4]], moveWalls: ['4,4|5,4'] }}
    hlAfter={{ cells: [[4, 3], [4, 4]] }}
    caption={loc === 'ko'
      ? ['AI ○(D5)와 내 ○(E5)가 선 두 칸은 벽으로 둘러싸여 있고, 열린 곳은 E5 아래(E6) 하나예요. 내 ○가 그 문을 막고 서 있어요.', 'E5→E6, 그리고 E5/E6 벽. AI는 D5·E5 두 칸, 오른쪽 아래 14칸은 박수달님 방. 이 수로 판이 끝나요.']
      : ['The AI circle (D5) and red\'s circle (E5) sit in two cells walled all round except below E5 (E6). Red\'s circle stands in that door.', 'E5→E6 and a wall on E5/E6: the AI gets D5 and E5, 박수달 the 14 cells at the bottom right, and the game ends.']} />
);
const finishDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={wgFlip(G4, 67)} idx={1} hl={{ labels: [{ wall: '4,2|5,2', text: 'A' }, { wall: '5,1|5,2', text: 'B' }, { wall: '5,2|5,3', text: 'C' }] }}
      question={ko ? '좌우를 뒤집은 연습 판이에요. 빨강(나)의 차례. C5의 ○를 어떻게 움직일까요?' : 'A practice board: the same game mirrored. Red (you) to play. How should the circle on C5 move?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'C6로 내려가 C5/C6 벽', why: '문(C5 아래)을 벽으로 닫으면 AI ○는 C5·D5 두 칸에 갇히고, 왼쪽 아래 14칸이 내 방이 돼요. 판이 바로 끝나요(27 대 14). 엔진이 끝까지 읽어도 이보다 나은 수는 없어요.' },
        { label: 'B', correct: false, text: 'C6로 내려가 B6/C6 벽', why: '내 ○가 비킨 문이 벽 없이 열려 있어요. 그래도 이기지만, 엔진이 끝까지 읽으면 A보다 약 3칸 적게 이겨요.' },
        { label: 'C', correct: false, text: 'D6로 꺾어 가고 C6/D6 벽', why: '문 앞을 비키면서 문은 닫지 않아요. AI ○가 C5를 지나 아래로 나와요. 엔진이 끝까지 읽으면 지는 수예요.' },
      ] : [
        { label: 'A', correct: true, text: 'Down to C6, wall on C5/C6', why: 'Walling the door (under C5) seals the AI circle in C5–D5, two cells, and the 14 cells at the bottom left become yours. The game ends at once (27–14). Read to the end, the engine finds nothing better.' },
        { label: 'B', correct: false, text: 'Down to C6, wall on B6/C6', why: 'Your circle leaves the door with no wall in it. It still wins, but read to the end about 3 cells smaller than A.' },
        { label: 'C', correct: false, text: 'Turn to D6, wall on C6/D6', why: 'It steps out of the door without closing it, and the AI circle walks out past C5. Read to the end, this loses.' },
      ]} />
  );
};

const replay = (loc: Loc, data: WallgoData, moments: Moment[]) => (
  <LazyReplay title={loc === 'ko' ? '복기 불러오는 중' : 'Loading the replay'} locale={loc} spec={{ kind: 'wallgo', data }} moments={moments} legend={REPLAY_NOTE[loc]} />
);

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const avgMe = (sum(ME) / ME.length).toFixed(1), avgAi = (sum(AI) / AI.length).toFixed(1);
  const vs = versus([
    { label: ko ? '매우 어려움 AI 승률' : 'Win rate vs the hardest AI', me: `${pct(HELL.wins, HELL.games)}%`, all: `${HELL.avg}%` },
    { label: ko ? '어려움 AI 승률' : 'Win rate vs the hard AI', me: `${pct(HARD.wins, HARD.games)}%`, all: `${HARD.avg}%` },
  ], ko ? ['박수달님', '전체 평균'] : ['this player', 'everyone']);
  return {
    meta: {
      title: ko ? '박수달님의 벽바둑2 공략법 — 매우 어려움 AI를 이긴 문 닫기·가두기·마지막 벽: 결정적 장면 4개 | 고수들의 비법' : "박수달's Wall Go 2 playbook: shut the door, seal a piece, the last wall, four key moments vs the hardest AI | Masters' secrets",
      description: ko
        ? `벽바둑 II 매우 어려움 AI 승률 ${pct(HELL.wins, HELL.games)}%(전체 평균 ${HELL.avg}%). 박수달님의 실제 승리 판에서 고른 결정적 장면 4개: C5·F3 배치, AI 말과 빈 땅 사이의 문 닫기, 구석의 AI 말 가두기, 문을 막은 말이 벽을 세우고 빠지는 끝내기. 매우 어려움 AI 엔진으로 확인하고 연습 판을 붙였어요.`
        : `A ${pct(HELL.wins, HELL.games)}% win rate against Wall Go II's hardest AI (average ${HELL.avg}%). Four key moments from 박수달's real wins: the C5 + F3 placement, shutting the door between an AI piece and empty land, sealing an AI piece in a corner, and the last wall that ends the game, each checked with the hardest AI's engine, with practice boards.`,
      keywords: ko ? ['벽바둑2 공략', '벽바둑 II 공략', '벽바둑 매우 어려움', '벽바둑 AI 이기는 법', '벽바둑 배치', '데블스플랜 벽바둑', '박수달', '고수들의 비법'] : ['Wall Go 2 strategy', 'Wall Go II guide', 'beat Wall Go AI', 'Wall Go placement', 'Devil\'s Plan wall go', 'PUZZLTHINK'],
    },
    title: ko ? '박수달님의 벽바둑2 공략법' : "박수달's Wall Go 2 playbook",
    lead: ko ? 'AI 말이 빈 땅으로 가는 문을 세고, 마지막 하나를 벽으로 닫아요.' : 'Count the doors an AI piece has into open land, and wall the last one.',
    intro: ko ? [
      `벽바둑 II 매우 어려움 AI를 상대로 모든 플레이어의 승률은 **${HELL.avg}%**예요. 열두 판에 한 판꼴이에요. 박수달님은 ${HELL.games}판에서 **${HELL.wins}번** 이겼어요(${pct(HELL.wins, HELL.games)}%). 어려움 AI에는 ${HARD.games}판 ${HARD.wins}승(${pct(HARD.wins, HARD.games)}%, 평균 ${HARD.avg}%)이고, 벽바둑 II 순위 3위예요.`,
      `이긴 10판의 평균 점수는 **${avgMe} 대 ${avgAi}**예요. 그런데 판 중간에 땅을 어림해 보면 10판 중 ${WINS.notAheadHalf}판은 그때까지 앞서지 못했어요. 이 글은 이긴 판에서 **승부를 바꾼 장면 네 개**를 골라, 그 수를 왜 뒀는지와 판 위의 무엇을 보고 정했는지를 짚어요. 장면마다 사이트의 매우 어려움 AI 엔진으로 모든 수를 다시 둬 봤고, 같은 모양을 직접 풀어 보는 연습 판을 붙였어요.`,
    ] : [
      `Against Wall Go II's hardest AI, players win **${HELL.avg}%** of games: about one in twelve. 박수달 won **${HELL.wins} of ${HELL.games}** (${pct(HELL.wins, HELL.games)}%). Against the hard AI it is ${HARD.wins} of ${HARD.games} (${pct(HARD.wins, HARD.games)}%, average ${HARD.avg}%), and they are third on the Wall Go II ranking.`,
      `The ten wins average **${avgMe}–${avgAi}**. Yet by a rough territory estimate at the halfway point, ${WINS.notAheadHalf} of the ten were not ahead yet. This post picks **four moments that turned those games**: why each move was played and what on the board it was read from. Every moment was replayed with all its legal moves through the site's own hardest-AI engine, and each comes with a practice board.`,
    ],
    summary: ko ? `매우 어려움 AI 승률 ${pct(HELL.wins, HELL.games)}%(평균 ${HELL.avg}%). 결정적 장면 넷: C5·F3 배치, 문 닫기, 구석 가두기, 마지막 벽. 연습 판 3개.` : `${pct(HELL.wins, HELL.games)}% vs the hardest AI (average ${HELL.avg}%). Four key moments: the C5 + F3 placement, shut the door, seal a corner, the last wall. Three practice boards.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: vs },
          { type: 'p', text: ko ? `기록을 보면 어려움 AI로 2주 가까이 연습한 뒤에 매우 어려움에 들어갔어요. 어려움 승률은 처음 며칠 59%에서 마지막 며칠 76%로 올랐고, 그다음 매우 어려움에서 ${HELL.wins}승을 거뒀어요.` : `The records show nearly two weeks against the hard AI before moving up. The hard win rate rose from 59% in the first days to 76% in the last, and then came the ${HELL.wins} wins against the hardest AI.` },
          { type: 'table', head: ko ? ['판', '박수달님', 'AI', '차이'] : ['Game', 'Player', 'AI', 'Margin'], rows: ME.map((m, i) => [String(i + 1), String(m), String(AI[i]), m - AI[i] === 0 ? (ko ? '동점 → 가장 큰 방으로 승' : 'tie → won on the largest room') : `+${m - AI[i]}`]), caption: ko ? '매우 어려움 AI를 이긴 10판의 최종 점수(이긴 순서대로). 복기 1은 2번째 판, 복기 2는 5번째 판이에요.' : 'Final scores of the ten wins over the hardest AI, in the order they were won. Replay 1 is game 2, replay 2 is game 5.' },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-placement', title: '배치: □ 두 개는 AI ○ 바로 옆, C5와 F3', lead: '10판 중 7판이 같은 배치예요. 먼저 놓든 나중에 놓든 같았어요.',
        situation: [
          '1:1 벽바둑 II에서 ○ 네 개는 자리가 정해져 있고, 각자 □ 두 개만 직접 놓아요. 복기 1의 판은 AI가 먼저 E5에 □를 놓았고, 박수달님이 두 개를 잇달아 놓을 차례예요.',
        ],
        figure: placement('ko'),
        caption: '복기 1의 배치예요. "둔 뒤"를 누르면 두 □가 놓인 판이 보여요.',
        why: [
          'AI ○의 자리부터 봐요. B6과 F2는 시작부터 고정이라, AI가 넓은 곳으로 나오는 길이 미리 정해져 있어요.',
          'F3은 F2 바로 아래예요. F2의 ○가 판 가운데로 내려오는 칸을 먼저 차지해요.',
          'C5는 B6의 대각선 옆이에요. B6의 ○가 오른쪽(C6)이나 위(B5)로 나올 때 한 걸음이면 막으러 갈 수 있는 자리예요.',
          '두 □ 모두 AI ○에 바짝 붙어 있어서, 첫 몇 수부터 AI ○ 옆에 벽을 세우기 쉬워요. 장면 2·3이 그렇게 이어져요. (이 해석은 기록으로 본 짐작이에요. 기록에는 어디에 놓았는지만 남아요.)',
        ],
        engine: `F3을 놓을 차례에 빈칸 ${ENG.place.n}곳을 모두 매우 어려움 AI의 탐색으로 놓아 봤어요. F3은 3위였고 1위와는 반 칸 남짓 차이, 가운데값보다는 약 ${ENG.place.overMedian}칸 나아요. 같은 판을 180° 돌려 다시 물으면 1위예요. 정직하게 말하면 엔진에게 배치는 "좋은 자리 몇 곳 중 하나"이고, 이 자리만이 정답인 건 아니에요. 승부는 그다음 수들에서 났어요.`,
        pattern: { see: '배치 차례, AI ○가 고정 자리(B6·F2)에 있음', act: '□는 그 ○들이 가운데로 나오는 길목(C5·F3)에. 매 판 같은 자리에 놓아 생각을 아껴요' },
        note: `10판의 배치는 C5·F3이 ${WINS.c5f3}판, C5·E3이 ${WINS.c5e3}판, C4·F4가 ${WINS.c4f4}판이에요. 기록으로 보면 배치를 고정해 두고, 생각은 그다음 판의 흐름에 쓰는 것 같아요(아래 「빠른 이유」).`,
      } : {
        id: 'moment-placement', title: 'Placement: both squares right beside the AI circles, C5 and F3', lead: 'Seven of the ten wins open the same way, whether placing first or second.',
        situation: [
          'In 1:1 Wall Go II the four circles have fixed cells and each side places only two squares. In Replay 1 the AI put its first square on E5, and 박수달 places two in a row.',
        ],
        figure: placement('en'),
        caption: 'The placement in Replay 1. Press "After" to see both squares down.',
        why: [
          'Look at the AI circles first. B6 and F2 are fixed from the start, so the ways they come out into the open are known in advance.',
          'F3 is right under F2: it takes the cell the F2 circle would use to come down into the middle.',
          'C5 is diagonal to B6: one step from either way that circle comes out, right (C6) or up (B5).',
          'Both squares hug an AI circle, so walls beside the AI circles come easily from the first moves on; moments 2 and 3 grow from that. (That reading is an inference: the records only show where the pieces went.)',
        ],
        engine: `With F3 to place, we placed on all ${ENG.place.n} empty cells with the hardest AI's own search. F3 came third, about half a cell behind the top and about ${ENG.place.overMedian} cells better than the median. Turn the same board 180° and ask again, and it comes first. To be honest, for the engine the placement is "one of a few good cells", not the only answer. The games were decided by the moves after it.`,
        pattern: { see: 'your placement turn, the AI circles on their fixed cells (B6, F2)', act: 'put the squares where those circles come out into the middle (C5, F3), the same every game, and save your thinking' },
        note: `The ten placements: C5 + F3 ${WINS.c5f3} times, C5 + E3 ${WINS.c5e3}, C4 + F4 ${WINS.c4f4}. Going by the record, the placement is fixed in advance and the thinking goes into the game that follows (see "Why it's fast" below).`,
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-door', title: 'AI 말과 빈 땅 사이의 문 닫기', lead: '아직 주인 없는 아래쪽으로 AI □가 들어올 가까운 문이 하나 있었어요. 그 문으로 내려서서 벽을 세웠어요.',
        situation: [
          '복기 1의 판, 박수달님의 아홉 번째 이동이에요. 땅 어림으로는 AI가 4칸쯤 앞서던 때예요. 바로 전 턴에 AI는 □를 E4에서 G4로 옮겨 아래쪽 빈 땅(5~7행) 바로 위에 섰어요.',
        ],
        figure: door('ko'),
        caption: '복기 1에서 고른 장면이에요. "둔 뒤"를 누르면 수가 놓인 판이 보여요.',
        why: [
          '빈 땅과 그 땅에 가장 가까운 AI 말을 찾아요. 5~7행은 아직 아무 방에도 닫히지 않았고, 그 바로 위 G4에 AI □가 막 올라섰어요.',
          'AI □가 그 땅으로 들어올 길을 세요. D4·E4·F4 아래에는 벽이 줄지어 있어서, 가까운 문은 G4 바로 아래 G5 하나예요. 다른 입구는 모두 왼쪽 멀리(A열, C열)에 있어요.',
          'F5의 내 ○를 G5로 옮겨 문 앞에 서고, G4/G5에 벽을 세워요. 4행 아래 벽이 D부터 G까지 이어져요.',
          '이제 AI □의 출구는 왼쪽 F4 하나뿐이에요. 이 판이 끝났을 때 아래쪽 빈 땅에서 AI가 얻은 건 G5 한 칸뿐이었어요.',
        ],
        engine: `이 자리의 ${ENG.door.n}가지 수를 모두 매우 어려움 AI의 탐색으로 둬 보고, 둔 뒤의 판을 AI 차례로 다시 읽었어요. 박수달님의 수가 1위예요(땅 약 +${ENG.door.best}칸). 2위(E2→D2, 위쪽 일)는 약 +${ENG.door.second}칸으로 2칸쯤 낮고, 같은 G5로 가도 벽을 아래(G5/G6)에 세우면 약 ${ENG.door.wrongWall}칸이에요. ${ENG.door.n}가지의 가운데값은 약 ${ENG.door.median}칸이에요.`,
        pattern: { see: '빈 땅으로 들어가는 칸 바로 옆에 AI 말, 다른 입구는 멀거나 벽', act: '내 말을 그 칸에 세우고, AI 말 쪽 면에 벽' },
        drill: doorDrill('ko'),
      } : {
        id: 'moment-door', title: 'Shut the door between an AI piece and empty land', lead: 'There was one near door for the AI square into the unclaimed bottom. 박수달 stepped into it and walled it.',
        situation: [
          'Replay 1, 박수달\'s ninth move. By the territory estimate the AI was about 4 cells ahead. On its last turn the AI moved its square from E4 to G4, right above the empty bottom (rows 5–7).',
        ],
        figure: door('en'),
        caption: 'From Replay 1. Press "After" to see the move played.',
        why: [
          'Find the empty land and the AI piece nearest to it. Rows 5–7 are not yet closed into any room, and the AI square has just stepped onto G4 right above them.',
          'Count its ways in. D4, E4 and F4 are walled below, so the near door is G5, right under G4. Every other entrance is far off to the left (columns A and C).',
          'Move the circle on F5 to G5, standing in the doorway, and wall G4/G5. The walls under row 4 now run from D to G.',
          'The AI square\'s only exit is now F4, to its left. When this game ended, all the AI got of the empty bottom was the single cell G5.',
        ],
        engine: `We played all ${ENG.door.n} legal turns here with the hardest AI's own search, reading each resulting position with the AI to move. 박수달's move is first (about +${ENG.door.best} cells). Second (E2→D2, work at the top) is about +${ENG.door.second}, two cells lower; going to G5 but walling below it (G5/G6) is about ${ENG.door.wrongWall}. The median of all ${ENG.door.n} is about ${ENG.door.median}.`,
        pattern: { see: 'an AI piece right beside the cell that leads into empty land, every other way in far or walled', act: 'stand a piece on that cell and wall the AI\'s side' },
        drill: doorDrill('en'),
      }),
      momentSection(loc, 3, ko ? {
        id: 'moment-trap', title: '세 면이 막힌 AI 말, 마지막 한 면', lead: 'AI □가 판 구석에서 스스로 아래를 막았어요. 박수달님은 한 칸 다가가 있다가, 남은 한 면을 닫았어요.',
        situation: [
          '같은 판, 박수달님의 열다섯 번째 이동이에요. 땅 어림으로는 AI가 5칸쯤 앞서 보이던 때예요.',
          '두 턴 전 AI는 □를 A2에서 A1으로 옮기고 그 아래(A1/A2)에 벽을 세웠어요. 박수달님은 바로 □를 C2에서 C1로 옮겨 A1 쪽으로 다가갔어요. 그런데 AI는 다음 턴에 A1에서 나오지 않고, 장면 2의 □를 G4→F4로 옮겼어요.',
        ],
        figure: trap('ko'),
        caption: '복기 1에서 고른 장면이에요. 복기의 "장면 3" 칩으로 앞뒤 흐름도 볼 수 있어요.',
        why: [
          'AI 말이 선 칸의 네 면을 세요. A1은 위와 왼쪽이 판 끝, 아래는 AI가 스스로 세운 벽이에요. 열린 면은 오른쪽(B1) 하나예요.',
          '그 면에 닿는 내 말을 찾아요. C1의 □는 한 칸 왼쪽으로 B1에 갈 수 있어요. 전 턴에 C1로 와 둔 덕분이에요.',
          'B1로 가서 A1/B1에 벽을 세우면 A1은 네 면이 다 막혀요. B1에 서 있기만 해서는 안 돼요. 벽바둑 II에서는 매 턴 말을 움직여야 해서, 내 □가 떠나는 순간 문이 다시 열려요.',
          'AI □는 판이 끝날 때까지 A1 한 칸에서 못 나오고, 그 말의 땅은 1칸으로 끝나요. 이제 남은 판은 AI 말 셋과의 싸움이에요.',
        ],
        engine: `이 자리의 ${ENG.trap.n}가지 수를 모두 둬 봤어요. 박수달님의 수가 1위예요(땅 약 +${ENG.trap.best}칸). 2위는 약 ${ENG.trap.second}칸으로 2칸쯤 낮고, 같은 B1로 가도 벽을 아래(B1/B2)에 세우면 약 ${ENG.trap.wrongWall}칸이에요. 가운데값은 약 ${ENG.trap.median}칸이에요. 다만 준비 수(C2→C1)에서는 엔진이 같은 C1로 가되 다른 벽(B1/C1)을 더 좋게 봤고, AI가 그다음 턴에 A1에서 나오지 않은 건 AI의 실수였어요. 결정적인 건 그 기회가 오자 바로 닫은 이번 수예요.`,
        pattern: { see: 'AI 말이 선 칸의 세 면이 벽이나 판 끝', act: '내 말을 남은 한 면 옆 칸으로 옮기고, AI 말과 맞닿은 그 면에 벽' },
        drill: trapDrill('ko'),
        note: `이 판은 ${G2.score[0]} 대 ${G2.score[1]}으로 끝났고, 끝났을 때 AI 말 넷 중 셋이 한 칸짜리 방에 갇혀 있었어요. 이긴 10판 전체로 봐도, 끝났을 때 네 면이 다 막힌 AI 말이 평균 ${WINS.sealedAvg}개예요.`,
      } : {
        id: 'moment-trap', title: 'An AI piece with three sides closed: shut the last one', lead: 'The AI square walled itself in at a corner. 박수달 had already stepped close, and shut the last side.',
        situation: [
          'The same game, 박수달\'s fifteenth move. By the territory estimate the AI looked about 5 cells ahead.',
          'Two turns earlier the AI moved its square from A2 to A1 and walled the side below it (A1/A2). 박수달 answered at once with the square C2→C1, closing in. On its next turn the AI did not step out of A1; it moved moment 2\'s square instead (G4→F4).',
        ],
        figure: trap('en'),
        caption: 'From Replay 1. The "Moment 3" chip in the replay shows the turns around it.',
        why: [
          'Count the four sides of the AI piece\'s cell. A1 has the edge above and to the left, and below it the wall the AI built itself. Only the right side, B1, is open.',
          'Find a piece that reaches that side: the square on C1 can go one step left to B1, thanks to the step to C1 the turn before.',
          'Go to B1 and wall A1/B1: all four sides of A1 are closed. Standing on B1 isn\'t enough: in Wall Go II you must move a piece every turn, and the door opens again the moment your square leaves.',
          'The AI square stays on A1 for the rest of the game, and its land ends at one cell. The rest of the board is a fight against three AI pieces.',
        ],
        engine: `We played all ${ENG.trap.n} legal turns here. 박수달's move is first (about +${ENG.trap.best} cells). Second is about ${ENG.trap.second}, two cells lower; going to B1 but walling below it (B1/B2) is about ${ENG.trap.wrongWall}. The median is about ${ENG.trap.median}. On the set-up move (C2→C1) the engine preferred the same step with another wall (B1/C1), and the AI not stepping out of A1 on the next turn was the AI's own mistake. What decided it was closing the door the moment the chance came.`,
        pattern: { see: 'an AI piece on a cell with three sides closed by walls or the edge', act: 'move next to the last open side and wall the side it shares with the AI piece' },
        drill: trapDrill('en'),
        note: `This game ended ${G2.score[0]}–${G2.score[1]} with three of the AI's four pieces sealed in one-cell rooms. Across all ten wins, an average of ${WINS.sealedAvg} AI pieces had all four sides closed at the end.`,
      }),
      {
        id: 'replay-1',
        title: ko ? `복기 1 — ${G2.score[0]} 대 ${G2.score[1]}` : `Replay 1: ${G2.score[0]}–${G2.score[1]}`,
        lead: ko ? '장면 1~3의 판이에요. 중반까지 AI가 앞서 보이다가, AI 말이 하나씩 갇히며 뒤집혀요.' : 'The game of moments 1–3. The AI looks ahead into the middle game, then its pieces get sealed one by one and it flips.',
        blocks: [
          { type: 'figure', node: replay(loc, G2, R1_MOMENTS), wide: true },
          { type: 'p', text: ko ? `방 색은 그 방을 가진 사람, 노란 선은 방금 세운 벽이에요. 이 판의 AI 점수 ${G2.score[1]}점 가운데 3점이 한 칸짜리 방 세 개예요. AI의 가장 큰 방은 ${G2.largest[1]}칸이었어요.` : `Room colour shows its owner; the yellow line is the wall just placed. Of the AI's ${G2.score[1]} points in this game, 3 are three one-cell rooms; its largest room was ${G2.largest[1]} cells.` },
        ],
      },
      momentSection(loc, 4, ko ? {
        id: 'moment-finish', title: '끝내기: 문을 막고 선 말은 벽을 세우고 빠져요', lead: '내 말이 막고 있는 문은 아직 닫힌 게 아니에요. 한 칸 비키면서 그 자리에 벽을 세워 판을 끝냈어요.',
        situation: [
          `복기 2의 판(${G4.score[0]} 대 ${G4.score[1]}), 박수달님의 마지막 이동이에요. 판의 대부분은 이미 방이 정해졌어요. 남은 건 AI ○(D5)가 든 두 칸짜리 주머니와, 아직 열린 오른쪽 아래예요.`,
        ],
        figure: finish('ko'),
        caption: '복기 2의 마지막 장면이에요. "둔 뒤"가 판이 끝난 모습이에요.',
        why: [
          '주머니의 벽을 세요. D5는 위·왼쪽·아래가 벽, E5는 위·오른쪽이 벽이에요. 밖으로 열린 곳은 E5 아래(E6) 하나예요.',
          '그 문에 내 ○가 서 있어요. 말은 상대가 지나가는 걸 막지만, 점수의 방은 벽으로만 나뉘어요. 지금 D5·E5와 오른쪽 아래는 아직 한 방이라 누구의 땅도 아니에요.',
          '벽바둑 II에서는 매 턴 말을 움직여야 해요. 그래서 E6로 한 칸 내려서면서, 방금 떠난 문(E5/E6)에 벽을 세워요.',
          'AI는 D5·E5 두 칸을 얻고, 오른쪽 아래 14칸은 박수달님 방이 돼요. 모든 방이 닫혀서 판이 바로 끝나요.',
        ],
        engine: `빈칸이 적은 끝판이라 엔진이 ${ENG.close.n}가지 수를 모두 끝까지 읽었어요. 판을 바로 끝내며 ${ENG.close.margin}칸 차로 이기는 수는 이것 하나예요. 다른 수 중 가장 좋은 수도 ${ENG.close.next}칸 차, 같은 E6로 가서 벽을 옆(E6/F6)에 세우면 약 ${ENG.close.sideWall}칸 차예요. 문을 비키며 D6로 꺾는 수(${ENG.close.losing}가지)는 AI ○가 빠져나와 지는 수예요.`,
        pattern: { see: '내 말이 서서 막고 있는 문 (벽은 아직 없음)', act: '그 말을 한 칸 비키면서, 방금 떠난 문에 바로 벽' },
        drill: finishDrill('ko'),
      } : {
        id: 'moment-finish', title: 'The finish: a piece standing in a door walls it on the way out', lead: 'A door your piece is blocking is not closed yet. 박수달 stepped aside and walled the spot, which ended the game.',
        situation: [
          `Replay 2 (${G4.score[0]}–${G4.score[1]}), 박수달's last move. Most of the board is already settled into rooms. What is left is a two-cell pocket holding the AI circle (D5), and the open bottom right.`,
        ],
        figure: finish('en'),
        caption: 'The last moment of Replay 2. "After" is the finished board.',
        why: [
          'Count the pocket\'s walls. D5 is walled above, left and below; E5 above and to the right. The only way out is below E5 (E6).',
          'Red\'s circle stands in that door. A piece stops the opponent walking through, but rooms for scoring are split by walls only: right now D5–E5 and the bottom right are still one room, nobody\'s land.',
          'In Wall Go II you must move a piece every turn. So step down to E6 and wall the door you just left (E5/E6).',
          'The AI gets D5 and E5, two cells, and the 14 cells at the bottom right become 박수달\'s. Every room is closed, and the game ends at once.',
        ],
        engine: `With so few open cells the engine read all ${ENG.close.n} legal turns to the end. Only this one ends the game at once, winning by ${ENG.close.margin}. The best of the rest wins by ${ENG.close.next}; going to E6 but walling the side (E6/F6) wins by about ${ENG.close.sideWall}. Stepping out of the door to D6 (${ENG.close.losing} moves) lets the AI circle out and loses.`,
        pattern: { see: 'a door your own piece is standing in, with no wall yet', act: 'step that piece aside and wall the door it just left, in the same turn' },
        drill: finishDrill('en'),
      }),
      {
        id: 'replay-2',
        title: ko ? `복기 2 — ${G4.score[0]} 대 ${G4.score[1]}` : `Replay 2: ${G4.score[0]}–${G4.score[1]}`,
        lead: ko ? '이긴 10판 가운데 점수 차가 가장 컸던 판이에요. 중간에 한 번 뒤집혔다가 다시 앞서요.' : 'The widest of the ten wins. It flips once in the middle and comes back.',
        blocks: [
          { type: 'figure', node: replay(loc, G4, R2_MOMENTS), wide: true },
          { type: 'p', text: ko ? '"위기"와 "역전" 칩을 차례로 눌러 보세요. 땅 어림은 각 칸에 어느 쪽 말이 먼저 닿는지로 셌어요. 실제 점수는 끝나야 정해지니, 중간 어림은 흐름을 보는 용도예요.' : 'Press the "Trouble" and "Turn" chips in turn. The estimate counts which side reaches each cell first; real scores exist only at the end, so mid-game estimates show the flow, nothing more.' },
          { type: 'h3', text: ko ? '지고 있어도 같은 방식으로' : 'Behind, and playing the same way' },
          { type: 'p', text: ko
            ? `이긴 10판 중 ${WINS.notAheadHalf}판은 판의 절반 지점에서 땅 어림이 0 이하(동점이거나 뒤짐)였어요. 가장 크게 뒤졌던 판은 절반 지점에서 ${WINS.worstHalf}칸 뒤졌는데 11 대 10으로 이겼어요. 동점(14 대 14)인 판은 가장 큰 방이 10칸 대 6칸이라 이겼어요. 기록으로 보면 뒤질 때 큰 방을 노리기보다, 장면 2·3처럼 AI 말의 출구를 하나씩 줄이는 수를 계속 두는 것 같아요.`
            : `${WINS.notAheadHalf} of the ten wins were level or behind at the halfway point by the estimate. The worst was ${WINS.worstHalf} cells behind at halfway and still won 11–10. The 14–14 tie was won on the largest room, 10 cells to 6. Going by the record, when behind they don't reach for a big room; they keep cutting the AI pieces' exits one at a time, as in moments 2 and 3.` },
        ],
      },
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 생각을 어디에 쓰나' : 'Why it\'s fast: where the thinking goes',
        blocks: [
          { type: 'p', text: ko
            ? '벽바둑 기록에는 수마다 시간이 남지 않고, 판이 끝난 시각만 남아요. 그래서 "어느 수에서 오래 생각했는지"는 알 수 없어요. 대신 판이 끝난 시각과 수의 개수로 빠르기를, 엔진과 견줘 무엇에 생각을 썼는지를 봤어요.'
            : 'Wall Go records keep no time per move, only when each game ended, so we can\'t say which move took a long think. Instead we read the pace from the end times and move counts, and compared the moves with the engine to see where the thinking went.' },
          { type: 'list', ordered: true, items: ko ? [
            `**판 하나에 3분 반쯤.** 12월 9일 새벽, 박수달님은 ${TIME.sessionMin}분 동안 매우 어려움을 ${TIME.session}판 뒀어요(이 중 ${TIME.sessionWins}판 승리). 가장 빨리 끝난 승리는 앞 판이 끝나고 ${TIME.fastest.ko} 만에 끝났어요. 그 판에서 박수달님은 ${TIME.fastestActs}번(배치 2 + 이동 ${TIME.fastestActs - 2}), AI는 ${TIME.fastestAi}번 뒀고 AI는 한 수에 1~1.5초를 써요. 박수달님은 한 번에 평균 ${TIME.perAct}초도 쓰지 않은 셈이에요.`,
            `**배치에는 생각을 쓰지 않아요.** 10판 중 ${WINS.c5f3}판이 C5·F3이에요(장면 1). 엔진도 좋은 자리들끼리의 차이는 반 칸 안팎으로 보니, 매번 새로 고민할 이유가 적어요.`,
            `**모양이 보이면 바로.** 장면 2~4는 모두 엔진 1순위였어요. AI 말 옆의 "남은 문 하나", "세 면이 막힌 칸", "내 말이 막고 선 문"은 세기만 하면 답이 나와요. 기록으로 보면 이런 모양에서는 오래 재지 않고 두는 것 같아요(수마다 시간이 없어 짐작이에요).`,
            `**나머지는 "충분히 좋은 수"로.** 이긴 10판의 수 ${ENG.agree.moves}개를 엔진과 견주면, 엔진 1순위와 똑같은 수는 ${ENG.agree.same}개(${pct(ENG.agree.same, ENG.agree.moves)}%)예요. 하지만 엔진이 고른 수보다 1칸 넘게 손해 보지 않은 수는 ${ENG.agree.within1}개(${pct(ENG.agree.within1, ENG.agree.moves)}%)예요. 모든 수를 끝까지 읽지 않고, 결정적인 자리에서만 정확하게 두는 방식으로 보여요.`,
          ] : [
            `**About three and a half minutes a game.** In the early hours of 9 December, 박수달 played ${TIME.session} hardest-level games in ${TIME.sessionMin} minutes (${TIME.sessionWins} of them wins). The fastest win ended ${TIME.fastest.en} after the previous game. In it 박수달 acted ${TIME.fastestActs} times (2 placements + ${TIME.fastestActs - 2} moves) and the AI ${TIME.fastestAi} times, at 1–1.5 s per AI move. That leaves 박수달 under ${TIME.perAct} s per action on average.`,
            `**No thinking spent on placement.** ${WINS.c5f3} of the ten wins used C5 + F3 (moment 1). The engine itself puts the gap between the good cells at about half a cell, so there's little reason to think it over each time.`,
            `**Shapes on sight.** Moments 2–4 were all the engine's first choice. "The last door beside an AI piece", "a cell with three sides closed", "a door your own piece is standing in": counting gives the answer. Going by the record, these shapes are played without a long think (with no per-move times, that's an inference).`,
            `**The rest: good enough, quickly.** Of the ${ENG.agree.moves} moves in the ten wins, ${ENG.agree.same} (${pct(ENG.agree.same, ENG.agree.moves)}%) were exactly the engine's first choice, but ${ENG.agree.within1} (${pct(ENG.agree.within1, ENG.agree.moves)}%) gave up no more than a cell against it. Not every move is read to the end; the precision goes into the decisive spots.`,
          ] },
          { type: 'p', text: ko ? '엔진 비교는 결과가 이미 정해진 끝판 수를 뺀 값이에요. 엔진의 땅 어림은 탐색 깊이에 따라 1칸 안팎 흔들려서, "1칸 안"은 엔진에게도 거의 같은 수라는 뜻으로 읽어 주세요.' : 'The engine comparison leaves out endgame moves whose result was already settled. The engine\'s estimate wobbles by about a cell with search depth, so read "within a cell" as "about as good, even for the engine".' },
        ],
      },
      closing(loc, {
        slug: 'ranker-baksudal',
        key: ko ? 'AI 말이 빈 땅으로 가는 문을 세고, 마지막 하나는 벽으로 닫아요.' : 'Count the doors an AI piece has into open land, and wall the last one.',
        why: ko ? `장면 2~4는 같은 생각이에요. AI 말 옆의 열린 면이나 문을 세고, 하나만 남았으면 내 말을 그 옆에 세운 뒤 벽으로 닫아요. 말로 막고 서 있는 것만으로는 닫히지 않아요. 이긴 10판이 끝났을 때 네 면이 다 막힌 AI 말은 평균 ${WINS.sealedAvg}개였어요.` : `Moments 2–4 are one idea: count the open sides or doors beside an AI piece, and when one is left, stand a piece next to it and wall it. Standing in it alone doesn't close it. At the end of the ten wins, ${WINS.sealedAvg} AI pieces on average had all four sides closed.`,
        games: [
          { href: '/wallgo-2', label: ko ? '벽바둑 II 하러 가기' : 'Play Wall Go II', sub: ko ? 'AI 대국: 쉬움~매우 어려움' : 'vs the AI, easy to hardest' },
          { href: '/wallgo-2/guide', label: ko ? '벽바둑 II 공략' : 'Wall Go II guide', sub: ko ? '말 움직임, 동률 규칙, 1:1 배치' : 'Moves, the tie rule, 1:1 openings' },
        ],
        related: ['ranker-killer', 'ranker-hamster29'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `벽바둑 II AI 대국 기록: 박수달님의 어려움 ${HARD.games}판, 매우 어려움 ${HELL.games}판과 매우 어려움 승리 10판의 복기(배치, 이동, 벽), 판이 끝난 시각.`,
      '전체 평균 승률: 같은 난이도의 모든 AI 대국 기록.',
      '엔진 확인: 사이트의 매우 어려움 AI(src/lib/wallgoHell.ts)로 장면마다 둘 수 있는 모든 수를 두고, 둔 뒤의 판을 AI 차례로 다시 읽은 값(땅 칸 수 어림). 연습 판은 실제 판을 좌우로 뒤집어 같은 방법으로 다시 확인했어요.',
      '땅 어림(복기의 흐름): 각 빈칸에 어느 쪽 말이 먼저 닿는지로 센 값(src/lib/wallgo.ts의 estimateTerritory). 실제 점수가 아니에요.',
    ] : [
      `Wall Go II AI games: ${HARD.games} on hard and ${HELL.games} on the hardest level, the replays of the ten hardest-level wins (placement, moves, walls) and when each game ended.`,
      'Average win rates: every AI game on the same level.',
      'Engine checks: the site\'s hardest AI (src/lib/wallgoHell.ts) playing every legal turn of each moment and reading the position after it with the AI to move (an estimate in cells). The practice boards are the real positions mirrored left↔right, checked the same way.',
      'Territory estimate (the replay flow): which side reaches each empty cell first (estimateTerritory in src/lib/wallgo.ts). Not real scores.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-baksudal',
  category: 'players',
  games: ['wallgo2'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
