// 윈도쿠 (하이퍼 스도쿠) — four extra windows, and the five hidden regions they force (checked on 300 grids).
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith, frag } from '../figs';

const G = STATS.variantGivens;
const W = STATS.windoku;
const WIN1 = [2, 3, 4].flatMap((r) => [2, 3, 4].map((c) => at(r, c)));
const H3 = [1, 5, 9].flatMap((r) => [2, 3, 4].map((c) => at(r, c)));
const step1 = exampleWith('windoku', { highlight: WIN1, highlight2: [at(6, 2), at(9, 4)], placed: [{ cell: at(2, 3), digit: 1 }] });
const step2 = exampleWith('windoku', { highlight: H3, highlight2: [at(4, 2), at(8, 3)], placed: [{ cell: at(2, 3), digit: 1 }, { cell: at(5, 4), digit: 3 }] });
// The five hidden regions, coloured on an empty board: cells of each region share a mark.
const hiddenAll = [
  [[2, 3, 4], [1, 5, 9]], [[6, 7, 8], [1, 5, 9]], [[1, 5, 9], [2, 3, 4]], [[1, 5, 9], [6, 7, 8]], [[1, 5, 9], [1, 5, 9]],
].map(([rs, cs]) => rs.flatMap((r) => cs.map((c) => at(r, c))));
const hiddenFig = frag(9, 9, '.'.repeat(81), {
  windows: [[2, 3, 4], [6, 7, 8]].flatMap((rs) => [[2, 3, 4], [6, 7, 8]].flatMap((cs) => rs.flatMap((r) => cs.map((c) => at(r, c))))),
  notes: hiddenAll.flatMap((cells, k) => cells.map((cell) => ({ cell, text: 'ABCDE'[k] }))),
  highlight: hiddenAll[0],
});

const windoku: LabVariant = {
  slug: 'windoku',
  family: 'region',
  updated: UPDATED,
  example: 'windoku',
  step: 4,
  effort: 2,
  related: ['x-sudoku', 'jigsaw', 'classic'],
  ko: {
    meta: {
      title: '윈도쿠(하이퍼 스도쿠) — 규칙, 예제, 숨은 영역 다섯 개의 증명 | 스도쿠 연구소',
      description: '창문처럼 생긴 박스 4개가 더해진 윈도쿠. 그 4개가 저절로 만들어 내는 "숨은 영역" 5개를 증명하고, 무작위 격자 300개로 확인했어요. 직접 만든 예제와 첫 수, 단서 데이터까지.',
      keywords: ['윈도쿠', '하이퍼 스도쿠', 'windoku', 'hyper sudoku', 'NRC 스도쿠', '스도쿠 변형'],
    },
    name: '윈도쿠',
    title: '윈도쿠 (하이퍼 스도쿠)',
    lead: '창문 네 개를 더했을 뿐인데, 보이지 않는 영역 다섯 개가 덤으로 생겨요.',
    summary: '창문 모양 박스 4개가 추가돼요. 그 결과 숨은 영역 5개가 생기는 것을 증명했어요.',
    adds: '음영 박스 4개에도 1~9',
    grid: '9×9',
    intro: [
      '윈도쿠는 9×9 판 안에 음영으로 표시된 3×3 영역 네 개를 더한 변형이에요. 2~4행·6~8행과 2~4열·6~8열이 만나는 자리라서, 판 전체가 창틀이 넷인 창문처럼 보여요. 이 네 영역에도 1~9가 한 번씩 들어가야 해요.',
      '재미있는 점은 규칙에 적혀 있지 않은 영역이 저절로 생긴다는 거예요. 창문 네 개와 기존 규칙을 합치면, 판 가장자리와 가운데 줄에 걸친 칸 9개짜리 묶음 다섯 개도 반드시 1~9를 한 번씩 갖게 돼요. 이것을 알면 묶음이 27개에서 36개로 늘어난 판을 푸는 셈이에요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '음영으로 표시된 3×3 영역 네 개(2~4행·6~8행 × 2~4열·6~8열)에도 1~9가 한 번씩 들어가요.',
    ],
    exampleNote: '예제는 숫자 17개로 시작해요. 첫 수는 창문 안에서, 둘째 수는 아래에서 설명할 "숨은 영역"에서 나와요.',
    sections: [
      {
        id: 'first-moves', title: '첫 두 수',
        blocks: [
          { type: 'h3', text: '1. 창문 안에서: 2행 3열 = 1' },
          { type: 'p', text: '왼쪽 위 창문(2~4행 × 2~4열)에는 아직 1이 없어요. 2열에는 6행 2열에, 4열에는 9행 4열에 1이 있어서 창문의 2열과 4열 칸은 안 돼요. 3열에 남는 빈칸 중 4행 3열은 왼쪽 가운데 박스에 1(6행 2열)이 있어서 안 돼요. 남는 곳은 2행 3열이에요.' },
          { type: 'figure', node: draw(step1, '왼쪽 위 창문에서 1은 2행 3열에만 들어가요'), caption: '노란 칸: 왼쪽 위 창문. 붉은 칸: 자리를 막는 1들.' },
          { type: 'h3', text: '2. 숨은 영역에서: 5행 4열 = 3' },
          { type: 'p', text: '1·5·9행과 2·3·4열이 만나는 칸 9개는 규칙에 없는 묶음이지만, 아래에서 증명하듯 1~9가 한 번씩 들어가야 해요. 이 묶음에 3이 들어갈 자리를 찾으면, 2열 칸들은 4행 2열의 3 때문에, 3열 칸들은 8행 3열의 3 때문에 막혀요. 4열에서는 1행 4열(7)과 9행 4열(1)이 차 있으니 5행 4열만 남아요.' },
          { type: 'figure', node: draw(step2, '숨은 영역(1·5·9행 × 2·3·4열)에서 3은 5행 4열'), caption: '노란 칸: 숨은 영역 하나. 붉은 칸: 2열과 3열을 막는 3.' },
        ],
      },
      {
        id: 'hidden', title: '숨은 영역 다섯 개의 증명',
        blocks: [
          { type: 'p', text: '2~4행을 생각해 봐요. 행마다 1~9가 한 번씩이니, 세 행을 합치면 숫자마다 정확히 **세 번** 나와요. 그중 한 번은 왼쪽 위 창문(2~4열)에, 한 번은 오른쪽 위 창문(6~8열)에 있어요. 그러면 남은 한 번은 반드시 2~4행의 **1·5·9열** 칸 9개 안에 있어야 해요. 그래서 이 9칸은 1~9를 한 번씩 가져요.' },
          { type: 'p', text: '같은 논리를 6~8행, 2~4열, 6~8열에 쓰면 숨은 영역이 셋 더 나오고, 마지막으로 1·5·9행과 1·5·9열이 만나는 9칸도 마찬가지예요(각 행의 나머지가 이미 다 채워지므로). 아래 그림의 A~E가 그 다섯 영역이에요.' },
          { type: 'figure', node: draw(hiddenFig, '숨은 영역 A~E와 창문 네 개'), caption: '파란 음영: 규칙에 있는 창문 4개. 글자 A~E: 저절로 생기는 숨은 영역 5개(A를 노랗게 표시).' },
          { type: 'p', text: `증명이 맞는지 프로그램으로도 확인했어요. 무작위로 만든 윈도쿠 완성 격자 ${W.grids}개 중 **${W.allHiddenRegionsComplete}개 모두**에서 숨은 영역 다섯 개가 1~9를 한 번씩 갖고 있었어요.` },
        ],
      },
      {
        id: 'data', title: '단서 데이터',
        blocks: [
          { type: 'table', caption: '최소 퍼즐(더 지울 수 없을 때까지 단서를 지운 퍼즐)의 단서 수', head: ['변형', '퍼즐 수', '평균', '범위'], rows: [
            ['클래식', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}~${G.classic.max}`],
            ['X 스도쿠', String(G.x.samples), String(G.x.mean), `${G.x.min}~${G.x.max}`],
            ['윈도쿠', String(G.windoku.samples), String(G.windoku.mean), `${G.windoku.min}~${G.windoku.max}`],
          ] },
          { type: 'p', text: `윈도쿠의 최소 퍼즐은 평균 ${G.windoku.mean}개로, 대각선 두 줄을 더한 X 스도쿠(${G.x.mean}개)보다도 적었어요. 창문 4개에 숨은 영역 5개까지, 묶음이 9개 늘어난 효과예요.` },
        ],
      },
      {
        id: 'history', title: '이름과 유래',
        blocks: [
          { type: 'p', text: '이 형식은 네덜란드의 퍼즐 작가 페터 리트메스터(Peter Ritmeester)가 만든 것으로 알려져 있어요. 그는 이 변형을 2005년에 고안했다고 직접 밝혔고, 네덜란드 일간지 NRC Handelsblad에 실리면서 "NRC 스도쿠"라고도 불려요. 영어권에서는 하이퍼 스도쿠(Hyper Sudoku), 윈도쿠라는 이름이 널리 쓰여요.' },
        ],
      },
    ],
    refs: [
      { title: 'Sudopedia — Windoku', url: 'https://sudopedia.sudocue.net/index.php/Windoku', note: 'NRC Handelsblad, 다른 이름들, 추가 제약 5개' },
      { title: 'Peter Ritmeester, "Sudoku Hyper" 안내서 (PZZL)', url: 'https://www.pzzl.com/wp-content/uploads/2020/03/Sudoku_Hyper_howto_free_XL.pdf', note: '고안자가 밝힌 2005년' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Windoku (Hyper sudoku) — rules, an example and a proof of the five hidden regions',
      description: 'Windoku adds four window-shaped boxes. We prove the five "hidden regions" those windows force and confirm them on 300 random grids, with an original example, its first moves and clue data.',
      keywords: ['windoku', 'hyper sudoku', 'NRC sudoku', 'four square sudoku', 'sudoku variants'],
    },
    name: 'Windoku',
    title: 'Windoku (Hyper sudoku)',
    lead: 'Add four windows, and five invisible regions come free.',
    summary: 'Four window-shaped boxes are added, and we prove they force five hidden regions.',
    adds: '1–9 in 4 shaded boxes',
    grid: '9×9',
    intro: [
      'Windoku adds four shaded 3×3 areas inside the 9×9 board, where rows 2–4 and 6–8 meet columns 2–4 and 6–8, so the board looks like a window with four panes. Each of the four areas must also hold 1–9 once.',
      'The fun part is that regions appear that the rules never mention. Combine the four windows with the usual rules and five more nine-cell groups, along the edges and the middle lines, must also hold 1–9 once each. Knowing this, you are solving a board with 36 groups instead of 27.',
    ],
    rules: [
      'All the classic rules apply.',
      'The four shaded 3×3 areas (rows 2–4 and 6–8 × columns 2–4 and 6–8) also hold 1–9 once each.',
    ],
    exampleNote: 'The example starts with 17 digits. The first move comes from a window, the second from a "hidden region" explained below.',
    sections: [
      {
        id: 'first-moves', title: 'The first two moves',
        blocks: [
          { type: 'h3', text: '1. In a window: r2c3 = 1' },
          { type: 'p', text: 'The top-left window (rows 2–4 × columns 2–4) has no 1 yet. Column 2 has a 1 at r6c2 and column 4 at r9c4, so the window’s cells in columns 2 and 4 are out. Of the empty cells left in column 3, r4c3 is out because the middle-left box has a 1 (r6c2). That leaves r2c3.' },
          { type: 'figure', node: draw(step1, 'In the top-left window, 1 can only go in r2c3'), caption: 'Yellow: the top-left window. Red: the 1s that block it.' },
          { type: 'h3', text: '2. In a hidden region: r5c4 = 3' },
          { type: 'p', text: 'The nine cells where rows 1, 5, 9 meet columns 2, 3, 4 are not a group in the rules, but as proved below they must hold 1–9 once. Looking for the 3 there: the column-2 cells are blocked by the 3 at r4c2, the column-3 cells by the 3 at r8c3. In column 4, r1c4 (7) and r9c4 (1) are filled, so only r5c4 is left.' },
          { type: 'figure', node: draw(step2, 'In the hidden region rows 1,5,9 × columns 2,3,4, 3 goes in r5c4'), caption: 'Yellow: one hidden region. Red: the 3s that block columns 2 and 3.' },
        ],
      },
      {
        id: 'hidden', title: 'Proof of the five hidden regions',
        blocks: [
          { type: 'p', text: 'Take rows 2–4. Each row holds 1–9 once, so together the three rows hold every digit exactly **three times**. One of those is in the top-left window (columns 2–4) and one in the top-right window (columns 6–8). The third must therefore be among the nine cells of rows 2–4 in **columns 1, 5 and 9**. So those nine cells hold 1–9 once each.' },
          { type: 'p', text: 'The same argument for rows 6–8, columns 2–4 and columns 6–8 gives three more hidden regions, and finally the nine cells where rows 1, 5, 9 meet columns 1, 5, 9 must too (everything else in those rows is already accounted for). A–E in the picture are the five.' },
          { type: 'figure', node: draw(hiddenFig, 'Hidden regions A–E and the four windows'), caption: 'Blue: the four windows in the rules. Letters A–E: the five hidden regions they force (A in yellow).' },
          { type: 'p', text: `We also checked it by program: in **all ${W.allHiddenRegionsComplete} of ${W.grids}** random completed windoku grids, the five hidden regions held 1–9 once each.` },
        ],
      },
      {
        id: 'data', title: 'Clue data',
        blocks: [
          { type: 'table', caption: 'Clues in minimal puzzles (reduced until no clue can go)', head: ['Variant', 'Puzzles', 'Mean', 'Range'], rows: [
            ['Classic', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}–${G.classic.max}`],
            ['X sudoku', String(G.x.samples), String(G.x.mean), `${G.x.min}–${G.x.max}`],
            ['Windoku', String(G.windoku.samples), String(G.windoku.mean), `${G.windoku.min}–${G.windoku.max}`],
          ] },
          { type: 'p', text: `Minimal windoku puzzles kept ${G.windoku.mean} clues on average, fewer even than X sudoku (${G.x.mean}). Four windows plus five hidden regions is nine extra groups.` },
        ],
      },
      {
        id: 'history', title: 'Name and origin',
        blocks: [
          { type: 'p', text: 'The format is credited to the Dutch puzzle maker Peter Ritmeester, who says he developed it in 2005. It ran in the Dutch daily NRC Handelsblad, hence the name "NRC sudoku"; in English it is widely known as Hyper Sudoku or windoku.' },
        ],
      },
    ],
    refs: [
      { title: 'Sudopedia — Windoku', url: 'https://sudopedia.sudocue.net/index.php/Windoku', note: 'NRC Handelsblad, other names, the five extra constraints' },
      { title: 'Peter Ritmeester, "Sudoku Hyper" how-to (PZZL)', url: 'https://www.pzzl.com/wp-content/uploads/2020/03/Sudoku_Hyper_howto_free_XL.pdf', note: 'the creator’s own 2005 date' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default windoku;
