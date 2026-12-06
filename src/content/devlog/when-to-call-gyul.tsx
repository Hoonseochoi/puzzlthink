// 개발 이야기: 결! 합! — every 9-card board counted, the chance that no hap is left after you have found k, and when an
// early 결 pays. Every number comes from scripts/gyulhap-odds/odds.ts via the generated ./data/gyulhap-odds.ts:
// part 1 enumerates all C(27,9) boards (no player data); part 2 is aggregate solo-challenge numbers (taken 2026-12-06).
import type { ReactNode } from 'react';
import type { DevlogArticle } from './types';
import { Link } from '@/i18n/routing';
import { Bars, Formula } from '@/components/devlog/figures';
import { GyulBoard } from '@/components/gyulhap/GyulhapParts';
import { GYUL_DECK } from '@/lib/gyulhap';
import { GYULHAP_ODDS } from './data/gyulhap-odds';

type Loc = 'ko' | 'en';
const E = GYULHAP_ODDS.enumeration;
const R = GYULHAP_ODDS.records!;
const B = GYULHAP_ODDS.breakEven!;
const TEN = R.modes.find((m) => m.mode === 'challenge10')!;
const FIVE = R.modes.find((m) => m.mode === 'challenge5')!;
const PS = (sec: number) => B.rows.find((r) => r.checkSec === sec)!.pStar;

const n = (v: number) => v.toLocaleString('en-US');
const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const share = (p: number) => (p >= 1 ? p.toFixed(1) : p >= 0.01 ? p.toFixed(2) : p.toFixed(4));

const board = (ids: readonly number[] | null, label: string) => (
  <div className="mx-auto max-w-[300px]" role="img" aria-label={label}>
    <GyulBoard cards={(ids ?? []).map((id) => GYUL_DECK[id])} selected={[]} disabled />
  </div>
);

const distBars = (loc: Loc) => (
  <Bars
    title={loc === 'ko' ? `9장 판의 합 개수 (판 ${n(E.boards)}가지 전체)` : `Haps on a 9-card board (all ${n(E.boards)} boards)`}
    color="#ffcf3f"
    items={E.distribution.filter((d) => d.haps < 12).map((d) => ({ label: loc === 'ko' ? `합 ${d.haps}개` : `${d.haps} hap${d.haps === 1 ? '' : 's'}`, value: Number(d.pct.toFixed(d.pct >= 1 ? 1 : 2)) }))}
    note={loc === 'ko' ? '7·9·10·11개는 0판이라 빠졌어요. 12개는 39판(0.0008%)뿐이라 막대에서 뺐어요.' : '7, 9, 10 and 11 never happen. 12 happens on only 39 boards (0.0008%), so it is left off the bars.'}
  />
);
const distRows = (loc: Loc) => E.distribution.map((d) => [loc === 'ko' ? `${d.haps}개` : String(d.haps), n(d.boards), `${share(d.pct)}%`]);

// After finding k haps (only the k that can happen are shown; 7 is listed because it says "there is more").
const afterRows = (loc: Loc) => E.afterFinding.filter((r) => r.found <= 8).map((r) => [
  loc === 'ko' ? `${r.found}개` : String(r.found),
  r.found === 7 ? '0%' : `${share(r.pNoMore * 100)}%`,
  `${r.evCall >= 0 ? '+' : '−'}${Math.abs(r.evCall).toFixed(2)}`,
  r.expLeft.toFixed(2),
]);
const breakRows = (loc: Loc) => B.rows.map((r) => [loc === 'ko' ? `${r.checkSec}초` : `${r.checkSec} s`, pct(r.pStar)]);
// One row per measure, one column per mode (fits a phone screen).
type Mode = { games: number; scoreMedian: number; scoreP25: number; scoreP75: number; boardsMedian: number; perBoardMedian: number; secPerBoardMedian: number; pointsPerMinMedian: number };
const recordRows = (loc: Loc) => ([
  [['기록 수', 'Games'], (m) => n(m.games)],
  [['점수 중앙값 (25–75%)', 'Median score (25–75%)'], (m) => `${m.scoreMedian} (${m.scoreP25}–${m.scoreP75})`],
  [['판 수 중앙값', 'Median boards'], (m) => String(m.boardsMedian)],
  [['판당 점수 중앙값', 'Median points per board'], (m) => m.perBoardMedian.toFixed(2)],
  [['판당 초 중앙값', 'Median seconds per board'], (m) => m.secPerBoardMedian.toFixed(0)],
  [['분당 점수 중앙값', 'Median points per minute'], (m) => m.pointsPerMinMedian.toFixed(1)],
] as [[string, string], (m: Mode) => string][]).map(([label, f]) => [label[loc === 'ko' ? 0 : 1], f(TEN), f(FIVE)]);

const MEAN = <>C(9,3) × <sup>1</sup>&frasl;<sub>25</sub> = 84 × <sup>1</sup>&frasl;<sub>25</sub> = <b>3.36</b></>;
const BREAK = <>p × T × v &nbsp;&gt;&nbsp; (1 − p) &nbsp;⇔&nbsp; p &gt; <sup>1</sup>&frasl;<sub>1 + vT</sub></>;

const playLink = (loc: Loc): ReactNode => (
  <Link href="/gyulhap" className="block rounded-2xl border border-[#ffcf3f]/40 bg-[#ffcf3f]/10 px-5 py-4 text-center text-[15px] font-black text-[#ffe08a] hover:bg-[#ffcf3f]/20">
    {loc === 'ko' ? '결합 하러 가기 →' : 'Play Gyul! Hap! →'}
  </Link>
);

const article: DevlogArticle = {
  slug: 'when-to-call-gyul',
  category: 'making',
  games: ['gyulhap'],
  published: '2026-12-06',
  updated: '2026-12-06',
  ko: {
    meta: {
      title: '결합, 결을 외칠 때를 확률로 — 9장 판 468만 가지를 모두 세 봤어요 | 개발 이야기',
      description: '결! 합!의 9장 판 4,686,825가지를 전부 세어, 합 개수의 정확한 분포와 "합을 k개 찾았을 때 더 없을 확률"을 구했어요. 합 7개가 절대 안 나오는 이유, 합이 0개인 판, 결을 일찍 외쳐도 되는 순간을 챌린지 기록과 함께 정리했어요.',
      keywords: ['결합 공략', '결! 합!', '결합 확률', '더 지니어스 결합', '결합 게임', '결합 합 개수', '결 타이밍', '경우의 수', '개발 이야기'],
    },
    title: '결합, 결을 외칠 때를 확률로',
    lead: '9장 판 4,686,825가지를 모두 세면, "이제 결을 외쳐도 될까"에 숫자로 답할 수 있어요.',
    intro: [
      '결! 합!을 하다 보면 늘 같은 순간이 와요. 합을 세 개 찾았고, 더는 안 보여요. 결을 외치면 +3점이지만 틀리면 −1점이에요. 한 번 더 훑어볼지, 지금 외칠지. 이 글은 그 순간을 확률로 따져 본 기록이에요.',
      '방법은 단순해요. 게임은 27장 덱을 고르게 섞어 9장을 깔기 때문에, 나올 수 있는 판은 27장 중 9장을 고르는 **4,686,825가지**이고 모두 같은 확률이에요. 그 판을 하나도 빼지 않고 모두 만들어 게임의 판정 함수로 합을 셌어요. 그래서 아래의 숫자는 시뮬레이션의 추정치가 아니라 **정확한 값**이에요. 마지막에는 실제 챌린지 기록(집계만)으로 "1초가 몇 점인지"를 재서 결을 외칠 시점을 정리했어요.',
    ],
    summary: '9장 판 4,686,825가지를 모두 세어 합 개수의 정확한 분포, 합 7개가 안 나오는 이유, "k개 찾은 뒤 더 없을 확률"과 결을 일찍 외쳐도 되는 순간을 챌린지 기록과 함께 정리했어요.',
    sections: [
      {
        id: 'rules',
        title: '규칙 한 줄과 세는 방법',
        blocks: [
          { type: 'p', text: '카드마다 **도형**(원·세모·네모), **색**(파랑·빨강·노랑), **배경**(흰·회색·검정) 세 속성이 있어요. 3 × 3 × 3 = 27장이 덱의 전부이고, 같은 카드는 없어요. 세 장이 모든 속성에서 "모두 같음" 또는 "모두 다름"이면 **합**이에요. 판에 남은 합이 없다고 외치는 게 **결**이고요.' },
          { type: 'p', text: '이 규칙에는 중요한 성질이 하나 있어요. **아무 카드 두 장을 고르면, 그 둘과 합이 되는 세 번째 카드는 덱에 정확히 한 장**이에요. 속성마다 두 값이 같으면 세 번째도 같은 값, 다르면 남은 한 값이니까요. 그래서 덱 전체의 합은 27 × 26 ÷ 6 = **117개**예요(두 장을 고르는 순서쌍 702개를, 한 합 안의 순서쌍 6개로 나눈 수). 스크립트도 게임의 isHap으로 세어 117개를 확인했어요.' },
          { type: 'p', text: '판을 세는 순서는 이래요. 27장 중 9장을 고르는 모든 조합을 차례로 만들고, 9장 안의 두 장 쌍 36개마다 "세 번째 카드가 이 판에 있는가"를 봐요. 있으면 합이에요(같은 합이 세 번 잡히지 않게 세 번째 카드가 가장 뒤일 때만 셌어요). 한 번 돌리는 데 1초 남짓이면 끝나요.' },
        ],
      },
      {
        id: 'mean',
        title: '평균은 3.36개, 계산 한 줄로',
        blocks: [
          { type: 'p', text: '전체를 세기 전에, 평균은 손으로도 구할 수 있어요. 9장에서 세 장을 고르는 방법은 C(9,3) = 84가지예요. 그 세 장 중 앞의 두 장을 정하면 합이 되는 세 번째 카드는 덱에 딱 한 장인데, 세 번째 자리에 올 수 있는 카드는 남은 25장이고 모두 같은 확률이에요. 그러니 아무 세 장이 합일 확률은 **1/25**이에요.' },
          { type: 'figure', wide: true, node: <Formula note="세 장 묶음 84개 각각이 합일 확률 1/25. 기댓값은 더하기만 하면 되니, 판끼리 겹치는 사정은 신경 쓰지 않아도 돼요.">{MEAN}</Formula> },
          { type: 'p', text: `468만 판을 직접 센 평균도 정확히 ${E.meanHaps}이 나왔어요. 그래서 완벽한 플레이어가 혼자 하기에서 한 판으로 버는 점수의 기댓값은 합 3.36점 + 결 3점 = **${E.perfectBoardValue.toFixed(2)}점**이에요. 아래에서 실제 기록과 비교할 기준이 이 수예요.` },
        ],
      },
      {
        id: 'distribution',
        title: '합 개수의 정확한 분포',
        blocks: [
          { type: 'figure', wide: true, node: distBars('ko') },
          { type: 'table', caption: `9장 판 ${n(E.boards)}가지를 합 개수로 나눈 결과`, head: ['합의 수', '판 수', '비율'], rows: distRows('ko') },
          { type: 'p', text: '셋(33.1%)과 넷(28.5%)이 가장 흔하고, 둘·다섯까지 합치면 전체의 93%예요. 눈에 띄는 건 빈칸이에요. **합이 7개, 9개, 10개, 11개인 판은 하나도 없어요.** 6개 다음은 곧바로 8개, 8개 다음은 12개예요.' },
          { type: 'h3', text: '합이 12개인 판: 39가지' },
          { type: 'p', text: '가장 많은 12개는 9장이 아주 특별하게 짜였을 때만 나와요. 예를 들어 9장이 모두 원이면, 어떤 두 장을 골라도 세 번째 카드 역시 원이라 판 안에 있어요. 그래서 36쌍이 모두 합으로 이어지고 36 ÷ 3 = 12개가 돼요. "한 속성이 모두 같은" 판은 속성 3개 × 값 3개 = 9가지예요.' },
          { type: 'p', text: `나머지 ${39 - E.twelveOneAttr}가지는 겉보기에 덜 뻔해요. 아래 판은 어느 속성도 아홉 장이 같지 않지만, **도형과 색이 짝지어져** 있어요(원은 늘 파랑, 세모는 늘 빨강, 네모는 늘 노랑). 두 장을 고르면 세 번째도 이 짝을 지키기 때문에, 이 판 역시 36쌍이 모두 합으로 이어져요. 수학에서는 이런 9장을 27장 공간 속의 "평면"이라고 불러요. 평면은 정확히 39개예요.` },
          { type: 'figure', node: board(E.twelveExample, '합이 12개인 판: 원은 파랑, 세모는 빨강, 네모는 노랑으로 짝지어진 9장'), caption: '합이 12개인 판. 모든 두 장의 세 번째 카드가 판 안에 있어요.' },
          { type: 'h3', text: '합이 0개인 판: 2,106가지' },
          { type: 'p', text: `반대쪽 끝은 합이 하나도 없는 판이에요. ${n(E.distribution[0].boards)}가지, 비율로는 약 **${Math.round(E.boards / E.distribution[0].boards).toLocaleString('en-US')}판에 1판**이에요. 이런 판은 9장 안의 36쌍 모두가 "판 밖의" 세 번째 카드를 가리켜요. 그리고 9장은 합 없이 모을 수 있는 최대치이기도 해요. 스크립트로 10장짜리 조합 ${n(E.tenSets)}가지를 모두 확인했더니 합이 없는 10장은 **하나도 없었어요**. 카드를 한 장만 더 깔아도 합은 반드시 생겨요.` },
          { type: 'figure', node: board(E.zeroExample, '합이 0개인 9장 판의 예'), caption: '합이 0개인 판의 예. 아무 두 장을 골라도 세 번째 카드가 판 밖에 있어요.' },
          { type: 'callout', tone: 'note', title: '왜 7개는 안 될까', text: '평면 9장에서 카드 한 장은 합 4개에 들어 있어요(합 12개 × 3장 ÷ 9장). 그 한 장을 평면 밖 카드로 바꾸면 합 4개가 깨지고, 새로 들어온 카드는 남은 8장 누구와도 합을 만들지 못해요(두 장의 세 번째 카드가 평면 밖에 있거든요). 그래서 12 − 4 = 8. 이런 판은 39 × 9 × 18 = 6,318가지인데, 전수 계산의 합 8개 판도 정확히 6,318가지였고 모두 "합에 하나도 안 들어간 카드가 딱 한 장"이었어요. 합 8개 판은 전부 이 모양이라는 뜻이에요. 그 밖의 판은 모두 6개 이하여서, 7·9·10·11이 비어요.' },
        ],
      },
      {
        id: 'after',
        title: '합을 k개 찾았을 때, 더 없을 확률',
        blocks: [
          { type: 'p', text: '이제 처음 질문으로 돌아가요. 합을 k개 찾았다는 건 "이 판의 합이 k개 이상"이라는 뜻이에요. 그런 판 중에서 합이 정확히 k개인 판의 비율이, 지금 결을 외쳤을 때 맞을 확률이에요. 결이 맞으면 +3, 틀리면 −1이니 외치는 순간의 기댓값은 3p − (1 − p) = **4p − 1**이에요.' },
          { type: 'table', caption: '찾은 합의 수별: 남은 합이 없을 확률 p, 지금 결을 외친 값 4p − 1, 남은 합의 평균 개수', head: ['찾은 합', '더 없음', '결 값', '남은 합'], rows: afterRows('ko') },
          { type: 'list', items: [
            '**0~2개**: 기댓값이 음수예요. 두 개 찾고 외친 결은 다섯 번 중 네 번 꼴로 틀려요(18.2%만 맞아요).',
            '**3개**: 처음으로 기댓값이 양수(+0.70)가 되지만, 맞을 확률은 42.6%로 절반이 안 돼요. 남은 합이 평균 0.81개나 돼요.',
            '**4개**: 63.9%. 남은 합은 평균 0.41개예요.',
            '**5개 이상**: 86.9% 이상이에요. 여기서부터는 거의 확실해요.',
            '**7개**: 7개로 끝나는 판은 없으니, 7개를 찾았다면 **적어도 하나가 더 있어요**(8개 또는 12개 판). 이때 외치는 결은 반드시 틀려요.',
          ] },
          { type: 'callout', tone: 'warn', title: '이 표가 가정하는 것', text: '표는 "합을 k개 찾은 판"을 모든 판 중에서 고르게 본 확률이에요. 실제로는 사람이 판을 얼마나 꼼꼼히 훑었는지도 정보가 돼요. 36쌍을 빠짐없이 확인했다면 남은 합이 없다는 건 확률이 아니라 사실이죠. 표는 "더는 안 보이지만 다 훑었다고 장담은 못 할 때"의 출발점으로 읽어 주세요.' },
        ],
      },
      {
        id: 'timing',
        title: '혼자 하기: 확인할 시간 vs 1점',
        blocks: [
          { type: 'p', text: '혼자 하기에서 틀린 결은 −1점을 받고 **같은 판에 그대로 남아요**. 그래서 결을 일찍 외치는 건 이런 거래예요. 맞으면(확률 p) 마지막으로 판을 훑는 시간 T초를 아껴 다음 판으로 넘어가고, 틀리면(1 − p) 1점을 잃고 어차피 하던 확인을 계속해요. 아낀 시간은 다른 판에서 점수가 돼요. 1초가 v점이라면 일찍 외치는 쪽이 나은 조건은 이래요.' },
          { type: 'figure', wide: true, node: <Formula note="p: 남은 합이 없을 확률, T: 마지막 확인에 드는 초, v: 1초에 버는 점수">{BREAK}</Formula> },
          { type: 'p', text: `v는 실제 기록에서 쟀어요. 10분 챌린지 기록 ${n(TEN.games)}판의 **분당 점수 중앙값은 ${TEN.pointsPerMinMedian.toFixed(1)}점**, 초로는 약 ${B.ratePerSec.toFixed(3)}점이에요. 이 속도를 넣으면 확인 시간별로 "이 확률보다 높으면 바로 외치세요"라는 기준선이 나와요.` },
          { type: 'table', caption: `일찍 외쳐도 되는 최소 확률 p* = 1 / (1 + vT), v = ${B.ratePerSec.toFixed(3)}점/초`, head: ['마지막 확인 시간 T', '기준 확률 p*'], rows: breakRows('ko') },
          { type: 'p', text: `위의 표와 맞춰 보면 규칙이 간단해져요. 한 번 더 훑는 데 10초쯤 걸린다면 기준은 ${pct(PS(10))}라, **합 4개(63.9%)를 찾고 안 보이면 바로 외치고, 3개(42.6%)면 한 번 더 훑는** 게 맞아요. 훑는 데 20초 이상 걸리는 사람이라면 기준이 ${pct(PS(20))}로 내려가서 3개에서 외쳐도 손해가 아니에요. 5개를 찾았다면 확인이 5초만 걸려도(기준 ${pct(PS(5))}) 외치는 쪽이 나아요.` },
          { type: 'p', text: '빠른 사람일수록 1초의 값 v가 커서 일찍 외치는 쪽으로 기울 것 같지만, 빠른 사람은 보통 훑는 시간 T도 짧아요. 기준을 정하는 건 둘을 곱한 vT, 곧 "한 번 더 훑는 동안 벌 수 있었던 점수"예요. 그게 1점보다 작으면 확인하고, 크면 외치는 쪽이 나아요.' },
        ],
      },
      {
        id: 'records',
        title: '실제 챌린지 기록과 비교하면',
        blocks: [
          { type: 'p', text: `${R.range.from}부터 ${R.range.to}까지 기록된 혼자 하기 챌린지에서, 게임 화면을 벗어난 기록(이탈)이 있는 판은 빼고 집계했어요. 닉네임이나 개별 기록은 보지 않았고, 모드별 개수와 백분위만 뽑았어요.` },
          { type: 'table', caption: '혼자 하기 챌린지 집계 (판 수는 마지막에 풀던 판과, 정답 보기 뒤 넘긴 판도 포함)', head: ['', '10분', '5분'], rows: recordRows('ko') },
          { type: 'p', text: `10분 챌린지의 판당 점수 중앙값은 ${TEN.perBoardMedian.toFixed(2)}점으로, 완벽한 플레이의 ${E.perfectBoardValue.toFixed(2)}점보다 1점쯤 낮아요. 상위 10%도 ${TEN.perBoardP90.toFixed(2)}점이라 6.36점에 닿지 않아요. 놓친 합, 틀린 합(−1), 틀린 결(−1), 정답 보기로 넘긴 판이 그 차이를 만드는데, 기록에는 합계 점수만 있어서 넷을 나누어 볼 수는 없어요.` },
          { type: 'p', text: `5분 챌린지는 판당 점수(${FIVE.perBoardMedian.toFixed(2)}점)도, 판당 시간(${FIVE.secPerBoardMedian.toFixed(0)}초)도 10분보다 나빠요. 판 수가 적어서 마지막에 풀던 판(점수가 덜 쌓인 판)이 차지하는 몫이 커지는 것도 이유예요. 판 수 중앙값이 ${FIVE.boardsMedian}판이면 한 판이 전체의 ${Math.round(100 / FIVE.boardsMedian)}%를 차지하니까요.` },
          { type: 'p', text: `10분 챌린지 판당 시간 중앙값은 ${TEN.secPerBoardMedian.toFixed(0)}초, 빠른 10%는 ${TEN.secPerBoardP10.toFixed(0)}초 안팎이에요. 판당 ${TEN.secPerBoardMedian.toFixed(0)}초를 합 3.36개로 나누면 합 하나에 ${(TEN.secPerBoardMedian / E.meanHaps).toFixed(0)}초 꼴이에요. 위에서 예로 든 "한 번 더 훑기 10초"가 현실적인 크기라는 뜻이기도 해요.` },
        ],
      },
      {
        id: 'friends',
        title: '친구전에서는 계산이 달라져요',
        blocks: [
          { type: 'p', text: '친구전은 차례제예요. 합을 내든 결을 외치든 차례가 다음 사람에게 넘어가고, 틀린 결도 −1점과 함께 차례를 잃어요. 그래서 위의 "시간 거래"가 아니라 "차례 거래"가 돼요. 특히 **마지막 합을 맞힌 사람은 같은 차례에 결을 외칠 수 없어서**, 결 +3은 다음 사람의 몫이 되기 쉬워요.' },
          { type: 'p', text: '이때 앞의 확률표는 "지금 내려는 합이 마지막일 확률"로 읽을 수 있어요. 판에서 이미 합 4개가 나왔고 내가 다섯 번째를 보고 있다면, 그 합을 낸 뒤 판에 더 없을 확률은 합 5개 줄의 86.9%예요. 그 합(+1)을 내는 순간 다음 사람에게 거의 확실한 결(+3)을 넘겨주는 셈이에요. 반대로 세 번째 합을 내는 거라면 마지막일 확률은 42.6%라, 부담이 훨씬 작아요. 친구전에서 합을 내는 순서와 넘기기를 고민할 때 이 차이를 떠올려 보세요.' },
          { type: 'figure', wide: true, node: playLink('ko') },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**덱과 판정**: 게임 코드(src/lib/gyulhap.ts)의 27장 덱과 isHap을 그대로 불러 썼어요. 판을 까는 dealGyulCards는 덱 전체를 고르게 섞고 앞의 9장을 쓰기 때문에 모든 9장 조합의 확률이 같아요.',
            '**전수 계산**: C(27,9) = 4,686,825개 조합을 사전 순으로 모두 만들고, 판마다 36쌍의 세 번째 카드가 판에 있는지 확인해 합을 셌어요. 평균(84/25 = 3.36)과 12개 판의 수(평면 39개)는 손 계산과도 맞아요.',
            '**10장 확인**: C(27,10) = 8,436,285개 조합을 모두 확인해, 합이 없는 10장이 0개임을 확인했어요.',
            '**기록**: game_results에서 결합 혼자 하기 10분·5분 챌린지 중 이탈 기록이 없는 것만, 모드별 개수와 백분위로 읽었어요(읽기 전용). 1초당 점수 v는 10분 챌린지 분당 점수 중앙값을 60으로 나눈 값이에요.',
            '**다시 돌리기**: node scripts/gyulhap-odds/odds.ts (기록 없이: --no-db). 글의 표 데이터는 --ts src/content/devlog/data/gyulhap-odds.ts로 만든 파일을 그대로 읽어요.',
          ] },
        ],
      },
    ],
    sources: [
      '계산 스크립트 scripts/gyulhap-odds/odds.ts: 9장 판 4,686,825가지와 10장 조합 8,436,285가지를 게임의 isHap으로 전수 계산, 그리고 챌린지 기록 집계(읽기 전용). 표 데이터는 이 스크립트가 만든 src/content/devlog/data/gyulhap-odds.ts예요.',
      '게임 규칙: src/lib/gyulhap.ts(덱, isHap, dealGyulCards), src/components/gyulhap/GyulhapGame.tsx(합 +1/−1, 결 +3/−1, 틀린 결 뒤에도 같은 판).',
      `챌린지 기록: game_results의 결합 혼자 하기 10분·5분 챌린지 ${n(TEN.games + FIVE.games)}건(${R.range.from}~${R.range.to}, 이탈 기록 있는 판 제외), 2026-12-06 집계. 개수와 백분위만 읽었어요.`,
    ],
  },
  en: {
    meta: {
      title: 'Gyul! Hap!: when to call Gyul, by the odds — all 4.7 million boards counted | Making of',
      description: 'We counted every one of the 4,686,825 nine-card boards in Gyul! Hap! to get the exact number of haps per board and the chance that none is left after you have found k. Why a board never has exactly 7 haps, the boards with none, and when an early Gyul pays, checked against challenge records.',
      keywords: ['Gyul Hap strategy', 'Gyul! Hap!', 'The Genius Gyul Hap', 'Gyul Hap odds', 'set game probability', 'when to call Gyul', 'combinatorics', 'making of'],
    },
    title: 'Gyul! Hap!: when to call Gyul, by the odds',
    lead: 'Count all 4,686,825 boards and “can I call Gyul now?” gets a numeric answer.',
    intro: [
      'Every Gyul! Hap! player knows the moment. You have found three haps and can’t see a fourth. Gyul is +3 if you are right and −1 if you are wrong. Scan once more, or call now? This post works that moment out with probabilities.',
      'The method is simple. The game shuffles its 27-card deck evenly and lays out 9 cards, so there are **4,686,825** possible boards (9 of 27), all equally likely. We built every one of them and counted its haps with the game’s own check. So the numbers below are not simulation estimates, they are **exact**. At the end, real challenge records (aggregates only) tell us how many points a second is worth, which settles when to call.',
    ],
    summary: 'All 4,686,825 nine-card boards counted: the exact hap distribution, why 7 haps never happen, the chance that none is left after k, and when an early Gyul pays — checked against challenge records.',
    sections: [
      {
        id: 'rules',
        title: 'The rule and how we counted',
        blocks: [
          { type: 'p', text: 'Each card has three attributes: **shape** (circle, triangle, square), **colour** (blue, red, yellow) and **background** (white, grey, black). 3 × 3 × 3 = 27 cards make the whole deck, no two alike. Three cards are a **hap** when every attribute is “all the same” or “all different”. Calling **Gyul** says no hap is left on the board.' },
          { type: 'p', text: 'The rule has one key property: **pick any two cards and exactly one card in the deck completes the hap**. Per attribute, two equal values need the same third value; two different values need the remaining one. So the deck holds 27 × 26 ÷ 6 = **117 haps** (702 ordered pairs, six ordered pairs per hap). The script counted 117 with the game’s isHap as well.' },
          { type: 'p', text: 'The count itself: generate every 9-card combination of the 27, and for each of the 36 pairs inside it ask “is the third card on this board?”. If so, that is a hap (counted only when the third card is the last of the three, so no hap is counted three times). One run takes a little over a second.' },
        ],
      },
      {
        id: 'mean',
        title: '3.36 on average, in one line',
        blocks: [
          { type: 'p', text: 'The average needs no enumeration. There are C(9,3) = 84 ways to pick three cards from nine. Fix the first two; the card that completes them is one specific card, and the third pick is equally likely to be any of the 25 cards left. So any three cards form a hap with probability **1/25**.' },
          { type: 'figure', wide: true, node: <Formula note="Each of the 84 triples is a hap with probability 1/25. Expectations simply add, so overlaps between triples don’t matter.">{MEAN}</Formula> },
          { type: 'p', text: `The average over all 4.7 million boards came out at exactly ${E.meanHaps}. So a perfect solo player earns, per board, 3.36 for haps + 3 for Gyul = **${E.perfectBoardValue.toFixed(2)} points** on average. That is the yardstick for the real records further down.` },
        ],
      },
      {
        id: 'distribution',
        title: 'The exact distribution',
        blocks: [
          { type: 'figure', wide: true, node: distBars('en') },
          { type: 'table', caption: `All ${n(E.boards)} nine-card boards by number of haps`, head: ['Haps', 'Boards', 'Share'], rows: distRows('en') },
          { type: 'p', text: 'Three (33.1%) and four (28.5%) are the most common; with two and five they cover 93% of boards. What stands out are the gaps: **no board has exactly 7, 9, 10 or 11 haps.** After 6 comes 8, and after 8 comes 12.' },
          { type: 'h3', text: 'Twelve haps: 39 boards' },
          { type: 'p', text: 'The maximum of 12 needs a very particular nine. If all nine cards are circles, the card completing any two is also a circle and is on the board. All 36 pairs then close into haps, and 36 ÷ 3 = 12. “One attribute the same on all nine” gives 3 attributes × 3 values = 9 such boards.' },
          { type: 'p', text: `The other ${39 - E.twelveOneAttr} are less obvious. On the board below no attribute is shared by all nine cards, but **shape and colour are paired** (circles are always blue, triangles always red, squares always yellow). The completing card of any two keeps that pairing, so again all 36 pairs close. Mathematicians call such a nine a “plane” in the 27-card space; there are exactly 39 planes.` },
          { type: 'figure', node: board(E.twelveExample, 'A 12-hap board: circles blue, triangles red, squares yellow'), caption: 'A 12-hap board. The completing card of every pair is on the board.' },
          { type: 'h3', text: 'No haps: 2,106 boards' },
          { type: 'p', text: `At the other end are boards with no hap at all: ${n(E.distribution[0].boards)} of them, about **1 board in ${Math.round(E.boards / E.distribution[0].boards).toLocaleString('en-US')}**. On such a board all 36 pairs point to a third card off the board. Nine is also the most you can gather without a hap: the script checked all ${n(E.tenSets)} ten-card sets and found **none** without one. Lay out a single extra card and a hap is guaranteed.` },
          { type: 'figure', node: board(E.zeroExample, 'An example board with no hap'), caption: 'A board with no hap. For any two cards, the completing card is off the board.' },
          { type: 'callout', tone: 'note', title: 'Why not seven?', text: 'In a plane every card sits in 4 haps (12 haps × 3 cards ÷ 9 cards). Swap one card for a card outside the plane and those 4 haps break, while the newcomer makes no hap with the other 8 (the card completing it and any of them lies outside the plane). So 12 − 4 = 8. There are 39 × 9 × 18 = 6,318 such boards — and the full count found exactly 6,318 eight-hap boards, each with exactly one card in no hap. So every 8-hap board has this shape, and every other board has 6 or fewer: hence the empty 7, 9, 10 and 11.' },
        ],
      },
      {
        id: 'after',
        title: 'Found k haps: the chance none is left',
        blocks: [
          { type: 'p', text: 'Back to the question. Having found k haps means “this board has at least k”. Among those boards, the share with exactly k is the chance that Gyul is right now. Gyul is +3 if right and −1 if wrong, so calling now is worth 3p − (1 − p) = **4p − 1** on average.' },
          { type: 'table', caption: 'By haps found: chance none is left p, value of calling now 4p − 1, average haps still on the board', head: ['Found', 'None left', 'Gyul', 'Left'], rows: afterRows('en') },
          { type: 'list', items: [
            '**0–2**: negative. A Gyul after two haps is wrong about four times in five (right only 18.2% of the time).',
            '**3**: the value turns positive (+0.70), but the chance of being right is 42.6%, under half. On average 0.81 haps are still there.',
            '**4**: 63.9%, with 0.41 haps left on average.',
            '**5 or more**: 86.9% or higher. From here it is close to certain.',
            '**7**: no board ends at seven, so if you have found seven **there is at least one more** (an 8- or 12-hap board). Gyul is certain to be wrong.',
          ] },
          { type: 'callout', tone: 'warn', title: 'What the table assumes', text: 'The table weighs every board with at least k haps equally. In play, how thoroughly you scanned is information too: if you checked all 36 pairs, “none left” is a fact, not a probability. Read the table as the starting point for “I can’t see more, but I can’t swear I checked everything”.' },
        ],
      },
      {
        id: 'timing',
        title: 'Solo: checking time against one point',
        blocks: [
          { type: 'p', text: 'In solo play a wrong Gyul costs −1 and **you stay on the same board**. So an early Gyul is a trade. If right (chance p) you skip your last scan of T seconds and move on; if wrong (1 − p) you lose a point and carry on with the scan anyway. Time saved turns into points on later boards. If a second is worth v points, calling early is better when:' },
          { type: 'figure', wide: true, node: <Formula note="p: chance no hap is left, T: seconds for a final scan, v: points earned per second">{BREAK}</Formula> },
          { type: 'p', text: `v comes from the records: the **median 10-minute challenge scores ${TEN.pointsPerMinMedian.toFixed(1)} points a minute** over ${n(TEN.games)} games, about ${B.ratePerSec.toFixed(3)} a second. Plugging that in gives, for each scanning time, the chance above which you should just call.` },
          { type: 'table', caption: `Smallest p worth an early call, p* = 1 / (1 + vT), v = ${B.ratePerSec.toFixed(3)} points/s`, head: ['Final scan T', 'Threshold p*'], rows: breakRows('en') },
          { type: 'p', text: `Matched against the table above, the rule gets simple. If one more scan takes about 10 seconds, the threshold is ${pct(PS(10))}: **with four haps found (63.9%) and nothing in sight, call; with three (42.6%), scan once more.** If a scan takes you 20 seconds or more, the threshold drops to ${pct(PS(20))} and calling at three is no longer a loss. With five found, calling beats even a 5-second check (threshold ${pct(PS(5))}).` },
          { type: 'p', text: 'You might expect fast players to lean towards early calls, since their seconds are worth more, but fast players usually scan faster too. What sets the threshold is the product vT: the points you could have earned during one more scan. If that is well under a point, check; if it is larger, call.' },
        ],
      },
      {
        id: 'records',
        title: 'Against the real challenge records',
        blocks: [
          { type: 'p', text: `These are solo challenges recorded from ${R.range.from} to ${R.range.to}, minus runs with a recorded exit from the game screen. No nickname or single game was read; only counts and percentiles per mode.` },
          { type: 'table', caption: 'Solo challenge aggregates (boards include the one in progress at the end and boards skipped after showing the answer)', head: ['', '10 min', '5 min'], rows: recordRows('en') },
          { type: 'p', text: `The 10-minute median is ${TEN.perBoardMedian.toFixed(2)} points per board, about one point below the perfect ${E.perfectBoardValue.toFixed(2)}. Even the top 10% reach only ${TEN.perBoardP90.toFixed(2)}. Missed haps, wrong haps (−1), wrong Gyuls (−1) and boards skipped after showing the answer make up the gap; the records keep only the total, so the four can’t be told apart.` },
          { type: 'p', text: `The 5-minute challenge is worse on both points per board (${FIVE.perBoardMedian.toFixed(2)}) and seconds per board (${FIVE.secPerBoardMedian.toFixed(0)}). Part of that is arithmetic: with a median of ${FIVE.boardsMedian} boards, the unfinished last board is ${Math.round(100 / FIVE.boardsMedian)}% of the total.` },
          { type: 'p', text: `In the 10-minute challenge the median board takes ${TEN.secPerBoardMedian.toFixed(0)} seconds and the fastest 10% about ${TEN.secPerBoardP10.toFixed(0)}. ${TEN.secPerBoardMedian.toFixed(0)} seconds over 3.36 haps is about ${(TEN.secPerBoardMedian / E.meanHaps).toFixed(0)} seconds per hap — so the “10-second final scan” used as an example above is a realistic size.` },
        ],
      },
      {
        id: 'friends',
        title: 'Friend rooms change the sum',
        blocks: [
          { type: 'p', text: 'Friend rooms are turn-based. A hap or a Gyul passes the turn, and a wrong Gyul costs −1 and the turn. So the trade is about turns, not time. Above all, **whoever plays the last hap can’t call Gyul in the same turn**, so the +3 tends to go to the next player.' },
          { type: 'p', text: 'Here the table reads as “the chance that the hap I am about to play is the last one”. If four haps are already out and you see a fifth, the chance that none is left after you play it is the 5-hap row: 86.9%. Playing it (+1) almost certainly hands the next player a Gyul (+3). Playing the third hap is a much smaller risk: it is the last only 42.6% of the time. Keep that difference in mind when you weigh which hap to play and when to pass.' },
          { type: 'figure', wide: true, node: playLink('en') },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Deck and check**: the 27-card deck and isHap are imported straight from the game code (src/lib/gyulhap.ts). dealGyulCards shuffles the whole deck evenly and takes the first nine, so every 9-card combination is equally likely.',
            '**Full count**: all C(27,9) = 4,686,825 combinations in order; for each board, the 36 pairs are checked for their third card. The mean (84/25 = 3.36) and the number of 12-hap boards (39 planes) match the hand calculations.',
            '**Ten cards**: all C(27,10) = 8,436,285 combinations checked; none is free of haps.',
            '**Records**: from game_results, Gyul! Hap! solo 10- and 5-minute challenges without a recorded exit, read as counts and percentiles per mode (read-only). v is the 10-minute median points per minute divided by 60.',
            '**Run it again**: node scripts/gyulhap-odds/odds.ts (without records: --no-db). The article’s tables read the file written by --ts src/content/devlog/data/gyulhap-odds.ts.',
          ] },
        ],
      },
    ],
    sources: [
      'Script scripts/gyulhap-odds/odds.ts: full count of the 4,686,825 nine-card boards and the 8,436,285 ten-card sets with the game’s isHap, plus challenge aggregates (read-only). The tables read src/content/devlog/data/gyulhap-odds.ts, written by that script.',
      'Game rules: src/lib/gyulhap.ts (deck, isHap, dealGyulCards), src/components/gyulhap/GyulhapGame.tsx (hap +1/−1, Gyul +3/−1, same board after a wrong Gyul).',
      `Challenge records: ${n(TEN.games + FIVE.games)} Gyul! Hap! solo 10- and 5-minute challenges in game_results (${R.range.from} to ${R.range.to}, runs with an exit excluded), taken 2026-12-06. Only counts and percentiles were read.`,
    ],
  },
};

export default article;
