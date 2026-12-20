// 고수들의 비법: 구앗님의 슬리더링크·안개 슬리더. Numbers come from ./data/ranker-columns.ts (aggregates of the player's
// own clears, 2026-12-20). The two replays are safe to show: a slitherlink board from a finished 지역대전 season
// (20261207) and a fog slither practice board, neither a live map. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import LazyReplay from '@/components/devlog/LazyReplay';
import type { Moment } from '@/components/devlog/ColumnReplay';
import { PairedBars } from '@/components/devlog/figures';
import { D, FB, FIG, SB, boards, drop, mmss, r0, sources } from './ranker-shared';
import { GUAT_SLITHER as RS } from './data/replays/guat-slither';
import { GUAT_FOG as RF } from './data/replays/guat-fog';
import { type Loc, REPLAY_NOTE, closing, keySection, phaseSection, versus, weekly } from './masters-kit';

const P = D.slither.guat;
const F = D.fog.guat;
const W = P.weeks;
const RANK = { slither: 6, fog: 3 };
const secs = (ms: number, loc: Loc) => mmss(ms / 60000, loc);
const firstLineS = Math.round(RS.steps[RS.moments.firstLine][0] / 1000);

const SLITHER_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '✕부터', en: '✕ first' }, ko: `처음 ${firstLineS}초 동안 ${RS.moments.firstLine}수, 모두 ✕예요. 선은 아직 하나도 없어요.`, en: `The first ${RS.moments.firstLine} moves, in ${firstLineS} s, are all ✕. Not one line yet.` },
  { at: RS.moments.firstLine, tag: { ko: '첫 선', en: 'First line' }, ko: '첫 선이에요. ✕를 먼저 쳐 둔 판 위에 그어요.', en: 'The first line, drawn on a board already full of crosses.' },
  { at: RS.moments.longest, tag: { ko: '가장 긴 멈춤', en: 'Longest pause' }, ko: `이 판에서 가장 길게 멈춘 곳(${(RS.moments.longestMs / 1000).toFixed(1)}초). 그 뒤로는 다시 같은 박자예요.`, en: `The longest pause on this board (${(RS.moments.longestMs / 1000).toFixed(1)} s). The beat picks up again right after.` },
  { at: RS.moments.q50, tag: { ko: '절반', en: 'Halfway' }, ko: '고리의 절반이 그어졌어요.', en: 'Half the loop is drawn.' },
  { at: RS.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${secs(RS.ms, 'ko')}, ${RS.steps.length}수 가운데 ✕ ${RS.xs}개.`, en: `Done: ${secs(RS.ms, 'en')}, ${RS.steps.length} moves of which ${RS.xs} are ✕.` },
];
const FOG_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '시작: 10×10 판에서 보이는 숫자는 몇 칸뿐이에요. 그 옆의 변을 정해 안개를 걷어요.', en: 'Start: only a few numbers show on the 10×10 board. Settling edges beside them lifts the fog.' },
  { at: RF.moments.firstBlind, tag: { ko: '안개 속 첫 수', en: 'Into the fog' }, ko: `처음으로 양쪽 칸이 모두 안개인 변을 정해요. ${RF.moves.length}수 가운데 이런 수는 ${RF.blind}번뿐이에요.`, en: `The first edge with fog on both sides. Only ${RF.blind} of ${RF.moves.length} moves are like this.` },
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

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const t0 = mmss(W[0][1], loc), t1 = mmss(W[W.length - 1][1], loc);
  return {
    meta: {
      title: ko ? '구앗님의 슬리더링크·안개 슬리더 공략법 — ✕로 길을 막고, 틀리면 바로 고치고, 안개는 숫자 옆으로 | 고수들의 비법' : "구앗's Slitherlink & Fog Slither playbook: wall off with ✕, fix at once, walk the fog by its numbers | Masters' secrets",
      description: ko
        ? `슬리더링크 ${RANK.slither}위, 안개 슬리더 ${RANK.fog}위 구앗님의 기록과 복기. 슬리더링크 4주 만에 ${t0} → ${t1}, 안개 슬리더 실수 없는 판 ${r0(F.flawlessPct)}%. ✕로 길 막기, 한 수 만에 고치기, 숫자 옆으로 안개 걷기를 복기로 보여 드려요.`
        : `#${RANK.slither} in Slitherlink and #${RANK.fog} in Fog Slither, with replays: ${t0} → ${t1} in four weeks, ${r0(F.flawlessPct)}% flawless fog clears. Wall off with ✕, fix in one move, lift the fog beside the numbers.`,
      keywords: ko ? ['슬리더링크 공략', '안개 슬리더 공략', '안개 슬리더 잘하는 법', '슬리더링크 복기', '구앗', '새벽바람', '고수들의 비법'] : ['Slitherlink strategy', 'Fog Slither guide', 'Slitherlink replay', 'PUZZLTHINK'],
    },
    title: ko ? '구앗님의 슬리더링크·안개 슬리더 공략법' : "구앗's Slitherlink & Fog Slither playbook",
    lead: ko ? '✕로 먼저 막고, 틀리면 바로 고치고, 안개 속은 숫자를 따라.' : 'Cross first, fix at once, and through the fog, follow the numbers.',
    intro: ko ? [
      `구앗님은 **슬리더링크 ${RANK.slither}위, 안개 슬리더 ${RANK.fog}위**예요. 이번에 고른 여덟 명 가운데 두 슬리더 순위표에 모두 이름이 있는 사람은 구앗님뿐이에요.`,
      `슬리더링크는 4주 동안 주별 중앙값이 ${t0}에서 **${t1}**로 ${drop(W[0][1], W[W.length - 1][1])}% 줄었어요. 안개 슬리더는 8×8 맵 클리어의 **${r0(F.flawlessPct)}%**를 실수 없이 끝냈어요(다른 플레이어 ${r0(FB.flawlessPct)}%). 이 글에는 지난 지역대전 시즌 판과 안개 슬리더 연습 판, 두 판의 실제 복기가 들어 있어요.`,
    ] : [
      `구앗 is **#${RANK.slither} in Slitherlink and #${RANK.fog} in Fog Slither**, the only one of these eight players on both Slither rankings.`,
      `Their Slitherlink weekly median fell from ${t0} to **${t1}** in four weeks, ${drop(W[0][1], W[W.length - 1][1])}% less. In Fog Slither, **${r0(F.flawlessPct)}%** of their 8×8 map clears had no mistake (others ${r0(FB.flawlessPct)}%). This post includes two real replays: a board from a finished region-war season and a Fog Slither practice board.`,
    ],
    summary: ko ? `슬리더링크 ${RANK.slither}위·안개 슬리더 ${RANK.fog}위. 4주 만에 ${t0} → ${t1}, 실수 없는 안개 판 ${r0(F.flawlessPct)}%. 복기 2판.` : `#${RANK.slither} Slitherlink, #${RANK.fog} Fog Slither: ${t0} → ${t1}, ${r0(F.flawlessPct)}% flawless fog clears. Two replays.`,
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
      keySection(loc, 1, ko ? {
        id: 'key-cross', title: '✕로 먼저 길을 막아요', lead: '선을 긋기 전에, 선이 갈 수 없는 곳부터 지워요.',
        explain: [
          '슬리더링크의 선은 결국 하나의 고리예요. 갈 수 없는 변을 ✕로 먼저 지워 두면 남은 변이 적어져서, 선은 그 사이로 저절로 이어져요. 구앗님의 판은 앞부분이 거의 ✕예요.',
          '다른 플레이어보다 ✕를 많이 쓰지만, 그만큼 정답에 없는 선을 긋는 일이 적어요. ✕ 하나는 틀려도 고리를 망가뜨리지 않지만, 틀린 선은 고리를 꼬이게 하니까요(짐작이에요).',
        ],
        evidence: `수의 **${r0(P.xSharePct)}%**가 ✕예요(다른 플레이어 ${r0(SB.xSharePct)}%). 판을 다섯 토막으로 나누면 ✕의 비율이 ${P.xBySlice.map((x) => `${r0(x)}%`).join(' → ')}로, 판 중반까지도 절반 가까이가 ✕예요. 정답에 없는 선은 한 판 평균 ${r0(P.wrongLinesPerRun)}개로 다른 플레이어(${r0(SB.wrongLinesPerRun)}개)의 3분의 1이에요.`,
        figure: boards([[FIG.zero('0 둘레'), '0: 네 변 모두 ✕'], [FIG.dot2('두 선이 만난 점'), '두 선이 만난 점: 나머지 ✕'], [FIG.full('다 찬 숫자'), '선을 다 가진 숫자: 나머지 ✕']]),
        caption: '✕가 생기는 세 가지 자리',
        drill: ['다음 판은 선을 긋기 전에 ✕부터 20개를 쳐 보세요. 0 둘레, 다 찬 숫자 둘레, 두 선이 만난 점.', '✕를 칠 때마다 "이제 갈 길이 하나뿐인 선 끝이 생겼나?"를 봐요.', '생겼으면 그 선을 이어요.'],
        mistake: '보이는 선을 먼저 길게 잇는 것. ✕로 막혀 있지 않은 곳에서 선은 쉽게 엉뚱한 쪽으로 가요.',
      } : {
        id: 'key-cross', title: 'Wall off the paths with ✕ first', lead: 'Before drawing lines, rule out where lines can\'t go.',
        explain: [
          'A Slitherlink answer is one loop. Cross out the impossible edges first and few are left, so the lines run on their own between them. The front of 구앗\'s boards is almost all ✕.',
          'They use more ✕ than others, and draw far fewer lines that are not in the answer. A wrong ✕ doesn\'t wreck the loop; a wrong line tangles it (an inference).',
        ],
        evidence: `**${r0(P.xSharePct)}%** of their moves are ✕ (others ${r0(SB.xSharePct)}%). Cut a board into five parts and the ✕ share runs ${P.xBySlice.map((x) => `${r0(x)}%`).join(' → ')}: close to half even mid-board. Lines not in the answer: ${r0(P.wrongLinesPerRun)} per board, a third of the others' ${r0(SB.wrongLinesPerRun)}.`,
        figure: boards([[FIG.zero('Around a 0'), '0: all four sides ✕'], [FIG.dot2('Two lines meet'), 'Two lines meet: the rest ✕'], [FIG.full('A full number'), 'A number with all its lines: the rest ✕']]),
        caption: 'Three places crosses come from',
        drill: ['Next board, put down 20 crosses before any line: around 0s, around full numbers, where two lines meet.', 'After each cross, ask whether a line end now has only one way to go.', 'If so, extend that line.'],
        mistake: 'Drawing long visible lines first. Where nothing is crossed, lines easily wander the wrong way.',
      }),
      {
        id: 'replay-slither',
        title: ko ? '복기 1 — 슬리더링크 한 판' : 'Replay 1: a Slitherlink board',
        lead: ko ? `지난 지역대전 시즌(12월 7일 시즌)의 11×11 점 판이에요. ${secs(RS.ms, 'ko')}에 끝냈어요.` : `An 11×11-dot board from a finished region-war season (the 7 December season), done in ${secs(RS.ms, 'en')}.`,
        blocks: [
          { type: 'figure', node: slitherReplay(loc), wide: true },
          { type: 'p', text: ko ? '선 색은 그은 순서예요. 연한 파랑이 먼저, 진한 파랑이 나중이고, 주황은 방금 둔 수예요. 장면 1(✕부터)과 2(첫 선)를 차례로 눌러 보면 KEY 1이 바로 보여요.' : 'Line colour shows order: light blue first, dark blue last, orange the latest move. Press moments 1 (✕ first) and 2 (first line) to see KEY 1 in action.' },
        ],
      },
      keySection(loc, 2, ko ? {
        id: 'key-fix', title: '틀리면 바로, 한 수 안에 고쳐요', lead: '이상하다 싶으면 다음 수를 두기 전에 지워요.',
        explain: [
          '아무리 잘해도 가끔은 틀린 선을 그어요. 문제는 그 선 위에 다른 선을 쌓는 거예요. 몇 수 뒤에 알아차리면 쌓은 것까지 다 지워야 해요.',
          '구앗님은 틀린 선을 대부분 바로 다음 수에 지워요. 판을 보는 눈이 손보다 반 박자 늦게 따라오며 확인하는 셈이에요(짐작이에요).',
        ],
        evidence: `정답에 없는 선이 판에 남아 있던 시간은 중앙값 **${P.wrongLifeS}초, ${P.wrongLifeMoves}수**예요. 지운 횟수는 한 판 평균 ${r0(P.erasesPerRun)}번으로 다른 플레이어(${r0(SB.erasesPerRun)}번)의 4분의 1쯤이에요. 고칠 게 적고, 고칠 때는 빨라요.`,
        drill: ['선을 하나 그을 때마다 그 선 양 끝의 숫자를 한 번 봐요. 숫자보다 선이 많아졌나요?', '많아졌다면 다음 수를 두지 말고 바로 지워요.', '지운 뒤에는 그 자리에 ✕를 쳐 두면 같은 실수를 안 해요.'],
        mistake: '틀린 걸 알면서 "나중에 고치지" 하고 넘어가는 것. 그 선 위로 쌓은 선이 모두 의심스러워져요.',
      } : {
        id: 'key-fix', title: 'Wrong? Fix it within one move', lead: 'If something looks off, erase it before the next move.',
        explain: [
          'Even the best draw a wrong line now and then. The trouble is building on it: notice a few moves later and you erase all that too.',
          '구앗 removes most wrong lines on the very next move, as if their eye checks half a beat behind their hand (an inference).',
        ],
        evidence: `A line not in the answer stayed on the board for a median **${P.wrongLifeS} s, ${P.wrongLifeMoves} move**. They erase ${r0(P.erasesPerRun)} times per board, about a quarter of others (${r0(SB.erasesPerRun)}). Little to fix, and fixed fast.`,
        drill: ['After each line, glance at the numbers at both ends. More lines than the number allows?', 'If so, erase it before anything else.', 'Then cross that edge so the mistake can\'t come back.'],
        mistake: 'Knowing it\'s wrong and leaving it for later. Every line built on it becomes suspect.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-fog', title: '안개 속은 숫자 옆으로만', lead: '보이는 숫자 옆의 변을 정해서, 안개를 한 칸씩 걷어요.',
        explain: [
          '안개 슬리더에서 변을 하나 정하면 그 양쪽 칸의 안개가 걷혀요. 그래서 "어느 변을 정하느냐"가 곧 "어디를 볼 수 있게 되느냐"예요. 구앗님은 숫자가 보이는 칸 옆의 변을 거의 벗어나지 않아요.',
          '양쪽이 모두 안개인 변을 찍으면 맞아도 운이고, 틀리면 30초와 등불을 잃어요. 기록으로 보면 확실한 수가 없을 때는 찍는 대신 새벽바람(20초)을 써서 안개를 걷는 쪽을 고르는 것 같아요(짐작이에요).',
        ],
        evidence: `수의 **${r0(F.byNumberPct)}%**가 숫자가 보이는 칸 옆이었고, 양쪽이 안개인 변은 ${F.blindPct}%로 다른 플레이어(${FB.blindPct}%)의 절반이에요. 그마저 ${r0(F.blindForcedPct)}%는 이미 놓인 선이 정해 준 수였어요. 새벽바람을 쓴 판은 ${r0(F.hintUsePct)}%(다른 플레이어 ${r0(FB.hintUsePct)}%)로 더 자주 써요. 한 판 실수는 평균 ${F.mistakesPerClear}번(${FB.mistakesPerClear}번)이에요.`,
        figure: fogBars(loc),
        drill: ['판을 열면 보이는 숫자 가운데 0과 3부터 둘레 변을 정해요.', '변을 정할 때마다 새로 보인 숫자를 확인하고, 그 옆으로 이어 가요.', '보이는 것만으로 확실한 변이 없으면 찍지 말고 새벽바람을 써요.'],
        mistake: '안개 속 변을 "아마 이쪽"으로 찍는 것. 새벽바람 20초보다 실수 30초와 등불 하나가 비싸요.',
      } : {
        id: 'key-fog', title: 'In the fog, only beside the numbers', lead: 'Settle edges beside visible numbers and lift the fog a cell at a time.',
        explain: [
          'In Fog Slither, settling an edge lifts the fog from the cells on both sides, so which edge you settle decides what you get to see. 구앗 rarely leaves the edges beside visible numbers.',
          'Guessing an edge with fog on both sides is luck if right and costs 30 s and a lantern if wrong. The records suggest that with nothing certain in sight they spend dawn wind (20 s) to lift the fog rather than guess (an inference).',
        ],
        evidence: `**${r0(F.byNumberPct)}%** of their moves were beside a visible number; edges with fog on both sides were ${F.blindPct}%, half the others' ${FB.blindPct}%, and ${r0(F.blindForcedPct)}% of even those were forced by lines already on the board. They use dawn wind on ${r0(F.hintUsePct)}% of clears (others ${r0(FB.hintUsePct)}%). Mistakes: ${F.mistakesPerClear} per clear (others ${FB.mistakesPerClear}).`,
        figure: fogBars(loc),
        drill: ['When a board opens, settle the edges around visible 0s and 3s first.', 'After each edge, check the numbers it revealed and continue beside them.', 'If nothing visible makes an edge certain, don\'t guess: use dawn wind.'],
        mistake: 'Guessing a fogged edge with "probably this way". 30 s and a lantern cost more than 20 s of dawn wind.',
      }),
      {
        id: 'replay-fog',
        title: ko ? '복기 2 — 안개 슬리더 연습 판' : 'Replay 2: a Fog Slither practice board',
        lead: ko ? `10×10 연습 판이에요. 실수 없이, 새벽바람 없이 ${secs(RF.ms, 'ko')}에 끝냈어요. 안개가 걷히는 모습을 그대로 다시 보여 줘요.` : `A 10×10 practice board, done in ${secs(RF.ms, 'en')} with no mistakes and no dawn wind. The fog lifts just as it did.`,
        blocks: [
          { type: 'figure', node: fogReplay(loc), wide: true },
          { type: 'p', text: ko ? `어두운 칸이 안개예요. ${RF.moves.length}수 가운데 ✕가 ${RF.xs}개, 양쪽이 모두 안개인 변을 정한 수는 ${RF.blind}번뿐이에요. 장면 2를 눌러 그 첫 수를 보세요.` : `Dark cells are fog. Of ${RF.moves.length} moves, ${RF.xs} are ✕ and only ${RF.blind} settle an edge with fog on both sides. Press moment 2 for the first of them.` },
        ],
      },
      phaseSection('phases', ko ? '시작·퍼뜨리기·마무리' : 'Start, spread, finish', ko ? '두 게임 모두 같은 순서로 흘러가요.' : 'Both games flow in the same order.', ko ? [
        { name: '시작 — ✕와 보이는 숫자', text: [`슬리더링크는 ✕로 시작해요(복기 1에서는 처음 ${RS.moments.firstLine}수가 모두 ✕). 안개 슬리더는 보이는 숫자 옆부터.`] },
        { name: '퍼뜨리기 — 막힌 사이로 선 잇기', text: ['✕가 막아 둔 사이로 선을 이어요. 틀린 선은 다음 수에 지워요(KEY 2). 안개 슬리더에서는 새로 보인 숫자 옆으로 넓혀 가요(KEY 3).'] },
        { name: '마무리 — 고리 닫기', text: [`남은 변이 적어서 고리가 빨리 닫혀요. 슬리더링크에서 ✕의 비율은 마지막 토막에서 가장 낮아요(${r0(P.xBySlice[4])}%).`] },
      ] : [
        { name: 'Start: crosses and visible numbers', text: [`Slitherlink opens with ✕ (in replay 1, the first ${RS.moments.firstLine} moves are all ✕). Fog Slither opens beside the visible numbers.`] },
        { name: 'Spread: lines between the walls', text: ['Lines run between the crosses; a wrong one goes on the next move (KEY 2). In the fog, they widen beside newly revealed numbers (KEY 3).'] },
        { name: 'Finish: close the loop', text: [`Few edges remain, so the loop closes quickly. The ✕ share is lowest in the last fifth (${r0(P.xBySlice[4])}%).`] },
      ]),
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
        key: ko ? '선을 긋기 전에 ✕로 길을 막아요.' : 'Cross off the paths before you draw.',
        why: ko ? `구앗님 수의 ${r0(P.xSharePct)}%가 ✕예요. 길을 먼저 막아 두니 틀린 선이 다른 플레이어의 3분의 1이고, 안개 속에서도 확실한 수만 둬서 실수 없는 판이 ${r0(F.flawlessPct)}%예요.` : `${r0(P.xSharePct)}% of 구앗's moves are ✕. Walling off first leaves a third of the usual wrong lines, and only sure moves in the fog give ${r0(F.flawlessPct)}% flawless clears.`,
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
