// 퍼즐의 게임이론: 러시안 룰렛 — exact odds over the 15 loadings for each decision, strategy-level simulations on the
// game's own engine (plans written for the article, not the site's AI) and aggregate records.
// Every number comes from scripts/game-theory/russian-roulette.ts via ../data/russian-roulette.ts.
import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { GroupedBars, Titled } from '@/components/game-theory/GTSolvedCharts';
import { RR_GT } from '../data/russian-roulette';

type Loc = 'ko' | 'en';
const O = RR_GT.odds;
const M = (focal: string, table: string) => RR_GT.matrix.find((m) => m.focal === focal)!.vs.find((v) => v.table === table)!;
const R = RR_GT.records!;
const AI = R.byMode.find((m) => m.key === 'ai')!;
const FR = R.byMode.find((m) => m.key === 'friend')!;
const LV = (k: string) => R.byLevel.find((m) => m.key === k)!;
const SEAT: number[] = [...RR_GT.seatScout];

const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
const fr = (f: { num: number; den: number }) => `${f.num}/${f.den}`;
const PLANS = ['casual', 'penny', 'scout', 'late', 'blind'] as const;
const PLAN_NAME: Record<string, [string, string]> = {
  casual: ['아무렇게나', 'Casual'],
  penny: ['1크레딧 공개 조사만', 'Penny'],
  scout: ['확인하고 바로 돌리기', 'Scout'],
  late: ['확인하고 끝에 돌리기', 'Late'],
  blind: ['확인 없이 돌리기', 'Blind'],
};
const PLAN_DESC: Record<string, [string, string]> = {
  casual: ['살 수 있는 행동 중 아무거나 골라요.', 'Picks any affordable move at random.'],
  penny: ['매 차례 1크레딧 공개 조사만 해요. 가장 오래 버티지만 본 것을 모두에게 보여 줘요.', 'Publicly inspects for 1 credit every turn: lasts longest, but shows everyone what it sees.'],
  scout: ['자기 약실과 바로 앞 약실을 비공개로 확인하고, 장전돼 있으면 곧바로 안전한 쪽으로 돌려요. 그 밖에는 자기와 상관없는 쌍에 1크레딧 조작으로 차례를 넘겨요.', 'Privately checks its own chamber and the one before it; if loaded, turns to safety at once. Otherwise passes with a 1-credit manipulation on a pair away from it.'],
  late: ['scout처럼 확인하지만, 장전돼 있어도 크레딧이 4개 이하가 될 때까지 돌리지 않아요.', 'Checks like Scout but, even when loaded, waits to turn until it has 4 credits or fewer.'],
  blind: ['보지 않고 차례의 절반은 1칸 돌려요. 나머지는 1크레딧 공개 조사.', 'Turns one step half the time without looking; otherwise a 1-credit public inspection.'],
};

const matrixRows = (loc: Loc) => PLANS.map((f) => [PLAN_NAME[f][loc === 'ko' ? 0 : 1], ...PLANS.map((t) => pct(M(f, t).survival))]);
const vsChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '내 생존율: 나머지 5명이 "아무렇게나"일 때와 "확인하고 바로 돌리기"일 때' : 'My survival when the other five play Casual, and when they play Scout'}
    series={[{ label: loc === 'ko' ? '상대가 모두 아무렇게나' : 'Table of Casual', color: '#9aa4b8' }, { label: loc === 'ko' ? '상대가 모두 확인하고 바로 돌리기' : 'Table of Scout', color: '#238ca8' }]}
    rows={PLANS.map((f) => ({ label: PLAN_NAME[f][loc === 'ko' ? 0 : 1], values: [100 * M(f, 'casual').survival, 100 * M(f, 'scout').survival] }))}
    max={100}
    note={loc === 'ko' ? `기준선은 4/6 = 66.7%. 조합마다 ${RR_GT.games.toLocaleString('en-US')}판, 내 자리는 무작위.` : `The baseline is 4/6 = 66.7%. ${RR_GT.games.toLocaleString('en-US')} games per pairing, my seat random.`}
  />
);
const seatChart = (loc: Loc) => (
  <Titled
    title={loc === 'ko' ? '모두 "확인하고 바로 돌리기"일 때 자리별 생존율' : 'Survival by seat when everyone plays Scout'}
    note={loc === 'ko' ? '1라운드를 시작하는 자리가 1번, 시계 방향으로 2~6번. 라운드마다 시작 자리가 한 칸씩 옮겨 가요. 기준선 66.7%.' : 'Seat 1 starts round 1, seats 2–6 follow clockwise; the starting seat moves one place each round. Baseline 66.7%.'}
  >
    <GTBarChart
      label={loc === 'ko' ? '자리별 생존율' : 'Survival by seat'}
      categories={SEAT.map((_, i) => (loc === 'ko' ? `${i + 1}번` : `Seat ${i + 1}`))}
      series={[{ name: loc === 'ko' ? '생존율' : 'Survival', values: SEAT.map((x) => 100 * x) }]}
      max={100}
      decimals={0}
    />
  </Titled>
);
const stateRows = (loc: Loc) => {
  const k = loc === 'ko';
  return [
    [k ? '아무것도 모를 때' : 'Knowing nothing', fr(O.prior), pct(O.prior.p, 1)],
    [k ? '내 쪽 쌍을 봤더니 둘 다 빈칸' : 'Own pair seen: both empty', fr(O.ownPair.bothEmpty), k ? '0 (안전)' : '0 (safe)'],
    [k ? '내 쪽 쌍: 내 칸 빈칸, 앞 칸 장전' : 'Own pair: mine empty, the one before loaded', fr(O.ownPair.mineEmptyNextLoaded), k ? '0 (단, 1칸 회전이 오면 맞아요)' : '0 (but a one-step turn brings it to you)'],
    [k ? '내 쪽 쌍: 내 칸 장전, 앞 칸 빈칸' : 'Own pair: mine loaded, the one before empty', fr(O.ownPair.mineLoadedNextEmpty), k ? '1 → 1칸 돌리면 0' : '1 → 0 after a one-step turn'],
    [k ? '내 쪽 쌍: 둘 다 장전' : 'Own pair: both loaded', fr(O.ownPair.bothLoaded), k ? '1 → 2칸 돌리면 0' : '1 → 0 after a two-step turn'],
    [k ? '남의 쌍 공개: 둘 다 빈칸' : 'Another pair shown: both empty', fr({ num: O.otherPair[0].ways, den: 15 }), pct(O.otherPair[0].mine.p)],
    [k ? '남의 쌍 공개: 한 칸 장전' : 'Another pair shown: one loaded', fr({ num: O.otherPair[1].ways + O.otherPair[2].ways, den: 15 }), pct(O.otherPair[1].mine.p)],
    [k ? '남의 쌍 공개: 둘 다 장전' : 'Another pair shown: both loaded', fr({ num: O.otherPair[3].ways, den: 15 }), '0'],
    [k ? '모르는 채로 1칸·2칸 돌린 뒤' : 'After a blind one- or two-step turn', fr(O.blindTurn1), pct(O.blindTurn1.p, 1)],
    [k ? '내 칸 장전만 알고 1칸 돌린 뒤' : 'Mine known loaded, then a one-step turn', fr(O.escapeBlind), pct(O.escapeBlind.p)],
  ];
};
const recRows = (loc: Loc) => [
  [loc === 'ko' ? `AI전 전체` : 'vs AI, all', String(AI.games), pct(AI.survival, 1)],
  [loc === 'ko' ? 'AI전 보통' : 'vs AI, Normal', String(LV('normal').games), pct(LV('normal').survival, 1)],
  [loc === 'ko' ? 'AI전 어려움' : 'vs AI, Hard', String(LV('hard').games), pct(LV('hard').survival, 1)],
  [loc === 'ko' ? '친구 방' : 'Friend rooms', String(FR.games), pct(FR.survival, 1)],
  [loc === 'ko' ? '기준선 (6명 중 4명)' : 'Baseline (4 of 6)', '—', '66.7%'],
];
const roundRows = (loc: Loc) => R.byRound.map((r) => [loc === 'ko' ? `${r.key}라운드` : `Round ${r.key}`, String(r.games), pct(r.survival, 1)]);
const best = SEAT.indexOf(Math.max(...SEAT)), worst = SEAT.indexOf(Math.min(...SEAT));

const article: GTArticle = {
  slug: 'russian-roulette-odds',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['russianRoulette'],
  related: ['zero-sum', 'public-goods', 'signaling-cheap-talk', 'backward-induction', 'chicken-game'],
  ko: {
    meta: {
      title: '러시안 룰렛, 용감한 선택의 값 — 15가지 장전으로 센 정확한 확률과 전략 시뮬레이션 | 퍼즐의 게임이론',
      description: '데블스 플랜 러시안 룰렛(우리 규칙)의 결정마다 정확한 생존 확률을 15가지 장전 경우로 셌어요. 모르고 돌리는 회전이 왜 아무것도 바꾸지 못하는지, 언제 아무것도 안 하는 "용감한 선택"이 맞는지, 게임 엔진으로 돌린 전략 비교와 실제 생존율까지.',
      keywords: ['러시안 룰렛 공략', '데블스 플랜 러시안 룰렛', '러시안 룰렛 확률', '러시안 룰렛 전략', '데블스 플랜 3 감옥 매치', '제로섬 게임', '게임 이론', '퍼즐의 게임이론'],
    },
    title: '러시안 룰렛, 용감한 선택의 값',
    lead: '총알은 늘 두 발, 탈락은 늘 두 명. 위험은 줄일 수 없고 옮길 수만 있어요. 그렇다면 언제 크레딧을 쓰고, 언제 버텨야 할까요.',
    intro: [
      '[러시안 룰렛](/russian-roulette)은 6명이 크레딧 16개로 약실을 조사하고, 총구를 돌리고, 몰래 약실을 바꾸는 추리 게임이에요. 세 명이 크레딧을 다 쓰는 순간 격발해서, 총알 두 발을 맞은 두 명이 탈락해요. 실제 총기와는 아무 관련이 없는 두뇌 게임이에요.',
      '이 글은 결정마다 생존 확률을 정확히 세어 봤어요. 두 발이 들어가는 방법은 C(6,2) = **15가지**뿐이고 모두 같은 확률이라, 무엇을 알고 무엇을 했을 때의 확률을 분수로 정확히 구할 수 있어요. 그다음 게임 엔진 그대로 판 전체를 돌려 어떤 습관이 살아남는지 보고, PUZZLTHINK의 실제 생존 기록과 비교했어요.',
    ],
    summary: '15가지 장전으로 센 결정별 정확한 생존 확률, 모르고 돌리는 회전의 무의미함, 엔진으로 비교한 다섯 가지 습관과 실제 생존율.',
    sections: [
      {
        id: 'constant-sum',
        title: '언제나 두 명: 위험은 옮길 수만 있어요',
        blocks: [
          { type: 'p', text: '격발은 첫 번째 약실이 총구가 향한 사람에게, 두 번째 약실이 그 시계 방향 옆 사람에게… 한 칸씩 짝지어 나가요. 약실 여섯 개가 여섯 자리에 하나씩 대응하니, 장전된 두 칸은 **언제나 서로 다른 두 사람**을 맞혀요. 누가 무엇을 하든 탈락은 정확히 두 명, 생존은 네 명이에요. 여섯 사람의 생존 확률을 더하면 늘 4예요.' },
          { type: 'p', text: '그래서 이 게임은 생존을 두고 보면 **합이 일정한 게임**(「[제로섬 게임](/game-theory/zero-sum)」)이에요. 내 생존 확률이 오르면 그만큼 누군가의 확률이 내려가요. 총구 회전은 위험을 없애는 게 아니라 **옆으로 미는** 행동이에요. 총구를 시계 방향으로 1칸 돌리면 모든 사람이 바로 앞(반시계 방향) 사람의 약실을 넘겨받아요. 내 총알은 내 시계 방향 옆 사람에게 가요.' },
          { type: 'p', text: '반대로 공개 조사는 모두가 보는 정보예요. 1크레딧으로 싸지만 내가 본 것을 남들도 봐요. 정보가 공짜로 퍼지는 구조는 「[공공재 게임](/game-theory/public-goods)」과 닮았어요. 누구나 남이 조사해 주기를 기다리고 싶어지죠.' },
        ],
      },
      {
        id: 'odds',
        title: '아는 것마다의 정확한 확률',
        blocks: [
          { type: 'p', text: '약실은 "나를 향하는 칸"을 0으로, 그 앞 칸(총구가 1칸 돌면 나에게 오는 칸)을 1로 세요. 15가지 장전을 모두 늘어놓고 각 상황에서 내 칸이 장전된 경우를 셌어요.' },
          { type: 'table', caption: '내가 아는 것과 내 약실이 장전돼 있을 확률 (15가지 장전 기준)', head: ['상황', '그 상황이 될 확률', '내가 맞을 확률'], rows: stateRows('ko') },
          { type: 'p', text: `표에서 가장 중요한 줄은 아래에서 두 번째예요. **아무것도 모르는 채 총구를 돌리면, 새로 받은 약실이 장전돼 있을 확률도 정확히 ${fr(O.blindTurn1)}**이에요. 1칸이든 2칸이든 같아요. 3~4크레딧을 내고 위험을 그대로 산 셈이에요. 반대로 내 약실이 장전된 걸 알면 1칸만 돌려도 맞을 확률이 ${fr(O.escapeBlind)}로 떨어지고, 앞 칸까지 함께 봤다면(비공개 조사 2크레딧) 크레딧 4개로 **반드시** 빈칸으로 옮길 수 있어요. 앞 칸이 장전돼 있으면 2칸을 돌리면 되고, 두 발이 다 보였으니 2칸 앞은 빈칸이거든요.` },
          { type: 'p', text: '남의 쌍이 공개되면 내 위험도 바뀌어요. 그 두 칸이 모두 비었으면 총알 두 발이 남은 네 칸에 있으니 내 위험은 1/2로 **올라가요.** 한 칸이 장전이면 1/4, 둘 다 장전이면 0이에요. 평균하면 다시 1/3이에요. 남이 산 정보는 나에게 좋은 소식일 수도, 나쁜 소식일 수도 있어요.' },
        ],
      },
      {
        id: 'brave',
        title: '"용감한 선택"이 맞는 때',
        blocks: [
          { type: 'p', text: '여기서 "용감한 선택"은 위험을 그대로 두고 가장 싼 행동으로 차례를 넘기는 거예요. 확률로 보면 그게 맞는 경우가 셋이에요.' },
          { type: 'list', ordered: true, items: [
            `**아무것도 모를 때.** 모르고 돌리는 회전은 내 위험을 ${fr(O.prior)}에서 ${fr(O.blindTurn1)}로 바꿀 뿐이에요. 크레딧을 쓸 거라면 돌리기가 아니라 보는 데 쓰세요. 보고 나서 돌리면 위험이 0이 될 수 있지만, 보지 않고 돌리면 0이 될 방법이 없어요.`,
            '**내 칸이 빈칸이라는 걸 알 때.** 이때 할 일은 남에게 정보를 주지 않고 차례를 넘기는 거예요. 내 쪽 쌍을 공개 조사하면, 앞 칸에 총알이 있는 걸 본 누군가가 총구를 돌려 그 총알을 내게 보낼 수 있어요.',
            '**누가 위험을 떠넘겨도 받아칠 크레딧이 있을 때.** 회전은 공개 행동이라 모두가 봐요. 크레딧이 남아 있으면 나중에 다시 밀어낼 수 있으니, 첫 신호에 서둘러 4크레딧을 쓸 필요는 없어요.',
          ] },
          { type: 'callout', tone: 'warn', title: '반대로, 절대 버티면 안 되는 순간', text: `내 반시계 방향 바로 옆 사람이 비공개 조사를 하고 곧바로 1칸을 돌렸다면, 그 사람의 약실이 지금 내 약실이에요. 그 사람이 장전된 걸 보고 돌렸다면 내 위험은 1, 모르고 돌렸다면 ${fr(O.afterNeighbourTurn.ifBlind)}이에요. **"보고 나서 돌렸다"는 사실 자체가 신호**예요(「[신호와 값싼 대화](/game-theory/signaling-cheap-talk)」). 이때는 확인하거나 다시 밀어내야 해요.` },
        ],
      },
      {
        id: 'simulation',
        title: '판 전체: 어떤 습관이 살아남나',
        blocks: [
          { type: 'p', text: '한 번의 결정을 넘어, 판 전체에서 어떤 습관이 유리한지 보려고 게임 엔진(실제 행동 판정과 격발 규칙)으로 수십만 판을 돌렸어요. 각 자리는 아래 다섯 계획 중 하나로 두고, 볼 수 있는 것(공개 조사, 자기 비공개 조사, 총구, 자기 크레딧)만 봐요. 이 계획들은 이 글을 위해 만든 것이고 사이트 AI의 판단 방식이 아니에요.' },
          { type: 'list', items: PLANS.map((p) => `**${PLAN_NAME[p][0]}**: ${PLAN_DESC[p][0]}`) },
          { type: 'figure', node: vsChart('ko') },
          { type: 'table', caption: '행: 내 계획, 열: 나머지 5명의 계획. 값은 내 생존율', head: ['내 계획 \\ 상대', ...PLANS.map((p) => PLAN_NAME[p][0])], rows: matrixRows('ko') },
          { type: 'p', text: `"확인하고 바로 돌리기"는 어떤 테이블에서도 기준선(66.7%) 근처이거나 그보다 높아요. 아무렇게나 두는 테이블에서 ${pct(M('scout', 'casual').survival)}, 1크레딧 공개 조사만 하는 테이블에서는 ${pct(M('scout', 'penny').survival)}로 한 번도 맞지 않았어요. 공개 조사가 쌓여 장전 위치가 모두 드러나는데 그 사람들은 돌리지 않으니, 마지막 한 번만 피하면 되거든요.` },
          { type: 'p', text: `"확인하고 끝에 돌리기"는 확인하는 테이블에서 ${pct(M('late', 'scout').survival)}로 가장 나빠요. 끝까지 기다리면 그사이 다른 사람들의 회전이 총알을 계속 옮겨 놓고, 내가 돌리려 할 때는 남은 크레딧이 모자라거나 이미 격발이 와요. 「[역진 귀납](/game-theory/backward-induction)」으로 끝부터 읽으면 "마지막 한 수가 중요하다"고 생각하기 쉽지만, 이 게임에서 마지막 행동은 **세 번째로 크레딧을 다 쓰는 사람**의 것이고, 그게 누구일지는 미리 알 수 없어요.` },
          { type: 'p', text: '모두가 서로에게 맞춰 습관을 바꾸면 어떻게 될까요. 다섯 계획을 섞은 테이블에서 성적이 좋은 계획의 비중을 조금씩 늘리는 복제자 동역학을 돌렸더니 **"확인하고 바로 돌리기"만 남았어요**(비중 100%). 모두가 그렇게 두면 각자의 생존율은 다시 기준선 근처(약 67%)로 돌아와요. 합이 일정한 게임이니 모두가 잘하면 아무도 앞서지 못해요. 다만 그 계획을 버리는 사람은 손해를 봐요.' },
          { type: 'figure', node: seatChart('ko') },
          { type: 'p', text: `같은 계획끼리 두어도 자리에 따라 차이가 있었어요. 모두 "확인하고 바로 돌리기"일 때 ${best + 1}번 자리 생존율이 ${pct(SEAT[best])}, ${worst + 1}번 자리는 ${pct(SEAT[worst])}였어요. 왜 그런지는 이 시뮬레이션만으로 단정하기 어렵고, 이 계획끼리의 결과라 다른 습관이 섞이면 달라질 수 있어요. 다만 "자리 순서도 생존에 영향을 준다"는 점은 기억해 둘 만해요.` },
        ],
      },
      {
        id: 'records',
        title: '실제 기록과 비교',
        blocks: [
          { type: 'p', text: `러시안 룰렛 기록(${R.range.from}~${R.range.to}, 집계만)에서 사람의 생존율을 봤어요. 기준선은 6명 중 4명, 66.7%예요.` },
          { type: 'table', caption: '사람의 생존율', head: ['', '판 수', '생존율'], rows: recRows('ko') },
          { type: 'p', text: `AI전에서 사람은 ${pct(AI.survival, 1)}로 기준선과 거의 같아요. 시뮬레이션에서 "확인하고 바로 돌리기"가 아무렇게나 두는 테이블을 상대로 ${pct(M('scout', 'casual').survival)}까지 올라간 걸 생각하면, 사람들은 정보를 생존으로 바꾸는 데 아직 서툴러요. 보통(${pct(LV('normal').survival, 1)})과 어려움(${pct(LV('hard').survival, 1)})의 차이도 작아요. 어려움 AI는 자기 약실을 확인하고 위험하면 돌리는 수를 더 자주 두는데, 합이 일정한 게임이라 AI가 잘 피할수록 그 위험은 사람 쪽으로 밀려와요.` },
          { type: 'table', caption: 'AI전: 격발이 온 라운드별 사람 생존율', head: ['격발 라운드', '판 수', '생존율'], rows: roundRows('ko') },
          { type: 'p', text: `AI전은 평균 ${AI.rounds.toFixed(1)}라운드에 격발이 와요. 시뮬레이션에서 모두가 확인하고 돌리는 테이블은 평균 ${M('scout', 'scout').rounds.toFixed(1)}라운드, 아무렇게나 두는 테이블은 ${M('casual', 'casual').rounds.toFixed(1)}라운드였어요. 라운드별 생존율은 판 수가 적은 칸이 있어 뚜렷한 흐름을 말하기는 어려워요.` },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', items: [
            '**돌리기 전에 보세요.** 모르고 돌리는 회전은 위험을 1/3에서 1/3로 바꿀 뿐이에요. 크레딧 2개로 내 칸과 앞 칸을 비공개로 보면, 장전돼 있어도 크레딧 4개 안에서 반드시 빠져나갈 수 있어요.',
            '**알았으면 바로 움직이세요.** 끝까지 기다린 계획이 가장 많이 맞았어요. 격발 시점은 세 번째로 크레딧을 다 쓰는 사람이 정하니, "마지막에 돌리겠다"는 계획은 그 마지막이 언제인지 모르는 계획이에요.',
            '**안전할 땐 조용히.** 내 칸이 빈칸이면 남에게 정보를 주지 않는 가장 싼 행동으로 차례를 넘기세요. 내 쪽 쌍을 공개하면 앞 칸 총알을 나에게 돌려보낼 이유를 남에게 줘요.',
            '**옆 사람의 회전을 읽으세요.** 반시계 방향 옆 사람이 확인하고 곧바로 1칸 돌렸다면 그 총알은 지금 내 앞에 있어요.',
            '**남의 공개 조사에 내 위험이 올라갈 수도 있어요.** 남의 쌍이 둘 다 비었다면 내 위험은 1/2예요. 그때가 확인할 때예요.',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/russian-roulette.ts → src/content/game-theory/data/russian-roulette.ts. 다시 돌리려면 node scripts/game-theory/russian-roulette.ts --ts src/content/game-theory/data/russian-roulette.ts(약 1분).',
            '확률: src/lib/russianRoulette.ts의 장전(두 칸 무작위)과 격발 규칙(약실 c가 총구 + c번 자리로)을 따라 15가지 장전을 모두 세었어요. 조작으로 바뀐 약실은 이 표에 넣지 않았어요(보이지 않으니 아무도 계산에 넣을 수 없어요).',
            '시뮬레이션: newRussianRoulette, applyRRAction, passEmptyPlayers로 계획 조합마다 20,000판, 내 자리는 무작위. 복제자 동역학은 단계마다 계획별 3,000판씩 40단계예요.',
            '계획은 사람이 볼 수 있는 정보만 써요. 남의 크레딧, 조작 풀, 남의 비공개 조사 결과는 보지 않아요. 이 계획들은 사이트 AI의 판단 방식이 아니에요.',
            '실제 기록은 game_results를 읽기 전용으로 모드·난이도·격발 라운드별로 집계했어요(격발 라운드는 AI전만 기록돼요).',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'John von Neumann, Oskar Morgenstern, Theory of Games and Economic Behavior, 1944 (constant-sum games)' },
      { title: 'Michael P. Wellman, "Methods for Empirical Game-Theoretic Analysis", AAAI 2006', url: 'https://cdn.aaai.org/AAAI/2006/AAAI06-248.pdf' },
      { title: 'Peter D. Taylor, Leo B. Jonker, "Evolutionarily stable strategies and game dynamics", Mathematical Biosciences 40, 1978' },
      { title: 'Michael Spence, "Job Market Signaling", Quarterly Journal of Economics 87(3), 1973' },
      { title: 'Paul Samuelson, "The Pure Theory of Public Expenditure", Review of Economics and Statistics 36(4), 1954' },
    ],
  },
  en: {
    meta: {
      title: 'Russian Roulette, the price of the brave choice — exact odds over 15 loadings and strategy simulations | Game theory in our puzzles',
      description: 'Exact survival odds for every decision in our Russian Roulette (The Devil’s Plan), counted over the 15 possible loadings: why a blind turn changes nothing, when doing nothing is the right "brave" choice, five habits compared on the game’s engine, and real survival rates.',
      keywords: ["Russian Roulette game strategy", "The Devil's Plan Russian roulette", 'Russian roulette odds', 'constant-sum game', 'game theory', 'empirical game theory'],
    },
    title: 'Russian Roulette, the price of the brave choice',
    lead: 'Always two bullets, always two out. Risk cannot be removed, only moved. So when do you spend credits, and when do you sit tight?',
    intro: [
      '[Russian Roulette](/russian-roulette) is a deduction game for six: with 16 credits each, players inspect chambers, turn the muzzle and secretly swap chambers. The shots come the moment three players have spent all their credits, and the two who are hit are out. It is a brain game with no connection to real firearms.',
      'This article counts the exact survival odds for each decision. Two bullets can be loaded in only C(6,2) = **15 ways**, all equally likely, so the odds for anything you know or do come out as exact fractions. We then ran whole games on the game’s engine to see which habits survive, and compared with PUZZLTHINK’s real survival records.',
    ],
    summary: 'Exact survival odds per decision over the 15 loadings, why a blind turn buys nothing, five habits compared on the engine, and real survival rates.',
    sections: [
      {
        id: 'constant-sum',
        title: 'Always two: risk can only be moved',
        blocks: [
          { type: 'p', text: 'The first chamber fires at the player the muzzle points to, the second at the next player clockwise, and so on. Six chambers map one-to-one onto six seats, so the two loaded chambers **always hit two different people**. Whatever anyone does, exactly two go out and four survive; the six survival chances always add up to 4.' },
          { type: 'p', text: 'So in terms of survival this is a **constant-sum game** (see [zero-sum games](/game-theory/zero-sum)): if my chance goes up, someone else’s goes down. Turning the muzzle does not remove risk; it **pushes it sideways**. Turn the muzzle one step clockwise and everyone inherits the chamber of the player just before them (counter-clockwise); my bullet goes to my clockwise neighbour.' },
          { type: 'p', text: 'A public inspection, on the other hand, is seen by all: cheap at 1 credit, but whatever I see, everyone sees. Information that spreads for free makes it look like a [public goods game](/game-theory/public-goods): everyone would rather someone else paid to look.' },
        ],
      },
      {
        id: 'odds',
        title: 'Exact odds for what you know',
        blocks: [
          { type: 'p', text: 'Number the chambers from your point of view: 0 is the one aimed at you, 1 the one before it (it comes to you if the muzzle turns one step). We listed all 15 loadings and, for each situation, counted those where your chamber is loaded.' },
          { type: 'table', caption: 'What you know, and the chance your chamber is loaded (over the 15 loadings)', head: ['Situation', 'Chance of the situation', 'Chance you are hit'], rows: stateRows('en') },
          { type: 'p', text: `The key line is the second from the bottom: **turn the muzzle without knowing anything and the chamber you get is loaded with probability exactly ${fr(O.blindTurn1)}**, one step or two. You paid 3–4 credits to keep the same risk. If you know yours is loaded, a one-step turn already drops it to ${fr(O.escapeBlind)}; and if you looked at the chamber before yours as well (a 2-credit private inspection), four credits **always** get you to an empty chamber: if the one before is loaded, turn two steps, and with both bullets seen the chamber two before is empty.` },
          { type: 'p', text: 'Someone else’s pair being shown changes your risk too. If both of those chambers are empty, the two bullets are among the other four, and your risk **rises** to 1/2. One loaded: 1/4. Both loaded: 0. On average it is 1/3 again. Information someone else bought can be good news or bad news for you.' },
        ],
      },
      {
        id: 'brave',
        title: 'When the brave choice is right',
        blocks: [
          { type: 'p', text: 'By the "brave choice" we mean leaving the risk where it is and passing your turn with the cheapest move. The odds say it is right in three cases.' },
          { type: 'list', ordered: true, items: [
            `**When you know nothing.** A blind turn changes your risk from ${fr(O.prior)} to ${fr(O.blindTurn1)}. If you spend credits, spend them on looking, not turning: a turn after looking can bring the risk to 0; a turn without looking cannot.`,
            '**When you know your chamber is empty.** Then the job is to pass without giving information away. Publicly inspecting your own pair can show someone a bullet in the chamber before yours, and they can turn the muzzle to send it to you.',
            '**When you have credits to push back.** Turns are public. With credits left you can push the risk away again later, so there is no need to spend four credits at the first sign.',
          ] },
          { type: 'callout', tone: 'warn', title: 'And the moment you must not sit tight', text: `If your counter-clockwise neighbour inspects privately and then immediately turns one step, their chamber is now yours. If they turned because they saw it loaded, your risk is 1; if they turned blind, ${fr(O.afterNeighbourTurn.ifBlind)}. **The fact that they looked and then turned is itself a signal** (see [signaling](/game-theory/signaling-cheap-talk)). Check, or push it on.` },
        ],
      },
      {
        id: 'simulation',
        title: 'The whole game: which habits survive',
        blocks: [
          { type: 'p', text: 'To go beyond single decisions we ran hundreds of thousands of games on the game’s engine (its real move rules and shots). Each seat plays one of five plans and sees only what a player can see: public inspections, its own private ones, the muzzle and its own credits. These plans were written for this article; they are not how the site’s AI decides.' },
          { type: 'list', items: PLANS.map((p) => `**${PLAN_NAME[p][1]}**: ${PLAN_DESC[p][1]}`) },
          { type: 'figure', node: vsChart('en') },
          { type: 'table', caption: 'Rows: my plan; columns: the other five’s plan. Values: my survival', head: ['Mine \\ theirs', ...PLANS.map((p) => PLAN_NAME[p][1])], rows: matrixRows('en') },
          { type: 'p', text: `Scout is at or around the 66.7% baseline against every table, and often well above it: ${pct(M('scout', 'casual').survival)} among Casual players, and ${pct(M('scout', 'penny').survival)} among Penny players, never hit once. Their public inspections reveal where both bullets are, and since they never turn, Scout only has to dodge once.` },
          { type: 'p', text: `Late does worst against a table that checks, at ${pct(M('late', 'scout').survival)}. While it waits, the others’ turns keep moving the bullets, and when it finally wants to turn it is short of credits or the shots have come. Reading from the end ([backward induction](/game-theory/backward-induction)) suggests the last move is what matters, but here the last move belongs to **whoever is third to run out of credits**, and nobody can know in advance who that is.` },
          { type: 'p', text: 'What if everyone adapts? Replicator dynamics over a table mixing the five plans, nudging toward those that do better, left **only Scout** (a 100% share). When everyone plays it, each survives about 67% again, the baseline: in a constant-sum game nobody gets ahead when everyone plays well, but whoever drops the plan loses.' },
          { type: 'figure', node: seatChart('en') },
          { type: 'p', text: `Even with everyone on the same plan, seats differ. With six Scouts, seat ${best + 1} survived ${pct(SEAT[best])} and seat ${worst + 1} ${pct(SEAT[worst])}. Why is hard to pin down from this simulation alone, and it holds for this plan only, so mixed habits may change it. Still, seat order clearly matters.` },
        ],
      },
      {
        id: 'records',
        title: 'Against the records',
        blocks: [
          { type: 'p', text: `We looked at people’s survival in the Russian Roulette records (${R.range.from} to ${R.range.to}, aggregates only). The baseline is four in six, 66.7%.` },
          { type: 'table', caption: 'People’s survival', head: ['', 'Games', 'Survival'], rows: recRows('en') },
          { type: 'p', text: `Against the AI people survive ${pct(AI.survival, 1)}, almost exactly the baseline. Given that Scout reaches ${pct(M('scout', 'casual').survival)} against a Casual table in simulation, people are not yet turning information into survival. Normal (${pct(LV('normal').survival, 1)}) and Hard (${pct(LV('hard').survival, 1)}) differ little. The Hard AI checks its own chamber and turns away more often, and in a constant-sum game, the better the AI dodges, the more risk is pushed toward the human.` },
          { type: 'table', caption: 'Against the AI: survival by the round in which the shots came', head: ['Round of the shots', 'Games', 'Survival'], rows: roundRows('en') },
          { type: 'p', text: `Games against the AI reach the shots in round ${AI.rounds.toFixed(1)} on average. In simulation a table of Scouts takes ${M('scout', 'scout').rounds.toFixed(1)} rounds and a Casual table ${M('casual', 'casual').rounds.toFixed(1)}. Some rows have few games, so survival by round shows no clear trend.` },
        ],
      },
      {
        id: 'advice',
        title: 'Using it at the table',
        blocks: [
          { type: 'list', items: [
            '**Look before you turn.** A blind turn changes your risk from 1/3 to 1/3. Two credits for a private look at your chamber and the one before it means that, even if loaded, four credits always get you out.',
            '**Once you know, move.** The plan that waited to the end was hit most. The shots come when the third player runs dry, so "I will turn at the end" is a plan whose end you cannot see.',
            '**Stay quiet when safe.** If your chamber is empty, pass with the cheapest move that tells nobody anything. Showing your own pair gives others a reason to send the bullet before yours your way.',
            '**Read your neighbour’s turns.** If your counter-clockwise neighbour looks and immediately turns one step, that bullet is now in front of you.',
            '**Someone else’s inspection can raise your risk.** If another pair is shown empty, your risk is 1/2: time to look.',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/russian-roulette.ts → src/content/game-theory/data/russian-roulette.ts. Rerun with node scripts/game-theory/russian-roulette.ts --ts src/content/game-theory/data/russian-roulette.ts (about a minute).',
            'Odds: all 15 loadings under the loading (two random chambers) and firing rules (chamber c at seat muzzle + c) of src/lib/russianRoulette.ts. Chambers swapped by a manipulation are not in the table: nobody can see them, so nobody can count on them.',
            'Simulation: newRussianRoulette, applyRRAction and passEmptyPlayers, 20,000 games per pairing with my seat random. Replicator dynamics: 40 steps of 3,000 games per plan.',
            'Plans use only what a player can see: not others’ credits, the manipulation pool or others’ private results. They are not how the site’s AI decides.',
            'Records: read-only aggregates of game_results by mode, level and round of the shots (recorded for AI games only).',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'John von Neumann, Oskar Morgenstern, Theory of Games and Economic Behavior, 1944 (constant-sum games)' },
      { title: 'Michael P. Wellman, "Methods for Empirical Game-Theoretic Analysis", AAAI 2006', url: 'https://cdn.aaai.org/AAAI/2006/AAAI06-248.pdf' },
      { title: 'Peter D. Taylor, Leo B. Jonker, "Evolutionarily stable strategies and game dynamics", Mathematical Biosciences 40, 1978' },
      { title: 'Michael Spence, "Job Market Signaling", Quarterly Journal of Economics 87(3), 1973' },
      { title: 'Paul Samuelson, "The Pure Theory of Public Expenditure", Review of Economics and Statistics 36(4), 1954' },
    ],
  },
};

export default article;
