// 퍼즐의 게임이론: 흑과 백 solved on 5 and 6 tiles (every rule kept) by CFR+, compared with aggregate records.
// Every number comes from scripts/game-theory/black-white.ts via ../data/black-white.ts.
import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { ShareRows, Titled } from '@/components/game-theory/GTSolvedCharts';
import { BW_GT } from '../data/black-white';

type Loc = 'ko' | 'en';
const [S5, S6] = BW_GT.solved;
const R = BW_GT.records!;
const AI = R.bwByMode.find((m) => m.key === 'ai')!;
const FR = R.bwByMode.find((m) => m.key === 'friend')!;
const LV = (k: string) => R.bwByLevel.find((m) => m.key === k)!;
const AI2 = R.bw2ByMode.find((m) => m.key === 'ai')!;
const FR2 = R.bw2ByMode.find((m) => m.key === 'friend')!;

const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;
const n = (v: number) => v.toLocaleString('en-US');
const PERSONA: Record<string, [string, string]> = {
  calc: ['제로(계산형)', 'ZERO (calculator)'], aggro: ['레오(공격형)', 'LEO (aggressive)'], careful: ['모아(신중형)', 'MOA (careful)'],
  bluffer: ['루나(허세형)', 'LUNA (bluffer)'], trap: ['카이(함정형)', 'KAI (trapper)'], chaser: ['베가(추격형)', 'VEGA (chaser)'],
  whim: ['미로(변덕형)', 'MIRO (whimsical)'], grinder: ['도담(버티기형)', 'DODAM (grinder)'], opener: ['하루(초반형)', 'HARU (opener)'], closer: ['녹스(후반형)', 'NOX (closer)'],
};
const personas = [...R.bwByPersona].sort((a, b) => a.win - b.win);
const whim = R.bwByPersona.find((p) => p.key === 'whim')!;
const best = personas.at(-1)!;

const WDL = (loc: Loc) => [
  { label: loc === 'ko' ? '이김' : 'Win', color: '#ffcf3f' },
  { label: loc === 'ko' ? '비김' : 'Draw', color: '#9aa4b8' },
  { label: loc === 'ko' ? '짐' : 'Loss', color: '#ff6b6b' },
];
const valueChart = (loc: Loc) => (
  <ShareRows
    title={loc === 'ko' ? '균형에서 첫 리드를 맡은 쪽의 결과' : 'Result for the side that leads round 1, at equilibrium'}
    parts={WDL(loc)}
    rows={[
      { label: loc === 'ko' ? '타일 5장' : '5 tiles', values: [S5.firstLeader.win, S5.firstLeader.draw, S5.firstLeader.loss] },
      { label: loc === 'ko' ? '타일 6장' : '6 tiles', values: [S6.firstLeader.win, S6.firstLeader.draw, S6.firstLeader.loss] },
    ]}
    note={loc === 'ko' ? '막대 안의 숫자는 %. 두 크기 모두 먼저 내는 쪽이 조금 더 자주 져요.' : 'Numbers inside the bars are %. In both sizes the first leader loses slightly more often than it wins.'}
  />
);
const roundRows = (loc: Loc) => [S5, S6].map((s) => [loc === 'ko' ? `${s.tiles}장` : `${s.tiles} tiles`, pct(s.leaderRoundWin, 1), pct(s.followerRoundWin, 1), pct(s.roundDraw, 1), s.meanMargin.toFixed(2), pct(s.lowestAnswerShare)]);
const leadChart = (loc: Loc) => (
  <Titled
    title={loc === 'ko' ? '1라운드 리드 타일 (균형 전략)' : 'Tile led in round 1 (equilibrium)'}
    note={loc === 'ko' ? '짝수가 검은색, 홀수가 흰색이에요. 5장판에는 5가 없어요.' : 'Even tiles are black, odd tiles white. The 5-tile game has no 5.'}
  >
    <GTBarChart
      label={loc === 'ko' ? '1라운드 리드 타일 분포' : 'Round-1 lead distribution'}
      categories={[0, 1, 2, 3, 4, 5].map((t) => `${t}\n${t % 2 ? (loc === 'ko' ? '흰' : 'white') : (loc === 'ko' ? '검' : 'black')}`)}
      series={[
        { name: loc === 'ko' ? '타일 5장 (0~4)' : '5 tiles (0–4)', values: [0, 1, 2, 3, 4, 5].map((t) => (t < 5 ? 100 * S5.firstLead[t] : null)) },
        { name: loc === 'ko' ? '타일 6장 (0~5)' : '6 tiles (0–5)', values: [0, 1, 2, 3, 4, 5].map((t) => 100 * S6.firstLead[t]) },
      ]}
      max={60}
      decimals={0}
    />
  </Titled>
);
const topChart = (loc: Loc) => (
  <Titled
    title={loc === 'ko' ? '가장 큰 타일이 처음 나오는 라운드' : 'Round in which the top tile first appears'}
    note={loc === 'ko' ? '어느 쪽이든 그 타일을 처음 낸 라운드. 게임이 일찍 끝나 끝내 안 나온 경우(0.2% 이하)는 뺐어요.' : 'Whichever side plays it first. Games that ended before it was played (0.2% or less) are left out.'}
  >
    <GTBarChart
      label={loc === 'ko' ? '가장 큰 타일이 처음 나오는 라운드' : 'Round of the top tile’s first appearance'}
      categories={[1, 2, 3, 4, 5, 6].map((r) => (loc === 'ko' ? `${r}R` : `R${r}`))}
      series={[
        { name: loc === 'ko' ? '5장판의 4 (검은색)' : '4 in the 5-tile game (black)', values: [1, 2, 3, 4, 5, 6].map((r) => (r <= 5 ? 100 * S5.firstTopRound[r] : null)) },
        { name: loc === 'ko' ? '6장판의 5 (흰색)' : '5 in the 6-tile game (white)', values: [1, 2, 3, 4, 5, 6].map((r) => 100 * S6.firstTopRound[r]) },
      ]}
      max={70}
      decimals={0}
    />
  </Titled>
);
const personaChart = (loc: Loc) => (
  <ShareRows
    title={loc === 'ko' ? '사람 대 AI 성향별 결과 (사람 기준)' : 'People against each AI persona (people’s results)'}
    parts={WDL(loc)}
    rows={personas.map((p) => ({ label: PERSONA[p.key]?.[loc === 'ko' ? 0 : 1] ?? p.key, values: [p.win, p.draw, p.loss] }))}
    note={loc === 'ko' ? `성향마다 ${Math.min(...personas.map((p) => p.games))}~${Math.max(...personas.map((p) => p.games))}판. 위에서 아래로 사람 승률이 낮은 순서예요.` : `${Math.min(...personas.map((p) => p.games))}–${Math.max(...personas.map((p) => p.games))} games per persona, people’s win rate lowest first.`}
  />
);
const levelRows = (loc: Loc) => (['easy', 'normal', 'hard'] as const).map((k) => {
  const r = LV(k);
  return [loc === 'ko' ? { easy: '쉬움', normal: '보통', hard: '어려움' }[k] : { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[k], n(r.games), pct(r.win, 1), pct(r.draw, 1), pct(r.loss, 1)];
});
const drawRows = (loc: Loc) => [
  [loc === 'ko' ? '균형, 타일 5장' : 'Equilibrium, 5 tiles', pct(S5.firstLeader.draw, 1), pct(S5.early, 1)],
  [loc === 'ko' ? '균형, 타일 6장' : 'Equilibrium, 6 tiles', pct(S6.firstLeader.draw, 1), pct(S6.early, 1)],
  [loc === 'ko' ? `실제 9장, AI전 (${n(AI.games)}판)` : `Real 9 tiles, vs AI (${n(AI.games)})`, pct(AI.draw, 1), pct(AI.early, 1)],
  [loc === 'ko' ? `실제 9장, 친구 대전 (${n(FR.games)}판)` : `Real 9 tiles, friends (${n(FR.games)})`, pct(FR.draw, 1), pct(FR.early, 1)],
];
const sizeRows = (loc: Loc) => [S5, S6].map((s) => [loc === 'ko' ? `${s.tiles}장` : `${s.tiles} tiles`, n(s.infoSets), n(s.iterations), `${s.seconds}${loc === 'ko' ? '초' : ' s'}`, s.exploitability.toFixed(4)]);

const article: GTArticle = {
  slug: 'solving-black-white',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['blackWhite', 'blackWhite2'],
  related: ['minimax-mixed-strategy', 'zero-sum', 'signaling-cheap-talk', 'colonel-blotto', 'backward-induction'],
  ko: {
    meta: {
      title: '흑과 백을 풀어 보면 — CFR로 구한 균형 전략과 실제 승률 | 퍼즐의 게임이론',
      description: '더 지니어스 흑과 백을 타일 5장·6장으로 줄여 모든 규칙 그대로 CFR+로 풀었어요. 먼저 내는 쪽이 왜 불리한지, 첫 리드 색, 가장 큰 타일을 쓰는 시점, 그리고 2,500판이 넘는 실제 기록과 AI 성향별 승률을 비교했어요.',
      keywords: ['흑과 백 공략', '흑과 백 게임 이론', '더 지니어스 흑과 백', '흑과 백 필승법', 'CFR', '혼합 전략', '불완전 정보 게임', '퍼즐의 게임이론'],
    },
    title: '흑과 백을 풀어 보면',
    lead: '규칙은 그대로, 타일만 줄여서 끝까지 계산했어요. 균형은 "이기는 법"보다 "지는 법"을 더 많이 가르쳐 줘요.',
    intro: [
      '[흑과 백](/black-white)은 0부터 8까지 타일 아홉 장을 한 장씩 내서 큰 숫자가 이기는 게임이에요. 숫자는 끝까지 공개되지 않고, 상대가 낸 타일의 **색**(짝수는 검은색, 홀수는 흰색)과 **누가 이겼는지**만 보여요. 단순해 보이지만, 수학적으로는 "서로 모르는 것이 있는 2인 제로섬 게임"이라 정답이 한 수가 아니라 **섞는 비율**로 나와요(「[미니맥스와 혼합 전략](/game-theory/minimax-mixed-strategy)」).',
      '이 글은 그 정답을 실제로 계산해 본 기록이에요. 아홉 장짜리 게임은 너무 커서 타일 수를 5장과 6장으로 줄였지만, **색 공개, 이긴 쪽이 다음 리드, 비기면 리드 유지, 따라잡을 수 없으면 조기 종료**까지 규칙은 하나도 바꾸지 않았어요. 그렇게 구한 균형 전략이 무엇을 말하는지 보고, 마지막에 PUZZLTHINK에서 실제로 둔 2,500판 남짓의 기록과 나란히 놓았어요.',
    ],
    summary: '타일 5·6장판을 CFR+로 끝까지 풀어 본 흑과 백: 첫 리드가 불리한 이유, 리드 색, 큰 타일의 시점, 실제 승률과 AI 성향.',
    sections: [
      {
        id: 'as-a-game',
        title: '흑과 백을 게임 이론의 말로 옮기면',
        blocks: [
          { type: 'p', text: '흑과 백은 **2인 제로섬**이에요. 내가 이기는 만큼 상대가 져요. 그리고 **불완전 정보** 게임이에요. 나는 내 타일을 다 알지만 상대가 무엇을 냈는지는 색과 결과로만 짐작해요. 바둑이나 장기처럼 끝에서부터 거꾸로 읽어 한 수를 정하는 방법(「[역진 귀납](/game-theory/backward-induction)」)이 그대로 통하지 않는 이유가 여기 있어요. 같은 장면(내 손패, 지금까지 본 색과 결과)이라도 상대의 실제 손패는 여러 가지일 수 있으니까요.' },
          { type: 'p', text: '이런 게임의 정답은 **내시 균형**이에요. 어느 쪽도 혼자 전략을 바꿔서 이득을 볼 수 없는 상태죠. 2인 제로섬에서는 균형 전략을 쓰면 상대가 무엇을 하든 "게임의 값"만큼은 보장돼요. 문제는 크기예요. 아홉 장 게임에서 두 사람이 타일을 내는 순서는 최대 (9!)² ≈ 1.3×10¹¹가지예요. 이걸 다 따라가며 섞는 비율을 맞추는 건 노트북 한 대로는 무리예요. 우리 컴퓨터에서는 7장짜리도 메모리가 모자랐어요.' },
          { type: 'p', text: '그래서 **타일 0~4(5장)**와 **0~5(6장)**로 줄였어요. 5장판은 검은색이 0·2·4, 흰색이 1·3이라 **검은색이 하나 더 많고 가장 큰 타일이 검은색**이에요. 실제 9장판(검은색 0·2·4·6·8, 흰색 1·3·5·7)과 같은 구조죠. 6장판은 색이 3:3이고 가장 큰 5가 흰색이라 구조가 달라요. 두 크기에서 똑같이 나오는 결론은 9장에서도 성립할 가능성이 높고, 서로 다르게 나오는 결론은 "색 구조에 따라 달라진다"는 뜻으로 읽으면 돼요.' },
        ],
      },
      {
        id: 'how-solved',
        title: 'CFR+: 후회를 줄여 가며 균형에 다가가기',
        blocks: [
          { type: 'p', text: '풀이에는 **CFR(반사실적 후회 최소화)**을 썼어요. 2007년 앨버타 대학 연구진이 포커를 풀려고 만든 방법이에요. 두 컴퓨터가 서로 수만 번 대전하면서, 매 장면마다 "그때 다른 타일을 냈으면 얼마나 더 좋았을까(후회)"를 쌓아요. 다음 판에서는 후회가 큰 타일을 더 자주 내요. 이걸 반복하면 **평균 전략**이 균형으로 다가가요. 우리는 수렴이 빠른 변형인 CFR+를 썼어요.' },
          { type: 'p', text: '"다가간다"를 숫자로 확인하는 방법도 있어요. 완성된 전략을 고정해 두고, 그 약점을 정확히 아는 상대(최적 대응)가 얼마나 더 벌 수 있는지 계산하는 거예요. 이 값을 **착취 가능성(exploitability)**이라고 하고, 0이면 정확한 균형이에요. 아래 표의 값은 승=+1, 무=0, 패=−1로 잴 때 한 판에 빼앗길 수 있는 기댓값이에요. 5장판은 0.004, 즉 완벽한 상대가 붙어도 500판에 승 하나 정도 더 가져가는 수준까지 풀었어요.' },
          { type: 'table', caption: '두 축소판의 계산 규모', head: ['크기', '정보 집합', '반복', '계산 시간', '착취 가능성'], rows: sizeRows('ko') },
        ],
      },
      {
        id: 'first-leader',
        title: '먼저 내는 쪽이 불리하다',
        blocks: [
          { type: 'figure', node: valueChart('ko') },
          { type: 'p', text: `균형에서 1라운드 리드를 맡은 쪽의 기댓값은 5장판 ${S5.value.toFixed(3)}, 6장판 ${S6.value.toFixed(3)}이에요. 작지만 두 크기 모두 **마이너스**예요. 이유는 라운드 하나만 봐도 보여요. 균형에서 라운드 결과를 세면 5장판에서 리드한 쪽이 이긴 라운드는 ${pct(S5.leaderRoundWin)}, 따라간 쪽이 이긴 라운드는 ${pct(S5.followerRoundWin)}이에요. 6장판도 ${pct(S6.leaderRoundWin)} 대 ${pct(S6.followerRoundWin)}로 같은 방향이에요.` },
          { type: 'table', caption: '균형 전략끼리 둘 때의 라운드 결과', head: ['크기', '리드한 쪽 승', '따라간 쪽 승', '무승부', '평균 승리 차', '최소 타일로 응수'], rows: roundRows('ko') },
          { type: 'p', text: '따라가는 쪽은 **색이라는 정보를 보고** 낸다는 점이 결정적이에요. 흰색 리드를 보면 상대 숫자가 홀수 중 하나라는 걸 알고, 이길 수 없겠다 싶으면 가장 작은 타일을 버려요. 실제로 균형의 응수 중 5장판 46%, 6장판 38%가 그 순간 손에 든 **가장 작은 타일**이었어요. 반대로 이길 때는 아주 조금만 넘겨요. 이긴 라운드의 평균 숫자 차이가 5장판 1.66, 6장판 2.27이에요.' },
          { type: 'callout', tone: 'tip', title: '이기면 다음 판에 리드를 떠안아요', text: '흑과 백에서는 라운드를 이긴 사람이 다음 라운드에 먼저 내요. 그런데 먼저 내는 자리가 불리하니, 라운드 승리에는 "다음 판의 불리함"이라는 숨은 비용이 붙어 있어요. 1점이 꼭 필요하지 않은 라운드라면, 작은 타일로 져 주고 다음 판을 따라가는 쪽에서 맞는 게 나쁜 선택이 아니에요.' },
        ],
      },
      {
        id: 'first-lead',
        title: '첫 리드는 흰색',
        blocks: [
          { type: 'figure', node: leadChart('ko') },
          { type: 'p', text: '균형 전략의 1라운드 리드는 두 크기 모두 사실상 **흰색(홀수)만** 썼어요. 5장판에서는 1과 3을 44% 대 56%로 섞고, 검은 타일 0·2·4로 시작하는 일은 없었어요. 6장판에서도 1·3·5를 27%·32%·41%로 섞었어요. 흰색 리드를 받은 5장판의 응수는 3이 75%, 4가 20%였어요. 상대 1은 이기고 3이면 비기는 3으로 받는 게 기본이고, 가끔 4로 확실히 가져가요.' },
          { type: 'p', text: '왜 흰색일까요. 5장판에서 검은색은 가장 작은 0과 가장 큰 4를 함께 갖고 있어요. 검은 리드는 "아주 크거나 아주 작다"는 극단을 보여 주고, 따라가는 쪽은 그걸 보고 0이면 싸게 이기고 4면 가장 작은 타일을 버리면 돼요. 흰색 1·3은 가운데 숫자라 따라가는 쪽이 이길지 질지 확신하기 어려워요. **색이 알려 주는 정보가 적은 쪽으로 시작하는 것**이 균형의 선택이었어요. 9장판에서 흰색은 1·3·5·7, 역시 극단(0과 8)이 없는 쪽이에요. 9장판에서도 같은 성질이 있으리라 짐작하지만, 직접 풀어 확인한 건 아니에요.' },
        ],
      },
      {
        id: 'big-tiles',
        title: '가장 큰 타일은 언제 쓰나',
        blocks: [
          { type: 'figure', node: topChart('ko') },
          { type: 'p', text: `여기서는 두 크기가 다르게 나와요. 가장 큰 타일이 **검은색**인 5장판에서는 4가 처음 나오는 라운드가 4라운드 ${pct(S5.firstTopRound[4])}, 5라운드 ${pct(S5.firstTopRound[5])}로, 셋에 두 판은 마지막 두 라운드까지 아껴요. 가장 큰 타일이 **흰색**인 6장판에서는 5가 1라운드에 나오는 판이 ${pct(S6.firstTopRound[1])}나 돼요. 흰색 리드 속에 숨길 수 있으니 일찍 써도 정체가 드러나지 않거든요.` },
          { type: 'p', text: `5장판에서 4가 나온 라운드 중 그 4가 라운드를 이긴 건 ${pct(S5.topTileWinShare)}뿐이었어요. 나머지는 **상대의 4와 맞부딪혀 비겼어요.** 가장 큰 타일은 "1점을 따는 카드"보다 상대의 가장 큰 타일을 지우는 카드로 쓰였다는 뜻이에요. 반면 6장판의 5는 ${pct(S6.topTileWinShare)}가 이겼어요. 실제 9장판에서 8은 검은색이에요. 구조로 보면 5장판 쪽에 가깝고, "8은 끝까지 아끼고, 상대 8이 나올 자리에서 맞받는다"가 균형이 가리키는 방향이에요.` },
        ],
      },
      {
        id: 'records',
        title: '실제 기록과 비교',
        blocks: [
          { type: 'p', text: `PUZZLTHINK 흑과 백 기록 ${n(AI.games + FR.games)}판(${R.range.from}~${R.range.to}, 집계만)을 봤어요. AI전에서 사람은 ${pct(AI.win, 1)}를 이기고 ${pct(AI.draw, 1)}를 비기고 ${pct(AI.loss, 1)}를 졌어요. 난이도별로는 아래와 같아요.` },
          { type: 'table', caption: 'AI 난이도별 사람의 결과', head: ['난이도', '판 수', '사람 승', '무', '사람 패'], rows: levelRows('ko') },
          { type: 'p', text: '어려움에서 사람 승률이 가장 높은 건 이상해 보이지만, 어려움을 고르는 사람이 대개 이미 게임에 익숙한 사람이라 생기는 일이에요(선택 효과). 난이도 사이의 차이는 AI 실력보다 "누가 그 난이도를 골랐나"를 더 많이 반영해요.' },
          { type: 'figure', node: personaChart('ko') },
          { type: 'p', text: `더 흥미로운 건 성향별 차이예요. 사람이 가장 덜 이긴 상대는 ${PERSONA[personas[0].key][0]}로 승률 ${pct(personas[0].win, 1)}, 가장 많이 이긴 상대는 ${PERSONA[best.key][0]}로 ${pct(best.win, 1)}였어요. 미로는 "비슷한 수 사이에서 매번 다르게 고르는" 성향이에요. 미로를 상대로는 무승부가 ${pct(whim.draw, 1)}로 가장 많았어요. **읽을 패턴이 없는 상대에게 사람은 이기기 어렵다**는, 혼합 전략 이론이 말하는 그대로예요. 실제로 이 게임 AI는 계산을 정밀하게 다듬을수록 사람이 오히려 더 이겼고, 일부러 덜 정밀하게(더 섞이게) 바꾼 뒤에야 강해졌어요(「[흑과 백 AI 개발기](/devlog/ai-black-white)」).` },
          { type: 'table', caption: '무승부와 조기 종료: 균형(축소판)과 실제(9장)', head: ['', '무승부', '9라운드 전 종료'], rows: drawRows('ko') },
          { type: 'p', text: '균형끼리 두면 무승부가 아주 많아요. 실력이 같은 두 사람이 서로의 큰 타일을 지우고, 작은 타일로 져 주는 수를 주고받기 때문이에요. 타일이 늘수록 무승부는 줄어드니(5장 70% → 6장 53%) 9장과 직접 비교할 수는 없지만, 실제 9장판은 무승부가 20% 안팎이고 **세 판에 한 판 이상이 9라운드 전에 승부가 갈려요.** 한쪽이 큰 타일을 일찍 몰아 쓰거나 상대의 색을 잘못 읽어 점수 차가 벌어지는 판이 균형보다 훨씬 많다는 뜻이에요.' },
        ],
      },
      {
        id: 'black-white-2',
        title: '흑과 백 II는 다른 게임이에요',
        blocks: [
          { type: 'p', text: `[흑과 백 II](/black-white-2)는 타일 대신 **99점을 아홉 라운드에 나눠 거는** 게임이에요. 한 자리 수는 검은색, 두 자리 수는 흰색으로 보이고, 남은 점수는 20점 단위 게이지로 공개돼요. 이건 순서를 정하는 문제가 아니라 예산을 나누는 문제라, 흑과 백의 풀이가 그대로 옮겨 가지 않아요. 구조로는 「[블로토 대령 게임](/game-theory/colonel-blotto)」과 「[경매](/game-theory/auctions)」에 더 가까워요. 기록만 보면 AI전 ${n(AI2.games)}판에서 사람 승률 ${pct(AI2.win, 1)}, 친구 대전 ${n(FR2.games)}판에서는 거의 반반(${pct(FR2.win, 1)} 대 ${pct(FR2.loss, 1)})이고, 무승부는 ${pct(AI2.draw, 1)}로 드물어요. 점수가 연속에 가까워 맞부딪혀 비길 일이 적기 때문이에요.` },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', items: [
            '**따라가는 자리를 아끼세요.** 라운드 승리는 다음 리드를 떠안는 일이에요. 꼭 필요하지 않은 1점이면 작은 타일로 넘기고, 색을 보고 응수하는 자리에서 점수를 따세요.',
            '**질 라운드는 가장 작은 타일로.** 균형 응수의 40% 안팎이 손에 든 최소 타일이었어요. 이길 수 없는 판에 중간 타일을 버리는 게 가장 흔한 손해예요.',
            '**이길 때는 1~2 차이로.** 균형의 승리 차는 평균 2 안쪽이었어요. 7로 2를 이기면 그만큼 다음 라운드의 무기를 버린 셈이에요.',
            '**가장 큰 타일은 지우개예요.** 8(검은색)은 마지막까지 아끼고, 상대의 8이 나올 만한 라운드에서 맞받아 무승부로 지우는 데 쓰는 게 균형의 방향이에요.',
            '**섞으세요.** 같은 상황에서 같은 타일을 내면 읽혀요. 실제 기록에서도 사람은 가장 예측하기 어려운 AI에게 가장 덜 이겼어요.',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/black-white.ts. 결과는 src/content/game-theory/data/black-white.ts로 저장돼요. 다시 돌리려면 node scripts/game-theory/black-white.ts --ts src/content/game-theory/data/black-white.ts(약 6분).',
            '규칙은 src/lib/blackWhite.ts와 같아요. 바꾼 것은 타일 수(0~4, 0~5)뿐이고, 보수는 승 +1, 무 0, 패 −1이에요.',
            '정보 집합은 "내가 낸 타일 순서 + 상대 색 + 결과 + (따라갈 때) 지금 리드의 색"이에요. 게임이 보여 주는 정보와 정확히 같아요.',
            'CFR+(후회 매칭+, 교대 갱신, 반복 횟수에 비례한 가중 평균)로 5장판 10,000번, 6장판 1,500번 반복했어요. 착취 가능성은 평균 전략에 대한 정확한 최적 대응으로 쟀어요.',
            '실제 기록은 game_results를 읽기 전용으로 집계했어요(모드·난이도·성향별 판 수와 결과 비율만, 30판 이상인 묶음만). 개인이나 한 판 단위의 정보는 쓰지 않았어요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Martin Zinkevich, Michael Johanson, Michael Bowling, Carmelo Piccione, "Regret Minimization in Games with Incomplete Information", NIPS 2007', url: 'https://papers.nips.cc/paper/3306-regret-minimization-in-games-with-incomplete-information' },
      { title: 'Oskari Tammelin, "Solving Large Imperfect Information Games Using CFR+", arXiv:1407.5042, 2014', url: 'https://arxiv.org/abs/1407.5042' },
      { title: 'Michael Bowling, Neil Burch, Michael Johanson, Oskari Tammelin, "Heads-up limit hold’em poker is solved", Science 347(6218), 2015' },
      { title: 'John von Neumann, "Zur Theorie der Gesellschaftsspiele", Mathematische Annalen 100, 1928' },
      { title: 'Harold W. Kuhn, "Extensive Games and the Problem of Information", in Contributions to the Theory of Games II, 1953' },
    ],
  },
  en: {
    meta: {
      title: 'Solving Black & White — equilibrium strategy by CFR and real win rates | Game theory in our puzzles',
      description: 'We shrank The Genius game Black & White to 5 and 6 tiles, kept every rule, and solved it with CFR+. Why the first leader is at a disadvantage, which colour to lead, when to spend the top tile, and how 2,500+ real games and each AI persona compare.',
      keywords: ['Black and White game strategy', 'The Genius Black and White', 'counterfactual regret minimization', 'CFR+', 'mixed strategy', 'imperfect information game', 'game theory'],
    },
    title: 'Solving Black & White',
    lead: 'Same rules, fewer tiles, solved to the end. The equilibrium teaches more about how to lose than how to win.',
    intro: [
      '[Black & White](/black-white) is a game of nine tiles, 0 to 8, played one at a time: the higher number takes the round. Numbers stay hidden to the end; you only see the **colour** of the other side’s tile (even = black, odd = white) and **who won**. It looks simple, but mathematically it is a two-player zero-sum game with hidden information, so the answer is not a single move but **a mix** (see [minimax and mixed strategies](/game-theory/minimax-mixed-strategy)).',
      'This article computes that answer. The nine-tile game is too big, so we cut the tiles to 5 and 6, but changed no rule: colours shown, the winner leads next, a draw keeps the leader, and the game stops once a lead can no longer be caught. We look at what the equilibrium says and then set it beside a little over 2,500 real games played on PUZZLTHINK.',
    ],
    summary: 'Black & White solved on 5 and 6 tiles by CFR+: why leading first is a disadvantage, the colour to lead, when to spend the top tile, and real win rates by AI persona.',
    sections: [
      {
        id: 'as-a-game',
        title: 'Black & White in game-theory terms',
        blocks: [
          { type: 'p', text: 'Black & White is **two-player zero-sum**: what one wins the other loses. It is also a game of **imperfect information**: you know your own tiles but only guess the other side’s from colours and results. That is why reading backwards from the end, as in [backward induction](/game-theory/backward-induction), does not settle a move on its own: the same situation (your hand, the colours and results so far) is consistent with many hands on the other side.' },
          { type: 'p', text: 'The answer for such a game is a **Nash equilibrium**: neither side can gain by changing strategy alone. In a two-player zero-sum game, playing an equilibrium strategy guarantees the game’s value whatever the opponent does. The problem is size. With nine tiles there are up to (9!)² ≈ 1.3×10¹¹ orders in which the two players can lay their tiles. Tuning a mix over all of that is beyond one computer; on ours even the 7-tile game ran out of memory.' },
          { type: 'p', text: 'So we used **tiles 0–4 (five)** and **0–5 (six)**. In the 5-tile game black is 0, 2, 4 and white 1, 3: **one more black, and the top tile is black**, the same shape as the real game (black 0, 2, 4, 6, 8; white 1, 3, 5, 7). The 6-tile game has three of each and a white top tile, a different shape. Conclusions shared by both sizes are likely to hold with nine tiles; where they differ, read it as "this depends on the colour structure".' },
        ],
      },
      {
        id: 'how-solved',
        title: 'CFR+: reaching equilibrium by reducing regret',
        blocks: [
          { type: 'p', text: 'We used **CFR (counterfactual regret minimization)**, invented at the University of Alberta in 2007 to solve poker. Two programs play each other tens of thousands of times and, at every situation, add up their regret: how much better another tile would have done. Next time they play high-regret tiles more often. Repeated, the **average strategy** approaches an equilibrium. We used CFR+, a faster-converging variant.' },
          { type: 'p', text: 'There is a way to check "approaches" with a number: freeze the strategy and compute how much a perfect opponent who knows its weaknesses (a best response) could gain. That is the **exploitability**; zero means an exact equilibrium. The values below are per game with win = +1, draw = 0, loss = −1. The 5-tile game is solved to 0.004: a perfect exploiter gains about one extra win in 500 games.' },
          { type: 'table', caption: 'Size of the two reduced games', head: ['Size', 'Information sets', 'Iterations', 'Time', 'Exploitability'], rows: sizeRows('en') },
        ],
      },
      {
        id: 'first-leader',
        title: 'Leading first is a disadvantage',
        blocks: [
          { type: 'figure', node: valueChart('en') },
          { type: 'p', text: `At equilibrium the side that leads round 1 is worth ${S5.value.toFixed(3)} per game with 5 tiles and ${S6.value.toFixed(3)} with 6. Small, but **negative** in both. One round already shows why: counting rounds at equilibrium, the leader wins ${pct(S5.leaderRoundWin)} of rounds and the follower ${pct(S5.followerRoundWin)} with 5 tiles; ${pct(S6.leaderRoundWin)} against ${pct(S6.followerRoundWin)} with 6.` },
          { type: 'table', caption: 'Rounds between two equilibrium players', head: ['Size', 'Leader wins', 'Follower wins', 'Draw', 'Mean winning margin', 'Answer with lowest tile'], rows: roundRows('en') },
          { type: 'p', text: 'What decides it is that the follower **answers after seeing a colour**. A white lead means an odd number; if winning looks unlikely, the follower throws away its smallest tile. At equilibrium 46% (5 tiles) and 38% (6 tiles) of all answers were the **lowest tile in hand**. And when it does win, it wins by little: the mean margin of a won round is 1.66 with 5 tiles and 2.27 with 6.' },
          { type: 'callout', tone: 'tip', title: 'Winning a round makes you lead the next', text: 'In Black & White the round winner leads the next round, and leading is the weaker seat. So a won round has a hidden cost: next round’s disadvantage. If you do not need that point, losing cheaply and taking the next round as the follower is not a bad trade.' },
        ],
      },
      {
        id: 'first-lead',
        title: 'Lead white',
        blocks: [
          { type: 'figure', node: leadChart('en') },
          { type: 'p', text: 'In both sizes the equilibrium leads round 1 with **white (odd) tiles only**. With 5 tiles it mixes 1 and 3 at 44% to 56% and never opens with black 0, 2 or 4. With 6 tiles it mixes 1, 3 and 5 at 27%, 32% and 41%. Facing a white lead in the 5-tile game, the follower answers 3 75% of the time and 4 20%: 3 beats a 1 and ties a 3, and the 4 takes the round for sure now and then.' },
          { type: 'p', text: 'Why white? In the 5-tile game black holds both extremes, 0 and 4. A black lead says "very low or very high", and the follower can answer a 0 cheaply and a 4 with its smallest tile. White 1 and 3 are middle numbers, so the follower cannot be sure whether it wins. The equilibrium **opens with the colour that tells least**. In the nine-tile game white is 1, 3, 5 and 7, again the colour without the extremes (0 and 8). We expect the same pull there, but we did not solve nine tiles to confirm it.' },
        ],
      },
      {
        id: 'big-tiles',
        title: 'When to spend the top tile',
        blocks: [
          { type: 'figure', node: topChart('en') },
          { type: 'p', text: `Here the two sizes disagree. With a **black** top tile (5 tiles) the 4 first appears in round 4 in ${pct(S5.firstTopRound[4])} of games and round 5 in ${pct(S5.firstTopRound[5])}: two games in three save it for the last two rounds. With a **white** top tile (6 tiles) the 5 appears in round 1 in ${pct(S6.firstTopRound[1])} of games: hidden among white leads, it can go early without giving itself away.` },
          { type: 'p', text: `With 5 tiles, only ${pct(S5.topTileWinShare)} of the rounds in which a 4 was played were won by that 4; the rest **were draws against the other 4.** The top tile works less as a point-winner than as an eraser for the opponent’s top tile. With 6 tiles, ${pct(S6.topTileWinShare)} of the 5s won their round. In the real game the 8 is black, the 5-tile shape, so the equilibrium points to "save the 8 and meet the other 8 with it".` },
        ],
      },
      {
        id: 'records',
        title: 'Against the records',
        blocks: [
          { type: 'p', text: `We looked at ${n(AI.games + FR.games)} Black & White games on PUZZLTHINK (${R.range.from} to ${R.range.to}, aggregates only). Against the AI people won ${pct(AI.win, 1)}, drew ${pct(AI.draw, 1)} and lost ${pct(AI.loss, 1)}. By level:` },
          { type: 'table', caption: 'People’s results by AI level', head: ['Level', 'Games', 'People win', 'Draw', 'People lose'], rows: levelRows('en') },
          { type: 'p', text: 'That people win most against Hard looks odd, but those who pick Hard are mostly already experienced (a selection effect). The gaps between levels say more about who chose them than about the AI.' },
          { type: 'figure', node: personaChart('en') },
          { type: 'p', text: `The persona differences are more telling. People won least against ${PERSONA[personas[0].key][1]} (${pct(personas[0].win, 1)}) and most against ${PERSONA[best.key][1]} (${pct(best.win, 1)}). MIRO "picks differently each time between close tiles", and against it draws were the most common too (${pct(whim.draw, 1)}). **People struggle to beat an opponent with no pattern to read**, exactly what mixed-strategy theory says. In fact this AI lost more to people the more precise its calculation became, and only got stronger once it was made deliberately rougher, so its choices mixed more ([the Black & White AI devlog](/devlog/ai-black-white)).` },
          { type: 'table', caption: 'Draws and early finishes: equilibrium (reduced) and real games (nine tiles)', head: ['', 'Draws', 'Ended before round 9'], rows: drawRows('en') },
          { type: 'p', text: 'Two equilibrium players draw a lot: they erase each other’s top tiles and concede with small ones. Draws fall as tiles are added (70% with 5, 53% with 6), so nine tiles cannot be compared directly, but real games draw around 20% of the time and **more than one in three is decided before round 9.** Far more games than at equilibrium see one side spend its big tiles early or misread a colour and fall out of reach.' },
        ],
      },
      {
        id: 'black-white-2',
        title: 'Black & White II is a different game',
        blocks: [
          { type: 'p', text: `[Black & White II](/black-white-2) replaces tiles with **99 points split across nine rounds**. One-digit bids show black, two-digit bids white, and remaining points are public in 20-point bands. That is a budget problem, not an ordering problem, so the solution above does not carry over; structurally it is closer to [Colonel Blotto](/game-theory/colonel-blotto) and [auctions](/game-theory/auctions). On the records, people won ${pct(AI2.win, 1)} of ${n(AI2.games)} games against the AI, friends split almost evenly (${pct(FR2.win, 1)} to ${pct(FR2.loss, 1)} over ${n(FR2.games)} games), and draws are rare (${pct(AI2.draw, 1)}): with near-continuous bids, exact ties seldom happen.` },
        ],
      },
      {
        id: 'advice',
        title: 'Using it at the table',
        blocks: [
          { type: 'list', items: [
            '**Value the follower’s seat.** Winning a round means leading the next. If you do not need the point, pass it with a small tile and score from the seat that answers after seeing a colour.',
            '**Lose with your smallest tile.** Around 40% of equilibrium answers were the lowest tile in hand. Throwing a middle tile into a round you cannot win is the most common leak.',
            '**Win by one or two.** The equilibrium’s winning margin averaged about two. Beating a 2 with a 7 throws away a weapon for later rounds.',
            '**Your top tile is an eraser.** Save the 8 (black) and use it to cancel the other 8 where it is likely to appear.',
            '**Mix.** The same tile in the same situation gets read. In the records, people beat the least predictable AI the least.',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/black-white.ts, writing src/content/game-theory/data/black-white.ts. Rerun with node scripts/game-theory/black-white.ts --ts src/content/game-theory/data/black-white.ts (about 6 minutes).',
            'Rules as in src/lib/blackWhite.ts; only the tile count changes (0–4, 0–5). Payoff: win +1, draw 0, loss −1.',
            'An information set is "my tiles played so far + the other side’s colours + results + (when answering) the colour just led", exactly what the game shows.',
            'CFR+ (regret matching+, alternating updates, linearly weighted averaging): 10,000 iterations for 5 tiles, 1,500 for 6. Exploitability is measured with an exact best response to the average strategy.',
            'Records: read-only aggregates of game_results (counts and result shares by mode, level and persona; groups of 30 games or more). No individual or single-game data is used.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Martin Zinkevich, Michael Johanson, Michael Bowling, Carmelo Piccione, "Regret Minimization in Games with Incomplete Information", NIPS 2007', url: 'https://papers.nips.cc/paper/3306-regret-minimization-in-games-with-incomplete-information' },
      { title: 'Oskari Tammelin, "Solving Large Imperfect Information Games Using CFR+", arXiv:1407.5042, 2014', url: 'https://arxiv.org/abs/1407.5042' },
      { title: 'Michael Bowling, Neil Burch, Michael Johanson, Oskari Tammelin, "Heads-up limit hold’em poker is solved", Science 347(6218), 2015' },
      { title: 'John von Neumann, "Zur Theorie der Gesellschaftsspiele", Mathematische Annalen 100, 1928' },
      { title: 'Harold W. Kuhn, "Extensive Games and the Problem of Information", in Contributions to the Theory of Games II, 1953' },
    ],
  },
};

export default article;
