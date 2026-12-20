// 고수들의 비법: 구앗님의 슬리더링크·안개 슬리더. Numbers come from ./data/ranker-columns.ts (aggregates of the player's
// own clears, 2026-12-20). The two replays are safe to show: a slitherlink board from a finished 지역대전 season
// (20261207) and a fog slither practice board, neither a live map. The column is built around 결정적 장면: moments
// picked from those two replays, each checked with the same rules the site's slitherlink solver uses (numbers, the
// lines at a dot, no early loop): which rule forces the move, and honestly where a move was a wrong try. Drills are
// small practice fragments built for the pattern. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import LazyReplay from '@/components/devlog/LazyReplay';
import type { Moment, SlitherData } from '@/components/devlog/ColumnReplay';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import { PairedBars } from '@/components/devlog/figures';
import { D, FB, SB, drop, mmss, r0, sources } from './ranker-shared';
import { GUAT_SLITHER as RS } from './data/replays/guat-slither';
import { GUAT_FOG as RF } from './data/replays/guat-fog';
import { type Loc, REPLAY_NOTE, closing, momentSection, versus, weekly } from './masters-kit';

const P = D.slither.guat;
const F = D.fog.guat;
const W = P.weeks;
const RANK = { slither: 6, fog: 3 };
const secs = (ms: number, loc: Loc) => mmss(ms / 60000, loc);

// Timing read off the two replays (seconds; counted from their steps).
const ST = { zeroMoves: 26, zeroS: 8.2, zeroGap: 0.18, firstLineS: 0.36, shelfS: 4.2, longPauses: 8, longPauseS: 33, longPausePct: 22, forkS: 7.9, topS: 7.3, endS: 49, endErases: 23, fixS: 1.2 };
const FT = { visible: 7, gap: 0.7, longS: 44, longPct: 18 };

// 슬리더링크 edges / dots on an R×C board: hEdge = r*C + c, vEdge = (R+1)*C + r*(C+1) + c, dot = r*(C+1) + c.
const edges = (R: number, C: number) => ({ h: (r: number, c: number) => r * C + c, v: (r: number, c: number) => (R + 1) * C + r * (C + 1) + c, d: (r: number, c: number) => r * (C + 1) + c });
const S10 = edges(10, 10), SH = S10.h, SV = S10.v, SD = S10.d;
const cellOf = (r: number, c: number) => r * 10 + c;
const sl = (upto: number) => ({ kind: 'slither' as const, data: { ...RS, steps: RS.steps.slice(0, upto + 1) } });
const fg = (upto: number) => ({ kind: 'fog' as const, data: { ...RF, moves: RF.moves.slice(0, Math.max(0, upto + 1)) } });
/** A small practice fragment: clues, then lines (1) and crosses (2) already settled. */
const frag = (rows: number, cols: number, clues: number[], marks: [number, 1 | 2][]) => ({ kind: 'slither' as const, data: { rows, cols, clues, steps: marks.map(([e, v], i) => [i, e, v] as const) } satisfies SlitherData });
const E3 = edges(3, 3), E4 = edges(4, 4);

const SLITHER_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '✕부터', en: '✕ first' }, ko: `처음 ${ST.zeroMoves}수(${ST.zeroS}초)는 모두 0 둘레의 ✕예요.`, en: `The first ${ST.zeroMoves} moves (${ST.zeroS} s) are all crosses around 0s.` },
  { at: RS.moments.firstLine, tag: { ko: '장면 2', en: 'Moment 2' }, ko: '첫 선: A9의 1은 아래 변이에요.', en: 'The first line: the 1 on A9 takes its bottom side.' },
  { at: 37, tag: { ko: '장면 1', en: 'Moment 1' }, ko: 'F5의 0 둘레를 지운 뒤, 대각선의 3 두 개에 선 네 개.', en: 'After crossing around the 0 on F5, four lines on the two diagonal 3s.' },
  { at: 69, tag: { ko: '장면 3', en: 'Moment 3' }, ko: `왼쪽으로 갔다가 D5의 1에 선이 두 개가 됐어요. ${ST.fixS}초 뒤에 지워요.`, en: `Left first, and the 1 on D5 gets two lines. Erased ${ST.fixS} s later.` },
  { at: 75, tag: { ko: '돌아간 길', en: 'The way round' }, ko: '위로 올라가 D4를 돌아 D5 왼쪽으로 내려왔어요.', en: 'Up, round D4 and down the left of D5.' },
  { at: RS.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${secs(RS.ms, 'ko')}, ${RS.steps.length}수 가운데 ✕ ${RS.xs}개.`, en: `Done: ${secs(RS.ms, 'en')}, ${RS.steps.length} moves of which ${RS.xs} are ✕.` },
];
const FOG_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: `시작: 보이는 숫자는 ${FT.visible}개. 첫 수는 모서리 A10의 1이에요(장면 4).`, en: `Start: ${FT.visible} numbers show. The first move is on the corner 1 at A10 (moment 4).` },
  { at: RF.moments.firstBlind, tag: { ko: '장면 5', en: 'Moment 5' }, ko: `A5의 3이 다 차서, 선이 벽을 따라 안개 속 A4로 올라가요. ${RF.moves.length}수 가운데 양쪽이 안개인 변은 ${RF.blind}번뿐이에요.`, en: `The 3 on A5 is full, so the line runs up the wall into the fog at A4. Only ${RF.blind} of ${RF.moves.length} moves are like this.` },
  { at: RF.moments.half, tag: { ko: '절반', en: 'Half clear' }, ko: '판의 절반이 걷혔어요.', en: 'Half the board is clear.' },
  { at: RF.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${secs(RF.ms, 'ko')}, 실수 0번, 새벽바람 0번.`, en: `Done: ${secs(RF.ms, 'en')}, no mistakes, no dawn wind.` },
];

const slitherReplay = (loc: Loc) => <LazyReplay title={loc === 'ko' ? '복기 불러오는 중' : 'Loading the replay'} locale={loc} spec={{ kind: 'slither', data: RS }} moments={SLITHER_MOMENTS} legend={REPLAY_NOTE[loc]} />;
const fogReplay = (loc: Loc) => <LazyReplay title={loc === 'ko' ? '복기 불러오는 중' : 'Loading the replay'} locale={loc} spec={{ kind: 'fog', data: RF }} moments={FOG_MOMENTS} legend={REPLAY_NOTE[loc]} />;

const fogBars = (loc: Loc) => (
  <PairedBars
    title={loc === 'ko' ? '안개 슬리더: 구앗님과 표본 (8×8 맵 클리어)' : 'Fog Slither: 구앗 and the sample (8×8 map clears)'}
    bins={loc === 'ko' ? ['실수 없이 끝낸 판', '숫자가 보이는 칸 옆의 수', '양쪽이 안개인 변', '새벽바람을 쓴 판'] : ['Clears with no mistake', 'Moves beside a visible number', 'Edges with fog on both sides', 'Clears using dawn wind']}
    a={[F.flawlessPct, F.byNumberPct, F.blindPct, F.hintUsePct]}
    b={[FB.flawlessPct, FB.byNumberPct, FB.blindPct, FB.hintUsePct]}
    labels={loc === 'ko' ? ['구앗님', '표본'] : ['구앗', 'Sample']}
  />
);

// ── 결정적 장면 ────────────────────────────────────────────────────────────────────────────────────────────────────
// 1. 0 → the 3s on its diagonal (steps 30–37): F5 = r4c5 (0), E6 = r5c4 (3), G6 = r5c6 (3).
const zeroThree = (loc: Loc) => (
  <KeyMoment locale={loc} spec={sl(37)} before={33} after={37}
    hlBefore={{ cells: [cellOf(4, 5), cellOf(5, 4), cellOf(5, 6)], edges: [SH(4, 5), SH(5, 5), SV(4, 5), SV(4, 6)], dots: [SD(5, 5), SD(5, 6)], moveEdges: [SH(5, 4), SV(5, 5), SV(5, 6), SH(5, 6)] }}
    hlAfter={{ dots: [SD(5, 5), SD(5, 6)] }}
    caption={loc === 'ko'
      ? ['F5의 0 둘레가 모두 ✕예요. 그 아래 대각선에 3이 두 개(E6, G6), 동그라미는 두 칸이 꼭짓점으로 만나는 점이에요.', '네 선을 0.6초 안에 그었어요. 두 3의 0 쪽 꼭짓점이 꺾인 선으로 채워졌어요.']
      : ['All four sides of the 0 on F5 are crossed. Below it, on the diagonals, sit two 3s (E6, G6); the circles are the corners they share with the 0.', 'Four lines in under 0.6 s: each 3 gets the corner that touches the 0.']} />
);
// Drill 1: a 3 diagonal to a 0, nothing else known.
const zeroThreeDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={3}
      spec={frag(3, 3, [-1, -1, 0, -1, 3, -1, -1, -1, -1], [[E3.h(0, 2), 2], [E3.h(1, 2), 2], [E3.v(0, 2), 2], [E3.v(0, 3), 2]])}
      hl={{ labels: [{ edge: E3.h(1, 1), text: 'A' }, { edge: E3.h(2, 1), text: 'B' }, { edge: E3.v(1, 1), text: 'C' }] }}
      question={ko ? '작은 연습 판이에요. 0 둘레는 ✕를 쳐 뒀어요. 가운데 3의 변 가운데 확실히 선인 것은?' : 'A small practice board. The 0 is already crossed. Which side of the middle 3 is surely a line?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '위 변', why: '3의 오른쪽 위 꼭짓점은 0과 만나는 점이라, 0 쪽 두 변이 ✕예요. 3은 네 변 중 하나만 빠지니 위·오른쪽 중 하나는 선이고, 선이 들어온 점은 나갈 곳이 남은 하나뿐이라 둘 다 선이에요.' },
        { label: 'B', correct: false, text: '아래 변', why: '아래 변은 아직 몰라요. 3에서 빠지는 한 변이 아래일 수도, 왼쪽일 수도 있어요.' },
        { label: 'C', correct: false, text: '왼쪽 변', why: '왼쪽도 아직 몰라요. 확실한 건 0 쪽 꼭짓점의 두 변(위, 오른쪽)뿐이에요.' },
      ] : [
        { label: 'A', correct: true, text: 'The top side', why: 'The 3\'s top-right corner touches the 0, whose two sides there are crossed. A 3 misses only one side, so the top or the right is a line, and a line entering that corner has only the other way out: both are lines.' },
        { label: 'B', correct: false, text: 'The bottom side', why: 'Not known yet: the side the 3 misses could be the bottom or the left.' },
        { label: 'C', correct: false, text: 'The left side', why: 'Not known yet either. Only the two sides at the corner by the 0 (top, right) are certain.' },
      ]} />
  );
};

// 2. Two 1s on a 0 shelf (steps 26–29): A8 = r7c0 (0), A9 = r8c0 (1), B9 = r8c1 (1).
const shelf = (loc: Loc) => (
  <KeyMoment locale={loc} spec={sl(29)} before={25} after={29}
    hlBefore={{ cells: [cellOf(7, 0), cellOf(8, 0), cellOf(8, 1)], dots: [SD(8, 0), SD(8, 1)], moveEdges: [SH(9, 0)], labels: [{ dot: SD(8, 0), text: '1' }, { dot: SD(8, 1), text: '2', at: 'se' }] }}
    hlAfter={{ cells: [cellOf(8, 0)] }}
    caption={loc === 'ko'
      ? ['A8의 0 아래에 1이 두 개(A9, B9). 점 ①은 벽과 0에 막혔고, 점 ②도 0 옆이에요.', 'A9 왼쪽과 가운데 변에 ✕, B9 위에 ✕, 그리고 A9 아래에 첫 선.']
      : ['Two 1s (A9, B9) under the 0 on A8. Dot ① is boxed in by the wall and the 0; dot ② sits by the 0 too.', 'Crosses on the left and middle sides of A9 and on top of B9, then the first line under A9.']} />
);

// 3. The fork (steps 68–76): the line end ① = dot (4,4), D5 = r4c3 (1), D4 = r3c3.
const fork = (loc: Loc) => (
  <KeyMoment locale={loc} spec={sl(76)} before={67} after={76}
    hlBefore={{ cells: [cellOf(4, 3)], dots: [SD(4, 4), SD(3, 4), SD(4, 3)], edges: [SH(4, 4)], moveEdges: [SV(3, 4)], labels: [{ dot: SD(4, 4), text: '1', at: 'se' }, { dot: SD(3, 4), text: '2', at: 'ne' }, { dot: SD(4, 3), text: '3', at: 'sw' }, { edge: SH(4, 3), text: 'L' }, { edge: SV(3, 4), text: 'U' }] }}
    hlAfter={{ cells: [cellOf(4, 3)], dots: [SD(4, 4)] }}
    caption={loc === 'ko'
      ? ['선 끝은 점 ①. 갈 곳은 왼쪽(L, D5 위)과 위(U, D4·E4 사이) 둘이에요. 점 ②는 위·오른쪽이 이미 ✕.', '위로 가서 D4를 돌아 D5 왼쪽으로 내려왔어요. D5의 1은 왼쪽 변 하나로 끝나요.']
      : ['The line ends at dot ①. It can go left (L, the top of D5) or up (U, between D4 and E4). Dot ② already has crosses above and to the right.', 'Up, round D4 and down the left of D5: the 1 on D5 ends with its left side.']} />
);
// Drill 3: a line end with two ways out, one into a dead end.
const forkDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  const marks: [number, 1 | 2][] = [[E4.h(1, 0), 2], [E4.h(2, 0), 2], [E4.v(1, 0), 2], [E4.v(1, 1), 2], [E4.v(2, 3), 1], [E4.h(2, 2), 1], [E4.v(2, 2), 2], [E4.h(3, 2), 2], [E4.h(2, 3), 2], [E4.v(1, 3), 2]];
  return (
    <MomentQuiz locale={loc} idx={marks.length - 1}
      spec={frag(4, 4, [-1, -1, -1, -1, 0, -1, -1, -1, -1, 1, 2, -1, -1, -1, -1, -1], marks)}
      hl={{ labels: [{ edge: E4.h(2, 1), text: 'A' }, { edge: E4.v(1, 2), text: 'B' }] }}
      question={ko ? '작은 연습 판이에요. 2의 오른쪽과 위를 지나온 선이 2의 왼쪽 위 점에서 끝났어요. 다음 선은 어디로?' : 'A small practice board. The line has come up the right of the 2 and along its top, and ends at the 2\'s top-left dot. Where does it go next?'}
      choices={ko ? [
        { label: 'A', correct: false, text: '왼쪽 (1의 위 변)', why: '왼쪽으로 가면 1은 위 변으로 끝나서 왼쪽 변이 ✕예요. 그 선이 닿는 점은 위(0)와 왼쪽(0)도 ✕라 나갈 곳이 없어요. 막다른 길이에요.' },
        { label: 'B', correct: true, text: '위', why: '왼쪽 점은 0 둘레의 ✕와 1에 막혀 들어가면 못 나와요. 그래서 위가 정답이에요. 장면 3과 같은 모양이에요.' },
        { label: 'C', correct: false, text: '아직 몰라요', why: '정할 수 있어요. 왼쪽 끝점에 남은 길을 세어 보세요. 0 쪽 두 변은 ✕, 1의 왼쪽 변은 1이 이미 찼으면 못 써요.' },
      ] : [
        { label: 'A', correct: false, text: 'Left (the top of the 1)', why: 'Going left gives the 1 its top side, so its left side is crossed. The dot that line reaches is also crossed above and to the left (the 0): no way out. A dead end.' },
        { label: 'B', correct: true, text: 'Up', why: 'The dot on the left is boxed in by the 0\'s crosses and the 1: a line entering it can\'t leave. So up. The same shape as moment 3.' },
        { label: 'C', correct: false, text: 'Can\'t tell yet', why: 'You can tell: count the ways out of the left dot. The two by the 0 are crossed, and the 1\'s left side is closed once the 1 is full.' },
      ]} />
  );
};

// 4. Fog: the corner 1 (moves 0–1). A10 = r9c0 → cell 90; the corner dot (10,0).
const F10 = edges(10, 10), FH = F10.h, FV = F10.v, FD = F10.d;
const fogCorner = (loc: Loc) => (
  <KeyMoment locale={loc} spec={fg(1)} before={-1} after={1}
    hlBefore={{ cells: [90], dots: [FD(10, 0)], moveEdges: [FV(9, 0), FH(10, 0)] }}
    hlAfter={{ cells: [90] }}
    caption={loc === 'ko'
      ? [`시작 판. 보이는 숫자는 ${FT.visible}개, 그중 모서리에 있는 1은 A10 하나예요.`, 'A10의 왼쪽과 아래, 모서리 두 변에 ✕.']
      : [`The opening board: ${FT.visible} numbers show, and the only 1 in a corner is on A10.`, 'Crosses on the two corner sides of A10, left and bottom.']} />
);
const cornerDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={-1}
      spec={frag(3, 3, [-1, -1, 1, -1, 2, -1, 3, -1, -1], [])}
      hl={{ labels: [{ edge: E3.h(0, 2), text: 'A' }, { edge: E3.v(0, 2), text: 'B' }, { edge: E3.h(1, 2), text: 'C' }] }}
      question={ko ? '작은 연습 판이에요. 오른쪽 위 모서리에 1이 있어요. 확실히 ✕인 변은?' : 'A small practice board with a 1 in the top-right corner. Which side is surely crossed?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '위 변 (판 끝)', why: '모서리 점에는 변이 둘뿐이에요. 한쪽에 선을 그으면 다른 쪽도 그어야 해서 1에 선이 두 개가 돼요. 그래서 모서리 두 변(위, 오른쪽)은 ✕예요.' },
        { label: 'B', correct: false, text: '왼쪽 변', why: '왼쪽 변은 1의 선일 수 있어요. 모서리 쪽 두 변이 ✕라서, 1의 선은 왼쪽이나 아래 중 하나예요.' },
        { label: 'C', correct: false, text: '아래 변', why: '아래 변도 1의 선일 수 있어요. 확실한 건 모서리 두 변뿐이에요.' },
      ] : [
        { label: 'A', correct: true, text: 'The top side (the edge)', why: 'A corner dot has only two sides. A line on one needs the other too, which gives the 1 two lines. So both corner sides (top, right) are crossed.' },
        { label: 'B', correct: false, text: 'The left side', why: 'The left side may be the 1\'s line: with the corner sides crossed, its line is the left or the bottom.' },
        { label: 'C', correct: false, text: 'The bottom side', why: 'The bottom may be its line too. Only the two corner sides are certain.' },
      ]} />
  );
};

// 5. Fog: into the fog (moves 56–59). A5 = r4c0 → cell 40, full with three lines; the line goes up the wall into A4.
const fogBlind = (loc: Loc) => (
  <KeyMoment locale={loc} spec={fg(61)} before={58} after={61}
    hlBefore={{ cells: [40], edges: [FH(5, 0), FV(4, 0), FV(4, 1)], dots: [FD(4, 0)], moveEdges: [FV(3, 0)], labels: [{ edge: FH(4, 0), text: '✕', tone: 'ev' }] }}
    hlAfter={{ cells: [40, 20] }}
    caption={loc === 'ko'
      ? ['A5의 3에 선이 셋(왼쪽, 오른쪽, 아래). 위 변은 ✕일 수밖에 없고, 선 끝은 A5 왼쪽 위 점이에요. 위 A4는 아직 안개.', 'A4 왼쪽으로 올라가니 안개가 걷히고, 그 위 A3의 3으로 이어져요.']
      : ['The 3 on A5 has three lines (left, right, bottom), so its top must be crossed, and the line ends at A5\'s top-left dot. A4 above is still fog.', 'Up the left of A4: the fog lifts and the line runs on to the 3 on A3.']} />
);

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const t0 = mmss(W[0][1], loc), t1 = mmss(W[W.length - 1][1], loc);
  return {
    meta: {
      title: ko ? '구앗님의 슬리더링크·안개 슬리더 공략법 — 0 옆의 3, 막다른 점, 모서리의 1: 결정적 장면 5개 | 고수들의 비법' : "구앗's Slitherlink & Fog Slither playbook: the 3 by a 0, dead ends, the corner 1, five key moments | Masters' secrets",
      description: ko
        ? `슬리더링크 ${RANK.slither}위, 안개 슬리더 ${RANK.fog}위 구앗님의 실제 판에서 고른 결정적 장면 5개. 0과 꼭짓점으로 닿은 3, 막다른 점, 갈림길, 모서리의 1, 안개 속 첫 수를 판 그림과 풀이 규칙으로 짚고, 따라 해 보는 연습 판을 붙였어요.`
        : `Five key moments from real boards of 구앗, #${RANK.slither} in Slitherlink and #${RANK.fog} in Fog Slither: the 3 touching a 0, dead-end dots, a fork, the corner 1 and the first move into the fog, with the board, the rule that forces each move and a practice board.`,
      keywords: ko ? ['슬리더링크 공략', '안개 슬리더 공략', '안개 슬리더 잘하는 법', '슬리더링크 복기', '구앗', '새벽바람', '고수들의 비법'] : ['Slitherlink strategy', 'Fog Slither guide', 'Slitherlink replay', 'PUZZLTHINK'],
    },
    title: ko ? '구앗님의 슬리더링크·안개 슬리더 공략법' : "구앗's Slitherlink & Fog Slither playbook",
    lead: ko ? '0을 지우면 보이는 3, 선이 못 들어가는 점, 숫자 없이 정해지는 안개 속 변.' : 'The 3s a crossed-out 0 reveals, dots no line can enter, and fogged edges settled without a number.',
    intro: ko ? [
      `구앗님은 **슬리더링크 ${RANK.slither}위, 안개 슬리더 ${RANK.fog}위**예요. 이번에 고른 여덟 명 가운데 두 슬리더 순위표에 모두 이름이 있는 사람은 구앗님뿐이에요.`,
      `슬리더링크는 4주 동안 주별 중앙값이 ${t0}에서 **${t1}**로 ${drop(W[0][1], W[W.length - 1][1])}% 줄었어요. 안개 슬리더는 8×8 맵 클리어의 **${r0(F.flawlessPct)}%**를 실수 없이 끝냈어요(다른 플레이어 ${r0(FB.flawlessPct)}%). 이 글은 두 판의 실제 복기에서 고른 **결정적 장면 다섯 개**로, 그 수가 왜 정답인지와 무엇을 보고 정했는지를 짚어요.`,
    ] : [
      `구앗 is **#${RANK.slither} in Slitherlink and #${RANK.fog} in Fog Slither**, the only one of these eight players on both Slither rankings.`,
      `Their Slitherlink weekly median fell from ${t0} to **${t1}** in four weeks, ${drop(W[0][1], W[W.length - 1][1])}% less. In Fog Slither, **${r0(F.flawlessPct)}%** of their 8×8 map clears had no mistake (others ${r0(FB.flawlessPct)}%). This post walks through **five key moments** from two real replays: why each move was right and what it was read from.`,
    ],
    summary: ko ? `슬리더링크 ${RANK.slither}위·안개 슬리더 ${RANK.fog}위. 4주 만에 ${t0} → ${t1}. 결정적 장면 5개와 연습 판 3개.` : `#${RANK.slither} Slitherlink, #${RANK.fog} Fog Slither: ${t0} → ${t1}. Five key moments and three practice boards.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '슬리더링크: 정답에 없는 선 (한 판)' : 'Slitherlink: lines not in the answer (per board)', me: String(r0(P.wrongLinesPerRun)), all: String(r0(SB.wrongLinesPerRun)) },
            { label: ko ? '슬리더링크: 수 가운데 ✕' : 'Slitherlink: share of moves that are ✕', me: `${r0(P.xSharePct)}%`, all: `${r0(SB.xSharePct)}%` },
            { label: ko ? '안개 슬리더: 8×8 클리어 (중앙값)' : 'Fog Slither: 8×8 clear (median)', me: mmss(F.med8 ?? 0, loc), all: mmss(FB.med8 ?? 0, loc) },
            { label: ko ? '안개 슬리더: 실수 없이 끝낸 판' : 'Fog Slither: clears with no mistake', me: `${r0(F.flawlessPct)}%`, all: `${r0(FB.flawlessPct)}%` },
          ], ko ? ['구앗님', '다른 플레이어'] : ['구앗', 'others']) },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-zero-three', title: '0을 지우면, 대각선의 3이 보여요', lead: '0 둘레에 ✕를 다 친 바로 다음, 0과 꼭짓점으로 닿은 3에 선을 두 개씩 그었어요.',
        situation: [
          `복기 1의 슬리더링크 판, 시작 15초쯤이에요. 구앗님은 판을 열자마자 0 둘레의 ✕부터 쳐요. 처음 ${ST.zeroMoves}수가 모두 0 둘레의 ✕였고, 한 수에 ${ST.zeroGap}초꼴이에요.`,
          '판 가운데의 F5에도 0이 있어요. 네 변에 ✕를 치자마자 손이 그 아래 대각선의 3 두 개로 갔어요.',
        ],
        figure: zeroThree('ko'),
        caption: '복기 1의 슬리더링크 판에서 고른 장면이에요. "둔 뒤"를 누르면 수가 놓인 판이 보여요.',
        why: [
          'E6의 3과 F5의 0은 한 점(동그라미)에서 꼭짓점으로 만나요. 그 점에 닿는 네 변 중 둘은 0의 변이라 ✕예요.',
          '3은 네 변 가운데 하나만 빠져요. 그러니 동그라미에 닿는 3의 두 변(위, 오른쪽) 중 적어도 하나는 선이에요.',
          '선은 점을 지나갈 때 들어오고 나가야 해요. 동그라미에 선이 하나 들어오면 나갈 곳은 남은 한 변뿐이라, 두 변이 모두 선이에요.',
          'G6의 3도 같은 이유로 0 쪽 꼭짓점의 두 변(위, 왼쪽)이 선이에요. 네 선 모두 0을 지운 덕분에 생긴 수예요.',
        ],
        engine: `사이트의 슬리더링크 풀이기와 같은 규칙(숫자 세기, 점을 지나는 선의 수, 작은 고리 금지)으로 확인했어요. 이 네 선은 "반대로 ✕를 쳐 보면 동그라미 점에서 바로 막힌다", 한 단계짜리 가정으로 정해져요. 구앗님은 0의 마지막 ✕ 뒤 ${ST.firstLineS}초 만에 첫 선을 그었어요.`,
        pattern: { see: '0과 꼭짓점으로 닿은 3', act: '그 꼭짓점에 닿는 3의 두 변에 바로 선' },
        drill: zeroThreeDrill('ko'),
      } : {
        id: 'moment-zero-three', title: 'Cross out a 0, and the diagonal 3s light up', lead: 'Right after crossing all around a 0, two lines each on the 3s that touch it corner to corner.',
        situation: [
          `The Slitherlink board in Replay 1, about 15 s in. 구앗 opens every board with the crosses around the 0s: the first ${ST.zeroMoves} moves were all such crosses, ${ST.zeroGap} s each.`,
          'There is a 0 in the middle too, on F5. As soon as its four sides were crossed, the hand moved to the two 3s on its lower diagonals.',
        ],
        figure: zeroThree('en'),
        caption: 'From the Slitherlink board in Replay 1. Press "After" to see the move played.',
        why: [
          'The 3 on E6 and the 0 on F5 meet at one dot (circled). Of the four sides at that dot, two belong to the 0 and are crossed.',
          'A 3 misses only one of its sides, so at least one of its two sides at the circle (top, right) is a line.',
          'A line passing a dot must come in and go out. Once a line enters the circle, the only way out is the other side: both are lines.',
          'The 3 on G6 works the same way: its two sides at the corner by the 0 (top, left) are lines. All four came from crossing out the 0.',
        ],
        engine: `Checked with the same rules as the site's Slitherlink solver (counting numbers, lines through a dot, no early loop). Each of the four lines is forced by a one-step assumption: cross it instead and the circled dot is blocked at once. 구앗 drew the first of them ${ST.firstLineS} s after the 0's last cross.`,
        pattern: { see: 'A 3 touching a 0 corner to corner', act: 'Draw the 3\'s two sides at that corner at once' },
        drill: zeroThreeDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-shelf', title: '벽과 0 사이에 낀 점에는 선이 못 들어가요', lead: '0 아래에 1이 둘 나란히. 막힌 점부터 지우니 첫 선이 정해졌어요.',
        situation: [
          '같은 판, 0 둘레의 ✕를 다 친 직후예요. 왼쪽 벽의 A8에 0이 있고, 그 아래 A9·B9에 1이 나란히 있어요. 이 판의 첫 선이 여기서 나와요.',
        ],
        figure: shelf('ko'),
        caption: '"둔 뒤"에서 ✕ 세 개와 첫 선을 볼 수 있어요.',
        why: [
          '점 ①(A9 왼쪽 위)은 판 끝(왼쪽)과 0의 변 두 개(위, 오른쪽)가 막혀서, 남은 변이 A9의 왼쪽 하나뿐이에요. 선이 들어가면 나올 수 없으니 그 변은 ✕예요.',
          'A9와 B9 사이 변에 선을 그어 보면 두 1이 한꺼번에 차서 B9 위 변도 ✕가 돼요. 그러면 점 ②(가운데 위)에는 그 선이 들어오기만 하고 나갈 곳이 없어요. 그래서 가운데 변도 ✕예요.',
          'A9의 1에 남은 변은 아래뿐이에요. 거기에 첫 선을 그어요.',
        ],
        engine: '왼쪽 변은 "남은 변이 하나뿐인 점은 ✕"라는 기본 규칙 하나로, 가운데 변은 한 단계 가정으로 정해져요. 첫 선(A9 아래)은 그 두 ✕ 뒤에 숫자를 세면 바로 나와요.',
        pattern: { see: '변이 하나만 남은 점 (벽·0·✕에 둘러싸인 점)', act: '그 변에 ✕. 선은 막다른 점에 들어갈 수 없어요' },
        note: '기록으로 보면 구앗님은 이 규칙을 판 초반 내내 써요. 0 둘레를 지운 뒤 생기는 "남은 변이 하나뿐인 점"을 바로바로 ✕로 지워 나가요.',
      } : {
        id: 'moment-shelf', title: 'A dot boxed in by the wall and a 0 takes no line', lead: 'Two 1s side by side under a 0. Crossing the blocked dots first settled the first line.',
        situation: [
          'Same board, right after the crosses around the 0s. On the left wall there is a 0 on A8, and two 1s under it on A9 and B9. The board\'s first line comes from here.',
        ],
        figure: shelf('en'),
        caption: '"After" shows three crosses and the first line.',
        why: [
          'Dot ① (A9\'s top-left) is closed by the edge on the left and by the 0\'s sides above and to the right, so only A9\'s left side is left. A line going in could never come out: that side is crossed.',
          'Try a line between A9 and B9: both 1s fill at once and B9\'s top side is crossed. Then dot ② (top middle) has that line coming in and no way out. So the middle side is crossed too.',
          'The only side left for the 1 on A9 is its bottom. The first line goes there.',
        ],
        engine: 'The left side follows from one basic rule, "a dot with one side left gets a cross"; the middle side from a one-step assumption. The first line (under A9) then comes straight from counting.',
        pattern: { see: 'A dot with one side left (boxed in by the wall, a 0 or crosses)', act: 'Cross that side: a line can\'t enter a dead end' },
        note: 'Going by the record, 구앗 uses this rule all through the opening: each dot left with one side after the 0s are crossed gets crossed straight away.',
      }),
      momentSection(loc, 3, ko ? {
        id: 'moment-fork', title: '갈림길: 한쪽 끝이 막다른 길이면 반대쪽', lead: `이 판에서 가장 오래 멈춘 곳(${ST.forkS}초)이에요. 구앗님은 여기서 한 번 틀렸고, 다음 수에 알아차려 바로 고쳤어요.`,
        situation: [
          '판의 4분의 1쯤, 선이 E4와 F4 사이로 내려와 E5 위를 지나 점 ①에서 끝났어요. 여기서 선은 왼쪽(D5 위 변)이나 위(D4와 E4 사이) 중 한 곳으로 가야 해요.',
          `구앗님은 ${ST.forkS}초를 생각한 뒤 왼쪽을 골랐고, 이어서 D5 왼쪽 변까지 그었어요. 그 순간 D5의 1에 선이 두 개가 됐고, ${ST.fixS}초 만에 둘 다 지운 뒤 위로 갔어요.`,
        ],
        figure: fork('ko'),
        caption: '"두기 전" 판의 L이 구앗님이 먼저 그은 쪽, U가 정답이에요. 복기 1의 장면 3 칩으로 틀린 순간도 볼 수 있어요.',
        why: [
          '점 ②(D4 오른쪽 위)는 위와 오른쪽이 이미 ✕라서, 남은 두 변(D4 위, U)이 둘 다 선이거나 둘 다 ✕예요.',
          '왼쪽(L)으로 가면 점 ①에 선이 둘이 되니 U는 ✕. 그러면 점 ②의 두 변이 모두 ✕가 돼요. D4 왼쪽 위 점은 왼쪽과 위가 0 무리 옆이라 원래 막힌 점이어서, D4 위 변이 ✕가 되면 D4 왼쪽 변도 ✕예요.',
          '그러면 점 ③(D5 왼쪽 위)에서 나갈 곳은 D5 왼쪽 변 하나뿐이에요. 그런데 L이 이미 D5의 선이라 1에 선이 두 개가 돼요. 모순이에요.',
          '그래서 U가 정답이에요. 선은 위로 올라가 D4를 한 바퀴 돌고 D5 왼쪽으로 내려와요. 실제로 구앗님이 고친 뒤 그은 네 선이 그대로예요.',
        ],
        engine: '기본 규칙 한 번으로는 안 정해지는 자리예요. 풀이기 규칙으로는 "L로 가 본다 → 막힌 점을 네 번 따라가면 D5의 1이 깨진다"로 정해져요. 구앗님의 첫 수(L)는 틀린 수였어요. 다만 틀린 선은 한 수 만에 드러났고, 바로 지워서 판에 남은 건 2초 남짓이에요.',
        pattern: { see: '선 끝에서 갈 곳이 둘이고, 오래 고민될 때', act: '각 방향 끝점에 남은 길을 세어 봐요. 막다른 점으로 이어지는 쪽을 지우면 답이 남아요' },
        note: '기록으로 보면 이 자리에서 오래 걸린 건, 근처의 막힌 점(C5 위, D4 왼쪽 위)에 ✕를 아직 안 쳐 둔 탓도 있어 보여요. ✕를 먼저 쳐 두면 L 쪽이 막다른 길이라는 게 더 빨리 보여요.',
        drill: forkDrill('ko'),
      } : {
        id: 'moment-fork', title: 'A fork: if one way ends in a dead end, take the other', lead: `The longest pause on this board (${ST.forkS} s). 구앗 got this one wrong first and fixed it on the next move.`,
        situation: [
          'A quarter of the way in, the line came down between E4 and F4, ran along the top of E5 and ended at dot ①. From here it must go left (the top of D5) or up (between D4 and E4).',
          `구앗 thought for ${ST.forkS} s and went left, then on down the left side of D5. That gave the 1 on D5 two lines; ${ST.fixS} s later both were erased and the line went up.`,
        ],
        figure: fork('en'),
        caption: 'On the "Before" board, L is the way 구앗 tried first and U is the answer. The moment 3 chip in Replay 1 shows the wrong try.',
        why: [
          'Dot ② (D4\'s top-right) is already crossed above and to the right, so its two other sides (D4\'s top, U) are both lines or both crossed.',
          'Going left (L) puts two lines at dot ①, so U is crossed. Then both of dot ②\'s sides are crossed. D4\'s top-left dot is already shut to the left and above (beside the 0s), so once D4\'s top is crossed its left side is crossed too.',
          'Now the only way out of dot ③ (D5\'s top-left) is D5\'s left side. But L is already D5\'s line, so the 1 would have two. A contradiction.',
          'So U it is: the line goes up, round D4 and down the left of D5. Those are exactly the four lines 구앗 drew after the fix.',
        ],
        engine: 'No single basic rule settles this spot. With the solver\'s rules it is settled by "try L, then follow the blocked dots four times and the 1 on D5 breaks". 구앗\'s first move (L) was wrong. The wrong line showed itself one move later and was gone in about 2 s.',
        pattern: { see: 'Two ways out of a line end, and you\'re stuck', act: 'Count the ways out at the end of each. Cross the one that leads into a dead end; the answer is what\'s left' },
        note: 'Going by the record, part of the long think here seems to be that the blocked dots nearby (above C5, D4\'s top-left) weren\'t crossed yet. With those crosses down, L shows up as a dead end sooner.',
        drill: forkDrill('en'),
      }),
      {
        id: 'replay-slither',
        title: ko ? '복기 1 — 슬리더링크 한 판' : 'Replay 1: a Slitherlink board',
        lead: ko ? `지난 지역대전 시즌(12월 7일 시즌)의 11×11 점 판이에요. ${secs(RS.ms, 'ko')}에 끝냈어요.` : `An 11×11-dot board from a finished region-war season (the 7 December season), done in ${secs(RS.ms, 'en')}.`,
        blocks: [
          { type: 'figure', node: slitherReplay(loc), wide: true },
          { type: 'p', text: ko ? '선 색은 그은 순서예요. 연한 파랑이 먼저, 진한 파랑이 나중이고, 주황은 방금 둔 수예요. 칩을 누르면 장면 1~3으로 바로 가요.' : 'Line colour shows order: light blue first, dark blue last, orange the latest move. The chips jump to moments 1–3.' },
        ],
      },
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 어디를 먼저 보고, 어디서 오래 생각하나' : 'Why it\'s fast: what they look at first, and where the long thinks go',
        blocks: [
          { type: 'p', text: ko ? '복기 1의 수와 수 사이 시간을 재 보면 순서가 보여요.' : 'Time the gaps between moves in Replay 1 and an order shows.' },
          { type: 'list', ordered: true, items: ko ? [
            `**0부터, 생각 없이.** 처음 ${ST.zeroMoves}수(${ST.zeroS}초)가 모두 0 둘레의 ✕예요. 한 수에 ${ST.zeroGap}초꼴로, 판에서 가장 확실한 것부터 손으로 먼저 지워요.`,
            `**0에 기대는 모양은 보자마자.** 0과 꼭짓점으로 닿은 3(장면 1), 벽과 0 사이에 낀 점(장면 2)은 오래 고민하지 않아요. 장면 1의 첫 선은 0의 마지막 ✕ 뒤 ${ST.firstLineS}초, 장면 2의 네 수는 합쳐 ${ST.shelfS}초였어요.`,
            `**오래 생각하는 곳은 몇 군데뿐이에요.** 2초 넘게 멈춘 건 ${RS.steps.length}수 가운데 ${ST.longPauses}번, 합쳐 ${ST.longPauseS}초(전체의 ${ST.longPausePct}%)예요. 가장 긴 두 번은 장면 3의 갈림길(${ST.forkS}초)과 맨 윗줄 F1(${ST.topS}초)이에요.`,
            `**끝판은 그어 보고 확인해요.** 마지막 오른쪽 끝과 아래쪽 줄에 ${ST.endS}초(전체의 3분의 1)를 썼고, 지운 수 ${ST.endErases}번이 여기 몰려 있어요. 기록으로 보면 남은 변이 적은 끝판에서는 선을 그어 보고 숫자가 깨지면 바로 지우는 식으로 확인하는 것 같아요.`,
          ] : [
            `**0s first, without thinking.** The first ${ST.zeroMoves} moves (${ST.zeroS} s) are all crosses around 0s, ${ST.zeroGap} s each: the surest things on the board go first, by hand.`,
            `**Shapes that lean on a 0, on sight.** A 3 touching a 0 at a corner (moment 1) and a dot boxed in by the wall and a 0 (moment 2) take no long think: moment 1's first line came ${ST.firstLineS} s after the 0's last cross, and moment 2's four moves took ${ST.shelfS} s in all.`,
            `**The long thinks go to a few places.** Pauses over 2 s: ${ST.longPauses} of ${RS.steps.length} moves, ${ST.longPauseS} s in all (${ST.longPausePct}% of the time). The two longest were the fork in moment 3 (${ST.forkS} s) and F1 on the top row (${ST.topS} s).`,
            `**The finish is checked by trying.** The last stretch along the right edge and the bottom row took ${ST.endS} s (a third of the time), with ${ST.endErases} erases. Going by the record, with few edges left they draw a line and erase it the moment a number breaks.`,
          ] },
          { type: 'p', text: ko ? `안개 슬리더(복기 2)도 비슷해요. 수 사이 시간의 가운데값은 ${FT.gap}초인데, 오른쪽 아래(H10 옆) 한 곳에서만 ${FT.longS}초를 썼어요(전체의 ${FT.longPct}%). 그 판은 실수 없이 끝났어요.` : `Fog Slither (Replay 2) looks alike: the median gap is ${FT.gap} s, but one spot at the bottom right (by H10) took ${FT.longS} s (${FT.longPct}% of the time). That board ended with no mistakes.` },
        ],
      },
      momentSection(loc, 4, ko ? {
        id: 'moment-fog-corner', title: '안개 슬리더: 보이는 숫자 중 모서리부터', lead: `숫자가 ${FT.visible}개만 보이는 판. 첫 수는 모서리의 1이었어요.`,
        situation: [
          `복기 2의 안개 슬리더 연습 판(10×10)이에요. 판을 열면 숫자가 ${FT.visible}개만 보이고 나머지는 안개예요. 변을 정하면 그 양쪽 칸의 안개가 걷혀요.`,
          '구앗님은 3.8초를 본 뒤 왼쪽 아래 모서리 A10의 1에서 시작했어요.',
        ],
        figure: fogCorner('ko'),
        caption: '복기 2의 첫 두 수예요.',
        why: [
          '모서리 점(동그라미)에는 변이 두 개뿐이에요. 선이 이 점을 지나려면 두 변을 다 써야 해요.',
          'A10의 1이 모서리 변 하나에 선을 가지면 다른 모서리 변도 선이 되어 1에 선이 두 개가 돼요. 그래서 모서리 두 변은 모두 ✕예요.',
          '안개 슬리더에서는 확실한 변을 정할 때마다 안개가 걷혀요. 보이는 숫자 가운데 바로 확실한 수가 나오는 곳에서 시작하면, 걷힌 칸을 따라 다음 수가 이어져요.',
        ],
        engine: '모서리 두 변은 기본 규칙만으로 정해져요(한쪽에 선을 그으면 1이 깨짐). 보이는 숫자 일곱 개 가운데 수 하나 만에 확실한 변이 나오는 곳은 이 모서리였어요.',
        pattern: { see: '모서리에 있는 1', act: '모서리 쪽 두 변에 바로 ✕' },
        drill: cornerDrill('ko'),
      } : {
        id: 'moment-fog-corner', title: 'Fog Slither: start from a visible number in a corner', lead: `Only ${FT.visible} numbers showed. The first move was on the corner 1.`,
        situation: [
          `The Fog Slither practice board in Replay 2 (10×10). Only ${FT.visible} numbers show when it opens; the rest is fog. Settling an edge lifts the fog from the cells on both sides.`,
          '구앗 looked for 3.8 s, then started on the 1 in the bottom-left corner, A10.',
        ],
        figure: fogCorner('en'),
        caption: 'The first two moves of Replay 2.',
        why: [
          'The corner dot (circled) has only two sides. A line through it would need both.',
          'If the 1 on A10 had a line on one corner side, the other corner side would be a line too: two lines for a 1. So both corner sides are crossed.',
          'In Fog Slither each sure edge lifts the fog. Start where a visible number gives a sure move at once, and the next moves follow along the lifted cells.',
        ],
        engine: 'The two corner sides follow from the basic rules alone (a line on either breaks the 1). Of the seven visible numbers, this corner was the place where one move gives a sure edge.',
        pattern: { see: 'A 1 in a corner', act: 'Cross its two corner sides at once' },
        drill: cornerDrill('en'),
      }),
      momentSection(loc, 5, ko ? {
        id: 'moment-fog-blind', title: '안개 속으로 들어가는 수에도 근거가 있어요', lead: `양쪽이 모두 안개인 변을 정한 첫 수예요. ${RF.moves.length}수 가운데 이런 수는 ${RF.blind}번뿐이에요.`,
        situation: [
          '왼쪽 벽을 따라 위로 안개를 걷어 올라가던 중이에요. A5의 3에 선을 세 개(아래, 왼쪽, 오른쪽) 그었어요. 바로 위 A4는 아직 안개예요.',
        ],
        figure: fogBlind('ko'),
        caption: '"둔 뒤"는 그다음 두 수까지 보여 줘요.',
        why: [
          'A5의 3에 선이 셋이니 이 숫자는 다 찼어요. 위 변(✕ 표시)은 선이 될 수 없어요.',
          '선 끝은 A5 왼쪽 위 점(동그라미)이에요. 위 변이 ✕이고 왼쪽은 판 끝이라, 나갈 곳은 위(A4 왼쪽 변) 하나뿐이에요.',
          'A4는 안개라 숫자를 몰라도, 이 변은 숫자를 볼 필요 없이 정해져요. 그어 보니 안개가 걷히고 그 위 A3의 3으로 이어졌어요.',
        ],
        engine: '두 단계 기본 규칙(다 찬 숫자의 남은 변은 ✕ → 선이 하나 남은 점은 남은 변으로)으로 정해져요. 찍은 수가 아니에요.',
        pattern: { see: '선 끝이 안개 쪽을 향하고, 다른 길이 모두 막힘', act: '숫자를 못 봐도 그어요. 막힌 곳을 다 세었다면 찍기가 아니에요' },
        note: `기록으로 보면 구앗님의 안개 판에서 양쪽이 안개인 변은 드물고, 그마저 대부분 이렇게 이미 놓인 선이 정해 준 수예요(전체 클리어 기준 ${r0(F.blindForcedPct)}%).`,
      } : {
        id: 'moment-fog-blind', title: 'Even a move into the fog has its reason', lead: `The first edge settled with fog on both sides. Only ${RF.blind} of ${RF.moves.length} moves are like this.`,
        situation: [
          'Lifting the fog up the left wall. The 3 on A5 now has three lines (bottom, left, right). A4 just above is still fog.',
        ],
        figure: fogBlind('en'),
        caption: '"After" shows the next two moves as well.',
        why: [
          'With three lines, the 3 on A5 is full. Its top side (marked ✕) can\'t be a line.',
          'The line ends at A5\'s top-left dot (circled). The top is crossed and the left is the edge of the board, so the only way out is up, the left side of A4.',
          'A4 is fog, but this edge needs no number. Drawn, it lifts the fog and runs on to the 3 on A3.',
        ],
        engine: 'Settled by two basic rules (a full number\'s other sides are crossed → a dot with one line takes its one open side). Not a guess.',
        pattern: { see: 'A line end pointing into the fog, every other way blocked', act: 'Draw it without seeing the number. If you\'ve counted the blocked ways, it isn\'t a guess' },
        note: `Going by the record, edges with fog on both sides are rare on 구앗's boards, and most of them are forced like this by lines already down (${r0(F.blindForcedPct)}% over all clears).`,
      }),
      {
        id: 'replay-fog',
        title: ko ? '복기 2 — 안개 슬리더 연습 판' : 'Replay 2: a Fog Slither practice board',
        lead: ko ? `10×10 연습 판이에요. 실수 없이, 새벽바람 없이 ${secs(RF.ms, 'ko')}에 끝냈어요. 안개가 걷히는 모습을 그대로 다시 보여 줘요.` : `A 10×10 practice board, done in ${secs(RF.ms, 'en')} with no mistakes and no dawn wind. The fog lifts just as it did.`,
        blocks: [
          { type: 'figure', node: fogReplay(loc), wide: true },
          { type: 'p', text: ko ? `어두운 칸이 안개예요. ${RF.moves.length}수 가운데 ✕가 ${RF.xs}개예요. 장면 5 칩을 누르면 안개 속 첫 수로 가요.` : `Dark cells are fog. Of ${RF.moves.length} moves, ${RF.xs} are ✕. The moment 5 chip jumps to the first move into the fog.` },
          { type: 'figure', node: fogBars(loc) },
          { type: 'p', text: ko ? `8×8 맵 클리어 전체로 보면 수의 ${r0(F.byNumberPct)}%가 숫자가 보이는 칸 옆이었어요. 새벽바람을 쓴 판은 ${r0(F.hintUsePct)}%(표본 ${r0(FB.hintUsePct)}%)로 더 자주 써요. 기록으로 보면 확실한 수가 안 보일 때는 찍는 대신 새벽바람으로 안개를 걷는 것 같아요.` : `Over all 8×8 map clears, ${r0(F.byNumberPct)}% of their moves were beside a visible number. They use dawn wind on ${r0(F.hintUsePct)}% of clears (sample ${r0(FB.hintUsePct)}%). Going by the record, with no sure move in sight they lift the fog with dawn wind rather than guess.` },
        ],
      },
      {
        id: 'growth',
        title: ko ? '4주 동안의 변화 (슬리더링크)' : 'Four weeks of growth (Slitherlink)',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '구앗님의 주별 풀이 시간 (11×11 점, 중앙값, 분)' : "구앗's solve time by week (11×11 dots, median, minutes)", W.map((w) => w[1]), { decimals: 1, x: ko ? '5판 이상 푼 주만, 처음부터 차례로' : 'weeks with 5+ clears, in order' }) },
          { type: 'p', text: ko ? `처음 20판의 평균은 ${mmss(P.first20, 'ko')}, 마지막 20판은 ${mmss(P.last20, 'ko')}예요. 안개 슬리더는 12월 15일에 열려서 기록이 일주일 치라, 성장 그래프는 아직 그리지 않았어요.` : `The first 20 clears averaged ${mmss(P.first20, 'en')}, the last 20 ${mmss(P.last20, 'en')}. Fog Slither opened on 15 December, so with a week of records there is no growth chart for it yet.` },
        ],
      },
      closing(loc, {
        slug: 'ranker-guat',
        key: ko ? '0 둘레 → 0에 닿은 모양 → 막다른 점. 이 순서로 지워 나가요.' : 'Around the 0s, then shapes touching them, then dead ends: cross them off in that order.',
        why: ko ? `다섯 장면 모두 "선이 못 가는 곳"을 먼저 지운 덕분에 선이 정해졌어요. 막혔을 때도 막다른 점을 세면 답이 나와요. 구앗님 수의 ${r0(P.xSharePct)}%가 ✕이고, 안개 슬리더 실수 없는 판이 ${r0(F.flawlessPct)}%예요.` : `In all five moments the line was settled by first crossing out where it can't go, and when stuck, counting dead ends gives the answer. ${r0(P.xSharePct)}% of 구앗's moves are ✕, and ${r0(F.flawlessPct)}% of their fog clears are flawless.`,
        games: [
          { href: '/slitherlink', label: ko ? '슬리더링크 하러 가기' : 'Play Slitherlink' },
          { href: '/fog-slither', label: ko ? '안개 슬리더 하러 가기' : 'Play Fog Slither' },
          { href: '/slitherlink/guide', label: ko ? '슬리더링크 공략' : 'Slitherlink guide' },
          { href: '/fog-slither/guide', label: ko ? '안개 슬리더 공략' : 'Fog Slither guide' },
        ],
        related: ['ranker-simsimhan-panda95', 'ranker-geobuktokki'],
      }),
    ],
    sources: [
      ...sources(loc, 'both'),
      ko ? '복기 1은 끝난 지역대전 시즌(12월 7일 시즌)의 판, 복기 2는 안개 슬리더 연습 판이에요. 지금 쓰이는 맵 판은 싣지 않았어요.' : 'Replay 1 is a board from a finished region-war season (the 7 December season); replay 2 is a Fog Slither practice board. No map currently in play is shown.',
    ],
  };
}

const article: DevlogArticle = {
  slug: 'ranker-guat',
  category: 'players',
  games: ['slitherlink', 'fogSlither'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
