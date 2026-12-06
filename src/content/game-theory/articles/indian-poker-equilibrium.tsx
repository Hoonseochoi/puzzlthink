// 퍼즐의 게임이론: 인디언 포커 — one hand solved by CFR+ (bet ladder 2/3/5/8/13/20), with and without the 10-fold
// penalty, whole-match simulations and aggregate records.
// Every number comes from scripts/game-theory/indian-poker.ts via ../data/indian-poker.ts.
import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { GroupedBars, Titled } from '@/components/game-theory/GTSolvedCharts';
import { IP_GT } from '../data/indian-poker';

type Loc = 'ko' | 'en';
const H = IP_GT.hand;
const NP = IP_GT.handNoPenalty;
const SIM = IP_GT.matchSim;
const R = IP_GT.records!;
const AI = R.byMode.find((m) => m.key === 'ai')!;
const FR = R.byMode.find((m) => m.key === 'friend')!;
const LV = (k: string) => R.byLevel.find((m) => m.key === k)!;

const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
const n = (v: number) => v.toLocaleString('en-US');
/** Share of openings at 8 chips or more, by the card the opener sees. */
const bigOpen = (o: { sizes: Record<string, number> }) => Object.entries(o.sizes).reduce((s, [k, v]) => s + (Number(k) >= 8 ? v : 0), 0);
const OPEN = (seen: number) => H.open.find((o) => o.seen === seen)!;
const MIN = (seen: number) => H.replyMin.find((o) => o.seen === seen)!;
const BIG = (seen: number) => H.replyBig.find((o) => o.seen === seen)!;
const PERSONA: Record<string, [string, string]> = {
  calc: ['제로(계산형)', 'ZERO (calculator)'], aggro: ['레오(공격형)', 'LEO (aggressive)'], careful: ['모아(신중형)', 'MOA (careful)'],
  bluffer: ['루나(허세형)', 'LUNA (bluffer)'], trap: ['카이(함정형)', 'KAI (trapper)'], chaser: ['베가(추격형)', 'VEGA (chaser)'],
  whim: ['미로(변덕형)', 'MIRO (whimsical)'], grinder: ['도담(버티기형)', 'DODAM (grinder)'], opener: ['하루(초반형)', 'HARU (opener)'], closer: ['녹스(후반형)', 'NOX (closer)'],
};
const personas = [...R.byPersona].sort((a, b) => a.win - b.win);

const openChart = (loc: Loc) => (
  <Titled
    title={loc === 'ko' ? '선이 8칩 이상으로 여는 확률 (상대 카드별)' : 'Opener’s chance of opening at 8 chips or more, by the card it sees'}
    note={loc === 'ko' ? '나머지는 최소 오픈(총 2칩). 페널티가 없으면 어떤 카드를 봐도 거의 0%라 막대가 보이지 않아요. 상대 카드가 2·3이면 강한 손, 10이면 거의 확실히 지는 손이에요.' : 'The rest open at the minimum (2 chips in all). Without the penalty it is almost 0% for every card, so those bars do not show. Seeing a 2 or 3 means a strong hand; seeing a 10, a near-certain loss.'}
  >
    <GTBarChart
      label={loc === 'ko' ? '상대 카드별 큰 오픈 비율' : 'Big-open share by card seen'}
      categories={H.open.map((o) => String(o.seen))}
      xLabel={loc === 'ko' ? '선이 보는 상대 카드' : 'Card the opener sees'}
      series={[
        { name: loc === 'ko' ? '10 폴드 페널티 있음 (실제 규칙)' : 'With the 10-fold penalty (our rules)', values: H.open.map((o) => 100 * bigOpen(o)) },
        { name: loc === 'ko' ? '페널티 없음' : 'Without the penalty', values: NP.open.map((o) => 100 * bigOpen(o)) },
      ]}
      max={100}
      decimals={0}
    />
  </Titled>
);
const replyChart = (loc: Loc) => (
  <Titled
    title={loc === 'ko' ? '응수하는 쪽의 폴드 확률 (상대 카드별)' : 'Responder’s chance of folding, by the card it sees'}
    note={loc === 'ko' ? '폴드하지 않으면 콜이나 레이즈. 상대 10을 보면 폴드 대신 레이즈가 섞여요.' : 'Not folding means calling or raising. Seeing a 10, raising is mixed in instead of folding.'}
  >
    <GTBarChart
      label={loc === 'ko' ? '상대 카드별 폴드 확률' : 'Fold chance by card seen'}
      categories={H.replyMin.map((r) => String(r.seen))}
      xLabel={loc === 'ko' ? '응수하는 쪽이 보는 상대 카드' : 'Card the responder sees'}
      series={[
        { name: loc === 'ko' ? '최소 오픈(2칩)을 받았을 때' : 'Facing a minimum open (2)', values: H.replyMin.map((r) => 100 * r.fold) },
        { name: loc === 'ko' ? '8칩 오픈을 받았을 때' : 'Facing an open to 8', values: H.replyBig.map((r) => 100 * r.fold) },
      ]}
      max={100}
      decimals={0}
    />
  </Titled>
);
const personaChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? 'AI 성향별 사람 승률' : 'People’s win rate against each AI persona'}
    series={[{ label: loc === 'ko' ? '사람 승률' : 'People win', color: '#e6b94f' }]}
    rows={personas.map((p) => ({ label: PERSONA[p.key]?.[loc === 'ko' ? 0 : 1] ?? p.key, values: [100 * p.win] }))}
    max={100}
    digits={1}
    note={loc === 'ko' ? `끝까지 둔 경기만, 성향마다 ${Math.min(...personas.map((p) => p.games))}~${Math.max(...personas.map((p) => p.games))}판.` : `Matches played to the end, ${Math.min(...personas.map((p) => p.games))}–${Math.max(...personas.map((p) => p.games))} per persona.`}
  />
);
const handRows = (loc: Loc) => [
  [loc === 'ko' ? '선의 기댓값 (핸드당)' : 'Opener’s value per hand', `${H.value.toFixed(2)}`, `${NP.value.toFixed(2)}`],
  [loc === 'ko' ? '폴드로 끝나는 핸드' : 'Hands ending in a fold', pct(H.fold), pct(NP.fold)],
  [loc === 'ko' ? '10을 접고 페널티를 내는 핸드' : 'Hands where a 10 is folded', pct(H.fold10, 1), pct(NP.fold10, 1)],
  [loc === 'ko' ? '평균 팟 (칩)' : 'Mean pot (chips)', H.meanPot.toFixed(1), NP.meanPot.toFixed(1)],
];
const chanceRows = () => H.winChance.map((w, i) => [String(i + 1), pct(w, 1)]);
const lengthRows = (loc: Loc) => [
  [loc === 'ko' ? `균형끼리 (시뮬레이션 ${n(SIM.matches)}경기)` : `Equilibrium vs equilibrium (${n(SIM.matches)} simulated)`, String(SIM.handsP25), String(SIM.handsMedian), String(SIM.handsP75), pct(SIM.within10)],
  [loc === 'ko' ? `AI전 (${n(AI.games)}경기)` : `vs AI (${n(AI.games)})`, String(AI.handsP25), String(AI.handsMedian), String(AI.handsP75), pct(AI.within10)],
  [loc === 'ko' ? `친구 대전 (${n(FR.games)}경기)` : `Friends (${n(FR.games)})`, String(FR.handsP25), String(FR.handsMedian), String(FR.handsP75), pct(FR.within10)],
];

const article: GTArticle = {
  slug: 'indian-poker-equilibrium',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['indianPoker'],
  related: ['bluffing', 'signaling-cheap-talk', 'minimax-mixed-strategy', 'zero-sum'],
  ko: {
    meta: {
      title: '인디언 포커의 균형 — 10 페널티가 만드는 블러프, CFR로 푼 베팅 기준 | 퍼즐의 게임이론',
      description: '더 지니어스 인디언 포커 한 핸드를 실제 규칙 그대로(선의 강제 오픈, 10 폴드 페널티) CFR+로 풀었어요. 상대 카드별 오픈·콜·폴드 기준, 10을 노리는 블러프, 페널티가 없을 때와의 비교, 그리고 3,400경기 기록의 경기 길이와 AI 성향별 승률까지.',
      keywords: ['인디언 포커 공략', '인디언 포커 전략', '인디언 포커 확률', '더 지니어스 인디언 포커', '인디언 포커 블러핑', 'CFR', '포커 게임 이론', '퍼즐의 게임이론'],
    },
    title: '인디언 포커의 균형',
    lead: '내 카드는 모르고 상대 카드만 보는 포커. 한 핸드를 끝까지 풀었더니, 블러프의 과녁은 10이었어요.',
    intro: [
      '[인디언 포커](/indian-poker)에서는 내 카드는 못 보고 상대 카드만 봐요. 그래서 내 베팅은 **상대 카드를 보고** 정해지고, 상대는 내 베팅을 보며 **자기 카드**를 짐작해요. 보통 포커와 정보가 거꾸로 흐르는 이 구조에서, 베팅은 곧 상대에게 보내는 신호예요(「[신호와 값싼 대화](/game-theory/signaling-cheap-talk)」).',
      '이 글은 PUZZLTHINK 인디언 포커의 한 핸드를 실제 규칙 그대로 풀어 본 기록이에요. 선은 반드시 2칩 이상으로 열어야 하고, 응수는 폴드·콜·레이즈 중에 고르며, **10을 들고 폴드하면 칩 10개를 더 내요.** 포커 AI를 만든 방법(CFR)으로 균형을 구하고, 10 페널티를 끈 게임과 비교한 뒤, 3,400경기 남짓의 실제 기록과 나란히 놓았어요.',
    ],
    summary: '실제 규칙의 한 핸드를 CFR+로 풀었어요: 상대 카드별 오픈·폴드 기준, 10을 노리는 블러프, 페널티의 효과, 경기 길이와 AI 성향별 승률.',
    sections: [
      {
        id: 'model',
        title: '무엇을 풀었나',
        blocks: [
          { type: 'p', text: '두 사람이 칩 20개씩 들고, 새 덱(1~10이 두 장씩, 20장)에서 한 장씩 받은 **한 핸드**를 풀었어요. 각자 상대 카드만 보고, 기본 베팅 1칩씩을 낸 뒤 선이 먼저 열어요. 실제 게임과 다르게 정한 것은 두 가지예요.' },
          { type: 'list', items: [
            '**베팅 크기**: 아무 정수가 아니라 총액 2·3·5·8·13·20(올인) 중에서만 고르게 했어요. 계산할 가지 수를 줄이려는 근사예요. 크기 사이를 더 촘촘히 해도 결론의 모양은 바뀌지 않으리라 보지만, 직접 확인하지는 않았어요.',
            '**동점**: 실제로는 팟이 다음 핸드로 넘어가지만 여기서는 반씩 나눴어요. 넘어간 팟은 다음 핸드의 승자가 가져가니, 평균으로는 양쪽에 같은 가치예요.',
          ] },
          { type: 'p', text: `보수는 칩 손익이에요. 「[흑과 백을 풀어 보면](/game-theory/solving-black-white)」과 같은 CFR+로 ${n(H.iterations)}번 반복했고, 완성된 전략의 약점을 정확히 노리는 상대가 핸드당 얻을 수 있는 칩(착취 가능성)은 ${H.exploitability.toFixed(4)}칩이에요. 사실상 정확한 균형이에요. 같은 계산을 페널티를 끈 규칙으로 한 번 더 했어요.` },
        ],
      },
      {
        id: 'information',
        title: '내 베팅은 상대 카드에 대한 말이에요',
        blocks: [
          { type: 'p', text: '먼저 정보만 정리해 볼게요. 새 덱에서 상대 카드가 k라면, 남은 19장 중 내 카드가 k보다 클 확률은 바로 셀 수 있어요. 같은 숫자는 한 장 남았고(비기면 반씩), 나머지 숫자는 두 장씩이에요. 아래가 그 값이에요. 상대가 5면 내 승률이 55.3%, 6이면 44.7%로, 5와 6 사이에서 유불리가 갈려요.' },
          { type: 'table', caption: '상대 카드별 내 쇼다운 승률 (새 덱, 비기면 절반으로 계산)', head: ['상대 카드', '내 승률'], rows: chanceRows() },
          { type: 'p', text: '중요한 건 이 표를 **상대도 똑같이 갖고 있다**는 점이에요. 상대는 내 카드를 보고 자기 승률을 알아요. 모르는 건 자기 카드뿐이고, 그 단서는 내 베팅뿐이에요. 그래서 내가 크게 걸면 상대는 "내 카드가 낮은가" 하고 읽어요. 내 베팅은 내 손이 아니라 **상대 카드에 대한 말**이에요. 정직하게 말하면(상대 카드가 낮을 때만 크게 걸면) 상대는 큰 베팅에 늘 접고, 거짓말만 하면 늘 따라와요. 균형은 그 사이 어딘가에서 정직한 말과 거짓말을 섞는 비율이에요.' },
        ],
      },
      {
        id: 'opening',
        title: '선의 오픈: 가운데는 작게, 양 끝은 크게',
        blocks: [
          { type: 'figure', node: openChart('ko') },
          { type: 'p', text: `상대 카드가 4~9면 선은 거의 항상 **최소(총 2칩)**로 열어요. 상대가 2나 3이면 내가 이길 확률이 87%, 76%라 8칩으로 크게 열어요(${pct(bigOpen(OPEN(2)))}, ${pct(bigOpen(OPEN(3)))}). 여기까지는 상식이에요. 흥미로운 건 양 끝이에요.` },
          { type: 'list', items: [
            `**상대가 1일 때**(내가 이길 확률 97%): 오히려 ${pct(OPEN(1).sizes['2'])}는 최소로 열어요. 너무 강한 손은 상대를 쫓아내지 않도록 조용히 시작하는 **슬로 플레이**예요. 나머지는 8칩이나 올인이에요.`,
            `**상대가 10일 때**(내가 이길 확률 2.6%): ${pct(bigOpen(OPEN(10)))}를 8칩 이상으로 크게 열어요. 거의 확실히 지는 손으로 크게 거는, 교과서적인 **블러프**예요.`,
          ] },
          { type: 'callout', tone: 'tip', title: '블러프의 과녁은 10이에요', text: '상대가 10을 들고 있으면, 그 사람은 자기가 10인 걸 모른 채 내 큰 베팅을 봐요. 접으면 건 칩에 더해 **10칩 페널티**를 내요. 그래서 상대 이마의 10을 봤을 때가 블러프하기 가장 좋은 순간이에요. 페널티를 끈 규칙에서는 선이 어떤 카드를 보든 거의 100% 최소로 열어요. 큰 오픈은 페널티가 만들어 낸 거예요.' },
        ],
      },
      {
        id: 'response',
        title: '응수: 언제 접나',
        blocks: [
          { type: 'figure', node: replyChart('ko') },
          { type: 'p', text: `최소 오픈을 받으면 상대 카드 1·2에는 레이즈, 4~7에는 콜, 8에는 ${pct(MIN(8).fold)}, 9에는 ${pct(MIN(9).fold)} 폴드해요. 그리고 상대 10을 보면 **100% 레이즈**해요. 역시 페널티를 노리는 블러프예요. 8칩 오픈을 받으면 폴드가 훨씬 늘어요. 상대 4에서 ${pct(BIG(4).fold)}, 6에서 ${pct(BIG(6).fold)}, 9에서 ${pct(BIG(9).fold)}이에요.` },
          { type: 'p', text: `여기서 두 번째 신호가 보여요. 큰 오픈은 "선이 본 내 카드가 낮다(그래서 선이 강하다)"이거나 "내 카드가 10이다(블러프)" 둘 중 하나예요. 어느 쪽이든 내가 질 확률이 높아 보이지만, 10이라면 접는 순간 페널티를 내요. 그래서 균형의 응수는 상대 카드가 무엇이든 **콜을 조금씩 남겨 둬요.** 6을 보고도 ${pct(BIG(6).call)}, 9를 보고도 ${pct(BIG(9).call)}는 콜해요. 상대 10을 본 응수는 8칩 오픈에도 ${pct(BIG(10).raise)}를 다시 레이즈해요.` },
          { type: 'table', caption: '한 핸드 전체: 실제 규칙과 페널티를 끈 규칙', head: ['', '실제 규칙', '페널티 없음'], rows: handRows('ko') },
          { type: 'p', text: `선의 기댓값이 핸드당 ${H.value.toFixed(2)}칩이에요. 반드시 2칩 이상 열어야 하는 의무가 반 칩만큼의 손해예요. 선은 핸드마다 번갈아 맡으니 경기 전체로는 상쇄돼요. 페널티는 게임을 크게 바꿔요. 폴드로 끝나는 핸드가 ${pct(NP.fold)}에서 ${pct(H.fold)}로, **10을 접고 페널티를 내는 핸드가 ${pct(NP.fold10, 1)}에서 ${pct(H.fold10, 1)}로** 늘어요. 누군가 10을 들고 있는 핸드는 전체의 약 19%이니, 균형에서도 그 절반 넘게 10이 접혀요. 페널티는 10을 지켜 주는 규칙이 아니라 **10을 노리는 블러프를 부르는 규칙**이에요.` },
        ],
      },
      {
        id: 'records',
        title: '실제 기록과 비교',
        blocks: [
          { type: 'p', text: `인디언 포커 기록(${R.range.from}~${R.range.to}, 집계만)에서 끝까지 둔 ${n(R.finished.toEnd)}경기를 봤어요. 균형은 한 핸드의 답이니, 비교할 수 있는 건 **경기 길이**예요. 두 사람이 매 핸드 균형대로 두면(그때그때 짧은 쪽 칩에 맞춘 균형을 따로 풀어 썼어요) 경기가 몇 핸드 만에 끝나는지 ${n(SIM.matches)}번 시뮬레이션했어요.` },
          { type: 'table', caption: '경기가 끝날 때까지 걸린 핸드 수', head: ['', '하위 25%', '중앙값', '상위 25%', '10핸드 안에 끝'], rows: lengthRows('ko') },
          { type: 'p', text: `놀랄 만큼 비슷해요. 균형끼리 두는 경기의 중앙값이 ${SIM.handsMedian}핸드, 실제 AI전이 ${AI.handsMedian}핸드, 친구 대전이 ${FR.handsMedian}핸드예요. 10핸드 안에 끝나는 비율도 셋 다 63~64%예요. 다른 점은 아래쪽 꼬리예요. 실제 경기의 4분의 1은 ${AI.handsP25}~${FR.handsP25}핸드 만에 끝나요. 균형보다 이른 올인 승부가 더 많다는 뜻이에요.` },
          { type: 'p', text: `AI전에서 사람은 보통 난이도에 ${pct(LV('normal').win, 1)}, 어려움에 ${pct(LV('hard').win, 1)} 이겼어요. 성향별로 보면 차이가 이론과 잘 맞아요.` },
          { type: 'figure', node: personaChart('ko') },
          { type: 'p', text: `사람이 가장 덜 이긴 상대는 ${PERSONA[personas[0].key][0]}(${pct(personas[0].win, 1)})예요. "정확한 확률대로만 베팅하는" 성향으로, 위 균형에 가장 가까운 상대죠. 가장 많이 이긴 상대는 ${PERSONA[personas.at(-1)!.key][0]}(${pct(personas.at(-1)!.win, 1)})로, 블러프가 가장 잦은 성향이에요. 균형보다 블러프가 많으면 **끝까지 따라가는 것만으로** 이길 수 있어요. 블러프는 적당한 비율일 때만 값이 있어요(「[블러핑](/game-theory/bluffing)」).` },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', items: [
            '**상대가 4~9면 작게 여세요.** 균형은 이 구간에서 거의 항상 최소 오픈이에요. 크게 열면 상대에게 "내 카드가 낮다"는 신호만 줘요.',
            '**상대 이마에 10이 보이면 기회예요.** 크게 열거나 다시 올리세요. 상대는 접으면 페널티를 내요. 다만 이 수는 섞어야 해요. 매번 하면 "큰 베팅 = 내가 10"이 읽혀요.',
            `**큰 베팅을 받았다고 다 접지 마세요.** 큰 베팅의 일부는 내 10을 노린 블러프예요. 균형도 상대 카드가 9일 때조차 ${pct(BIG(9).call)}는 콜해요.`,
            '**아주 강할 땐 조용히.** 상대가 1이면 균형의 절반 이상이 최소 오픈이에요. 상대가 따라올 여지를 남겨야 팟이 커져요.',
            '**덱을 세세요.** 이 계산은 매 핸드 새 덱을 가정했어요. 실제로는 20장을 10핸드에 걸쳐 쓰니, 나온 카드를 세면 균형보다 더 정확한 확률로 둘 수 있어요(「[인디언 포커 공략](/indian-poker/guide)」).',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/indian-poker.ts → src/content/game-theory/data/indian-poker.ts. 다시 돌리려면 node scripts/game-theory/indian-poker.ts --ts src/content/game-theory/data/indian-poker.ts(약 4분).',
            '규칙은 src/lib/indianPoker.ts·indianPokerRoom.ts와 같아요(기본 베팅 1, 선의 강제 오픈, 레이즈하면 차례가 넘어가고 콜하면 공개, 10 폴드 페널티 min(10, 남은 칩)). 근사는 베팅 크기 사다리와 동점 처리 두 가지예요.',
            '카드 조합 190가지(같은 숫자 포함)를 모두 정확한 확률로 넣은 CFR+로 4,000번 반복했어요. 착취 가능성은 정확한 최적 대응으로 쟀어요.',
            '경기 시뮬레이션: 짧은 쪽 칩 2~20마다 균형을 따로 풀고, 20칩씩 시작해 10핸드마다 덱을 새로 섞고 동점 팟을 넘기며 20,000경기를 돌렸어요.',
            '실제 기록은 game_results를 읽기 전용으로 집계했어요. 한쪽 칩이 0이 된 경기만, 모드·난이도·성향별로 30경기 이상인 묶음만 썼어요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Harold W. Kuhn, "A Simplified Two-Person Poker", in Contributions to the Theory of Games I, 1950' },
      { title: 'John von Neumann, Oskar Morgenstern, Theory of Games and Economic Behavior, 1944 (§19, poker and bluffing)' },
      { title: 'Martin Zinkevich, Michael Johanson, Michael Bowling, Carmelo Piccione, "Regret Minimization in Games with Incomplete Information", NIPS 2007', url: 'https://papers.nips.cc/paper/3306-regret-minimization-in-games-with-incomplete-information' },
      { title: 'Oskari Tammelin, "Solving Large Imperfect Information Games Using CFR+", arXiv:1407.5042, 2014', url: 'https://arxiv.org/abs/1407.5042' },
      { title: 'Noam Brown, Tuomas Sandholm, "Superhuman AI for heads-up no-limit poker: Libratus beats top professionals", Science 359(6374), 2018' },
    ],
  },
  en: {
    meta: {
      title: 'Indian Poker equilibrium — the bluff the 10 penalty creates, betting lines by CFR | Game theory in our puzzles',
      description: 'One hand of The Genius Indian Poker solved with CFR+ under our exact rules (a forced open, the 10-fold penalty): open, call and fold lines by the card you see, bluffs aimed at a 10, the game without the penalty, and match length and AI persona win rates from 3,400 real matches.',
      keywords: ['Indian Poker strategy', 'The Genius Indian Poker', 'Indian Poker odds', 'bluffing game theory', 'CFR', 'poker equilibrium', 'game theory'],
    },
    title: 'Indian Poker equilibrium',
    lead: 'Poker where you see only the other card. Solve one hand and the bluff turns out to aim at the 10.',
    intro: [
      'In [Indian Poker](/indian-poker) you cannot see your own card, only the other player’s. So your bet is set by **their card**, and they read your bet to guess **their own**. Information flows backwards compared with ordinary poker, and every bet becomes a signal to the other side (see [signaling and cheap talk](/game-theory/signaling-cheap-talk)).',
      'This article solves one hand of PUZZLTHINK’s Indian Poker under the real rules: the opener must bet at least 2 chips, the reply is fold, call or raise, and **folding a 10 costs ten extra chips.** We find the equilibrium with CFR, the method behind poker AIs, compare it with the penalty switched off, and set it beside a little over 3,400 real matches.',
    ],
    summary: 'One hand under our rules, solved by CFR+: open and fold lines by the card you see, bluffs aimed at a 10, what the penalty changes, match length and AI persona win rates.',
    sections: [
      {
        id: 'model',
        title: 'What we solved',
        blocks: [
          { type: 'p', text: 'Two players with 20 chips each, **one hand** dealt from a fresh deck (1–10 twice, 20 cards). Each sees only the other card, both ante 1, and the opener acts first. Two things differ from the real game:' },
          { type: 'list', items: [
            '**Bet sizes**: totals of 2, 3, 5, 8, 13 or 20 (all-in) instead of any whole number, to keep the tree small. We expect a finer ladder to keep the same shape, but did not check it.',
            '**Ties**: the pot is split here; in the game it carries to the next hand, which the next winner takes, the same value to both sides on average.',
          ] },
          { type: 'p', text: `The payoff is chips. With the same CFR+ as in [Solving Black & White](/game-theory/solving-black-white) and ${n(H.iterations)} iterations, a perfect exploiter could gain ${H.exploitability.toFixed(4)} chips per hand against the result: an equilibrium for all practical purposes. We ran the same solve again with the penalty switched off.` },
        ],
      },
      {
        id: 'information',
        title: 'Your bet talks about their card',
        blocks: [
          { type: 'p', text: 'Start with information alone. From a fresh deck, if the other card is k, the chance that yours (one of the 19 left) is higher is easy to count: one card of the same number is left (a tie counts half) and two of each other number. Here are the values. Seeing a 5 you win 55.3%, seeing a 6 44.7%: the line between good and bad runs between 5 and 6.' },
          { type: 'table', caption: 'My showdown chance by the card I see (fresh deck, ties count half)', head: ['Card seen', 'My chance'], rows: chanceRows() },
          { type: 'p', text: 'The point is that **the other player has the same table**. They see your card and know their own chances; what they lack is their own card, and their only clue is your bet. So when you bet big they read "my card must be low". Your bet is not about your hand: **it talks about their card**. Speak honestly (bet big only when their card is low) and they always fold to big bets; only lie and they always call. The equilibrium is the mix of truth and lies somewhere in between.' },
        ],
      },
      {
        id: 'opening',
        title: 'The open: small in the middle, big at both ends',
        blocks: [
          { type: 'figure', node: openChart('en') },
          { type: 'p', text: `Seeing a 4 to 9, the opener almost always opens at the **minimum (2 chips in all)**. Seeing a 2 or 3 (an 87% or 76% chance to win), it opens big to 8 (${pct(bigOpen(OPEN(2)))} and ${pct(bigOpen(OPEN(3)))}). So far, common sense. The ends are what is interesting.` },
          { type: 'list', items: [
            `**Seeing a 1** (a 97% chance to win): ${pct(OPEN(1).sizes['2'])} of the time it opens at the minimum: a **slow play**, starting quietly so as not to chase the other player away. The rest is 8 or all-in.`,
            `**Seeing a 10** (a 2.6% chance to win): ${pct(bigOpen(OPEN(10)))} of the time it opens at 8 or more. A big bet with a near-certain loser: a textbook **bluff**.`,
          ] },
          { type: 'callout', tone: 'tip', title: 'The bluff aims at the 10', text: 'A player holding a 10 does not know it, and sees your big bet. Folding costs their bet plus **a ten-chip penalty**. So the 10 on their forehead is the best moment to bluff. With the penalty switched off, the opener opens at the minimum almost 100% of the time whatever it sees: the big opens are the penalty’s doing.' },
        ],
      },
      {
        id: 'response',
        title: 'The reply: when to fold',
        blocks: [
          { type: 'figure', node: replyChart('en') },
          { type: 'p', text: `Facing a minimum open, the responder raises when it sees a 1 or 2, calls with 4 to 7, and folds ${pct(MIN(8).fold)} of the time seeing an 8 and ${pct(MIN(9).fold)} seeing a 9. And seeing a 10 it **raises 100%**: again a bluff aimed at the penalty. Facing an open to 8, folds rise steeply: ${pct(BIG(4).fold)} seeing a 4, ${pct(BIG(6).fold)} seeing a 6, ${pct(BIG(9).fold)} seeing a 9.` },
          { type: 'p', text: `A second signal shows here. A big open means either "the card the opener sees, mine, is low (so it is strong)" or "my card is a 10 (a bluff)". Either way losing looks likely, but if it is a 10, folding costs the penalty. So the equilibrium reply **keeps some calls whatever it sees**: ${pct(BIG(6).call)} seeing a 6, ${pct(BIG(9).call)} even seeing a 9. And a responder that sees a 10 re-raises an open to 8 ${pct(BIG(10).raise)} of the time.` },
          { type: 'table', caption: 'One whole hand: our rules and without the penalty', head: ['', 'Our rules', 'No penalty'], rows: handRows('en') },
          { type: 'p', text: `The opener is worth ${H.value.toFixed(2)} chips per hand: the duty to open for 2 or more costs half a chip. Openers alternate, so it evens out over a match. The penalty changes the game a lot: hands ending in a fold go from ${pct(NP.fold)} to ${pct(H.fold)}, and **hands where a 10 is folded from ${pct(NP.fold10, 1)} to ${pct(H.fold10, 1)}**. About 19% of hands have a 10 in them, so even at equilibrium more than half of those 10s get folded. The penalty does not protect the 10; **it invites bluffs at the 10**.` },
        ],
      },
      {
        id: 'records',
        title: 'Against the records',
        blocks: [
          { type: 'p', text: `We took the ${n(R.finished.toEnd)} Indian Poker matches played to the end (${R.range.from} to ${R.range.to}, aggregates only). The equilibrium answers one hand, so what can be compared is **match length**. We simulated ${n(SIM.matches)} matches in which both players play the equilibrium every hand (solved separately for each shorter stack) and counted hands.` },
          { type: 'table', caption: 'Hands until a match ends', head: ['', '25th pct', 'Median', '75th pct', 'Over within 10 hands'], rows: lengthRows('en') },
          { type: 'p', text: `Strikingly close: the median is ${SIM.handsMedian} hands at equilibrium, ${AI.handsMedian} against the AI and ${FR.handsMedian} between friends, and 63–64% of matches end within 10 hands in all three. The difference is the short tail: a quarter of real matches end within ${AI.handsP25}–${FR.handsP25} hands, so early all-in showdowns are more common than at equilibrium.` },
          { type: 'p', text: `Against the AI people won ${pct(LV('normal').win, 1)} at Normal and ${pct(LV('hard').win, 1)} at Hard. By persona, the differences fit the theory well.` },
          { type: 'figure', node: personaChart('en') },
          { type: 'p', text: `People won least against ${PERSONA[personas[0].key][1]} (${pct(personas[0].win, 1)}), the persona that "bets by the exact odds", the closest to the equilibrium above. They won most against ${PERSONA[personas.at(-1)!.key][1]} (${pct(personas.at(-1)!.win, 1)}), the persona that bluffs most. Bluff more than the equilibrium and **simply calling down** beats you: a bluff is worth something only in the right proportion (see [bluffing](/game-theory/bluffing)).` },
        ],
      },
      {
        id: 'advice',
        title: 'Using it at the table',
        blocks: [
          { type: 'list', items: [
            '**Open small when you see a 4 to 9.** The equilibrium almost always opens at the minimum there; a big open only tells the other side its card is low.',
            '**A 10 on their forehead is your chance.** Open big or raise again: folding costs them the penalty. But mix it; do it every time and "big bet = I hold a 10" gets read.',
            `**Do not fold to every big bet.** Part of them are bluffs aimed at your possible 10. The equilibrium calls ${pct(BIG(9).call)} of the time even seeing a 9.`,
            '**Go quietly when very strong.** Seeing a 1, the equilibrium opens at the minimum more than half the time; leave room for the other side to follow and the pot grows.',
            '**Count the deck.** This solve assumes a fresh deck each hand. In the game the 20 cards last ten hands, so counting what has been shown lets you play with sharper odds than this equilibrium ([Indian Poker guide](/indian-poker/guide)).',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/indian-poker.ts → src/content/game-theory/data/indian-poker.ts. Rerun with node scripts/game-theory/indian-poker.ts --ts src/content/game-theory/data/indian-poker.ts (about 4 minutes).',
            'Rules as in src/lib/indianPoker.ts and indianPokerRoom.ts (ante 1, forced open, a raise passes the turn, a call shows down, a folded 10 pays min(10, chips left)). The two approximations are the bet ladder and the tie rule.',
            'CFR+ over all 190 card pairs (doubles included) with exact probabilities, 4,000 iterations; exploitability measured with an exact best response.',
            'Match simulation: an equilibrium solved for every shorter stack from 2 to 20, 20 chips each, the deck reshuffled every ten hands, tied pots carried, 20,000 matches.',
            'Records: read-only aggregates of game_results, only matches where one side reached 0 chips, groups of 30 matches or more by mode, level and persona.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Harold W. Kuhn, "A Simplified Two-Person Poker", in Contributions to the Theory of Games I, 1950' },
      { title: 'John von Neumann, Oskar Morgenstern, Theory of Games and Economic Behavior, 1944 (§19, poker and bluffing)' },
      { title: 'Martin Zinkevich, Michael Johanson, Michael Bowling, Carmelo Piccione, "Regret Minimization in Games with Incomplete Information", NIPS 2007', url: 'https://papers.nips.cc/paper/3306-regret-minimization-in-games-with-incomplete-information' },
      { title: 'Oskari Tammelin, "Solving Large Imperfect Information Games Using CFR+", arXiv:1407.5042, 2014', url: 'https://arxiv.org/abs/1407.5042' },
      { title: 'Noam Brown, Tuomas Sandholm, "Superhuman AI for heads-up no-limit poker: Libratus beats top professionals", Science 359(6374), 2018' },
    ],
  },
};

export default article;
