// 고수들의 비법: 심심한 판다95님의 슬리더링크 (11×11 점). Numbers come from ./data/ranker-columns.ts (aggregates of the
// player's own clears, 2026-12-20) plus the weekly ✕ count. The player has no clears on a finished-season or practice
// board, so pattern diagrams stand in for a replay. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import { D, FIG, HOW_READ, SB, boards, drop, mmss, phaseChart, r0, sources } from './ranker-shared';
import { type Loc, closing, keySection, phaseSection, versus, weekly } from './masters-kit';

const P = D.slither['simsimhan-panda95'];
const W = P.weeks;
const X_WEEKS = [85, 62, 43, 44]; // median ✕ per clear, the same weeks as P.weeks

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const t0 = mmss(W[0][1], loc), t1 = mmss(W[W.length - 1][1], loc);
  return {
    meta: {
      title: ko ? '심심한 판다95님의 슬리더링크 공략법 — 0부터 지우고, 공짜 패턴을 먼저, 같은 박자로 | 고수들의 비법' : "심심한 판다95's Slitherlink playbook: clear the 0s, free patterns first, one steady beat | Masters' secrets",
      description: ko
        ? `슬리더링크 순위 4위 심심한 판다95님의 클리어 ${P.clears}판 분석. 4주 만에 ${t0} → ${t1}. 0 옆 ✕로 시작하기, 공짜 패턴 먼저 끝내기, 한 판에 두 번도 안 멈추는 박자를 따라 해 보세요.`
        : `${P.clears} Slitherlink clears by the #4 player: ${t0} → ${t1} in four weeks. Open with ✕ beside a 0, finish the free patterns first, and a beat that stops less than twice a board.`,
      keywords: ko ? ['슬리더링크 공략', '슬리더링크 잘하는 법', '슬리더링크 빨리 푸는 법', '슬리더링크 0 3 패턴', '심심한 판다95', '고수들의 비법'] : ['Slitherlink strategy', 'how to solve Slitherlink fast', 'Slitherlink patterns', 'PUZZLTHINK'],
    },
    title: ko ? '심심한 판다95님의 슬리더링크 공략법' : "심심한 판다95's Slitherlink playbook",
    lead: ko ? '0부터 지우고, 공짜 패턴을 먼저 끝내고, 같은 박자로 끝까지.' : 'Clear the 0s, finish the free patterns, then one beat to the end.',
    intro: ko ? [
      `심심한 판다95님은 슬리더링크 순위 **4위**예요. 11×11 점 판 클리어 ${P.clears}판의 중앙값은 ${mmss(P.med11, 'ko')}이고, 가장 빠른 판은 ${mmss(P.best11, 'ko')}예요.`,
      `눈에 띄는 숫자가 둘 있어요. 한 판에 5초 넘게 멈추는 횟수가 평균 **${P.pausesPerRun}번**이에요(다른 플레이어 ${SB.pausesPerRun}번). 그리고 4주 동안 주별 중앙값이 **${t0}에서 ${t1}**로 ${drop(W[0][1], W[W.length - 1][1])}% 줄었어요. 멈추지 않는 비결과 빨라진 과정을 KEY 셋으로 정리했어요.`,
    ] : [
      `심심한 판다95 is **#4** on the Slitherlink ranking. Their ${P.clears} clears on 11×11-dot boards have a median of ${mmss(P.med11, 'en')}; their best is ${mmss(P.best11, 'en')}.`,
      `Two numbers stand out. They pause over 5 s just **${P.pausesPerRun} times** per board on average (others ${SB.pausesPerRun}). And over four weeks their weekly median fell from **${t0} to ${t1}**, ${drop(W[0][1], W[W.length - 1][1])}% less. Three KEYs explain how.`,
    ],
    summary: ko ? `4위. 4주 만에 ${t0} → ${t1}. 0 옆 ✕로 시작, 공짜 패턴 먼저, 한 판 멈춤 ${P.pausesPerRun}번.` : `#4: ${t0} → ${t1} in four weeks. Open beside a 0, free patterns first, ${P.pausesPerRun} pauses a board.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '한 판에 5초 넘게 멈춘 횟수' : 'Pauses over 5 s per board', me: String(P.pausesPerRun), all: String(SB.pausesPerRun) },
            { label: ko ? '첫 수까지 걸린 시간' : 'Time to the first move', me: `${P.firstMoveS}${ko ? '초' : ' s'}`, all: `${SB.firstMoveS}${ko ? '초' : ' s'}` },
            { label: ko ? '첫 수가 0 옆인 판' : 'Boards opened beside a 0', me: `${r0(P.openTouch0)}%`, all: `${r0(SB.openTouch0)}%` },
            { label: ko ? '공짜 패턴을 다 끝낸 뒤 어려운 수로 간 판' : 'All free patterns done before any hard move', me: `${r0(P.staticAllBeforeHardPct)}%`, all: `${r0(SB.staticAllBeforeHardPct)}%` },
          ], ko ? ['판다95님', '다른 플레이어'] : ['this player', 'others']) },
          HOW_READ[loc],
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-zero', title: '0 옆의 ✕로 시작해요', lead: '판을 열면 0을 찾고, 그 둘레에 ✕부터.',
        explain: [
          '0은 둘레 네 변이 모두 선이 아니라는 뜻이에요. 생각할 게 하나도 없는 가장 싼 수예요. 0 둘레에 ✕를 치면 옆 숫자들의 남은 변이 줄어서 다음 수가 따라 나와요. 0 옆에 3이 있으면 그 3의 나머지 세 변은 선이에요.',
          '판다95님은 거의 모든 판을 이렇게 열어요. 첫 수가 빠른 것도 그래서예요. 무엇을 할지 고민할 필요가 없으니까요.',
        ],
        evidence: `첫 수가 0과 닿은 판이 **${r0(P.openTouch0)}%**(다른 플레이어 ${r0(SB.openTouch0)}%), 첫 수가 ✕인 판이 ${r0(P.openX)}%(${r0(SB.openX)}%)예요. 첫 수까지 걸린 시간은 ${P.firstMoveS}초로 다른 플레이어(${SB.firstMoveS}초)의 절반쯤이에요. 판의 첫 5분의 1 동안 수의 ${r0(P.xBySlice[0])}%가 ✕예요.`,
        figure: boards([[FIG.zero('0 둘레'), '0: 네 변이 모두 ✕'], [FIG.threeZero('0 옆의 3'), '0 옆 3: 나머지 세 변이 선'], [FIG.corner3('구석의 3'), '구석 3: 바깥 두 변이 선']]),
        caption: '0과 3이 만드는 공짜 패턴',
        drill: ['판을 열면 0을 모두 찾아 둘레에 ✕를 쳐요. 다른 건 보지 않아요.', '그다음 0 옆의 3, 구석의 3을 선으로 그어요.', '이 두 단계가 끝날 때까지 선을 길게 잇지 않아요.'],
        mistake: '3끼리 붙은 곳이나 긴 선부터 잇는 것. 0의 ✕가 먼저 있으면 그 선들이 훨씬 쉽게 정해져요.',
      } : {
        id: 'key-zero', title: 'Open with ✕ beside the 0s', lead: 'When a board opens, find the 0s and cross their sides first.',
        explain: [
          'A 0 means none of its four sides is a line: the cheapest move there is, no thought needed. Crossing them cuts the open sides of the neighbouring numbers, so the next moves follow. A 3 beside a 0 has its other three sides as lines.',
          '판다95 opens almost every board this way, which is why the first move is so quick: there is nothing to decide.',
        ],
        evidence: `**${r0(P.openTouch0)}%** of their boards open with a move touching a 0 (others ${r0(SB.openTouch0)}%), and ${r0(P.openX)}% open with a ✕ (others ${r0(SB.openX)}%). The first move comes at ${P.firstMoveS} s, about half the others' ${SB.firstMoveS} s. In the first fifth of a board, ${r0(P.xBySlice[0])}% of moves are ✕.`,
        figure: boards([[FIG.zero('Around a 0'), '0: all four sides ✕'], [FIG.threeZero('A 3 beside a 0'), '3 beside a 0: its other three sides are lines'], [FIG.corner3('A 3 in the corner'), 'Corner 3: its two outer sides are lines']]),
        caption: 'Free patterns from 0s and 3s',
        drill: ['When the board opens, cross around every 0. Look at nothing else.', 'Then draw the lines of 3s beside 0s and 3s in corners.', 'Don\'t extend long lines until both steps are done.'],
        mistake: 'Starting with adjacent 3s or long lines. With the 0s crossed first, those lines settle far more easily.',
      }),
      keySection(loc, 2, ko ? {
        id: 'key-free', title: '공짜 패턴을 먼저 다 끝내요', lead: '어려운 수는 쉬운 수가 하나도 안 남았을 때.',
        explain: [
          '공짜 패턴(0, 나란한 3, 대각선 3, 구석 3)은 숫자만 보고 아는 수예요. 판다95님은 판 어디에 있든 이걸 먼저 모두 끝내고, 그다음에 연쇄처럼 몇 단계를 따져야 하는 수로 넘어가요.',
          '이렇게 하면 어려운 수를 따질 때 판에 이미 많은 정보가 있어서 덜 어려워요. 반대로 쉬운 수가 남은 채로 어려운 수를 붙잡으면 시간이 오래 걸려요.',
        ],
        evidence: `공짜 패턴을 모두 끝낸 뒤에야 어려운 수(연쇄·그 이상)를 처음 둔 판이 **${r0(P.staticAllBeforeHardPct)}%**예요. 다른 플레이어는 ${r0(SB.staticAllBeforeHardPct)}%예요. 판의 첫 5분의 1에서 수의 ${r0(P.slices[0][0])}%가 공짜 패턴이에요(다른 플레이어 ${r0(SB.slices[0][0])}%).`,
        figure: phaseChart(P, loc, '첫 토막(파랑)이 거의 공짜 패턴이고, 뒤로 갈수록 숫자 세기·점 규칙·연쇄가 늘어요.'),
        drill: ['0을 다 처리하면 판을 한 번 훑으며 나란한 3, 대각선 3, 구석 3을 찾아요.', '그것까지 끝나기 전에는 선 끝을 이어 가지 않아요.', '공짜 패턴이 다 끝났다면 그때부터 숫자의 남은 변 세기로 넘어가요.'],
        mistake: '처음 눈에 띈 선을 따라 판 끝까지 이어 가는 것. 공짜 패턴이 남아 있으면 그 선이 막다른 길이 되기 쉬워요.',
      } : {
        id: 'key-free', title: 'Finish every free pattern first', lead: 'Hard moves wait until no easy one is left.',
        explain: [
          'Free patterns (0s, adjacent 3s, diagonal 3s, corner 3s) are known from the numbers alone. 판다95 clears all of them, wherever they are, before moving to moves like chains that take several steps.',
          'By then the board already holds a lot of information, so the hard moves are less hard. Grab a hard move with easy ones still waiting and it takes much longer.',
        ],
        evidence: `On **${r0(P.staticAllBeforeHardPct)}%** of boards they finish every free pattern before their first hard move (chains or beyond); others do it on ${r0(SB.staticAllBeforeHardPct)}%. In the first fifth of a board ${r0(P.slices[0][0])}% of moves are free patterns (others ${r0(SB.slices[0][0])}%).`,
        figure: phaseChart(P, loc, 'The first fifth (blue) is almost all free patterns; counting, dot rules and chains grow later.'),
        drill: ['After the 0s, scan the board once for adjacent 3s, diagonal 3s and corner 3s.', 'Don\'t extend any line end until that is done.', 'With the free patterns finished, move on to counting each number\'s open sides.'],
        mistake: 'Following the first line you see to the edge of the board. With free patterns left, that line easily becomes a dead end.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-beat', title: '같은 박자로, 멈추지 않고', lead: '빨리 몰아치지도, 오래 멈추지도 않아요.',
        explain: [
          '빠른 사람은 수를 몰아서 두고 가끔 오래 멈추는 경우가 많아요. 판다95님은 달라요. 몰아치는 수는 오히려 적고, 거의 같은 간격으로 한 수씩 둬요. 그 대신 멈추지 않아요.',
          'KEY 1·2 덕분에 다음 수가 늘 보이는 상태라서 가능한 박자예요(짐작이에요).',
        ],
        evidence: `5초 넘게 멈춘 횟수는 한 판 평균 **${P.pausesPerRun}번**(다른 플레이어 ${SB.pausesPerRun}번)이에요. 수 사이 간격 중앙값은 ${P.medGapS}초(${SB.medGapS}초), 0.4초 안에 몰아 둔 수는 ${r0(P.burstSharePct)}%로 다른 플레이어(${r0(SB.burstSharePct)}%)보다 오히려 적어요. 정답에 없는 선은 한 판 평균 ${r0(P.wrongLinesPerRun)}개(${r0(SB.wrongLinesPerRun)}개)예요.`,
        drill: ['메트로놈처럼 1초에 한 수 정도의 속도로 풀어 보세요. 빨리 두려고 하지 않아요.', '5초 넘게 멈췄다면 공짜 패턴을 놓친 곳이 있는지 훑어요.', '한 판이 끝나면 멈춘 곳만 떠올려요. 거기가 다음에 익힐 패턴이에요.'],
        mistake: `빠르게 몰아 두다가 틀린 선을 긋고, 지우느라 멈추는 것. 판다95님은 지운 횟수도 한 판 평균 ${r0(P.erasesPerRun)}번으로 다른 플레이어(${r0(SB.erasesPerRun)}번)보다 적어요.`,
      } : {
        id: 'key-beat', title: 'One beat, no stopping', lead: 'Neither bursts nor long pauses.',
        explain: [
          'Fast players often play in bursts and stop for long stretches. 판다95 is different: fewer bursts than average, one move at a nearly even interval, and almost no stopping.',
          'KEYs 1 and 2 keep the next move in view, which makes that beat possible (an inference).',
        ],
        evidence: `They pause over 5 s **${P.pausesPerRun} times** per board (others ${SB.pausesPerRun}). Median gap ${P.medGapS} s (others ${SB.medGapS} s); only ${r0(P.burstSharePct)}% of moves come in bursts under 0.4 s, fewer than others (${r0(SB.burstSharePct)}%). Lines not in the answer: ${r0(P.wrongLinesPerRun)} per board (others ${r0(SB.wrongLinesPerRun)}).`,
        drill: ['Solve at about one move a second, like a metronome. Don\'t rush.', 'If you stop for over 5 s, scan for a free pattern you missed.', 'After the board, recall only where you stopped: that is the pattern to learn next.'],
        mistake: `Bursting ahead, drawing a wrong line and stopping to erase it. 판다95 also erases less: ${r0(P.erasesPerRun)} times per board vs ${r0(SB.erasesPerRun)}.`,
      }),
      phaseSection('phases', ko ? '시작·퍼뜨리기·마무리' : 'Start, spread, finish', ko ? '판다95님의 한 판을 세 구간으로 나누면 이래요.' : 'One board in three parts.', ko ? [
        { name: '시작 — 0과 3', text: [`첫 수 ${P.firstMoveS}초, 0 둘레의 ✕부터(KEY 1). 판의 첫 5분의 1은 거의 공짜 패턴과 ✕예요.`] },
        { name: '퍼뜨리기 — 숫자 세기와 점 규칙', text: ['공짜 패턴이 끝나면 숫자의 남은 변을 세고, 두 선이 만난 점의 나머지 변을 ✕로 막아요. 이 구간 내내 같은 박자예요(KEY 3).'] },
        { name: '마무리 — 연쇄와 고리 닫기', text: ['마지막 5분의 1에서 연쇄와 "그 이상" 수가 늘어요. 이미 판 대부분이 정해져 있어서 따질 게 적어요(KEY 2).'] },
      ] : [
        { name: 'Start: 0s and 3s', text: [`First move at ${P.firstMoveS} s, crosses around the 0s first (KEY 1). The first fifth is almost all free patterns and ✕.`] },
        { name: 'Spread: counting and dot rules', text: ['With free patterns done, count each number\'s open sides and cross the spare edges where two lines meet. The beat stays even throughout (KEY 3).'] },
        { name: 'Finish: chains and closing the loop', text: ['Chains and "beyond" moves grow in the last fifth, when most of the board is settled and little is left to weigh (KEY 2).'] },
      ]),
      {
        id: 'growth',
        title: ko ? '4주 동안의 변화' : 'Four weeks of growth',
        lead: ko ? '시간도, ✕ 개수도 함께 줄었어요.' : 'Time and ✕ count fell together.',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '판다95님의 주별 풀이 시간 (11×11 점, 중앙값, 분)' : "판다95's solve time by week (11×11 dots, median, minutes)", W.map((w) => w[1]), { decimals: 1, x: ko ? '5판 이상 푼 주만, 처음부터 차례로' : 'weeks with 5+ clears, in order' }) },
          { type: 'figure', node: weekly(loc, ko ? '판다95님의 주별 ✕ 개수 (한 판 중앙값)' : "판다95's ✕ per board by week (median)", X_WEEKS, { series: ko ? '✕ 개수' : '✕ count', x: ko ? '같은 주들' : 'the same weeks' }) },
          { type: 'p', text: ko ? `처음 20판의 평균은 ${mmss(P.first20, 'ko')}, 마지막 20판은 ${mmss(P.last20, 'ko')}예요. 같은 기간 ✕ 개수는 ${X_WEEKS[0]}개에서 ${X_WEEKS[3]}개로 절반이 됐어요. 0 둘레처럼 꼭 필요한 ✕만 남기고, 선이 정해지면 저절로 비는 변에는 ✕를 덜 치게 된 것으로 보여요(짐작이에요).` : `The first 20 clears averaged ${mmss(P.first20, 'en')}, the last 20 ${mmss(P.last20, 'en')}. Over the same weeks the ✕ count halved, from ${X_WEEKS[0]} to ${X_WEEKS[3]}. It looks like they kept the ✕ that matter (around 0s) and stopped crossing edges that the lines leave empty anyway (an inference).` },
        ],
      },
      closing(loc, {
        slug: 'ranker-simsimhan-panda95',
        key: ko ? '0 둘레의 ✕가 판 전체의 첫 단추예요.' : 'The crosses around the 0s are the first button of the whole board.',
        why: ko ? `판다95님은 ${r0(P.openTouch0)}%의 판을 0 옆에서 시작해요. 첫 수가 빠르고, 공짜 패턴이 이어지고, 그래서 멈출 일이 없어요.` : `판다95 opens ${r0(P.openTouch0)}% of boards beside a 0. The first move is quick, free patterns follow, and so there is nothing to stop for.`,
        games: [
          { href: '/slitherlink', label: ko ? '슬리더링크 하러 가기' : 'Play Slitherlink' },
          { href: '/slitherlink/guide', label: ko ? '슬리더링크 공략' : 'Slitherlink guide', sub: ko ? '0·3 패턴, 점 규칙, 연쇄' : '0 and 3 patterns, dot rules, chains' },
        ],
        related: ['ranker-guat', 'ranker-geobuktokki'],
      }),
    ],
    sources: sources(loc, 'slither'),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-simsimhan-panda95',
  category: 'players',
  games: ['slitherlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
