import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { GSB_BIDS as D } from '../data/gold-silver-bronze-bids';

// Every number in the text comes from the generated data file (scripts/game-theory/gold-silver-bronze-bids.ts).
const R = D.rooms, M = D.model, SD = R.showdowns;
const pc = (a: number, b: number) => Math.round((1000 * a) / b) / 10;
const gold = (g: number) => R.goldPerHand.find((x) => x.gold === g)!;
const phase = (p: string) => R.goldByPhase.find((x) => x.phase === p)!;
const lw = (w: number) => R.leaderWeights.find((x) => x.k === w)?.n ?? 0;
const leaders = R.leaderWeights.reduce((a, x) => a + x.n, 0);
const light = lw(3) + lw(4) + lw(5);
const fd = (d: number) => R.followerDelta.find((x) => x.k === d)?.n ?? 0;
const followers = R.followerDelta.reduce((a, x) => a + x.n, 0);
const left = (g: number) => R.leftoverGold.find((x) => x.gold === g)!.seats;
const fr = (g: number) => M.firstRound.find((x) => x.gold === g)!.guaranteed;
const A = R.after;
const WEIGHTS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const weightChart = (loc: 'ko' | 'en') => (
  <GTBarChart
    label={loc === 'ko' ? '선이 올린 무게의 분포' : 'Weights put on the scale by the first player'}
    categories={WEIGHTS.map(String)}
    series={[{ name: loc === 'ko' ? '라운드 수' : 'rounds', values: WEIGHTS.map(lw) }]}
    unit=""
    decimals={0}
    xLabel={loc === 'ko' ? '선의 무게 (g)' : "first player's weight (g)"}
  />
);
const afterChart = (loc: 'ko' | 'en') => {
  const keys = ['loss', 'win', 'noShow'] as const;
  const cats = loc === 'ko' ? ['쇼다운에서\n진 뒤', '쇼다운에서\n이긴 뒤', '쇼다운 없던\n판 뒤'] : ['after a\nshowdown loss', 'after a\nshowdown win', 'after no\nshowdown'];
  return (
    <GTBarChart
      label={loc === 'ko' ? '직전 판 결과별, 다음 판에 금을 넣은 비율 (95% 구간)' : 'Share of next hands with gold, by the previous round (95% interval)'}
      categories={cats}
      series={[{ name: loc === 'ko' ? '금을 넣은 비율' : 'hands with gold', values: keys.map((k) => A[k].withGoldPct), ci: keys.map((k) => A[k].withGoldCI ) }]}
      max={80}
    />
  );
};

const article: GTArticle = {
  slug: 'gold-silver-bronze-bids',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['goldSilverBronze'],
  related: ['auctions', 'colonel-blotto', 'bluffing', 'choice-holdem-split'],
  ko: {
    meta: {
      title: '금은동, 입찰에 숨은 심리 — 전액 지불 경매와 블로토로 읽은 실제 판 | PUZZLTHINK 게임 이론',
      description: `금은동은 저울에 올린 알을 이기든 지든 잃는 전액 지불 경매예요. 실제 방 ${R.rounds}라운드·${R.hands}개 손을 세어 선의 무게, 금을 쓰는 시점, 진 뒤의 금, 은이 승부를 가르는 비율을 보고, 금 경주 모형의 균형과 비교했어요. 표본이 작다는 점도 숫자로 밝혔어요.`,
      keywords: ['금은동 공략', '더 타임 호텔 금은동', '전액 지불 경매', '블로토 게임', '금은동 전략', '경매 심리'],
    },
    title: '금은동 — 입찰에 숨은 심리',
    lead: '이기든 지든 저울에 올린 알은 사라진다. 그때 사람들은 금을 언제, 얼마나 거는가.',
    intro: [
      `금은동은 경매처럼 보이지만 보통 경매와 결정적으로 달라요. 저울에 올린 금·은·동 알은 **이기든 지든, 다이(포기)하든 모두 사라져요**. 경제학에서는 이런 경매를 [전액 지불 경매(all-pay auction)](/game-theory/auctions)라고 불러요. 진 사람도 입찰가를 내는 경매예요. 게다가 금 3개를 여러 판에 나눠 쓰는 구조라서, 한정된 병력을 여러 전장에 나누는 [블로토 게임](/game-theory/colonel-blotto)과도 닮았어요.`,
      `이 글은 PUZZLTHINK 금은동의 친구방·오픈 대전 기록 ${R.matchesWithHands}판, ${R.rounds}라운드, 저울에 오른 손 ${R.hands}개를 세었어요. **표본이 작아요.** 방 기록은 이틀 뒤 지워져서, 이 글을 쓸 때 남아 있던 게 전부예요. 그래서 비율마다 95% 구간을 함께 적고, 단정하지 않을 곳은 단정하지 않았어요. 대신 판의 구조를 단순하게 만든 "금 경주" 모형을 정확히 풀어서, 실제 행동과 견줄 기준을 세웠어요.`,
    ],
    summary: `손의 ${gold(0).pct}%는 금 없이 올라가요. 금 2개 이상은 ${gold(2).pct + gold(3).pct}%뿐, 모형도 "1개면 충분하다"고 말해요.`,
    sections: [
      {
        id: 'rules',
        title: '규칙: 무게는 공개, 색은 비공개',
        blocks: [
          { type: 'p', text: '각자 금 3개(3g), 은 10개(2g), 동 20개(1g), 모두 49g을 들고 시작해요. 라운드마다 선이 3~12g을 저울에 올리고, 나머지는 선의 무게 ±2g 안에서 올려요. **보이는 건 무게뿐**이고, 어떤 색을 올렸는지는 쇼다운에서만 공개돼요. 쇼다운에서는 금이 많은 쪽, 같으면 은, 그다음 동이 이겨요. 무게는 승패와 상관없어요. 올린 알은 승패와 상관없이 사라지고, 게임이 끝날 때 남은 알은 아무 가치가 없어요.' },
          { type: 'p', text: '이 규칙에서 몇 가지가 바로 나와요. 무게 5g 이하에는 금이 많아야 1개, 6~8g에는 2개, 9g 이상이어야 3개가 들어가요. 그래서 **선의 무게는 모두의 금에 상한을 거는 신호**예요. 또 금은 쓰면 사라지고 남겨도 사라지니, 금 3개를 "언제" 쓰느냐가 게임의 뼈대가 돼요.' },
        ],
      },
      {
        id: 'opening',
        title: '선은 가볍게 연다',
        blocks: [
          { type: 'figure', node: weightChart('ko'), caption: `선 ${leaders}번 가운데 ${lw(3)}번이 최소인 3g, ${light}번(${pc(light, leaders)}%)이 5g 이하였어요.` },
          { type: 'p', text: `선이 올린 무게는 가벼운 쪽에 몰려 있어요. **${pc(lw(3), leaders)}%가 최소 무게 3g**이고, 5g 이하가 ${pc(light, leaders)}%예요. 3g으로 열면 따르는 사람은 1~5g만 올릴 수 있으니, 그 판에서는 누구도 금을 2개 이상 쓸 수 없어요. 가벼운 첫 수는 판의 판돈을 작게 묶는 수예요.` },
          { type: 'p', text: `따르는 사람은 선보다 2g 가볍게(${fd(-2)}번), 같게(${fd(0)}번), 1g 무겁게(${fd(1)}번) 올린 경우가 많았어요(모두 ${followers}번). 2g 가볍게 올리는 건 사실상 "이번 판은 버린다"는 수예요. 2g 무겁게 올린 ${fd(2)}번은 선보다 금을 하나 더 넣을 여지를 만드는 수고요.` },
        ],
      },
      {
        id: 'gold',
        title: '금은 아끼되, 남기지 않는다',
        blocks: [
          { type: 'table', caption: `저울에 오른 손 ${R.hands}개의 금 개수`, head: ['금', '손 수', '비율'], rows: R.goldPerHand.map((g) => [`${g.gold}개`, String(g.n), `${g.pct}%`]) },
          { type: 'p', text: `손의 ${gold(0).pct}%는 금이 없었고, 금 2개는 ${gold(2).n}번, 금 3개를 한 번에 올린 손은 없었어요. 무게가 허락하는 최대 금을 넣은 손은 ${R.usedMaxPct}%(95% 구간 ${R.usedMaxCI[0]}~${R.usedMaxCI[1]}%)이고, 금을 넣을 수 있었는데 하나도 안 넣은 손이 ${R.zeroWhenCouldPct}%예요. 사람들은 금을 **아껴요**.` },
          { type: 'table', caption: '무게 구간별 실제 금과 넣을 수 있었던 최대 금 (남은 금 기준)', head: ['무게', '손 수', '평균 금', '넣을 수 있던 최대 금(평균)', '최대로 넣은 비율'], rows: R.bands.map((b) => [`${b.band}g`, String(b.n), String(b.meanGold), String(b.meanMaxGold), `${b.atMaxPct}%`]) },
          { type: 'p', text: `그렇다고 금을 쌓아 두다 버리지도 않았어요. 기록이 끝난 시점에 남은 금을 보면 ${R.seatsEnded}자리 중 **${left(0)}자리가 금을 다 썼어요**(1개 남김 ${left(1)}자리, 2개 남김 ${left(2)}자리). 라운드 구간별로 보면 한 손의 평균 금은 1~3라운드 ${phase('1–3').goldPerHand}, 4~6라운드 ${phase('4–6').goldPerHand}, 7~9라운드 ${phase('7–9').goldPerHand}개예요. 초반에는 아끼고, 중반에 쓰고, 막판에는 이미 다 쓴 모양이에요.` },
        ],
      },
      {
        id: 'model',
        title: '금 경주 모형: 하나면 충분하다',
        blocks: [
          { type: 'p', text: `금을 언제, 몇 개 쓸지를 보려고 판을 단순하게 만들었어요. 두 사람이 금 3개씩 들고 ${M.rounds}라운드(실제 판의 중간값)를 해요. 라운드마다 둘이 동시에 남은 금 0~3개를 걸고, **금이 많은 쪽이 그 라운드를 이겨요**. 같으면 동전 던지기(은과 동의 승부를 대신)예요. 건 금은 승패와 상관없이 사라지고, 남은 금은 가치가 없어요. 이긴 라운드 수가 점수예요. 라운드마다 남은 판의 값을 넣은 행렬 게임을 만들고 끝에서부터 거꾸로 정확히 풀었어요([역진 귀납](/game-theory/backward-induction)).` },
          { type: 'p', text: `균형의 값은 대칭이니 ${M.value}라운드, 정확히 절반이에요. 흥미로운 건 첫 라운드에 몇 개를 거느냐에 따라 **보장되는** 점수예요. 상대가 그걸 알고 최선으로 대응한다고 놓고 계산했어요.` },
          { type: 'table', caption: `첫 라운드에 건 금과, 그 뒤 최선을 다할 때 보장되는 이긴 라운드 수 (${M.rounds}라운드 중)`, head: ['첫 라운드의 금', '보장되는 라운드'], rows: M.firstRound.map((f) => [`${f.gold}개`, String(f.guaranteed)]) },
          { type: 'p', text: `금 0개나 1개는 균형 값 ${fr(0)}을 그대로 지켜요. 하지만 **2개를 걸면 ${fr(2)}, 3개를 걸면 ${fr(3)}으로 떨어져요.** 상대는 금 하나 없이 그 라운드를 내주고, 아낀 금으로 다른 라운드를 가져가면 되니까요. 이기는 데 필요한 건 "상대보다 하나 더"이고, 그 이상은 그냥 버리는 돈이에요. 블로토 게임의 교훈과 같아요. 한 전장에 병력을 몰면 다른 전장을 잃어요.` },
          { type: 'table', caption: '몇 가지 고정 계획을 균형 상대와 붙였을 때 이긴 라운드 수', head: ['계획', '이긴 라운드'], rows: [
            ['균형', String(M.plans.equilibrium)],
            ['처음 세 라운드에 하나씩', String(M.plans.oneEachFirst)],
            ['마지막 세 라운드에 하나씩', String(M.plans.oneEachLast)],
            ['끝에서 둘째 라운드에 1개, 마지막에 2개', String(M.plans.twoThenOne)],
            ['마지막 라운드에 몰아서 3개', String(M.plans.hoardToEnd)],
            ['첫 라운드에 몰아서 3개', String(M.plans.allAtOnce)],
          ] },
          { type: 'p', text: `"하나씩 나눠 쓰기"는 시점과 상관없이 균형만큼 해요. 한 번에 몰아 쓰는 계획은 모두 손해예요. 이 기준으로 보면 실제 사람들의 행동은 꽤 균형에 가까워요. **금 2개 이상을 한 손에 넣은 경우가 ${gold(2).pct + gold(3).pct}%뿐**이고, 금을 끝까지 남긴 자리도 드물었어요.` },
          { type: 'callout', tone: 'note', title: '모형이 빼놓은 것', text: '실제 게임에는 칩 베팅이 있어서 라운드마다 판돈이 달라요. 큰 판에 금을 쓰는 건 손해가 아닐 수 있어요. 또 은이 10개나 있어서 금이 같을 때의 승부가 동전 던지기가 아니고, 게임이 언제 끝날지도 정해져 있지 않아요(남은 무게가 모자라면 끝나요). 모형은 "금의 시점"만 떼어 본 기준선이에요.' },
        ],
      },
      {
        id: 'silver',
        title: '승부는 은이 가른다',
        blocks: [
          { type: 'p', text: `라운드의 ${R.roundsShowdownPct}%가 쇼다운까지 갔어요. 쇼다운 ${SD.n}번 가운데 **금으로 갈린 판이 ${SD.byGold}번, 은으로 갈린 판이 ${SD.bySilver}번**, 동으로 갈린 판이 ${SD.byBronze}번, 완전히 같아 팟이 넘어간 판이 ${SD.tie}번이에요. 금 개수가 달랐던 ${SD.moreGoldCases}번은 규칙대로 모두 금이 많은 쪽이 이겼어요.` },
          { type: 'p', text: '둘 다 금을 아끼니 쇼다운의 절반 가까이는 금 0 대 0, 1 대 1에서 은의 개수로 갈려요. 이게 금은동이 "금 게임"이 아니라 금·은 두 단계의 블로토인 이유예요. 은 10개는 금보다 넉넉해 보이지만, 무게 2g이라 저울을 빨리 채워서 남은 무게를 깎아요. 금을 아끼는 사람끼리의 싸움에서는 은을 언제 몰아 쓰느냐가 다음 승부처가 돼요.' },
          { type: 'p', text: `또 하나, 전액 지불 경매의 비용이 보여요. 쓰인 금 ${R.goldTotal}개 가운데 **${R.goldNoShowdownPct}%는 쇼다운 없이 끝난 라운드**, 곧 누군가 다이한 라운드에 들어갔어요. 다이한 사람의 알은 이기지도 못하고 사라졌고, 이긴 사람의 금도 쇼다운 없이 끝났으니 "금이 없었어도 이겼을" 판일 수 있어요. 전액 지불 경매에서는 이런 낭비가 구조적으로 생겨요.` },
        ],
      },
      {
        id: 'tilt',
        title: '진 뒤에는 금을 더 건다',
        blocks: [
          { type: 'figure', node: afterChart('ko'), caption: `쇼다운에서 진 다음 판에는 ${A.loss.withGoldPct}%가 금을 넣었고, 이긴 다음 판에는 ${A.win.withGoldPct}%였어요. 세로줄은 95% 구간이에요.` },
          { type: 'p', text: `직전 쇼다운에서 **진 사람은 다음 판에 ${A.loss.withGoldPct}%**가 금을 넣었고(평균 ${A.loss.meanGold}개, ${A.loss.n}번), **이긴 사람은 ${A.win.withGoldPct}%**였어요(평균 ${A.win.meanGold}개, ${A.win.n}번). 쇼다운 없이 끝난 판 다음은 ${A.noShow.withGoldPct}%예요. 차이는 크지만 구간(${A.loss.withGoldCI[0]}~${A.loss.withGoldCI[1]}% 대 ${A.win.withGoldCI[0]}~${A.win.withGoldCI[1]}%)이 아슬아슬하게 겹쳐서, 확실하다고 말하려면 판이 더 쌓여야 해요.` },
          { type: 'p', text: '이 모양은 두 가지로 설명할 수 있어요. 하나는 심리예요. 행동경제학에서는 손실 뒤에 "본전을 찾으려는" 위험 추구가 반복해서 관찰됐어요(세일러와 존슨의 본전 효과). 다른 하나는 계산이에요. 쇼다운에서 진 사람은 대개 그 판에 금을 덜 썼으니 남은 금이 상대보다 많고, 금 경주 모형에서도 금이 상대보다 많은 쪽은 금을 쓰는 게 이득이에요. 이 표본으로는 둘을 가를 수 없어요. 다만 금을 더 거는 것 자체는 계산으로도 이상한 행동이 아니라는 점은 기억해 둘 만해요.' },
          { type: 'p', text: '전액 지불 경매 실험에서는 사람들이 이론보다 **많이** 입찰하는 과다 입찰이 자주 보고돼요. 금은동의 금에서는 그 반대로 아끼는 모습이 더 두드러졌어요. 금 3개라는 아주 작은 예산과, 남은 금을 세는 추리 노트가 과다 입찰을 막는 장치로 작동하는 것 같아요.' },
        ],
      },
      {
        id: 'lessons',
        title: '게임에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**금은 "하나 더"만.** 모형에서 첫 라운드에 금 2개를 걸면 ${fr(2)}, 3개면 ${fr(3)}라운드로 떨어져요. 상대보다 하나 많으면 충분해요.`,
            `**가벼운 선은 판을 묶어요.** 5g 이하로 열면 모두의 금이 1개로 묶여요. 실제 선의 ${pc(light, leaders)}%가 그렇게 열었어요.`,
            `**은을 세기.** 쇼다운의 절반 가까이(${SD.bySilver}/${SD.n})는 은으로 갈렸어요. 금만큼 은의 남은 수도 세세요.`,
            '**남기지 않기.** 끝날 때 남은 금은 0점이에요. 남은 무게가 줄면 금을 쓸 때예요.',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'list', items: [
            `**기간**: 2026년 12월 4일 ~ 12월 5일(한국 시간). 방 기록은 이틀이 지나면 지워져서, 이 글을 쓸 때 남아 있던 친구방·오픈 대전 ${R.matches}판(2인 ${R.matchesBySeats['2']}판, 3인 ${R.matchesBySeats['3']}판) 중 손 기록이 있는 ${R.matchesWithHands}판이에요. AI 대전은 이 테이블에 남지 않아요.`,
            `**행 수**: 라운드 ${R.rounds}개, 손 ${R.hands}개(시간이 다 돼 자동으로 놓인 손 ${R.autoHands}개 포함). 킬 웨이트로 무효가 된 라운드 ${R.voidedRounds}개는 선의 알이 돌아가니 뺐어요. 판마다 라운드 수는 ${R.roundsPerMatch.join(', ')}이에요.`,
            '**출처**: 금은동 방의 서버 기록(gsb_hands, gsb_rounds, gsb_matches). 칩 베팅은 저장되지 않아서, 승패는 쇼다운에서 공개된 손으로만 셌어요. "진 뒤/이긴 뒤"는 자동으로 놓인 손을 빼고 셌어요.',
            '**구간**: 비율의 95% 구간은 윌슨 방법이에요. 손이 200여 개뿐이라 대부분의 구간이 넓어요.',
            `**모형**: 금 3개씩, ${M.rounds}라운드, 라운드마다 금 0~3개를 동시에 거는 제로섬 게임을 상태(남은 금, 남은 라운드)마다 심플렉스로 정확히 풀었어요.`,
            '**개인 정보**: 판은 스크립트 안에서 번호로만 다루고, 개수와 비율만 남겼어요.',
            '**다시 세기**: `node scripts/game-theory/gold-silver-bronze-bids.ts --ts src/content/game-theory/data/gold-silver-bronze-bids.ts`',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Michael R. Baye, Dan Kovenock, Casper G. de Vries, "The All-Pay Auction with Complete Information", Economic Theory 8(2), 1996' },
      { title: 'Uri Gneezy, Rann Smorodinsky, "All-Pay Auctions — An Experimental Study", Journal of Economic Behavior & Organization 61(2), 2006' },
      { title: 'Emmanuel Dechenaux, Dan Kovenock, Roman M. Sheremeta, "A Survey of Experimental Research on Contests, All-Pay Auctions and Tournaments", Experimental Economics 18(4), 2015' },
      { title: 'Brian Roberson, "The Colonel Blotto Game", Economic Theory 29(1), 2006' },
      { title: 'Richard H. Thaler, Eric J. Johnson, "Gambling with the House Money and Trying to Break Even", Management Science 36(6), 1990' },
      { title: 'PUZZLTHINK 금은동 공략 (규칙·추리 노트·킬 웨이트)', url: 'https://puzzlthink.com/ko/gold-silver-bronze/guide' },
    ],
  },
  en: {
    meta: {
      title: 'Gold, Silver, Bronze: the psychology inside the bids — all-pay auctions and Blotto in real games | PUZZLTHINK game theory',
      description: `In Gold, Silver, Bronze the stones you put on the scale are gone whether you win or lose: an all-pay auction. We counted ${R.rounds} rounds and ${R.hands} hands from real rooms — opening weights, when gold gets spent, gold after a loss, how often silver decides — and compared them with a solved "gold race" model, with the small sample stated plainly.`,
      keywords: ['Gold Silver Bronze strategy', 'The Time Hotel gold silver bronze', 'all-pay auction', 'Colonel Blotto', 'auction psychology', 'bidding game theory'],
    },
    title: 'Gold, Silver, Bronze — the psychology inside the bids',
    lead: 'Win or lose, the stones on the scale are gone. So when, and how much gold, do people stake?',
    intro: [
      `Gold, Silver, Bronze looks like an auction, but with one decisive difference: the gold, silver and bronze stones put on the scale are **gone whether you win, lose or fold**. Economists call this an [all-pay auction](/game-theory/auctions): the losers pay their bids too. And because three gold stones have to be spread over many rounds, it is also close to the [Colonel Blotto game](/game-theory/colonel-blotto), where a limited army is split across battlefields.`,
      `We counted ${R.matchesWithHands} matches, ${R.rounds} rounds and ${R.hands} hands from PUZZLTHINK friend rooms and open matches. **The sample is small**: room records are deleted after two days, so this is all there was. Every rate comes with its 95% interval, and we do not claim what the data cannot show. To give a yardstick we also solved a simplified "gold race" model exactly.`,
    ],
    summary: `${gold(0).pct}% of hands carry no gold; only ${gold(2).pct + gold(3).pct}% carry two or more. The model agrees: one more than the opponent is enough.`,
    sections: [
      {
        id: 'rules',
        title: 'The rules: weight public, colours hidden',
        blocks: [
          { type: 'p', text: 'Everyone starts with 3 gold (3 g), 10 silver (2 g) and 20 bronze (1 g): 49 g. Each round the first player puts 3–12 g on the scale and the others within ±2 g of it. **Only the weight is shown**; the colours come out only at a showdown, where more gold wins, then more silver, then more bronze. The weight itself does not matter. Stones on the scale are used up either way, and stones left at the end are worth nothing.' },
          { type: 'p', text: 'A few things follow at once. Up to 5 g holds at most one gold, 6–8 g two, and only 9 g or more three, so **the first player’s weight caps everyone’s gold**. And gold is lost whether spent or saved, so *when* to use the three gold is the backbone of the game.' },
        ],
      },
      {
        id: 'opening',
        title: 'First players open light',
        blocks: [
          { type: 'figure', node: weightChart('en'), caption: `Of ${leaders} openings, ${lw(3)} were the 3 g minimum and ${light} (${pc(light, leaders)}%) were 5 g or less.` },
          { type: 'p', text: `Openings cluster at the light end: **${pc(lw(3), leaders)}% at the 3 g minimum**, ${pc(light, leaders)}% at 5 g or less. After a 3 g opening the others may only put 1–5 g, so nobody can use more than one gold that round. A light opening keeps the stakes of the round small.` },
          { type: 'p', text: `Followers most often went 2 g lighter (${fd(-2)} times), equal (${fd(0)}) or 1 g heavier (${fd(1)}), out of ${followers}. Going 2 g lighter all but says "I give this one up"; the ${fd(2)} who went 2 g heavier made room for one more gold than the opener.` },
        ],
      },
      {
        id: 'gold',
        title: 'Save gold, but do not hoard it',
        blocks: [
          { type: 'table', caption: `Gold in the ${R.hands} hands put on the scale`, head: ['Gold', 'Hands', 'Share'], rows: R.goldPerHand.map((g) => [String(g.gold), String(g.n), `${g.pct}%`]) },
          { type: 'p', text: `${gold(0).pct}% of hands held no gold, two gold appeared ${gold(2).n} times, and nobody put all three in one hand. ${R.usedMaxPct}% of hands (95% interval ${R.usedMaxCI[0]}–${R.usedMaxCI[1]}%) held as much gold as the weight allowed, and ${R.zeroWhenCouldPct}% of hands that could have held gold held none. People **save** their gold.` },
          { type: 'table', caption: 'Gold used against the most the weight allowed (given the gold left), by weight', head: ['Weight', 'Hands', 'Mean gold', 'Most possible (mean)', 'At the most'], rows: R.bands.map((b) => [`${b.band} g`, String(b.n), String(b.meanGold), String(b.meanMaxGold), `${b.atMaxPct}%`]) },
          { type: 'p', text: `But they do not hoard it to waste either. When the records stop, **${left(0)} of ${R.seatsEnded} seats had used all their gold** (one left: ${left(1)}; two left: ${left(2)}). By stage of the match, a hand held on average ${phase('1–3').goldPerHand} gold in rounds 1–3, ${phase('4–6').goldPerHand} in 4–6 and ${phase('7–9').goldPerHand} in 7–9: saved early, spent in the middle, already gone at the end.` },
        ],
      },
      {
        id: 'model',
        title: 'The gold race: one is enough',
        blocks: [
          { type: 'p', text: `To look at when and how much gold to use, we simplified the game. Two players with 3 gold each play ${M.rounds} rounds (the median match length). Each round both secretly stake 0–3 of their remaining gold, and **more gold wins the round**; a tie is a coin flip, standing in for silver and bronze. Staked gold is gone either way and leftover gold is worthless; the score is rounds won. Each round becomes a matrix game whose payoffs include the value of the rest of the game, solved exactly from the last round back ([backward induction](/game-theory/backward-induction)).` },
          { type: 'p', text: `By symmetry the equilibrium value is ${M.value} rounds, exactly half. The interesting part is what each first-round stake **guarantees** when the other side knows it and responds as well as possible.` },
          { type: 'table', caption: `First-round gold and the rounds it guarantees (out of ${M.rounds}) with best play afterwards`, head: ['First-round gold', 'Rounds guaranteed'], rows: M.firstRound.map((f) => [String(f.gold), String(f.guaranteed)]) },
          { type: 'p', text: `Staking 0 or 1 keeps the equilibrium value of ${fr(0)}. **Staking 2 drops it to ${fr(2)}, staking 3 to ${fr(3)}**: the other side gives up that round without spending gold and takes another with what it saved. Winning needs one more than the opponent; anything beyond is money thrown away. It is the Blotto lesson: mass your army on one field and you lose the others.` },
          { type: 'table', caption: 'Fixed plans against an equilibrium opponent: rounds won', head: ['Plan', 'Rounds won'], rows: [
            ['Equilibrium', String(M.plans.equilibrium)],
            ['One each in the first three rounds', String(M.plans.oneEachFirst)],
            ['One each in the last three rounds', String(M.plans.oneEachLast)],
            ['One in the second-to-last round, two in the last', String(M.plans.twoThenOne)],
            ['All three in the last round', String(M.plans.hoardToEnd)],
            ['All three in the first round', String(M.plans.allAtOnce)],
          ] },
          { type: 'p', text: `"One at a time" does as well as the equilibrium whatever the timing; every plan that piles gold together loses. By this yardstick real players are quite close to equilibrium: **only ${gold(2).pct + gold(3).pct}% of hands held two or more gold**, and few seats kept gold to the end.` },
          { type: 'callout', tone: 'note', title: 'What the model leaves out', text: 'The real game has chip betting, so stakes differ from round to round, and using gold in a big pot may be worth it. With ten silver, a gold tie is not a coin flip, and the game has no fixed length (it ends when someone cannot make the weight). The model isolates the timing of gold and nothing else.' },
        ],
      },
      {
        id: 'silver',
        title: 'Silver decides',
        blocks: [
          { type: 'p', text: `${R.roundsShowdownPct}% of rounds went to a showdown. Of ${SD.n} showdowns, **${SD.byGold} were decided by gold and ${SD.bySilver} by silver**, ${SD.byBronze} by bronze, and ${SD.tie} were exact ties carried over. In all ${SD.moreGoldCases} with unequal gold, the side with more gold won, as the rules say.` },
          { type: 'p', text: 'With both sides saving gold, nearly half of showdowns are 0–0 or 1–1 in gold and come down to the count of silver. That is why Gold, Silver, Bronze is less a gold game than a two-level Blotto of gold and silver. Ten silver feels plentiful, but at 2 g each they fill the scale fast and eat into the weight left. Between gold-savers, when to mass silver becomes the next battle.' },
          { type: 'p', text: `The cost of an all-pay auction shows up too. Of the ${R.goldTotal} gold spent, **${R.goldNoShowdownPct}% went into rounds that ended without a showdown**, that is, where someone folded. The folder’s stones vanished without winning anything, and the winner’s gold won a round that might have been won without it. In an all-pay auction such waste is built in.` },
        ],
      },
      {
        id: 'tilt',
        title: 'After a loss, more gold',
        blocks: [
          { type: 'figure', node: afterChart('en'), caption: `In the hand after losing a showdown ${A.loss.withGoldPct}% held gold; after winning one, ${A.win.withGoldPct}%. Whiskers are 95% intervals.` },
          { type: 'p', text: `**After losing a showdown, ${A.loss.withGoldPct}%** of next hands held gold (mean ${A.loss.meanGold}, ${A.loss.n} hands); **after winning one, ${A.win.withGoldPct}%** (mean ${A.win.meanGold}, ${A.win.n} hands); after a round without a showdown, ${A.noShow.withGoldPct}%. The gap is large, but the intervals (${A.loss.withGoldCI[0]}–${A.loss.withGoldCI[1]}% and ${A.win.withGoldCI[0]}–${A.win.withGoldCI[1]}%) only just overlap, so more games are needed before calling it certain.` },
          { type: 'p', text: 'Two explanations fit. One is psychology: behavioural economics keeps finding risk-seeking after a loss, the urge to get back to even (Thaler and Johnson’s break-even effect). The other is arithmetic: whoever lost a showdown usually spent less gold on it, so they now hold more than the opponent, and in the gold-race model the side with more gold should use it. This sample cannot tell the two apart, but it is worth knowing that staking more gold after a loss is not irrational in itself.' },
          { type: 'p', text: 'All-pay auction experiments often report **over**-bidding: people bid more than the theory says. With gold in Gold, Silver, Bronze the opposite, saving, stands out. A tiny budget of three gold, and an in-game notebook that counts what is left, seem to act as brakes on over-bidding.' },
        ],
      },
      {
        id: 'lessons',
        title: 'Using it in a game',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**Gold: just one more.** In the model, two gold in the first round drops you to ${fr(2)} rounds and three to ${fr(3)}. One more than the opponent is enough.`,
            `**A light opening ties the round down.** At 5 g or less everyone is held to one gold; ${pc(light, leaders)}% of real openings did that.`,
            `**Count silver.** Nearly half of showdowns (${SD.bySilver} of ${SD.n}) were settled by silver. Track the silver left as closely as the gold.`,
            '**Do not hoard.** Gold left at the end scores nothing. When the weight left runs low, it is time to spend.',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'list', items: [
            `**Period**: 4–5 December 2026 (KST). Room records are deleted after two days, so this is what remained of ${R.matches} friend-room and open matches (${R.matchesBySeats['2']} two-player, ${R.matchesBySeats['3']} three-player), ${R.matchesWithHands} of them with hands. AI matches are not stored in these tables.`,
            `**Rows**: ${R.rounds} rounds and ${R.hands} hands (${R.autoHands} placed automatically when a clock ran out). The ${R.voidedRounds} rounds voided by kill weight, where the first player takes the stones back, are left out. Rounds per match: ${R.roundsPerMatch.join(', ')}.`,
            '**Source**: the Gold, Silver, Bronze room records (gsb_hands, gsb_rounds, gsb_matches). Chip bets are not stored, so wins and losses are counted from hands shown at showdowns. "After a loss/win" leaves out automatically placed hands.',
            '**Intervals**: Wilson 95% intervals. With about two hundred hands, most are wide.',
            `**Model**: 3 gold each, ${M.rounds} rounds, 0–3 gold staked at once each round; each state (gold left, rounds left) solved exactly as a zero-sum game by the simplex method.`,
            '**Privacy**: matches are only numbered inside the script; only counts and rates are kept.',
            '**Rerun**: `node scripts/game-theory/gold-silver-bronze-bids.ts --ts src/content/game-theory/data/gold-silver-bronze-bids.ts`',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Michael R. Baye, Dan Kovenock, Casper G. de Vries, "The All-Pay Auction with Complete Information", Economic Theory 8(2), 1996' },
      { title: 'Uri Gneezy, Rann Smorodinsky, "All-Pay Auctions — An Experimental Study", Journal of Economic Behavior & Organization 61(2), 2006' },
      { title: 'Emmanuel Dechenaux, Dan Kovenock, Roman M. Sheremeta, "A Survey of Experimental Research on Contests, All-Pay Auctions and Tournaments", Experimental Economics 18(4), 2015' },
      { title: 'Brian Roberson, "The Colonel Blotto Game", Economic Theory 29(1), 2006' },
      { title: 'Richard H. Thaler, Eric J. Johnson, "Gambling with the House Money and Trying to Break Even", Management Science 36(6), 1990' },
      { title: 'PUZZLTHINK Gold, Silver, Bronze guide (rules, notebook, kill weight)', url: 'https://puzzlthink.com/en/gold-silver-bronze/guide' },
    ],
  },
};

export default article;
