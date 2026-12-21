// 고수들의 비법: DD님의 안개 슬리더 공략법. Numbers are aggregates of the player's own fog runs (2026-12-21): this week's
// 지역대전 season (61 clears) against every other player's runs in the same season (no names), plus the 맵 and practice
// runs. The two 결정적 장면 come from a practice board (10×10 어려움), shown only as 5×5 crops: region boards are still in
// play this week and are never drawn. Each moment was checked with the fog generator's own rules (scripts/fog-slither/
// engine.ts: dot degree, numbers, no early loop, one-step what-if) and by counting every loop on a 4×4 board; each drill
// has exactly one answer by the same count. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import { PairedBars } from '@/components/devlog/figures';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { DD_CORNER, DD_DIAGONAL, DD_DRILL_CORNER, DD_DRILL_DIAGONAL } from './data/replays/dd-fog';
import { type Loc, closing, momentSection, versus } from './masters-kit';

const TAKEN = '2026-12-21';

// ── This week's 지역대전 (every fog board of the season so far). "others" = every other player's runs, no names.
const RW = {
  runs: 67, clears: 61, fails: 6, nextMost: 27, // clears: DD vs the player with the next most
  othersClears: 167, othersFails: 213,
  avgS: 98.8, fastest8: 60.2,
  med8: 83.6, med8Others: 151.2, nextBest8: 120.8, // 8×8 median clear time (s); next-best player with 5+ clears
  sizes: [['9×9', 105.0, 179.4], ['10×10', 134.6, 238.4], ['11×11', 168.3, 305.1]] as [string, number, number][],
  clears8: 41, others8: 111, othersPlayers8: 16,
};
// ── One 8×8 clear, median or average per board
const B8 = {
  first: 2.0, firstOthers: 2.8, firstOnZero: 29, firstOnThree: 10,
  moves: 106, crosses: 44, crossesOthers: 42, crossPct: 41, crossPctOthers: 40,
  crossEarly: 56, crossLate: 23, linesAtEnd: 11, crossLifts: 56, lineLifts: 53,
  blind: 5.9, blindLines: 5.7, blindCertain: 94, blindGap: 0.62, blindGapOthers: 1.14,
  gap: 0.51, gapOthers: 0.88, pause3: 1.9, pause3Others: 11.6, pause5: 0.5, pause5Others: 4.0,
  certainPct: 95, certainGap: 0.5, certainGapOthers: 0.86, whatifGap: 1.06, whatifGapOthers: 2.36, restGap: 1.87, restGapOthers: 3.49,
  switchGap: 1.0, switchGapOthers: 2.3, pauseHadMove: 99, pauseMoves: 13,
  mistakes: 0.68, mistakesOthers: 1.14, flawless: 46, flawlessOthers: 25,
};
/** Share of moves by the time since the previous move (8×8 clears, %). */
const GAPS = { bins: { ko: ['0.5초 안', '0.5–1초', '1–2초', '2–5초', '5초 넘게'], en: ['under 0.5 s', '0.5–1 s', '1–2 s', '2–5 s', 'over 5 s'] }, me: [49.1, 30.1, 15.9, 4.4, 0.5], others: [21.4, 32.3, 25.2, 17.4, 3.8] };
/** DD's wrong moves by how long DD waited before the move (all region runs, % of moves in that band). */
const WRONG = { me: [0.21, 0.46, 1.19, 4.41, 21.7], others: [0.7, 1.03, 1.84, 3.79, 12.9] };
const MISS = { count: 61, lines: 49, at: 73, gapBefore: 1.7, gapAfter: 1.3, paceAfter: 0.88, paceAfterOthers: 1.49, failsClustered: 4, perMove: 0.76, perMoveOthers: 2.16 };
// ── Growth: median clear time of 8×8 boards (s)
const GROWTH = { ko: ['12/16 맵', '12/17 맵', '12/18 맵', '대전 처음 10판', '대전 마지막 10판'], en: ['12/16 maps', '12/17 maps', '12/18 maps', 'Region, first 10', 'Region, last 10'], v: [90.5, 80.7, 80.3, 94.4, 82.6], n: [50, 56, 11] };
// ── The practice board of the two moments (10×10 어려움, 12/18)
const PB = { time: '4분 5초', timeEn: '4 min 5 s', moves: 182, shown: 24, longest: 49.8, longestAt: 53.6, pauses5: 8 };

const pct = (v: number) => `${v}%`;
const s = (v: number, loc: Loc) => (loc === 'ko' ? `${v}초` : `${v} s`);
const mmss = (v: number, loc: Loc) => { const m = Math.floor(v / 60), r = Math.round(v - m * 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m} min ${r} s` : `${r} s`); };
const clock = (v: number) => { const t = Math.round(v); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

// ── 결정적 장면 boards. Crop cells: corner crop E5 = 24, D5 = 23, E4 = 19; diagonal crop B2 = 6, C3 = 12.
// Edges of a 5×5 crop: horizontals r*5+c (0–29), verticals 30 + r*6 + c. Dots r*6+c.
const fog = (d: typeof DD_CORNER | typeof DD_DIAGONAL | typeof DD_DRILL_CORNER | typeof DD_DRILL_DIAGONAL) => ({ kind: 'fog' as const, data: d });

const cornerMoment = (loc: Loc) => (
  <KeyMoment locale={loc} spec={fog(DD_CORNER)} before={-1} after={1}
    hlBefore={{ cells: [24], dots: [35], moveEdges: [28, 53] }}
    hlAfter={{ cells: [24, 23] }}
    caption={loc === 'ko'
      ? ['E5(판의 오른쪽 아래 모서리)에 2. 바로 옆 D5는 아직 안개예요. 동그라미가 모서리 꼭짓점이에요.', '4.3초 D5의 아래 변, 4.6초 E4의 오른쪽 변. 선을 긋자 D5가 안개에서 나왔어요(빈칸).']
      : ['A 2 on E5, the bottom-right corner of the board. D5 next to it is still under fog. The circle marks the corner dot.', '4.3 s: the bottom of D5; 4.6 s: the right side of E4. The line lifts the fog off D5 (a blank).']} />
);
const cornerDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={fog(DD_DRILL_CORNER)} idx={-1} hl={{ cells: [0], labels: [{ edge: 1, text: 'A' }, { edge: 0, text: 'B' }, { edge: 21, text: 'C' }] }}
      question={ko ? '새 연습 조각이에요. 왼쪽 위 모서리 A1에 2, 나머지는 안개예요. 지금 확실하게 선을 그을 수 있는 변은?' : 'A fresh practice piece: a 2 in the top-left corner (A1), everything else under fog. Which edge can you draw a line on right now?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'B1의 위 변', why: '모서리 2의 옆 칸 바깥 변이에요. A1의 위·왼쪽 변이 둘 다 선이든 둘 다 ✕든 이 변은 선이 돼요(A2의 왼쪽 변도 마찬가지). 4×4 판의 고리를 모두 세어 보면 A1이 2인 고리 2,686개 모두에서 선이에요.' },
        { label: 'B', correct: false, text: 'A1의 위 변', why: '2 자신의 바깥 변은 아직 정해지지 않아요. 선인 고리(1,546개)도 ✕인 고리(1,140개)도 있어요.' },
        { label: 'C', correct: false, text: 'A1의 오른쪽 변', why: '2의 안쪽 변도 아직 몰라요. 선인 고리 1,140개, ✕인 고리 1,546개예요.' },
      ] : [
        { label: 'A', correct: true, text: 'The top of B1', why: 'The outer edge of the cell next to the corner 2. Whether A1\'s top and left are both lines or both crosses, this edge is a line (so is the left of A2). Counting every loop on a 4×4 board, it is a line in all 2,686 loops where A1 is a 2.' },
        { label: 'B', correct: false, text: 'The top of A1', why: 'The 2\'s own outer edges are not settled yet: there are loops with a line here (1,546) and with a cross (1,140).' },
        { label: 'C', correct: false, text: 'The right side of A1', why: 'The 2\'s inner edges are open too: a line in 1,140 loops, a cross in 1,546.' },
      ]} />
  );
};

const diagonalMoment = (loc: Loc) => (
  <KeyMoment locale={loc} spec={fog(DD_DIAGONAL)} before={1} after={5}
    hlBefore={{ cells: [6, 12], dots: [14], moveEdges: [37, 6, 17, 45] }}
    hlAfter={{ cells: [6, 12] }}
    caption={loc === 'ko'
      ? ['B2와 C3의 3이 꼭짓점 하나(동그라미)로 맞닿아 있어요. 그림은 판의 위쪽 5×5를 잘라 보여요.', 'B2의 왼쪽·위 변, C3의 아래·오른쪽 변. 네 선을 0.76초 동안 그었어요.']
      : ['The 3s on B2 and C3 touch at one dot (the circle). The figure shows a 5×5 piece of the top of the board.', 'B2\'s left and top, C3\'s bottom and right: four lines in 0.76 seconds.']} />
);
const diagonalDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={fog(DD_DRILL_DIAGONAL)} idx={-1} hl={{ cells: [6, 9], labels: [{ edge: 6, text: 'A' }, { edge: 10, text: 'B' }, { edge: 5, text: 'C' }] }}
      question={ko ? '이번엔 반대 방향으로 맞닿은 두 3(C2, B3)이에요. 확실하게 선인 변은?' : 'Now two 3s touching the other way (C2 and B3). Which edge is surely a line?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'C2의 위 변', why: '두 3이 맞닿은 점은 C2의 왼쪽 아래예요. 그 점에서 먼 바깥 변이라 선이에요. C2의 오른쪽, B3의 아래·왼쪽 변도 선이에요(고리 82개 모두).' },
        { label: 'B', correct: false, text: 'C2의 아래 변', why: '맞닿은 점에 닿는 변이에요. 이쪽은 정해지지 않아요. 82개 중 41개에서만 선이에요.' },
        { label: 'C', correct: false, text: 'B2의 위 변', why: '두 3과 꼭짓점만 닿는 칸의 변이라 3만으로는 몰라요. 82개 중 21개에서 선이에요.' },
      ] : [
        { label: 'A', correct: true, text: 'The top of C2', why: 'The 3s touch at C2\'s bottom-left dot. This outer edge is far from that dot, so it is a line, like C2\'s right side and B3\'s bottom and left (all 82 loops).' },
        { label: 'B', correct: false, text: 'The bottom of C2', why: 'It touches the shared dot, and those edges stay open: a line in only 41 of 82 loops.' },
        { label: 'C', correct: false, text: 'The top of B2', why: 'B2 only touches the 3s at a corner, so the 3s say nothing about it: a line in 21 of 82 loops.' },
      ]} />
  );
};

const badges = (loc: Loc) => {
  const ko = loc === 'ko';
  const items: [string, string][] = ko
    ? [['이번 주 지역대전 안개 판', `${RW.clears}판 클리어`], ['8×8 한 판 (중앙값)', mmss(RW.med8, 'ko')], ['실수 없이 끝낸 판', pct(B8.flawless)], ['클리어율', pct(Math.round((100 * RW.clears) / RW.runs))]]
    : [['Region fog boards this week', `${RW.clears} clears`], ['One 8×8 board (median)', mmss(RW.med8, 'en')], ['Flawless clears', pct(B8.flawless)], ['Clear rate', pct(Math.round((100 * RW.clears) / RW.runs))]];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
  const heads: [string, string] = ko ? ['DD님', '다른 플레이어'] : ['DD', 'everyone else'];
  return {
    meta: {
      title: ko ? 'DD님의 안개 슬리더 공략법 — 8×8을 1분 24초에, 지역대전 61판의 비결 | 고수들의 비법' : "DD's Fog Slither playbook: 8×8 in 1:24, the habits behind 61 region clears | Masters' secrets",
      description: ko
        ? `이번 주 퍼즐띵크 지역대전 안개 슬리더를 가장 많이(${RW.clears}판), 가장 빨리 푼 DD님의 기록으로 본 공략. 첫 수를 두는 곳, ✕로 안개 걷기, 안개 속으로 선 긋기, 멈추지 않는 박자, 오래 고민한 수가 틀리는 이유, 모서리 2와 대각선 3의 결정적 장면.`
        : `How DD clears Fog Slither faster and more often than anyone in this week's region war (${RW.clears} clears): where the first move goes, crosses that lift the fog, lines into the fog, a rhythm that never stops, why long thinks go wrong, and two key moments.`,
      keywords: ko ? ['안개 슬리더 공략', '안개 슬리더 잘하는 법', '슬리더링크 모서리 2', '슬리더링크 대각선 3', '퍼즐띵크 지역대전', 'DD', '고수들의 비법'] : ['Fog Slither strategy', 'Fog Slither tips', 'slitherlink corner 2', 'slitherlink diagonal 3s', 'PUZZLTHINK region war'],
    },
    title: ko ? 'DD님의 안개 슬리더 공략법' : "DD's Fog Slither playbook",
    lead: ko ? '같은 수를, 멈추지 않고. 확실한 곳이 보이면 0.5초 안에.' : 'The same moves, without stopping: when a move is certain, play it within half a second.',
    intro: ko ? [
      `DD님은 이번 주 퍼즐띵크 지역대전에서 안개 슬리더 판을 **${RW.clears}판** 풀었어요. 두 번째로 많이 푼 플레이어가 ${RW.nextMost}판이에요. 8×8 판 한 판의 중앙값은 **${mmss(RW.med8, 'ko')}**, 같은 시즌 다른 플레이어들은 ${mmss(RW.med8Others, 'ko')}예요. 5판 넘게 푼 플레이어 가운데 두 번째로 빠른 사람도 ${mmss(RW.nextBest8, 'ko')}이에요.`,
      '기록을 한 수씩 뜯어보면 의외의 결과가 나와요. ✕의 개수, 선과 ✕의 비율, 안개 속으로 그은 변의 수, 한 판에 두는 수가 **다른 플레이어와 거의 같아요.** 다른 건 수와 수 사이의 시간이에요. 이 글은 그 시간이 어디서 줄어드는지, 그리고 읽는 사람이 바로 따라 할 수 있는 습관을 정리했어요. 마지막에 결정적 장면 두 개와 연습 문제가 있어요.',
    ] : [
      `This week DD cleared **${RW.clears}** Fog Slither boards in the PUZZLTHINK region war; the next most is ${RW.nextMost}. Their median 8×8 clear is **${mmss(RW.med8, 'en')}**; everyone else in the same season takes ${mmss(RW.med8Others, 'en')}, and the second-fastest player with five or more clears ${mmss(RW.nextBest8, 'en')}.`,
      'Taken apart move by move, the record says something surprising: the number of crosses, the mix of lines and crosses, the edges drawn into the fog and the moves per board are **almost the same as everyone else\'s.** What differs is the time between moves. This post follows where that time goes, turns it into habits you can copy, and ends with two key moments and drills.',
    ],
    summary: ko ? `지역대전 안개 판 ${RW.clears}판, 8×8 중앙값 ${mmss(RW.med8, 'ko')}. 같은 수를 멈추지 않고: 0과 모서리로 시작, ✕로 안개 걷기, 안개 속은 선으로, 5초 넘게 고민하면 다른 곳 보기.` : `${RW.clears} region fog clears, median 8×8 in ${mmss(RW.med8, 'en')}. Same moves, no stopping: start on 0s and corners, lift fog with crosses, enter the fog with lines, look elsewhere after 5 seconds.`,
    sections: [
      {
        id: 'records',
        title: ko ? '기록 한눈에' : 'The records at a glance',
        lead: ko ? `이번 주 지역대전 시즌의 안개 판 기록이에요(${TAKEN} 기준).` : `This week's region-war season, fog boards only (as of ${TAKEN}).`,
        blocks: [
          { type: 'figure', node: badges(loc), wide: true },
          { type: 'figure', node: versus([
            { label: ko ? '8×8 한 판 (중앙값, 분:초)' : 'One 8×8 board (median, m:ss)', me: clock(RW.med8), all: clock(RW.med8Others) },
            { label: ko ? '첫 수까지 (중앙값)' : 'Time to the first move (median)', me: s(B8.first, loc), all: s(B8.firstOthers, loc) },
            { label: ko ? '한 판에 3초 넘게 멈춘 횟수' : 'Pauses over 3 s per board', me: `${B8.pause3}`, all: `${B8.pause3Others}` },
            { label: ko ? '한 판의 실수 (등불)' : 'Mistakes (lamps) per board', me: `${B8.mistakes}`, all: `${B8.mistakesOthers}` },
          ], heads), wide: true, caption: ko ? `8×8 클리어 판 기준: DD님 ${RW.clears8}판, 다른 플레이어 ${RW.othersPlayers8}명의 ${RW.others8}판.` : `8×8 clears: DD ${RW.clears8}, ${RW.others8} by ${RW.othersPlayers8} other players.` },
          { type: 'table', head: ko ? ['판', 'DD님 (중앙값)', '다른 플레이어'] : ['Board', 'DD (median)', 'Everyone else'], rows: RW.sizes.map(([b, me, all]) => [b, mmss(me, loc), mmss(all, loc)]), caption: ko ? `큰 판에서도 차이는 비슷해요. 지역대전 안개 판은 DD님이 ${RW.runs}판 중 ${RW.clears}판을 끝냈고(실패 ${RW.fails}판), 다른 플레이어들은 모두 합쳐 ${RW.othersClears}판을 끝냈고 ${RW.othersFails}판은 실패했어요.` : `The gap holds on bigger boards. DD finished ${RW.clears} of ${RW.runs} region fog boards (${RW.fails} failed); everyone else together finished ${RW.othersClears} and failed ${RW.othersFails}.` },
        ],
      },
      {
        id: 'opening',
        title: ko ? '첫 2초: 0과 모서리부터' : 'The first two seconds: 0s and corners',
        lead: ko ? '판을 다 읽고 시작하지 않아요. 처음 보이는 숫자 가운데 "바로 되는 곳"을 찾아요.' : 'DD doesn\'t read the board first. Among the few numbers in sight, they find the one that works right away.',
        blocks: [
          { type: 'p', text: ko
            ? `8×8 클리어 ${RW.clears8}판 가운데 **${B8.firstOnZero}판은 첫 수가 보이는 0 둘레의 ✕**였고, ${B8.firstOnThree}판은 3의 선이었어요. 첫 수까지 걸린 시간은 중앙값 ${s(B8.first, 'ko')}(다른 플레이어 ${s(B8.firstOthers, 'ko')})예요. 0은 네 변이 다 ✕라서 생각할 것이 없고, ✕를 두는 순간 옆 칸들의 안개가 걷혀요. 첫 2초 만에 볼 수 있는 숫자가 서너 개 늘어나는 셈이에요.`
            : `Of ${RW.clears8} 8×8 clears, **${B8.firstOnZero} open with crosses around a visible 0** and ${B8.firstOnThree} with the lines of a 3. The first move comes at a median ${s(B8.first, 'en')} (others ${s(B8.firstOthers, 'en')}). A 0 needs no thought, all four sides are crosses, and each cross lifts the fog off the cell next to it: three or four more numbers in sight within two seconds.` },
          { type: 'p', text: ko
            ? '가장 빨랐던 8×8 판에서는 1.8초에 첫 ✕를 두고 3.3초까지 0 둘레와 그 옆에 ✕ 다섯 개를 이어 뒀어요. 그 ✕로 드러난 3과 2를 보고 3.9초부터는 선을 그었고, 13초까지 21수를 뒀어요. 0이 없는 판에서는 모서리를 먼저 봐요. 아래 결정적 장면 1이 그 예예요.'
            : 'On their fastest 8×8 board the first cross came at 1.8 s, and five crosses around and beside the 0 by 3.3 s. The 3 and 2 they uncovered gave lines from 3.9 s on: 21 moves by 13 s. Without a 0, the corners come first; key moment 1 below is one.' },
          { type: 'callout', tone: 'tip', title: ko ? '처음 볼 곳 네 가지' : 'Four places to look first', text: ko
            ? '**0**: 네 변 ✕. **모서리 3**: 바깥 두 변이 선. **모서리 1**: 바깥 두 변이 ✕. **모서리 2**: 옆 두 칸의 바깥 변이 선(장면 1). 넷 가운데 하나라도 처음부터 보이면 생각 없이 둘 수 있어요.'
            : '**0**: four crosses. **Corner 3**: both outer edges are lines. **Corner 1**: both outer edges are crosses. **Corner 2**: the outer edges of the two cells beside it are lines (moment 1). Whenever one is in sight at the start, play it without thinking.' },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-corner2', title: '모서리의 2, 안개 속으로 먼저 긋는 두 선', lead: '판을 연 지 4초. 오른쪽 아래 모서리의 2를 보고, 아직 안개에 덮인 옆 칸의 바깥 변부터 그었어요.',
        situation: [
          `안개 슬리더 연습 판(10×10 어려움, 12/18)이에요. 처음 보이는 숫자는 100칸 가운데 ${PB.shown}개였고, DD님은 이 판을 실수 없이 ${PB.time}에 풀었어요(${PB.moves}수).`,
          '첫 수(2.6초)는 왼쪽 아래 모서리의 3이었어요. 모서리 3은 바깥 두 변이 늘 선이라 두 변을 바로 그었어요. 그리고 4.3초에 반대편 오른쪽 아래 모서리로 갔어요.',
        ],
        figure: cornerMoment('ko'),
        caption: '그림의 칸 이름은 잘라 낸 5×5 조각 기준이에요. "둔 뒤"를 누르면 두 선이 그어진 판이 보여요.',
        why: [
          '모서리 칸의 바깥 꼭짓점에는 변이 두 개뿐이에요. 고리는 한 점을 지나면 선 두 개, 안 지나면 0개라서 E5의 아래 변과 오른쪽 변은 **둘 다 선이거나 둘 다 ✕**예요.',
          '둘 다 선이면 2가 다 찼으니 E5의 위·왼쪽 변은 ✕예요. 그러면 E5 왼쪽 아래 꼭짓점에 들어온 선은 위로 못 가니 왼쪽, 곧 D5의 아래 변으로 이어져요. 오른쪽 위 꼭짓점도 같은 이유로 E4의 오른쪽 변으로 이어져요.',
          '둘 다 ✕면 2는 위·왼쪽 변이 선이에요. 그 두 선의 끝은 다시 왼쪽 아래 꼭짓점과 오른쪽 위 꼭짓점이고, 거기서 갈 수 있는 길은 판 가장자리 하나뿐이에요. 역시 D5의 아래 변, E4의 오른쪽 변이 선이에요.',
          '어느 경우든 두 변은 선이에요. DD님은 2 자신의 변은 미뤄 두고 확실한 두 선부터 그었어요. D5의 아래 변은 안개 속 칸의 변이었고, 긋고 나서야 D5가 빈칸인 게 보였어요.',
          '0.5초 뒤 E4의 1이 오른쪽 변으로 다 찼으니 1의 나머지 변은 ✕예요. 그러면 E5의 위 변이 ✕라서 2는 바깥 두 변으로 정해져요. 실제로 5.1초와 5.4초에 그 두 변을 그었어요.',
        ],
        engine: '사이트의 안개 슬리더 생성기가 판을 고를 때 쓰는 기본 규칙(꼭짓점의 선 개수, 숫자, 다 그리기 전에 닫히는 고리 금지)만으로는 이 두 선이 바로 나오지 않아요. 한 변을 반대로 가정해 보는 한 수 가정으로도 안 나와요. 모서리 꼭짓점을 "둘 다 선 / 둘 다 ✕" 두 경우로 나눠야 나오는 수예요. 4×4 판에서 가능한 고리 9,349개를 모두 세어 봐도, 모서리 칸이 2인 고리 2,686개 모두에서 두 변은 선이었어요. 2의 바깥 변은 그중 1,546개에서만 선이었어요.',
        pattern: { see: '판 모서리 칸의 2', act: '바로 옆 두 칸의 바깥 변(판 가장자리)에 선. 2 자신의 변은 나중에' },
        drill: cornerDrill('ko'),
        note: '모서리 2는 기록으로 보면 DD님이 판을 열고 가장 먼저 찾는 모양 중 하나로 보여요. 안개 슬리더에서는 특히 좋아요. 안쪽 숫자를 몰라도 판 가장자리만으로 정해지고, 긋는 선이 안개 속 칸을 바로 열어 주거든요.',
      } : {
        id: 'moment-corner2', title: 'The corner 2: two lines drawn into the fog first', lead: 'Four seconds in. From the 2 in the bottom-right corner, DD drew the outer edges of the cells beside it, still under fog.',
        situation: [
          `A Fog Slither practice board (10×10 hard, 12/18). ${PB.shown} of the 100 numbers were in sight at the start; DD solved it without a mistake in ${PB.timeEn} (${PB.moves} moves).`,
          'The first move (2.6 s) was the 3 in the bottom-left corner: a corner 3 always has both outer edges as lines, so they went in at once. At 4.3 s DD moved to the opposite corner, bottom right.',
        ],
        figure: cornerMoment('en'),
        caption: 'Cell names are those of the 5×5 crop. Press "After" to see the two lines drawn.',
        why: [
          'The outer corner dot of a corner cell has only two edges. A loop passing a dot uses two of its edges, otherwise none, so E5\'s bottom and right are **both lines or both crosses**.',
          'If both are lines, the 2 is full, so E5\'s top and left are crosses. The line arriving at E5\'s bottom-left dot can\'t go up, so it continues left, along the bottom of D5. The top-right dot continues up the right side of E4 the same way.',
          'If both are crosses, the 2 takes its top and left. Those two lines end at the same two dots, and from there the only way on is the board edge: again the bottom of D5 and the right side of E4.',
          'Either way, those two edges are lines. DD left the 2\'s own sides for later and drew the two certain lines first. The bottom of D5 belonged to a fogged cell; only after drawing it did D5 show up as a blank.',
          'Half a second later E4\'s 1 was full with its right side, so its other sides are crosses. That makes E5\'s top a cross and settles the 2 on its two outer edges, which DD drew at 5.1 s and 5.4 s.',
        ],
        engine: 'The basic rules the site\'s Fog Slither generator uses to choose boards (lines at a dot, numbers, no loop closing early) don\'t give these two lines directly, and neither does a one-step what-if on either edge. They need the corner dot split into two cases. Counting all 9,349 loops on a 4×4 board, both edges are lines in all 2,686 loops whose corner cell is a 2; the 2\'s own outer edge is a line in only 1,546 of them.',
        pattern: { see: 'a 2 in a corner cell', act: 'lines on the outer edges (the board edge) of the two cells beside it; the 2\'s own sides later' },
        drill: cornerDrill('en'),
        note: 'Going by the record, the corner 2 seems to be one of the shapes DD looks for first. It suits Fog Slither well: it is settled by the board edge alone, without the inner numbers, and the lines open fogged cells at once.',
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-diagonal3', title: '대각선의 두 3, 네 선을 1초 안에', lead: '16초째. 꼭짓점 하나로 맞닿은 3 두 개를 보고, 바깥쪽 네 변을 0.8초 만에 그었어요.',
        situation: [
          '같은 연습 판, 판 위쪽이에요. 두 3은 처음부터 보이던 숫자예요. 바로 앞 수는 판 가운데 0 둘레의 ✕였고, 여기로 오기 전에 3초쯤 멈췄어요. 그다음 네 변을 쉬지 않고 그었어요.',
          '이 자리에는 판 가운데 0을 지우며 생긴 ✕ 두 개가 이미 있어요(조각의 오른쪽 아래 끝).',
        ],
        figure: diagonalMoment('ko'),
        caption: '그림의 칸 이름은 잘라 낸 5×5 조각 기준이에요.',
        why: [
          '두 3이 맞닿은 꼭짓점(B2의 오른쪽 아래)을 보세요. B2의 오른쪽·아래 변과 C3의 위·왼쪽 변, 네 변이 모두 이 점에 닿아요.',
          '만약 B2의 왼쪽 변이 ✕라면, 3은 나머지 세 변이 선이라 B2의 오른쪽·아래 변이 둘 다 선이에요. 둘 다 맞닿은 점에 닿으니 그 점은 선 두 개로 꽉 차요.',
          '그러면 같은 점에 닿는 C3의 위·왼쪽 변은 ✕가 되고, C3에는 선이 둘밖에 안 남아요. 3이 될 수 없어요. 그래서 B2의 왼쪽 변은 선이에요.',
          'B2의 위 변, C3의 아래 변, C3의 오른쪽 변도 똑같이 따져져요. 바깥 네 변이 모두 선이에요. 맞닿은 점 쪽 네 변은 아직 몰라요.',
          '네 변 사이에 멈춘 시간은 0.23초, 0.29초, 0.24초예요. 모양을 알아본 순간 네 변이 다 정해진다는 걸 외워 둔 수예요(기록으로 보면 그렇게 보여요).',
        ],
        engine: '이번에는 생성기의 한 수 가정으로 확인돼요. 네 변 하나하나를 ✕로 가정하면 기본 규칙만으로 모순이 나요. 4×4 판의 고리를 모두 세어 봐도, 두 3이 이렇게 놓인 고리 82개 모두에서 바깥 네 변은 선이고, 맞닿은 점 쪽 변(예: B2의 아래 변)은 절반인 41개에서만 선이었어요.',
        pattern: { see: '꼭짓점 하나로 맞닿은 두 3 (대각선 3)', act: '맞닿은 점에서 먼 바깥 네 변에 선. 맞닿은 점 쪽은 그대로' },
        drill: diagonalDrill('ko'),
      } : {
        id: 'moment-diagonal3', title: 'Two diagonal 3s: four lines in under a second', lead: 'At 16 seconds: two 3s touching at a corner, and the four outer edges drawn within 0.8 s.',
        situation: [
          'The same practice board, near the top. Both 3s were in sight from the start. The move before was a cross around the 0 in the middle of the board; DD paused about three seconds before coming here, then drew all four edges without a break.',
          'Two crosses from clearing that 0 are already in this piece (at its bottom-right end).',
        ],
        figure: diagonalMoment('en'),
        caption: 'Cell names are those of the 5×5 crop.',
        why: [
          'Look at the dot where the 3s touch (B2\'s bottom-right). B2\'s right and bottom and C3\'s top and left all touch it.',
          'Suppose B2\'s left is a cross. The 3 then takes its other three sides, so B2\'s right and bottom are both lines, and both reach the shared dot: that dot is full.',
          'Then C3\'s top and left, which also touch that dot, are crosses, and C3 has only two sides left. It can\'t be a 3. So B2\'s left is a line.',
          'The same argument works for B2\'s top, C3\'s bottom and C3\'s right: all four outer edges are lines. The four edges at the shared dot stay open.',
          'The gaps between the four lines were 0.23, 0.29 and 0.24 s: a shape learned by heart, where recognising it settles all four edges (going by the record).',
        ],
        engine: 'This one the generator\'s one-step what-if confirms: assume any of the four edges is a cross and the basic rules hit a contradiction. Counting every loop on a 4×4 board, the four outer edges are lines in all 82 loops with the 3s placed like this, while an edge at the shared dot (say B2\'s bottom) is a line in only 41.',
        pattern: { see: 'two 3s touching at one corner (diagonal 3s)', act: 'lines on the four outer edges, away from the shared dot; leave the edges at that dot' },
        drill: diagonalDrill('en'),
      }),
      {
        id: 'crosses',
        title: ko ? '✕와 안개: 앞에서는 ✕, 뒤에서는 선만' : 'Crosses and the fog: crosses early, only lines late',
        lead: ko ? '✕를 많이 두는 게 비결은 아니에요. 언제 두느냐예요.' : 'Placing many crosses is not the secret. When they go in is.',
        blocks: [
          { type: 'p', text: ko
            ? `8×8 한 판에 DD님은 평균 ${B8.moves}수를 둬요. 그중 ✕가 ${B8.crosses}개(${B8.crossPct}%), 다른 플레이어는 ${B8.crossesOthers}개(${B8.crossPctOthers}%)로 거의 같아요. 다른 건 순서예요. 판의 처음 3분의 1에서는 수의 **${B8.crossEarly}%가 ✕**이고, 마지막 3분의 1에서는 ${B8.crossLate}%뿐이에요. 마지막 ${B8.linesAtEnd}수쯤은 ✕ 없이 선만 그어요(중앙값).`
            : `DD averages ${B8.moves} moves on an 8×8 board, ${B8.crosses} of them crosses (${B8.crossPct}%); others place ${B8.crossesOthers} (${B8.crossPctOthers}%), about the same. The difference is order: in the first third of a board **${B8.crossEarly}% of moves are crosses**, in the last third only ${B8.crossLate}%, and the last ${B8.linesAtEnd} or so moves are all lines (median).` },
          { type: 'p', text: ko
            ? `처음에 ✕가 많은 이유는 안개 때문이에요. ✕도 선처럼 그 변에 닿은 칸의 안개를 걷어요. DD님의 ✕ 가운데 ${B8.crossLifts}%가 새 칸을 하나 이상 드러냈어요(선은 ${B8.lineLifts}%). 판 끝에서 ✕를 안 두는 이유는 규칙에 있어요. 안개 슬리더는 **선이 정답과 모두 같아지는 순간 끝나요.** 남은 ✕는 둘 필요가 없어요.`
            : `Crosses come early because of the fog: a cross lifts it off the cells it touches, just like a line. ${B8.crossLifts}% of DD's crosses uncovered at least one new cell (lines: ${B8.lineLifts}%). They stop late because of the rules: a Fog Slither board **ends the moment every line matches the answer.** The remaining crosses are never needed.` },
          { type: 'h3', text: ko ? '안개 속으로는 선으로' : 'Into the fog, with lines' },
          { type: 'p', text: ko
            ? `둘레 칸이 모두 안개인 변을 두는 일을 "안개 속으로 긋기"라고 해 볼게요. DD님은 8×8 한 판에 ${B8.blind}번 그래요. 그중 **${B8.blindLines}번이 선**이고 ✕는 거의 없어요. 그 수의 ${B8.blindCertain}%는 이미 보이는 것만으로 확실한 수였어요(생성기의 기본 규칙으로 확인). 선은 이어져야 하니 이미 그은 선 끝에서 갈 곳이 하나뿐이면 안개 속이라도 확실해지지만, ✕는 안개 속에서 확실해질 일이 드물어요. 장면 1의 D5가 바로 그런 선이에요.`
            : `Call settling an edge whose cells are all still under fog "drawing into the fog". DD does it ${B8.blind} times per 8×8 board, **${B8.blindLines} of them lines** and almost never a cross. ${B8.blindCertain}% of those moves were already certain from what was in sight (checked with the generator's basic rules). A line has to continue, so when the end of a drawn line has only one way to go it is certain even under fog; a cross rarely is. The bottom of D5 in moment 1 is such a line.` },
          { type: 'p', text: ko
            ? `다른 플레이어도 안개 속으로 비슷한 수(${B8.blind}번 안팎)를 그어요. 차이는 이번에도 시간이에요. 안개 속 수를 두기 전에 DD님은 ${s(B8.blindGap, 'ko')}, 다른 플레이어는 ${s(B8.blindGapOthers, 'ko')} 멈췄어요.`
            : `Others draw into the fog about as often. Again the difference is time: DD waits ${s(B8.blindGap, 'en')} before such a move, others ${s(B8.blindGapOthers, 'en')}.` },
        ],
      },
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 멈추지 않는 박자' : 'Why so fast: a rhythm that never stops',
        lead: ko ? '두는 수는 같아요. 수와 수 사이가 반으로 줄어요.' : 'The moves are the same. The time between them is cut in half.',
        blocks: [
          { type: 'figure', node: <PairedBars title={ko ? '앞 수에서 다음 수까지 걸린 시간 (8×8 클리어 판의 모든 수)' : 'Time from one move to the next (every move of 8×8 clears)'} bins={GAPS.bins[loc]} a={GAPS.me} b={GAPS.others} labels={ko ? ['DD님', '다른 플레이어'] : ['DD', 'Everyone else']} note={ko ? `한 수 간격의 중앙값: DD님 ${s(B8.gap, 'ko')}, 다른 플레이어 ${s(B8.gapOthers, 'ko')}.` : `Median gap: DD ${s(B8.gap, 'en')}, others ${s(B8.gapOthers, 'en')}.`} /> },
          { type: 'p', text: ko
            ? `DD님 수의 **절반 가까이(49%)가 앞 수에서 0.5초 안에** 나와요. 3초 넘게 멈추는 일은 한 판에 ${B8.pause3}번, 다른 플레이어는 ${B8.pause3Others}번이에요. 5초 넘게 멈추는 건 ${B8.pause5}번 대 ${B8.pause5Others}번이에요.`
            : `**Nearly half of DD's moves (49%) come within 0.5 s** of the one before. They pause over 3 s ${B8.pause3} times a board; others ${B8.pause3Others} times. Over 5 s: ${B8.pause5} against ${B8.pause5Others}.` },
          { type: 'p', text: ko
            ? `수를 하나씩 "그 순간 보이는 것만으로 확실했나"로 나눠 보면, DD님과 다른 플레이어 모두 **${B8.certainPct}% 안팎이 기본 규칙만으로 확실한 수**예요. 그 수를 두는 데 DD님은 ${s(B8.certainGap, 'ko')}, 다른 플레이어는 ${s(B8.certainGapOthers, 'ko')} 걸려요. 한 수 가정이 필요한 수는 ${s(B8.whatifGap, 'ko')} 대 ${s(B8.whatifGapOthers, 'ko')}, 그보다 깊은 수는 ${s(B8.restGap, 'ko')} 대 ${s(B8.restGapOthers, 'ko')}예요. 어려운 수만 빠른 게 아니라 **모든 종류의 수가 고르게 빨라요.**`
            : `Sorting each move by "was it certain from what was in sight", about **${B8.certainPct}% of moves are certain by the basic rules**, for DD and everyone else alike. DD plays those in ${s(B8.certainGap, 'en')}, others in ${s(B8.certainGapOthers, 'en')}. Moves that need a one-step what-if: ${s(B8.whatifGap, 'en')} against ${s(B8.whatifGapOthers, 'en')}; deeper ones ${s(B8.restGap, 'en')} against ${s(B8.restGapOthers, 'en')}. Not just the hard moves: **every kind of move is faster.**` },
          { type: 'p', text: ko
            ? `가장 큰 차이는 ✕에서 선으로, 선에서 ✕로 바꿀 때예요. DD님은 ${s(B8.switchGap, 'ko')}, 다른 플레이어는 ${s(B8.switchGapOthers, 'ko')}가 걸려요. ✕를 몰아 두고, 드러난 숫자를 보고 바로 선으로 넘어가요.`
            : `The biggest gap is at a switch from crosses to lines or back: ${s(B8.switchGap, 'en')} for DD, ${s(B8.switchGapOthers, 'en')} for others. DD places a run of crosses, reads the numbers they uncover, and goes straight on with lines.` },
          { type: 'callout', tone: 'tip', title: ko ? '멈췄다면, 할 수 있는 수는 이미 있어요' : 'If you stopped, there is already a move', text: ko
            ? `다른 플레이어가 3초 넘게 멈춘 순간의 ${B8.pauseHadMove}%에서, 판에는 아주 단순한 규칙 두 개만으로 확실한 변이 있었어요(중앙값 ${B8.pauseMoves}개). **꼭짓점에 선이 둘이면 나머지 ✕, 꼭짓점에 선이 하나고 빈 변이 하나면 그 변은 선**, 그리고 **숫자가 다 찼으면 나머지 ✕, 남은 변이 딱 맞으면 모두 선.** 막히면 방금 그은 선의 양 끝 꼭짓점부터 이 네 줄을 대 보세요.`
            : `At ${B8.pauseHadMove}% of the moments other players paused for over 3 s, the board already held edges settled by two very simple rules (median ${B8.pauseMoves}). **A dot with two lines: cross the rest; a dot with one line and one open edge: that edge is a line.** And **a full number: cross the rest; a number whose open edges are exactly what it needs: all lines.** When stuck, try those four lines at both ends of the line you just drew.` },
          { type: 'p', text: ko
            ? `DD님도 멈출 때가 있어요. 장면 1·2의 연습 판(10×10 어려움)에서는 ${s(PB.longestAt, 'ko')}째에 ${s(PB.longest, 'ko')}를 멈췄어요. 어려움 판은 한 수 가정을 여러 번 써야 풀리게 만든 판이에요. 그래도 이 판에서 5초 넘게 멈춘 건 ${PB.pauses5}번뿐이었어요.`
            : `DD stops sometimes too. On the practice board of moments 1 and 2 (10×10 hard) they paused ${s(PB.longest, 'en')} at ${s(PB.longestAt, 'en')}; hard boards are built to need several what-ifs. Even so, that board had only ${PB.pauses5} pauses over 5 s.` },
        ],
      },
      {
        id: 'mistakes',
        title: ko ? '실수와 회복: 오래 고민한 수가 틀려요' : 'Mistakes and recovery: the long thinks go wrong',
        blocks: [
          { type: 'p', text: ko
            ? `지역대전 안개 판에서 DD님의 수가 틀린 비율은 ${MISS.perMove}%(다른 플레이어 ${MISS.perMoveOthers}%)예요. 실수 없이 끝낸 판이 ${B8.flawless}%(${B8.flawlessOthers}%)예요. 틀린 ${MISS.count}수 가운데 ${MISS.lines}수는 선이었고, 판의 중반을 넘긴 뒤(중앙값 ${MISS.at}% 지점)에 나왔어요.`
            : `In the region fog boards ${MISS.perMove}% of DD's moves were wrong (others ${MISS.perMoveOthers}%), and ${B8.flawless}% of their clears were flawless (${B8.flawlessOthers}%). Of the ${MISS.count} wrong moves, ${MISS.lines} were lines, and they came late (median ${MISS.at}% of the way through a board).` },
          { type: 'figure', node: <PairedBars title={ko ? '그 수를 두기 전 멈춘 시간별, 틀린 수의 비율' : 'Share of wrong moves, by the pause before the move'} bins={GAPS.bins[loc]} a={WRONG.me} b={WRONG.others} labels={ko ? ['DD님', '다른 플레이어'] : ['DD', 'Everyone else']} note={ko ? '지역대전 안개 판의 모든 수. DD님이 5초 넘게 고민한 수는 46수였어요.' : 'Every move of the region fog boards. DD thought over 5 s before 46 moves.'} /> },
          { type: 'p', text: ko
            ? `DD님이 0.5초 안에 둔 수는 0.2%만 틀렸어요. 2~5초 고민한 수는 4.4%, **5초 넘게 고민한 수는 22%가 틀렸어요.** 틀린 수 직전의 멈춤은 중앙값 ${s(MISS.gapBefore, 'ko')}로, 평소 박자(${s(B8.gap, 'ko')})의 세 배가 넘어요. 오래 고민했다는 건 확실한 근거가 없었다는 뜻일 때가 많아요(짐작이에요).`
            : `Moves DD played within 0.5 s were wrong 0.2% of the time; after 2–5 s, 4.4%; **after more than 5 s, 22%.** The pause before a wrong move was a median ${s(MISS.gapBefore, 'en')}, over three times their usual ${s(B8.gap, 'en')}. A long think often means there was no sure reason (an inference).` },
          { type: 'p', text: ko
            ? `틀린 뒤에는 빨리 돌아와요. 다음 수까지 ${s(MISS.gapAfter, 'ko')}, 여섯 수 뒤에는 한 수에 ${s(MISS.paceAfter, 'ko')} 박자로 돌아가 있어요(다른 플레이어 ${s(MISS.paceAfterOthers, 'ko')}). 틀린 변의 정답은 게임이 바로 알려 주니, 그 변 둘레가 오히려 새 근거가 돼요.`
            : `After a mistake they come back fast: the next move in ${s(MISS.gapAfter, 'en')}, and six moves later back at ${s(MISS.paceAfter, 'en')} a move (others ${s(MISS.paceAfterOthers, 'en')}). The game shows the right value of the wrong edge at once, so the cells around it become fresh evidence.` },
          { type: 'callout', tone: 'warn', title: ko ? '두 번째 등불이 꺼지면' : 'When the second lamp goes out', text: ko
            ? `DD님이 실패한 ${RW.fails}판은 모두 등불 셋을 잃은 판이에요. 그중 ${MISS.failsClustered}판은 두 번째와 세 번째 실수가 다섯 수 안에 붙어 있었어요. 두 번째 등불이 꺼진 뒤 몇 수는 확실한 수만 두세요. 5초 넘게 고민 중인 수라면 두지 말고 다른 곳을 보세요.`
            : `All ${RW.fails} boards DD failed ended with three lamps lost, and on ${MISS.failsClustered} of them the second and third mistakes came within five moves. After the second lamp, play only certain moves for a while; if you have been thinking about a move for over 5 seconds, don't play it, look elsewhere.` },
        ],
      },
      {
        id: 'tips',
        title: ko ? '바로 따라 해 볼 다섯 가지' : 'Five habits to copy today',
        blocks: [
          { type: 'list', ordered: true, items: ko ? [
            '**0과 모서리부터.** 0은 네 변 ✕, 모서리 3은 바깥 두 변 선, 모서리 1은 바깥 두 변 ✕, 모서리 2는 옆 칸 바깥 변 선. 판을 열면 이 넷부터 찾아요.',
            '**✕는 앞에서 몰아서.** 판 초반의 ✕는 안개를 걷는 도구예요. 숫자 둘레를 ✕로 한 번에 지우고, 드러난 숫자를 보고 선으로 넘어가요.',
            '**끝에서는 선만.** 선이 다 맞으면 판이 끝나요. 마지막에는 ✕를 채우지 말고 고리를 이어요.',
            '**안개 속으로는 선으로.** 이미 그은 선 끝에서 갈 곳이 하나뿐이면 안개 속이라도 그어요. 안개 속 ✕는 거의 쓸 일이 없어요.',
            '**5초 넘게 고민 중이면 다른 곳.** 그 수는 다섯 번에 한 번 틀려요. 방금 그은 선의 양 끝 꼭짓점에 확실한 수가 남아 있을 때가 많아요.',
          ] : [
            '**0s and corners first.** A 0: four crosses. Corner 3: both outer edges lines. Corner 1: both outer edges crosses. Corner 2: lines on the outer edges beside it. Look for these four when a board opens.',
            '**Crosses early, in runs.** Early crosses are a tool for lifting fog: clear around a number in one go, read what appears, then switch to lines.',
            '**Only lines at the end.** The board ends when every line is right. Don\'t fill in crosses at the end; close the loop.',
            '**Into the fog with lines.** If the end of a drawn line has only one way to go, draw it even under fog. Crosses in the fog are almost never needed.',
            '**Over 5 seconds? Look elsewhere.** Such moves go wrong about one time in five. There is often a certain move left at the two ends of the line you just drew.',
          ] },
        ],
      },
      {
        id: 'growth',
        title: ko ? '처음부터 빨랐을까' : 'Were they always this fast?',
        blocks: [
          { type: 'figure', node: <GTBarChart label={ko ? 'DD님의 8×8 안개 판 풀이 시간 (중앙값, 초)' : "DD's 8×8 fog clear time (median, seconds)"} categories={GROWTH[loc]} series={[{ name: ko ? '중앙값' : 'median', values: GROWTH.v }]} unit="" decimals={1} xLabel={ko ? '맵 뺏기·새로운 맵, 그리고 이번 주 지역대전' : 'Map runs, then this week\'s region war'} /> },
          { type: 'p', text: ko
            ? `DD님은 안개 슬리더가 나온 첫날(12/16)부터 풀었어요. 그날 연습 판 10×10 어려움은 세 번 연속 등불을 다 잃고 네 번째에 8분 41초로 풀었고, 이틀 뒤에는 같은 크기를 실수 없이 ${PB.time}에 풀었어요. 8×8 맵은 첫날 ${GROWTH.n[0]}판의 중앙값이 ${s(GROWTH.v[0], 'ko')}, 다음 날 ${GROWTH.n[1]}판이 ${s(GROWTH.v[1], 'ko')}였어요. 지역대전에서도 처음 10판 ${s(GROWTH.v[3], 'ko')}에서 마지막 10판 ${s(GROWTH.v[4], 'ko')}로 줄었어요.`
            : `DD has played since Fog Slither launched (12/16). That day, a 10×10 hard practice board cost all three lamps three times in a row before a clear in 8 min 41 s; two days later they solved the same size flawlessly in ${PB.timeEn}. On 8×8 maps the first day's ${GROWTH.n[0]} clears had a median of ${s(GROWTH.v[0], 'en')}, the next day's ${GROWTH.n[1]} ${s(GROWTH.v[1], 'en')}. In the region war, too: ${s(GROWTH.v[3], 'en')} over the first ten, ${s(GROWTH.v[4], 'en')} over the last ten.` },
        ],
      },
      closing(loc, {
        slug: 'ranker-dd',
        key: ko ? '확실한 곳이 보이면 바로, 5초 넘게 고민되면 다른 곳.' : 'Certain? Play it now. Thinking over 5 seconds? Look elsewhere.',
        why: ko
          ? `DD님은 다른 플레이어와 같은 수를 둬요. 다만 확실한 수는 0.5초 안에 두고, 확실하지 않은 수에 오래 매달리지 않아요. 그래서 한 판이 ${mmss(RW.med8, 'ko')}이고 실수도 적어요. 0과 모서리로 열고, ✕로 안개를 걷고, 안개 속으로는 선으로 들어가세요.`
          : `DD plays the same moves as everyone else, but plays the certain ones within half a second and never hangs on to an uncertain one. That is how a board takes ${mmss(RW.med8, 'en')} with few mistakes. Open on 0s and corners, lift fog with crosses, enter the fog with lines.`,
        games: [
          { href: '/fog-slither', label: ko ? '안개 슬리더 하러 가기' : 'Play Fog Slither' },
          { href: '/region-war', label: ko ? '퍼즐띵크 지역대전' : 'PUZZLTHINK region war' },
          { href: '/fog-slither/guide', label: ko ? '안개 슬리더 공략' : 'Fog Slither guide' },
          { href: '/slitherlink/guide', label: ko ? '슬리더링크 공략' : 'Slitherlink guide' },
        ],
        related: ['ranker-guat', 'ranker-simsimhan-panda95'],
      }),
    ],
    sources: [
      ko
        ? `DD님의 안개 슬리더 기록 전체: 이번 주 지역대전 시즌의 안개 판 ${RW.runs}판(클리어 ${RW.clears}판), 맵 뺏기·새로운 맵, 연습 판. 수마다 남는 변, 선/✕, 서버 시각으로 셌어요 (${TAKEN}).`
        : `All of DD's Fog Slither records: this week's ${RW.runs} region-war fog boards (${RW.clears} clears), map runs and practice boards, counted from each move's edge, line or cross, and server time (${TAKEN}).`,
      ko
        ? '비교: 같은 시즌 다른 플레이어들의 안개 판 전체를 합친 집계예요. 이름은 쓰지 않았어요. "확실한 수"는 사이트의 안개 슬리더 생성기 규칙(scripts/fog-slither/engine.ts의 기본 규칙과 한 수 가정)으로 그 순간 보이는 숫자와 이미 정한 변만 써서 다시 판정했어요.'
        : 'Comparison: aggregates of every other player\'s fog boards in the same season, no names. "Certain" moves were re-judged with the site\'s Fog Slither generator rules (the basic rules and one-step what-if of scripts/fog-slither/engine.ts), using only the numbers in sight and the edges already settled at that moment.',
      ko
        ? '결정적 장면은 연습 판 한 판(10×10 어려움)의 5×5 조각이에요. 이번 주 지역대전 판은 아직 다른 사람이 풀고 있어서 싣지 않았어요. 연습 문제의 정답은 4×4 판에서 가능한 고리 9,349개를 모두 세어 확인했어요.'
        : 'The key moments are 5×5 crops of one practice board (10×10 hard). This week\'s region boards are still being played, so none is shown. The drills\' answers were checked by counting all 9,349 loops on a 4×4 board.',
      ko
        ? '기록에는 수와 시간만 남고 생각은 남지 않아요. "왜 그렇게 뒀는지"는 기록으로 보이는 데까지만 짐작했고, 짐작인 곳은 그렇게 적었어요.'
        : 'The records hold moves and times, not thoughts. Any "why" is an inference from the record, and is marked as one.',
    ],
  };
}

const article: DevlogArticle = {
  slug: 'ranker-dd',
  category: 'players',
  games: ['fogSlither', 'slitherlink'],
  published: '2026-12-21',
  updated: '2026-12-21',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
