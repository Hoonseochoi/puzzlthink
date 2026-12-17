// 개발 이야기: how 라이트업 and 카쿠로 (both added on 12/17) make boards with exactly one answer, how that is checked with
// two solvers that share no code, why 라이트업's two harder levels need "what if" steps, and the phone controls.
// Numbers: scripts/lightup/check.ts 50 and scripts/kakuro/check.ts 50, run 2026-12-17 KST (times on the build machine).
// The board in the figure is a 10×10 practice board (seed 3), from scripts/devlog/lightup-whatif.mjs.
import type { DevlogArticle } from './types';
import { combos } from '@/lib/kakuro';
import { LIGHTUP_WHATIF as W } from './data/lightup-whatif';
import { CodeFigure, LightUpFigure, TryLinks } from '@/components/devlog/NewGameFigures';

type Loc = 'ko' | 'en';

// scripts/lightup/check.ts 50 (2026-12-17): size, level, black cells (avg), numbers (avg), what-ifs avg (min–max), ms per board (median)
const LIGHTUP = [
  ['7×7', '쉬움|Easy', '11.7', '8.6', '0 (0–0)', '0.1'],
  ['10×10', '보통|Medium', '20.9', '13.4', '1.5 (0–2)', '1.1'],
  ['14×14', '어려움|Hard', '39.6', '24.4', '9.1 (4–10)', '36.9'],
];
// scripts/kakuro/check.ts 50 (2026-12-17): size, level, white cells (avg), ms per board (median), plain search ms per board
const KAKURO = [
  ['6×6', '입문|Starter', '17.0', '3.3', '0.5'],
  ['8×8', '보통|Medium', '30.6', '11.8', '2.5'],
  ['10×10', '어려움|Hard', '50.3', '69.2', '34.0'],
];
/** Size and level in one column, so the tables fit a phone. */
const pick = (rows: string[][], loc: 0 | 1) => rows.map(([size, level, ...rest]) => [`${size} ${level.split('|')[loc]}`, ...rest]);

/** Sums with only one set of digits, for run lengths 2–4 (from combos() in src/lib/kakuro.ts), one list line per length. */
const onlyOne = (loc: Loc) => [2, 3, 4].map((len) => {
  const out: string[] = [];
  for (let s = 1; s <= 45; s++) { const c = combos(len, s); if (c.length === 1) out.push(`${s} = ${c[0].join('+')}`); }
  return `**${loc === 'ko' ? `${len}칸` : `${len} cells`}**: ${out.join(' · ')}`;
});

const LADDER_CODE = `function ladder(n: number) {
  if (n <= 7) return { density: 0.22, maxProbes: 0, minProbes: 0, drop: 0.55 };
  if (n <= 10) return { density: 0.2, maxProbes: 2, minProbes: 0, drop: 0.85 };
  return { density: 0.19, maxProbes: 10, minProbes: 2, drop: 1 };
}`;
const TAP_CODE = `// 0 빈칸 → 1 전구 → 2 점 → 0 빈칸
const from = live.current[cell];
const value = from === 0 ? 1 : from === 1 ? 2 : 0;`;
const TAP_CODE_EN = `// 0 empty → 1 bulb → 2 dot → 0 empty
const from = live.current[cell];
const value = from === 0 ? 1 : from === 1 ? 2 : 0;`;

const whatIf = (loc: Loc) => (
  <LightUpFigure size={W.size} cells={W.cells} marks={W.marks} focus={W.probe.cell}
    label={loc === 'ko' ? '규칙만으로 더 나아가지 못하는 10×10 라이트업 판, 점선 칸이 첫 "만약에" 칸' : 'A 10×10 Light Up board where the plain rules stall; the dashed cell is the first what-if'} />
);
const tryIt = (loc: Loc) => (
  <TryLinks links={[
    { href: '/light-up', label: loc === 'ko' ? '라이트업 풀기' : 'Play Light Up', color: '#ffd45e' },
    { href: '/kakuro', label: loc === 'ko' ? '카쿠로 풀기' : 'Play Kakuro', color: '#ff9a5c' },
  ]} />
);
const probeKo = W.probe.value === 1 ? '이 칸을 **비워 둔다고** 가정하면 규칙만으로 모순이 나와요. 그래서 이 칸은 **전구**로 확정돼요.' : '이 칸에 **전구를 놓는다고** 가정하면 규칙만으로 모순이 나와요. 그래서 이 칸은 **빈칸**으로 확정돼요.';
const probeEn = W.probe.value === 1 ? 'Suppose this cell stays **empty**, and the plain rules run into a contradiction. So it is a **bulb**.' : 'Suppose this cell holds a **bulb**, and the plain rules run into a contradiction. So it stays **empty**.';

const article: DevlogArticle = {
  slug: 'making-lightup-kakuro',
  category: 'making',
  games: ['lightup', 'kakuro'],
  published: '2026-12-17',
  updated: '2026-12-17',
  ko: {
    meta: {
      title: '라이트업·카쿠로 개발기 — 답이 하나뿐인 판 만들기, 두 풀이기로 검산하기, "만약에" 한 수 | 개발 노트',
      description: '12월 17일에 추가한 라이트업(아카리)과 카쿠로를 만든 과정. 정답을 먼저 심고 숫자를 지우는 생성기, 사람처럼 푸는 풀이기와 따로 짠 탐색이 답의 개수를 맞춰 보는 검산, 어려운 단계에만 "만약에"가 필요한 이유, 휴대폰 조작까지.',
      keywords: ['라이트업', '아카리', '카쿠로', '퍼즐 생성기', '유일해 퍼즐', '논리 퍼즐 만들기', '개발 노트'],
    },
    title: '라이트업과 카쿠로를 만든 이야기',
    lead: '답이 하나뿐인 판을 만드는 건 쉬워요. 정말 하나뿐인지 믿을 수 있게 만드는 게 일이에요.',
    intro: [
      '12월 17일 저녁, 논리 퍼즐 두 개가 16분 간격으로 들어왔어요. 9시 28분에 **라이트업**(아카리), 9시 44분에 **카쿠로**예요. 라이트업은 검은 칸의 숫자에 맞춰 전구를 놓아 판 전체를 밝히는 퍼즐이고, 카쿠로는 가로세로 칸의 합을 맞추는 "숫자 십자말풀이"예요.',
      '두 퍼즐은 규칙이 전혀 다르지만, 만드는 방법은 같아요. **정답을 먼저 심고, 사람처럼 푸는 풀이기가 끝까지 풀 수 있을 때만 판으로 내보내요.** 이 글은 그 생성기, 판을 믿기 위한 검산, 라이트업의 어려운 두 단계에 "만약에"가 들어간 이유, 휴대폰으로 푸는 조작을 정리한 개발 노트예요.',
    ],
    summary: '정답을 심고 숫자를 지우는 생성기, 두 풀이기가 답의 개수를 맞춰 보는 검산(단계마다 50판), 라이트업의 "만약에", 전구 → 점 → 빈칸 탭과 메모 숫자판.',
    sections: [
      {
        id: 'planted',
        title: '정답부터 심어요',
        lead: '빈 판에서 문제를 짓는 대신, 답이 있는 판에서 단서를 거꾸로 만들어요.',
        blocks: [
          { type: 'p', text: '두 생성기 모두 **시드**(숫자 하나)에서 판을 만들어요. 같은 시드면 언제나 같은 판이 나와요. 그래서 판을 저장해 두지 않아도 단계별로 하던 판을 다시 그릴 수 있어요.' },
          { type: 'h3', text: '라이트업' },
          { type: 'steps', items: [
            { title: '검은 칸', body: '판의 가운데를 중심으로 **점대칭인 쌍**으로 검은 칸을 찍어요. 손으로 만든 라이트업 판들이 대개 이런 모양이에요.' },
            { title: '전구 심기', body: '아직 어두운 흰 칸을 무작위 순서로 돌면서 전구를 놓아요. 판 전체가 밝아지면 멈춰요. 이게 정답이에요.' },
            { title: '모든 검은 칸에 숫자', body: '검은 칸마다 이웃한 전구 수를 적어요. 숫자가 다 있는 판은 거의 언제나 쉽게 풀려요.' },
            { title: '숫자 지우기', body: '숫자를 무작위 순서로 하나씩 지워 보고, **풀이기가 그 단계의 규칙 안에서 여전히 끝까지 풀면** 지운 채로 둬요. 못 풀면 되돌려요.' },
          ] },
          { type: 'h3', text: '카쿠로' },
          { type: 'steps', items: [
            { title: '검은 칸 무늬', body: '맨 윗줄과 맨 왼쪽 줄은 항상 검은 칸(첫 단서 자리)이고, 나머지는 **180° 돌려도 같은** 무늬로 찍어요. 흰 칸 줄(런)은 두 칸 이상이어야 하고, 단계마다 길이 상한이 있어요(입문 4칸, 보통 5칸, 어려움 6칸). 긴 런은 합을 만드는 방법이 너무 많아서예요. 흰 칸이 모두 하나로 이어져야 통과예요.' },
            { title: '숫자 채우기', body: '한 런 안에 같은 숫자가 두 번 나오지 않게 1–9를 채워요. 이때 런마다 **작은 숫자 쪽이나 큰 숫자 쪽으로 기울여요.** 작은 숫자만, 큰 숫자만 쓰는 런은 합을 만드는 방법이 적어서, 손으로 만든 판처럼 첫 발판이 돼요.' },
            { title: '합 적기', body: '각 런의 합을 그 앞 검은 칸에 적어요.' },
            { title: '막힌 칸 다시 뽑기', body: '풀이기가 끝까지 못 풀면, 못 정한 칸 하나와 같은 런의 칸 두 개를 다시 뽑고 합을 새로 적어요. **못 정한 칸이 늘지 않으면** 새 숫자를 받아들여요. 이걸 되풀이해서 풀이기가 끝까지 푸는 판만 내보내요.' },
          ] },
          { type: 'p', text: '라이트업은 "숫자를 지우며 어렵게", 카쿠로는 "숫자를 바꾸며 풀리게" 다듬는 셈이에요. 카쿠로는 칸마다 합이 걸려 있어서 숫자를 지울 수가 없거든요.' },
        ],
      },
      {
        id: 'checking',
        title: '두 풀이기가 같은 답을 내야 통과',
        lead: '"답이 하나뿐"이라는 말을 생성기 혼자 믿지 않게 했어요.',
        blocks: [
          { type: 'p', text: '생성기 안의 풀이기는 **사람처럼 푸는** 풀이기예요. 확실한 수만 두고, 하나하나가 규칙에서 바로 나와요. 그래서 이 풀이기가 판을 끝까지 풀었다면 다른 답은 있을 수 없어요. 모든 수가 강제였으니까요. 다만 그건 풀이기 코드에 실수가 없을 때 이야기예요. 그래서 판을 따로 확인하는 스크립트를 하나씩 붙였어요(`scripts/lightup/check.ts`, `scripts/kakuro/check.ts`).' },
          { type: 'list', items: [
            '**같은 시드, 같은 판.** 한 시드로 두 번 만들어 칸 하나까지 같은지 봐요.',
            '**탐색으로 답 세기.** 사람의 규칙과 상관없이, 칸 하나를 정해 두 갈래로 나누며 끝까지 찾아서 답을 두 개까지 세요. 정확히 하나여야 하고, 그 답이 생성기가 심은 답과 같아야 해요.',
            '**공유하는 코드가 없는 두 번째 검사.** 라이트업은 검사 스크립트 안에 규칙 검사를 따로 짰고, 5×5 작은 판에서는 전구를 놓는 **모든 경우**를 다 넣어 봐요. 카쿠로는 숫자 1–9를 칸마다 하나씩 넣어 보는 단순한 탐색을 따로 짜서, 그것도 답을 정확히 하나, 같은 답으로 찾아야 해요.',
            '**판의 표시.** 정답을 넣으면 빨간 칸이 하나도 없어야 하고, 카쿠로는 숫자 하나를 틀리게 바꾸면 그 런이 빨개져야 해요.',
          ] },
          { type: 'p', text: '단계마다 판 50개를 이렇게 확인해요. 12월 17일에 돌린 결과예요. 라이트업의 무작위 5×5 판 321개(답이 하나인 판 18개)에서도 두 방법의 답 개수가 모두 같았어요.' },
          { type: 'table', head: ['판', '검은 칸', '숫자', '만약에', 'ms'], rows: pick(LIGHTUP, 0), caption: '라이트업, 단계마다 50판. 검은 칸·숫자는 평균, 만약에는 평균(최소–최대), ms는 판 하나 만드는 시간의 중앙값.' },
          { type: 'table', head: ['판', '흰 칸', 'ms', '탐색 ms'], rows: pick(KAKURO, 0), caption: '카쿠로, 단계마다 50판. 흰 칸은 평균, ms는 판 하나 만드는 시간의 중앙값, 탐색 ms는 단순 탐색 시간의 평균. 판 크기는 단서 줄 포함.' },
          { type: 'p', text: '판은 브라우저에서 바로 만들어요. 가장 큰 판도 대개 0.1초 안이라, 새 판 버튼을 누르면 기다릴 틈 없이 나와요.' },
        ],
      },
      {
        id: 'what-if',
        title: '라이트업의 어려운 두 단계에는 "만약에"가 있어요',
        lead: '판을 키우기만 하면 길어질 뿐, 어려워지지는 않아요.',
        blocks: [
          { type: 'p', text: '라이트업 풀이기의 기본 규칙은 세 가지예요.' },
          { type: 'list', items: [
            '전구는 가로세로로 빛을 보내요. 그 빛이 닿는 칸에는 다른 전구가 올 수 없어요.',
            '숫자가 전구를 다 채웠으면 나머지 이웃은 빈칸이에요. 남은 빈 이웃이 필요한 수와 같으면 전부 전구예요.',
            '어두운 칸을 밝힐 수 있는 칸이 하나만 남았으면, 거기가 전구예요.',
          ] },
          { type: 'p', text: '이 세 가지로 막히면 **"만약에"**를 써요. 아직 모르는 칸 하나에 전구를 놓았다고 가정하고 기본 규칙만 돌려 봐요. 모순(전구끼리 마주 보거나, 숫자를 못 맞추거나, 밝힐 수 없는 칸이 생기거나)이 나면 그 칸은 빈칸이에요. 반대로 빈칸이라고 가정했을 때 모순이 나면 전구예요. 가정은 한 겹만 써요. 가정 안에서 또 가정하지는 않아요.' },
          { type: 'figure', node: whatIf('ko'), wide: true, caption: `실제 10×10 판(보통)이에요. 기본 규칙만으로 흰 칸 ${W.whites}개 가운데 ${W.settled}개를 정하고 멈췄어요. 점선 칸이 첫 "만약에"예요. ${probeKo}` },
          { type: 'p', text: '단계는 이 "만약에"를 **몇 번까지 허용하고, 최소 몇 번 필요하게 하는지**로 나눴어요.' },
          { type: 'figure', node: <CodeFigure file="src/lib/lightup.ts" code={LADDER_CODE} />, wide: true, caption: 'maxProbes는 "만약에"의 상한, minProbes는 하한, drop은 숫자를 지워 볼 확률이에요.' },
          { type: 'p', text: '크기만 키우면 14×14에서도 기본 규칙만으로 풀리는 판이 나올 수 있어요. 그런 판은 쉬운 판을 여러 번 푸는 것과 느낌이 비슷해요. 그래서 어려움 판은 **"만약에"를 적어도 두 번** 써야 풀리는 판만 남겨요. 보통은 두 번까지만 허용해서 가끔 한 번 막히는 정도, 쉬움은 기본 규칙만으로 풀려요. 판을 고를 때 숫자를 더 과감하게 지우는 것(drop)도 같은 방향이에요. 숫자가 적을수록 "만약에"가 필요한 자리가 생겨요.' },
          { type: 'callout', tone: 'note', title: '카쿠로는 "만약에" 없이 풀려요', text: '카쿠로 풀이기는 런마다 **합을 만들 수 있는 숫자 조합**을 따져서, 어떤 조합에도 안 쓰이는 숫자를 칸에서 지워요. 이 규칙이 꽤 강해서, 판을 다듬는 단계에서 "만약에" 없이 끝까지 풀리는 판만 남겨요. 그래서 카쿠로의 어려움은 판 크기와 긴 런(최대 6칸)에서 와요.' },
          { type: 'p', text: '카쿠로의 첫 발판은 **조합이 하나뿐인 합**이에요. 숫자를 한쪽으로 기울여 채우면 이런 런이 자주 생겨요.' },
          { type: 'list', items: onlyOne('ko') },
        ],
      },
      {
        id: 'controls',
        title: '휴대폰으로 풀기',
        blocks: [
          { type: 'h3', text: '라이트업: 탭 한 번에 한 단계' },
          { type: 'p', text: '흰 칸을 탭할 때마다 **전구 → 점(여기는 전구 없음) → 빈칸** 순서로 바뀌어요. 점은 정답에는 안 들어가는 메모예요. "여기는 전구가 아니다"를 표시해 두면 숫자 주변을 따지기 쉬워요.' },
          { type: 'figure', node: <CodeFigure file="src/components/logic/LightUpBoard.tsx" code={TAP_CODE} />, wide: true },
          { type: 'list', items: [
            '점이나 빈칸에서 시작해 끌면, 지나간 칸 중 시작 칸과 같았던 칸에 같은 표시를 칠해요. 점을 한 줄로 찍거나 지울 때 편해요. **전구는 끌어서 놓지 않아요.** 하나하나 신중히 놓으라는 뜻이에요.',
            '탭 한 번, 끌기 한 번이 되돌리기 한 번이에요.',
            '서로 비추는 전구는 찡그리고, 둘 사이의 빛이 빨개져요. 전구가 너무 많거나 남은 자리로는 모자란 숫자도 빨개지고, 딱 맞으면 노란 고리가 생겨요.',
            '0은 이웃 흰 칸이 모두 점이거나 밝혀졌을 때만 고리가 생겨요. 처음에는 새 판부터 0에 고리가 붙어 있어서, 출시 23분 뒤에 고쳤어요.',
            '375px 폭에서 단계 버튼과 규칙 버튼이 한 줄에 들어가도록 휴대폰에서는 버튼 글자를 "쉬움 · 보통 · 어려움"으로 줄였어요.',
          ] },
          { type: 'h3', text: '카쿠로: 숫자판과 메모' },
          { type: 'p', text: '카쿠로는 칸을 탭해서 고른 뒤, 판 아래 **1–9 숫자판**으로 넣어요. 고른 칸이 속한 가로 런과 세로 런의 단서가 밝아지고, 그 런에 이미 쓴 숫자는 숫자판에서 흐려져요.' },
          { type: 'list', items: [
            '**메모**를 켜면 숫자가 칸 안에 작은 후보로 들어가요(3×3 자리). 칸에 숫자를 확정하면, 같은 런의 메모에서 그 숫자가 저절로 지워져요.',
            '**조합** 버튼은 고른 칸의 두 런이 합을 만들 수 있는 숫자 조합을 보여 줘요. 이미 쓴 숫자와 안 맞는 조합은 빠져요.',
            '런 안에 같은 숫자가 두 번 있으면 빨개지고, 더는 합을 못 만드는 런(이미 너무 크거나, 남은 칸으로는 모자라거나)은 단서가 빨개져요.',
            '키보드도 돼요. 숫자, 화살표, Backspace, 메모는 M.',
            '다른 앱에 다녀오면 시계가 멈추고, 단계마다 하던 판이 기기에 저장돼서 다시 열면 이어서 풀 수 있어요.',
          ] },
          { type: 'callout', tone: 'note', title: '맵 뺏기도 열렸어요', text: '처음에는 연습 모드로만 열었어요. 맵 뺏기를 열려면 서버의 퍼즐 풀과 기록 테이블에 게임을 추가해야 해서, 바로 다음 작업으로 붙였어요. 지금은 두 퍼즐 모두 맵 뺏기와 랭킹, 1위 왕관이 있어요.' },
        ],
      },
      {
        id: 'try',
        title: '직접 해 보기',
        blocks: [
          { type: 'p', text: '라이트업은 쉬움 7×7부터, 카쿠로는 입문 6×6부터 시작해 보세요. 라이트업 어려움에서 막히면, 위 그림처럼 칸 하나를 골라 "여기가 비어 있다면?"을 끝까지 따라가 보세요.' },
          { type: 'figure', node: tryIt('ko'), wide: true },
        ],
      },
    ],
    sources: [
      '`src/lib/lightup.ts` — 규칙 풀이기(Rules, solve), 탐색(countSolutions), 생성기(generate, ladder)',
      '`src/lib/kakuro.ts` — 런 풀이기(reviseRun, solveLogic), 탐색(countSolutions), 무늬·채우기·다시 뽑기(pattern, fill, generate)',
      '`scripts/lightup/check.ts`, `scripts/kakuro/check.ts` — 단계마다 50판 검산, 2026-12-17 실행',
      '`src/components/logic/LightUpBoard.tsx`, `src/components/kakuro/KakuroBoard.tsx`, `KakuroGame.tsx` — 조작과 표시',
      '그림의 판: `scripts/devlog/lightup-whatif.mjs` (10×10, 시드 3)',
      '커밋 a432a7f0 (12/17 21:28 라이트업), c037bb67 (21:51 0의 고리·휴대폰 버튼), 340c89f7 (21:44 카쿠로), fca2e1d1 (21:59 단계마다 저장)',
    ],
  },
  en: {
    meta: {
      title: 'Making Light Up and Kakuro — one-answer boards, two solvers that must agree, and the "what if" step | Devlog',
      description: 'How Light Up (Akari) and Kakuro, added on 17 December, were built: generators that plant the answer and then take clues away, a check where a human-style solver and a separate search must count the same answers, why only the harder levels need "what if" steps, and the phone controls.',
      keywords: ['Light Up', 'Akari', 'Kakuro', 'puzzle generator', 'unique solution puzzle', 'making logic puzzles', 'devlog'],
    },
    title: 'Making Light Up and Kakuro',
    lead: 'Making a board with one answer is easy. Making it so you can trust there is only one is the work.',
    intro: [
      'On the evening of 17 December two logic puzzles arrived sixteen minutes apart: **Light Up** (Akari) at 21:28 and **Kakuro** at 21:44. Light Up has you place bulbs so the whole grid is lit and every numbered black cell has that many bulbs beside it; Kakuro is a crossword of sums.',
      'The rules have nothing in common, but the boards are made the same way: **plant the answer first, and only hand out a board a human-style solver can finish.** These notes cover the generators, the checks that let us trust them, why Light Up\'s two harder levels need a "what if", and the phone controls.',
    ],
    summary: 'Generators that plant the answer, two solvers that must agree (50 boards a level), Light Up\'s "what if", the bulb → dot → empty tap and the note-taking number pad.',
    sections: [
      {
        id: 'planted',
        title: 'Plant the answer first',
        lead: 'Instead of building a puzzle on an empty grid, we start from a solved grid and work backwards to the clues.',
        blocks: [
          { type: 'p', text: 'Both generators build a board from a **seed** (one number). The same seed always gives the same board, so a level\'s board can be drawn again without storing it.' },
          { type: 'h3', text: 'Light Up' },
          { type: 'steps', items: [
            { title: 'Black cells', body: 'Black cells go in **pairs mirrored through the centre**, the way most hand-made Light Up grids look.' },
            { title: 'Plant bulbs', body: 'Walk the white cells in random order and put a bulb on any that is still dark, until everything is lit. That is the answer.' },
            { title: 'Number every black cell', body: 'Each black cell gets the number of bulbs beside it. With every number showing, a board is nearly always easy.' },
            { title: 'Take numbers away', body: 'Remove numbers one at a time in random order. If **the solver still finishes the board within the level\'s rules**, the number stays gone; otherwise it goes back.' },
          ] },
          { type: 'h3', text: 'Kakuro' },
          { type: 'steps', items: [
            { title: 'The pattern', body: 'The top row and left column are always black (they hold the first clues); the rest is a pattern that **looks the same turned 180°**. Every run of white cells is at least two long, with a cap per level (4 on Starter, 5 on Medium, 6 on Hard), because long runs have too many ways to make their sum. All white cells must join up.' },
            { title: 'Fill the digits', body: 'Fill 1–9 with no digit twice in a run, **leaning each run toward small or big digits**. A run of only small or only big digits has few ways to make its sum, which gives the first foothold, as on hand-made boards.' },
            { title: 'Write the sums', body: 'Each run\'s sum goes in the black cell before it.' },
            { title: 'Redraw the stuck cells', body: 'If the solver cannot finish, redraw one cell it could not settle plus two cells from the same runs, and recompute the clues. Keep the change if **no more cells are left open than before**. Repeat until the solver finishes.' },
          ] },
          { type: 'p', text: 'So Light Up is tuned by taking clues away to make it harder, and Kakuro by changing digits to make it solvable. In Kakuro every cell sits under a sum, so there is no clue you can simply remove.' },
        ],
      },
      {
        id: 'checking',
        title: 'Two solvers must agree',
        lead: 'We did not let the generator be the only judge of "one answer".',
        blocks: [
          { type: 'p', text: 'The solver inside each generator solves **like a person**: it only makes sure moves, each straight from a rule. If it finishes a board, no other answer can exist, because every move was forced. That holds only if the solver has no bugs, so each puzzle got a separate checking script (`scripts/lightup/check.ts`, `scripts/kakuro/check.ts`).' },
          { type: 'list', items: [
            '**Same seed, same board.** Build each seed twice and compare cell by cell.',
            '**Count answers by search.** Ignoring the human rules, branch on a cell both ways and search to the end, counting up to two answers. There must be exactly one, and it must be the answer the generator planted.',
            '**A second check that shares no code.** For Light Up the script has its own rule check, and on small 5×5 boards it tries **every** way of placing bulbs. For Kakuro it has a plain search that tries 1–9 cell by cell; it too must find exactly one answer, the same one.',
            '**What the board shows.** The answer must show no red, and in Kakuro one wrong digit must turn its run red.',
          ] },
          { type: 'p', text: 'Every level is checked on 50 boards. These are the results from 17 December. On 321 random 5×5 Light Up boards (18 with one answer) the two ways of counting agreed every time as well.' },
          { type: 'table', head: ['Board', 'Black', 'Numbers', 'What-ifs', 'ms'], rows: pick(LIGHTUP, 1), caption: 'Light Up, 50 boards a level. Black cells and numbers: mean. What-ifs: mean (min–max). ms: median time to make one board.' },
          { type: 'table', head: ['Board', 'White', 'ms', 'Search ms'], rows: pick(KAKURO, 1), caption: 'Kakuro, 50 boards a level. White cells: mean. ms: median time to make one board. Search ms: mean time of the plain search. The size counts the clue row and column.' },
          { type: 'p', text: 'Boards are made right in the browser. Even the largest usually takes under a tenth of a second, so a new board appears the moment you ask for one.' },
        ],
      },
      {
        id: 'what-if',
        title: 'Light Up\'s two harder levels have a "what if"',
        lead: 'Making the board bigger only makes it longer, not harder.',
        blocks: [
          { type: 'p', text: 'The Light Up solver has three plain rules.' },
          { type: 'list', items: [
            'A bulb shines along its row and column; no other bulb can go where its light reaches.',
            'A number with all its bulbs has empty neighbours otherwise; a number with exactly as many free neighbours as it still needs has bulbs on all of them.',
            'A dark cell that only one cell can still light: a bulb goes there.',
          ] },
          { type: 'p', text: 'When those stall, it uses a **"what if"**: suppose an undecided cell holds a bulb and run only the plain rules. If that leads to a contradiction (two bulbs facing, a number that cannot be met, a cell nothing can light), the cell is empty. If supposing it empty leads to one, it is a bulb. One level of supposing only, never a what-if inside a what-if.' },
          { type: 'figure', node: whatIf('en'), wide: true, caption: `A real 10×10 (Medium) board. The plain rules settle ${W.settled} of its ${W.whites} white cells and stop. The dashed cell is the first what-if. ${probeEn}` },
          { type: 'p', text: 'The levels are set by **how many what-ifs are allowed, and how many a board must need**.' },
          { type: 'figure', node: <CodeFigure file="src/lib/lightup.ts" code={LADDER_CODE} />, wide: true, caption: 'maxProbes caps the what-ifs, minProbes sets a floor, and drop is how often a number is offered for removal.' },
          { type: 'p', text: 'With size alone, a 14×14 board can still fall to the plain rules, and that feels like solving several easy boards in a row. So a Hard board is kept only if it needs **at least two what-ifs**; Medium allows up to two, so it stalls once in a while; Easy solves on the plain rules. Removing numbers more boldly (drop) pushes the same way: fewer numbers leave more places where a what-if is needed.' },
          { type: 'callout', tone: 'note', title: 'Kakuro needs no what-if', text: 'The Kakuro solver looks at **the sets of digits that can make each run\'s sum** and removes from a cell every digit no set uses there. That rule is strong enough that the generator keeps only boards it finishes without guessing. Kakuro\'s difficulty comes from the size and the long runs (up to six cells).' },
          { type: 'p', text: 'Kakuro\'s first footholds are **sums with only one set of digits**. Leaning a run toward small or big digits makes them common.' },
          { type: 'list', items: onlyOne('en') },
        ],
      },
      {
        id: 'controls',
        title: 'Solving on a phone',
        blocks: [
          { type: 'h3', text: 'Light Up: one tap, one step' },
          { type: 'p', text: 'Each tap on a white cell goes **bulb → dot (no bulb here) → empty**. The dot is a note that is not part of the answer; marking "not a bulb" makes the cells around a number easier to reason about.' },
          { type: 'figure', node: <CodeFigure file="src/components/logic/LightUpBoard.tsx" code={TAP_CODE_EN} />, wide: true },
          { type: 'list', items: [
            'Start on a dot or an empty cell and drag: every cell you pass that was like the first one gets the same mark, handy for a row of dots or clearing them. **Bulbs are never dragged**; each one is placed on purpose.',
            'One tap or one drag is one undo step.',
            'Bulbs that shine on each other frown and the light between them turns red. A number with too many bulbs, or too little room left, turns red; one with exactly its bulbs gets a lamp ring.',
            'A 0 gets its ring only once each white neighbour is a dot or lit. At launch every 0 had a ring on a fresh board; that was fixed 23 minutes later.',
            'On phones the level buttons read just "Easy · Medium · Hard", so they and the rules button fit one row at 375 px.',
          ] },
          { type: 'h3', text: 'Kakuro: a number pad with notes' },
          { type: 'p', text: 'Tap a cell to select it, then use the **1–9 pad** under the grid. The clues of the cell\'s across and down runs light up, and digits already used in those runs fade on the pad.' },
          { type: 'list', items: [
            'With **Notes** on, digits go into the cell as small candidates (a 3×3 layout). Placing a digit clears it from the notes of both its runs.',
            'The **Combos** button shows the digit sets that can still make the selected cell\'s two sums, leaving out those that clash with digits already placed.',
            'A digit repeated in a run turns red, and so does the clue of a run that can no longer make its sum (too big already, or too small for the cells left).',
            'The keyboard works too: digits, arrows, Backspace, and M for notes.',
            'The clock stops while you are in another app, and each level\'s board in progress is kept on your device, so you can pick it up again.',
          ] },
          { type: 'callout', tone: 'note', title: 'The map challenge followed', text: 'Both puzzles first opened in practice mode only. A map challenge needs the game added to the server\'s puzzle pool and record tables, so that came right after. Both now have the map challenge, rankings and the #1 crown.' },
        ],
      },
      {
        id: 'try',
        title: 'Try it',
        blocks: [
          { type: 'p', text: 'Start Light Up on Easy 7×7 and Kakuro on Starter 6×6. When a Hard Light Up board stalls, pick one cell and follow "what if this stays empty?" all the way, as in the figure above.' },
          { type: 'figure', node: tryIt('en'), wide: true },
        ],
      },
    ],
    sources: [
      '`src/lib/lightup.ts` — the rule solver (Rules, solve), the search (countSolutions), the generator (generate, ladder)',
      '`src/lib/kakuro.ts` — the run solver (reviseRun, solveLogic), the search (countSolutions), pattern, fill and redraw (pattern, fill, generate)',
      '`scripts/lightup/check.ts`, `scripts/kakuro/check.ts` — 50 boards a level, run 2026-12-17',
      '`src/components/logic/LightUpBoard.tsx`, `src/components/kakuro/KakuroBoard.tsx`, `KakuroGame.tsx` — controls and feedback',
      'The board in the figure: `scripts/devlog/lightup-whatif.mjs` (10×10, seed 3)',
      'Commits a432a7f0 (12/17 21:28 Light Up), c037bb67 (21:51 the 0 ring, phone buttons), 340c89f7 (21:44 Kakuro), fca2e1d1 (21:59 one saved board per level)',
    ],
  },
};

export default article;
