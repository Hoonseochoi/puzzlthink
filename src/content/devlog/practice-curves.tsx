// 개발 이야기: 연습하면 얼마나 빨라질까 — the k-th clear of the same player across six logic puzzles, against the
// power law of practice. Every number comes from scripts/practice-curves/curves.ts via the generated
// ./data/practice-curves.ts (aggregates of slither_runs and logic_runs, taken 2026-12-06). Scheduled: 2026-12-16 KST.
import type { DevlogArticle } from './types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { PRACTICE_CURVES as D } from './data/practice-curves';

type Loc = 'ko' | 'en';
const n = (v: number) => v.toLocaleString('en-US');
const NAME: Record<string, { ko: string; en: string; href: string }> = {
  slitherlink: { ko: '슬리더링크', en: 'Slitherlink', href: '/slitherlink' },
  starbattle: { ko: '스타배틀', en: 'Star Battle', href: '/star-battle' },
  nonogram: { ko: '노노그램', en: 'Nonogram', href: '/nonogram' },
  colorlink: { ko: '컬러 잇기', en: 'Color Link', href: '/color-link' },
  onestroke: { ko: '한붓길', en: 'One Stroke', href: '/one-stroke' },
  binairo: { ko: '비나이로', en: 'Binairo', href: '/binairo' },
};
const g = (id: string) => D.games.find((x) => x.id === id)!;
const K = D.K;
const avg = Array.from({ length: K }, (_, i) => Math.round((100 * D.games.reduce((a, x) => a + x.curve[i], 0)) / D.games.length) / 100);
const drop12 = Math.round(100 * (1 - avg[1] / avg[0]));
const bs = D.games.map((x) => x.b);
const bMin = Math.min(...bs), bMax = Math.max(...bs);
const regulars = D.games.reduce((a, x) => a + x.regulars, 0);
const fit = (k: number, b: number) => Math.round(100 * avg[0] * k ** -b) / 100;
const bAvg = Math.round((100 * bs.reduce((a, x) => a + x, 0)) / bs.length) / 100;
const SL = g('slitherlink'), CL = g('colorlink'), NG = g('nonogram');

const curveChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? 'k번째 완주의 시간 (자기 중앙값 = 1, 여섯 퍼즐 평균)' : 'Time of the k-th clear (own median = 1, mean of six puzzles)'}
    categories={avg.map((_, i) => String(i + 1))}
    series={[
      { name: loc === 'ko' ? '실제' : 'real', values: avg },
      { name: loc === 'ko' ? `거듭제곱 법칙 (b = ${bAvg})` : `power law (b = ${bAvg})`, values: avg.map((_, i) => fit(i + 1, bAvg)) },
    ]}
    unit=""
    decimals={2}
    max={1.6}
    xLabel={loc === 'ko' ? '몇 번째 완주 (k)' : 'clear number (k)'}
  />
);
const longChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '50판 이상 푼 사람: 열 판씩 묶은 시간 (첫 열 판 = 1)' : 'Players with 50+ clears: time per block of ten (first ten = 1)'}
    categories={['1–10', '11–20', '21–30', '31–40', '41–50']}
    series={[
      { name: `${NAME.slitherlink[loc]} (${SL.longPlayers}${loc === 'ko' ? '명' : ''})`, values: [...(SL.blocks ?? [])] },
      { name: `${NAME.colorlink[loc]} (${CL.longPlayers}${loc === 'ko' ? '명' : ''})`, values: [...(CL.blocks ?? [])] },
    ]}
    unit=""
    decimals={2}
    max={1.2}
    xLabel={loc === 'ko' ? '완주 순서' : 'clears'}
  />
);
const rows = (loc: Loc) => D.games.map((x) => [NAME[x.id][loc], `${n(x.players)} / ${x.regulars}`, loc === 'ko' ? `${x.firstMin}분 → ${x.tenthMin}분` : `${x.firstMin} → ${x.tenthMin} min`, `${x.speedup}${loc === 'ko' ? '배' : '×'}`, `${x.fasterPct}%`, String(x.b), String(x.r2)]);

const article: DevlogArticle = {
  slug: 'practice-curves',
  category: 'making',
  games: ['slitherlink', 'starbattle', 'nonogram', 'colorlink', 'onestroke', 'binairo'],
  play: ['slitherlink', 'nonogram', 'onestroke'],
  published: '2026-12-16',
  publishAt: '2026-12-16',
  updated: '2026-12-16',
  ko: {
    meta: {
      title: '연습하면 얼마나 빨라질까 — 논리 퍼즐 여섯 개로 본 연습의 거듭제곱 법칙 | 개발 이야기',
      description: `슬리더링크·스타배틀·노노그램·컬러 잇기·한붓길·비나이로에서 같은 사람의 1번째부터 10번째 완주까지를 비교해, 두 번째 판에서 가장 크게 빨라지는 이유, 거듭제곱 법칙의 지수, 50판 넘게 푼 사람들의 긴 곡선까지 정리했어요.`,
      keywords: ['연습 곡선', '학습 곡선', '연습의 거듭제곱 법칙', '퍼즐 실력', '슬리더링크', '노노그램', '논리 퍼즐 통계'],
    },
    title: '연습하면 얼마나 빨라질까',
    lead: '두 번째 판에서 가장 많이 빨라지고, 그다음은 천천히. 여섯 퍼즐이 같은 모양을 그렸어요.',
    intro: [
      '심리학에는 오래된 관찰이 하나 있어요. 같은 일을 반복하면 걸리는 시간이 반복 횟수의 거듭제곱에 비례해 줄어든다는 거예요. 1981년 뉴얼과 로젠블룸이 담배 말기부터 수학 문제 풀기까지 여러 과제에서 같은 모양을 모아 **연습의 거듭제곱 법칙**이라고 불렀어요. 식으로 쓰면 k번째 시간 T(k) = a·k⁻ᵇ이에요. 처음엔 빠르게, 갈수록 천천히 빨라진다는 뜻이에요.',
      `PUZZLTHINK의 논리 퍼즐에도 그 곡선이 있을까요? ${D.period.from}부터 ${D.period.to}까지 여섯 퍼즐의 「새로운 맵」 완주 기록에서, 한 퍼즐을 10판 넘게 푼 ${regulars}명(퍼즐별로 따로 셈)의 1번째부터 10번째 완주를 비교했어요.`,
    ],
    summary: `여섯 퍼즐 모두 두 번째 판에서 평균 ${drop12}% 빨라졌고, 지수 b는 ${bMin}~${bMax}였어요. 생각하는 퍼즐일수록 오래 빨라져요.`,
    sections: [
      {
        id: 'method',
        title: '어떻게 셌나: 잘하는 사람만 남는 함정 피하기',
        blocks: [
          { type: 'p', text: '가장 쉬운 방법은 "1번째 판들의 평균, 2번째 판들의 평균…"을 늘어놓는 거예요. 그런데 이렇게 하면 곡선이 거짓말을 해요. 1번째 판에는 한 번 해 보고 그만둔 사람까지 다 들어가지만, 30번째 판까지 간 사람은 대부분 처음부터 잘하던 사람이거든요. 뒤로 갈수록 빨라 보이는 이유의 상당 부분이 연습이 아니라 **누가 남았느냐**가 돼요.' },
          { type: 'list', items: [
            `**같은 사람만**: 한 퍼즐에서 완주가 ${K}번 이상인 사람만, 그 사람의 1~${K}번째 완주를 썼어요. 모든 k에 같은 사람들이 들어가요.`,
            `**자기 기준으로 나누기**: 각자의 시간을 자기 ${K}판의 중앙값으로 나눴어요. 빠른 사람과 느린 사람이 같은 무게로 들어가고, 1보다 크면 "자기 평소보다 느렸다"는 뜻이에요.`,
            '**k마다 중앙값**: 그 비율들의 중앙값으로 곡선을 그렸어요. 판마다 맵 난이도가 다르지만, 사람마다 다른 맵을 받으니 여러 사람을 모으면 맵 운은 평균으로 섞여요.',
            '**대상**: 「새로운 맵」 완주만. 슬리더링크는 10×10, 나머지는 각 퍼즐의 챌린지 크기 판이에요. 사람은 쿼리 안에서만 다루고 숫자만 꺼냈어요.',
          ] },
        ],
      },
      {
        id: 'curve',
        title: '곡선: 두 번째 판이 가장 크다',
        blocks: [
          { type: 'figure', node: curveChart('ko'), caption: `여섯 퍼즐의 곡선을 평균 낸 값(노랑)과, 같은 출발점에서 지수 b = ${bAvg}인 거듭제곱 곡선(파랑).` },
          { type: 'p', text: `여섯 퍼즐을 평균 내면 첫 완주는 자기 평소의 **${avg[0]}배**, 두 번째는 ${avg[1]}배예요. 한 판 만에 ${drop12}%가 줄었어요. 그다음부터는 ${avg[2]}, ${avg[3]}, ${avg[4]}…로 천천히 내려가 10번째에 ${avg[9]}이 돼요. 첫 판과 두 번째 판의 차이가 그 뒤 여덟 판의 차이보다 커요.` },
          { type: 'p', text: '두 번째 판이 특별한 이유는 첫 판에 "퍼즐 밖의 일"이 몰려 있어서예요. 챌린지 화면과 조작을 익히고, 규칙을 실제 판에 처음 적용하고, 어디서부터 볼지를 정하는 시간이요. 이런 일은 한 번 하면 끝나니까 두 번째 판부터 사라져요. 거듭제곱 법칙이 "처음에 가장 크게"라고 말하는 것도 같은 이유로 설명돼요. 처음엔 배울 게 많고, 남은 배울 거리는 점점 줄어요.' },
          { type: 'table', caption: '퍼즐별: 완주한 사람 / 10판 넘게 푼 사람, 1번째 → 10번째 중앙값, 빨라진 배수, 10번째가 더 빨랐던 사람, 지수 b, 적합도 R²', head: ['퍼즐', '사람', '1번째 → 10번째', '배수', '빨라진 사람', 'b', 'R²'], rows: rows('ko') },
          { type: 'p', text: `여섯 퍼즐 모두 같은 방향이에요. 지수 b는 ${bMin}~${bMax}로 비슷하고, 10번째 완주가 첫 완주보다 빨랐던 사람이 퍼즐마다 ${Math.min(...D.games.map((x) => x.fasterPct))}~${Math.max(...D.games.map((x) => x.fasterPct))}%예요. 다만 적합도 R²는 ${Math.min(...D.games.map((x) => x.r2))}~${Math.max(...D.games.map((x) => x.r2))}로, 맵마다 난이도가 출렁여서 한 퍼즐의 곡선은 꽤 들쭉날쭉해요. 비나이로는 10판 넘게 푼 사람이 ${g('binairo').regulars}명뿐이라 특히 거칠어요.` },
        ],
      },
      {
        id: 'law',
        title: '정말 거듭제곱일까',
        blocks: [
          { type: 'p', text: `거듭제곱 곡선 T(k) = a·k⁻ᵇ은 양쪽에 로그를 씌우면 직선이 돼요. log T = log a − b·log k. 그래서 로그 눈금에서 직선을 그어 기울기로 b를 구했어요. b = ${bAvg}이면 판 수가 두 배가 될 때마다 시간이 2의 −${bAvg}제곱 배, 곧 약 ${Math.round(100 * (1 - 2 ** -bAvg))}%씩 줄어든다는 뜻이에요. 10판째에서 20판째로 가도, 20판째에서 40판째로 가도 같은 비율이에요.` },
          { type: 'callout', tone: 'note', title: '평균은 거듭제곱, 한 사람은 지수?', text: '2000년 히스코트와 동료들은 개인의 연습 곡선은 거듭제곱보다 지수 곡선(매 판 일정 비율로 줄다가 바닥에 닿는 곡선)에 더 잘 맞고, 여러 사람의 곡선을 평균 내면 거듭제곱처럼 보인다고 보고했어요. 사람마다 빨라지는 속도와 바닥이 다르면, 섞인 평균은 꼬리가 긴 거듭제곱 모양이 되거든요. 이 글의 곡선도 여러 사람의 중앙값이라 같은 주의가 필요해요. "한 사람이 정확히 이 곡선을 따른다"가 아니라 "사람들을 모으면 이 모양"이라는 뜻이에요.' },
        ],
      },
      {
        id: 'long',
        title: '50판 넘게 푼 사람들: 생각하는 퍼즐은 오래 빨라진다',
        blocks: [
          { type: 'figure', node: longChart('ko'), caption: '각자 첫 열 판의 중앙값을 1로 두고, 열 판씩 묶은 중앙값을 다시 사람들 사이 중앙값으로 모았어요.' },
          { type: 'p', text: `한 퍼즐을 50판 넘게 푼 사람들로 더 멀리 가 봤어요(퍼즐마다 ${Math.min(...D.games.map((x) => x.longPlayers))}~${Math.max(...D.games.map((x) => x.longPlayers))}명이라 참고용이에요). 슬리더링크는 41~50번째 판이 첫 열 판의 **${SL.blocks?.[4]}배**까지 내려가, 50판 동안 꾸준히 빨라졌어요. 노노그램도 ${NG.blocks?.[4]}배예요. 반면 컬러 잇기는 21~30번째 판에서 ${CL.blocks?.[2]}배가 된 뒤 더 내려가지 않았어요.` },
          { type: 'p', text: `차이는 퍼즐이 무엇에 시간을 쓰느냐에 있어요. 컬러 잇기의 챌린지 판은 첫 완주부터 중앙값 ${CL.firstMin}분, 10번째는 ${CL.tenthMin}분이에요. 이 정도면 시간의 큰 부분이 생각보다 **손을 움직이는 시간**이고, 손은 금방 바닥에 닿아요. 슬리더링크 10×10 판은 10분 안팎 중 대부분이 추론이라, 판을 거듭할수록 익숙한 모양을 한눈에 알아보는 범위가 넓어지고, 그만큼 계속 빨라져요.` },
          { type: 'p', text: '체스 연구에서 체이스와 사이먼은 고수가 판의 말을 낱개가 아니라 의미 있는 덩어리(청크)로 기억한다는 걸 보였어요. 논리 퍼즐의 숙련도 비슷해요. 슬리더링크에서 3 두 개가 붙어 있으면 그 사이 선이 정해지는 것처럼, 한 번 증명한 패턴은 다음 판에서 "읽는 것"이 아니라 "보이는 것"이 돼요. [슬리더링크 숫자 패턴을 경우의 수로 증명한 글](/devlog/proving-slitherlink-patterns)에 그런 덩어리 42개를 모아 뒀어요.' },
        ],
      },
      {
        id: 'lessons',
        title: '정리하면',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**첫 판으로 판단하지 마세요.** 첫 완주는 자기 평소보다 ${Math.round(100 * (avg[0] - 1))}% 느려요. 두 번째 판이 진짜 시작이에요.`,
            `**두 배씩 늘려야 같은 만큼 빨라져요.** 판 수가 두 배가 될 때마다 약 ${Math.round(100 * (1 - 2 ** -bAvg))}%씩 줄어요. 10판째의 실력이 20판째에 한 번 더 좋아지는 식이에요.`,
            '**손이 바닥이면 머리를 쓰세요.** 빨리 끝나는 퍼즐은 금방 정체돼요. 거기서 더 줄이려면 시작하는 칸을 고르는 순서처럼, 생각하는 시간을 줄이는 요령이 필요해요.',
            '**패턴을 모으세요.** 오래 빨라지는 퍼즐은 덩어리를 외울 게 많은 퍼즐이에요. 막힌 곳을 풀었다면 그 모양을 기억해 두세요.',
          ] },
          { type: 'p', text: `[슬리더링크](/slitherlink), [노노그램](/nonogram), [한붓길](/one-stroke)에서 내 곡선의 두 번째 점을 찍어 보세요. 시간대가 기록에 주는 영향은 [슬리더링크는 몇 시에 제일 잘 풀릴까](/devlog/slitherlink-clock)에 따로 정리했어요.` },
        ],
      },
    ],
    sources: [
      '계산 스크립트 scripts/practice-curves/curves.ts: slither_runs(슬리더링크)와 logic_runs(스타배틀·노노그램·컬러 잇기·한붓길·비나이로)의 「새로운 맵」 완주를 사람별 순서로 번호 매겨 읽기 전용으로 집계해 src/content/devlog/data/practice-curves.ts를 만들어요. 사람 id는 쿼리 밖으로 나오지 않아요.',
      `집계 기간 ${D.period.from}~${D.period.to}, ${D.taken} 집계. 퍼즐마다 완주 ${K}번 이상인 사람만 곡선에, 50번 이상인 사람만 긴 곡선에 넣었어요.`,
      '지수 b: k = 1~10의 log(비율의 중앙값)을 log k에 최소제곱으로 맞춘 기울기의 부호를 바꾼 값이에요.',
      'A. Newell, P. S. Rosenbloom, "Mechanisms of Skill Acquisition and the Law of Practice", in Cognitive Skills and Their Acquisition, 1981; A. Heathcote, S. Brown, D. J. K. Mewhort, "The power law repealed: The case for an exponential law of practice", Psychonomic Bulletin & Review 7(2), 2000; W. G. Chase, H. A. Simon, "Perception in chess", Cognitive Psychology 4(1), 1973.',
    ],
  },
  en: {
    meta: {
      title: 'How much faster does practice make you? The power law of practice in six logic puzzles | Making of',
      description: "We compared each player's 1st to 10th clear in Slitherlink, Star Battle, Nonogram, Color Link, One Stroke and Binairo: why the second game brings the biggest gain, the exponent of the power law, and the long curves of players with 50+ clears.",
      keywords: ['practice curve', 'learning curve', 'power law of practice', 'puzzle skill', 'Slitherlink', 'Nonogram', 'logic puzzle statistics'],
    },
    title: 'How much faster does practice make you?',
    lead: 'The biggest gain comes on the second game, then it slows. Six puzzles drew the same shape.',
    intro: [
      'Psychology has an old observation: repeat a task and the time it takes falls as a power of the number of repetitions. In 1981 Newell and Rosenbloom gathered the same shape from tasks as different as rolling cigars and solving maths problems and called it **the power law of practice**. As a formula, the k-th time is T(k) = a·k⁻ᵇ: fast gains at first, slower and slower later.',
      `Do PUZZLTHINK's logic puzzles show that curve? From the "new map" clears of six puzzles between ${D.period.from} and ${D.period.to}, we compared the 1st to 10th clears of the ${regulars} players (counted per puzzle) who solved a puzzle more than ten times.`,
    ],
    summary: `In all six puzzles the second clear was ${drop12}% faster on average, and the exponent b ranged from ${bMin} to ${bMax}. The more a puzzle is about thinking, the longer people keep getting faster.`,
    sections: [
      {
        id: 'method',
        title: 'How we counted: avoiding the "only the good ones stay" trap',
        blocks: [
          { type: 'p', text: 'The easy way is to list "the average of all first games, of all second games, …". That curve lies. Everyone who tried once and quit is in the first game, while the people still there at game 30 are mostly those who were good from the start. Much of the apparent speed-up becomes **who stayed**, not practice.' },
          { type: 'list', items: [
            `**The same people**: only players with at least ${K} clears in a puzzle, and their 1st to ${K}th clears. Every k has the same people.`,
            `**Each against themselves**: every time is divided by that player's own median over their ${K} clears. Fast and slow players weigh the same; above 1 means "slower than their usual".`,
            '**A median per k**: the curve is the median of those ratios. Boards vary in difficulty, but each player gets different boards, so pooling many players averages the board luck out.',
            '**Data**: "new map" clears only: 10×10 for Slitherlink, the challenge size for the others. Players are handled inside the query; only numbers come out.',
          ] },
        ],
      },
      {
        id: 'curve',
        title: 'The curve: the second game is the big one',
        blocks: [
          { type: 'figure', node: curveChart('en'), caption: `The mean of the six puzzles' curves (yellow) and a power curve with b = ${bAvg} from the same start (blue).` },
          { type: 'p', text: `Averaged over six puzzles, the first clear takes **${avg[0]}×** the player's usual time and the second ${avg[1]}×: ${drop12}% gone in one game. After that the curve creeps down, ${avg[2]}, ${avg[3]}, ${avg[4]}…, to ${avg[9]} at the tenth. The step from the first to the second game is bigger than all eight steps after it.` },
          { type: 'p', text: 'The second game is special because the first carries work that is not the puzzle: learning the challenge screen and controls, applying the rules to a real board for the first time, deciding where to look first. Such work is done once, and it is gone from the second game on. The same reason explains why the power law says "biggest at first": at the start there is much to learn, and what is left to learn keeps shrinking.' },
          { type: 'table', caption: 'By puzzle: players who cleared / with more than ten clears, median 1st → 10th clear, speed-up, players faster on the 10th, exponent b, fit R²', head: ['Puzzle', 'Players', '1st → 10th', 'Speed-up', 'Faster', 'b', 'R²'], rows: rows('en') },
          { type: 'p', text: `All six point the same way. The exponent b is similar (${bMin} to ${bMax}), and ${Math.min(...D.games.map((x) => x.fasterPct))}–${Math.max(...D.games.map((x) => x.fasterPct))}% of players were faster on their tenth clear than on their first. But R² is only ${Math.min(...D.games.map((x) => x.r2))}–${Math.max(...D.games.map((x) => x.r2))}: board difficulty swings, so one puzzle's curve is quite jagged. Binairo is roughest, with only ${g('binairo').regulars} players past ten clears.` },
        ],
      },
      {
        id: 'law',
        title: 'Is it really a power law?',
        blocks: [
          { type: 'p', text: `Take logarithms of T(k) = a·k⁻ᵇ and it becomes a straight line: log T = log a − b·log k. So we fitted a line on log scales and read b from the slope. With b = ${bAvg}, each doubling of the number of games multiplies the time by 2 to the power −${bAvg}, a cut of about ${Math.round(100 * (1 - 2 ** -bAvg))}%. From game 10 to game 20, or from 20 to 40: the same share.` },
          { type: 'callout', tone: 'note', title: 'Power law on average, exponential for one person?', text: 'In 2000 Heathcote and colleagues reported that individual practice curves fit an exponential (a fixed share off each time, down to a floor) better than a power law, and that averaging many people\'s curves makes them look like a power law. If people differ in speed of learning and in their floor, the mixed average gets the long tail of a power curve. The curves here are medians over people, so the same caution applies: not "each person follows this curve", but "pooled, people make this shape".' },
        ],
      },
      {
        id: 'long',
        title: 'Players past 50 clears: thinking puzzles keep getting faster',
        blocks: [
          { type: 'figure', node: longChart('en'), caption: "Each player's first ten clears set to 1; the median per block of ten, then the median across players." },
          { type: 'p', text: `With players who solved a puzzle more than 50 times we can look further (${Math.min(...D.games.map((x) => x.longPlayers))}–${Math.max(...D.games.map((x) => x.longPlayers))} players per puzzle, so treat it as a hint). In Slitherlink, clears 41–50 fall to **${SL.blocks?.[4]}×** the first ten: steady gains over fifty games. Nonogram reaches ${NG.blocks?.[4]}×. Color Link, by contrast, hits ${CL.blocks?.[2]}× at clears 21–30 and goes no lower.` },
          { type: 'p', text: `The difference is what a puzzle spends its time on. A Color Link challenge board takes a median of ${CL.firstMin} minutes on the first clear and ${CL.tenthMin} on the tenth. At that size much of the time is **moving the hand**, not thinking, and hands hit their floor fast. A 10×10 Slitherlink takes around ten minutes, mostly reasoning; with every board the set of shapes you recognise at a glance grows, and so you keep getting faster.` },
          { type: 'p', text: 'In chess research, Chase and Simon showed that masters remember a position not piece by piece but in meaningful chunks. Logic-puzzle skill is similar. Once you have proved a pattern, like two adjacent 3s fixing the line between them in Slitherlink, on the next board it is no longer something you read but something you see. We collected 42 such chunks in [proving Slitherlink patterns by counting cases](/devlog/proving-slitherlink-patterns).' },
        ],
      },
      {
        id: 'lessons',
        title: 'In short',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**Do not judge by the first game.** The first clear is ${Math.round(100 * (avg[0] - 1))}% slower than your usual. The second game is where it really starts.`,
            `**Double the games for the same gain.** Each doubling cuts about ${Math.round(100 * (1 - 2 ** -bAvg))}%: what game 10 gave you, game 20 gives again.`,
            '**When the hand is the floor, use the head.** Quick puzzles plateau early. Going further takes thinking shortcuts, such as the order in which you pick starting cells.',
            '**Collect patterns.** The puzzles that keep paying off are the ones with many chunks to learn. When you break through a blockage, remember its shape.',
          ] },
          { type: 'p', text: 'Plot the second point of your own curve in [Slitherlink](/slitherlink), [Nonogram](/nonogram) or [One Stroke](/one-stroke). How the hour of day shows in the records is in [When is Slitherlink solved fastest?](/devlog/slitherlink-clock)' },
        ],
      },
    ],
    sources: [
      'Script scripts/practice-curves/curves.ts: read-only aggregation of "new map" clears in slither_runs (Slitherlink) and logic_runs (Star Battle, Nonogram, Color Link, One Stroke, Binairo), numbered per player in order, written to src/content/devlog/data/practice-curves.ts. No player id leaves the query.',
      `Period ${D.period.from} to ${D.period.to}, taken ${D.taken}. The curves use players with at least ${K} clears in a puzzle; the long curves those with at least 50.`,
      'Exponent b: minus the least-squares slope of log(median ratio) on log k for k = 1–10.',
      'A. Newell, P. S. Rosenbloom, "Mechanisms of Skill Acquisition and the Law of Practice", in Cognitive Skills and Their Acquisition, 1981; A. Heathcote, S. Brown, D. J. K. Mewhort, "The power law repealed: The case for an exponential law of practice", Psychonomic Bulletin & Review 7(2), 2000; W. G. Chase, H. A. Simon, "Perception in chess", Cognitive Psychology 4(1), 1973.',
    ],
  },
};

export default article;
