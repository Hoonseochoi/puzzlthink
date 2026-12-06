import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { PERSONAS, type PersonaId } from '@/lib/aiPersona';
import { AI_PERSONAS as D } from '../data/ai-personas';

// Every number in the text comes from the generated data file (scripts/game-theory/ai-personas.ts): AI matches with a
// persona in game_results, aggregated, taken 2026-12-06. Scheduled: goes live 2026-12-14 KST.
type Loc = 'ko' | 'en';
const n = (v: number) => v.toLocaleString('en-US');
const GAME_NAME: Record<string, { ko: string; en: string; href: string }> = {
  black_white: { ko: '흑과 백', en: 'Black & White', href: '/black-white' },
  black_white_2: { ko: '흑과 백 II', en: 'Black & White II', href: '/black-white-2' },
  indian_poker: { ko: '인디언 포커', en: 'Indian Poker', href: '/indian-poker' },
  two_sided_poker: { ko: '양면포커', en: 'Two-Sided Poker', href: '/two-sided-poker' },
};
const G = (id: string) => D.games.find((g) => g.game === id)!;
const chance = (id: string) => D.chance.find((c) => c.game === id)!;
const pname = (p: string, loc: Loc) => { const x = PERSONAS[p as PersonaId]; return loc === 'ko' ? `${x.name} (${x.style.ko})` : `${x.nameEn} (${x.style.en})`; };
const L = D.learning;
const TSP = G('two_sided_poker');
const tsp = (p: string) => TSP.personas.find((x) => x.persona === p)!;
const minP = Math.min(...D.games.map((g) => g.p)), maxP = Math.max(...D.games.map((g) => g.p));
const extremes = [...D.pooled].sort((a, b) => a.z - b.z);
const low = extremes[0], high = extremes[extremes.length - 1];
const cells: { z: number; n: number }[] = D.games.flatMap((g) => [...g.personas] as { z: number; n: number }[]);
const beyond = cells.filter((c) => Math.abs(c.z) >= 1.96).length;
const ec = (i: number) => D.expCurve[i];
const nMin = Math.min(...cells.map((c) => c.n)), nMax = Math.max(...cells.map((c) => c.n));

const spreadChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '성격별 승률의 최고−최저 차이: 실제와 우연' : 'Gap between the best and worst persona: real vs chance'}
    categories={D.games.map((g) => GAME_NAME[g.game][loc].replace(' & ', ' &\n').replace('Two-Sided ', 'Two-Sided\n'))}
    series={[
      { name: loc === 'ko' ? '실제 차이' : 'real gap', values: D.games.map((g) => g.spread) },
      { name: loc === 'ko' ? '우연만으로 나오는 차이 (95번째 백분위)' : 'gap from chance alone (95th percentile)', values: D.games.map((g) => chance(g.game).p95Spread) },
    ]}
    unit="%p"
  />
);
const learnChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '그 게임에서 몇 번째 판인가: 사람 승률과 난이도 평균' : 'Which match in that game: human win rate and the difficulty average'}
    categories={D.expCurve.map((e) => (e.to === null ? `${e.from}+` : e.from === e.to ? String(e.from) : `${e.from}–${e.to}`))}
    series={[
      { name: loc === 'ko' ? '사람 승률' : 'human win rate', values: D.expCurve.map((e) => e.winPct) },
      { name: loc === 'ko' ? '같은 판들의 난이도 평균' : 'difficulty average of the same matches', values: D.expCurve.map((e) => e.expPct) },
    ]}
    max={80}
    xLabel={loc === 'ko' ? '그 게임에서 그 사람의 몇 번째 AI 판' : "the player's match number in that game"}
  />
);
const personaRows = (loc: Loc) => D.pooled.map((p) => [pname(p.persona, loc), n(p.n), `${p.meanDiffPct > 0 ? '+' : ''}${p.meanDiffPct}%p`, String(p.z)]);
const gameRows = (loc: Loc) => D.games.map((g) => [GAME_NAME[g.game][loc], n(g.n), `${g.winPct}%`, `${g.spread}%p`, `${chance(g.game).medianSpread} / ${chance(g.game).p95Spread}%p`, String(g.chi2), String(g.p)]);

const article: GTArticle = {
  slug: 'ai-personas-style',
  category: 'puzzles',
  updated: '2026-12-14',
  publishAt: '2026-12-14',
  games: ['blackWhite', 'blackWhite2', 'indianPoker', 'twoSidedPoker'],
  related: ['minimax-mixed-strategy', 'nash-equilibrium', 'bluffing', 'indian-poker-equilibrium'],
  ko: {
    meta: {
      title: 'AI 성격 열 가지, 정말 세기가 같을까 — 무차별 원리와 카이제곱 검정으로 본 실제 판 | PUZZLTHINK 게임 이론',
      description: `PUZZLTHINK 베팅 게임의 AI 성격 열 가지는 "실력이 아니라 스타일"이라고 약속했어요. 흑과 백·흑과 백 II·인디언 포커·양면포커의 실제 AI 대전 ${n(D.matches)}판으로 그 약속을 검정하고, 혼합 전략의 무차별 원리와 하사니의 정화 정리로 왜 그래야 하는지 풀었어요.`,
      keywords: ['게임 이론', '혼합 전략', '무차별 원리', '카이제곱 검정', '다중 비교', 'AI 성격', '흑과 백 AI', '인디언 포커 AI'],
    },
    title: 'AI 성격 열 가지, 정말 세기가 같을까',
    lead: '"스타일은 실력이 아니다." 그 약속을 실제 판 4천여 개로 검사했어요.',
    intro: [
      `PUZZLTHINK의 베팅 게임에는 AI 상대가 열 명 있어요. 제로(계산기), 레오(공격형), 루나(블러퍼), 도담(버티기형)처럼 저마다 성격이 다르고, 판이 끝나면 누구였는지 공개돼요. 만들 때 정한 원칙은 하나예요. **성격은 스타일이지 실력이 아니다.** 모든 성격이 가장 강한 AI와 같은 계산을 하고, 그 계산이 "비슷하다"고 본 수들 사이에서만 취향대로 골라요.`,
      `약속이 지켜졌다면, 사람이 어느 성격을 만나든 이길 확률은 같아야 해요. ${D.period.from}부터 ${D.period.to}까지 [흑과 백](/black-white), [흑과 백 II](/black-white-2), [인디언 포커](/indian-poker), [양면포커](/two-sided-poker)에서 ${n(D.players)}명이 둔 AI 대전 ${n(D.matches)}판으로 그걸 확인했어요. 그리고 왜 이런 설계가 게임 이론적으로 말이 되는지도 함께 풀어요.`,
    ],
    summary: `네 게임 모두 성격에 따른 승률 차이는 우연의 범위 안(p = ${minP}~${maxP})이었어요. 사람이 늘어난 건 성격을 읽어서가 아니라 판을 많이 둬서였어요.`,
    sections: [
      {
        id: 'indifference',
        title: '왜 "비슷한 수 사이의 취향"은 공짜인가',
        blocks: [
          { type: 'p', text: '[혼합 전략](/game-theory/minimax-mixed-strategy) 균형에는 유명한 성질이 있어요. 균형에서 섞어 쓰는 행동들은 **모두 기댓값이 같아요**. 하나라도 더 좋다면 그것만 쓰는 게 나으니, 섞는다는 것 자체가 "어느 쪽이든 똑같다"는 뜻이에요. 이걸 무차별 원리라고 불러요.' },
          { type: 'p', text: '그러면 상대가 균형대로 둘 때, 나는 그 행동들 사이에서 어떤 비율로 골라도 손해가 없어요. 블러핑을 30% 하든 40% 하든 상대가 균형이면 기댓값이 같아요. PUZZLTHINK의 성격이 바로 이 틈을 써요. 최선의 계산이 "거의 같다"고 본 수들 사이에서만 블러퍼는 블러핑 쪽으로, 신중형은 아끼는 쪽으로 기울어요. 원리대로라면 **세기는 그대로, 겉모습만 달라져요**.' },
          { type: 'callout', tone: 'note', title: '하사니의 정화 정리', text: '경제학자 하사니는 1973년에, 혼합 전략을 "주사위를 굴리는 사람"이 아니라 "저마다 조금씩 다른 취향을 가진 사람들"로 해석할 수 있다는 걸 보였어요. 각자는 자기 취향대로 확실하게 고르지만, 상대가 보기엔 섞인 전략처럼 보여요. 성격 열 가지는 이 그림을 그대로 옮긴 설계예요.' },
          { type: 'p', text: '물론 이건 이론이에요. 실제 AI의 "비슷하다"에는 폭이 있고, 그 폭 안에서 한쪽으로만 기우는 성격은 사람에게 읽힐 수도 있어요. 그래서 데이터로 확인해야 해요.' },
        ],
      },
      {
        id: 'test',
        title: '검정: 성격에 따라 승률이 달라지나',
        blocks: [
          { type: 'p', text: '단순히 성격별 승률을 늘어놓으면 함정이 있어요. 어려운 난이도에서 더 자주 나온 성격은 그것만으로 승률이 낮아 보이거든요. 그래서 판마다 "그 게임, 그 난이도의 평균 승률"을 기대값으로 두고, 성격마다 실제 승수가 기대 승수에서 얼마나 벗어났는지를 셌어요. 열 성격의 벗어난 정도를 모은 것이 카이제곱(χ²) 통계량이고, 자유도는 9예요. 비긴 판은 반 승으로 셌어요.' },
          { type: 'table', caption: '게임별 검정 (p가 0.05보다 작으면 "성격에 따라 다르다"는 증거)', head: ['게임', '판 수', '사람 승률', '성격 간 최대 차이', '우연의 차이 (중앙값 / 95%)', 'χ²', 'p'], rows: gameRows('ko') },
          { type: 'figure', node: spreadChart('ko'), caption: '실제 차이(노랑)가 우연만으로 생기는 차이의 95번째 백분위(파랑)를 넘지 않았어요.' },
          { type: 'p', text: `네 게임 모두 **p가 ${minP}에서 ${maxP} 사이**로, 흔히 쓰는 기준 0.05보다 한참 커요. 성격 사이 승률 차이가 가장 컸던 건 흑과 백 II의 ${G('black_white_2').spread}%p였는데, 모든 성격이 똑같이 세다고 놓고 같은 판 수로 2,000번 흉내 내 보면 우연만으로도 중앙값 ${chance('black_white_2').medianSpread}%p, 95번째 백분위 ${chance('black_white_2').p95Spread}%p의 차이가 나요. 성격마다 ${nMin}~${nMax}판이면 열 명 중 누군가는 10%p 넘게 운이 좋거나 나쁜 게 정상이에요.` },
        ],
      },
      {
        id: 'personas',
        title: '네 게임을 합쳐 본 성격별 성적',
        blocks: [
          { type: 'p', text: '게임마다 표본이 작으니, 네 게임의 결과를 성격별로 합쳤어요. 각 게임의 z 값(기대와의 차이를 표준편차로 나눈 값)을 스토퍼 방법으로 모았어요. z가 ±1.96 밖이면 95% 기준으로 "우연이 아닐 수 있다"고 봐요.' },
          { type: 'table', caption: '성격별: 판 수, 사람 승률의 기대 대비 차이, 합친 z', head: ['성격', '판 수', '기대 대비 사람 승률', 'z'], rows: personaRows('ko') },
          { type: 'p', text: `사람이 가장 덜 이긴 성격은 **${pname(low.persona, 'ko')}**(${low.meanDiffPct}%p, z = ${low.z}), 가장 많이 이긴 성격은 **${pname(high.persona, 'ko')}**(+${high.meanDiffPct}%p, z = ${high.z})예요. 둘 다 ±1.96 안쪽이에요. 아끼는 성격이 조금 더 단단하고, 오래 버티는 성격이 조금 더 쉬워 보이지만, 이 표본으로는 우연과 구별되지 않아요.` },
          { type: 'callout', tone: 'warn', title: '다중 비교의 함정', text: `게임 4개 × 성격 10개 = 칸 40개를 하나씩 검정하면, 모두 똑같이 세더라도 5%인 2개쯤은 우연히 ±1.96을 넘어요. 실제로 넘은 칸은 ${beyond}개였어요. 양면포커의 루나(블러퍼, z = ${tsp('bluffer').z})가 그중 하나예요. 사람 승률 ${tsp('bluffer').winPct}%로 기대 ${tsp('bluffer').expPct}%보다 낮았지만, 40개 중 하나가 이 정도 벗어나는 건 예상 범위예요. "블러퍼가 가장 세다"는 기사 제목은 이렇게 만들어져요.` },
        ],
      },
      {
        id: 'learning',
        title: '성격을 읽으면 이길까',
        blocks: [
          { type: 'p', text: `판이 끝나면 성격이 공개되니, 같은 성격을 다시 만나면 더 잘 이길 수도 있어요. 그 게임에서 이미 5판 넘게 둔 사람들만 놓고 보면, 처음 만난 성격에게는 난이도 평균보다 ${L.first.diffPct > 0 ? '+' : ''}${L.first.diffPct}%p, **세 번째 이후로 만난 성격에게는 +${L.thirdPlus.diffPct}%p** 더 이겼어요(${n(L.thirdPlus.n)}판). 성격을 읽은 효과처럼 보여요.` },
          { type: 'p', text: '하지만 같은 성격을 세 번 이상 만났다는 건 그 게임을 그만큼 많이 뒀다는 뜻이기도 해요. 그래서 경험을 비슷하게 맞춰서 다시 봤어요.' },
          { type: 'table', caption: '경험을 맞춘 비교: 그 게임의 6~20번째 판 / 21번째 이후 판', head: ['그 게임에서의 판', '처음 만난 성격', '세 번째 이후 만난 성격'], rows: [
            ['6~20번째', `${L.mid.first.diffPct > 0 ? '+' : ''}${L.mid.first.diffPct}%p (${n(L.mid.first.n)}판)`, `${L.mid.thirdPlus.diffPct > 0 ? '+' : ''}${L.mid.thirdPlus.diffPct}%p (${n(L.mid.thirdPlus.n)}판)`],
            ['21번째 이후', `${L.late.first.n}판뿐이라 생략`, `+${L.late.thirdPlus.diffPct}%p (${n(L.late.thirdPlus.n)}판)`],
          ] },
          { type: 'p', text: `경험이 비슷한 6~20번째 판에서는 차이가 **${L.mid.first.diffPct}%p 대 +${L.mid.thirdPlus.diffPct}%p**로 줄어요. 대신 성격과 상관없이 "그 게임을 몇 번째 두는가"가 훨씬 강했어요. 첫 판은 평균보다 ${ec(0).diffPct}%p, 2~5번째도 ${ec(1).diffPct}%p, 6~20번째는 ${ec(2).diffPct}%p, **21번째 판부터는 +${ec(3).diffPct}%p**예요. 사람을 강하게 만든 건 특정 성격을 외운 게 아니라 게임 자체에 익숙해진 거예요.` },
          { type: 'figure', node: learnChart('ko'), caption: '노랑은 실제 사람 승률, 파랑은 같은 판들의 난이도별 평균 승률이에요. 둘의 차이가 경험의 효과예요.' },
          { type: 'p', text: '이것도 이론과 맞아요. 성격의 차이가 "기댓값이 거의 같은 수들 사이"에서만 생긴다면, 그 성격을 완벽하게 읽어도 얻을 수 있는 이득은 작아요. 착취할 틈이 원래 좁게 설계된 거예요.' },
        ],
      },
      {
        id: 'lessons',
        title: '게임에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**성격보다 판을 보세요.** 어느 성격이든 같은 계산 위에서 움직여요. 성격을 맞히는 데 쓸 힘을 카드 세기와 확률에 쓰는 편이 이득이에요.',
            `**운이 나쁜 열 판은 정상이에요.** 같은 세기의 상대 열 명과 백 판씩 두면, 우연만으로 승률 차이가 ${chance('indian_poker').medianSpread}%p쯤 나요. "이 성격만 만나면 진다"는 느낌의 상당 부분은 이 차이예요.`,
            '**섞는 쪽이 읽히지 않아요.** 균형에서는 어떤 비율로 섞어도 손해가 없지만, 상대가 균형에서 벗어나면 한쪽으로 치우친 사람이 읽혀요. 사람끼리의 게임에서 내 습관을 흐리게 하는 이유예요.',
            `**판 수가 실력이에요.** 21번째 판부터 승률이 평균보다 ${ec(3).diffPct}%p 높았어요. 첫 몇 판의 결과로 게임을 판단하지 마세요.`,
          ] },
          { type: 'p', text: '[흑과 백](/black-white)이나 [인디언 포커](/indian-poker)에서 성격 공개를 보기 전에, 상대가 누구였는지 맞혀 보세요. 이 글대로라면 생각보다 어려울 거예요.' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'list', items: [
            `**대상**: game_results에서 성격(persona)이 기록된 AI 대전 ${n(D.matches)}판(흑과 백 ${n(G('black_white').n)}, 흑과 백 II ${n(G('black_white_2').n)}, 인디언 포커 ${n(G('indian_poker').n)}, 양면포커 ${n(G('two_sided_poker').n)}), ${D.period.from}~${D.period.to}, 플레이어 ${n(D.players)}명. 비김은 반 승. 쿼리 안에서 사람은 번호로만 다루고 개수만 남겼어요.`,
            '**기대 승률**: 각 판의 기대값은 그 게임·그 난이도의 전체 사람 승률이에요. 성격마다 (실제 − 기대)² ÷ 분산을 더한 피어슨 χ²(자유도 9)와 그 p 값을 셌어요.',
            '**우연의 차이**: 모든 성격의 승률이 기대대로라고 놓고, 실제와 같은 판 구성으로 2,000번 무작위로 다시 뽑아 "최고 성격 − 최저 성격"의 분포를 만들었어요.',
            '**학습**: 판마다 "그 게임에서 그 사람의 몇 번째 판"과 "그 성격과 몇 번째 만남"을 쿼리 안에서 세었어요.',
            '**다시 세기**: `node scripts/game-theory/ai-personas.ts --ts src/content/game-theory/data/ai-personas.ts`',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'John C. Harsanyi, "Games with Randomly Disturbed Payoffs: A New Rationale for Mixed-Strategy Equilibrium Points", International Journal of Game Theory 2(1), 1973' },
      { title: 'John Nash, "Non-Cooperative Games", Annals of Mathematics 54(2), 1951' },
      { title: 'Karl Pearson, "On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling", Philosophical Magazine 50(302), 1900' },
      { title: 'Samuel A. Stouffer et al., The American Soldier, Vol. 1, Princeton University Press, 1949 (Stouffer’s method of combining z scores)' },
      { title: 'PUZZLTHINK 개발 노트: 흑과 백 AI', url: 'https://puzzlthink.com/ko/devlog/ai-black-white' },
      { title: 'PUZZLTHINK 개발 노트: 인디언 포커 AI', url: 'https://puzzlthink.com/ko/devlog/ai-indian-poker' },
    ],
  },
  en: {
    meta: {
      title: 'Ten AI personalities — are they really equally strong? The indifference principle and a χ² test on real games | PUZZLTHINK game theory',
      description: `The ten AI personalities of PUZZLTHINK's betting games promise "style, not skill". We tested that promise on ${n(D.matches)} real AI matches of Black & White, Black & White II, Indian Poker and Two-Sided Poker, and explain with the indifference principle and Harsanyi's purification why it should hold.`,
      keywords: ['game theory', 'mixed strategy', 'indifference principle', 'chi-square test', 'multiple comparisons', 'AI personality', 'Black and White AI', 'Indian Poker AI'],
    },
    title: 'Ten AI personalities — are they really equally strong?',
    lead: '"Style, not skill." We checked that promise against some four thousand real games.',
    intro: [
      "PUZZLTHINK's betting games have ten AI opponents. ZERO (the Calculator), LEO (the Attacker), LUNA (the Bluffer), DODAM (the Grinder) and the rest each have a character, revealed when the match ends. One rule was set when they were built: **a personality is a style, never a skill level.** Every persona runs the same calculation as the strongest AI and only follows its taste among moves that calculation rates as close.",
      `If the rule holds, a human's chance of winning should not depend on which persona they meet. We checked it on ${n(D.matches)} AI matches played by ${n(D.players)} people from ${D.period.from} to ${D.period.to} in [Black & White](/black-white), [Black & White II](/black-white-2), [Indian Poker](/indian-poker) and [Two-Sided Poker](/two-sided-poker), and we explain why the design makes sense in game theory.`,
    ],
    summary: `In all four games the win-rate differences between personas stayed within chance (p = ${minP} to ${maxP}). People improved by playing more, not by reading a persona.`,
    sections: [
      {
        id: 'indifference',
        title: 'Why "taste among close moves" is free',
        blocks: [
          { type: 'p', text: 'A [mixed-strategy](/game-theory/minimax-mixed-strategy) equilibrium has a famous property: the actions being mixed **all have the same expected value**. If one were better, playing only that one would be better, so mixing itself means "either way is the same". This is the indifference principle.' },
          { type: 'p', text: "So against an opponent playing the equilibrium, you can choose among those actions in any proportion without losing anything. Bluff 30% or 40% of the time: against an equilibrium opponent, the expected value is the same. PUZZLTHINK's personas use exactly that room. Only among moves the best calculation rates as nearly equal does the Bluffer lean towards bluffing and the Careful One towards saving. By the principle, **the strength stays, only the look changes**." },
          { type: 'callout', tone: 'note', title: "Harsanyi's purification", text: 'In 1973 the economist John Harsanyi showed that a mixed strategy can be read not as "a player rolling dice" but as "players with slightly different tastes". Each chooses deterministically by their taste, yet to the opponent the choice looks mixed. The ten personas put that picture into practice.' },
          { type: 'p', text: "That is theory. In a real AI, \"close\" has a width, and a persona that always leans one way inside it could be read by a human. So we checked the data." },
        ],
      },
      {
        id: 'test',
        title: 'The test: does the win rate depend on the persona?',
        blocks: [
          { type: 'p', text: 'Simply listing win rates by persona has a trap: a persona that appeared more often at a hard difficulty looks stronger for that reason alone. So each match gets an expected value, the average human win rate for that game at that difficulty, and for each persona we measured how far the real wins strayed from the expected wins. The ten deviations combined form the chi-square (χ²) statistic, with 9 degrees of freedom. A draw counts as half a win.' },
          { type: 'table', caption: 'Test by game (p below 0.05 would be evidence that personas differ)', head: ['Game', 'Matches', 'Human win rate', 'Largest persona gap', 'Gap from chance (median / 95%)', 'χ²', 'p'], rows: gameRows('en') },
          { type: 'figure', node: spreadChart('en'), caption: 'The real gap (yellow) never exceeds the 95th percentile of the gap chance alone produces (blue).' },
          { type: 'p', text: `In all four games **p lies between ${minP} and ${maxP}**, nowhere near the usual 0.05 threshold. The largest gap between personas was ${G('black_white_2').spread} points in Black & White II; but simulating the same matches 2,000 times with every persona equally strong gives a median gap of ${chance('black_white_2').medianSpread} points and a 95th percentile of ${chance('black_white_2').p95Spread} from luck alone. With ${nMin}–${nMax} matches per persona, one of ten being 10 points lucky or unlucky is normal.` },
        ],
      },
      {
        id: 'personas',
        title: 'Each persona over all four games',
        blocks: [
          { type: 'p', text: "Each game's sample is small, so we combined the four games per persona, adding each game's z score (the deviation divided by its standard deviation) by Stouffer's method. A z outside ±1.96 is the usual 95% line for \"maybe not chance\"." },
          { type: 'table', caption: 'By persona: matches, human win rate against expectation, combined z', head: ['Persona', 'Matches', 'Human win rate vs expected', 'z'], rows: personaRows('en') },
          { type: 'p', text: `Humans beat **${pname(low.persona, 'en')}** least (${low.meanDiffPct} points, z = ${low.z}) and **${pname(high.persona, 'en')}** most (+${high.meanDiffPct}, z = ${high.z}). Both are inside ±1.96. The saver may be a touch harder and the long-game grinder a touch easier, but this sample cannot tell that from chance.` },
          { type: 'callout', tone: 'warn', title: 'The multiple-comparisons trap', text: `Test 4 games × 10 personas = 40 cells one by one and, even if all are equally strong, about 2 (5%) will cross ±1.96 by chance. ${beyond} did. LUNA (the Bluffer) in Two-Sided Poker (z = ${tsp('bluffer').z}) is one: humans won ${tsp('bluffer').winPct}% against an expected ${tsp('bluffer').expPct}%. One cell in forty straying that far is expected. That is how a headline like "the Bluffer is the strongest" gets made.` },
        ],
      },
      {
        id: 'learning',
        title: 'Does reading the persona help?',
        blocks: [
          { type: 'p', text: `The persona is revealed after each match, so meeting the same one again might help. Among players with more than 5 earlier matches in that game, humans did ${L.first.diffPct > 0 ? '+' : ''}${L.first.diffPct} points against the difficulty average on a first meeting, and **+${L.thirdPlus.diffPct} points from the third meeting on** (${n(L.thirdPlus.n)} matches). It looks like reading the persona pays.` },
          { type: 'p', text: 'But meeting a persona three times also means having played that game a lot. So we compared again with experience held level.' },
          { type: 'table', caption: "Experience held level: the 6th–20th match in the game / the 21st on", head: ['Match in the game', 'First meeting', 'Third meeting or later'], rows: [
            ['6th–20th', `${L.mid.first.diffPct > 0 ? '+' : ''}${L.mid.first.diffPct} points (${n(L.mid.first.n)})`, `${L.mid.thirdPlus.diffPct > 0 ? '+' : ''}${L.mid.thirdPlus.diffPct} points (${n(L.mid.thirdPlus.n)})`],
            ['21st on', `only ${L.late.first.n} matches, left out`, `+${L.late.thirdPlus.diffPct} points (${n(L.late.thirdPlus.n)})`],
          ] },
          { type: 'p', text: `With similar experience (6th–20th match) the gap shrinks to **${L.mid.first.diffPct} against +${L.mid.thirdPlus.diffPct} points**. What mattered far more, whatever the persona, was how many times the game had been played: ${ec(0).diffPct} points on the first match, ${ec(1).diffPct} on the 2nd–5th, ${ec(2).diffPct} on the 6th–20th, and **+${ec(3).diffPct} from the 21st on**. People got stronger by learning the game, not by memorising a persona.` },
          { type: 'figure', node: learnChart('en'), caption: 'Yellow: the real human win rate. Blue: the difficulty average of the same matches. The gap is what experience adds.' },
          { type: 'p', text: 'This also fits the theory. If a persona differs only among moves of nearly equal value, even reading it perfectly gains little: the room to exploit was made narrow on purpose.' },
        ],
      },
      {
        id: 'lessons',
        title: 'Using it in a game',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Read the board, not the persona.** Every persona runs on the same calculation. Effort spent guessing the persona is better spent counting cards and odds.',
            `**Ten bad games in a row is normal.** Play ten equally strong opponents a hundred times each and luck alone spreads their win rates by about ${chance('indian_poker').medianSpread} points. Much of the "I always lose to this one" feeling is that spread.`,
            '**Mixing keeps you unreadable.** At equilibrium any mix costs nothing, but once the other side leaves equilibrium, a player who leans one way gets read. That is why you blur your habits against humans.',
            `**Games played is skill.** From the 21st match on, win rates were ${ec(3).diffPct} points above average. Do not judge a game by its first few matches.`,
          ] },
          { type: 'p', text: 'In [Black & White](/black-white) or [Indian Poker](/indian-poker), try to name your opponent before the reveal. If this article is right, it is harder than it sounds.' },
        ],
      },
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'list', items: [
            `**Data**: ${n(D.matches)} AI matches with a recorded persona in game_results (Black & White ${n(G('black_white').n)}, Black & White II ${n(G('black_white_2').n)}, Indian Poker ${n(G('indian_poker').n)}, Two-Sided Poker ${n(G('two_sided_poker').n)}), ${D.period.from} to ${D.period.to}, ${n(D.players)} players. A draw is half a win. Players are numbered inside the query; only counts leave it.`,
            "**Expected win rate**: each match's expectation is the overall human win rate for that game and difficulty. Pearson's χ² (9 degrees of freedom) sums (observed − expected)² ÷ variance over the personas.",
            '**Gap from chance**: with every persona at its expected rate, the real match list was redrawn 2,000 times to get the distribution of "best persona − worst persona".',
            "**Learning**: for every match, the query counts which match it was for that player in that game, and which meeting with that persona.",
            '**Rerun**: `node scripts/game-theory/ai-personas.ts --ts src/content/game-theory/data/ai-personas.ts`',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'John C. Harsanyi, "Games with Randomly Disturbed Payoffs: A New Rationale for Mixed-Strategy Equilibrium Points", International Journal of Game Theory 2(1), 1973' },
      { title: 'John Nash, "Non-Cooperative Games", Annals of Mathematics 54(2), 1951' },
      { title: 'Karl Pearson, "On the criterion that a given system of deviations from the probable in the case of a correlated system of variables is such that it can be reasonably supposed to have arisen from random sampling", Philosophical Magazine 50(302), 1900' },
      { title: 'Samuel A. Stouffer et al., The American Soldier, Vol. 1, Princeton University Press, 1949 (Stouffer’s method of combining z scores)' },
      { title: 'PUZZLTHINK dev notes: the Black & White AI', url: 'https://puzzlthink.com/en/devlog/ai-black-white' },
      { title: 'PUZZLTHINK dev notes: the Indian Poker AI', url: 'https://puzzlthink.com/en/devlog/ai-indian-poker' },
    ],
  },
};

export default article;
