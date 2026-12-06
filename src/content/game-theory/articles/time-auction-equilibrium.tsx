// 퍼즐의 게임이론: 시간 경매 — the closed-form equilibrium of one auction (all-pay, sit-out, minus stone), the price of
// time per format, whole-match simulations with the game's engine and aggregate records.
// Every number comes from scripts/game-theory/time-auction.ts via ../data/time-auction.ts.
import type { GTArticle } from '../types';
import { Formula } from '@/components/devlog/figures';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { TA_GT } from '../data/time-auction';

type Loc = 'ko' | 'en';
const SIX = TA_GT.one.find((o) => o.n === 6)!;
const LOT = (v: number) => SIX.lots.find((l) => l.v === v)!;
const F = (f: string) => TA_GT.formats.find((x) => x.format === f)!;
const STD = F('standard'), QK = F('quick'), BC = F('broadcast');
const SIM = (f: string) => TA_GT.sim.find((s) => s.format === f)!;
const PLAN = (f: string, p: string) => SIM(f).plans.find((x) => x.plan === p)!;
const EVO = (f: string) => TA_GT.evolution.find((e) => e.format === f)!;
const SHARE = (f: string, p: string) => EVO(f).mix.find((x) => x.plan === p)!.share;
const R = TA_GT.records!;
const AIQ = R.aiByFormat.find((r) => r.key === 'quick')!;
const AIS = R.aiByFormat.find((r) => r.key === 'standard')!;
const FR = R.friend[0];

const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
const sec = (v: number) => `${Math.round(v)}`;
const PLAN_NAME: Record<string, [string, string]> = {
  model: ['모형대로 + 마지막에 전부', 'Model + all-in on the last'],
  static: ['모형대로, 마지막도 그대로', 'Model, last piece too'],
  always: ['포기 없이 늘 참가', 'Never sit out'],
  bigOnly: ['1점짜리는 모두 포기', 'Skip every 1-pointer'],
  saver: ['절반만 누르기', 'Hold half as long'],
  tiny: ['1점짜리에 0.1초 찌르기', '0.1 s poke at 1-pointers'],
  hoard: ['마지막까지 아끼기', 'Save it all for the last'],
};

const FORMULA = <>v·(q + (1−q)G)<sup>5</sup><br />− m·[(1 − (1−q)G)<sup>5</sup> − q<sup>5</sup>]<br />= c·x</>;
const SIT = <>q<sup>n−1</sup> = <sup>m</sup>&frasl;<sub>v + m</sub></>;

const sitChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '균형에서 "이번엔 포기"를 고르는 확률' : 'Chance of sitting out, at equilibrium'}
    series={[1, 2, 3].map((v, i) => ({ label: loc === 'ko' ? `${v}점짜리` : `${v}-point piece`, color: ['#5fb8ff', '#ffcf3f', '#ff6b6b'][i] }))}
    rows={TA_GT.one.map((o) => ({ label: loc === 'ko' ? `${o.n}명` : `${o.n} players`, values: o.lots.map((l) => 100 * l.sitOut) }))}
    max={100}
    note={loc === 'ko' ? '마이너스 바둑알(m = 1)이 있을 때. 사람이 많을수록, 바둑알 값이 작을수록 더 자주 포기해요.' : 'With the minus stone (m = 1). The more players and the cheaper the piece, the more often each one sits out.'}
  />
);
const holdChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '표준(5:00 × 13) 균형에서 참가했을 때의 누르는 시간' : 'Hold time when taking part, standard format (5:00 × 13)'}
    series={[{ label: loc === 'ko' ? '하위 25%' : '25th pct', color: '#9aa4b8' }, { label: loc === 'ko' ? '중앙값' : 'median', color: '#ffcf3f' }, { label: loc === 'ko' ? '상위 10% 경계' : '90th pct', color: '#ff6b6b' }]}
    rows={STD.holds.map((h) => ({ label: loc === 'ko' ? `${h.v}점짜리` : `${h.v}-pointer`, values: [h.p25, h.median, h.p90] }))}
    unit={loc === 'ko' ? '초' : ' s'}
    note={loc === 'ko' ? '가진 시간은 300초예요. 2·3점짜리의 상위 구간은 실제로는 남은 시간이 상한이 돼요.' : 'Each player has 300 s; for the 2- and 3-pointers the upper range is capped by the time actually left.'}
  />
);
const planChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '한 자리만 계획을 바꿨을 때 (나머지 5명은 "모형 + 마지막에 전부", 표준)' : 'One seat changes plan; five play "model + all-in" (standard)'}
    series={[{ label: loc === 'ko' ? '단독 1위(조각)' : 'Sole first (piece)', color: '#ffcf3f' }, { label: loc === 'ko' ? '탈락' : 'Eliminated', color: '#ff6b6b' }]}
    rows={SIM('standard').plans.map((p) => ({ label: PLAN_NAME[p.plan][loc === 'ko' ? 0 : 1], values: [100 * p.first, 100 * p.out] }))}
    note={loc === 'ko' ? `계획마다 ${TA_GT.sim[0].sims.toLocaleString('en-US')}판을 시뮬레이션했어요. 동점 꼴찌는 함께 탈락해요.` : `${TA_GT.sim[0].sims.toLocaleString('en-US')} simulated matches per plan. Players tied for last are all eliminated.`}
  />
);
const lotRows = (loc: Loc) => SIX.lots.map((l) => [loc === 'ko' ? `${l.v}점` : `${l.v}`, pct(l.sitOut, 1), pct(l.nobody, 1), pct(l.lone, 1), pct(l.minusGiven, 1)]);
const priceRows = (loc: Loc) => [QK, STD, BC].map((f) => [
  loc === 'ko' ? { quick: '빠른 경매', standard: '표준', broadcast: '방송 규칙' }[f.format]! : { quick: 'Quick', standard: 'Standard', broadcast: 'Broadcast' }[f.format]!,
  loc === 'ko' ? `${f.bankSec}초 × ${f.rounds}회` : `${f.bankSec} s × ${f.rounds}`,
  String(f.pointsOnTable),
  loc === 'ko' ? `${sec(f.secondsPerPoint)}초` : `${sec(f.secondsPerPoint)} s`,
  loc === 'ko' ? `${sec(f.holds[0].median)}초` : `${sec(f.holds[0].median)} s`,
]);
const evoRows = (loc: Loc) => EVO('standard').mix.map((m) => [PLAN_NAME[m.plan][loc === 'ko' ? 0 : 1], pct(SHARE('quick', m.plan)), pct(m.share)]);
const recRows = (loc: Loc) => [
  [loc === 'ko' ? `AI전 빠른 경매 (${AIQ.rows}판)` : `vs AI, quick (${AIQ.rows})`, pct(AIQ.first), pct(AIQ.out, 1), AIQ.minus.toFixed(2), pct(AIQ.leftShare, 1)],
  [loc === 'ko' ? `AI전 표준 (${AIS.rows}판)` : `vs AI, standard (${AIS.rows})`, pct(AIS.first), pct(AIS.out, 1), AIS.minus.toFixed(2), pct(AIS.leftShare, 1)],
  [loc === 'ko' ? `친구·공개 방 (${FR.rows}명·판)` : `Friend and open rooms (${FR.rows})`, pct(FR.first), pct(FR.out, 1), FR.minus.toFixed(2), pct(FR.leftShare, 1)],
  [loc === 'ko' ? '시뮬레이션: 모형 6명 (표준)' : 'Simulation: six model players (standard)', pct(PLAN('standard', 'model').first), pct(PLAN('standard', 'model').out, 1), PLAN('standard', 'model').minus.toFixed(2), '0%'],
];
const lowTie = PLAN('standard', 'model').lowTie, lowTieQ = PLAN('quick', 'model').lowTie;

const article: GTArticle = {
  slug: 'time-auction-equilibrium',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['timeAuction'],
  related: ['auctions', 'chicken-game', 'backward-induction', 'tournament-incentives', 'minimax-mixed-strategy'],
  ko: {
    meta: {
      title: '시간 경매의 균형 — 언제 포기하고, 1초는 몇 점일까 | 퍼즐의 게임이론',
      description: '데블스 플랜 시간 경매를 올페이 경매로 풀었어요. 마이너스 바둑알이 있을 때 균형에서 포기하는 확률(1점짜리 87%), 형식별 "1점의 값"(표준 약 188초), 엔진으로 돌린 판 전체 시뮬레이션, 그리고 실제 기록까지 비교했어요.',
      keywords: ['시간 경매 공략', '데블스 플랜 시간 경매', '데스룸 시간 경매', '올페이 경매', '소모전', '시간 경매 전략', '게임 이론', '퍼즐의 게임이론'],
    },
    title: '시간 경매의 균형',
    lead: '버튼을 누르고 있는 시간이 곧 입찰가인 경매. 언제 손을 떼야 하는지 끝까지 계산해 봤어요.',
    intro: [
      '[시간 경매](/time-auction)에서는 모두가 버튼을 누른 채 시작하고, 가장 오래 버틴 사람이 바둑알을 가져가요. 그런데 **진 사람도 누른 만큼 시간을 잃어요.** 게다가 둘 이상이 참가하면 가장 먼저 손을 뗀 사람이 마이너스 바둑알을 받아요. 시간이 곧 돈인 이 게임에서 "얼마나 버틸까"와 "아예 포기할까"에는 계산할 수 있는 답이 있어요.',
      '이 글은 그 답을 세 단계로 구했어요. 먼저 경매 한 번의 균형을 식으로 풀고, 다음으로 형식마다 "1초가 몇 점인지"를 정하고, 마지막으로 게임 엔진 그대로 판 전체를 수만 번 돌려 어떤 계획이 살아남는지 봤어요. 그리고 PUZZLTHINK에서 실제로 둔 기록과 비교했어요.',
    ],
    summary: '올페이 경매로 푼 시간 경매: 균형에서 포기하는 확률, 형식별 1점의 값, 판 전체 시뮬레이션과 실제 기록.',
    sections: [
      {
        id: 'what-auction',
        title: '시간 경매는 어떤 경매인가',
        blocks: [
          { type: 'p', text: '누가 아직 누르고 있는지는 보이지 않아요. 보드의 시간은 누군가 누르고 있는 한 계속 흐르는데, 그 "누군가"에는 나도 포함되니 시간이 흐른다는 사실만으로는 아무것도 알 수 없어요. 그래서 "몇 초까지 버틸지"는 처음부터 정해 두는 것과 같아요. 경제학으로 말하면 **봉인 입찰 올페이 경매(all-pay auction)**예요. 모두가 자기 입찰가를 내고, 가장 높은 사람이 물건을 가져가요(「[경매](/game-theory/auctions)」).' },
          { type: 'p', text: '흔히 이런 버티기 게임을 「[치킨 게임](/game-theory/chicken-game)」의 사촌인 **소모전(war of attrition)**이라고 부르지만, 소모전에서는 이긴 사람이 "2등이 포기한 시점"까지만 내요. 시간 경매의 승자는 **자기가 누른 시간 전부**를 내요. 2등이 10초에 손을 뗐어도 내가 60초를 정해 두었다면 60초가 빠져요. 이 차이 때문에 시간 경매는 소모전이 아니라 올페이 경매로 푸는 게 맞아요.' },
          { type: 'p', text: '우리 규칙에는 방송에 없던 장치가 두 개 더 있어요. 바둑알마다 값이 있고(마지막 3점, 세 번째마다 2점, 나머지 1점), 둘 이상이 실제로 입찰하면 **가장 짧게 누른 한 명이 마이너스 바둑알(−1점)**을 받아요. 카운트다운 중에 손을 떼면 시간도, 마이너스도 없이 빠질 수 있어요.' },
        ],
      },
      {
        id: 'one-auction',
        title: '경매 한 번을 풀면',
        blocks: [
          { type: 'p', text: '모형은 단순하게 잡았어요. 점수 1점의 가치를 1로, 시간 1초의 가치를 c점으로 놓아요. 그러면 값이 v점인 경매에서 x초를 누른 사람의 이득은 "v × 이길 확률 − 1 × 마이너스 받을 확률 − c × x"예요. 여섯 명이 모두 같은 방식으로 섞는 **대칭 균형**을 찾으면 세 가지가 차례로 정해져요.' },
          { type: 'list', ordered: true, items: [
            '**맨 위**: 가장 오래 누르는 사람은 반드시 이기니 이득이 v − c·x예요. 균형에서는 참가해도 기대 이득이 0이어야 해서, 가장 긴 입찰은 x = v/c가 돼요. 바둑알 값만큼의 시간이 상한이에요.',
            '**맨 아래**: 0.1초만 누르는 사람은 다른 사람이 모두 포기했을 때만 이기고, 한 명이라도 들어오면 마이너스를 받아요. 이 값이 0이 아니면 "아주 짧게 누르기"가 공짜 이득이 되니, 균형에서는 0이어야 해요. 여기서 포기 확률 q가 나와요.',
            '**그 사이**: 어느 시간을 골라도 이득이 똑같이 0이 되도록 입찰 분포 G가 정해져요.',
          ] },
          { type: 'figure', node: <Formula note="위: 포기 확률 q (n명, 바둑알 값 v, 마이너스 m = 1). 아래: 참가했을 때 x초 미만으로 누를 확률 G(6명). 두 식 모두 '어느 선택을 해도 기대 이득이 0'에서 나와요.">{SIT}<br />{FORMULA}</Formula> },
          { type: 'p', text: `6명, 1점짜리라면 q⁵ = 1/2이라 **한 사람이 포기할 확률이 ${pct(LOT(1).sitOut, 1)}**예요. 2점짜리는 ${pct(LOT(2).sitOut, 1)}, 3점짜리는 ${pct(LOT(3).sitOut, 1)}. 균형의 대부분은 "들어가지 않기"예요. 그 결과 1점짜리 경매의 ${pct(LOT(1).nobody, 1)}는 아무도 입찰하지 않아 유찰되고, ${pct(LOT(1).lone, 1)}는 혼자 들어온 사람이 가져가요.` },
          { type: 'table', caption: '6명 균형에서 경매 한 번의 모습', head: ['바둑알 값', '한 사람이 포기', '아무도 안 들어옴', '혼자 들어옴', '마이너스가 나옴'], rows: lotRows('ko') },
          { type: 'figure', node: sitChart('ko') },
          { type: 'callout', tone: 'note', title: '마이너스 바둑알이 만드는 포기', text: '마이너스가 없으면 아주 짧게 눌러도 잃을 게 없어서, 모두가 일단 들어오는 게 맞아요. 마이너스 하나가 "들어오려면 꽤 오래 누를 각오를 하라"는 문턱을 만들고, 그 문턱이 포기를 균형의 주된 선택으로 바꿔요. 경매에 참가자가 많을수록 문턱은 더 높아져요.' },
          { type: 'p', text: '균형에서 모든 사람의 기대 이득은 0이에요. 바둑알의 값이 고스란히 시간으로 치러진다는 뜻이고, 올페이 경매에서 잘 알려진 **"지대의 완전 소진"**이에요. 스크립트는 이 해가 정말 균형인지 0.1초 단위로 모든 입찰 시간을 대 보며 확인했고, 어떤 순수 입찰도 0보다 나은 이득을 내지 못했어요.' },
        ],
      },
      {
        id: 'price-of-time',
        title: '1초는 몇 점일까',
        blocks: [
          { type: 'p', text: '남은 시간은 끝나면 동점 처리에만 쓰여요. 그러니 대체로 다 쓰는 게 맞고, 판 전체에서 "테이블이 평균적으로 쓰는 시간 = 가진 시간"이 되는 c를 고르면 형식마다 **1점의 값**이 나와요.' },
          { type: 'table', caption: '형식별 1점의 값 (6명)', head: ['형식', '시간 × 경매', '걸린 점수', '1점의 값', '1점짜리 중앙 입찰'], rows: priceRows('ko') },
          { type: 'figure', node: holdChart('ko') },
          { type: 'p', text: `표준 형식에서 1점은 약 ${sec(STD.secondsPerPoint)}초예요. 하지만 이건 "가장 오래 누를 수 있는 시간"이고, 실제로 참가했을 때 누르는 시간은 1점짜리가 중앙값 ${sec(STD.holds[0].median)}초, 하위 25%는 ${sec(STD.holds[0].p25)}초 정도예요. 가장 많이 들어오는 3점짜리도 중앙값이 ${sec(STD.holds[2].median)}초예요. 평균으로 보면 균형은 **드물게, 들어갈 땐 꽤 길게** 누르는 전략이에요.` },
        ],
      },
      {
        id: 'whole-match',
        title: '판 전체: 끝에서 거꾸로 읽으면',
        blocks: [
          { type: 'p', text: '경매 한 번의 균형만으로는 부족해요. 「[역진 귀납](/game-theory/backward-induction)」으로 마지막 경매부터 보면, 마지막이 끝난 뒤 시간은 점수가 아니에요. 그러니 마지막 3점짜리에서는 남은 시간을 모두 거는 게 맞아 보여요. 그래서 먼저 "경매마다 위의 균형대로, 마지막엔 남은 시간 전부"를 기본 모형으로 정했어요. 그리고 게임 엔진(실제 판정과 순위 규칙)으로 6명 판을 돌리면서 한 자리만 계획을 바꿔 봤어요. 상금은 방송과 같이 **단독 1위 +1, 탈락 −1**로 쳤어요.' },
          { type: 'figure', node: planChart('ko') },
          { type: 'p', text: `"마지막까지 아끼기"는 바둑알을 거의 못 따고 마지막 한 판에 거는 도박이라 탈락이 잦고(${pct(PLAN('standard', 'hoard').out)}), "0.1초 찌르기"는 바둑알을 가장 많이(평균 ${PLAN('standard', 'tiny').tokens.toFixed(1)}개) 모으지만 마이너스도 ${PLAN('standard', 'tiny').minus.toFixed(1)}개를 받아요. 눈여겨볼 건 **"마지막도 모형대로"**예요. 마지막에 다 걸지 않아 시간을 평균 ${sec(PLAN('standard', 'static').left)}초 남기는데, 탈락률이 가장 낮아요(${pct(PLAN('standard', 'static').out, 1)}).` },
          { type: 'p', text: `이유는 동점이에요. 점수가 작은 정수라서 판의 ${pct(lowTie)}(빠른 경매는 ${pct(lowTieQ)})에서 **꼴찌 점수가 두 명 이상 겹쳤어요.** 그때 누가 탈락하는지는 남은 시간이 정해요. 역진 귀납의 전제("마지막 뒤엔 시간이 쓸모없다")가 이 규칙에서는 틀린 셈이에요. 시간은 동점 처리라는 형태로 마지막 뒤에도 값을 가져요.` },
          { type: 'p', text: '모두가 서로에게 맞춰 계획을 바꾸면 어떻게 될까요. 일곱 계획을 섞은 테이블에서 성적이 좋은 계획의 비중을 조금씩 늘리는 **복제자 동역학**을 돌렸어요. 결과는 아래와 같아요. 두 형식 모두 "마지막도 모형대로"(시간을 남겨 동점에 대비)가 가장 큰 몫이 됐고, 나머지가 작게 섞여 남았어요. 한 가지 계획이 모두를 이기지는 못한다는 뜻이고, 섞인 상태에서 각 계획의 성적은 대체로 비슷했어요.' },
          { type: 'table', caption: `복제자 동역학 ${EVO('standard').steps}단계 뒤의 비중`, head: ['계획', '빠른 경매', '표준'], rows: evoRows('ko') },
        ],
      },
      {
        id: 'records',
        title: '실제 기록과 비교',
        blocks: [
          { type: 'p', text: `시간 경매 기록(${R.range.from}~${R.range.to}, 집계만)을 봤어요. 판 수가 아직 많지 않아(AI전 ${AIQ.rows + AIS.rows}판, 친구·공개 방 ${FR.rows}명·판) 큰 흐름만 읽을 수 있어요.` },
          { type: 'table', caption: '사람의 결과 (AI전은 사람 1명 기준, 친구 방은 참가자마다 한 줄)', head: ['', '단독 1위', '탈락', '마이너스/판', '남긴 시간'], rows: recRows('ko') },
          { type: 'list', items: [
            `**사람은 시간을 거의 다 써요.** 남긴 시간이 AI전에서 평균 3% 안팎, 친구 방에서도 ${pct(FR.leftShare)} 정도예요. "남는 시간은 낭비"라는 균형의 기본 감각은 이미 몸에 배어 있어요. 다만 시뮬레이션은 동점 대비로 일부를 남기는 쪽이 탈락을 줄인다고 말해요.`,
            `**친구 방에서는 마이너스를 많이 받아요.** 한 판에 평균 ${FR.minus.toFixed(2)}개로, 모형 6명 판의 한 사람 몫(${PLAN('standard', 'model').minus.toFixed(2)}개)보다 훨씬 많아요. 참가 인원이 평균 ${FR.players.toFixed(1)}명으로 적은데도요. 균형보다 **자주, 짧게** 들어온다는 신호예요. 위 표처럼 사람이 적을수록 포기 확률은 낮아지지만, 마이너스를 받을 만큼 짧게 누르는 건 균형이 아니에요.`,
            `**AI전 빠른 경매에서 사람은 단독 1위 ${pct(AIQ.first)}, 탈락 ${pct(AIQ.out, 1)}**였어요. 여섯 명 중 한 명이니 기준은 1위 17%, 탈락 17% 정도예요. 이 형식의 AI는 아직 사람에게 상대가 되지 않는다는 뜻이고, 표준 형식에서는 차이가 훨씬 작아요(1위 ${pct(AIS.first)}).`,
          ] },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', items: [
            '**1점짜리는 대부분 포기가 정답이에요.** 6명 균형에서 한 사람이 들어갈 확률은 13% 정도예요. 들어가기로 했다면 짧게 누르지 말고 제값(표준이면 수십 초)을 각오하세요.',
            '**0.1초 찌르기의 손익분기는 "나머지가 모두 포기할 확률 1/2"이에요.** 1점짜리에서 다른 사람이 모두 빠질 것 같을 때만 의미가 있어요. 사람이 적은 방, 다들 시간이 바닥난 후반이 그런 때예요.',
            '**3점짜리는 가장 많은 사람이 들어오는 경매예요.** 마이너스가 나올 확률도 가장 높아요(6명 기준 45%). 들어갈 거면 확실히 길게, 아니면 카운트다운에서 빠지세요.',
            '**시간을 조금은 남기세요.** 꼴찌 점수가 겹치는 판이 셋 중 하나가 넘어요. 그때 탈락을 피하게 해 주는 건 남은 시간뿐이에요.',
            '**공개되는 정보를 세세요.** 낙찰 시간과 승자는 모두에게 보여요. 누가 큰 시간을 썼는지 세어 두면 후반에 누가 들어올 수 없는지 알 수 있어요.',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/time-auction.ts → src/content/game-theory/data/time-auction.ts. 다시 돌리려면 node scripts/game-theory/time-auction.ts --ts src/content/game-theory/data/time-auction.ts(약 2분).',
            '한 번의 경매: 점수에 선형, 시간 1초 = c점으로 놓은 대칭 균형을 닫힌 식으로 풀었어요. 0.1초 격자에서 모든 순수 입찰을 대 보며 더 나은 이득이 없음을 확인했어요. 연속 분포라 정확히 같은 시간이 나올 일(유찰)은 무시했어요.',
            '1점의 값 c: 형식의 모든 경매에서 테이블이 기대로 쓰는 시간이 6명의 시간 합과 같아지도록 정했어요. 사람이 모두 끝까지 남아 있다고 가정한 근사예요.',
            '판 전체: src/lib/timeAuction.ts의 newTimeAuction, taSettle, taStandings로 계획마다 20,000판을 돌렸어요. 입찰은 0.1초로 내림하고 남은 시간이 상한이에요. 상금은 단독 1위 +1, 탈락 −1.',
            '복제자 동역학: 단계마다 각 계획을 현재 비중에서 뽑은 다섯 자리와 4,000판씩 돌려 비중을 갱신했어요. 시뮬레이션이라 몇 % 정도의 흔들림이 있어요.',
            '이 계획들은 이 글을 위해 만든 것이고, 사이트 AI의 판단 방식이 아니에요. 실제 기록은 game_results를 읽기 전용으로 형식·모드별로 집계했어요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Michael R. Baye, Dan Kovenock, Casper G. de Vries, "The all-pay auction with complete information", Economic Theory 8, 1996' },
      { title: 'Arye L. Hillman, John G. Riley, "Politically Contestable Rents and Transfers", Economics & Politics 1(1), 1989' },
      { title: 'John Maynard Smith, "The theory of games and the evolution of animal conflicts", Journal of Theoretical Biology 47(1), 1974' },
      { title: 'Peter D. Taylor, Leo B. Jonker, "Evolutionarily stable strategies and game dynamics", Mathematical Biosciences 40, 1978' },
      { title: '나무위키, 「데블스 플랜: 데스룸/2일차」 (방송 규칙 출처)' },
    ],
  },
  en: {
    meta: {
      title: 'Time Auction equilibrium — when to let go, and what a second is worth | Game theory in our puzzles',
      description: 'The Devil’s Plan Time Auction solved as an all-pay auction. With the minus stone each player sits out a 1-point piece 87% of the time at equilibrium; a point is worth about 188 s in the standard format; whole matches simulated with the game’s engine; and the real records.',
      keywords: ["Time Auction strategy", "The Devil's Plan time auction", 'all-pay auction', 'war of attrition', 'rent dissipation', 'game theory'],
    },
    title: 'Time Auction equilibrium',
    lead: 'An auction where your bid is how long you hold the button. We worked out when to let go.',
    intro: [
      'In [Time Auction](/time-auction) everyone starts holding a button and whoever holds longest takes the stone. But **losers lose the time they held too**, and when two or more take part, the first to let go takes a minus stone. In a game where time is money, "how long to hold" and "whether to take part at all" have answers you can compute.',
      'We found them in three steps: the equilibrium of one auction in closed form, then the worth of a point in seconds for each format, then tens of thousands of whole matches on the game’s own engine to see which plans hold up. Finally we set it all beside the real records.',
    ],
    summary: 'Time Auction as an all-pay auction: how often to sit out at equilibrium, what a point is worth per format, whole-match simulations and the real records.',
    sections: [
      {
        id: 'what-auction',
        title: 'What kind of auction is it?',
        blocks: [
          { type: 'p', text: 'You cannot see who is still holding. The board runs as long as anyone holds, and that "anyone" includes you, so its running tells you nothing. Deciding how long to hold is therefore the same as fixing it in advance: economically, a **sealed-bid all-pay auction**. Everyone submits a bid, the highest takes the item, and everyone pays their own bid (see [auctions](/game-theory/auctions)).' },
          { type: 'p', text: 'Holding-out games are often called a **war of attrition**, a cousin of [chicken](/game-theory/chicken-game), but in a war of attrition the winner pays only until the runner-up gives up. In Time Auction the winner pays **their whole hold**: if you planned 60 seconds and the runner-up let go at 10, you still lose 60. That is why it is an all-pay auction, not a war of attrition.' },
          { type: 'p', text: 'Our rules add two things the broadcast did not have: each stone has a value (the last is worth 3, every third one 2, the rest 1), and when two or more actually bid, **the single shortest hold takes a minus stone (−1)**. Letting go during the countdown costs neither time nor a minus stone.' },
        ],
      },
      {
        id: 'one-auction',
        title: 'Solving one auction',
        blocks: [
          { type: 'p', text: 'The model is simple: a point is worth 1 and a second of time is worth c points. In an auction for a v-point stone, holding x seconds earns "v × chance of winning − 1 × chance of the minus stone − c × x". Looking for a **symmetric equilibrium** in which all six mix the same way, three things follow in turn.' },
          { type: 'list', ordered: true, items: [
            '**The top.** The longest hold always wins, earning v − c·x. At equilibrium taking part must be worth 0, so the longest bid is x = v/c: the stone’s worth in time is the ceiling.',
            '**The bottom.** A 0.1 s hold wins only if everyone else sits out, and takes the minus stone if anyone comes in. If that were worth more than 0, a tiny hold would be a free lunch, so at equilibrium it is worth exactly 0. This fixes the sit-out chance q.',
            '**In between.** The bid distribution G makes every hold time equally worth 0.',
          ] },
          { type: 'figure', node: <Formula note="Top: the sit-out chance q (n players, stone value v, minus stone m = 1). Below: G, the chance a bidder holds less than x seconds (six players). Both come from 'every choice is worth 0 in expectation'.">{SIT}<br />{FORMULA}</Formula> },
          { type: 'p', text: `With six players and a 1-point stone, q⁵ = 1/2, so **each player sits out with probability ${pct(LOT(1).sitOut, 1)}**; ${pct(LOT(2).sitOut, 1)} for a 2-pointer and ${pct(LOT(3).sitOut, 1)} for a 3-pointer. Most of the equilibrium is staying out. As a result ${pct(LOT(1).nobody, 1)} of 1-point auctions get no bid at all, and in ${pct(LOT(1).lone, 1)} a lone bidder takes it.` },
          { type: 'table', caption: 'One auction at the six-player equilibrium', head: ['Stone value', 'A player sits out', 'Nobody bids', 'One bidder', 'Minus stone given'], rows: lotRows('en') },
          { type: 'figure', node: sitChart('en') },
          { type: 'callout', tone: 'note', title: 'The minus stone makes people sit out', text: 'Without a minus stone a tiny hold costs nothing, so everyone should come in. The minus stone sets a threshold ("come in only if you are ready to hold for a while"), and that threshold turns sitting out into the main choice. The more bidders, the higher the threshold.' },
          { type: 'p', text: 'At equilibrium everyone’s expected gain is 0: the stone’s value is paid in full in time, the well-known **full rent dissipation** of all-pay auctions. The script checks the solution by trying every hold on the 0.1 s grid against it; no pure hold does better than 0.' },
        ],
      },
      {
        id: 'price-of-time',
        title: 'What is a second worth?',
        blocks: [
          { type: 'p', text: 'Time left at the end only breaks ties, so on the whole it should be spent. Choosing c so that the table’s expected spending over a match equals the time it has gives the **worth of a point** for each format.' },
          { type: 'table', caption: 'Worth of a point by format (six players)', head: ['Format', 'Time × auctions', 'Points on offer', 'A point is worth', 'Median hold, 1-pointer'], rows: priceRows('en') },
          { type: 'figure', node: holdChart('en') },
          { type: 'p', text: `In the standard format a point is worth about ${sec(STD.secondsPerPoint)} seconds. That is the longest anyone should hold; when taking part in a 1-point auction the median hold is ${sec(STD.holds[0].median)} s and the 25th percentile ${sec(STD.holds[0].p25)} s. Even for the 3-pointer, which draws the most bidders, the median is ${sec(STD.holds[2].median)} s. The equilibrium is **rarely, and then for a good while**.` },
        ],
      },
      {
        id: 'whole-match',
        title: 'The whole match, read backwards',
        blocks: [
          { type: 'p', text: 'One auction is not the whole story. Reading from the end ([backward induction](/game-theory/backward-induction)), time is no longer points after the last auction, so throwing everything left at the last 3-pointer looks right. Our base model is therefore "each auction at the equilibrium above, everything left on the last one". We then ran six-player matches on the game’s engine (its real judging and ranking) with one seat changing plan. Stakes as on the broadcast: **sole first +1, elimination −1**.' },
          { type: 'figure', node: planChart('en') },
          { type: 'p', text: `"Save it all for the last" bets everything on one piece and is often eliminated (${pct(PLAN('standard', 'hoard').out)}); the "0.1 s poke" collects the most stones (${PLAN('standard', 'tiny').tokens.toFixed(1)} on average) but also ${PLAN('standard', 'tiny').minus.toFixed(1)} minus stones. The one to notice is **"model, last piece too"**: it does not go all-in at the end, leaves ${sec(PLAN('standard', 'static').left)} s unspent on average, and has the lowest elimination rate (${pct(PLAN('standard', 'static').out, 1)}).` },
          { type: 'p', text: `The reason is ties. Scores are small integers, so in ${pct(lowTie)} of matches (${pct(lowTieQ)} in the quick format) **two or more players shared the lowest score**, and time left decided who was eliminated. The premise of the backward-induction argument, that time is worthless after the last auction, is false under these rules: through the tiebreak, time keeps its value past the end.` },
          { type: 'p', text: 'What if everyone adapts? We ran **replicator dynamics**: a table mixing the seven plans, nudging toward plans that do better. In both formats "model, last piece too" (keeping time for the tiebreak) became the largest share, with the rest surviving in small amounts. No single plan beats all others, and in the final mix the plans scored about the same.' },
          { type: 'table', caption: `Shares after ${EVO('standard').steps} steps of replicator dynamics`, head: ['Plan', 'Quick', 'Standard'], rows: evoRows('en') },
        ],
      },
      {
        id: 'records',
        title: 'Against the records',
        blocks: [
          { type: 'p', text: `We looked at the Time Auction records (${R.range.from} to ${R.range.to}, aggregates only). There are not many yet (${AIQ.rows + AIS.rows} matches against the AI, ${FR.rows} player-matches in friend and open rooms), so only broad patterns can be read.` },
          { type: 'table', caption: 'People’s results (vs AI: the one person; rooms: one row per player)', head: ['', 'Sole first', 'Eliminated', 'Minus per match', 'Time left'], rows: recRows('en') },
          { type: 'list', items: [
            `**People spend almost all their time**: about 3% left on average against the AI, ${pct(FR.leftShare)} in rooms. The basic equilibrium sense that unspent time is wasted is already there; the simulation adds that a small reserve against ties cuts eliminations.`,
            `**In rooms people take many minus stones**: ${FR.minus.toFixed(2)} per match on average, far more than one player’s share at a six-model table (${PLAN('standard', 'model').minus.toFixed(2)}), although rooms average only ${FR.players.toFixed(1)} players. That points to coming in **often and briefly**. Fewer players do lower the sit-out chance (table above), but a hold short enough to take the minus stone is never the equilibrium.`,
            `**Against the AI in the quick format people were sole first ${pct(AIQ.first)} of the time and eliminated ${pct(AIQ.out, 1)}**, against a one-in-six baseline of about 17% for each. The AI is not yet a match for people in this format; in the standard format the gap is much smaller (first ${pct(AIS.first)}).`,
          ] },
        ],
      },
      {
        id: 'advice',
        title: 'Using it at the table',
        blocks: [
          { type: 'list', items: [
            '**Sit out most 1-pointers.** At the six-player equilibrium each player comes in about 13% of the time. If you do come in, do not hold briefly: be ready to pay a fair price (tens of seconds in the standard format).',
            '**The break-even of a 0.1 s poke is "everyone else sits out half the time".** It only makes sense on a 1-pointer when you expect the others to stay out: small rooms, or late when everyone is low on time.',
            '**The 3-pointer draws the most bidders**, and the minus stone is most likely there (45% at six players). Come in for long, or leave in the countdown.',
            '**Keep a little time.** In more than a third of matches the lowest score is shared, and only time left saves you then.',
            '**Count what is public.** Winning times and winners are shown to all. Tally who spent big, and late in the match you will know who cannot come in.',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/time-auction.ts → src/content/game-theory/data/time-auction.ts. Rerun with node scripts/game-theory/time-auction.ts --ts src/content/game-theory/data/time-auction.ts (about 2 minutes).',
            'One auction: the symmetric equilibrium with linear points and a second worth c points, solved in closed form, then checked by trying every pure hold on the 0.1 s grid. With a continuous distribution exact ties (a void auction) are ignored.',
            'Worth of a point c: set so that the table’s expected spending over all of a format’s auctions equals the six players’ total time. This assumes everyone stays in to the end.',
            'Whole matches: 20,000 per plan with src/lib/timeAuction.ts (newTimeAuction, taSettle, taStandings). Holds are floored to 0.1 s and capped by the time left. Stakes: sole first +1, elimination −1.',
            'Replicator dynamics: each step plays every plan 4,000 times against five seats drawn from the current mix. It is a simulation, so shares wobble by a few percent.',
            'These plans were written for this article and are not how the site’s AI decides. Records are read-only aggregates of game_results by format and mode.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Michael R. Baye, Dan Kovenock, Casper G. de Vries, "The all-pay auction with complete information", Economic Theory 8, 1996' },
      { title: 'Arye L. Hillman, John G. Riley, "Politically Contestable Rents and Transfers", Economics & Politics 1(1), 1989' },
      { title: 'John Maynard Smith, "The theory of games and the evolution of animal conflicts", Journal of Theoretical Biology 47(1), 1974' },
      { title: 'Peter D. Taylor, Leo B. Jonker, "Evolutionarily stable strategies and game dynamics", Mathematical Biosciences 40, 1978' },
      { title: 'Namuwiki, "데블스 플랜: 데스룸/2일차" (source of the broadcast rules, Korean)' },
    ],
  },
};

export default article;
