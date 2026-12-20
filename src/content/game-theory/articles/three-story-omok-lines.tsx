// 퍼즐의 게임이론: 3층 오목 — how many five-in-a-row "windows" the board holds next to other k-in-a-row games (with the
// Erdős–Selfridge sum), why the classic "first player cannot lose" argument breaks here, and what same-level AI
// self-play says about the first move. Numbers come from scripts/game-theory/three-story-lines.ts via
// ../data/three-story-lines.ts (board geometry and the game's own AI; no player data).
import type { GTArticle } from '../types';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { TsoWindowsFigure } from '@/components/game-theory/GTPuzzleBoards';
import { TSO_GT } from '../data/three-story-lines';

type Loc = 'ko' | 'en';
const B = Object.fromEntries(TSO_GT.boards.map((b) => [b.id, b])) as Record<(typeof TSO_GT.boards)[number]['id'], (typeof TSO_GT.boards)[number]>;
const [NORMAL, HARD] = TSO_GT.selfplay;
const RING = TSO_GT.byRing;
const LINES = TSO_GT.lineLengths.reduce((s, l) => s + l.count, 0);
const pct = (v: number) => `${Math.round(v * 100)}%`;
// One example window through the centre along an axis (cells from src/lib/threeStoryOmok.ts cellAt(q, 0), q = −2…2).
const CENTRE_LINE = [43, 44, 45, 46, 47];

const NAMES: Record<Loc, Record<string, string>> = {
  ko: { ttt: '틱택토 3×3 (3목)', cube3: '3×3×3 입체 틱택토', qubic: '4×4×4 입체 (Qubic)', gomoku15: '오목 15×15', tso: '3층 오목 (91칸)' },
  en: { ttt: 'Tic-tac-toe 3×3 (3 in a row)', cube3: '3×3×3 cube', qubic: '4×4×4 cube (Qubic)', gomoku15: 'Gomoku 15×15', tso: 'Three-Story Omok (91 points)' },
};
const RESULT: Record<Loc, Record<string, string>> = {
  ko: { ttt: '무승부 (손으로 다 셀 수 있음)', cube3: '먼저 두는 쪽 승 (아주 쉽게)', qubic: '먼저 두는 쪽 승 (Patashnik 1980, 컴퓨터 증명)', gomoku15: '먼저 두는 쪽 승 (자유 오목, Allis 1994)', tso: '알려지지 않음' },
  en: { ttt: 'Draw (small enough to check by hand)', cube3: 'First player wins (easily)', qubic: 'First player wins (Patashnik 1980, computer proof)', gomoku15: 'First player wins (free-style, Allis 1994)', tso: 'Unknown' },
};
const boardRows = (loc: Loc) => (['ttt', 'cube3', 'qubic', 'gomoku15', 'tso'] as const).map((id) => {
  const b = B[id];
  return [NAMES[loc][id], String(b.cells), String(b.sets), b.perCell.toFixed(1), b.es.toFixed(2), RESULT[loc][id]];
});
const ringRows = (loc: Loc) => RING.map((r) => [
  loc === 'ko' ? (r.ring === 0 ? '정중앙' : `중앙에서 ${r.ring}칸`) : (r.ring === 0 ? 'centre' : `${r.ring} from the centre`),
  String(r.cells), r.min === r.max ? String(r.min) : `${r.min}–${r.max}`,
]);
const selfChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '같은 수준 AI끼리 둔 판에서 먼저 둔 쪽이 이긴 비율' : 'Share of decided rounds won by the first player, same-level AI against itself'}
    series={[{ label: loc === 'ko' ? '먼저 둔 쪽 승' : 'First player wins', color: '#c98500' }]}
    rows={[
      { label: loc === 'ko' ? `보통 AI (${NORMAL.decided}판)` : `Normal AI (${NORMAL.decided})`, values: [NORMAL.firstShare * 100] },
      { label: loc === 'ko' ? `어려움 AI (${HARD.decided}판)` : `Hard AI (${HARD.decided})`, values: [HARD.firstShare * 100] },
    ]}
    max={100}
    note={loc === 'ko'
      ? `95% 신뢰구간: 보통 ${NORMAL.ci[0]}–${NORMAL.ci[1]}%, 어려움 ${HARD.ci[0]}–${HARD.ci[1]}%. 무승부(수 제한)는 빼고 셌어요(보통 ${NORMAL.draws}판, 어려움 ${HARD.draws}판).`
      : `95% intervals: normal ${NORMAL.ci[0]}–${NORMAL.ci[1]}%, hard ${HARD.ci[0]}–${HARD.ci[1]}%. Drawn rounds (move limit) are left out (normal ${NORMAL.draws}, hard ${HARD.draws}).`}
  />
);

const article: GTArticle = {
  slug: 'three-story-omok-lines',
  category: 'puzzles',
  updated: '2026-12-20',
  games: ['threeStoryOmok'],
  related: ['slitherlink-inside-outside', 'hitori-nurikabe-connectivity', 'light-up-np-complete', 'kenken-constraint-propagation'],
  ko: {
    meta: {
      title: '3층 오목의 선 — 판 위의 다섯 칸 141개와 먼저 두는 쪽의 몫 | 퍼즐의 게임이론',
      description: `3층 오목 판(91칸)에는 다섯 칸짜리 줄이 ${B.tso.sets}개 있어요. 오목 15×15(${B.gomoku15.sets}개), 틱택토, 입체 틱택토와 줄의 수·에르되시–셀프리지 합을 비교하고, "먼저 두는 쪽은 지지 않는다"는 고전 논증이 왜 3층 오목에서는 깨지는지, 같은 수준 AI끼리 ${NORMAL.rounds + HARD.rounds}판을 둬서 선수의 몫을 재 봤어요.`,
      keywords: ['3층 오목', '3층 오목 공략', '피의 게임X 3층 오목', '오목 선공 유리', '전략 훔치기 논증', '에르되시 셀프리지', '틱택토 게임이론', '퍼즐의 게임이론'],
    },
    title: '3층 오목의 선',
    lead: '다섯 칸짜리 줄은 몇 개이고, 어디에 몰려 있고, 먼저 두는 쪽은 얼마나 유리할까요.',
    intro: [
      '[3층 오목](/three-story-omok)은 〈피의 게임X〉 3일차 데스매치에서 나온 게임을 PUZZLTHINK에서 둘 수 있게 만든 거예요. 삼각 격자의 육각형 판(91칸) 위에서 돌을 새로 놓거나, 내 돌을 이웃 칸으로 옮겨 **다른 돌 위에 쌓을 수 있어요**(최대 3층). 위에서 내려다본 맨 윗돌로 **정확히 다섯**을 한 줄로 만들면 이기고, 3층 돌 다섯 개나 서로 붙은 세 칸의 3층을 차지해도 이겨요.',
      '오목과 틱택토 계열은 "k개를 한 줄로" 게임이라는 큰 가족이고, 게임 이론이 오래 다뤄 온 주제예요. 이 글은 그 도구로 3층 오목 판을 재 봤어요. 줄이 몇 개인지, 어디에 몰려 있는지, 그리고 먼저 두는 쪽이 정말 유리한지.',
    ],
    summary: `3층 오목 판에는 다섯 칸 줄이 ${B.tso.sets}개(오목 15×15의 4분의 1)뿐이고 중앙에 몰려 있어요. 쌓기·정확히 다섯 규칙 때문에 "선수는 지지 않는다"는 전략 훔치기 논증이 통하지 않지만, 같은 수준 AI끼리 두면 강할수록 선수가 더 많이 이겨요(보통 ${pct(NORMAL.firstShare)} → 어려움 ${pct(HARD.firstShare)}).`,
    sections: [
      {
        id: 'windows',
        title: '판 위의 다섯 칸 줄은 몇 개일까',
        blocks: [
          { type: 'p', text: `"k개를 한 줄로" 게임에서 이기는 방법은 결국 **창(window)**, 즉 한 줄로 이어진 k칸 묶음 중 하나를 내 돌로 채우는 거예요. 3층 오목 판은 삼각 격자라 줄 방향이 셋이고, 다섯 칸 이상인 줄이 ${LINES}개 있어요(길이 6~11). 길이 L인 줄에는 다섯 칸 창이 L−4개 들어가니, 모두 합하면 **${B.tso.sets}개**예요.` },
          { type: 'table', caption: '"k개를 한 줄로" 게임들의 창', head: ['판', '칸', '창(이기는 줄)', '칸당 지나는 창', '에르되시–셀프리지 합', '완벽하게 두면'], rows: boardRows('ko') },
          { type: 'p', text: `오목 15×15는 창이 ${B.gomoku15.sets}개, 한 칸을 평균 ${B.gomoku15.perCell.toFixed(1)}개의 창이 지나요. 3층 오목은 ${B.tso.sets}개, 칸당 ${B.tso.perCell.toFixed(1)}개예요. 줄 방향이 넷(가로·세로·대각선 둘)이 아니라 셋이고 판도 작아서, **이길 길이 오목보다 훨씬 적은 판**이에요. 대신 쌓기와 옮기기가 있어서, 길이 적은 만큼 같은 줄을 두고 다투는 시간이 길어져요.` },
          { type: 'callout', tone: 'note', title: '에르되시–셀프리지 합이란', text: `1973년 에르되시와 셀프리지는 "한 쪽은 줄을 완성하려 하고 다른 쪽은 막기만 하는" 게임(메이커–브레이커 게임)에서, 모든 창에 대해 2^(−창의 칸 수)를 더한 값이 1/2보다 작으면 **막는 쪽이 언제나 막을 수 있다**는 걸 증명했어요. 위 표의 다섯 판은 모두 1/2을 훌쩍 넘어서, 이 정리로는 "막을 수 있다"가 보장되지 않아요. 합이 클수록 줄이 빽빽한 판이라고 읽으면 돼요. 3층 오목(${B.tso.es.toFixed(2)})은 오목(${B.gomoku15.es.toFixed(2)})의 4분의 1이에요.` },
          { type: 'p', text: '이 증명에 쓰인 막는 쪽의 전략도 실전에 그대로 쓸 수 있어요. 아직 살아 있는 창마다 "남은 칸이 적을수록 큰" 위험도(2^(−남은 칸 수))를 매기고, 위험도 합이 가장 큰 칸을 막는 거예요. 두 칸 남은 창은 네 칸 남은 창보다 네 배 위험해요.' },
        ],
      },
      {
        id: 'centre',
        title: '줄은 중앙에 몰려 있다',
        blocks: [
          { type: 'figure', node: <TsoWindowsFigure label="3층 오목 91칸마다 지나는 다섯 칸 창의 수. 정중앙과 이웃 여섯 칸이 15, 테두리가 3~4" line={CENTRE_LINE} max={380} />, caption: `칸마다 그 칸을 지나는 다섯 칸 창의 수예요. 진할수록 많아요. 파란 테두리는 정중앙을 지나는 창 하나의 예예요.` },
          { type: 'table', caption: '중앙에서의 거리와 지나는 창의 수', head: ['위치', '칸 수', '지나는 창'], rows: ringRows('ko') },
          { type: 'p', text: `정중앙과 그 이웃 여섯 칸은 창 ${TSO_GT.centre}개가 지나지만, 테두리 칸은 3~4개뿐이에요. 네다섯 배 차이예요. 오목에서 "중앙이 좋다"는 감각이 숫자로는 이렇게 생겼어요. 그래서 3층 오목의 첫 배치는 **정중앙에 놓을 수 없고, 내 돌 옆에도 놓을 수 없어요.** 가장 값진 칸을 첫 수로 가져가지 못하게 하고, 처음부터 내 돌끼리 뭉쳐 줄을 만드는 것도 막는 규칙이에요.` },
          { type: 'p', text: `또 하나, 3층 오목에는 줄 말고 승리 조건이 둘 더 있어요. 3층에 내 돌 다섯이 있거나, 3층 돌 셋이 이웃으로 이어지면(일자·꺾인 모양·삼각형 모두) 이겨요. 하지만 같은 수준 AI끼리 둔 판은 대부분 다섯 줄로 끝났어요(보통 ${NORMAL.decided}판 중 ${NORMAL.ends.five}판, 어려움 ${HARD.decided}판 중 ${HARD.ends.five}판). 3층을 쌓으려면 돌 셋이 한 칸에 모여야 해서 느리거든요.` },
        ],
      },
      {
        id: 'stealing',
        title: '"먼저 두는 쪽은 지지 않는다"가 깨지는 이유',
        blocks: [
          { type: 'p', text: '틱택토나 오목 같은 게임에는 유명한 **전략 훔치기 논증**이 있어요. 나중에 두는 쪽에게 반드시 이기는 전략이 있다고 해 봐요. 그러면 먼저 두는 쪽은 첫 수를 아무 데나 두고, 그다음부터는 자신이 "나중에 두는 쪽"인 척 그 전략을 훔쳐 쓰면 돼요. 아무 데나 둔 돌 하나는 **방해가 되지 않으니까요**(돌이 더 있어서 손해 보는 일이 없다). 그러면 두 쪽 다 반드시 이긴다는 모순이 생기니, 나중에 두는 쪽의 필승 전략은 없어요. 즉 완벽하게 두면 먼저 두는 쪽은 최소한 비겨요.' },
          { type: 'p', text: '이 논증의 핵심은 "돌이 하나 더 있어도 손해가 없다"예요. 3층 오목에서는 이게 성립하지 않아요.' },
          { type: 'list', items: [
            '**정확히 다섯.** 여섯 개 이상 이어지면 이기지 못해요. 덤으로 둔 돌 하나가 다섯을 여섯으로 만들어 승리를 망칠 수 있어요.',
            '**돌이 한정돼 있어요.** 한 사람에 25개라, 아무 데나 쓴 돌 하나는 나중에 놓을 수 있는 돌 하나를 깎아요.',
            '**옮기면 드러나요.** 맨 윗돌을 옮기면 그 아래 돌이 다시 줄에 들어와요. 내 수가 상대의 줄을 완성시키면 상대가 이겨요.',
          ] },
          { type: 'p', text: '그래서 3층 오목에서는 이론만으로 "선수가 최소한 비긴다"를 말할 수 없어요. 오목 15×15 자유 규칙은 1994년 빅토르 알리스가 컴퓨터 탐색으로 선수 필승을 보였지만, 3층 오목의 완벽한 결과는 아무도 몰라요. 그래서 실제로 둬 봤어요.' },
        ],
      },
      {
        id: 'selfplay',
        title: '같은 수준끼리 두면, 강할수록 선수가 웃는다',
        blocks: [
          { type: 'p', text: `PUZZLTHINK 3층 오목의 AI를 같은 수준끼리 맞붙였어요. 보통 AI(한 수 앞의 승리·패배를 보고 나머지는 점수에 약간의 무작위를 섞음)끼리 ${NORMAL.rounds}판, 어려움 AI(상대의 최선 응수까지 두 수를 읽음)끼리 ${HARD.rounds}판, 선후는 번갈아 바꿨어요.` },
          { type: 'figure', node: selfChart('ko') },
          { type: 'p', text: `보통 AI끼리는 선수가 ${pct(NORMAL.firstShare)}를 이겼어요(신뢰구간 ${NORMAL.ci[0]}–${NORMAL.ci[1]}%). 조금 유리한 정도예요. 그런데 어려움 AI끼리는 **${pct(HARD.firstShare)}**로 크게 올라가요. 신뢰구간(${HARD.ci[0]}–${HARD.ci[1]}%)이 50%와 한참 떨어져 있으니 우연으로 보기 어려워요. 판 길이 중앙값은 보통 ${NORMAL.medianPly}수, 어려움 ${HARD.medianPly}수였어요. (12/20 승리 규칙을 방송대로 고친 뒤, 이어진 3층 셋이면 이기는 규칙으로 다시 둔 결과예요.)` },
          { type: 'p', text: '해석은 이래요. 실수가 많은 수준에서는 먼저 둔 한 수의 이득이 실수에 묻혀요. 수준이 올라 실수가 줄면, 남는 차이는 **한 수 먼저**라는 것뿐이고 그게 승패로 드러나요. 오목에서 고수끼리 둘수록 흑의 이점을 줄이는 규칙(렌주의 금수 같은)이 필요해진 것과 같은 흐름이에요. 이 결과는 AI 대 AI라 사람끼리의 비율은 다를 수 있어요.' },
          { type: 'callout', tone: 'tip', title: '그래서 규칙이 이렇게 생겼어요', text: '3층 오목은 3판 2선승이고, **지난 판에서 진 사람이 선후를 골라요.** 선수가 유리하다면 진 쪽에게 그 몫을 주는 셈이라 승부가 한쪽으로 쏠리지 않아요. 첫 배치 1-2-2-1(선 1개, 후 2개, 선 2개, 후 1개)도 같은 목적이에요. 첫 돌의 이점을 뒤의 두 개로 갚는 방식은 육목(Connect6)의 "처음만 하나, 이후 둘씩"과 같은 생각이에요.' },
        ],
      },
      {
        id: 'advice',
        title: '실전에 쓰는 법',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**중앙 일곱 칸을 다투세요.** 정중앙과 이웃 여섯 칸은 창이 ${TSO_GT.centre}개씩 지나요. 테두리 칸의 네 배 안팎이에요. 첫 배치에서 정중앙은 못 쓰니 그 이웃이 첫 목표예요.`,
            '**막을 때는 남은 칸을 세세요.** 두 칸 남은 줄 하나는 네 칸 남은 줄 넷과 위험도가 같아요. 여러 줄이 겹치는 칸을 막으면 한 수로 여러 위험을 줄여요.',
            '**덮기는 막기이자 공격이에요.** 상대 돌 위에 쌓으면 그 돌은 줄에서 빠져요. 하지만 내 돌을 옮기면 아래가 드러나니, 옮기기 전에 아래에 누구 돌이 있는지 꼭 보세요.',
            '**여섯을 조심하세요.** 다섯이 넘으면 이기지 못해요. 상대가 다섯을 만들려는 줄 끝에 상대 돌이 이미 있다면 그 줄은 막지 않아도 될 수 있어요.',
          ] },
          { type: 'p', text: '규칙과 수순은 [3층 오목 공략](/three-story-omok/guide)에 더 자세히 있어요.' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/three-story-lines.ts. 결과는 src/content/game-theory/data/three-story-lines.ts로 저장돼요. 다시 돌리려면 npx tsx scripts/game-theory/three-story-lines.ts --ts src/content/game-theory/data/three-story-lines.ts(몇 분).',
            '창의 수는 판의 모양에서 셌어요. 네모판은 가로·세로·대각선 둘, 정육면체는 13방향, 3층 오목은 게임 엔진(src/lib/threeStoryOmok.ts)의 세 축이에요. "완벽하게 두면" 열은 알려진 결과예요(오목은 자유 규칙 기준).',
            '자체 대국은 게임의 AI(src/lib/threeStoryOmokAi.ts)를 같은 수준끼리, 한 판씩, 선후를 번갈아 두게 했어요. 160수 제한에 걸린 판은 무승부로 빼고, 비율의 95% 신뢰구간은 윌슨 구간이에요. 사람의 기록은 쓰지 않았어요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Paul Erdős, John L. Selfridge, "On a combinatorial game", Journal of Combinatorial Theory, Series A 14, 298–301, 1973' },
      { title: 'Oren Patashnik, "Qubic: 4×4×4 Tic-Tac-Toe", Mathematics Magazine 53(4), 202–216, 1980', note: '4×4×4 입체 틱택토의 선수 필승' },
      { title: 'L. Victor Allis, "Searching for Solutions in Games and Artificial Intelligence", PhD thesis, University of Limburg, 1994', note: '자유 오목 15×15의 선수 필승' },
      { title: 'Wikipedia, "Strategy-stealing argument"', url: 'https://en.wikipedia.org/wiki/Strategy-stealing_argument' },
    ],
  },
  en: {
    meta: {
      title: 'The lines of Three-Story Omok — 141 windows of five and the first player’s share | Game theory in our puzzles',
      description: `The 91-point Three-Story Omok board holds ${B.tso.sets} five-in-a-row windows. We compare window counts and Erdős–Selfridge sums with 15×15 gomoku (${B.gomoku15.sets}), tic-tac-toe and 3D tic-tac-toe, show why the classic "the first player cannot lose" argument breaks here, and play ${NORMAL.rounds + HARD.rounds} same-level AI rounds to measure the first player’s share.`,
      keywords: ['Three-Story Omok', 'Three-Story Omok strategy', 'gomoku first player advantage', 'strategy-stealing argument', 'Erdős–Selfridge', 'tic-tac-toe game theory', 'k-in-a-row', 'game theory'],
    },
    title: 'The lines of Three-Story Omok',
    lead: 'How many five-in-a-row windows there are, where they crowd, and how much the first move is worth.',
    intro: [
      '[Three-Story Omok](/three-story-omok) brings the day-3 death match of the Korean show *The Bloody Game X* to PUZZLTHINK. On a hexagonal board of 91 points on a triangular grid you place a new stone or move one of yours to a neighbouring point, **stacking it on another stone** (up to three levels). Make **exactly five** of your top stones in a line, seen from above, and you win; five stones on the third level, or the third level of three touching points, also win.',
      'Gomoku and tic-tac-toe belong to the big family of "k in a row" games, a long-standing topic of game theory. This article measures the Three-Story Omok board with those tools: how many lines it has, where they crowd, and whether the first player really has the edge.',
    ],
    summary: `The Three-Story Omok board holds only ${B.tso.sets} windows of five (a quarter of 15×15 gomoku), crowded in the middle. Stacking and the exactly-five rule break the strategy-stealing argument that "the first player cannot lose", yet in same-level AI self-play the first player wins more as play gets stronger (normal ${pct(NORMAL.firstShare)} → hard ${pct(HARD.firstShare)}).`,
    sections: [
      {
        id: 'windows',
        title: 'How many lines of five are on the board?',
        blocks: [
          { type: 'p', text: `In a "k in a row" game you win by filling one **window**: a run of k points in a line. The Three-Story Omok board is a triangular grid with three line directions, and ${LINES} of its lines are at least five long (lengths 6 to 11). A line of length L holds L−4 windows of five, **${B.tso.sets}** in all.` },
          { type: 'table', caption: 'Windows in "k in a row" games', head: ['Board', 'Points', 'Windows (winning lines)', 'Windows per point', 'Erdős–Selfridge sum', 'With perfect play'], rows: boardRows('en') },
          { type: 'p', text: `15×15 gomoku has ${B.gomoku15.sets} windows, ${B.gomoku15.perCell.toFixed(1)} through an average point. Three-Story Omok has ${B.tso.sets}, ${B.tso.perCell.toFixed(1)} per point. With three line directions instead of four and a smaller board, **there are far fewer ways to win than in gomoku**. Stacking and moving make up for it: with fewer lines, players fight over the same ones for longer.` },
          { type: 'callout', tone: 'note', title: 'The Erdős–Selfridge sum', text: `In 1973 Erdős and Selfridge proved that in a game where one side tries to complete a line and the other only blocks (a Maker–Breaker game), if the sum of 2^(−window size) over all windows is below 1/2, **the blocker can always stop every line**. All five boards above are far past 1/2, so the theorem guarantees no block. Read the sum as how dense the lines are: Three-Story Omok (${B.tso.es.toFixed(2)}) is a quarter of gomoku (${B.gomoku15.es.toFixed(2)}).` },
          { type: 'p', text: 'The blocker’s strategy in that proof works in practice too. Give every live window a danger of 2^(−points still needed), so fewer missing points means more danger, and block the point with the largest total. A window two short is four times as dangerous as one four short.' },
        ],
      },
      {
        id: 'centre',
        title: 'The lines crowd the centre',
        blocks: [
          { type: 'figure', node: <TsoWindowsFigure label="Windows of five through each of the 91 points: 15 at the centre and its six neighbours, 3–4 on the rim" line={CENTRE_LINE} max={380} />, caption: 'Each point shows how many windows of five pass through it; darker means more. The blue rings mark one window through the centre.' },
          { type: 'table', caption: 'Distance from the centre and windows through a point', head: ['Position', 'Points', 'Windows through it'], rows: ringRows('en') },
          { type: 'p', text: `The centre and its six neighbours each lie on ${TSO_GT.centre} windows; rim points on 3 or 4, four to five times fewer. This is what the gomoku instinct "the centre is good" looks like in numbers. It is also why the Three-Story Omok opening **forbids the centre point and any point next to your own stone**: nobody takes the most valuable point with the first stone, and nobody starts with a clump of their own stones.` },
          { type: 'p', text: `The game has two more ways to win besides lines. Five of your stones on the third level win, and so do three third-level stones joined through neighbouring points (a line, a bend or a triangle). Still, same-level AI rounds nearly all ended with five in a row (${NORMAL.ends.five} of ${NORMAL.decided} at normal, ${HARD.ends.five} of ${HARD.decided} at hard). Building a third level needs three stones on one point, which is slow.` },
        ],
      },
      {
        id: 'stealing',
        title: 'Why "the first player cannot lose" breaks here',
        blocks: [
          { type: 'p', text: 'Games like tic-tac-toe and gomoku have the famous **strategy-stealing argument**. Suppose the second player had a winning strategy. The first player could then place a stone anywhere and from then on pretend to be second, stealing that strategy. The extra stone **never hurts** (having more stones is never a loss). Both players would then be sure to win, a contradiction, so the second player has no winning strategy: with perfect play the first player at least draws.' },
          { type: 'p', text: 'The key is "an extra stone never hurts". In Three-Story Omok it fails.' },
          { type: 'list', items: [
            '**Exactly five.** Six or more in a row does not win. A spare stone can turn five into six and spoil the win.',
            '**Stones run out.** Each player has 25, so a stone spent anywhere is one fewer to place later.',
            '**Moving uncovers.** Move a top stone and the stone under it is back in its lines. If your move completes the opponent’s line, they win.',
          ] },
          { type: 'p', text: 'So theory alone cannot say the first player at least draws. Victor Allis showed in 1994 by computer search that free-style 15×15 gomoku is a first-player win, but nobody knows the perfect-play result of Three-Story Omok. So we played it.' },
        ],
      },
      {
        id: 'selfplay',
        title: 'Same level against itself: the stronger, the bigger the first-player edge',
        blocks: [
          { type: 'p', text: `We set PUZZLTHINK’s Three-Story Omok AI against itself at one level: ${NORMAL.rounds} rounds of the normal AI (it sees wins and losses one move ahead and adds a little randomness to its scores) and ${HARD.rounds} of the hard AI (it reads two moves, including the opponent’s best reply), alternating who went first.` },
          { type: 'figure', node: selfChart('en') },
          { type: 'p', text: `Normal against normal, the first player won ${pct(NORMAL.firstShare)} (interval ${NORMAL.ci[0]}–${NORMAL.ci[1]}%): a small edge. Hard against hard it rose to **${pct(HARD.firstShare)}**. That interval (${HARD.ci[0]}–${HARD.ci[1]}%) is far from 50%, so it is hard to call luck. Median round length was ${NORMAL.medianPly} moves at normal and ${HARD.medianPly} at hard. (Re-run on 12/20 after the win rule was fixed to match the show: any three joined third-level stones win.)` },
          { type: 'p', text: 'Our reading: at a level full of mistakes, the gain of moving first drowns in errors. As mistakes fade, the one difference left is **one move ahead**, and it shows in the results. It is the same story as gomoku, where stronger play called for rules that trim Black’s edge (like renju’s forbidden moves). These are AI-versus-AI numbers; between people the share may differ.' },
          { type: 'callout', tone: 'tip', title: 'Why the rules look like this', text: 'Three-Story Omok is best of three, and **the loser of the previous round chooses who goes first**. If moving first is an edge, it goes to the player who is behind, so a match does not run away. The 1-2-2-1 opening (first 1, second 2, first 2, second 1) serves the same goal: paying back the first stone with two, the same idea as Connect6’s "one stone first, then two each".' },
        ],
      },
      {
        id: 'advice',
        title: 'Using it in play',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**Fight for the middle seven.** The centre and its six neighbours each lie on ${TSO_GT.centre} windows, about four times a rim point. The opening bans the centre, so its neighbours are the first target.`,
            '**When blocking, count what is missing.** One line two short is as dangerous as four lines four short. Block a point where several lines meet and one move removes several dangers.',
            '**Covering blocks and attacks.** Stack on an opponent’s stone and it leaves its lines. But moving your own stone uncovers what is under it, so look before you move.',
            '**Beware of six.** More than five does not win. If the opponent already has a stone at the end of the line they are building, that line may not need blocking.',
          ] },
          { type: 'p', text: 'Rules and openings are covered in more depth in the [Three-Story Omok guide](/three-story-omok/guide).' },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/three-story-lines.ts, writing src/content/game-theory/data/three-story-lines.ts. Rerun with npx tsx scripts/game-theory/three-story-lines.ts --ts src/content/game-theory/data/three-story-lines.ts (a few minutes).',
            'Window counts come from board geometry: rows, columns and both diagonals on square boards, 13 directions in cubes, and the three axes of the game engine (src/lib/threeStoryOmok.ts) for Three-Story Omok. The "perfect play" column gives known results (gomoku: free-style).',
            'Self-play uses the game’s AI (src/lib/threeStoryOmokAi.ts) at one level against itself, single rounds, alternating the first player. Rounds that hit the 160-move limit are drawn and left out; 95% intervals are Wilson intervals. No player records are used.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Paul Erdős, John L. Selfridge, "On a combinatorial game", Journal of Combinatorial Theory, Series A 14, 298–301, 1973' },
      { title: 'Oren Patashnik, "Qubic: 4×4×4 Tic-Tac-Toe", Mathematics Magazine 53(4), 202–216, 1980', note: 'first-player win for 4×4×4 tic-tac-toe' },
      { title: 'L. Victor Allis, "Searching for Solutions in Games and Artificial Intelligence", PhD thesis, University of Limburg, 1994', note: 'first-player win for free-style 15×15 gomoku' },
      { title: 'Wikipedia, "Strategy-stealing argument"', url: 'https://en.wikipedia.org/wiki/Strategy-stealing_argument' },
    ],
  },
};

export default article;
