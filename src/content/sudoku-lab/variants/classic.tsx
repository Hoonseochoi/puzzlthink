// 클래식 9×9 스도쿠 — the base game, with the technique data of 1,000 generated puzzles (scripts/sudoku-lab/stats.ts).
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith } from '../figs';

const S = STATS.classic;
const pct = (n: number) => `${Math.round((n / S.puzzles) * 1000) / 10}%`;
const TECH = {
  ko: ['후보가 하나뿐인 칸 (네이키드 싱글)', '자리가 하나뿐인 숫자 (히든 싱글)', '박스-줄 지우기', '짝 (페어)', '세 쌍 (트리플)', 'X-윙', '그보다 어려운 기술'],
  en: ['Naked single', 'Hidden single', 'Locked candidates', 'Pairs', 'Triples', 'X-wing', 'Something harder'],
};
const techRows = (loc: 'ko' | 'en') => TECH[loc].map((name, i) => [name, `${S.hardest[i]} (${pct(S.hardest[i])})`, i < 6 ? `${S.used[i]} (${pct(S.used[i])})` : '—', S.meanCluesByLevel[i] === null ? '—' : String(S.meanCluesByLevel[i])]);
const byClues = S.byClues.map((row) => {
  const total = (row.levels as readonly number[]).reduce((s, x) => s + x, 0);
  const easy = row.levels[0] + row.levels[1];
  const hard = row.levels[6];
  return { clues: row.clues, total, easy: Math.round((easy / total) * 100), hard: Math.round((hard / total) * 100) };
}).filter((r) => r.total >= 10);

const ROW3 = Array.from({ length: 9 }, (_, c) => at(3, c + 1));
const COL2 = Array.from({ length: 9 }, (_, r) => at(r + 1, 2));
const BOX5 = [4, 5, 6].flatMap((r) => [4, 5, 6].map((c) => at(r, c)));
const step1 = exampleWith('classic', { highlight: [...new Set([...ROW3, ...COL2])], placed: [{ cell: at(3, 2), digit: 6 }] });
const step2 = exampleWith('classic', {
  highlight: BOX5, highlight2: [at(4, 1), at(5, 9), at(3, 6)],
  placed: [{ cell: at(3, 2), digit: 6 }, { cell: at(3, 7), digit: 1 }, { cell: at(3, 6), digit: 5 }, { cell: at(6, 5), digit: 5 }],
});

const classic: LabVariant = {
  slug: 'classic',
  family: 'classic',
  updated: UPDATED,
  example: 'classic',
  step: 2,
  effort: 2,
  related: ['mini', 'x-sudoku', 'killer'],
  ko: {
    meta: {
      title: '클래식 스도쿠 — 규칙, 풀이 순서, 퍼즐 1,000개로 본 난이도와 단서 수 | 스도쿠 연구소',
      description: '9×9 스도쿠의 규칙과 첫 수를 찾는 두 가지 방법을 예제로 보여 주고, 직접 만든 퍼즐 1,000개를 사람의 기술 순서로 풀어 어떤 기술이 얼마나 필요한지, 단서 수가 난이도를 얼마나 설명하는지 셌어요.',
      keywords: ['스도쿠', '스도쿠 규칙', '스도쿠 푸는 법', '스도쿠 난이도', '스도쿠 단서 개수', '스도쿠 17개', '스도쿠 기술', '히든 싱글', 'X-윙'],
    },
    name: '클래식 스도쿠',
    title: '클래식 9×9 스도쿠',
    lead: '모든 변형의 출발점. 단서가 적다고 어려운 게 아니라는 것을 퍼즐 1,000개로 확인했어요.',
    summary: '행·열·박스에 1~9 한 번씩. 퍼즐 1,000개를 풀어 기술별 빈도와 단서 수의 관계를 셌어요.',
    adds: '없음 (행·열·3×3 박스)',
    grid: '9×9',
    intro: [
      '스도쿠는 9×9 칸을 1부터 9까지의 숫자로 채우는 퍼즐이에요. 규칙은 단 하나, 같은 행·같은 열·같은 3×3 박스 안에 같은 숫자가 두 번 들어가면 안 된다는 것뿐이에요. 칸이 81개이고 묶음이 27개(행 9, 열 9, 박스 9)라서, 한 칸은 늘 묶음 세 개에 동시에 속해요.',
      '이 페이지에서는 첫 수를 찾는 두 가지 방법을 예제로 보여 주고, 우리가 만든 퍼즐 1,000개를 사람이 배우는 순서대로 풀게 해서 실제로 어떤 기술이 얼마나 필요했는지 정리했어요. 결과는 조금 의외예요. 처음 주어진 숫자가 적다고 해서 퍼즐이 어려워지지는 않았어요.',
    ],
    rules: [
      '9×9 격자의 빈칸에 1부터 9까지의 숫자를 하나씩 써넣어요.',
      '각 **행**(가로줄)에는 1~9가 한 번씩 들어가요.',
      '각 **열**(세로줄)에도 1~9가 한 번씩 들어가요.',
      '굵은 선으로 나뉜 각 **3×3 박스**에도 1~9가 한 번씩 들어가요.',
      '잘 만든 퍼즐은 답이 하나뿐이에요. 그래서 찍지 않고 논리만으로 끝까지 풀 수 있어요.',
    ],
    exampleNote: '이 예제는 처음 주어진 숫자가 26개예요. 우리 분석기로는 후보가 하나뿐인 칸과 자리가 하나뿐인 숫자, 두 가지 기술만으로 끝까지 풀렸어요. 아래 "첫 두 수"를 따라가 보세요.',
    sections: [
      {
        id: 'first-moves', title: '첫 두 수 따라 하기',
        lead: '스도쿠의 거의 모든 진행은 두 가지 질문에서 나와요. "이 칸에는 무엇이 올 수 있지?" 그리고 "이 숫자는 이 묶음 어디에 올 수 있지?"',
        blocks: [
          { type: 'h3', text: '1. 칸에서 출발: 3행 2열 = 6' },
          { type: 'p', text: '3행에는 4·2·3·9·7·8이 이미 있어서 빠진 숫자는 **1·5·6**뿐이에요. 그중 1과 5는 2열(1행부터 7·5·9·1…)에 이미 있어요. 3행 2열에 남는 후보는 6 하나라서 6이 들어가요. 이렇게 **후보가 하나뿐인 칸**을 네이키드 싱글이라고 불러요. 이어서 3행에 남은 1과 5는 7열에 5가 있으므로 3행 7열 = 1, 3행 6열 = 5로 정해져요.' },
          { type: 'figure', node: draw(step1, '3행과 2열을 보면 3행 2열에는 6만 남아요'), caption: '노란 칸: 3행과 2열. 파란 숫자: 이번에 놓은 6.' },
          { type: 'h3', text: '2. 숫자에서 출발: 6행 5열 = 5' },
          { type: 'p', text: '이번에는 가운데 박스에 5가 어디 들어갈지 찾아요. 4행에는 4행 1열에, 5행에는 5행 9열에 5가 있으니 이 박스의 4·5행에는 5가 못 와요. 남는 6행의 빈칸은 5열과 6열인데, 6열에는 방금 놓은 3행 6열의 5가 있어요. 그래서 5는 6행 5열에만 들어갈 수 있어요. 이것이 **자리가 하나뿐인 숫자**, 히든 싱글이에요.' },
          { type: 'figure', node: draw(step2, '가운데 박스에서 5가 갈 수 있는 자리는 6행 5열 하나'), caption: '노란 칸: 가운데 박스. 붉은 칸: 박스 안 자리를 막는 5들.' },
          { type: 'callout', tone: 'tip', title: '어느 쪽부터 볼까', text: '초반에는 숫자 쪽(히든 싱글)이 훨씬 잘 보여요. 많이 나온 숫자를 골라 박스마다 훑는 "십자 교차"가 가장 빠른 출발이에요. 후반으로 갈수록 빈칸이 줄어 칸 쪽(네이키드 싱글)이 쉬워져요.' },
        ],
      },
      {
        id: 'data', title: '퍼즐 1,000개를 풀어 보니',
        lead: `무작위 완성 격자 ${S.puzzles.toLocaleString()}개에서 답이 하나로 유지되는 한 숫자를 지워, 더 지울 수 없는 "최소 퍼즐"을 만들었어요. 그리고 각 퍼즐을 가장 쉬운 기술부터 써서 풀게 하고, 필요했던 가장 어려운 기술을 기록했어요.`,
        blocks: [
          { type: 'table', caption: `최소 퍼즐 ${S.puzzles.toLocaleString()}개 (scripts/sudoku-lab/stats.ts, 시드 9001)`, head: ['기술', '가장 어려운 기술이었던 퍼즐', '한 번 이상 쓴 퍼즐', '평균 단서 수'], rows: techRows('ko') },
          { type: 'p', text: `**${pct(S.hardest[0] + S.hardest[1])}**는 싱글 두 가지만으로 풀렸고, 박스-줄 지우기까지 더하면 ${pct(S.hardest[0] + S.hardest[1] + S.hardest[2])}예요. 반면 **${pct(S.hardest[6])}**는 X-윙까지 써도 막혔어요. 이런 퍼즐에는 스워드피시, XY-윙, 체인처럼 여러 칸의 관계를 길게 따지는 기술이 필요해요. 무작위로 만든 최소 퍼즐이 "쉬움"과 "아주 어려움"으로 갈리고 중간이 얇다는 점이 눈에 띄어요.` },
          { type: 'callout', tone: 'note', title: '네이키드 싱글이 가장 어려운 기술이었던 퍼즐이 적은 이유', text: `가장 쉬운 기술만으로 끝까지 가려면 처음부터 후보가 하나뿐인 칸이 계속 이어져야 해요. 최소 퍼즐은 숫자가 적어서 그런 칸이 드물고, 대부분 중간에 한 번 이상 히든 싱글이 필요했어요(${S.hardest[0]}개만 예외).` },
        ],
      },
      {
        id: 'clues', title: '단서 수는 난이도를 거의 말해 주지 않아요',
        lead: `우리 최소 퍼즐의 단서는 ${S.clues.min}~${S.clues.max}개(평균 ${S.clues.mean}개)였어요. 단서 수별로 쉬운 퍼즐(싱글만으로 풀림)과 어려운 퍼즐(X-윙으로도 막힘)의 비율을 나눠 봤어요.`,
        blocks: [
          { type: 'table', caption: '단서 수별 비율 (퍼즐이 10개 이상인 단서 수만)', head: ['단서 수', '퍼즐 수', '싱글만으로 풀림', 'X-윙으로도 막힘'], rows: byClues.map((r) => [String(r.clues), String(r.total), `${r.easy}%`, `${r.hard}%`]) },
          { type: 'p', text: '단서가 하나 줄 때마다 어려운 퍼즐 비율이 조금씩 오르긴 하지만, 어느 단서 수에서도 쉬운 퍼즐과 어려운 퍼즐이 함께 나와요. 숫자가 몇 개 주어졌는지보다 **어디에 놓였는지**가 훨씬 중요하다는 뜻이에요. 그래서 좋은 스도쿠 앱이나 책은 단서 수가 아니라 풀이에 필요한 기술로 난이도를 매겨요.' },
        ],
      },
      {
        id: 'facts', title: '알아 두면 좋은 사실',
        blocks: [
          { type: 'list', items: [
            '**최소 단서는 17개**: 답이 하나인 9×9 스도쿠는 단서가 적어도 17개 필요해요. 16개로는 불가능하다는 것이 2012년 컴퓨터 전수 탐색으로 증명됐어요(McGuire 외). 우리 무작위 최소 퍼즐이 22개 아래로 내려가지 않은 것도 17개짜리 퍼즐이 극히 드물기 때문이에요.',
            '**완성된 격자의 수**: 6,670,903,752,021,072,936,960개(약 6.67×10²¹)예요. 회전·뒤집기·숫자 바꾸기 등으로 같아지는 것을 하나로 치면 5,472,730,538개로 줄어요(Felgenhauer·Jarvis 2006, Russell·Jarvis 2006).',
            '**이름과 역사**: 이 퍼즐은 1979년 미국 Dell 퍼즐 잡지에 "Number Place"라는 이름으로 실렸고, 1980년대 일본 퍼즐 회사 니콜리가 "스도쿠"라는 이름을 붙여 알렸어요. 2004년 영국 더 타임스에 실리면서 세계적으로 퍼졌어요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Gary McGuire, Bastian Tugemann, Gilles Civario (2012), "There is no 16-Clue Sudoku: Solving the Sudoku Minimum Number of Clues Problem"', url: 'https://arxiv.org/abs/1201.0749', note: '17개 최소 단서 증명' },
      { title: 'Wikipedia — Mathematics of Sudoku', url: 'https://en.wikipedia.org/wiki/Mathematics_of_Sudoku', note: '완성 격자 수와 Felgenhauer·Jarvis, Russell·Jarvis의 계산' },
      { title: 'Wikipedia — Sudoku', url: 'https://en.wikipedia.org/wiki/Sudoku', note: 'Number Place(1979), 니콜리, 더 타임스(2004)' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Classic sudoku — rules, first moves, and what 1,000 puzzles say about difficulty and clue counts',
      description: 'The rules of 9×9 sudoku and the two ways to find a first move, shown on our own example; then 1,000 generated puzzles solved in human technique order to count which techniques are needed and whether the clue count predicts difficulty.',
      keywords: ['sudoku', 'sudoku rules', 'how to solve sudoku', 'sudoku difficulty', 'sudoku number of clues', '17 clue sudoku', 'sudoku techniques', 'hidden single', 'x-wing'],
    },
    name: 'Classic sudoku',
    title: 'Classic 9×9 sudoku',
    lead: 'Where every variant starts. With 1,000 puzzles we checked that fewer clues does not mean harder.',
    summary: 'Each row, column and box holds 1–9 once. We solved 1,000 puzzles to count technique use and test the clue count.',
    adds: 'Nothing (rows, columns, 3×3 boxes)',
    grid: '9×9',
    intro: [
      'Sudoku fills a 9×9 grid with the digits 1 to 9. There is one rule: no digit may appear twice in the same row, the same column or the same 3×3 box. With 81 cells and 27 groups (9 rows, 9 columns, 9 boxes), every cell always sits in three groups at once.',
      'This page shows the two ways to find a first move on an example, then lets 1,000 of our own puzzles be solved in the order people learn techniques, to see which techniques were actually needed. The result is a little surprising: fewer given digits did not make a puzzle harder.',
    ],
    rules: [
      'Write one digit from 1 to 9 in every empty cell of the 9×9 grid.',
      'Each **row** holds 1–9 once.',
      'Each **column** holds 1–9 once.',
      'Each **3×3 box** (outlined in bold) holds 1–9 once.',
      'A well-made puzzle has exactly one solution, so it can be finished by logic alone, without guessing.',
    ],
    exampleNote: 'This example starts with 26 digits. Our analyser finished it with just two techniques, naked singles and hidden singles. Follow the "first two moves" below.',
    sections: [
      {
        id: 'first-moves', title: 'The first two moves',
        lead: 'Nearly all sudoku progress comes from two questions: "What can go in this cell?" and "Where can this digit go in this group?"',
        blocks: [
          { type: 'h3', text: '1. Start from a cell: r3c2 = 6' },
          { type: 'p', text: 'Row 3 already has 4, 2, 3, 9, 7 and 8, so it is missing only **1, 5 and 6**. Column 2 already has 1 and 5. That leaves 6 as the only candidate for r3c2 (row 3, column 2). A cell with one candidate left is a **naked single**. Row 3 then needs 1 and 5; column 7 has a 5, so r3c7 = 1 and r3c6 = 5.' },
          { type: 'figure', node: draw(step1, 'Row 3 and column 2 leave only 6 for r3c2'), caption: 'Yellow: row 3 and column 2. Blue: the 6 just placed.' },
          { type: 'h3', text: '2. Start from a digit: r6c5 = 5' },
          { type: 'p', text: 'Now look for the 5 of the centre box. Row 4 has a 5 at r4c1 and row 5 has one at r5c9, so the box’s rows 4 and 5 are out. In row 6 the empty cells are in columns 5 and 6, and column 6 has the 5 we just placed at r3c6. So 5 can only go in r6c5. A digit with one place left in a group is a **hidden single**.' },
          { type: 'figure', node: draw(step2, 'In the centre box, 5 has one place left: r6c5'), caption: 'Yellow: the centre box. Red: the 5s that block places in it.' },
          { type: 'callout', tone: 'tip', title: 'Which to look for first', text: 'Early on, digits (hidden singles) are much easier to spot. Pick a digit that appears often and sweep the boxes ("cross-hatching"): it is the fastest start. Later, as cells fill, cells (naked singles) get easier.' },
        ],
      },
      {
        id: 'data', title: 'What 1,000 puzzles showed',
        lead: `From ${S.puzzles.toLocaleString()} random completed grids we removed digits while the solution stayed unique, until none could go: "minimal puzzles". Each was then solved using the easiest technique that works at every step, recording the hardest technique needed.`,
        blocks: [
          { type: 'table', caption: `${S.puzzles.toLocaleString()} minimal puzzles (scripts/sudoku-lab/stats.ts, seed 9001)`, head: ['Technique', 'Hardest technique needed', 'Used at least once', 'Mean clues'], rows: techRows('en') },
          { type: 'p', text: `**${pct(S.hardest[0] + S.hardest[1])}** were solved with the two singles alone, and ${pct(S.hardest[0] + S.hardest[1] + S.hardest[2])} once locked candidates are added. Meanwhile **${pct(S.hardest[6])}** were still stuck after X-wing; they need techniques that chase relations across many cells (swordfish, XY-wing, chains). Random minimal puzzles split into "easy" and "very hard", with a thin middle.` },
          { type: 'callout', tone: 'note', title: 'Why naked singles alone were rarely enough', text: `Finishing with the easiest technique only needs an unbroken run of one-candidate cells from the start. Minimal puzzles have few digits, so such cells are rare, and nearly all needed a hidden single at some point (only ${S.hardest[0]} did not).` },
        ],
      },
      {
        id: 'clues', title: 'The clue count says little about difficulty',
        lead: `Our minimal puzzles had ${S.clues.min}–${S.clues.max} clues (mean ${S.clues.mean}). For each clue count we split them into easy (singles only) and hard (stuck after X-wing).`,
        blocks: [
          { type: 'table', caption: 'Share per clue count (clue counts with at least 10 puzzles)', head: ['Clues', 'Puzzles', 'Singles only', 'Stuck after X-wing'], rows: byClues.map((r) => [String(r.clues), String(r.total), `${r.easy}%`, `${r.hard}%`]) },
          { type: 'p', text: 'The share of hard puzzles creeps up as clues go down, but every clue count has both easy and hard puzzles. **Where** the digits sit matters far more than how many there are. That is why good sudoku apps and books grade puzzles by the techniques needed, not by the number of clues.' },
        ],
      },
      {
        id: 'facts', title: 'Facts worth knowing',
        blocks: [
          { type: 'list', items: [
            '**The minimum is 17 clues**: a 9×9 sudoku with a unique solution needs at least 17. That 16 is impossible was proved by an exhaustive computer search in 2012 (McGuire et al.). Our random minimal puzzles never went below 22 because 17-clue puzzles are extremely rare.',
            '**How many grids**: there are 6,670,903,752,021,072,936,960 completed grids (about 6.67×10²¹). Counting grids that are the same up to rotation, reflection, relabelling and so on as one, there are 5,472,730,538 (Felgenhauer & Jarvis 2006, Russell & Jarvis 2006).',
            '**Name and history**: the puzzle was printed in 1979 in a Dell puzzle magazine in the US as "Number Place". In the 1980s the Japanese publisher Nikoli gave it the name "sudoku", and it went global after The Times in the UK started printing it in 2004.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Gary McGuire, Bastian Tugemann, Gilles Civario (2012), "There is no 16-Clue Sudoku: Solving the Sudoku Minimum Number of Clues Problem"', url: 'https://arxiv.org/abs/1201.0749', note: 'the 17-clue minimum' },
      { title: 'Wikipedia — Mathematics of Sudoku', url: 'https://en.wikipedia.org/wiki/Mathematics_of_Sudoku', note: 'grid counts by Felgenhauer & Jarvis and Russell & Jarvis' },
      { title: 'Wikipedia — Sudoku', url: 'https://en.wikipedia.org/wiki/Sudoku', note: 'Number Place (1979), Nikoli, The Times (2004)' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default classic;
