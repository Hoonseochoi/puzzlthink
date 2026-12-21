// 고수들의 비법: 킬러님의 공략법 — 퍼즐의 탑 1위와 매우 어려움 AI 여섯 게임. Built around 결정적 장면: real moments
// of the player's recorded wins against the AI, each checked with the site's own 매우 어려움 engine (벽바둑: every legal
// turn searched with the AI to move; 십이장기: every legal move searched, the repetition ban included; 오목: the rules —
// a four must be blocked, an open four cannot be). Numbers are aggregates of the player's own records (2026-12-20);
// comparisons with other players are aggregates only. No tower board is shown. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import LazyReplay from '@/components/devlog/LazyReplay';
import { WallgoView, type Moment } from '@/components/devlog/ColumnReplay';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import type { WallgoData } from '@/components/devlog/boards';
import { KILLER_WALLGO2 as W2 } from './data/replays/killer-wallgo2';
import { KILLER_WALLGO as W1 } from './data/replays/killer-wallgo';
import { KILLER_JANGGI as J } from './data/replays/killer-janggi';
import { KILLER_GOMOKU as B } from './data/replays/killer-gomoku';
import { type Loc, REPLAY_NOTE, baseSources, closing, momentSection } from './masters-kit';

// ── Records (2026-12-20)
const TOWER = { rank: 1, floor: 93, attempts: 424 };
// [game ko, game en, games, wins, draws, everyone's 매우 어려움 win rate %]
const HELL: [string, string, number, number, number, number][] = [
  ['벽바둑', 'Wall Go', 17, 12, 1, 9.2],
  ['벽바둑 II', 'Wall Go II', 18, 14, 0, 8.3],
  ['십이장기', '12 Janggi', 11, 10, 0, 1.1],
  ['컬러 링크', 'Color Link Duel', 49, 42, 0, 10.8],
  ['블라인드 오목', 'Blind Gomoku', 61, 58, 0, 31.9],
  ['러시아장기', 'Russian Janggi', 12, 12, 0, 17.4],
];
const pct = (a: number, b: number) => Math.round((100 * a) / b);
const friendly = (v: number, loc: Loc) => (v < 2 ? (loc === 'ko' ? '약 1%' : 'about 1%') : `${loc === 'ko' ? '약 ' : 'about '}${Math.round(v)}%`);

// ── 벽바둑 I·II: all 24 매우 어려움 wins with a saved record (11 + 13) against the other winners' 222
const WG = {
  wins: 24, besideMe: 24, besideOthers: 60,
  earlyWall: { w1: 56, w2: 59 }, lateWall: { w1: 26, w2: 6 },
  aiScore: { me: 11, others: 14 }, aiRoom: { me: 5, others: 7 },
  notAheadHalf: 13, move: '1.4–1.6',
};
// ── 십이장기: 10 매우 어려움 wins with a record (3 moving first, 7 with the AI first)
const JG = { firstGames: 3, sameLine: 41, aiFirst: 7, aiFirstSame: 6 };
// ── 블라인드 오목: 56 wins with a record against the other winners' 321
const BG = { games: 61, wins: 58, streak: 33, peeks: 0, distinct: 55, knight: 68, knightOthers: 53, touch: 4, touchOthers: 23, moves: 27 };
// ── 러시아장기: 11 wins with a record
const RJ = { rec: 11, centre: 10, offer: 10, lift: 7 };
// ── 컬러 링크 by board: [ko, en, games, wins, everyone's win rate %]
const CL: [string, string, number, number, number][] = [['모래시계', 'Hourglass', 31, 28, 10], ['십자', 'Cross', 15, 14, 12]];
// ── 퍼즐의 탑: floors retried most (floor, game ko, game en, attempts)
const HARD_FLOORS: [number, string, string, number][] = [
  [24, '히든 워드 확장판', 'Hidden Word: Expansion', 68], [11, '히든 워드', 'Hidden Word', 52], [47, '히든 워드 확장판', 'Hidden Word: Expansion', 41],
  [72, '히든 워드 확장판', 'Hidden Word: Expansion', 22], [33, '무거운 13', 'Heavy 13', 15], [79, '수식의 탑 (어려움)', 'Tower of Equations (hard)', 13],
  [53, '벽바둑 (어려움 AI)', 'Wall Go (hard AI)', 12], [52, '안개 슬리더', 'Fog Slither', 11], [64, '벽바둑 II (어려움 AI)', 'Wall Go II (hard AI)', 11],
];
const DAYS: [string, number, number][] = [['12/18', 177, 32], ['12/19', 214, 90], ['12/20', 33, 93]];

// ── Replays
const WG2_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '시작: 킬러님의 ○(빨강)는 B2·F6, AI의 ○(파랑)는 F2·B6에 고정이에요.', en: 'Start: 킬러\'s circles (red) sit on B2 and F6, the AI\'s (blue) on F2 and B6.' },
  { at: W2.moments.placed, tag: { ko: '배치', en: 'Placement' }, ko: '배치 끝: □는 C5와 E2. C5는 AI ○ B6 바로 옆, E2는 AI ○ F2 바로 옆이에요.', en: 'Placement done: the squares go on C5 and E2, right beside the AI circles on B6 and F2.' },
  { at: W2.moments.firstAiWall, tag: { ko: '첫 벽', en: 'First wall' }, ko: '첫 벽부터 AI 말이 선 칸의 한 면을 막아요.', en: 'The very first wall closes a side of a cell an AI piece stands on.' },
  { at: W2.moments.flip, tag: { ko: '역전', en: 'Ahead' }, ko: '땅을 어림해 보면 여기서부터 끝까지 킬러님이 계속 앞서요.', en: 'By the territory estimate, 킬러 stays ahead from here to the end.' },
  { at: W2.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${W2.score[0]} 대 ${W2.score[1]}. AI의 가장 큰 방은 ${W2.largest[1]}칸뿐이에요.`, en: `End: ${W2.score[0]}–${W2.score[1]}. The AI's largest room is only ${W2.largest[1]} cells.` },
];
const WG1_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '벽바둑(I)은 모든 말이 ○예요. 이번에는 AI가 먼저 놓아요.', en: 'In Wall Go (I) every piece is a circle. This time the AI places first.' },
  { at: W1.moments.placed, tag: { ko: '배치', en: 'Placement' }, ko: '배치 끝: C6(AI ○ B6 옆)과 E2(AI ○ F2 옆). 벽바둑 II와 같은 생각이에요.', en: 'Placement done: C6 (beside the AI on B6) and E2 (beside F2). The same idea as in Wall Go II.' },
  { at: W1.moments.firstAiWall, tag: { ko: 'AI 옆 벽', en: 'Wall on the AI' }, ko: 'AI 말 바로 옆에 벽. AI가 넓게 퍼지기 전에 길을 줄여요.', en: 'A wall right beside an AI piece, cutting its paths before it spreads.' },
  { at: W1.moments.flip, tag: { ko: '굳히기', en: 'Locked in' }, ko: '이 판은 땅 어림으로 한 번도 뒤진 적이 없어요. 여기서부터는 계속 앞서요.', en: 'This game never fell behind on the estimate; from here it stays ahead.' },
  { at: W1.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${W1.score[0]} 대 ${W1.score[1]}. 킬러님의 땅 ${W1.score[0]}칸이 모두 한 방이에요.`, en: `End: ${W1.score[0]}–${W1.score[1]}. All ${W1.score[0]} of 킬러's cells are one single room.` },
];
const JG_MOMENTS: Moment[] = [
  { at: -1, tag: { ko: '시작', en: 'Start' }, ko: '시작: 아래(초록)가 킬러님, 위(빨강)가 AI예요. 킬러님이 먼저 둬요.', en: 'Start: 킬러 is at the bottom (green), the AI at the top (red). 킬러 moves first.' },
  { at: 0, tag: { ko: '1수 자 교환', en: '1 · pawn trade' }, ko: '1수: 자로 마주 선 AI 자를 바로 잡아요. AI 상이 다시 잡아서 서로 자를 하나씩 손에 들어요.', en: 'Move 1: the pawn takes the facing AI pawn at once. The AI bishop takes back; each side now holds a pawn.' },
  { at: 4, tag: { ko: '3수 상×장', en: '3 · bishop takes rook' }, ko: '3수: 가운데로 올린 상으로, A3에 내려온 AI 장을 잡아요.', en: 'Move 3: the bishop, brought to the centre, takes the AI rook that came down to A3.' },
  { at: 8, tag: { ko: '5수 장 놓고 잡기', en: '5 · drop and take' }, ko: '5수: 손에 든 장을 B2에 놓았다가 B3의 상을 잡아요. 처음 열 수 남짓은 이렇게 계속 맞바꿔요.', en: 'Move 5: the rook from hand, dropped on B2, takes the bishop on B3. The first ten or so moves keep trading like this.' },
  { at: 18, tag: { ko: '10수 자 벽', en: '10 · pawn wall' }, ko: '10수: 손에 든 자 두 개를 A2·B2에 놓아 앞줄을 막아요.', en: 'Move 10: two pawns from hand go on A2 and B2 and close the front row.' },
  { at: 20, tag: { ko: '기다리기', en: 'Waiting' }, ko: '11–17수: 장과 왕이 제자리 가까이를 오가며 기다려요. AI가 먼저 들어오게 해요.', en: 'Moves 11–17: rook and king step back and forth near home and wait for the AI to come in first.' },
  { at: 32, tag: { ko: '반복 금지', en: 'Repetition ban' }, ko: '33수째: AI의 상 B4→C3는 같은 판이 세 번째라 둘 수 없어요(장면 3).', en: 'Ply 33: the AI bishop B4→C3 would repeat the position a third time and is banned (moment 3).' },
  { at: 34, tag: { ko: '장 잡기', en: 'Rook taken' }, ko: '34수째: 어쩔 수 없이 C3로 들어온 AI 장을 바로 잡아요.', en: 'Ply 34: the AI rook, forced onto C3, is taken at once.' },
  { at: 37, tag: { ko: '장 놓기 B3', en: 'Rook drop B3' }, ko: '38수째: 장을 B3에 놓아 왕과 상을 한 번에 노려요(장면 4).', en: 'Ply 38: the rook dropped on B3 hits the king and bishop at once (moment 4).' },
  { at: 40, tag: { ko: '41수째', en: 'Ply 41' }, ko: `21수(전체 ${JG.sameLine}수째): 킬러님이 먼저 둔 두 판은 여기까지 똑같아요. 이 뒤는 판마다 달라요.`, en: `Move 21 (ply ${JG.sameLine}): 킬러's two games as first player are identical up to here. After this, every game is different.` },
  { at: J.moves.length - 1, tag: { ko: '끝', en: 'End' }, ko: '끝: 왕으로 AI 왕을 잡아요.', en: 'End: the king takes the AI king.' },
];
const BG_MOMENTS: Moment[] = [
  { at: -1, tag: { ko: '시작', en: 'Start' }, ko: '흑(킬러님)이 먼저, 가운데에서 시작해요. 실제 판에서는 모든 돌이 같은 색이에요. 아래 버튼으로 그렇게 볼 수 있어요.', en: 'Black (킬러) starts in the centre. In the real game every stone looks the same; the button below shows it that way.' },
  { at: 2, tag: { ko: '날일자', en: 'Knight\'s move' }, ko: '두 번째 돌은 첫 돌에서 날일자(두 칸 아래, 한 칸 옆)예요.', en: 'The second stone is a knight\'s move from the first (two down, one across).' },
  { at: 10, tag: { ko: 'AI 넷 막기', en: 'Block the four' }, ko: 'AI의 대각선 넷, 그 끝을 막는 수예요. 상대 돌 자리도 기억하고 있어야 둘 수 있어요.', en: 'This blocks the end of the AI\'s diagonal four: you need to remember the opponent\'s stones too.' },
  { at: 20, tag: { ko: '사삼', en: 'Four-three' }, ko: 'L6: 가로 넷과 대각선 셋을 한 번에(장면 5). AI는 M6을 막아야 해요.', en: 'L6: a four across and a three on the diagonal at once (moment 5). The AI must block M6.' },
  { at: 22, tag: { ko: '열린 넷', en: 'Open four' }, ko: 'M7: 양쪽이 빈 대각선 넷. AI는 한쪽 끝만 막을 수 있어요.', en: 'M7: a diagonal four open at both ends. The AI can block only one.' },
  { at: B.moves.length - 1, tag: { ko: '끝', en: 'End' }, ko: `끝: 다른 쪽 끝을 채워 다섯. ${B.moves.length}수, 엿보기 0번.`, en: `End: the other end makes five. ${B.moves.length} moves, no peeks.` },
];

// ── 결정적 장면: boards (only the frames each figure needs go to the browser)
type Frame = WallgoData['frames'][number];
const wkey = (a: number[], b: number[]) => { const s1 = `${a[0]},${a[1]}`, s2 = `${b[0]},${b[1]}`; return s1 < s2 ? `${s1}|${s2}` : `${s2}|${s1}`; };
/** The same position mirrored left↔right (the drills: same idea, new board). */
const flip = (f: Frame): Frame => ({ p: f.p.map(([pl, k, r, c]) => [pl, k, r, 6 - c]), w: f.w.map((w) => { const [a, b] = w.split('|').map((t) => t.split(',').map(Number)); return wkey([a[0], 6 - a[1]], [b[0], 6 - b[1]]); }) });
const wg = (g: WallgoData, a: number, b: number) => ({ kind: 'wallgo' as const, data: { frames: g.frames.slice(a - 1, b + 1) } });
const wgFlip = (g: WallgoData, i: number) => ({ kind: 'wallgo' as const, data: { frames: [flip(g.frames[i - 1]), flip(g.frames[i])] } });
const jg = (upto: number) => ({ kind: 'janggi' as const, data: { first: J.first, moves: J.moves.slice(0, upto + 1) } });
const bg = (upto: number) => ({ kind: 'gomoku' as const, data: { moves: B.moves.slice(0, upto + 1) } });
/** 오목 drill: the board turned 90° clockwise. */
const bgTurn = (upto: number) => ({ kind: 'gomoku' as const, data: { moves: B.moves.slice(0, upto + 1).map(([p, r, c]) => [p, c, 14 - r]) } });
// 십이장기 cells: 0–2 = A4–C4 (the AI's back row) … 9–11 = A1–C1.
const JC = { A4: 0, B4: 1, C4: 2, A3: 3, B3: 4, C3: 5, A2: 6, B2: 7, C2: 8, A1: 9, B1: 10, C1: 11 } as const;

const wallTrap = (loc: Loc) => (
  <KeyMoment locale={loc} spec={wg(W1, 27, 29)} before={1} after={3}
    hlBefore={{ cells: [[0, 2]], walls: ['0,1|0,2', '0,2|1,2'], move: [[0, 3]], moveWalls: ['0,2|0,3'] }}
    hlAfter={{ cells: [[0, 2]] }}
    caption={loc === 'ko'
      ? ['AI ○(C1): 위는 판 끝, 왼쪽(B1/C1)과 아래(C1/C2)는 벽. 열린 곳은 오른쪽 D1 하나예요.', 'C2→D1, 그리고 C1/D1 벽. AI ○는 끝까지 C1 한 칸에서 못 나와요.']
      : ['The AI circle on C1: the board edge above, walls on the left (B1/C1) and below (C1/C2). Only D1, on the right, is open.', 'C2→D1 and a wall on C1/D1: the AI circle never leaves C1 again.']} />
);
const wallTrapDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={wgFlip(W1, 27)} idx={1} hl={{ labels: [{ wall: '0,3|0,4', text: 'A' }, { wall: '1,2|1,3', text: 'B' }, { wall: '0,3|1,3', text: 'C' }] }}
      question={ko ? '좌우를 뒤집은 연습 판이에요. 빨강(나)의 차례. E2의 말을 옮기고 벽을 하나 세운다면?' : 'A practice board: the same game mirrored. Red (you) to play. Move the piece on E2 and build one wall:'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'D1로 옮기고 D1/E1 벽', why: 'E1의 AI ○는 위(판 끝)·오른쪽(E1/F1)·아래(E1/E2)가 막혀 있어요. 남은 왼쪽을 막으면 한 칸 방에 갇혀요. 실제 판에서 킬러님이 둔 수이고, 엔진 평가도 가장 높아요(땅 약 +6칸).' },
        { label: 'B', correct: false, text: 'D2로 옮기고 C2/D2 벽', why: '가운데로 나가는 무난한 수지만, AI ○의 출구 D1이 열려 있어요. 엔진 평가 약 +3칸, A보다 3칸쯤 손해예요.' },
        { label: 'C', correct: false, text: 'D2로 옮기고 D1/D2 벽', why: 'D1/D2 벽은 AI ○가 D1로 나오는 걸 막지 못해요. 엔진 평가 약 +2칸이에요.' },
      ] : [
        { label: 'A', correct: true, text: 'To D1, wall on D1/E1', why: 'The AI circle on E1 is closed above (edge), right (E1/F1) and below (E1/E2). Closing the left traps it in a one-cell room. This is 킬러\'s move in the real game, and the engine rates it highest (about +6 cells).' },
        { label: 'B', correct: false, text: 'To D2, wall on C2/D2', why: 'A fine central move, but the AI circle\'s exit, D1, stays open. The engine rates it about +3, three cells worse than A.' },
        { label: 'C', correct: false, text: 'To D2, wall on D1/D2', why: 'This wall doesn\'t stop the AI circle stepping out to D1. The engine rates it about +2.' },
      ]} />
  );
};

const wallCut = (loc: Loc) => (
  <KeyMoment locale={loc} spec={wg(W2, 34, 36)} before={1} after={3}
    hlBefore={{ cells: [[3, 5]], move: [[4, 5]], moveWalls: ['3,5|4,5'] }}
    caption={loc === 'ko'
      ? ['AI □(F4) 바로 아래 F5가 오른쪽 아래 빈 땅으로 들어가는 문이에요.', 'G5→F5, F4/F5 벽. AI □가 오른쪽 아래로 내려올 길이 닫혀요.']
      : ['F5, right below the AI square on F4, is the door into the empty bottom-right.', 'G5→F5 and a wall on F4/F5: the AI square\'s way down is shut.']} />
);
const wallCutDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={wgFlip(W2, 34)} idx={1} hl={{ labels: [{ wall: '3,1|4,1', text: 'A' }, { wall: '4,0|4,1', text: 'B' }, { wall: '0,1|1,1', text: 'C' }] }}
      question={ko ? '좌우를 뒤집은 연습 판이에요. 빨강(나)의 차례. 어느 벽이 가장 좋을까요?' : 'A practice board: the same game mirrored. Red (you) to play. Which wall is best?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'A5→B5, B4/B5 벽', why: 'B4의 AI □와 왼쪽 아래 빈 땅 사이 문을 닫아요. 실제 판에서 킬러님이 둔 수이고 엔진 1순위예요.' },
        { label: 'B', correct: false, text: 'A5→B5, A5/B5 벽', why: '같은 자리로 가지만 벽 방향이 달라요. B4와 B5 사이가 열려 있어서 아래 땅이 AI 방과 이어져요. 엔진은 A보다 낮게 봐요.' },
        { label: 'C', correct: false, text: 'B2→B1, B1/B2 벽', why: '위쪽 일을 먼저 하는 수예요. 그사이 아래쪽 문이 열려 있어요. 엔진 평가는 A보다 약 2칸 낮아요.' },
      ] : [
        { label: 'A', correct: true, text: 'A5→B5, wall on B4/B5', why: 'It shuts the door between the AI square on B4 and the empty bottom-left. 킬러\'s move in the real game, and the engine\'s first choice.' },
        { label: 'B', correct: false, text: 'A5→B5, wall on A5/B5', why: 'Same square, wrong side: B4 and B5 stay connected, so the bottom area still joins the AI\'s room. The engine rates it below A.' },
        { label: 'C', correct: false, text: 'B2→B1, wall on B1/B2', why: 'Work at the top first, with the bottom door still open. About two cells worse than A by the engine.' },
      ]} />
  );
};

const janggiBan = (loc: Loc) => (
  <KeyMoment locale={loc} spec={jg(34)} before={32} after={34}
    hlBefore={{ cells: [JC.B4, JC.C2], move: [JC.C3] }}
    caption={loc === 'ko'
      ? ['33수째 AI 차례. 늘 하던 상 B4→C3는 같은 자리가 세 번째가 돼서 둘 수 없어요. C3는 킬러님의 장(C2)이 지켜요.', 'AI는 장을 C3로 내보냈고(33수), 킬러님의 장이 바로 잡았어요(34수).']
      : ['Ply 33, the AI to move. Its usual bishop B4→C3 would repeat the position a third time, so it is not allowed. C3 is guarded by 킬러\'s rook on C2.', 'The AI sends its rook to C3 (ply 33) and 킬러\'s rook takes it (ply 34).']} />
);
const janggiBanDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={jg(31)} idx={31} hl={{ labels: [{ cell: JC.A3, text: 'A' }, { cell: JC.C2, text: 'B' }, { cell: JC.B1, text: 'C' }] }}
      question={ko ? '32수째, 킬러님(아래) 차례예요. AI는 상(B4↔C3)과 왕을 오가며 버티는 중이고, 손에 상을 하나 더 쥐고 있어요. 어떻게 둘까요?' : 'Ply 32, 킬러 (bottom) to move. The AI is shuffling its bishop (B4↔C3) and king, with an extra bishop in hand. What now?'}
      choices={ko ? [
        { label: 'A', correct: false, text: '자 A2→A3 (앞으로 나가기)', why: 'A3는 AI 왕(A4) 바로 앞이라 바로 잡혀요. 엔진으로 끝까지 읽으면 지는 수예요.' },
        { label: 'B', correct: true, text: '장 C1→C2 (기다리기)', why: 'C3를 지키면서 기다려요. AI가 버티던 상 B4→C3는 다음 차례에 같은 자리가 세 번째가 돼서 막혀요. 엔진 평가도 이 수만 불리함을 지워요.' },
        { label: 'C', correct: false, text: '장 C1→B1', why: 'C열이 비어서 AI 장이 내려올 길이 열려요. 엔진으로 끝까지 읽으면 지는 수예요.' },
      ] : [
        { label: 'A', correct: false, text: 'Pawn A2→A3 (push)', why: 'A3 is right in front of the AI king on A4: it is taken at once. Read to the end, the engine says this loses.' },
        { label: 'B', correct: true, text: 'Rook C1→C2 (wait)', why: 'Guard C3 and wait. The AI\'s holding move, bishop B4→C3, becomes a third repetition next turn and is banned. Only this move wipes out the deficit by the engine.' },
        { label: 'C', correct: false, text: 'Rook C1→B1', why: 'It empties the C file and opens a road for the AI rook. Read to the end, the engine says this loses.' },
      ]} />
  );
};

const janggiDrop = (loc: Loc) => (
  <KeyMoment locale={loc} spec={jg(40)} before={37} after={40}
    hlBefore={{ cells: [JC.A3, JC.C3, JC.B2], move: [JC.B3] }}
    caption={loc === 'ko'
      ? ['손에 장 하나. B3에서 장은 A3의 AI 왕과 C3의 AI 상을 한 번에 노려요. B3는 킬러님의 자(B2)가 지켜요.', '왕은 A4로 피할 수밖에 없고(39수), 킬러님은 C3의 상을 잡아요(40수).']
      : ['A rook in hand. On B3 it hits the AI king on A3 and the bishop on C3 at once, and B3 is guarded by 킬러\'s pawn on B2.', 'The king has to run to A4 (ply 39), and 킬러 takes the bishop on C3 (ply 40).']} />
);

const gomokuFork = (loc: Loc) => (
  <KeyMoment locale={loc} spec={bg(22)} before={19} after={22}
    hlBefore={{ cells: [[9, 8], [9, 9], [9, 10], [11, 9], [10, 10]], move: [[9, 11]] }}
    hlAfter={{ cells: [[11, 9], [10, 10], [9, 11], [8, 12]], labels: [{ cell: [12, 8], text: '1' }, { cell: [7, 13], text: '2' }] }}
    caption={loc === 'ko'
      ? ['흑(킬러님): 가로 I6·J6·K6(왼쪽 H6은 AI 돌), 대각선 J4·K5. 두 줄이 L6에서 만나요.', 'L6 → AI가 M6을 막자 M7. J4–M7이 양쪽(①②)이 빈 열린 넷이 돼요.']
      : ['Black (킬러): I6-J6-K6 across (H6 on the left is the AI\'s), J4-K5 on the diagonal. Both lines meet on L6.', 'L6, the AI blocks M6, then M7: J4–M7 is an open four with both ends (1, 2) empty.']} />
);
const gomokuForkDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={bgTurn(19)} idx={19} hl={{ labels: [{ cell: [11, 5], text: 'A' }, { cell: [12, 5], text: 'B' }, { cell: [8, 2], text: 'C' }] }}
      question={ko ? '판을 90° 돌린 연습 판이에요. 흑(나)의 차례. 어디에 둘까요?' : 'A practice board: the same game turned 90°. Black (you) to play. Where?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'F4', why: '세로 넷(F7·F6·F5 + 여기)과 대각선 열린 셋(D6·E5 + 여기)이 한 번에 생겨요. AI는 넷부터 막아야 하고, 그다음 대각선을 열린 넷으로 만들면 막을 수 없어요.' },
        { label: 'B', correct: false, text: 'F3', why: '이것도 넷(가운데 F4가 빈 넷)이지만, AI가 F4를 막으면 그 자리가 대각선과 만나는 곳이라 두 줄이 한꺼번에 끊겨요.' },
        { label: 'C', correct: false, text: 'C7', why: '대각선이 셋이 되지만 넷이 아니라 AI가 쉬지 않아도 돼요. AI가 F4 한 곳을 막으면 세로와 대각선이 같이 막혀요.' },
      ] : [
        { label: 'A', correct: true, text: 'F4', why: 'A four down the column (F7, F6, F5 + here) and an open three on the diagonal (D6, E5 + here) at once. The AI must block the four; then the diagonal becomes an open four, which can\'t be stopped.' },
        { label: 'B', correct: false, text: 'F3', why: 'Also a four (with F4 empty in the middle), but when the AI blocks F4 it sits where the diagonal crosses, cutting both lines at once.' },
        { label: 'C', correct: false, text: 'C7', why: 'The diagonal becomes three, not four, so the AI is free. One block on F4 then closes both the column and the diagonal.' },
      ]} />
  );
};

const loading = (loc: Loc) => (loc === 'ko' ? '복기 불러오는 중' : 'Loading the replay');
const replay = (loc: Loc, spec: Parameters<typeof LazyReplay>[0]['spec'], moments: Moment[]) => (
  <LazyReplay title={loading(loc)} locale={loc} spec={spec} moments={moments} legend={REPLAY_NOTE[loc]} />
);
const placement = (loc: Loc) => (
  <div className="mx-auto grid max-w-[560px] gap-3 sm:grid-cols-2">
    {[W2, W1].map((g, k) => (
      <div key={k}>
        <WallgoView data={{ frames: [g.frames[g.moments.placed - 1], g.frames[g.moments.placed]] }} idx={1} />
        <p className="mt-1.5 text-center text-[12px] font-bold text-white/50">{k === 0 ? (loc === 'ko' ? '벽바둑 II: C5·E2' : 'Wall Go II: C5 + E2') : (loc === 'ko' ? '벽바둑: C6·E2' : 'Wall Go: C6 + E2')}</p>
      </div>
    ))}
    <p className="text-center text-[12px] font-bold text-white/45 sm:col-span-2">{loc === 'ko' ? '빨강 = 킬러님, 파랑 = AI · □ = 새로 놓은 말(벽바둑 II)' : 'Red = 킬러, blue = the AI · squares = the placed pieces (Wall Go II)'}</p>
  </div>
);

const recordTable = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 text-[13px]">
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 bg-white/[0.06] px-3.5 py-2 text-[11px] font-black text-(--accent)">
        <span>{ko ? '매우 어려움' : 'Hardest AI'}</span><span className="text-right">{ko ? '킬러님' : '킬러'}</span><span className="w-[64px] text-right">{ko ? '전체 평균' : 'Everyone'}</span>
      </div>
      {HELL.map(([k, e, g, w, d, all]) => (
        <div key={k} className="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-3 border-t border-white/[0.06] px-3.5 py-2.5">
          <span className="break-keep font-bold text-white/85">{ko ? k : e}</span>
          <span className="text-right text-white/70"><b className="font-black text-white">{pct(w, g)}%</b> <span className="text-[12px] text-white/45">{ko ? `${g}판 ${w}승${d ? ` ${d}무` : ''}` : `${w}/${g}${d ? `, ${d} draw` : ''}`}</span></span>
          <span className="w-[64px] text-right text-white/50">{friendly(all, loc)}</span>
        </div>
      ))}
    </div>
  );
};

const badges = (loc: Loc) => {
  const ko = loc === 'ko';
  const wins = HELL.reduce((a, h) => a + h[3], 0);
  const items: [string, string][] = ko
    ? [['퍼즐의 탑', `1위 · ${TOWER.floor}층`], ['탑 도전', `${TOWER.attempts}번`], ['매우 어려움 AI', `6종 · ${wins}승`], ['첫 정복', '블라인드 오목']]
    : [['Puzzle Tower', `#1 · F${TOWER.floor}`], ['Tower attempts', `${TOWER.attempts}`], ['Hardest AIs', `6 games · ${wins} wins`], ['First ever', 'Blind Gomoku']];
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3">
          <p className="break-keep text-[12px] font-bold text-white/50">{label}</p>
          <p className="mt-1 break-keep text-xl font-black text-(--accent)">{value}</p>
        </div>
      ))}
    </div>
  );
};

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '킬러님의 공략법 — 퍼즐의 탑 1위, 매우 어려움 AI를 이긴 결정적 장면 | 고수들의 비법' : "킬러's playbook: #1 in Puzzle Tower and the moves that beat the hardest AIs | Masters' secrets",
      description: ko
        ? `퍼즐의 탑 1위(${TOWER.floor}층)이자 벽바둑·벽바둑 II·십이장기·블라인드 오목·러시아장기·컬러 링크 매우 어려움을 이긴 킬러님의 실제 승리 기록으로 본 공략. 벽바둑 AI 말 가두기, 십이장기 반복 금지와 장 놓기, 블라인드 오목 사삼을 엔진으로 확인했어요.`
        : `How 킬러 plays, from their real winning records: #1 in Puzzle Tower (floor ${TOWER.floor}) and wins against the hardest AI in Wall Go I and II, 12 Janggi, Blind Gomoku, Russian Janggi and Color Link Duel.`,
      keywords: ko ? ['벽바둑 매우 어려움 공략', '벽바둑 AI 이기는 법', '십이장기 공략', '십이장기 첫 수', '블라인드 오목 공략', '러시아장기 공략', '퍼즐의 탑 공략', '킬러', '고수들의 비법'] : ['Wall Go strategy', 'beat Wall Go AI', '12 Janggi opening', 'Blind Gomoku strategy', 'Puzzle Tower', 'PUZZLTHINK'],
    },
    title: ko ? '킬러님의 공략법' : "킬러's playbook",
    lead: ko ? '두기 전에, 상대가 갈 수 있는 곳부터 세요.' : 'Before you move, count where the opponent can go.',
    intro: ko ? [
      `킬러님은 **퍼즐의 탑 1위**(${TOWER.floor}층)이고, 매우 어려움 AI를 상대로 여섯 게임에서 이겼어요. 십이장기 매우 어려움의 전체 평균 승률은 약 1%인데 킬러님은 ${HELL[2][2]}판 중 **${HELL[2][3]}판**을 이겼어요.`,
      '이 글은 킬러님이 이긴 판에서 **승부가 갈린 장면 다섯 개**를 골라, 그 수를 왜 뒀는지와 판 위의 어떤 근거를 읽었는지를 정리했어요. 장면마다 사이트의 매우 어려움 AI 엔진으로 다시 확인했고, 같은 모양을 직접 풀어 보는 연습 판을 붙였어요.',
    ] : [
      `킬러 is **#1 in Puzzle Tower** (floor ${TOWER.floor}) and has beaten the hardest AI in six games. In 12 Janggi everyone wins about 1% of games on the hardest level; 킬러 won **${HELL[2][3]} of ${HELL[2][2]}**.`,
      'We picked **five moments that decided 킬러\'s wins** and wrote down why each move was played and what on the board it was read from. Every moment was re-checked with the site\'s own hardest-AI engine, and each comes with a practice board to try the same idea yourself.',
    ],
    summary: ko ? `퍼즐의 탑 1위 ${TOWER.floor}층, 매우 어려움 AI 여섯 게임 승리. 결정적 장면 다섯: AI 말 가두기, 문 닫기, 반복 금지, 장 놓기, 사삼.` : `#1 Puzzle Tower (floor ${TOWER.floor}), wins over six hardest AIs. Five key moments: trap a piece, shut a door, the repetition ban, a rook drop, four-three.`,
    sections: [
      {
        id: 'records',
        title: ko ? '클리어 기록 한눈에' : 'The records at a glance',
        blocks: [
          { type: 'figure', node: badges(loc) },
          { type: 'figure', node: recordTable(loc), wide: true, caption: ko ? '전체 평균은 그 게임 매우 어려움의 모든 판을 합친 승률이에요.' : 'Everyone = all games ever played on that hardest level.' },
          { type: 'h3', text: ko ? '처음으로 이긴 기록' : 'Firsts' },
          { type: 'list', items: ko ? [
            '**블라인드 오목** 매우 어려움을 처음으로 이긴 사람이에요. 첫 판을 진 뒤 내리 33번 이겼어요.',
            '**벽바둑 II** 매우 어려움을 두 번째로, **십이장기** 매우 어려움을 두 번째로 이겼어요.',
            '**벽바둑**은 네 번째, **컬러 링크**는 다섯 번째, **러시아장기**는 여섯 번째예요.',
            '**모노레일** 어려움도 처음으로 이겼어요.',
          ] : [
            'The first person ever to beat **Blind Gomoku** on the hardest level, then won 33 in a row after losing the first game.',
            'The second to beat **Wall Go II** and the second to beat **12 Janggi** on the hardest level.',
            'Fourth in **Wall Go**, fifth in **Color Link Duel**, sixth in **Russian Janggi**.',
            'Also the first to beat **Monorail** on hard.',
          ] },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-wallgo-trap', title: '벽바둑: 세 면이 막힌 AI 말, 마지막 한 면', lead: 'AI ○가 벽 두 개와 판 끝으로 둘러싸인 칸에 들어왔어요. 남은 한 면을 막아 한 칸짜리 방에 가뒀어요.',
        situation: [
          '벽바둑(I) 매우 어려움, AI가 먼저 둔 판의 중반이에요. 바로 전 턴에 킬러님은 말을 C2로 옮기며 C1 아래(C1/C2)에 벽을 세워 뒀어요. 그러자 AI ○가 A1에서 C1로 옮기고, 자기 왼쪽(B1/C1)에 벽을 세웠어요.',
        ],
        figure: wallTrap('ko'),
        caption: '복기 1의 벽바둑 판에서 고른 장면이에요. "둔 뒤"를 누르면 수가 놓인 판이 보여요.',
        why: [
          'AI 말이 선 칸의 네 면을 세요. C1은 위가 판 끝, 왼쪽은 방금 AI가 세운 벽, 아래는 킬러님이 전 턴에 세운 벽이에요. 열린 면은 오른쪽(D1) 하나예요.',
          '그 면에 닿을 수 있는 내 말을 찾아요. C2의 말은 오른쪽 한 칸, 위로 한 칸 움직여 D1에 갈 수 있어요.',
          'D1로 가서 C1/D1에 벽을 세우면 C1은 네 면이 다 막혀요. AI ○는 판이 끝날 때까지 C1 한 칸에서 못 나오고, 그 말의 땅은 1칸으로 끝나요.',
          '이제 남은 판은 킬러님 말 넷 대 AI 말 셋의 싸움이에요. 이 판은 30 대 13으로 끝났어요.',
        ],
        engine: '이 자리에서 둘 수 있는 94가지 수를 모두 매우 어려움 AI의 탐색으로 둬 봤어요. 가장 높은 수들이 모두 "D1로 가서 C1을 닫는 수"예요. 킬러님의 수는 엔진 어림으로 땅 약 6칸 우세, C1을 닫지 않는 수 중 가장 좋은 수는 약 3칸, 94가지의 가운데값은 약 2칸 열세예요. 다만 바로 앞의 준비 수(C1 아래 벽)는 엔진이 더 좋게 본 수가 있었어요(101가지 중 10위). 결정적인 건 기회가 오자 바로 닫은 이번 수예요.',
        pattern: { see: 'AI 말이 선 칸의 세 면이 벽이나 판 끝', act: '내 말을 남은 한 면 옆으로 옮기고 그 면에 벽' },
        drill: wallTrapDrill('ko'),
      } : {
        id: 'moment-wallgo-trap', title: 'Wall Go: an AI piece with three sides closed', lead: 'The AI circle stepped onto a cell closed by two walls and the board edge. 킬러 shut the last side and trapped it in a one-cell room.',
        situation: [
          'Wall Go (I), hardest AI, the AI moving first, mid-game. On the turn before, 킬러 moved a piece to C2 and built a wall under C1 (C1/C2). The AI circle then moved from A1 to C1 and walled its own left side (B1/C1).',
        ],
        figure: wallTrap('en'),
        caption: 'From the Wall Go game in Replay 1. Press "After" to see the move played.',
        why: [
          'Count the four sides of the AI piece\'s cell. C1 has the edge above, the AI\'s new wall on the left and 킬러\'s wall below. Only the right side, D1, is open.',
          'Find a piece that reaches that side: the one on C2 can go right one and up one, to D1.',
          'Go to D1 and wall C1/D1: all four sides of C1 are closed. The AI circle can\'t leave C1 for the rest of the game, and its land ends at one cell.',
          'The rest of the game is four of 킬러\'s pieces against three of the AI\'s. It ended 30–13.',
        ],
        engine: 'We played all 94 legal turns here with the hardest AI\'s own search. The top ones are all "go to D1 and close C1". 킬러\'s move is about +6 cells by the engine\'s estimate; the best move that doesn\'t close C1 is about +3, and the median of all 94 is about −2. The set-up move just before (the wall under C1) was not the engine\'s favourite (10th of 101). What decided it was closing the door the moment it appeared.',
        pattern: { see: 'an AI piece on a cell with three sides closed by walls or the edge', act: 'move next to the last open side and wall it' },
        drill: wallTrapDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-wallgo-cut', title: '벽바둑 II: AI 말과 빈 땅 사이의 문 닫기', lead: '아직 주인 없는 오른쪽 아래로 AI □가 들어올 문이 하나 있었어요. 그 문 바로 앞에 서서 벽을 세웠어요.',
        situation: [
          '벽바둑 II 매우 어려움, 판의 절반쯤이에요. 땅 어림으로는 킬러님이 조금 앞서기 시작한 때예요. 오른쪽 아래(E5~G7)는 아직 아무 방에도 닫히지 않았어요.',
        ],
        figure: wallCut('ko'),
        why: [
          '빈 땅과 그 땅에 가장 가까운 AI 말을 찾아요. 오른쪽 아래 빈 땅의 바로 위, F4에 AI □가 있어요.',
          'AI □가 그 땅으로 들어올 길을 세요. F4에서 바로 아래 F5로 내려오는 길이에요. 다른 입구는 AI 말들에게서 멀어요.',
          'G5의 내 말을 F5로 옮겨 문 앞을 막고, F4/F5에 벽을 세워요. 이제 F4와 F5는 이어지지 않아요.',
          '오른쪽 아래로 들어오는 가까운 길이 사라져서, 이 땅은 킬러님이 먼저 닫을 수 있어요. 판이 끝났을 때 E5~G7은 킬러님의 방이었고, 29 대 11로 이겼어요.',
        ],
        engine: '이 자리의 50가지 수를 모두 둬 봤어요. 킬러님의 수가 엔진 1순위예요. 같은 F5로 가도 벽을 F5/G5에 세우면 평가가 낮아지고, 위쪽(F2→F1)을 먼저 하는 수는 약 2칸 손해예요. 50가지의 가운데값보다는 약 4~5칸 좋은 수예요.',
        pattern: { see: '빈 땅으로 들어가는 칸 바로 옆에 AI 말', act: '내 말을 그 칸에 세우고, AI 말 쪽에 벽' },
        drill: wallCutDrill('ko'),
      } : {
        id: 'moment-wallgo-cut', title: 'Wall Go II: shut the door between an AI piece and empty land', lead: 'There was one door for the AI square into the unclaimed bottom-right. 킬러 stood right in it and walled it.',
        situation: [
          'Wall Go II, hardest AI, about halfway: 킬러 had just started to edge ahead on the territory estimate. The bottom-right (E5–G7) was not yet closed into anyone\'s room.',
        ],
        figure: wallCut('en'),
        why: [
          'Find the empty area and the AI piece nearest to it: the AI square on F4, right above the bottom-right.',
          'Count its ways in: straight down from F4 to F5. Any other entrance is far from the AI pieces.',
          'Move the piece on G5 to F5, standing in the doorway, and wall F4/F5. F4 and F5 are no longer connected.',
          'With the near way in gone, 킬러 can close this land first. At the end of the game E5–G7 was 킬러\'s room, and they won 29–11.',
        ],
        engine: 'We played all 50 legal turns here. 킬러\'s move is the engine\'s first choice. Going to F5 but walling F5/G5 instead rates lower, and doing the top first (F2→F1) is about two cells worse. Against the median of the 50, it is about 4–5 cells better.',
        pattern: { see: 'an AI piece right beside the cell that leads into empty land', act: 'stand a piece on that cell and wall the AI\'s side' },
        drill: wallCutDrill('en'),
      }),
      {
        id: 'replay-wallgo',
        title: ko ? '복기 1 — 벽바둑 II와 벽바둑' : 'Replay 1: Wall Go II and Wall Go',
        lead: ko ? `매우 어려움 AI를 이긴 두 판이에요. 벽바둑 II ${W2.score[0]} 대 ${W2.score[1]}, 벽바둑 ${W1.score[0]} 대 ${W1.score[1]}.` : `Two wins over the hardest AI: Wall Go II ${W2.score[0]}–${W2.score[1]} and Wall Go ${W1.score[0]}–${W1.score[1]}.`,
        blocks: [
          { type: 'figure', node: replay(loc, { kind: 'wallgo', data: W2 }, WG2_MOMENTS), wide: true },
          { type: 'p', text: ko ? '방 색은 그 방을 가진 사람, 노란 선은 방금 세운 벽이에요.' : 'Room colour shows its owner; the yellow line is the wall just placed.' },
          { type: 'figure', node: replay(loc, { kind: 'wallgo', data: W1 }, WG1_MOMENTS), wide: true },
          { type: 'h3', text: ko ? '배치는 늘 AI ○ 옆' : 'Placement: always beside the AI circles' },
          { type: 'p', text: ko
            ? `두 장면 모두 AI 말을 좁히는 수였어요. 그 준비는 배치에서 시작해요. 킬러님은 새로 놓는 두 말을 늘 AI ○ 하나씩의 바로 옆에 둬요(벽바둑 II는 C5·E3, 벽바둑은 C6·E2가 가장 많아요). 매우 어려움 승리 기록 ${WG.wins}판 모두 그랬고, 다른 매우 어려움 승자들은 약 ${WG.besideOthers}%예요. 판 앞 3분의 1의 벽은 벽바둑 ${WG.earlyWall.w1}%·벽바둑 II ${WG.earlyWall.w2}%가 AI 말이 선 칸에 붙어 있어요.`
            : `Both moments squeeze an AI piece, and that starts at placement: 킬러 always puts the two new pieces right beside an AI circle each (C5 + E3 most often in Wall Go II, C6 + E2 in Wall Go). All ${WG.wins} recorded hardest-level wins do this; other hardest-level winners about ${WG.besideOthers}% of the time. In the first third of a game ${WG.earlyWall.w1}% (Wall Go) and ${WG.earlyWall.w2}% (Wall Go II) of walls touch a cell with an AI piece.` },
          { type: 'figure', node: placement(loc) },
        ],
      },
      momentSection(loc, 3, ko ? {
        id: 'moment-janggi-ban', title: '십이장기: 기다려서 반복 금지를 끌어내기', lead: '십이장기에서는 같은 판이 세 번째로 나오는 수를 둘 수 없어요. 킬러님은 이 규칙으로 AI를 움직이게 했어요.',
        situation: [
          '킬러님이 먼저 둔 매우 어려움 승리 판(복기 2)의 중반이에요. 맞바꾸기가 끝난 뒤 AI가 상 하나를 손에 더 쥐고 있어서, 엔진으로 보면 킬러님이 상 하나만큼 불리했어요.',
          '킬러님은 자 두 개(A2·B2)로 앞줄을 막고, 장(C1↔C2)과 왕(A1↔B1)을 번갈아 움직이며 기다렸어요. AI도 상(B4↔C3)과 왕을 오가며 버텼어요.',
        ],
        figure: janggiBan('ko'),
        why: [
          '규칙을 떠올려요: 같은 판(말 위치, 손에 든 말, 차례가 모두 같음)이 세 번째로 나오는 수는 둘 수 없어요.',
          'AI가 오가던 수를 세요. 상 B4→C3로 돌아가면 그 판이 세 번째가 돼요. 그래서 33수째 AI는 그 수를 둘 수 없어요.',
          '그 사이 내가 지킬 곳을 지켜 둬요. 32수째 장 C1→C2로 C3를 지켰어요. AI가 다른 수를 찾아 C3로 들어오면 잡혀요.',
          'AI는 장 C4→C3를 골랐고(엔진으로도 남은 수 중 가장 나은 수), 킬러님의 장이 바로 잡았어요. 장을 맞바꾸고 나니 엔진 평가는 "상 하나만큼 불리"에서 "거의 비김"으로 돌아왔어요.',
        ],
        engine: '32수째 킬러님이 둘 수 있는 다섯 수 가운데 장 C1→C2만 엔진 평가가 불리함을 지워요. 자를 앞으로 내거나(A2→A3) 장을 B1로 옮기면 엔진으로 끝까지 읽어 지는 수예요. 33수째 AI의 수 8개 중 상 B4→C3는 반복 금지로 막혀 있었고, 남은 수 중 가장 나은 수도 엔진 평가로 AI가 손해를 봐요.',
        pattern: { see: '상대가 같은 두 칸을 오가며 버티고, 내 쪽은 안전하게 기다릴 수 있음', act: '상대가 들어올 칸만 지키며 같이 오가요. 반복 금지에 걸리면 상대가 먼저 움직여야 해요' },
        drill: janggiBanDrill('ko'),
        note: '기다릴 때 킬러님은 장과 왕 두 말을 번갈아 움직였어요. 한 말만 오가는 것보다 같은 판이 늦게 되풀이돼서, AI보다 먼저 반복 금지에 걸리지 않아요(기록으로 보면 그렇게 보여요).',
      } : {
        id: 'moment-janggi-ban', title: '12 Janggi: wait until the repetition ban moves the AI', lead: 'In 12 Janggi you may not play a move that brings the same position back a third time. 킬러 used that rule to make the AI move.',
        situation: [
          'Mid-game in a hardest-level win with 킬러 moving first (Replay 2). After the trades the AI held an extra bishop in hand: by the engine, 킬러 was a bishop down.',
          '킬러 closed the front row with two pawns (A2, B2) and waited, stepping the rook (C1↔C2) and king (A1↔B1) in turn. The AI held on too, shuffling its bishop (B4↔C3) and king.',
        ],
        figure: janggiBan('en'),
        why: [
          'Recall the rule: a move that brings the same position (pieces, hands, side to move) back a third time is not allowed.',
          'Count the AI\'s shuffle: bishop B4→C3 would make that position the third time, so at ply 33 the AI can\'t play it.',
          'Meanwhile guard the square it may come to. At ply 32 the rook went C1→C2, guarding C3: whatever else the AI tries, a piece entering C3 is taken.',
          'The AI chose rook C4→C3 (the best it had left by the engine too), and 킬러\'s rook took it at once. After the rooks were traded, the engine went from "a bishop down" to "about even".',
        ],
        engine: 'Of 킬러\'s five moves at ply 32, only rook C1→C2 wipes out the deficit by the engine. Pushing the pawn (A2→A3) or moving the rook to B1 loses when read to the end. At ply 33, bishop B4→C3 was banned by the repetition rule, and even the AI\'s best remaining move costs it by the engine.',
        pattern: { see: 'the opponent holding on by shuffling between two squares while you can wait safely', act: 'guard the square they could come to and shuffle too; when the ban bites, they must move first' },
        drill: janggiBanDrill('en'),
        note: 'While waiting, 킬러 alternated two pieces, rook and king. That repeats positions more slowly than shuffling one piece, so the ban hits the AI first (that is how the records read).',
      }),
      momentSection(loc, 4, ko ? {
        id: 'moment-janggi-drop', title: '십이장기: 지켜지는 칸에 장 놓기', lead: '손에 든 장을, 왕과 다른 말을 한 번에 노리면서 내 말이 지키는 칸에 놓았어요.',
        situation: [
          '같은 판 38수째예요. 장을 맞바꾼 뒤 킬러님 손에 장이 하나 있어요. AI 왕은 A3, 상은 C3로 나와 있어요.',
        ],
        figure: janggiDrop('ko'),
        why: [
          '장은 앞뒤 옆으로 한 칸 가요. B3에 놓으면 A3(AI 왕)와 C3(AI 상)를 한 번에 노려요.',
          'B3를 AI 왕이 잡을 수 있는지 봐요. B3는 킬러님의 자(B2)가 지켜요. 왕이 B3의 장을 잡으면 자가 왕을 잡아요.',
          '그래서 AI는 왕을 피해야 해요. 갈 곳은 A4 하나예요.',
          '왕이 피한 다음 차례에 장으로 C3의 상을 잡아요(40수).',
        ],
        engine: '38수째 둘 수 있는 8수 가운데 엔진이 버티는 수로 보는 건 장 놓기 B3 하나예요. 장을 A2에 놓으면 크게 불리하고, 나머지 여섯 수는 엔진으로 끝까지 읽어 지는 수예요. B3에 놓은 뒤 AI의 수 22개 중 21개는 다음 수에 왕이 잡혀요. 남은 하나가 왕 A4예요.',
        pattern: { see: '손에 장(또는 다른 말)이 있고, 상대 왕과 다른 말 사이에 내 말이 지키는 빈칸', act: '그 칸에 놓아 둘을 한 번에 노려요' },
      } : {
        id: 'moment-janggi-drop', title: '12 Janggi: drop the rook on a guarded square', lead: 'The rook from hand went where it hits the king and another piece at once, on a square 킬러\'s own piece guards.',
        situation: [
          'The same game, ply 38. After the rook trade 킬러 has a rook in hand. The AI king is out on A3 and its bishop on C3.',
        ],
        figure: janggiDrop('en'),
        why: [
          'A rook moves one step orthogonally. Dropped on B3 it hits A3 (the AI king) and C3 (the bishop) at once.',
          'Can the AI king take it? B3 is guarded by 킬러\'s pawn on B2: if the king takes the rook, the pawn takes the king.',
          'So the AI must move the king away, and A4 is the only square.',
          'Next turn the rook takes the bishop on C3 (ply 40).',
        ],
        engine: 'Of the 8 moves at ply 38, the engine rates only the rook drop on B3 as holding. Dropping it on A2 is far worse, and the other six lose when read to the end. After the drop, 21 of the AI\'s 22 replies lose the king next move; the one left is king to A4.',
        pattern: { see: 'a piece in hand and an empty square, guarded by you, next to both the enemy king and another piece', act: 'drop it there and hit both' },
      }),
      {
        id: 'replay-janggi',
        title: ko ? '복기 2 — 십이장기' : 'Replay 2: 12 Janggi',
        lead: ko ? `킬러님이 먼저 둔 매우 어려움 승리 한 판(${J.moves.length}수)이에요. 장면 3·4가 이 판이에요.` : `A hardest-level win with 킬러 moving first (${J.moves.length} plies); moments 3 and 4 come from it.`,
        blocks: [
          { type: 'figure', node: replay(loc, { kind: 'janggi', data: J }, JG_MOMENTS), wide: true },
          { type: 'p', text: ko ? '將 장(앞뒤 옆 한 칸), 相 상(대각선 한 칸), 王 왕(여덟 방향), 子 자(앞으로 한 칸), 侯 후(자가 끝줄에 닿으면). 판 위아래의 작은 말은 손에 든 말이에요. 노란 테두리는 방금 둔 칸이에요.' : '將 rook (one step orthogonally), 相 bishop (one step diagonally), 王 king (any direction), 子 pawn (one step forward), 侯 promoted pawn. Small pieces above and below the board are in hand; the yellow outline marks the last move.' },
          { type: 'h3', text: ko ? '장면 3·4는 외운 수순 안에 있어요' : 'Moments 3 and 4 are part of a memorised line' },
          { type: 'p', text: ko
            ? `킬러님이 먼저 둔 매우 어려움 승리 ${JG.firstGames}판 중 두 판은 **${JG.sameLine}수째까지 한 수도 다르지 않아요**. 반복 금지로 AI를 움직인 33수째도, 38수째 장 놓기도 두 판에서 그대로 나와요. AI가 같은 판에서 같은 수로 답한다는 걸 알고, 이기는 길을 통째로 외워 둔 것으로 보여요(짐작이에요). 시작은 1수 자로 AI 자 잡기, 2수 상 A1→B2, AI 장이 A3로 오면 3수 상으로 잡기예요. AI가 먼저 둔 ${JG.aiFirst}판 중 ${JG.aiFirstSame}판도 처음 세 수가 같아요.`
            : `Of the ${JG.firstGames} hardest-level wins where 킬러 moved first, two are **identical for ${JG.sameLine} plies**: the repetition ban at ply 33 and the rook drop at ply 38 happen in both. It looks as if 킬러 knew the AI answers the same position with the same move and memorised a whole winning line (an inference). It starts 1. pawn takes the AI pawn, 2. bishop A1→B2, 3. take the rook if it comes to A3. In ${JG.aiFirstSame} of the ${JG.aiFirst} games with the AI first, the first three moves are the same.` },
        ],
      },
      momentSection(loc, 5, ko ? {
        id: 'moment-gomoku', title: '블라인드 오목: 넷과 열린 셋을 한 번에 (사삼)', lead: '두 줄이 만나는 한 점에 둬서, 막아야 하는 넷과 곧 열린 넷이 될 셋을 동시에 만들었어요.',
        situation: [
          '블라인드 오목 매우 어려움, 20수째예요. 모든 돌이 같은 색으로 보여서 어느 돌이 내 것인지 기억해야 해요. 킬러님은 엿보기 없이 이 판을 이겼어요.',
        ],
        figure: gomokuFork('ko'),
        why: [
          '내 돌 줄을 찾아요. 가로로 I6·J6·K6 셋, 왼쪽 끝 H6은 AI 돌이라 이 줄은 오른쪽으로만 자라요. 대각선으로 J4·K5 둘.',
          '두 줄이 만나는 빈 점을 찾아요. L6이에요.',
          'L6에 두면 가로는 I6–L6 넷이 돼요. AI는 M6을 막지 않으면 바로 져요.',
          '동시에 대각선은 J4·K5·L6 셋이 돼요. AI가 M6을 막은 뒤 M7에 두면 J4–M7 넷의 양쪽(I3·N8)이 모두 비어 있어요. AI는 한쪽만 막을 수 있어요.',
        ],
        engine: '이 장면은 규칙만으로 확인돼요. 넷은 한 수로 막아야 하고, 양쪽이 빈 넷은 한 수로 막을 수 없어요. 실제로 AI는 M6, N8을 막았고 킬러님은 I3에 두어 24수 만에 다섯을 만들었어요. 그 사이 AI 쪽에는 넷이 한 번도 생기지 않았어요.',
        pattern: { see: '막히지 않은 셋(또는 막힌 넷 직전의 셋) 줄과 둘짜리 줄이 한 빈 점에서 만남', act: '그 점에 둬서 넷과 셋을 동시에. 상대가 넷을 막는 동안 셋을 열린 넷으로' },
        drill: gomokuForkDrill('ko'),
        note: `블라인드 오목에서 이 수가 어려운 이유는, 두 줄의 돌이 모두 내 것인지 기억하고 있어야 하기 때문이에요. 킬러님의 두 번째 돌은 이긴 판의 ${BG.knight}%가 첫 돌에서 날일자였어요(다른 매우 어려움 승자 ${BG.knightOthers}%). 내 돌을 기억하기 쉬운 모양으로 모아 두는 습관으로 보여요(짐작이에요).`,
      } : {
        id: 'moment-gomoku', title: 'Blind Gomoku: a four and an open three at once', lead: 'One stone where two lines meet: a four that must be blocked and a three that is about to become an open four.',
        situation: [
          'Blind Gomoku, hardest AI, move 20. Every stone looks the same, so you have to remember which are yours. 킬러 won this game without a single peek.',
        ],
        figure: gomokuFork('en'),
        why: [
          'Find your lines: I6-J6-K6 across (H6 on the left is the AI\'s, so this line grows only to the right), and J4-K5 on the diagonal.',
          'Find the empty point where they meet: L6.',
          'On L6 the row becomes a four, I6–L6. The AI must block M6 or lose at once.',
          'At the same time the diagonal becomes three, J4-K5-L6. After the AI blocks M6, M7 makes the four J4–M7 with both ends (I3 and N8) empty. The AI can block only one.',
        ],
        engine: 'The rules alone prove it: a four must be blocked with one move, and a four open at both ends can\'t be. The AI did block M6 and then N8, and 킬러 played I3 for five on move 24. The AI never had a four of its own in between.',
        pattern: { see: 'a three and a two that meet on one empty point', act: 'play there for a four and a three at once; while they block the four, make the three an open four' },
        drill: gomokuForkDrill('en'),
        note: `What makes this hard in Blind Gomoku is remembering that every stone on both lines is yours. 킬러's second stone was a knight's move from the first in ${BG.knight}% of their wins (other hardest-level winners ${BG.knightOthers}%): a habit of keeping their stones in shapes that are easy to remember, it seems (an inference).`,
      }),
      {
        id: 'replay-gomoku',
        title: ko ? '복기 3 — 블라인드 오목' : 'Replay 3: Blind Gomoku',
        lead: ko ? `장면 5의 판 전체(${B.moves.length}수)예요. 흑백으로 보여 드리지만, 버튼을 누르면 킬러님이 본 그대로 모든 돌이 같은 색이 돼요.` : `The whole game of moment 5 (${B.moves.length} moves), shown in black and white; press the button to see it as 킬러 did, every stone the same colour.`,
        blocks: [
          { type: 'figure', node: replay(loc, { kind: 'gomoku', data: B }, BG_MOMENTS), wide: true },
          { type: 'p', text: ko ? `매우 어려움 ${BG.games}판 ${BG.wins}승, 엿보기 ${BG.peeks}번. "플레이할 때처럼 보기"를 누른 채 재생해 보세요. 20수째에 L6이 왜 두 줄의 교차점인지 보이면, 장면 5를 기억으로도 할 수 있는 거예요.` : `${BG.wins} wins in ${BG.games} hardest-level games, ${BG.peeks} peeks. Play it back with "See it as played" on: if you can see why L6 is where two lines cross at move 20, you can do moment 5 from memory.` },
        ],
      },
      {
        id: 'more-ai',
        title: ko ? '러시아장기와 컬러 링크, 짧게' : 'Russian Janggi and Color Link Duel, briefly',
        blocks: [
          { type: 'h3', text: ko ? `러시아장기 — ${HELL[5][2]}판 ${HELL[5][3]}승` : `Russian Janggi: ${HELL[5][3]} of ${HELL[5][2]}` },
          { type: 'p', text: ko
            ? `3×3 판에서 큰 컵이 작은 컵을 덮는 틱택토예요. 기록이 남은 ${RJ.rec}판 중 **${RJ.centre}판이 첫 수로 가장 큰 컵을 가운데에** 놓았어요. 그다음엔 작은 컵을 하나 내주고(${RJ.offer}판에서 AI가 중간 컵으로 덮었어요) 덮기 싸움을 하다가, ${RJ.lift}판에서는 가운데 큰 컵을 들어 줄이 되는 칸으로 옮겨요. 가운데 컵 밑은 처음부터 비어 있어서, 들어도 상대 줄이 드러날 걱정이 없어요.`
            : `Tic-tac-toe on 3×3 where bigger cups cover smaller ones. In **${RJ.centre} of ${RJ.rec}** recorded wins the first move puts the largest cup in the centre. Then they offer a small cup (in ${RJ.offer} games the AI covered it with a medium one), trade covers, and in ${RJ.lift} games lift the centre cup onto the square that completes a line. Nothing was ever under the centre cup, so lifting it can't reveal an opponent's line.` },
          { type: 'callout', tone: 'tip', title: ko ? '따라 해 보기' : 'Try it', text: ko ? '첫 수는 가장 큰 컵을 가운데. 줄이 거의 될 때까지 가운데 컵은 그대로 두었다가, 마지막에 들어서 옮겨 줄을 완성해요.' : 'Open with the largest cup in the centre. Leave it there until a line is nearly ready, then lift it to finish.' },
          { type: 'h3', text: ko ? `컬러 링크 — ${HELL[3][2]}판 ${HELL[3][3]}승` : `Color Link Duel: ${HELL[3][3]} of ${HELL[3][2]}` },
          { type: 'p', text: ko
            ? `처음 네 판은 졌어요. 그 뒤로는 거의 지지 않았어요. 판 모양별로 보면 ${CL.map(([k, , g, w, all]) => `${k} ${g}판 ${w}승(전체 평균 약 ${all}%)`).join(', ')}이에요. 이 게임은 판마다 수를 남기지 않아서 어떻게 뒀는지는 알 수 없어요. 일반적인 요령은 하나예요. 돌을 놓기 전에 **모든 색이 아직 이어질 길이 있는지** 확인하세요. 한 수 실수로 끝나는 좁은 판일수록 더 그래요(이 부분은 기록이 아니라 규칙에서 나온 조언이에요).`
            : `The first four games were losses; after that almost none. By board: ${CL.map(([, e, g, w, all]) => `${e} ${w} of ${g} (everyone about ${all}%)`).join(', ')}. This game doesn't save moves, so we can't see how they played. The general tip: before placing a stone, check that **every colour still has a path**, all the more on the narrow boards where one slip ends the game (advice from the rules, not from the records).` },
        ],
      },
      {
        id: 'tower',
        title: ko ? '퍼즐의 탑 기록' : 'The Puzzle Tower record',
        lead: ko ? `사흘 동안 ${TOWER.attempts}번 도전해서 ${TOWER.floor}층에 올랐어요.` : `${TOWER.attempts} attempts over three days to reach floor ${TOWER.floor}.`,
        blocks: [
          { type: 'p', text: ko
            ? `퍼즐의 탑은 층마다 다른 게임이 나오는 100층짜리 탑이에요. 탑의 판은 공개하지 않아서 장면은 싣지 않았어요. 날짜별로 ${DAYS.map(([d, a, f]) => `${d} 도전 ${a}번 → ${f}층`).join(', ')}이에요. 대전 층은 장면 1·2와 같은 게임이에요(53층 벽바둑 어려움 12번, 64층 벽바둑 II 어려움 11번). 94층(3층 오목 매우 어려움)은 이 글을 쓸 때까지 24번 도전했어요. 그 뒤 34번째 도전에 94층을 넘었고, 12/21 오후 100층에 처음으로 올랐어요. 그 이야기는 「킬러님의 퍼즐의 탑 100층」에 따로 썼어요.`
            : `Puzzle Tower has 100 floors, a different game on each. Tower boards are not published, so no moment comes from it. By day: ${DAYS.map(([d, a, f]) => `${d}: ${a} attempts → floor ${f}`).join(', ')}. The match floors are the games of moments 1 and 2 (floor 53, Wall Go on hard, 12 attempts; floor 64, Wall Go II on hard, 11). Floor 94 (Three-Story Omok, hardest AI) had taken 24 attempts when this was written. The 34th attempt passed it, and on Dec 21 킬러 became the first to stand on floor 100: that story has its own column, “킬러's Puzzle Tower, floor 100”.` },
          { type: 'figure', caption: ko ? '킬러님이 가장 많이 다시 도전한 층' : 'The floors 킬러 retried most', node: (
            <div className="overflow-hidden rounded-2xl border border-white/10">
              <table className="w-full text-[13px]">
                <thead><tr className="bg-white/[0.06] text-white/60"><th className="px-3 py-2 text-left">{ko ? '층' : 'Floor'}</th><th className="px-3 py-2 text-left">{ko ? '게임' : 'Game'}</th><th className="px-3 py-2 text-right">{ko ? '도전' : 'Attempts'}</th></tr></thead>
                <tbody>
                  {HARD_FLOORS.map(([f, k, e, a]) => (
                    <tr key={f} className="border-t border-white/10 text-white/80"><td className="px-3 py-1.5 font-mono">{f}F</td><td className="px-3 py-1.5">{ko ? k : e}</td><td className="px-3 py-1.5 text-right font-mono tabular-nums">{a}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) },
        ],
      },
      closing(loc, {
        slug: 'ranker-killer',
        key: ko ? '두기 전에, 상대가 갈 수 있는 곳부터 세요.' : 'Before you move, count where the opponent can go.',
        why: ko ? '다섯 장면 모두 상대가 갈 곳을 먼저 센 수예요. 벽바둑은 AI 말의 남은 출구, 십이장기는 반복 금지로 줄어든 AI의 수와 왕이 피할 칸, 오목은 AI가 막아야 하는 곳. 갈 곳이 하나뿐인 상대는 그 하나를 막으면 무너져요.' : 'All five moments start by counting where the opponent can go: the AI piece\'s last exit in Wall Go, the AI\'s moves cut down by the repetition ban and the king\'s escape squares in 12 Janggi, the point the AI must block in gomoku. An opponent with one way out falls when you close it.',
        games: [
          { href: '/wallgo-2', label: ko ? '벽바둑 II 하러 가기' : 'Play Wall Go II' },
          { href: '/wallgo', label: ko ? '벽바둑 하러 가기' : 'Play Wall Go' },
          { href: '/janggi', label: ko ? '십이장기 하러 가기' : 'Play 12 Janggi' },
          { href: '/blind-gomoku', label: ko ? '블라인드 오목 하러 가기' : 'Play Blind Gomoku' },
          { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower' },
          { href: '/wallgo-2/guide', label: ko ? '벽바둑 II 공략' : 'Wall Go II guide' },
          { href: '/janggi/guide', label: ko ? '십이장기 공략' : '12 Janggi guide' },
        ],
        related: ['killer-tower-100', 'ranker-baksudal', 'ranker-hamster29'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      '킬러님의 매우 어려움 AI 전적 전체, 이긴 판의 기록(벽바둑 24판, 십이장기 10판, 블라인드 오목 56판, 러시아장기 11판), 퍼즐의 탑 도전 424번의 층별 집계 (2026-12-20).',
      '비교: 같은 게임 매우 어려움을 이긴 다른 플레이어들의 기록 집계(벽바둑 222판, 블라인드 오목 321판). 이름은 쓰지 않았어요.',
      '복기 네 판은 모두 AI와 둔 판이에요. 퍼즐의 탑 판은 싣지 않았어요.',
    ] : [
      'All of 킬러\'s hardest-AI results, the records of their wins (Wall Go 24, 12 Janggi 10, Blind Gomoku 56, Russian Janggi 11) and the 424 Puzzle Tower attempts by floor (2026-12-20).',
      'Comparison: aggregates of other hardest-level winners in the same games (Wall Go 222 wins, Blind Gomoku 321), no names.',
      'All four replays are games against the AI. No Puzzle Tower board is shown.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-killer',
  category: 'players',
  games: ['wallgo2', 'wallgo', 'janggi', 'blindGomoku', 'russianJanggi', 'colorLinkDuel'],
  published: '2026-12-20',
  updated: '2026-12-21',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
