// 크로프키 스도쿠 — white dot = consecutive, black dot = double, no dot = neither (all dots shown).
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { EXAMPLES } from '../data/puzzles';
import { OUR_SCRIPTS, UPDATED, draw, frag } from '../figs';

const G = STATS.variantGivens.kropki;
const D = STATS.dots;
const dots = EXAMPLES.kropki.fig.dots ?? [];
const white = dots.filter((d) => d.color === 'w').length;
// Black dots: only 1–2, 2–4, 3–6, 4–8. So 5, 7 and 9 never touch a black dot.
const black = frag(1, 9, '. . . . . . . . .', { dots: [{ a: 1, b: 2, color: 'b' }], highlight: [1, 2], notes: [{ cell: 1, text: '1 2 3 4 6 8' }, { cell: 2, text: '1 2 3 4 6 8' }] });
// A black-dot chain of three cells in a row: a–b–c with b double or half of both neighbours → the chain is 1-2-4 or 2-4-8 (b is 2 or 4).
const chain = frag(1, 9, '. . . . . . . . .', { dots: [{ a: 3, b: 4, color: 'b' }, { a: 4, b: 5, color: 'b' }], highlight: [3, 4, 5], notes: [{ cell: 3, text: '1 2 4 8' }, { cell: 4, text: '2 4' }, { cell: 5, text: '1 2 4 8' }] });

const kropki: LabVariant = {
  slug: 'kropki',
  family: 'relation',
  updated: UPDATED,
  example: 'kropki',
  step: 13,
  effort: 4,
  related: ['consecutive', 'greater-than', 'killer'],
  ko: {
    meta: {
      title: '크로프키 스도쿠 — 흰 점·검은 점 규칙, 예제, 숫자 없이도 풀리는 이유 | 스도쿠 연구소',
      description: '흰 점은 1 차이, 검은 점은 두 배를 뜻하는 크로프키 스도쿠. 직접 만든 예제와 함께 검은 점에 올 수 있는 숫자, 검은 점 사슬, 점이 없는 경계를 쓰는 법을 설명하고, 무작위 최소 퍼즐 대부분이 숫자 0개로 풀린 데이터를 정리했어요.',
      keywords: ['크로프키 스도쿠', 'kropki sudoku', '점 스도쿠', 'dots sudoku', '흰 점 검은 점 스도쿠', '스도쿠 변형'],
    },
    name: '크로프키 스도쿠',
    title: '크로프키 스도쿠',
    lead: '흰 점은 1 차이, 검은 점은 두 배. 점만으로 판 전체가 정해지기도 해요.',
    summary: '흰 점 = 1 차이, 검은 점 = 두 배, 점 없음 = 둘 다 아님. 대부분 숫자 없이 풀려요.',
    adds: '흰 점 1 차이 · 검은 점 두 배 (모두 표시)',
    grid: '9×9',
    intro: [
      '크로프키 스도쿠는 이웃한 두 칸의 경계에 점을 찍은 변형이에요. **흰 점**은 두 숫자가 1 차이(예: 6과 7), **검은 점**은 한 숫자가 다른 숫자의 두 배(예: 3과 6)라는 뜻이에요. 이 연구소의 예제는 해당하는 경계를 **모두** 표시해서, 점이 없는 경계의 두 숫자는 1 차이도 두 배도 아니에요.',
      '1과 2는 1 차이이면서 두 배이기도 해서 흰 점과 검은 점 어느 쪽이든 될 수 있어요. 이 예제에서는 1–2 경계를 검은 점으로 그렸어요. "kropki"는 폴란드어로 "점들"이라는 뜻이에요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '흰 점으로 이어진 두 칸은 1 차이예요.',
      '검은 점으로 이어진 두 칸은 한쪽이 다른 쪽의 두 배예요. 1과 2 사이는 이 예제에서 검은 점으로 표시해요.',
      '점이 없는 경계의 두 칸은 1 차이도 아니고 두 배도 아니에요.',
    ],
    exampleNote: `예제에는 점이 ${dots.length}개(흰 점 ${white}개, 검은 점 ${dots.length - white}개) 있고, 처음 주어진 숫자는 2개뿐이에요. 검은 점부터 후보를 적어 보세요.`,
    sections: [
      {
        id: 'black', title: '변형만의 기술 1: 검은 점에 올 수 있는 숫자',
        blocks: [
          { type: 'p', text: '1~9에서 한쪽이 다른 쪽의 두 배인 짝은 **1–2, 2–4, 3–6, 4–8** 네 쌍뿐이에요. 그래서 검은 점이 닿은 칸에는 1·2·3·4·6·8만 올 수 있고, **5·7·9는 검은 점에 절대 닿지 않아요.** 판에서 5·7·9가 들어갈 자리를 찾을 때 검은 점이 닿은 칸은 모두 빼고 시작하면 돼요.' },
          { type: 'figure', node: draw(black, '검은 점 양쪽에는 1·2·3·4·6·8만', 420), caption: '노란 칸: 검은 점으로 이어진 두 칸. 3이면 짝은 6, 8이면 짝은 4로 정해져요.' },
          { type: 'h3', text: '검은 점 사슬' },
          { type: 'p', text: '한 행에서 세 칸이 검은 점 두 개로 이어져 있으면, 가운데 칸은 양옆 모두와 두 배 관계이고 양옆은 서로 달라요. 가능한 사슬은 **1–2–4**와 **2–4–8**(그리고 뒤집은 것)뿐이에요. 3–6은 더 이어질 짝이 없거든요(6의 두 배 12, 3의 절반 1.5). 그래서 가운데는 2 아니면 4, 양 끝은 1·2·4·8 중 하나예요.' },
          { type: 'figure', node: draw(chain, '검은 점 사슬: 가운데는 2 또는 4', 420), caption: '세 칸짜리 검은 점 사슬은 1–2–4나 2–4–8. 3·6은 사슬에 들어갈 수 없어요.' },
        ],
      },
      {
        id: 'white', title: '변형만의 기술 2: 흰 점과 점 없는 경계',
        blocks: [
          { type: 'list', items: [
            '**흰 점 사슬**: 같은 행에서 흰 점으로 이어진 칸 k개는 서로 다른 숫자이고 이웃끼리 1 차이예요. 세 칸이면 가운데가 양옆 사이의 숫자예요(예: 4–5–6에서 5).',
            '**점 없는 경계**: 숫자 하나가 정해지면 점 없는 이웃에서 1 차이인 숫자와 두 배·절반인 숫자를 지울 수 있어요. 4 옆이라면 3·5·2·8이 지워져요. 연속 스도쿠보다 지울 수 있는 숫자가 많아요.',
            '**1 주변**: 1은 2와만 점으로 이어질 수 있어요(1–2는 이 예제에서 검은 점). 그러니 흰 점이 닿은 칸은 1이 아니에요.',
          ] },
        ],
      },
      {
        id: 'data', title: '숫자 0개로도 풀리는 퍼즐',
        blocks: [
          { type: 'p', text: `점을 모두 그린 무작위 퍼즐에서 숫자를 지워 최소 퍼즐 ${G.samples}개를 만들었더니, **${G.zero}개가 숫자 0개**로 답이 하나였어요(나머지 하나도 숫자 ${G.max}개). 같은 "모두 표시" 방식인 [연속 스도쿠](/lab/sudoku/consecutive)가 늘 숫자를 하나 이상 남긴 것과 대조적이에요.` },
          { type: 'p', text: '차이는 대칭에 있어요. 모든 숫자 d를 10−d로 바꾸면 "1 차이"는 그대로지만 "두 배"는 깨져요(3–6은 7–4가 되는데 7은 4의 두 배가 아니에요). 그래서 연속 스도쿠에는 늘 짝이 되는 두 번째 답이 있지만, 크로프키에서는 검은 점이 그 대칭을 깨 줘서 점만으로도 답이 하나로 정해질 수 있어요.' },
          { type: 'table', caption: `무작위 완성 판 ${D.grids.toLocaleString()}개의 점 개수 평균 (이웃 경계 ${D.pairs}개 중)`, head: ['종류', '판당 평균'], rows: [
            ['흰 점 (1 차이, 1–2 제외)', String(D.white)],
            ['검은 점 (두 배, 1–2 포함)', String(D.black)],
            ['그중 1–2 경계', String(D.oneTwo)],
            ['점 없음', String(Math.round((D.pairs - D.white - D.black) * 10) / 10)],
          ] },
          { type: 'p', text: `한 판에 점이 평균 ${Math.round((D.white + D.black) * 10) / 10}개쯤이고, 경계의 약 ${Math.round(((D.pairs - D.white - D.black) / D.pairs) * 100)}%는 점이 없어요. 점이 없는 경계가 다수라는 것, 그리고 그것도 단서라는 것이 크로프키를 푸는 핵심이에요.` },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '숫자 없이 시작하는 퍼즐이 많아서 첫 수를 찾는 게 가장 어려워요. 검은 점이 여러 개 몰린 곳, 특히 사슬에서 시작하세요.',
            '1–2 경계의 표시 방식(흰 점인지 검은 점인지)은 퍼즐마다 달라요. 규칙 설명을 꼭 확인하세요.',
            '점을 일부만 표시하는 크로프키도 있어요. 그 경우 점 없는 경계는 아무 정보도 주지 않으니 기술 2를 쓰면 안 돼요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Wiktionary — kropka (폴란드어 "점")', url: 'https://en.wiktionary.org/wiki/kropka', note: 'kropki는 그 복수형' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Kropki sudoku — white and black dot rules, an example, and why no digits are needed',
      description: 'In kropki sudoku a white dot means "differ by 1" and a black dot "one is double the other". With an original example: which digits can touch a black dot, black-dot chains, using the borders without dots, and data showing most random minimal puzzles need zero digits.',
      keywords: ['kropki sudoku', 'dots sudoku', 'kropki sudoku rules', 'white and black dots sudoku', 'sudoku variants'],
    },
    name: 'Kropki sudoku',
    title: 'Kropki sudoku',
    lead: 'White dot: differ by 1. Black dot: double. Sometimes the dots alone fix the whole board.',
    summary: 'White = differ by 1, black = double, none = neither. Usually solvable with no digits.',
    adds: 'White dot ±1 · black dot ×2 (all marked)',
    grid: '9×9',
    intro: [
      'Kropki sudoku puts dots on the border between neighbouring cells. A **white dot** means the two digits differ by 1 (say 6 and 7); a **black dot** means one is double the other (say 3 and 6). In this lab’s example **every** qualifying border is marked, so two digits with no dot between them neither differ by 1 nor double.',
      '1 and 2 differ by 1 and are also double, so their border could carry either colour; in this example it is drawn black. "Kropki" is Polish for "dots".',
    ],
    rules: [
      'All the classic rules apply.',
      'Two cells joined by a white dot differ by 1.',
      'Two cells joined by a black dot: one is double the other. In this example 1–2 is drawn black.',
      'Two cells with no dot between them neither differ by 1 nor double.',
    ],
    exampleNote: `The example has ${dots.length} dots (${white} white, ${dots.length - white} black) and only 2 given digits. Start by writing candidates on the black dots.`,
    sections: [
      {
        id: 'black', title: 'Technique 1: what can touch a black dot',
        blocks: [
          { type: 'p', text: 'Among 1–9 the only double pairs are **1–2, 2–4, 3–6 and 4–8**. So a cell touching a black dot holds 1, 2, 3, 4, 6 or 8, and **5, 7 and 9 never touch a black dot.** When looking for where 5, 7 or 9 go, rule out every cell a black dot touches.' },
          { type: 'figure', node: draw(black, 'Either side of a black dot: 1, 2, 3, 4, 6 or 8', 420), caption: 'Yellow: two cells joined by a black dot. A 3 forces a 6 next to it, an 8 forces a 4.' },
          { type: 'h3', text: 'Black-dot chains' },
          { type: 'p', text: 'If three cells in a row are joined by two black dots, the middle one is double or half of both neighbours, and the neighbours differ. The only chains are **1–2–4** and **2–4–8** (and their reverses): 3–6 cannot extend (double 6 is 12, half 3 is 1.5). So the middle is 2 or 4 and the ends are among 1, 2, 4, 8.' },
          { type: 'figure', node: draw(chain, 'A black-dot chain: the middle is 2 or 4', 420), caption: 'A three-cell black chain is 1–2–4 or 2–4–8. 3 and 6 cannot be in one.' },
        ],
      },
      {
        id: 'white', title: 'Technique 2: white dots and empty borders',
        blocks: [
          { type: 'list', items: [
            '**White chains**: k cells in a row joined by white dots are all different and neighbours differ by 1. With three cells the middle lies between the other two (in 4–5–6, the 5).',
            '**Borders with no dot**: once a digit is placed, remove from each dot-less neighbour the digits 1 away and the doubles and halves. Next to a 4 that removes 3, 5, 2 and 8: more than in consecutive sudoku.',
            '**Around 1**: a 1 can only be joined by a dot to a 2 (and 1–2 is black here). So a cell touching a white dot is not 1.',
          ] },
        ],
      },
      {
        id: 'data', title: 'Puzzles with zero digits',
        blocks: [
          { type: 'p', text: `With every dot drawn, we reduced ${G.samples} random puzzles to minimal ones: **${G.zero} needed zero digits** (the other one kept ${G.max}). Compare [consecutive sudoku](/lab/sudoku/consecutive), which also marks everything yet always kept at least one digit.` },
          { type: 'p', text: 'The difference is symmetry. Replacing every digit d with 10−d keeps "differ by 1" but breaks "double" (3–6 becomes 7–4, and 7 is not double 4). Consecutive sudoku always has a mirrored second answer; in kropki the black dots break that symmetry, so the dots alone can pin down a unique answer.' },
          { type: 'table', caption: `Average dots per random completed board, over ${D.grids.toLocaleString()} boards (out of ${D.pairs} neighbouring borders)`, head: ['Kind', 'Per board'], rows: [
            ['White (differ by 1, excluding 1–2)', String(D.white)],
            ['Black (double, including 1–2)', String(D.black)],
            ['of which 1–2 borders', String(D.oneTwo)],
            ['No dot', String(Math.round((D.pairs - D.white - D.black) * 10) / 10)],
          ] },
          { type: 'p', text: `A board has about ${Math.round((D.white + D.black) * 10) / 10} dots, and about ${Math.round(((D.pairs - D.white - D.black) / D.pairs) * 100)}% of borders have none. That empty borders are the majority, and that they are clues too, is the key to kropki.` },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'Many puzzles start with no digits, so finding the first move is the hardest part. Start where black dots cluster, especially chains.',
            'How the 1–2 border is drawn (white or black) varies between puzzles. Always check the rules.',
            'Some kropki puzzles show only some dots. Then a border with no dot tells you nothing, and technique 2 does not apply.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Wiktionary — kropka (Polish "dot")', url: 'https://en.wiktionary.org/wiki/kropka', note: 'kropki is its plural' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default kropki;
