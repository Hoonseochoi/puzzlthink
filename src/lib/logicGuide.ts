// The logic-puzzle 공략 pages (마슈 · 노노그램 · 스타배틀 · 누리카베 · 히토리 · 켄켄 · 육각 슬리더링크 · 라이트업 …):
// copy (ko / en), the small pictures for each technique, and the step text of the worked examples.
import type { Figure } from '@/components/logic/LogicDiagram';
import type { LogicGameId } from './logicPuzzles';

type Tech = { id: string; title: string; body: string };
export type GuideCopy = {
  metaTitle: string; metaDescription: string; keywords: string[];
  back: string; eyebrow: string; title: string; lead: string; intro: string;
  tocTitle: string; rulesTitle: string; rules: string[];
  principleTitle: string; principles: { title: string; body: string }[];
  sections: { id: string; title: string; intro?: string; techs: Tech[] }[];
  mistakesTitle: string; mistakes: string[]; tipsTitle: string; tips: string[];
  ctaTitle: string; ctaBody: string; ctaPlay: string;
  faqTitle: string; faq: { q: string; a: string }[];
  /** A worked example: one step per picture of src/lib/logicGuideExamples.ts (the first is the empty puzzle). */
  example?: { title: string; intro: string; steps: { title: string; body: string }[] };
};

// ── Pictures ──
export const FIGURES: Record<string, Figure> = {
  // 마슈
  ruleBlack: { kind: 'masyu', rows: 4, cols: 5, pearls: [[1, 2, 'b']], fresh: [[1, 2, 1, 4], [1, 2, 3, 2]] },
  ruleWhite: { kind: 'masyu', rows: 3, cols: 5, pearls: [[1, 2, 'w']], lines: [[1, 1, 1, 3]], fresh: [[1, 3, 0, 3]] },
  edgeBlack: { kind: 'masyu', rows: 4, cols: 4, pearls: [[0, 1, 'b']], fresh: [[0, 1, 0, 3], [0, 1, 2, 1]], crosses: [[0, 0, 0, 1]] },
  blackPair: { kind: 'masyu', rows: 4, cols: 6, pearls: [[1, 2, 'b'], [1, 3, 'b']], fresh: [[1, 2, 1, 0], [1, 3, 1, 5]], crosses: [[1, 2, 1, 3]] },
  edgeWhite: { kind: 'masyu', rows: 3, cols: 5, pearls: [[0, 2, 'w']], fresh: [[0, 1, 0, 3]], crosses: [[0, 2, 1, 2]] },
  whiteRow: { kind: 'masyu', rows: 3, cols: 5, pearls: [[1, 1, 'w'], [1, 2, 'w'], [1, 3, 'w']], fresh: [[0, 1, 2, 1], [0, 2, 2, 2], [0, 3, 2, 3]], crosses: [[1, 0, 1, 1], [1, 1, 1, 2], [1, 2, 1, 3], [1, 3, 1, 4]] },
  whitePairEnd: { kind: 'masyu', rows: 3, cols: 6, pearls: [[1, 2, 'w'], [1, 3, 'w']], lines: [[1, 1, 1, 4]], crosses: [[1, 0, 1, 1], [1, 4, 1, 5]] },
  secondRowBlack: { kind: 'masyu', rows: 4, cols: 4, pearls: [[1, 1, 'b']], fresh: [[1, 1, 3, 1], [1, 1, 1, 3]], crosses: [[0, 1, 1, 1], [1, 0, 1, 1]] },
  corner: { kind: 'masyu', rows: 3, cols: 4, pearls: [], lines: [[0, 2, 0, 0]], fresh: [[0, 0, 1, 0]] },
  smallLoop: { kind: 'masyu', rows: 3, cols: 4, pearls: [], lines: [[0, 1, 0, 2], [0, 2, 1, 2], [0, 1, 1, 1]], crosses: [[1, 1, 1, 2]] },
  // 노노그램
  overlap: { kind: 'nono', clue: [7], cells: '...####...', fresh: [3, 4, 5, 6] },
  fullLine: { kind: 'nono', clue: [3, 2, 3], cells: '###x##x###', fresh: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  multiOverlap: { kind: 'nono', clue: [4, 3], cells: '..##...#..', fresh: [2, 3, 7] },
  edgePush: { kind: 'nono', clue: [3], cells: '.##.xxxxxx', fresh: [2, 4, 5, 6, 7, 8, 9] },
  capBlock: { kind: 'nono', clue: [1, 3], cells: '..x###x...', fresh: [2, 6] },
  unreachable: { kind: 'nono', clue: [2], cells: 'xxxxx.#.xx', fresh: [0, 1, 2, 3, 4, 8, 9] },
  zeroLine: { kind: 'nono', clue: [0], cells: 'xxxxxxxxxx', fresh: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  gapTooSmall: { kind: 'nono', clue: [3, 3], cells: '###xxxx###', fresh: [4, 6] },
  // 스타배틀
  ruleLines: { kind: 'star', regions: ['aabbb', 'aabcc', 'ddbcc', 'ddeee', 'ddeee'], stones: [[1, 1]], fresh: [[1, 0], [1, 2], [1, 3], [1, 4], [0, 1], [2, 1], [3, 1], [4, 1], [0, 0]] },
  ruleTouch: { kind: 'star', plain: true, regions: ['aaa', 'aaa', 'aaa'], stones: [[1, 1]], fresh: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]] },
  confinedRow: { kind: 'star', regions: ['bbbccc', 'baaacc', 'bbdddc'], fresh: [[1, 0], [1, 4], [1, 5]] },
  rowOneRegion: { kind: 'star', regions: ['aaaaaa', 'abbbcc', 'abdccc'], fresh: [[1, 0], [2, 0]] },
  smallRegion: { kind: 'star', regions: ['bbcc', 'bacc', 'badd', 'bbdd'], fresh: [[1, 0], [2, 0], [1, 2], [2, 2]] },
  lShape: { kind: 'star', regions: ['bbcc', 'baac', 'badd', 'bbdd'], fresh: [[2, 2]] },
  blocker: { kind: 'star', regions: ['bbbbb', 'bbbcc', 'daaac', 'ddddc'], fresh: [[1, 2], [3, 2]] },
  twoRows: { kind: 'star', regions: ['bbbbdd', 'baaccd', 'bbaccd', 'bbbddd'], fresh: [[1, 0], [2, 0], [2, 1], [1, 5], [2, 5]] },
  // 비나이로
  binPair: { kind: 'bin', rows: ['wbbw..'], fresh: [[0, 0], [0, 3]] },
  binGap: { kind: 'bin', rows: ['bwb...'], fresh: [[0, 1]] },
  binCount: { kind: 'bin', rows: ['bwbwbw'], fresh: [[0, 3], [0, 5]] },
  binSign: { kind: 'bin', rows: ['bb.wb.'], fresh: [[0, 1], [0, 4]], signs: [[[0, 0], [0, 1], true], [[0, 3], [0, 4], false]] },
  binEdge: { kind: 'bin', rows: ['b', 'w', 'w', 'b', 'b', 'w'], fresh: [[3, 0], [5, 0]] },
  // 한붓길
  pathEnds: { kind: 'path', rows: 3, cols: 4, numbers: [[1, 0, 1]], fresh: [[1, 0, 0, 0], [0, 0, 0, 1]] },
  pathCorner: { kind: 'path', rows: 3, cols: 4, numbers: [[2, 3, 1]], fresh: [[1, 0, 0, 0], [0, 0, 0, 1]] },
  pathForced: { kind: 'path', rows: 3, cols: 4, numbers: [[0, 0, 1]], lines: [[0, 0, 0, 1], [0, 1, 0, 2], [0, 2, 1, 2], [1, 2, 1, 1]], fresh: [[1, 1, 1, 0], [1, 0, 2, 0]] },
  pathOrder: { kind: 'path', rows: 3, cols: 4, numbers: [[0, 0, 1], [0, 1, 3], [2, 0, 2]], fresh: [[0, 0, 1, 0]], crosses: [[0, 0, 0, 1]] },
  pathSplit: { kind: 'path', rows: 3, cols: 4, numbers: [[0, 0, 1]], lines: [[0, 0, 0, 1], [0, 1, 1, 1]], crosses: [[1, 1, 2, 1]] },
  // 컬러 잇기
  linkEdge: { kind: 'link', rows: 3, cols: 4, ends: [[0, 0, 1], [0, 3, 1], [1, 1, 2], [2, 3, 2]], fresh: [[[0, 0, 0, 1], 1], [[0, 1, 0, 2], 1], [[0, 2, 0, 3], 1]] },
  linkCorner: { kind: 'link', rows: 3, cols: 4, ends: [[0, 1, 1], [2, 2, 1], [1, 0, 2], [2, 3, 2]], fresh: [[[1, 0, 2, 0], 2], [[2, 0, 2, 1], 2]] },
  linkFill: { kind: 'link', rows: 2, cols: 3, ends: [[0, 0, 1], [1, 0, 1]], fresh: [[[0, 0, 0, 1], 1], [[0, 1, 0, 2], 1], [[0, 2, 1, 2], 1], [[1, 2, 1, 1], 1], [[1, 1, 1, 0], 1]] },
  // 누리카베
  nuriIsland: { kind: 'nuri', rows: ['_###_', '#3..#', '_###_'], fresh: [[0, 1], [0, 2], [0, 3], [1, 0], [1, 4], [2, 1], [2, 2], [2, 3]] },
  nuriBlock: { kind: 'nuri', rows: ['.___', '.##_', '.##_'], bad: [[1, 1], [1, 2], [2, 1], [2, 2]] },
  nuriOne: { kind: 'nuri', rows: ['_#_', '#1#', '_#_'], fresh: [[0, 1], [1, 0], [1, 2], [2, 1]] },
  nuriBetween: { kind: 'nuri', rows: ['2#__', '#3__', '____'], fresh: [[0, 1], [1, 0]] },
  nuriFull: { kind: 'nuri', rows: ['_##_', '#2.#', '_##_'], fresh: [[0, 1], [0, 2], [1, 0], [1, 3], [2, 1], [2, 2]] },
  nuriFar: { kind: 'nuri', rows: ['2_#_2'], fresh: [[0, 2]] },
  nuriExit: { kind: 'nuri', rows: ['2.__', '#___', '____'], fresh: [[0, 1]] },
  nuriSquare: { kind: 'nuri', rows: ['##_', '#._', '___'], fresh: [[1, 1]] },
  nuriSeaExit: { kind: 'nuri', rows: ['#2__', '#___', '___#'], fresh: [[1, 0]] },
  // 육각 슬리더링크 (flower = a cell and its six neighbours, neighbour k+1 across side k)
  hexCount: { kind: 'hex', cells: [[0, 0, 4], [1, -1, 2], [1, 0], [0, 1], [-1, 1, 2], [-1, 0, 1], [0, -1, 1]], ins: [0, 2, 3], lines: [[0, 0], [0, 3], [0, 4], [0, 5], [2, 0], [2, 1], [2, 2], [2, 5], [3, 1], [3, 2], [3, 3], [3, 4]] },
  hexFork: { kind: 'hex', cells: [[0, 0], [0, -1], [1, -1]], lines: [[0, 5], [0, 0]], freshCrosses: [[1, 1]] },
  hexZero: { kind: 'hex', cells: [[0, 0, 0], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]], freshCrosses: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]] },
  hexDot: { kind: 'hex', cells: [[0, 0], [0, -1], [1, -1]], lines: [[0, 5]], crosses: [[0, 0]], fresh: [[1, 1]] },
  hexFive: { kind: 'hex', cells: [[0, 0, 5], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]], crosses: [[0, 1]], fresh: [[0, 0], [0, 2], [0, 3], [0, 4], [0, 5]] },
  hexInOut: { kind: 'hex', cells: [[0, 0], [1, 0], [2, 0]], ins: [0, 1], outs: [2], freshCrosses: [[0, 1]], fresh: [[1, 1]] },
  hexRim: { kind: 'hex', cells: [[0, 0, 0], [1, 0], [-1, 0], [0, 1], [-1, 1]], rim: [[0, 5], [0, 0], [1, 5], [1, 0], [2, 5], [2, 0]], outs: [0, 1, 2, 3, 4], freshCells: [0, 1, 2, 3, 4], freshCrosses: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]] },
  hexWhich: { kind: 'hex', cells: [[0, 0, 1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]], outs: [0, 1, 2], freshCells: [0], freshCrosses: [[0, 0], [0, 1]] },
  hexCountIn: { kind: 'hex', cells: [[0, 0, 2], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]], ins: [0, 2, 3, 5, 6], outs: [1, 4], lines: [[0, 0], [0, 3]], freshCells: [2, 3, 5, 6], freshCrosses: [[0, 1], [0, 2], [0, 4], [0, 5]] },
  hexReach: { kind: 'hex', cells: [[0, 0], [1, 0], [2, 0], [1, -1], [2, -1], [0, 1], [1, 1]], ins: [0, 1, 2], outs: [3, 4, 5, 6], freshCells: [1], freshCrosses: [[1, 1], [1, 4]], fresh: [[1, 0], [1, 2], [1, 3], [1, 5]] },
  hexProbe: { kind: 'hex', cells: [[0, 0], [0, -1], [1, -1]], lines: [[0, 5], [0, 0]], bad: [[1, 1]] },
  hexEdge: { kind: 'hex', cells: [[0, 0, 1], [1, -1], [1, 0], [0, 1], [-1, 1]], rim: [[0, 4], [0, 5], [1, 4], [1, 5], [4, 4], [4, 5]], outs: [0], freshCells: [0], freshCrosses: [[0, 4], [0, 5]] },
  hexCorner: { kind: 'hex', cells: [[0, 0, 5], [1, -1], [-1, 0], [0, -1]], rim: [[0, 1], [0, 2], [0, 3]], ins: [0, 1], outs: [2, 3], freshCells: [0], lines: [[0, 4], [0, 5]], fresh: [[0, 1], [0, 2], [0, 3]] },
  // 히토리
  hitoriTriple: { kind: 'hitori', nums: ['2221'], marks: ['#o#.'], fresh: [[0, 0], [0, 1], [0, 2]] },
  hitoriRepeat: { kind: 'hitori', nums: ['2132'], marks: ['#ooo'], fresh: [[0, 0]] },
  hitoriTouch: { kind: 'hitori', nums: ['1132', '3211'], marks: ['##..', '....'], bad: [[0, 0], [0, 1]], dup: [[1, 2], [1, 3]] },
  hitoriAlone: { kind: 'hitori', nums: ['212', '131', '323'], marks: ['...', '.o.', '...'], fresh: [[1, 1]] },
  hitoriSandwich: { kind: 'hitori', nums: ['232'], marks: ['.o.'], fresh: [[0, 1]] },
  hitoriPair: { kind: 'hitori', nums: ['3313'], marks: ['...#'], fresh: [[0, 3]] },
  hitoriBeside: { kind: 'hitori', nums: ['121', '242', '131'], marks: ['.o.', 'o#o', '.o.'], fresh: [[0, 1], [1, 0], [1, 2], [2, 1]] },
  hitoriTwin: { kind: 'hitori', nums: ['4124'], marks: ['o..#'], fresh: [[0, 3]] },
  hitoriCut: { kind: 'hitori', nums: ['232', '313', '121'], marks: ['.o.', '#..', '...'], fresh: [[0, 1]] },
  // 켄켄
  kenLatin: { kind: 'ken', rows: 1, cols: 4, cages: [{ cells: [[0, 0], [0, 1]], label: '6+' }, { cells: [[0, 2], [0, 3]], label: '2−' }], values: ['2413'] },
  kenCage: { kind: 'ken', rows: 2, cols: 2, cages: [{ cells: [[0, 0], [0, 1], [1, 0], [1, 1]], label: '24×' }], values: ['23', '41'], fresh: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  kenOne: { kind: 'ken', rows: 1, cols: 3, cages: [{ cells: [[0, 0]], label: '3' }, { cells: [[0, 1], [0, 2]], label: '1−' }], values: ['3..'], fresh: [[0, 0]] },
  kenBig: { kind: 'ken', rows: 1, cols: 2, cages: [{ cells: [[0, 0], [0, 1]], label: '3−' }], notes: [[0, 0, '14'], [0, 1, '14']], fresh: [[0, 0], [0, 1]] },
  kenProduct: { kind: 'ken', rows: 2, cols: 2, cages: [{ cells: [[0, 0], [0, 1], [1, 0]], label: '24×' }, { cells: [[1, 1]], label: '1' }], values: ['..', '.1'], notes: [[0, 0, '234'], [0, 1, '234'], [1, 0, '234']], fresh: [[0, 0], [0, 1], [1, 0]] },
  kenLine: { kind: 'ken', rows: 2, cols: 4, cages: [{ cells: [[0, 0], [0, 1], [0, 2]], label: '7+' }, { cells: [[0, 3], [1, 3]], label: '1−' }, { cells: [[1, 0], [1, 1], [1, 2]], label: '8+' }], values: ['...3', '....'], fresh: [[0, 3]] },
  kenUnique: { kind: 'ken', rows: 1, cols: 4, cages: [{ cells: [[0, 0], [0, 1]], label: '7+' }, { cells: [[0, 2], [0, 3]], label: '3+' }], notes: [[0, 0, '34'], [0, 1, '34'], [0, 2, '12'], [0, 3, '12']], fresh: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  kenRepeat: { kind: 'ken', rows: 2, cols: 2, cages: [{ cells: [[0, 0], [1, 0], [1, 1]], label: '12×' }, { cells: [[0, 1]], label: '4' }], values: ['24', '32'], fresh: [[0, 0], [1, 1]] },
  kenPair: { kind: 'ken', rows: 1, cols: 4, cages: [{ cells: [[0, 0], [0, 1]], label: '4+' }, { cells: [[0, 2], [0, 3]], label: '2÷' }], notes: [[0, 0, '13'], [0, 1, '13'], [0, 2, '24'], [0, 3, '24']], fresh: [[0, 2], [0, 3]] },
  // 라이트업
  lightRule: { kind: 'light', rows: ['..#..', '.....', '..o.#', '.....'] },
  lightClash: { kind: 'light', rows: ['o..o', '#..#', '.o#o'] },
  lightZero: { kind: 'light', rows: ['.x.', 'x0x', '.x.'], fresh: [[0, 1], [1, 0], [1, 2], [2, 1]] },
  lightFull: { kind: 'light', rows: ['.o3o.', '..o..', '.....'], fresh: [[0, 1], [0, 3], [1, 2]] },
  lightDone: { kind: 'light', rows: ['.o.', 'x2x', '.o.'], fresh: [[1, 0], [1, 2]] },
  lightLit: { kind: 'light', rows: ['#.#.', 'o...', '#.#.'], fresh: [[1, 1], [1, 2], [1, 3]] },
  lightOnly: { kind: 'light', rows: ['0x#', '#o#', '###'], fresh: [[1, 1]] },
  lightDiag3: { kind: 'light', rows: ['x.x', '.3.', 'x.x'], fresh: [[0, 0], [0, 2], [2, 0], [2, 2]] },
  kenHidden: { kind: 'ken', rows: 2, cols: 4, cages: [{ cells: [[0, 0], [0, 1]], label: '3+' }, { cells: [[0, 2], [1, 2]], label: '2÷' }, { cells: [[0, 3], [1, 3]], label: '1−' }, { cells: [[1, 0], [1, 1]], label: '7+' }], values: ['..43', '....'], notes: [[0, 0, '12'], [0, 1, '12']], fresh: [[0, 2]] },
};

// ── Copy ──
const MASYU_KO: GuideCopy = {
  metaTitle: '마슈(Masyu) 공략 — 흰 돌·검은 돌 규칙과 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '마슈(○● 퍼즐) 처음이라면? 검은 돌·흰 돌 규칙, 가장자리 패턴, 흰 돌 세 개, 작은 고리 금지 등 실전 풀이 기술을 그림으로 정리했어요.',
  keywords: ['마슈', 'Masyu', '마슈 공략', '마슈 푸는 법', '진주 퍼즐', '흰돌 검은돌 퍼즐', '니코리 퍼즐', '논리 퍼즐'],
  back: '마슈로 돌아가기', eyebrow: 'MASYU GUIDE', title: '마슈 공략', lead: '흰 돌은 곧게, 검은 돌은 꺾어서.',
  intro: '마슈는 칸의 가운데를 지나는 고리 하나를 그려서 모든 돌을 지나가게 하는 논리 퍼즐이에요. 규칙은 단 두 줄이지만, 돌들이 서로 힌트를 주고받으면서 선이 하나씩 확정돼요. 아래 패턴만 익혀도 10×10 챌린지를 혼자 풀 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '칸의 가운데와 가운데를 가로·세로로 이어, 끊기거나 갈라지지 않는 고리 하나를 그려요. 한 칸은 한 번만 지나요.',
    '고리는 모든 돌(흰 돌·검은 돌)을 지나야 해요. 돌이 없는 칸은 지나도 되고 안 지나도 돼요.',
    '● 검은 돌: 그 칸에서 반드시 90° 꺾이고, 꺾인 양쪽으로 최소 한 칸 더 곧게 뻗어요.',
    '○ 흰 돌: 그 칸은 곧게 지나가고, 바로 앞이나 뒤 칸 중 적어도 한 곳에서 꺾여요.',
  ],
  principleTitle: '그림으로 보는 두 규칙',
  principles: [
    { title: '검은 돌 = 꺾고, 두 칸씩 뻗기', body: '검은 돌에서 나가는 선은 두 갈래이고, 각 갈래는 돌 바로 옆 칸을 곧게 지나 최소 두 칸 길이가 돼요. 그래서 검은 돌 근처의 공간이 모자라면 방향이 바로 정해져요.' },
    { title: '흰 돌 = 곧게, 옆에서 꺾기', body: '흰 돌은 직선 위에 있어요. 그런데 양옆 칸까지 모두 직선이면 안 되고, 어느 한쪽에서는 꺾여야 해요. 흰 돌 여러 개가 줄지어 있으면 이 조건 때문에 방향이 바뀌어요.' },
  ],
  sections: [
    { id: 'black', title: '검은 돌 패턴', intro: '검은 돌은 선이 갈 수 있는 길이 좁아서 가장 먼저 확정되는 곳이에요.', techs: [
      { id: 'edgeBlack', title: '벽에 붙은 검은 돌', body: '검은 돌의 선은 한 방향으로 두 칸을 뻗어야 해요. 벽 쪽(또는 벽까지 한 칸뿐인 쪽)으로는 두 칸이 안 나오니, 반대쪽으로 두 칸이 바로 확정돼요. 가장자리 둘째 줄의 검은 돌도 같은 이유로 안쪽을 향해요.' },
      { id: 'blackPair', title: '나란히 붙은 검은 돌 두 개', body: '두 검은 돌 사이를 선이 지나면 둘 중 하나는 한 칸밖에 못 뻗어요. 그래서 둘 사이에는 ✕, 각각 바깥쪽으로 두 칸씩 뻗어요.' },
      { id: 'secondRowBlack', title: '벽에서 두 번째 칸의 검은 돌', body: '벽까지 한 칸밖에 없으면 그쪽으로 나간 다리가 곧게 한 칸 더 갈 수 없어요. 그래서 위·왼쪽처럼 벽 쪽 두 방향은 ✕, 아래·오른쪽으로 두 칸씩 확정이에요. 모서리 근처 검은 돌은 이렇게 한 번에 풀려요.' },
    ] },
    { id: 'white', title: '흰 돌 패턴', intro: '흰 돌은 혼자서는 약하지만, 벽이나 다른 흰 돌과 만나면 강력해져요.', techs: [
      { id: 'edgeWhite', title: '벽에 붙은 흰 돌', body: '흰 돌은 곧게 지나가야 하는데 벽 쪽으로는 나갈 수 없으니, 벽과 나란히 지나가요. 벽에 수직인 방향은 바로 ✕예요.' },
      { id: 'whiteRow', title: '흰 돌 세 개가 한 줄', body: '세 흰 돌을 한 직선으로 지나가면 가운데 흰 돌의 앞뒤 칸이 둘 다 직선이 돼서 규칙을 어겨요. 그래서 세 돌 모두 줄에 수직으로 지나가요.' },
      { id: 'whitePairEnd', title: '흰 돌 두 개를 한 번에 지날 때', body: '나란한 흰 돌 두 개를 같은 직선으로 지나면, 각 돌의 "옆에서 꺾기"는 바깥쪽 칸에서만 가능해요. 그래서 양쪽 끝 칸에서 둘 다 꺾이고, 그 너머로 곧게 이어지지 않아요(✕).' },
    ] },
    { id: 'loop', title: '고리 전체 보기', intro: '돌 근처를 다 채웠는데 막혔다면, 고리 전체의 모양으로 생각해 보세요.', techs: [
      { id: 'corner', title: '모서리와 막다른 칸', body: '모서리 칸에 선이 들어오면 나갈 길이 하나뿐이라 반드시 꺾여요. 빈칸이든 돌이든, 들어오면 나가야 해요. 나갈 길이 하나도 없는 칸에는 선을 넣을 수 없어요.' },
      { id: 'smallLoop', title: '작은 고리 금지', body: '아직 지나지 않은 돌이 남아 있는데 선이 닫혀 버리면 안 돼요. 선 두 끝이 바로 이웃하게 되면, 그 사이를 잇는 칸은 ✕예요.' },
    ] },
  ],
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '검은 돌의 다리를 한 칸만 그리고 바로 꺾기 — 검은 돌에서 나간 선은 바로 옆 칸을 곧게 지나야 해요.',
    '흰 돌 앞뒤를 모두 직선으로 이어 버리기 — 한쪽에서는 꼭 꺾여야 해요.',
    '돌을 모두 지났다고 끝난 줄 알기 — 선이 하나의 고리로 닫혀야 정답이에요.',
    '✕를 안 쓰고 머릿속으로만 지우기 — 확신한 곳은 두 번 탭해 ✕로 남겨 두세요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '가장자리의 검은 돌부터 찾아요. 방향이 바로 정해지는 곳이에요.',
    '흰 돌이 줄지어 있거나 벽에 붙어 있으면 그다음이에요.',
    '선 끝이 생기면 그 끝이 갈 수 있는 길을 세어 보세요. 길이 하나뿐이면 바로 그려요.',
    '막히면 "여기로 가면?"을 가정해 보고, 모순이 나면 되돌리기로 돌아와 반대 방향을 그려요.',
    '확정된 선과 ✕만 남기고, 애매한 선은 그리지 않는 게 결국 빨라요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 6×6으로 감을 잡고, 10×10 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '마슈 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '마슈는 무슨 뜻인가요?', a: '일본 퍼즐 잡지 니코리(Nikoli)에서 나온 퍼즐로, "진주"를 뜻하는 말에서 왔어요. 그래서 흰 진주·검은 진주 퍼즐이라고도 불러요. PUZZLTHINK에서는 우리 바둑알 캐릭터로 그렸어요.' },
    { q: '정답은 하나뿐인가요?', a: '네. PUZZLTHINK의 모든 마슈 맵은 컴퓨터로 확인해서 정답이 딱 하나인 맵만 내보내요. 찍지 않고 논리로만 풀 수 있어요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 제한 없이 풀어 성공하면 그 맵의 주인이 돼요. 다른 사람이 내 기록보다 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const MASYU_EN: GuideCopy = {
  metaTitle: 'How to Solve Masyu: Rules, Pearl Patterns & Techniques',
  metaDescription: 'Masyu rules in plain words, then the patterns that solve it: pearls at the edge, three whites in a row, black pearls side by side and the no-small-loops rule, in pictures.',
  keywords: ['Masyu', 'Masyu guide', 'how to solve Masyu', 'pearl puzzle', 'Nikoli puzzle', 'logic puzzle'],
  back: 'Back to Masyu', eyebrow: 'MASYU GUIDE', title: 'How to Solve Masyu', lead: 'Go straight through white, turn on black.',
  intro: 'Masyu is a logic puzzle: draw one loop through the centers of the cells so it passes every pearl. The rules fit in two lines, but the pearls give each other clues until every line is forced. Learn the patterns below and the 10×10 challenge is yours.',
  tocTitle: 'Contents', rulesTitle: 'Rules',
  rules: [
    'Connect cell centers horizontally and vertically into one closed loop with no branches or breaks. Each cell is visited at most once.',
    'The loop must pass every pearl (white and black). Empty cells may or may not be used.',
    '● Black pearl: the loop turns 90° on it and goes straight for at least one more cell on both sides.',
    '○ White pearl: the loop goes straight through it and turns in at least one of the two cells next to it.',
  ],
  principleTitle: 'The two rules in pictures',
  principles: [
    { title: 'Black = turn, then two cells each way', body: 'Both legs leaving a black pearl run straight through the next cell, so each leg is at least two cells long. When there is no room for that, the direction is forced right away.' },
    { title: 'White = straight, turn next door', body: 'A white pearl sits on a straight line, but the line must turn on at least one side. Rows of white pearls flip direction because of this.' },
  ],
  sections: [
    { id: 'black', title: 'Black pearl patterns', intro: 'Black pearls leave the fewest options, so they are where lines get fixed first.', techs: [
      { id: 'edgeBlack', title: 'Black pearl by the wall', body: 'A black pearl needs two cells of straight line in each direction it leaves. Toward the wall (or with only one cell before it) there is no room, so the legs go the other way.' },
      { id: 'blackPair', title: 'Two black pearls side by side', body: 'If the line ran between them, one of them could only extend one cell. So ✕ between them, and each one extends two cells outward.' },
      { id: 'secondRowBlack', title: 'Black pearl one cell from the wall', body: 'With only one cell before the wall, a leg that way cannot go straight one more cell. So both wall-side directions are ✕ and the legs run two cells the other ways. Black pearls near corners fall at once.' },
    ] },
    { id: 'white', title: 'White pearl patterns', intro: 'A white pearl alone says little, but next to a wall or other whites it is strong.', techs: [
      { id: 'edgeWhite', title: 'White pearl by the wall', body: 'It must go straight, and it cannot leave through the wall, so it runs along the wall. The direction into the wall is ✕.' },
      { id: 'whiteRow', title: 'Three white pearls in a row', body: 'One straight line through all three would leave the middle pearl with no turn next to it. So all three are crossed at right angles.' },
      { id: 'whitePairEnd', title: 'Two white pearls on one line', body: 'Going through two adjacent whites in one line, each can only turn on its outer side. So the line turns at both outer cells, and never runs straight past them.' },
    ] },
    { id: 'loop', title: 'Thinking about the whole loop', intro: 'Stuck after the pearls? Look at the loop as a whole.', techs: [
      { id: 'corner', title: 'Corners and dead ends', body: 'A line entering a corner cell has one way out, so it turns there. Any cell a line enters must also be left; a cell with no way out stays empty.' },
      { id: 'smallLoop', title: 'No small loops', body: 'The loop cannot close while pearls are still left. When two line ends sit next to each other, the edge between them is ✕.' },
    ] },
  ],
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Turning one cell after a black pearl: each leg must go straight through the next cell.',
    'Making both sides of a white pearl straight: one side must turn.',
    'Thinking you are done once every pearl is passed: it must be one closed loop.',
    'Keeping ✕ in your head: tap twice to leave a ✕ where you are sure.',
  ],
  tipsTitle: 'Tips',
  tips: [
    'Start with black pearls on the edge: their direction is fixed.',
    'Then whites in rows or along a wall.',
    'Whenever a line end appears, count its ways forward. One way? Draw it.',
    'Stuck? Try a direction; if it breaks, undo and draw the other one.',
    'Draw only what is certain plus ✕ marks. It ends up faster.',
  ],
  ctaTitle: 'Ready to try?', ctaBody: 'Warm up on 6×6 practice, then claim new maps in the 10×10 challenge. Solve someone else\'s map faster than them and it becomes yours.', ctaPlay: 'Play Masyu',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What does Masyu mean?', a: 'It is a puzzle from the Japanese publisher Nikoli, named after the word for "pearl". On PUZZLTHINK the pearls are our stone characters.' },
    { q: 'Does every board have one answer?', a: 'Yes. Every Masyu board here is checked by computer to have exactly one answer, so it can be solved by logic alone.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const NONO_KO: GuideCopy = {
  metaTitle: '노노그램(네모로직) 공략 — 겹치기부터 고급 기술까지 | PUZZLTHINK',
  metaDescription: '노노그램 처음이라면? 숫자 읽는 법, 겹치기, 꽉 찬 줄, 가장자리 밀기, 닿지 않는 칸 지우기 등 실전 풀이 기술을 그림으로 정리했어요.',
  keywords: ['노노그램', '네모로직', 'Nonogram', '노노그램 공략', '노노그램 푸는 법', '피크로스', '그림 퍼즐', '논리 퍼즐'],
  back: '노노그램으로 돌아가기', eyebrow: 'NONOGRAM GUIDE', title: '노노그램 공략', lead: '숫자만 보고 그림을 찾아내는 법.',
  intro: '노노그램(네모로직)은 가로·세로 숫자만 보고 칸을 칠해서 숨은 그림을 찾는 퍼즐이에요. 한 줄씩 "확실한 칸"만 칠해 나가면 찍지 않고도 끝까지 풀려요. 아래 기술은 그 확실한 칸을 찾는 방법이에요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '각 줄의 숫자는 그 줄에 연속으로 칠해진 칸 덩어리의 길이를 순서대로 알려줘요. "3 1"이면 3칸 덩어리, 한 칸 이상 띄고 1칸 덩어리.',
    '덩어리와 덩어리 사이에는 적어도 한 칸이 비어 있어요.',
    '모든 가로줄과 세로줄의 숫자가 맞으면 완성! 그림이 컬러로 빛나요.',
    '칠하면 안 되는 칸에는 ✕를 쳐 두면 헷갈리지 않아요.',
  ],
  principleTitle: '풀이의 두 원칙',
  principles: [
    { title: '한 줄씩, 확실한 칸만', body: '한 줄을 볼 때 "덩어리를 어떻게 놓아도 항상 칠해지는 칸"과 "항상 비는 칸"만 표시해요. 이것만 반복해도 PUZZLTHINK의 모든 노노그램이 풀려요.' },
    { title: '가로 ↔ 세로 번갈아', body: '가로줄에서 칸 하나가 정해지면 그 칸이 속한 세로줄에 새 정보가 생겨요. 방금 바뀐 줄을 따라가면 막힘이 줄어요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '처음 판을 보면 큰 숫자가 있는 줄부터 시작하세요.', techs: [
      { id: 'overlap', title: '겹치기', body: '10칸 줄에 7이면, 덩어리를 왼쪽 끝에 붙여도 오른쪽 끝에 붙여도 가운데 4칸은 항상 칠해져요. "줄 길이 − 숫자"만큼 양쪽에서 빼면 겹치는 칸이 나와요.' },
      { id: 'fullLine', title: '꽉 찬 줄', body: '숫자의 합 + (덩어리 수 − 1)이 줄 길이와 같으면 놓을 방법이 하나뿐이에요. 3 2 3은 3+2+3+2 = 10이라 바로 다 칠할 수 있어요.' },
      { id: 'zeroLine', title: '0인 줄', body: '숫자가 0이면 그 줄은 전부 비어요. 전부 ✕로 지워 두면 세로줄을 볼 때 편해요.' },
      { id: 'multiOverlap', title: '숫자가 여러 개일 때의 겹치기', body: '4 3은 최소 4+1+3 = 8칸이 필요하니 남는 칸은 2칸. 각 덩어리를 왼쪽으로 몰았을 때와 오른쪽으로 몰았을 때 겹치는 칸이 확정이에요.' },
    ] },
    { id: 'advanced', title: '중급 기술', intro: '칠해진 칸이 생기기 시작하면 쓸 수 있는 기술이에요.', techs: [
      { id: 'edgePush', title: '가장자리 밀기', body: '벽에서 두 번째 칸이 칠해졌고 첫 숫자가 3이면, 그 덩어리는 벽에서 멀어질 수 없어요. 그래서 바로 옆 칸까지 확정되고, 닿을 수 없는 먼 칸은 ✕예요.' },
      { id: 'capBlock', title: '완성된 덩어리 막기', body: '숫자 3과 길이가 같은 덩어리가 칠해졌다면 그 덩어리는 끝난 거예요. 양쪽 끝을 바로 ✕로 막으세요.' },
      { id: 'unreachable', title: '닿을 수 없는 칸', body: '숫자가 2 하나뿐인데 6번째 칸이 칠해져 있으면, 덩어리는 5~7번째 안에 있어요. 거기서 먼 칸은 모두 ✕예요.' },
      { id: 'gapTooSmall', title: '너무 좁은 틈', body: '✕ 사이에 낀 1칸짜리 틈에는 3칸 덩어리가 들어갈 수 없어요. 들어갈 수 있는 덩어리가 없는 틈은 모두 ✕예요.' },
    ] },
  ],
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '덩어리의 순서를 잊기 — "2 5"면 왼쪽(위쪽)부터 2, 그다음 5예요.',
    '덩어리 사이 빈칸을 빼먹고 계산하기 — 숫자 사이에는 항상 한 칸 이상 비어요.',
    '감으로 칠하기 — 틀린 칸 하나가 줄줄이 모순을 만들어요. 애매하면 되돌리기!',
    '✕를 안 쓰기 — 빈칸 확정도 칠한 칸만큼 중요한 정보예요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '큰 숫자, 꽉 찬 줄, 0인 줄부터 훑어요.',
    '숫자가 다 맞은 줄은 숫자가 흐려져요. 남은 칸은 바로 ✕로 채우세요.',
    '드래그로 한 줄을 쭉 칠하거나 ✕할 수 있어요. 시작한 칸이 칠해져 있으면 드래그가 지우개가 돼요.',
    '5칸마다 굵은 선이 있어요. 칸 수를 셀 때 기준으로 쓰세요.',
    '막히면 가장 많이 정해진 줄로 돌아가 다시 겹치기를 해 보세요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 5×5로 감을 잡고, 15×15 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '노노그램 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '네모로직과 노노그램은 같은 건가요?', a: '네. 노노그램, 네모로직, 피크로스, 그림 로직은 모두 같은 규칙의 퍼즐을 부르는 이름이에요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. PUZZLTHINK의 노노그램은 한 줄씩 논리로만 풀어서 끝까지 확정되는 맵만 내보내요. 정답도 하나뿐이에요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 제한 없이 풀어 성공하면 그 맵의 주인이 돼요. 다른 사람이 내 기록보다 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const NONO_EN: GuideCopy = {
  metaTitle: 'How to Solve Nonograms (Picross): Rules & Techniques',
  metaDescription: 'How to solve nonograms without guessing: read the clues, use overlap, push from the edges and cross out unreachable cells. Every step is shown in pictures.',
  keywords: ['Nonogram', 'Picross', 'Griddler', 'nonogram guide', 'how to solve nonograms', 'logic puzzle', 'picture puzzle'],
  back: 'Back to Nonogram', eyebrow: 'NONOGRAM GUIDE', title: 'How to Solve Nonograms', lead: 'Find the picture from numbers alone.',
  intro: 'To solve a nonogram, take one row or column at a time and fill only the cells that are filled in every possible placement of its numbers, then cross out the cells that must stay empty and move to the lines that changed. A nonogram, also called Picross, Griddlers or Hanjie, hides a picture behind the numbers beside each row and column. The techniques below are how you find the certain cells without guessing.',
  tocTitle: 'Contents', rulesTitle: 'Rules',
  rules: [
    'The numbers of a line are the lengths of its runs of filled cells, in order. "3 1" means a run of 3, a gap, then a run of 1.',
    'Runs are separated by at least one empty cell.',
    'When every row and column matches its numbers, the picture is done and lights up in colour.',
    'Mark cells that must stay empty with ✕ to keep track.',
  ],
  principleTitle: 'Two principles',
  principles: [
    { title: 'One line, certain cells only', body: 'For a line, mark only the cells that are filled (or empty) in every possible placement of its runs. Repeating this solves every nonogram on PUZZLTHINK.' },
    { title: 'Rows ↔ columns', body: 'A cell found in a row gives its column new information. Follow the lines that just changed.' },
  ],
  sections: [
    { id: 'basic', title: 'Basics', intro: 'Start with the lines that have big numbers.', techs: [
      { id: 'overlap', title: 'Overlap', body: 'A 7 in a line of 10: whether the run sits at the left or the right end, the middle 4 cells are filled. Take "line length − number" off both ends.' },
      { id: 'fullLine', title: 'Full lines', body: 'If the numbers plus one gap between each fill the line exactly, there is only one placement. 3 2 3 → 3+2+3+2 = 10.' },
      { id: 'zeroLine', title: 'Zero lines', body: 'A 0 means the whole line is empty. Cross it out: it helps when reading the columns.' },
      { id: 'multiOverlap', title: 'Overlap with several numbers', body: '4 3 needs at least 4+1+3 = 8 cells, leaving 2 to spare. Push every run left, then right: cells covered both times are filled.' },
    ] },
    { id: 'advanced', title: 'Next steps', intro: 'Once some cells are filled:', techs: [
      { id: 'edgePush', title: 'Pushing from the edge', body: 'The second cell is filled and the first number is 3: that run cannot move away from the wall, so the next cell is filled too and far cells are ✕.' },
      { id: 'capBlock', title: 'Capping a finished run', body: 'A filled run as long as its number is complete. Put ✕ at both ends.' },
      { id: 'unreachable', title: 'Unreachable cells', body: 'A single 2 with cell 6 filled: the run lies within cells 5–7. Everything else is ✕.' },
      { id: 'gapTooSmall', title: 'Gaps too small', body: 'A one-cell gap between ✕ marks cannot hold a run of 3. Any gap no run fits in is ✕.' },
    ] },
  ],
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Forgetting the order: "2 5" means 2 first (left / top), then 5.',
    'Forgetting the gap between runs when counting.',
    'Filling by feel: one wrong cell causes a chain of contradictions. Undo when unsure.',
    'Skipping ✕ marks: empty cells are information too.',
  ],
  tipsTitle: 'Tips',
  tips: [
    'Scan for big numbers, full lines and zero lines first.',
    'A line whose numbers are met fades its numbers: cross out the rest.',
    'Drag to fill or ✕ a whole run. Starting on a filled cell makes the drag erase.',
    'Thick lines every 5 cells help you count.',
    'Stuck? Go back to the most decided line and redo the overlap.',
  ],
  ctaTitle: 'Ready to try?', ctaBody: 'Warm up on 5×5 practice, then claim new maps in the 15×15 challenge. Solve someone else\'s map faster than them and it becomes yours.', ctaPlay: 'Play Nonogram',
  faqTitle: 'FAQ',
  faq: [
    { q: 'Are Picross and nonograms the same?', a: 'Yes. Nonogram, Picross, Griddlers, Hanjie and Paint by Numbers are names for the same puzzle.' },
    { q: 'Where do I start on a nonogram?', a: 'With the longest runs. In a line of 10 cells, a run of 7 always covers the middle 4 cells wherever it sits, so those can be filled at once. Lines whose numbers and gaps take up the whole line can be filled completely.' },
    { q: 'Do I ever need to guess?', a: 'No. Every nonogram here is solvable line by line with logic alone, and has exactly one answer.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const STAR_KO: GuideCopy = {
  metaTitle: '스타배틀(Star Battle) 공략 — 바둑알 배치 규칙과 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '스타배틀 처음이라면? 줄·구역마다 하나, 붙으면 안 되는 규칙부터 작은 구역, 한 줄에 갇힌 구역, 두 구역·두 줄 같은 실전 풀이 기술을 그림으로 정리했어요.',
  keywords: ['스타배틀', 'Star Battle', '스타배틀 공략', '스타배틀 푸는 법', '퀸 퍼즐 공략', '별 배치 퍼즐', '논리 퍼즐'],
  back: '스타배틀로 돌아가기', eyebrow: 'STAR BATTLE GUIDE', title: '스타배틀 공략', lead: '놓을 곳보다, 못 놓을 곳을 먼저.',
  intro: '스타배틀은 줄마다, 구역마다 바둑알을 하나씩 놓는 퍼즐이에요. 잘 푸는 사람은 바둑알을 어디에 놓을지보다 어디에 못 놓는지를 먼저 찾아요. ✕가 쌓이면 바둑알 자리는 저절로 하나만 남거든요. 아래 기술 여섯 개면 10×10 챌린지도 찍지 않고 풀 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    'N×N 판에 바둑알 N개를 놓아요. 판은 색깔이 다른 구역 N개로 나뉘어 있어요.',
    '가로줄마다, 세로줄마다, 색깔 구역마다 바둑알이 정확히 하나씩 있어야 해요.',
    '바둑알끼리는 가로·세로·대각선 어느 방향으로도 맞닿으면 안 돼요.',
    '바둑알이 올 수 없는 칸은 ✕로 지워 두세요. 남은 칸이 곧 답이에요.',
  ],
  principleTitle: '그림으로 보는 두 규칙',
  principles: [
    { title: '줄·세로줄·구역에 하나', body: '바둑알을 하나 놓으면 그 가로줄, 그 세로줄, 그 색깔 구역에는 더 놓을 수 없어요. 금색 ✕가 한 알이 지우는 칸이에요.' },
    { title: '주변 8칸은 비워 두기', body: '바둑알은 대각선으로도 붙으면 안 돼요. 그래서 한 알을 놓으면 둘러싼 8칸이 모두 ✕가 돼요. 이 규칙이 구역 모양 기술의 바탕이에요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '판을 처음 볼 때 가장 먼저 찾는 패턴이에요.', techs: [
      { id: 'confinedRow', title: '한 줄에 갇힌 구역', body: '빨간 구역이 가로줄 하나 안에만 있어요. 이 구역의 바둑알은 반드시 그 줄에 놓이니, 그 줄의 바둑알 자리는 이미 찼어요. 같은 줄의 다른 구역 칸은 모두 ✕. 세로줄에 갇힌 구역도 똑같아요.' },
      { id: 'rowOneRegion', title: '한 구역뿐인 줄', body: '반대로, 어떤 줄이 통째로 한 구역이면 그 줄의 바둑알이 곧 그 구역의 바둑알이에요. 그래서 그 구역이 줄 밖으로 뻗은 칸은 모두 ✕예요. ✕를 지우다 보면 줄의 남은 칸이 한 구역만 남는 경우가 많아요.' },
      { id: 'smallRegion', title: '두 칸짜리 구역', body: '두 칸 중 어디에 바둑알이 놓이든, 두 칸 모두와 맞닿는 칸에는 바둑알이 올 수 없어요. 세로로 긴 두 칸이면 양옆 네 칸이 ✕예요.' },
    ] },
    { id: 'shape', title: '구역 모양 기술', intro: '구역의 모양만 보고 주변 칸을 지우는 기술이에요.', techs: [
      { id: 'lShape', title: 'ㄱ자 세 칸 구역', body: '세 칸 모두와 맞닿는 칸이 하나 있어요(금색). 거기에 바둑알을 놓으면 구역 전체가 지워지니, 그 칸은 ✕예요. 2×2 안에 들어가는 구역은 항상 이런 칸이 생겨요.' },
      { id: 'blocker', title: '구역을 막는 칸', body: '어떤 칸에 바둑알을 놓았을 때 한 구역의 남은 칸이 전부 지워진다면, 그 칸은 ✕예요. 가로로 세 칸인 구역의 가운데 위·아래 칸이 대표적이에요.' },
    ] },
    { id: 'advanced', title: '고급 기술', intro: '막혔을 때 꺼내는 세기 기술이에요.', techs: [
      { id: 'twoRows', title: '두 구역, 두 줄', body: '두 구역(빨강·노랑)이 가로줄 두 개 안에 모두 들어 있어요. 이 두 줄에는 바둑알이 두 개뿐인데, 두 구역이 하나씩 가져가야 해요. 그래서 두 줄의 다른 구역 칸은 모두 ✕예요. 세 구역·세 줄, 세로줄에서도 똑같이 쓸 수 있어요.' },
    ] },
  ],
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '대각선을 잊기 — 바둑알은 모서리끼리도 붙으면 안 돼요.',
    '바둑알부터 놓기 — 확실하지 않으면 ✕부터 지우세요. 틀린 바둑알 하나가 판 전체를 꼬이게 해요.',
    '세로줄 확인을 빼먹기 — 가로줄에서 쓴 기술은 세로줄에서도 그대로 통해요.',
    '구역 경계를 잘못 보기 — 굵은 선이 구역의 경계예요. 색이 비슷하면 굵은 선을 따라가 보세요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '가장 작은 구역부터 보세요. 칸이 적을수록 지울 칸이 많아요.',
    '바둑알을 놓자마자 줄·세로줄·구역·주변 8칸을 ✕로 지우세요. 드래그하면 한 번에 그어져요.',
    '한 줄에 갇힌 구역이 보이면 그 줄은 바로 정리돼요.',
    '찡그린 돌이 보이면 그 돌이 다른 돌과 겹친 거예요. 되돌리기(Ctrl/⌘+Z)로 바로잡아요.',
    '막히면 두 구역이 두 줄 안에 들어가는 곳이 없는지 세어 보세요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 6×6으로 감을 잡고, 10×10 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '스타배틀 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '스타배틀은 어떤 퍼즐인가요?', a: '별을 놓는 논리 퍼즐 장르로, 세계 퍼즐 대회에서도 자주 나와요. 별 하나 버전은 \'퀸 퍼즐\'이라는 이름으로도 알려져 있어요. PUZZLTHINK에서는 별 대신 바둑알 캐릭터를 놓아요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. 모든 맵은 정답이 하나뿐인지 컴퓨터로 확인한 뒤에 나와요. 논리만으로 끝까지 풀 수 있어요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀어 성공하면 그 맵의 주인이 돼요. 다른 사람이 내 기록보다 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const STAR_EN: GuideCopy = {
  metaTitle: 'How to Solve Star Battle (Queens): Rules & Techniques',
  metaDescription: 'Star Battle rules and six techniques that solve it without guessing: small regions, regions stuck in one row, two regions in two rows and more, in pictures.',
  keywords: ['Star Battle', 'Star Battle guide', 'how to solve Star Battle', 'queens puzzle tips', 'Two Not Touch', 'logic puzzle'],
  back: 'Back to Star Battle', eyebrow: 'STAR BATTLE GUIDE', title: 'How to Solve Star Battle Puzzles', lead: 'Find where stones can\'t go first.',
  intro: 'Star Battle asks for one stone in every row, column and region. Good solvers look for where a stone cannot go before where it can: as ✕ marks pile up, each stone is left with a single place. The six techniques below are enough to solve the 10×10 challenge without guessing.',
  tocTitle: 'Contents', rulesTitle: 'Rules',
  rules: [
    'Place N stones on an N×N board divided into N coloured regions.',
    'Every row, every column and every region holds exactly one stone.',
    'Stones may not touch, horizontally, vertically or diagonally.',
    'Cross out cells that cannot hold a stone. What is left is the answer.',
  ],
  principleTitle: 'Two rules in pictures',
  principles: [
    { title: 'One per row, column and region', body: 'A stone fills its row, its column and its region. The gold ✕ marks are the cells one stone rules out.' },
    { title: 'Keep the 8 neighbours empty', body: 'Stones never touch, not even diagonally, so every stone rules out the 8 cells around it. The shape techniques build on this.' },
  ],
  sections: [
    { id: 'basic', title: 'Basics', intro: 'The first patterns to look for on a new board.', techs: [
      { id: 'confinedRow', title: 'A region inside one row', body: 'The red region lies within a single row, so its stone is in that row and the row\'s stone is taken. Every other cell of the row is ✕. The same works for columns.' },
      { id: 'rowOneRegion', title: 'A row of one region', body: 'The other way round: if a row is all one region, the row\'s stone is that region\'s stone, so the region\'s cells outside the row are ✕. Crossing out often leaves a row with only one region.' },
      { id: 'smallRegion', title: 'Two-cell regions', body: 'Wherever the stone goes, any cell touching both cells cannot hold a stone. For a vertical domino, the four cells beside it are ✕.' },
    ] },
    { id: 'shape', title: 'Shape techniques', intro: 'Rule out cells from a region\'s shape alone.', techs: [
      { id: 'lShape', title: 'L-shaped three cells', body: 'One cell touches all three (gold). A stone there would wipe out the whole region, so it is ✕. Any region that fits in a 2×2 square has such a cell.' },
      { id: 'blocker', title: 'Cells that block a region', body: 'If a stone on a cell would cross out every remaining cell of some region, that cell is ✕. The cells above and below the middle of a three-cell row are the classic case.' },
    ] },
    { id: 'advanced', title: 'Advanced', intro: 'A counting trick for when you are stuck.', techs: [
      { id: 'twoRows', title: 'Two regions, two rows', body: 'Two regions (red and yellow) fit entirely inside two rows. Those rows hold only two stones and both regions need one, so every other cell in the two rows is ✕. It works for three regions in three rows, and for columns.' },
    ] },
  ],
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Forgetting diagonals: stones may not touch corner to corner.',
    'Placing stones first: when unsure, cross out instead. One wrong stone tangles the whole board.',
    'Skipping the columns: every row technique works on columns too.',
    'Misreading borders: thick lines mark regions. Follow them when colours look alike.',
  ],
  tipsTitle: 'Tips',
  tips: [
    'Start with the smallest region: fewer cells, more to cross out.',
    'Right after placing a stone, ✕ its row, column, region and 8 neighbours. Drag to mark many at once.',
    'A region stuck in one row clears that row immediately.',
    'A worried stone overlaps another. Undo (Ctrl/⌘+Z) and fix it.',
    'Stuck? Count: do two regions fit inside two rows somewhere?',
  ],
  ctaTitle: 'Ready to try?', ctaBody: 'Warm up on 6×6 practice, then claim new maps in the 10×10 challenge. Solve someone else\'s map faster than them and it becomes yours.', ctaPlay: 'Play Star Battle',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What is Star Battle?', a: 'A logic puzzle genre where you place stars, often seen at world puzzle championships. The one-star version is also known as the queens puzzle. Here you place our stone characters instead.' },
    { q: 'Do I ever need to guess?', a: 'No. Every board is checked by computer to have exactly one answer, so logic alone gets you to the end.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const BIN_KO: GuideCopy = {
  metaTitle: '비나이로(Binairo) 공략 — 흑돌·백돌 배치 규칙과 풀이 기술 | PUZZLTHINK',
  metaDescription: '비나이로(타쿠주) 처음이라면? 세 개 연속 금지, 반반 규칙, =·× 표시 읽는 법, 가장자리 기술까지 흑돌·백돌 그림으로 정리했어요.',
  keywords: ['비나이로', 'Binairo', '타쿠주', 'Takuzu', '비나이로 공략', '흑백 퍼즐', '0 1 퍼즐', '논리 퍼즐'],
  back: '비나이로로 돌아가기', eyebrow: 'BINAIRO GUIDE', title: '비나이로 공략', lead: '셋은 안 되고, 반은 반.',
  intro: '비나이로는 판을 흑돌과 백돌로 채우는 퍼즐이에요. 같은 색이 세 개 연속되면 안 되고, 줄마다 흑과 백이 반씩이어야 해요. 규칙은 두 줄이지만 몇 가지 패턴만 알면 한 칸씩 저절로 정해져요. PUZZLTHINK의 맵은 찍지 않고 논리로만 끝까지 풀리는 것만 내보내요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '모든 칸을 흑돌 또는 백돌로 채워요. 처음부터 놓인 돌(파란 점)은 바꿀 수 없어요.',
    '가로·세로로 같은 색이 세 개 이상 연속되면 안 돼요.',
    '각 가로줄과 세로줄에는 흑돌과 백돌이 같은 개수만큼 들어가요.',
    '두 칸 사이의 = 는 같은 색, × 는 다른 색이라는 뜻이에요.',
  ],
  principleTitle: '두 가지 원리',
  principles: [
    { title: '연속 세 개 금지', body: '같은 색 두 개가 붙어 있거나 한 칸 띄어 있으면, 그 옆과 사이는 반대 색이 돼요. 가장 자주 쓰는 기술이에요.' },
    { title: '반반 맞추기', body: '줄의 한 색이 이미 반을 채웠다면 나머지 칸은 모두 반대 색이에요. 줄을 셀 때는 남은 칸 수도 같이 보세요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '판을 보자마자 찾는 패턴이에요.', techs: [
      { id: 'binPair', title: '붙은 두 개의 양옆', body: '흑돌 두 개가 붙어 있으면 그 양옆은 백돌이에요. 흑이 셋 이어지면 안 되니까요.' },
      { id: 'binGap', title: '한 칸 띈 두 개의 사이', body: '흑·빈칸·흑이면 가운데는 백돌이에요. 흑을 넣으면 세 개가 되니까요.' },
      { id: 'binCount', title: '반을 채운 줄', body: '6칸 줄에 흑돌이 3개면 흑은 다 찼어요. 나머지 빈칸은 모두 백돌이에요.' },
    ] },
    { id: 'signs', title: '표시 읽기', intro: '= 와 × 는 두 칸을 묶어 주는 힌트예요.', techs: [
      { id: 'binSign', title: '= 와 ×', body: '한쪽 색을 알면 반대쪽도 바로 정해져요. = 면 같은 색, × 면 다른 색이에요. 두 칸 모두 비어 있어도 "둘이 같다/다르다"는 정보로 줄의 개수를 셀 때 쓸 수 있어요.' },
    ] },
    { id: 'advanced', title: '중급 기술', intro: '기본 기술이 막히면 줄 전체의 개수를 따져 보세요.', techs: [
      { id: 'binEdge', title: '남은 두 칸 나누기', body: '세로줄에 흑 2개·백 2개가 있고 두 칸이 남았다면 흑과 백이 하나씩 들어가요. 백백 바로 다음 칸에 백을 넣으면 세 개가 되니 그 칸은 흑, 남은 칸은 백이에요.' },
    ] },
  ],
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '세로줄 확인을 빼먹기 — 가로줄만 맞추다 보면 세로에서 세 개가 생겨요.',
    '반반 규칙을 잊기 — 세 개 연속만 피하면 끝이 아니에요. 줄마다 개수가 같아야 해요.',
    '감으로 채우기 — 틀린 돌 하나가 줄줄이 모순을 만들어요. 애매하면 되돌리기!',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '붙은 두 개와 한 칸 띈 두 개부터 훑어요. 판의 절반은 이걸로 풀려요.',
    '탭할 때마다 흑 → 백 → 지우기 순서로 바뀌어요.',
    '찡그린 돌이 보이면 세 개 연속이거나 줄의 개수가 넘친 거예요.',
    '줄을 하나 다 채우면 그 줄과 엇갈리는 줄들을 다시 보세요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 6×6으로 감을 잡고, 8×8 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '비나이로 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '비나이로와 타쿠주는 같은 퍼즐인가요?', a: '네. 비나이로, 타쿠주, 바이너리 퍼즐은 모두 같은 규칙의 퍼즐을 부르는 이름이에요. PUZZLTHINK에서는 0과 1 대신 흑돌과 백돌을 놓아요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. 모든 맵은 위의 기술만으로 끝까지 풀리는 것만 골라 내보내요. 정답도 하나뿐이에요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀면 그 맵의 주인이 되고, 다른 사람이 더 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const BIN_EN: GuideCopy = {
  metaTitle: 'How to Solve Takuzu (Binairo): Rules & Techniques',
  metaDescription: 'Takuzu, also called Binairo or the binary puzzle, step by step: no three in a row, half and half, and how to read = and × signs, explained in pictures.',
  keywords: ['Binairo', 'Takuzu', 'binary puzzle', 'Binairo guide', 'how to solve Takuzu', 'logic puzzle'],
  back: 'Back to Binairo', eyebrow: 'BINAIRO GUIDE', title: 'How to Solve Takuzu (Binairo)', lead: 'Never three, always half.',
  intro: 'Binairo fills a board with black and white stones: never three of a colour in a row, and every line half black, half white. Two rules, and a few patterns decide the cells one by one. Every board here is solvable by logic alone.',
  tocTitle: 'Contents', rulesTitle: 'Rules',
  rules: [
    'Fill every cell with a black or white stone. Starting stones (blue dot) cannot change.',
    'No three of the same colour in a row, across or down.',
    'Every row and column holds as many black as white stones.',
    'An = between two cells means the same colour; × means different colours.',
  ],
  principleTitle: 'Two principles',
  principles: [
    { title: 'Never three', body: 'Two of a colour side by side, or one cell apart, force the opposite colour next to them or between them.' },
    { title: 'Half and half', body: 'Once a line has half of one colour, every empty cell in it is the other colour.' },
  ],
  sections: [
    { id: 'basic', title: 'Basics', intro: 'Patterns to spot first.', techs: [
      { id: 'binPair', title: 'Around a pair', body: 'Two black stones side by side: both neighbours are white, or there would be three black.' },
      { id: 'binGap', title: 'Between two', body: 'Black, empty, black: the middle is white.' },
      { id: 'binCount', title: 'Half full', body: 'Three black stones in a line of six: black is done, every empty cell is white.' },
    ] },
    { id: 'signs', title: 'Reading the signs', intro: '= and × tie two cells together.', techs: [
      { id: 'binSign', title: '= and ×', body: 'Know one side and the other follows: = same colour, × different. Even with both empty, the pair still counts as one of each (×) or two of one colour (=) when you count a line.' },
    ] },
    { id: 'advanced', title: 'Next steps', intro: 'When the basics stall, count whole lines.', techs: [
      { id: 'binEdge', title: 'Splitting the last two', body: 'A column with two black, two white and two cells left takes one of each. White right after two whites would make three, so that cell is black and the other one white.' },
    ] },
  ],
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Checking only rows: three in a column is just as wrong.',
    'Forgetting the counts: avoiding three is not enough, each line must be half and half.',
    'Guessing: one wrong stone causes a chain of contradictions. Undo when unsure.',
  ],
  tipsTitle: 'Tips',
  tips: [
    'Scan for pairs and gaps first: they solve half the board.',
    'Each tap cycles black → white → empty.',
    'A worried stone is part of three in a row or an over-full line.',
    'Finished a line? Look again at the lines that cross it.',
  ],
  ctaTitle: 'Ready to try?', ctaBody: 'Warm up on 6×6 practice, then claim new maps in the 8×8 challenge. Solve someone else\'s map faster than them and it becomes yours.', ctaPlay: 'Play Binairo',
  faqTitle: 'FAQ',
  faq: [
    { q: 'Are Binairo and Takuzu the same?', a: 'Yes. Binairo, Takuzu and binary puzzles are names for the same rules. Here you place black and white stones instead of 0 and 1.' },
    { q: 'Do I ever need to guess?', a: 'No. Every board is solvable with the techniques above, and has exactly one answer.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const PATH_KO: GuideCopy = {
  metaTitle: '한붓길 공략 — 숫자 순서대로 모든 칸 지나기 풀이 기술 | PUZZLTHINK',
  metaDescription: '한붓길(숫자 한붓그리기) 처음이라면? 시작과 끝, 모서리, 막다른 칸, 숫자 순서, 판 쪼개짐 금지까지 그림으로 정리했어요.',
  keywords: ['한붓길', '한붓그리기 퍼즐', '숫자 길 퍼즐', '모든 칸 지나기', '경로 퍼즐', '논리 퍼즐'],
  back: '한붓길로 돌아가기', eyebrow: 'ONE STROKE GUIDE', title: '한붓길 공략', lead: '1부터 끝까지, 모든 칸을 한 번씩.',
  intro: '한붓길은 1에서 출발해 숫자를 차례대로 지나 마지막 숫자에서 끝나는 선 하나를 그리는 퍼즐이에요. 선은 모든 칸을 딱 한 번씩 지나야 해요. 손가락으로 쭉 긋는 맛이 있지만, 막다른 칸 하나 때문에 막히기 쉬워요. 아래 기술이면 7×7 챌린지도 끝까지 그릴 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '1이 적힌 돌에서 시작해, 가로·세로로만 움직이며 선 하나를 그려요.',
    '숫자 돌은 2, 3, 4… 순서대로 지나야 하고, 마지막 숫자에서 끝나요.',
    '모든 칸을 정확히 한 번씩 지나야 해요. 갈림길이나 교차는 안 돼요.',
  ],
  principleTitle: '두 가지 원리',
  principles: [
    { title: '모든 칸은 들어오고 나가야 해요', body: '시작과 끝을 뺀 모든 칸은 선이 들어왔다가 나가요. 그래서 열린 면이 두 개뿐인 칸은 그 두 면으로 바로 정해져요.' },
    { title: '숫자는 순서표예요', body: '선은 다음 숫자보다 큰 숫자를 먼저 밟을 수 없어요. 숫자 사이의 거리와 남은 칸 수를 함께 보세요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '처음 볼 때 확정되는 곳이에요.', techs: [
      { id: 'pathEnds', title: '1 옆의 모서리', body: '모서리 칸은 이웃이 둘뿐이라 선이 그 둘을 모두 써서 지나가야 해요. 1이 모서리 바로 옆이면, 1에서 모서리로 들어가 꺾어 나가는 길이 정해져요.' },
      { id: 'pathCorner', title: '모서리 칸', body: '모서리 칸은 열린 면이 두 개뿐이에요. 시작이나 끝이 아니라면 그 두 면으로 반드시 꺾여 지나가요.' },
    ] },
    { id: 'middle', title: '중급 기술', intro: '선이 길어질수록 남은 칸의 모양이 중요해져요.', techs: [
      { id: 'pathForced', title: '막다른 칸 피하기', body: '선이 지나가면서 어떤 칸의 열린 면이 두 개만 남으면, 그 칸은 그 두 면으로 지나가야 해요. 지금 안 들어가면 영영 못 들어가요.' },
      { id: 'pathOrder', title: '숫자 순서 지키기', body: '1 다음은 2예요. 3을 먼저 밟는 길은 막히고(✕), 2로 가는 길이 정해져요.' },
      { id: 'pathSplit', title: '판을 두 동강 내지 않기', body: '여기서 아래로 내려가면 왼쪽 아래 두 칸이 나머지와 끊겨 다시 갈 수 없어요(✕). 남은 칸이 한 덩어리로 이어지도록 그리세요.' },
    ] },
  ],
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '구석을 남겨 두기 — 나중에 들어갈 길이 없어져요. 구석과 벽 쪽 칸부터 채우세요.',
    '숫자만 이으려고 하기 — 숫자를 다 지나도 빈칸이 남으면 정답이 아니에요.',
    '큰 숫자를 먼저 밟기 — 순서를 어긴 숫자에는 빨간 테두리가 생겨요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '칸에서 칸으로 드래그하면 선이 쭉 그려져요. 선 위에서 시작하면 지우개가 돼요.',
    '1에서 끊김 없이 이어진 선만 진하게 보여요. 떨어진 조각은 흐리게 보여요.',
    '두 칸 사이를 탭하면 선 → ✕ → 지우기. 확실히 안 가는 곳은 ✕로 막아 두세요.',
    '막히면 열린 면이 두 개뿐인 칸을 찾아보세요.',
  ],
  ctaTitle: '이제 직접 그려 볼까요?', ctaBody: '연습 5×5로 감을 잡고, 7×7 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '한붓길 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '한붓길은 어떤 퍼즐인가요?', a: '숫자 순서대로 모든 칸을 한 번씩 지나는 한붓그리기 퍼즐이에요. 요즘 매일 푸는 짧은 퍼즐로 인기가 많은 장르예요.' },
    { q: '정답이 여러 개일 수도 있나요?', a: '아니요. 모든 맵은 컴퓨터로 정답 길이 하나뿐인지 확인한 뒤에 나와요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀면 그 맵의 주인이 되고, 다른 사람이 더 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const PATH_EN: GuideCopy = {
  metaTitle: 'One Stroke Guide: Visit Every Cell in Number Order',
  metaDescription: 'New to number path puzzles? Start and end, corners, dead ends, number order and keeping the board in one piece, explained with pictures.',
  keywords: ['One Stroke', 'number path puzzle', 'Hamiltonian path puzzle', 'visit every cell', 'path puzzle', 'logic puzzle'],
  back: 'Back to One Stroke', eyebrow: 'ONE STROKE GUIDE', title: 'One Stroke Guide', lead: 'From 1 to the end, every cell once.',
  intro: 'Draw one line from 1 through the numbers in order, ending on the last number, and pass every cell exactly once. Drawing feels great, but a single dead-end cell can trap you. These techniques get you through the 7×7 challenge.',
  tocTitle: 'Contents', rulesTitle: 'Rules',
  rules: [
    'Start on stone 1 and draw one line, moving across or down only.',
    'Pass the numbered stones in order (2, 3, 4…) and end on the last number.',
    'Visit every cell exactly once. No branches or crossings.',
  ],
  principleTitle: 'Two principles',
  principles: [
    { title: 'Every cell is entered and left', body: 'Apart from the start and the end, the line enters and leaves every cell, so a cell with only two open sides uses both.' },
    { title: 'Numbers are a schedule', body: 'The line can never step on a later number before the next one. Compare distances with the cells left.' },
  ],
  sections: [
    { id: 'basic', title: 'Basics', intro: 'What is settled at first sight.', techs: [
      { id: 'pathEnds', title: 'A corner next to 1', body: 'A corner has only two neighbours, and the line must use both. When 1 sits next to a corner, the line goes from 1 into the corner and turns out of it.' },
      { id: 'pathCorner', title: 'Corner cells', body: 'A corner has only two open sides. Unless it is the start or the end, the line turns through both.' },
    ] },
    { id: 'middle', title: 'Next steps', intro: 'As the line grows, the shape of what is left matters.', techs: [
      { id: 'pathForced', title: 'Avoid dead ends', body: 'When a cell is left with only two open sides, the line must pass through both now, or never.' },
      { id: 'pathOrder', title: 'Keep the order', body: 'After 1 comes 2. The way that reaches 3 first is closed (✕), which fixes the way to 2.' },
      { id: 'pathSplit', title: 'Don\'t cut the board in two', body: 'Going down here would cut the two bottom-left cells off from the rest for good (✕). Keep the empty cells in one piece.' },
    ] },
  ],
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Leaving corners for later: there will be no way in. Fill corners and walls early.',
    'Only joining numbers: empty cells left over mean it is not solved.',
    'Stepping on a later number: it gets a red ring.',
  ],
  tipsTitle: 'Tips',
  tips: [
    'Drag from cell to cell to draw; a drag starting on a line erases.',
    'Only the unbroken run from 1 is drawn bright; loose pieces are faded.',
    'Tap between two cells to cycle line → ✕ → empty, and block what is certain.',
    'Stuck? Look for cells with only two open sides.',
  ],
  ctaTitle: 'Ready to draw?', ctaBody: 'Warm up on 5×5 practice, then claim new maps in the 7×7 challenge. Solve someone else\'s map faster than them and it becomes yours.', ctaPlay: 'Play One Stroke',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What kind of puzzle is One Stroke?', a: 'A number path puzzle: one line visiting every cell once, passing the numbers in order. It is a popular daily puzzle genre.' },
    { q: 'Can a board have more than one answer?', a: 'No. Every board is checked by computer to have exactly one route.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const LINK_KO: GuideCopy = {
  metaTitle: '컬러 잇기 공략 — 같은 색 돌 잇기 퍼즐 풀이 기술 | PUZZLTHINK',
  metaDescription: '컬러 잇기(넘버링크·아루코네) 처음이라면? 벽 따라가기, 모서리, 빈칸 남기지 않기, 길 막지 않기까지 그림으로 정리했어요.',
  keywords: ['컬러 잇기', '색 잇기 퍼즐', '넘버링크', '아루코네', '선 잇기 퍼즐', '같은 색 잇기', '논리 퍼즐'],
  back: '컬러 잇기로 돌아가기', eyebrow: 'COLOR LINK GUIDE', title: '컬러 잇기 공략', lead: '같은 색끼리, 빈칸 없이.',
  intro: '컬러 잇기는 같은 색 바둑알 두 개를 선으로 잇는 퍼즐이에요. 선은 서로 겹치거나 갈라지면 안 되고, 모든 선을 다 그렸을 때 판이 빈칸 없이 꽉 차야 해요. 남녀노소 바로 이해하는 규칙이지만, 판을 꽉 채우는 조건 덕분에 길이 하나로 정해져요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '같은 색 바둑알 두 개를 선 하나로 이어요. 선은 칸의 가운데를 가로·세로로 지나요.',
    '선끼리 겹치거나 교차하거나 갈라지면 안 돼요.',
    '모든 칸이 어떤 선이든 하나에 채워져야 해요.',
  ],
  principleTitle: '두 가지 원리',
  principles: [
    { title: '꽉 채우기', body: '빈칸이 남으면 정답이 아니에요. 그래서 바깥쪽 칸, 구석 칸을 누가 채울지부터 생각하면 길이 정해져요.' },
    { title: '길 막지 않기', body: '어떤 선을 그었을 때 다른 색 두 돌이 서로 못 만나게 되면 그 선은 틀린 거예요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '판의 가장자리에서 시작해요.', techs: [
      { id: 'linkEdge', title: '벽을 따라가는 짝', body: '같은 색 두 돌이 같은 벽에 붙어 있고 그 사이를 막는 게 없으면, 보통 벽을 따라 바로 이어져요.' },
      { id: 'linkCorner', title: '모서리 칸', body: '모서리 칸은 이웃이 둘뿐이에요. 돌이 없는 모서리는 그 두 이웃을 지나는 선이 꺾여서 채워요.' },
    ] },
    { id: 'middle', title: '중급 기술', intro: '빈칸이 남지 않는지 늘 확인하세요.', techs: [
      { id: 'linkFill', title: '바로 잇지 말고 돌아가기', body: '두 돌이 붙어 있어도 바로 이으면 나머지 칸이 비어요. 판을 꽉 채우려면 빙 돌아가는 길이 정답이에요. 다른 색이 채울 수 없는 칸은 가까운 색이 돌아서 채워야 해요.' },
    ] },
  ],
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '가장 짧은 길로만 잇기 — 빈칸이 남으면 정답이 아니에요. 돌아가는 길이 정답일 때가 많아요.',
    '한 색만 계속 그리기 — 다른 짝의 길을 막기 쉬워요. 여러 색을 번갈아 보세요.',
    '구석을 비워 두기 — 나중에 채울 선이 없어져요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '돌에서 시작해 칸에서 칸으로 드래그하면 그 색 선이 그려져요. 선 위에서 시작하면 지우개가 돼요.',
    '선이 채운 칸은 그 색으로 옅게 칠해져서 빈칸이 한눈에 보여요.',
    '찡그린 돌은 선이 갈라졌거나 다른 색과 이어진 거예요.',
    '막히면 구석과 벽 쪽 빈칸을 누가 채울 수 있는지 따져 보세요.',
  ],
  ctaTitle: '이제 직접 이어 볼까요?', ctaBody: '연습 5×5로 감을 잡고, 7×7 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '컬러 잇기 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '컬러 잇기는 어떤 퍼즐인가요?', a: '넘버링크·아루코네로 알려진 선 잇기 퍼즐을 색깔 바둑알로 옮긴 거예요. 같은 색끼리 잇고 판을 꽉 채우면 돼요.' },
    { q: '정답이 여러 개일 수도 있나요?', a: '아니요. 판을 꽉 채우는 방법이 딱 하나인 맵만 컴퓨터로 확인해서 내보내요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀면 그 맵의 주인이 되고, 다른 사람이 더 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const LINK_EN: GuideCopy = {
  metaTitle: 'How to Solve Numberlink (Color Link): Rules & Techniques',
  metaDescription: 'New to Numberlink (Arukone)? Pairs along walls, corners, leaving no empty cell and not blocking other pairs, explained with pictures.',
  keywords: ['Color Link', 'Numberlink', 'Arukone', 'connect the dots puzzle', 'colour pairs puzzle', 'logic puzzle'],
  back: 'Back to Color Link', eyebrow: 'COLOR LINK GUIDE', title: 'How to Solve Color Link (Numberlink)', lead: 'Same colours together, no cell left empty.',
  intro: 'Join each pair of same-coloured stones with a line. Lines never cross or branch, and together they must fill every cell. Anyone gets the rules at once, and the fill rule is what makes each board have exactly one answer.',
  tocTitle: 'Contents', rulesTitle: 'Rules',
  rules: [
    'Join the two stones of each colour with one line through cell centers, across or down.',
    'Lines never overlap, cross or branch.',
    'Every cell must be covered by some line.',
  ],
  principleTitle: 'Two principles',
  principles: [
    { title: 'Fill everything', body: 'Empty cells mean it is not solved, so ask who can fill the outer and corner cells first.' },
    { title: 'Don\'t block', body: 'A line that stops another pair from ever meeting is wrong.' },
  ],
  sections: [
    { id: 'basic', title: 'Basics', intro: 'Start from the edges.', techs: [
      { id: 'linkEdge', title: 'Pairs along a wall', body: 'Two stones of a colour on the same wall with nothing between them usually join straight along it.' },
      { id: 'linkCorner', title: 'Corner cells', body: 'A corner has only two neighbours. An empty corner is filled by a line turning through both.' },
    ] },
    { id: 'middle', title: 'Next steps', intro: 'Always check that no cell is left empty.', techs: [
      { id: 'linkFill', title: 'Go around, not across', body: 'Even when two stones touch, joining them directly leaves cells empty. To fill the board the line goes the long way round. Cells no other colour can reach must be filled by the nearest one going around.' },
    ] },
  ],
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Always taking the shortest way: empty cells mean it is wrong; the long way is often right.',
    'Drawing one colour at a time: it is easy to block another pair. Look at several at once.',
    'Leaving corners empty: no line may be able to reach them later.',
  ],
  tipsTitle: 'Tips',
  tips: [
    'Drag from a stone, cell to cell, to draw its colour; starting on a line erases.',
    'Covered cells are tinted with their line\'s colour, so gaps stand out.',
    'A worried stone has a branching line or one joined to another colour.',
    'Stuck? Ask who can fill each corner and wall cell.',
  ],
  ctaTitle: 'Ready to connect?', ctaBody: 'Warm up on 5×5 practice, then claim new maps in the 7×7 challenge. Solve someone else\'s map faster than them and it becomes yours.', ctaPlay: 'Play Color Link',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What is Color Link?', a: 'The connect-the-pairs puzzle known as Numberlink or Arukone, drawn with coloured stones. Join each colour and fill the board.' },
    { q: 'Can a board have more than one answer?', a: 'No. Only boards with exactly one way to fill them are used, checked by computer.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

// ── 마방진 스왑 (pictures are live boards: see MagicGuideFigure) ──
const MAGIC_KO: GuideCopy = {
  metaTitle: '마방진 스왑 공략 — 뒤바뀐 숫자 찾는 법 | PUZZLTHINK',
  metaDescription: '마방진 스왑 처음이라면? +d·−d 줄의 교차점, 한 줄 안의 교환, 대각선 확인, 확정 표시로 후보 줄이기까지 그림으로 정리했어요.',
  keywords: ['마방진', '마방진 스왑', '마방진 공략', '마방진 푸는 법', '숫자 퍼즐', '합 맞추기 퍼즐', '논리 퍼즐'],
  back: '마방진 스왑으로 돌아가기', eyebrow: 'MAGIC SQUARE GUIDE', title: '마방진 스왑 공략', lead: '틀린 줄의 차이가 범인을 가리켜요.',
  intro: '마방진은 가로·세로·대각선의 합이 모두 같은 숫자 판이에요. 마방진 스왑은 완성된 마방진에서 몇 쌍을 바꿔 놓은 판으로 시작해요. 두 칸을 바꾸면 그 두 칸이 지나는 줄의 합이 정확히 두 수의 차이만큼 오르내리기 때문에, 줄 끝의 +, − 숫자만 잘 읽으면 어떤 두 칸이 뒤바뀌었는지 좁혀 갈 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '가로·세로·대각선의 합이 모두 목표 합이 되면 완성이에요. 5×5는 65, 6×6은 111, 7×7은 175예요.',
    '1부터 n²까지 숫자가 한 번씩 있고, 할 수 있는 건 두 칸의 자리를 바꾸는 것뿐이에요. 🔒 자물쇠 칸 3개는 고정이에요.',
    '고정 칸이 제자리에 있고 모든 줄의 합이 맞으면 원래 배치와 달라도 정답이에요.',
  ],
  principleTitle: '두 가지 원리',
  principles: [
    { title: '차이만큼 움직여요', body: '7과 11을 바꾸면 7이 있던 줄은 4 커지고, 11이 있던 줄은 4 작아져요. 그래서 +4 줄과 −4 줄은 같은 교환으로 함께 맞춰질 때가 많아요.' },
    { title: '같은 줄 안의 교환은 그 줄을 안 바꿔요', body: '같은 가로줄 안의 두 칸을 바꾸면 가로줄 합은 그대로예요. 대신 두 세로줄이 ±d로 움직이죠.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '틀린 줄 두 개를 짝지어 보세요.', techs: [
      { id: 'magicPair', title: '+d 줄과 −d 줄의 교차점', body: '+4인 가로줄과 −4인 가로줄이 있으면 두 줄에서 4 차이 나는 두 수를 찾아요. 그 두 칸의 세로줄도 ±4로 틀려 있다면 거의 확실한 범인이에요.' },
      { id: 'magicSame', title: '한 줄 안의 교환', body: '가로줄은 다 맞는데 세로줄 두 개가 +d, −d라면 범인은 같은 가로줄 안에 있어요. 세로줄 두 개에서 d만큼 차이 나는 같은 행의 두 칸을 바꾸세요.' },
    ] },
    { id: 'middle', title: '중급 기술', intro: '줄 여러 개가 함께 틀렸을 때.', techs: [
      { id: 'magicNotes', title: '확정으로 후보 줄이기', body: '가로·세로가 모두 맞는 칸에 ✓를 붙여 두면 교환이 잠기고, 남은 후보 칸이 한눈에 보여요. 수상한 칸에는 ●를 찍어 두세요.' },
      { id: 'magicDiag', title: '마지막은 대각선', body: '가로·세로를 다 맞춰도 대각선이 남을 수 있어요. 대각선 위의 칸을 바꾸면 대각선 합도 함께 변하니, 끝으로 ↘ ↙ 두 줄을 확인하세요.' },
    ] },
  ],
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '아무 칸이나 바꿔 보기 — 맞던 줄까지 틀어져요. 틀린 줄이 만나는 칸부터 보세요.',
    '+d만 보고 바꾸기 — 짝이 되는 −d 줄이 있는지 먼저 확인하세요.',
    '대각선 잊기 — 가로·세로가 다 맞아도 대각선이 남으면 완성이 아니에요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '한 칸을 누르면 그 칸의 가로·세로줄이 옅게 강조돼요. 바꿀 후보를 비교하기 좋아요.',
    '끌어다 놓아도 바뀌어요. 길게 누르면 ✓ → ● → 없음.',
    '합계 보기로 바꾸면 줄 합 자체를 볼 수 있어요.',
    '틀어졌으면 되돌리기(Ctrl/⌘+Z)나 처음 배치로 돌아가세요.',
  ],
  ctaTitle: '이제 직접 바꿔 볼까요?', ctaBody: '연습 5×5로 감을 잡고, 7×7 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '마방진 스왑 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '마방진 스왑은 어떤 퍼즐인가요?', a: '완성된 마방진에서 몇 쌍이 뒤바뀐 판을, 두 칸씩 바꿔서 다시 모든 줄의 합이 같게 만드는 퍼즐이에요.' },
    { q: '원래 배치와 똑같이 맞춰야 하나요?', a: '아니요. 🔒 고정 칸 3개가 제자리에 있고 가로·세로·대각선의 합이 모두 맞으면 어떤 배치든 정답이에요. 고정 칸은 판마다 달라서 외워 둔 마방진은 맞지 않아요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀면 그 맵의 주인이 되고, 다른 사람이 더 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const MAGIC_EN: GuideCopy = {
  metaTitle: 'Magic Square Swap Guide: Find the Swapped Numbers',
  metaDescription: 'New to Magic Square Swap? Where +d meets −d, swaps inside one line, checking the diagonals and locking what is right, explained with pictures.',
  keywords: ['magic square', 'magic square swap', 'magic square puzzle', 'how to solve magic square', 'number puzzle', 'logic puzzle'],
  back: 'Back to Magic Square Swap', eyebrow: 'MAGIC SQUARE GUIDE', title: 'Magic Square Swap Guide', lead: 'The lines that are off point at the culprits.',
  intro: 'A magic square is a grid where every row, column and diagonal has the same sum. Magic Square Swap starts from one with a few pairs traded. Swapping two tiles moves their lines by exactly the difference of the two numbers, so reading the + and − at each line\'s end narrows down which tiles were swapped.',
  tocTitle: 'Contents', rulesTitle: 'Rules',
  rules: [
    'Done when every row, column and both diagonals hit the target: 65 on 5×5, 111 on 6×6, 175 on 7×7.',
    'The numbers 1 to n² appear once each; all you can do is swap two tiles. The three 🔒 tiles are fixed.',
    'Any arrangement that keeps the fixed tiles and makes every line add up counts, not only the original.',
  ],
  principleTitle: 'Two principles',
  principles: [
    { title: 'Lines move by the difference', body: 'Swap 7 and 11 and the 7\'s line goes up by 4 while the 11\'s goes down by 4. A +4 line and a −4 line are often fixed by the same swap.' },
    { title: 'A swap inside a line keeps that line', body: 'Swapping two tiles in the same row leaves the row\'s sum alone; their two columns move by ±d instead.' },
  ],
  sections: [
    { id: 'basic', title: 'Basic techniques', intro: 'Pair up the lines that are off.', techs: [
      { id: 'magicPair', title: 'Where +d meets −d', body: 'With a row at +4 and one at −4, look for two numbers 4 apart between them. If their columns are ±4 too, you have almost certainly found the pair.' },
      { id: 'magicSame', title: 'A swap inside one line', body: 'If every row adds up but two columns are +d and −d, the pair sits in one row: swap the two tiles of that row that are d apart.' },
    ] },
    { id: 'middle', title: 'Intermediate techniques', intro: 'When several lines are off at once.', techs: [
      { id: 'magicNotes', title: 'Lock what is right', body: 'Put a ✓ on tiles whose row and column both add up; they lock and the candidates left stand out. Mark doubtful tiles with ●.' },
      { id: 'magicDiag', title: 'Diagonals last', body: 'Rows and columns can all add up while a diagonal is still off. Tiles on a diagonal move its sum too, so check ↘ and ↙ at the end.' },
    ] },
  ],
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Swapping at random — lines that were right go wrong. Start where the lines that are off cross.',
    'Acting on a +d alone — first check there is a matching −d line.',
    'Forgetting the diagonals — rows and columns right is not done if a diagonal is off.',
  ],
  tipsTitle: 'Tips for speed',
  tips: [
    'Tapping a tile lights up its row and column, handy for comparing candidates.',
    'Dragging swaps too. A long press cycles ✓ → ● → none.',
    'Switch to sums to see each line\'s total.',
    'Went wrong? Undo (Ctrl/⌘+Z) or start over.',
  ],
  ctaTitle: 'Ready to swap?', ctaBody: 'Warm up on 5×5 practice, then claim new maps in the 7×7 challenge. Solve someone else\'s map faster than them and it becomes yours.', ctaPlay: 'Play Magic Square Swap',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What is Magic Square Swap?', a: 'A magic square with a few pairs swapped. Swap tiles until every line has the same sum again.' },
    { q: 'Do I have to rebuild the original square?', a: 'No. Any arrangement that keeps the three 🔒 fixed tiles and makes every row, column and diagonal add up counts. The fixed tiles change per board, so a square learnt by heart will not fit.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const NURI_KO: GuideCopy = {
  metaTitle: '누리카베(섬 만들기) 공략 — 숫자 섬과 바다 규칙, 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '누리카베 처음이라면? 숫자마다 그 크기의 섬 하나, 바다는 한 덩어리, 2×2 돌 덩어리 금지. 1의 둘레, 두 섬 사이, 닿지 않는 칸, 나갈 길이 하나뿐인 섬 같은 실전 풀이 기술과 6×6 예제 풀이를 그림으로 정리했어요.',
  keywords: ['누리카베', '섬 만들기', 'Nurikabe', '누리카베 공략', '누리카베 푸는 법', '섬 퍼즐', '니코리 퍼즐', '논리 퍼즐'],
  back: '누리카베로 돌아가기', eyebrow: 'NURIKABE GUIDE', title: '누리카베(섬 만들기) 공략', lead: '섬은 숫자만큼, 바다는 한 덩어리로.',
  intro: '누리카베는 숫자가 적힌 칸마다 그 숫자 크기의 섬을 만들고, 나머지 칸을 바둑알 바다로 채우는 퍼즐이에요. 잘 푸는 사람은 섬보다 바다를 먼저 봐요. 섬이 될 수 없는 칸을 돌로 채우다 보면 섬 모양이 저절로 드러나거든요. 아래 기술 일곱 개와 예제 하나면 10×10 챌린지도 찍지 않고 풀 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '숫자가 적힌 칸은 섬이에요. 숫자는 그 섬의 칸 수예요(숫자 칸 포함).',
    '섬마다 숫자는 딱 하나. 서로 다른 섬은 가로·세로로 맞닿으면 안 돼요.',
    '섬이 아닌 칸은 모두 바다(바둑알)예요. 바다는 가로·세로로 한 덩어리로 이어져야 해요.',
    '바다 돌이 2×2로 뭉치면 안 돼요. 섬이 확실한 칸에는 점을 찍어 두세요.',
  ],
  principleTitle: '그림으로 보는 두 규칙',
  principles: [
    { title: '섬은 숫자만큼', body: '3이 적힌 섬은 숫자 칸까지 세 칸이에요. 다 차면 둘레를 모두 돌로 막아요. 금색이 섬을 닫는 돌이에요.' },
    { title: '2×2 바다는 안 돼요', body: '바다 돌 네 개가 네모로 뭉치면 규칙 위반이라 돌이 찡그려요. 이 규칙 덕분에 큰 바다 한가운데에도 섬 칸이 생겨요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '판을 처음 볼 때 바로 돌을 놓을 수 있는 곳이에요.', techs: [
      { id: 'nuriOne', title: '1의 둘레', body: '1은 숫자 칸 하나가 섬 전부예요. 그래서 위·아래·왼쪽·오른쪽 네 칸은 모두 바다예요. 판에서 1부터 찾아 둘레를 돌로 채우세요.' },
      { id: 'nuriBetween', title: '두 섬 사이 칸', body: '숫자가 있는 섬 두 개에 동시에 닿는 칸은 땅이 될 수 없어요. 땅이 되면 두 섬이 하나로 붙어 숫자가 둘인 섬이 되니까요. 대각선으로 놓인 두 숫자 사이의 두 칸이 대표적이에요.' },
      { id: 'nuriFull', title: '다 찬 섬 닫기', body: '섬의 칸 수가 숫자와 같아지면 그 섬은 끝이에요. 둘레의 빈칸은 모두 돌. 섬을 하나 완성할 때마다 바로 닫아 두세요.' },
    ] },
    { id: 'reach', title: '닿는 거리 기술', intro: '숫자에서 몇 칸까지 뻗을 수 있는지 세는 기술이에요.', techs: [
      { id: 'nuriFar', title: '어느 섬도 닿지 않는 칸', body: '숫자 2의 섬은 숫자 칸에서 한 칸까지만 뻗어요. 가운데 칸은 양쪽 2에서 두 칸씩 떨어져 있어 어느 섬도 닿지 못해요. 그런 칸은 바다예요.' },
      { id: 'nuriExit', title: '나갈 길이 하나뿐인 섬', body: '아직 덜 찬 섬인데 뻗어 나갈 빈칸이 하나뿐이라면, 그 칸은 반드시 섬이에요. 구석의 숫자나 돌에 둘러싸인 섬에서 자주 나와요.' },
    ] },
    { id: 'sea', title: '바다 기술', intro: '바다의 두 규칙(한 덩어리, 2×2 금지)으로 칸을 정하는 기술이에요.', techs: [
      { id: 'nuriSquare', title: '2×2 막기', body: '돌 세 개가 ㄱ자로 모여 있으면 남은 한 칸은 돌이 될 수 없어요. 돌이면 2×2가 되니까요. 그 칸은 섬(점)이에요. 이 칸은 어느 섬엔가 이어져야 하니 근처 숫자도 함께 보세요.' },
      { id: 'nuriSeaExit', title: '바다 이어 주기', body: '바다 조각이 빠져나갈 빈칸이 하나뿐이라면 그 칸도 바다예요. 바다는 한 덩어리여야 하니, 갇힌 돌은 그 칸으로 다른 바다와 이어져야 해요.' },
    ] },
  ],
  example: {
    title: '예제 따라 풀기 — 6×6 처음부터 끝까지',
    intro: '게임에서 실제로 나오는 6×6 판 하나를 위 기술만으로 풀어 봐요. 금색이 각 단계에서 새로 정한 칸이에요. 칸은 (줄, 칸)으로 불러요. (1, 1)이 왼쪽 위, (6, 6)이 오른쪽 아래예요. 이 판은 답이 하나뿐이고, 찍지 않고 끝까지 풀리는지 컴퓨터로 확인했어요.',
    steps: [
      { title: '문제', body: '숫자 여섯 개: 2, 1, 2, 3, 4, 2. 섬 칸은 모두 14칸이니, 나머지 22칸이 바다예요. 가장 쉬운 1과, 두 숫자 사이에 낀 칸부터 찾아요.' },
      { title: '① 1의 둘레와 두 섬 사이', body: '(2, 2)의 1은 혼자서 끝난 섬이라 네 옆이 모두 돌이에요. 맨 아랫줄 (6, 2)는 4와 2 사이에 끼어 있어서, 땅이 되면 두 섬이 붙어 버려요. 그래서 돌이에요.' },
      { title: '② 닿지 않는 칸', body: '어느 숫자에서도 닿지 않는 칸을 찾아요. (1, 1)은 1이 막혀 있고 다른 숫자는 너무 멀어요. 위쪽 2는 한 칸, 3은 두 칸, 4는 세 칸까지만 뻗으니 (1, 6), (2, 5), (2, 6), (3, 3), (3, 5)도 바다예요.' },
      { title: '③ 4의 출구와 첫 섬 완성', body: '(6, 1)의 4는 오른쪽이 돌이라 위로만 자랄 수 있어요. (5, 1)은 땅이에요. 오른쪽 위에서는 (1, 6)·(2, 5)·(2, 6) 돌이 ㄱ자라서 (1, 5)까지 돌이면 2×2가 돼요. (1, 5)는 땅이고, 옆의 2와 붙어 섬이 다 찼으니 (1, 3)과 (2, 4)를 돌로 닫아요.' },
      { title: '④ 가운데 2', body: '(2, 3)·(2, 4)·(3, 3) 돌이 ㄱ자라 (3, 4)는 땅이에요. (3, 4)는 바로 아래 2에 붙어 두 칸 섬이 완성돼요. 남은 둘레 (4, 3), (4, 5), (5, 4)를 돌로 막아요.' },
      { title: '⑤ 오른쪽 3', body: '(2, 5)·(2, 6)·(3, 5) 돌 때문에 (3, 6)은 땅이에요. 이 땅이 섬에 이어질 길은 아래 (4, 6)뿐이고, 그 아래가 3이에요. (3, 6), (4, 6), (5, 6)으로 3칸이 찼으니 (5, 5)와 (6, 6)을 돌로 닫아요.' },
      { title: '⑥ 아래쪽 정리', body: '(6, 5)는 어느 섬도 닿지 않아 돌이에요. (6, 4)는 돌 셋과 2×2를 이루는 자리라 땅이고, 옆의 2와 붙어 섬이 차니 (5, 3)을 돌로 닫아요. (4, 2)도 2×2를 막으려면 땅이에요. 그리고 (6, 2)의 돌이 다른 바다로 이어질 출구는 (5, 2)뿐이라 (5, 2)도 돌이에요.' },
      { title: '⑦ 마지막 4', body: '(4, 2) 땅은 어느 섬엔가 속해야 하는데 열린 이웃이 (4, 1)뿐이에요. (4, 1)을 땅으로 두면 4가 (6, 1), (5, 1), (4, 1), (4, 2)로 딱 4칸이 돼요. 남은 (3, 1)을 돌로 닫으면 완성! 바다 22칸이 한 덩어리로 이어지고, 2×2 바다는 하나도 없어요.' },
    ],
  },
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '숫자 칸을 빼고 세기 — 숫자는 숫자 칸까지 포함한 섬의 크기예요.',
    '대각선을 붙은 것으로 보기 — 섬끼리, 바다끼리 이어짐은 가로·세로만 따져요. 대각선으로 닿은 두 섬은 괜찮아요.',
    '숫자 없는 섬 만들기 — 점으로 둘러싸인 땅이 어느 숫자에도 이어지지 않으면 안 돼요.',
    '바다 끊기 — 돌을 놓다 보면 바다 한 조각이 갇히기 쉬워요. 갇힌 조각의 출구를 먼저 확인하세요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '1부터 찾아 둘레를 돌로 채우세요. 가장 빠른 첫 수예요.',
    '대각선으로 놓인 두 숫자 사이의 두 칸은 바로 돌이에요.',
    '섬이 확실한 칸에는 점을 찍어 두세요. 탭 한 번 더 하면 점이 돼요. 드래그하면 같은 표시를 여러 칸에 한 번에 칠해요.',
    '숫자가 초록 테두리로 웃으면 그 섬은 끝난 거예요. 둘레가 다 막혔는지 확인하세요.',
    '막히면 "여기가 섬이라면?" 하고 한 칸만 가정해 보세요. 곧 바다가 끊기거나 2×2가 생기면 반대가 답이에요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 6×6으로 감을 잡고, 10×10 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '누리카베 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '누리카베는 어떤 퍼즐인가요?', a: '일본의 퍼즐 잡지에서 알려진 칠하기 논리 퍼즐이에요. 이름은 길을 막는 벽 요괴에서 왔고, 우리말로는 "섬 만들기"라고 불러요. PUZZLTHINK에서는 칠하는 칸 대신 바둑알을 놓아 바다를 만들어요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. 모든 맵은 정답이 하나뿐인지 컴퓨터로 확인하고, 사람이 쓰는 규칙만으로 끝까지 풀리는지도 확인한 뒤에 나와요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀어 성공하면 그 맵의 주인이 돼요. 다른 사람이 내 기록보다 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const NURI_EN: GuideCopy = {
  metaTitle: 'How to Solve Nurikabe: Rules, Techniques & Example',
  metaDescription: 'Nurikabe rules and seven techniques in pictures: around the 1s, between two islands, unreachable cells and no 2×2 pools, then a 6×6 solved step by step.',
  keywords: ['Nurikabe', 'Nurikabe guide', 'how to solve Nurikabe', 'island puzzle', 'Nikoli puzzle', 'logic puzzle'],
  back: 'Back to Nurikabe', eyebrow: 'NURIKABE GUIDE', title: 'How to Solve Nurikabe', lead: 'Islands as big as their numbers, one sea.',
  intro: 'In Nurikabe every number grows an island of exactly that many cells, and every other cell is sea, laid with stones. Good solvers look at the sea first: fill the cells that can\'t be island and the islands appear by themselves. These seven techniques and one worked example take you through a 10×10 challenge without a single guess.',
  tocTitle: 'Contents', rulesTitle: 'The rules',
  rules: [
    'A numbered cell is part of an island. The number is the island\'s size, counting the numbered cell.',
    'Each island holds exactly one number. Different islands may not touch side by side.',
    'Every cell that isn\'t island is sea (a stone). The sea must be one piece, connected side by side.',
    'No 2×2 block may be all sea. Mark cells you know are island with a dot.',
  ],
  principleTitle: 'The two rules in pictures',
  principles: [
    { title: 'Islands as big as their numbers', body: 'An island with a 3 has three cells, the 3 included. Once it is full, wall it in with stones. The gold cells are the stones that close it.' },
    { title: 'No 2×2 sea', body: 'Four sea stones in a square break the rule, and they frown. This rule is why even a big sea has island cells inside it.' },
  ],
  sections: [
    { id: 'basic', title: 'Basic techniques', intro: 'Places where you can lay stones the moment you see the board.', techs: [
      { id: 'nuriOne', title: 'Around a 1', body: 'A 1 is an island of one cell, so the four cells beside it are sea. Find every 1 first and surround it with stones.' },
      { id: 'nuriBetween', title: 'Between two islands', body: 'A cell touching two numbered islands can\'t be land: it would join them into one island with two numbers. The two cells between diagonal numbers are the classic case.' },
      { id: 'nuriFull', title: 'Close a full island', body: 'When an island has as many cells as its number, it is done: every open cell around it is sea. Close each island the moment you finish it.' },
    ] },
    { id: 'reach', title: 'Reach techniques', intro: 'Count how far each number can spread.', techs: [
      { id: 'nuriFar', title: 'A cell no island can reach', body: 'An island of 2 spreads at most one cell from its number. The middle cell is two steps from both 2s, so no island can reach it: it is sea.' },
      { id: 'nuriExit', title: 'An island with one way out', body: 'If an island still needs cells and has only one open cell to grow into, that cell is island. Look at numbers in corners and islands hemmed in by stones.' },
    ] },
    { id: 'sea', title: 'Sea techniques', intro: 'Use the sea\'s two rules (one piece, no 2×2) to decide cells.', techs: [
      { id: 'nuriSquare', title: 'Stop the 2×2', body: 'With three stones in an L, the fourth cell can\'t be a stone or it makes a 2×2. It is island (a dot), and it must join some island, so check the numbers nearby.' },
      { id: 'nuriSeaExit', title: 'Keep the sea connected', body: 'If a piece of sea has only one open cell to escape through, that cell is sea too: the sea must be one piece, so the trapped stones have to connect through it.' },
    ] },
  ],
  example: {
    title: 'Worked example — a 6×6 from start to finish',
    intro: 'A real 6×6 board from the game, solved with only the techniques above. Gold marks what each step decides. Cells are named (row, column): (1, 1) is the top left, (6, 6) the bottom right. The board has one answer and was checked by computer to solve without guessing.',
    steps: [
      { title: 'The puzzle', body: 'Six numbers: 2, 1, 2, 3, 4 and 2. That makes 14 island cells, so the other 22 are sea. Start with the 1 and with cells squeezed between two numbers.' },
      { title: '① Around the 1, between two islands', body: 'The 1 at (2, 2) is a finished island, so its four neighbours are stones. On the bottom row, (6, 2) sits between the 4 and a 2; as land it would join them, so it is a stone.' },
      { title: '② Out of reach', body: 'Look for cells no number can reach. (1, 1) is fenced off from the 1 and too far from everything else. The top 2 spreads one cell, the 3 two and the 4 three, so (1, 6), (2, 5), (2, 6), (3, 3) and (3, 5) are sea too.' },
      { title: '③ The 4\'s exit, the first island', body: 'The 4 at (6, 1) has a stone on its right, so it can only grow up: (5, 1) is land. At the top right, the stones at (1, 6), (2, 5) and (2, 6) form an L, so a stone at (1, 5) would make a 2×2. (1, 5) is land, it completes the 2 beside it, and stones at (1, 3) and (2, 4) close that island.' },
      { title: '④ The middle 2', body: 'The stones at (2, 3), (2, 4) and (3, 3) form an L, so (3, 4) is land. It joins the 2 just below and finishes that island; stones at (4, 3), (4, 5) and (5, 4) close it.' },
      { title: '⑤ The 3 on the right', body: 'The stones at (2, 5), (2, 6) and (3, 5) make (3, 6) land. Its only way to an island is down through (4, 6) to the 3. (3, 6), (4, 6) and (5, 6) make three cells, so stones at (5, 5) and (6, 6) close it.' },
      { title: '⑥ Tidying the bottom', body: '(6, 5) is out of every island\'s reach: a stone. A stone at (6, 4) would complete a 2×2, so it is land; it finishes the bottom 2, and a stone at (5, 3) closes it. (4, 2) is land for the same 2×2 reason. And the stone at (6, 2) can only reach the rest of the sea through (5, 2), so (5, 2) is a stone.' },
      { title: '⑦ The last 4', body: 'The land at (4, 2) must belong to an island, and its only open neighbour is (4, 1). With it, the 4 is (6, 1), (5, 1), (4, 1) and (4, 2): exactly four. A stone at (3, 1) closes it and the board is done: one sea of 22 stones and no 2×2 pool.' },
    ],
  },
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Not counting the numbered cell — the number is the island\'s size including itself.',
    'Treating diagonals as touching — islands and sea connect only side by side. Two islands touching at a corner are fine.',
    'Making an island with no number — land that doesn\'t reach any number is not allowed.',
    'Cutting the sea — it\'s easy to trap a piece of sea. Check where each trapped piece can get out.',
  ],
  tipsTitle: 'Tips for speed',
  tips: [
    'Find the 1s first and surround them. It\'s the fastest opening.',
    'The two cells between diagonal numbers are always sea.',
    'Dot the cells you know are island: tap once more for a dot. Drag to paint the same mark across cells.',
    'A number with a green ring is a finished island. Check that its border is all stone.',
    'When stuck, ask "what if this cell were island?" for a single cell. If the sea is cut or a 2×2 appears, the answer is the other way.',
  ],
  ctaTitle: 'Ready to play?', ctaBody: 'Warm up on a 6×6 practice board, then claim new maps in the 10×10 challenge. Solve someone else\'s map faster than they did and it\'s yours.', ctaPlay: 'Play Nurikabe',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What is Nurikabe?', a: 'A shading logic puzzle made famous by Japanese puzzle magazines. The name comes from a wall spirit that blocks travellers\' way. On PUZZLTHINK you lay stones for the sea instead of shading cells.' },
    { q: 'Will I ever have to guess?', a: 'No. Every map is checked by computer to have one answer, and to be solvable to the end with the rules a person uses.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const HITORI_KO: GuideCopy = {
  metaTitle: '히토리 공략 — 겹치는 숫자 덮기 규칙과 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '히토리 처음이라면? 줄마다 같은 숫자는 한 번만, 돌끼리는 붙지 않게, 남은 칸은 한 덩어리로. 혼자인 숫자, 사이에 낀 칸, 나란히 붙은 쌍, 끊기면 안 되는 칸 같은 실전 기술과 6×6 예제 풀이를 그림으로 정리했어요.',
  keywords: ['히토리', 'Hitori', '히토리 공략', '히토리 푸는 법', '숫자 지우기 퍼즐', '니코리 퍼즐', '논리 퍼즐'],
  back: '히토리로 돌아가기', eyebrow: 'HITORI GUIDE', title: '히토리 공략', lead: '겹치는 숫자는 덮고, 남은 칸은 하나로.',
  intro: '히토리는 숫자가 가득한 판에서 겹치는 숫자를 바둑알로 덮어, 가로·세로 줄마다 같은 숫자가 한 번씩만 남게 하는 퍼즐이에요. 이름은 일본어로 "혼자"라는 뜻이에요. 잘 푸는 사람은 덮을 칸보다 남길 칸을 먼저 찾아요. 남길 칸이 정해지면 덮을 칸이 따라오거든요. 아래 기술 일곱 개와 예제 하나면 10×10 챌린지도 찍지 않고 풀 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '가로줄과 세로줄마다 같은 숫자가 두 번 남으면 안 돼요. 겹치는 숫자를 바둑알로 덮어요.',
    '덮은 돌끼리는 가로·세로로 맞닿으면 안 돼요(대각선은 괜찮아요).',
    '덮지 않은 칸은 가로·세로로 모두 한 덩어리로 이어져야 해요.',
    '겹치는 숫자만 덮어요. 남길 게 확실한 숫자에는 동그라미를 쳐 두세요.',
  ],
  principleTitle: '그림으로 보는 두 규칙',
  principles: [
    { title: '줄마다 한 번씩', body: '이 줄에는 2가 두 번 있어요. 하나를 돌로 덮으면 남은 숫자는 모두 한 번씩이에요. 금색이 덮은 칸이에요.' },
    { title: '돌끼리는 떨어져서', body: '나란히 붙은 두 돌은 규칙 위반이라 찡그려요. 아래 줄의 보라색 밑줄은 아직 겹치는 숫자라는 표시예요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '판을 처음 볼 때 바로 정할 수 있는 칸이에요.', techs: [
      { id: 'hitoriAlone', title: '혼자인 숫자', body: '가로줄에도 세로줄에도 같은 숫자가 없는 칸은 덮을 이유가 없어요. 동그라미로 남겨요. 판의 상당 부분이 이렇게 바로 정해져요.' },
      { id: 'hitoriSandwich', title: '사이에 낀 칸', body: '같은 숫자 두 개 사이에 낀 칸(2 ? 2)은 남겨요. 가운데를 덮으면 양쪽 2를 둘 다 덮을 수 없으니(돌이 붙어요) 2가 두 번 남거든요.' },
      { id: 'hitoriPair', title: '나란히 붙은 쌍', body: '같은 숫자 두 개가 나란히 붙어 있으면(3 3) 둘 중 하나는 꼭 남아요. 그러니 같은 줄에 있는 다른 3은 모두 덮어요.' },
      { id: 'hitoriTriple', title: '셋이 나란히', body: '같은 숫자 셋이 나란히 붙어 있으면(2 2 2) 가운데는 남기고 양 끝을 덮어요. 가운데를 덮으면 양옆을 둘 다 남겨야 해서 2가 두 번 남거든요.' },
    ] },
    { id: 'chain', title: '이어 가기 기술', intro: '한 칸을 정하면 둘레가 따라 정해져요.', techs: [
      { id: 'hitoriBeside', title: '돌 옆은 남기기', body: '돌을 하나 놓으면 위·아래·왼쪽·오른쪽 네 칸은 모두 남겨요. 돌끼리는 붙을 수 없으니까요.' },
      { id: 'hitoriTwin', title: '남긴 숫자의 짝 덮기', body: '동그라미 친 숫자와 같은 숫자가 같은 줄에 있으면 그 칸은 덮어요. 덮으면 그 옆은 남기고, 남기면 짝을 덮고… 이렇게 사슬처럼 풀려요.' },
    ] },
    { id: 'link', title: '연결 기술', intro: '남은 칸이 한 덩어리여야 한다는 규칙으로 칸을 정해요.', techs: [
      { id: 'hitoriCut', title: '끊기면 안 되는 칸', body: '어떤 칸을 덮으면 남은 칸이 둘로 갈라진다면 그 칸은 남겨요. 구석 칸이 돌에 둘러싸이기 직전일 때, 마지막 출구를 지켜 주세요.' },
    ] },
  ],
  example: {
    title: '예제 따라 풀기 — 6×6 처음부터 끝까지',
    intro: '게임에서 실제로 나오는 6×6 판 하나를 위 기술만으로 풀어 봐요. 금색이 각 단계에서 새로 정한 칸, 웃는 숫자 돌이 남기기로 한 칸, 검은 돌이 덮은 칸이에요. 칸은 (줄, 칸)으로 불러요. (1, 1)이 왼쪽 위예요. 답은 하나뿐이고, 찍지 않고 풀리는지 컴퓨터로 확인했어요.',
    steps: [
      { title: '문제', body: '36칸에 1~6이 섞여 있어요. 줄마다 겹치는 숫자를 덮되, 돌끼리 붙지 않고 남은 칸이 한 덩어리가 되게 해야 해요.' },
      { title: '① 혼자인 숫자 14개', body: '가로줄에도 세로줄에도 짝이 없는 숫자는 덮을 이유가 없어요. 첫 줄의 4·2·5, 둘째 줄의 2·6·5 같은 칸을 먼저 남겨요. 판의 3분의 1 넘게 한 번에 정해졌어요.' },
      { title: '② 나란히 붙은 1', body: '첫 세로줄에는 (5, 1)과 (6, 1)에 1이 나란히 붙어 있어요. 둘 중 하나는 꼭 남으니, 같은 세로줄의 다른 1인 (1, 1)은 덮어요.' },
      { title: '③ 3 사이에 낀 1', body: '(3, 3)의 1은 위아래로 3에 끼어 있어 남겨요. 그러면 같은 가로줄의 1 (3, 4)와 세로줄의 1 (6, 3)은 덮어요. 두 돌의 이웃 (2, 4), (4, 4), (3, 5), (6, 4)는 모두 남겨요.' },
      { title: '④ 남긴 3의 짝', body: '(3, 5)의 3을 남겼으니 같은 가로줄의 (3, 1)과 세로줄의 (1, 5)를 덮어요. (4, 4)의 3도 남겼으니 옆의 (4, 3)을 덮어요.' },
      { title: '⑤ 오른쪽 아래 사슬', body: '(6, 4)의 4를 남겼으니 같은 줄의 (6, 6)을 덮어요. 돌 옆 (5, 6)은 남기고, 그 6의 짝 (5, 4)와 (4, 6)을 덮어요. 돌 옆 (3, 6)도 남겨요. 한 칸이 정해지면 사슬처럼 이어져요.' },
      { title: '⑥ 끊기면 안 되는 칸', body: '(2, 6)을 덮으면 오른쪽 위 구석 (1, 6)이 갇혀요. 왼쪽 (1, 5)가 이미 돌이니까요. 그래서 (2, 6)은 남기고, 그 3의 짝 (2, 3)을 덮어요. 돌 옆 (1, 3)은 남겨요.' },
      { title: '⑦ 마지막 1', body: '(5, 2)를 덮는다고 해 봐요. 그러면 옆의 (5, 1)은 남고, 같은 세로줄 (6, 1)의 1을 덮어야 해요. 그러면 (6, 2)가 돌 셋에 갇혀요. 그래서 (5, 2)를 남기고 (5, 1)을 덮고 (6, 1)을 남기면 완성이에요. 돌 11개, 남은 25칸이 한 덩어리예요.' },
    ],
  },
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '겹치지 않는 숫자 덮기 — 돌은 겹치는 숫자만 덮어요. 혼자인 숫자는 언제나 남아요.',
    '돌을 나란히 놓기 — 대각선은 괜찮지만 가로·세로로 붙으면 안 돼요.',
    '구석 가두기 — 구석이나 가장자리 칸 둘레를 덮다 보면 남은 칸이 따로 떨어지기 쉬워요.',
    '세로줄 잊기 — 가로줄만 보고 덮으면 세로줄에 같은 숫자가 남아 있기 쉬워요. 보라색 밑줄이 남았는지 보세요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '2 ? 2 처럼 사이에 낀 칸과 3 3 처럼 붙은 쌍부터 찾으세요. 가장 빠른 첫 수예요.',
    '돌을 놓을 때마다 둘레 네 칸에 동그라미를 쳐 두세요. 탭 한 번 더 하면 동그라미예요. 드래그하면 같은 표시를 여러 칸에 한 번에 칠해요.',
    '보라색 밑줄이 있는 숫자는 아직 줄에서 겹치는 숫자예요. 밑줄이 모두 사라지면 거의 끝이에요.',
    '막히면 "이 칸을 덮는다면?" 하고 한 칸만 가정해 보세요. 곧 돌이 붙거나 판이 갈라지면 반대가 답이에요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 6×6으로 감을 잡고, 10×10 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '히토리 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '히토리는 어떤 퍼즐인가요?', a: '일본의 퍼즐 잡지에서 알려진 칠하기 논리 퍼즐이에요. "혼자(히토리)"라는 이름처럼 줄마다 숫자가 혼자 남게 만드는 게 목표예요. PUZZLTHINK에서는 칸을 칠하는 대신 바둑알로 덮어요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. 모든 맵은 정답이 하나뿐인지 컴퓨터로 확인하고, 사람이 쓰는 규칙만으로 끝까지 풀리는지도 확인한 뒤에 나와요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀어 성공하면 그 맵의 주인이 돼요. 다른 사람이 내 기록보다 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const HITORI_EN: GuideCopy = {
  metaTitle: 'How to Solve Hitori: Rules, Techniques & Example',
  metaDescription: 'Hitori rules and seven techniques in pictures: lone numbers, sandwiches, adjacent pairs and cells you must not cut off, then a 6×6 solved step by step.',
  keywords: ['Hitori', 'Hitori guide', 'how to solve Hitori', 'number puzzle', 'Nikoli puzzle', 'logic puzzle'],
  back: 'Back to Hitori', eyebrow: 'HITORI GUIDE', title: 'How to Solve Hitori', lead: 'Cover the repeats, keep the rest in one piece.',
  intro: 'To solve a Hitori, cover repeated numbers until every row and column has each number at most once, without letting two covered cells touch side by side or cutting the open cells apart. The name is Japanese for "alone". Good solvers look for the cells that stay before the cells to cover: once a cell stays, the cells to cover follow. These seven techniques and one worked example take you through a 10×10 challenge without a single guess.',
  tocTitle: 'Contents', rulesTitle: 'The rules',
  rules: [
    'No number may be left twice in any row or column. Cover the repeats with stones.',
    'Stones may not touch side by side (corners are fine).',
    'The uncovered cells must all connect side by side into one piece.',
    'Only repeated numbers are covered. Ring the numbers you know will stay.',
  ],
  principleTitle: 'The two rules in pictures',
  principles: [
    { title: 'Once per line', body: 'This row has two 2s. Cover one and every number left appears once. The gold cell is the covered one.' },
    { title: 'Stones stay apart', body: 'Two stones side by side break the rule, and they frown. The orchid bars in the lower row mark numbers that still repeat.' },
  ],
  sections: [
    { id: 'basic', title: 'Basic techniques', intro: 'Cells you can decide the moment you see the board.', techs: [
      { id: 'hitoriAlone', title: 'A lone number', body: 'A number with no twin in its row or column has no reason to be covered. Ring it. A good part of the board is settled this way at once.' },
      { id: 'hitoriSandwich', title: 'The sandwich', body: 'A cell between two equal numbers (2 ? 2) stays. Covering it would mean both 2s stay (the stones would touch otherwise), and the 2 would repeat.' },
      { id: 'hitoriPair', title: 'An adjacent pair', body: 'When two equal numbers sit side by side (3 3), one of them must stay. So every other 3 in that line is covered.' },
      { id: 'hitoriTriple', title: 'Three in a row', body: 'Three equal numbers side by side (2 2 2): keep the middle one and cover both ends. Covering the middle would force both its neighbours to stay, leaving two 2s.' },
    ] },
    { id: 'chain', title: 'Chain techniques', intro: 'Deciding one cell decides its neighbours.', techs: [
      { id: 'hitoriBeside', title: 'Keep the cells beside a stone', body: 'Every stone keeps its four neighbours: stones can never touch.' },
      { id: 'hitoriTwin', title: 'Cover a kept number\'s twins', body: 'If a ringed number has a twin in its row or column, cover the twin. Its neighbours then stay, their twins are covered, and the board unravels like a chain.' },
    ] },
    { id: 'link', title: 'Connection technique', intro: 'Use the one-piece rule to decide cells.', techs: [
      { id: 'hitoriCut', title: 'A cell that must not be cut', body: 'If covering a cell would split the uncovered cells in two, it stays. Watch corner cells about to be walled in and keep their last way out.' },
    ] },
  ],
  example: {
    title: 'Worked example — a 6×6 from start to finish',
    intro: 'A real 6×6 board from the game, solved with only the techniques above. Gold marks what each step decides; a smiling number stone stays, a black stone is a covered cell. Cells are named (row, column), with (1, 1) at the top left. The board has one answer and was checked by computer to solve without guessing.',
    steps: [
      { title: 'The puzzle', body: '36 cells of 1 to 6. Cover repeats so that no stones touch and the uncovered cells stay in one piece.' },
      { title: '① Fourteen lone numbers', body: 'A number with no twin in its row or column never needs covering. Keep cells like the 4, 2 and 5 of the top row and the 2, 6 and 5 of the second row. More than a third of the board is settled at once.' },
      { title: '② A pair of 1s', body: 'In the first column the 1s at (5, 1) and (6, 1) sit side by side. One of them must stay, so the other 1 of that column, (1, 1), is covered.' },
      { title: '③ A 1 between two 3s', body: 'The 1 at (3, 3) sits between two 3s in its column, so it stays. Then the 1 at (3, 4) in its row and the 1 at (6, 3) in its column are covered, and the cells next to them, (2, 4), (4, 4), (3, 5) and (6, 4), stay.' },
      { title: '④ Twins of kept 3s', body: 'The 3 at (3, 5) stays, so the 3s at (3, 1) in its row and (1, 5) in its column are covered. The 3 at (4, 4) stays too, so its neighbour (4, 3) is covered.' },
      { title: '⑤ A chain at the bottom right', body: 'The 4 at (6, 4) stays, so the 4 at (6, 6) is covered. Its neighbour (5, 6) stays, so that 6\'s twins (5, 4) and (4, 6) are covered, and (3, 6) beside a stone stays. One cell sets off a chain.' },
      { title: '⑥ A cell that must not cut', body: 'Covering (2, 6) would wall in the corner (1, 6), whose other neighbour (1, 5) is already a stone. So (2, 6) stays, its twin 3 at (2, 3) is covered, and (1, 3) beside it stays.' },
      { title: '⑦ The last 1', body: 'Suppose (5, 2) were covered. Then (5, 1) stays, the 1 at (6, 1) below it must be covered, and (6, 2) is shut in by three stones. So (5, 2) stays, (5, 1) is covered and (6, 1) stays. Done: 11 stones, and the other 25 cells are one piece.' },
    ],
  },
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Covering a number that doesn\'t repeat — only repeats are covered. A lone number always stays.',
    'Putting stones side by side — corners are fine, sides are not.',
    'Walling in a corner — covering around corner and edge cells easily cuts them off.',
    'Forgetting the columns — fixing rows alone often leaves a repeat in a column. Look for the orchid bars.',
  ],
  tipsTitle: 'Tips for speed',
  tips: [
    'Look for sandwiches (2 ? 2) and adjacent pairs (3 3) first. They are the fastest openings.',
    'Ring the four cells around each stone as you go: tap once more for a ring. Drag to paint the same mark across cells.',
    'Numbers with an orchid bar still repeat in a line. When the bars are gone you are nearly done.',
    'When stuck, ask "what if I cover this cell?" for a single cell. If stones touch or the board splits, the answer is the other way.',
  ],
  ctaTitle: 'Ready to play?', ctaBody: 'Warm up on a 6×6 practice board, then claim new maps in the 10×10 challenge. Solve someone else\'s map faster than they did and it\'s yours.', ctaPlay: 'Play Hitori',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What are the rules of Hitori?', a: 'Three rules. No number may be left twice in a row or column, covered cells may not touch side by side (corners are fine), and all the open cells must stay connected.' },
    { q: 'What is Hitori?', a: 'A shading logic puzzle made famous by Japanese puzzle magazines. True to its name ("alone"), the goal is to leave every number alone in its lines. On PUZZLTHINK you cover cells with stones instead of shading them.' },
    { q: 'Will I ever have to guess?', a: 'No. Every map is checked by computer to have one answer, and to be solvable to the end with the rules a person uses.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const KEN_KO: GuideCopy = {
  metaTitle: '켄켄 공략 — 케이지 계산과 줄 규칙, 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '켄켄 처음이라면? 줄마다 1부터 N까지 한 번씩, 케이지는 적힌 덧셈·뺄셈·곱셈·나눗셈을 맞춰요. 칸 하나 케이지, 큰 차와 몫, 곱 쪼개기, 줄의 합, 한 자리뿐인 숫자 같은 실전 기술과 4×4 예제 풀이를 그림으로 정리했어요.',
  keywords: ['켄켄', 'KenKen', '켄켄 공략', '켄켄 푸는 법', '계산 퍼즐', '숫자 퍼즐', '스도쿠 비슷한 퍼즐', '논리 퍼즐'],
  back: '켄켄으로 돌아가기', eyebrow: 'KENKEN GUIDE', title: '켄켄 공략', lead: '줄은 스도쿠처럼, 케이지는 계산으로.',
  intro: '켄켄은 가로·세로 줄마다 1부터 N까지 한 번씩 넣으면서, 굵은 선으로 묶인 칸(케이지)의 숫자가 적힌 계산을 맞추게 하는 퍼즐이에요. 스도쿠처럼 줄 규칙을 쓰지만, 처음 실마리는 케이지의 계산에서 나와요. 케이지마다 가능한 조합을 떠올려 후보를 메모하면 판이 차례로 풀려요. 아래 기술 여덟 개와 예제 하나면 6×6 챌린지도 풀 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '가로줄과 세로줄마다 1부터 N까지의 숫자가 한 번씩 들어가요(N은 판의 크기).',
    '굵은 선으로 묶인 칸이 케이지예요. 케이지의 숫자는 왼쪽 위에 적힌 계산을 맞춰야 해요.',
    '+는 합, ×는 곱이에요. −와 ÷는 두 칸짜리 케이지에만 있고, 큰 수에서 작은 수를 빼거나 나눠요.',
    '칸 하나짜리 케이지는 적힌 숫자가 곧 답이에요. 케이지 안에서도 같은 줄이면 같은 숫자가 겹칠 수 없어요.',
  ],
  principleTitle: '그림으로 보는 두 규칙',
  principles: [
    { title: '줄마다 한 번씩', body: '4×4라면 줄마다 1, 2, 3, 4가 한 번씩 들어가요. 이 줄의 6+(2+4)와 2−(3−1)도 모두 맞아요.' },
    { title: '케이지는 계산으로', body: '24× 케이지의 네 숫자를 곱하면 24예요. 2×3×4×1 = 24. 같은 줄의 숫자는 겹치지 않아요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '판을 처음 볼 때 바로 쓸 수 있는 기술이에요.', techs: [
      { id: 'kenOne', title: '칸 하나짜리 케이지', body: '케이지가 칸 하나뿐이면 적힌 숫자가 그대로 답이에요. 가장 먼저 채우세요.' },
      { id: 'kenUnique', title: '조합이 하나뿐인 케이지', body: '두 칸 3+는 1·2, 4×4의 두 칸 7+는 3·4뿐이에요. 4×4의 두 칸 12×도 3·4예요. 어느 칸이 어느 숫자인지는 아직 몰라도, 두 숫자를 메모해 두면 같은 줄의 다른 칸에서 그 숫자를 지울 수 있어요.' },
      { id: 'kenBig', title: '큰 차와 몫', body: '4×4에서 3−는 1과 4뿐이에요(4−1). 차나 몫이 클수록 조합이 적어요. 6×6의 5−는 1과 6, 6÷는 1과 6이에요.' },
      { id: 'kenProduct', title: '곱 쪼개기', body: '곱은 소인수로 쪼개 보세요. 4×4에서 칸 세 개의 24×는 2, 3, 4의 곱뿐이에요. 후보가 줄면 같은 줄의 다른 칸도 정해져요.' },
      { id: 'kenRepeat', title: 'ㄱ자 케이지의 같은 숫자', body: '케이지 안이라도 줄이 다르면 같은 숫자가 올 수 있어요. ㄱ자 케이지의 양 끝 칸은 가로줄도 세로줄도 달라서, 12×가 2·3·2일 수 있어요. 이걸 놓치면 맞는 후보를 지우게 돼요.' },
    ] },
    { id: 'line', title: '줄 기술', intro: '줄마다 1부터 N까지 한 번씩이라는 규칙을 계산에 써요.', techs: [
      { id: 'kenLine', title: '줄의 합', body: '4×4의 한 줄 합은 1+2+3+4 = 10이에요. 같은 줄의 세 칸이 7+ 케이지라면 남은 한 칸은 10−7 = 3이에요. 6×6의 줄 합은 21이에요.' },
      { id: 'kenHidden', title: '한 자리뿐인 숫자', body: '줄에서 어떤 숫자가 들어갈 수 있는 칸이 하나뿐이면 그 칸이 답이에요. 앞의 두 칸이 1, 2 중 하나씩이라면 4는 남은 칸에만 들어가요.' },
      { id: 'kenPair', title: '둘이 나눠 가진 숫자', body: '같은 줄의 두 칸이 똑같이 1·3 두 후보만 가지면, 1과 3은 그 두 칸이 나눠 가져요. 그 줄의 다른 칸에서는 1과 3을 지워요. 그림의 2÷는 원래 1·2나 2·4인데, 1이 빠지니 2·4예요.' },
    ] },
  ],
  example: {
    title: '예제 따라 풀기 — 4×4 처음부터 끝까지',
    intro: '게임의 연습 4×4에서 실제로 나오는 판 하나를 위 기술만으로 풀어 봐요. 금색이 각 단계에서 새로 넣은 숫자, 작은 숫자가 메모해 둔 후보예요. 칸은 (줄, 칸)으로 불러요. (1, 1)이 왼쪽 위예요. 답은 하나뿐이고, 찍지 않고 풀리는지 컴퓨터로 확인했어요.',
    steps: [
      { title: '문제', body: '케이지 7개: 4+, 1−, 칸 하나짜리 4 두 개, 9+, 6×, 8×. 줄마다 1, 2, 3, 4가 한 번씩 들어가요.' },
      { title: '① 칸 하나짜리 케이지', body: '오른쪽 위 (1, 4)와 아래 (4, 3)은 칸 하나짜리 4예요. 적힌 대로 4를 넣어요.' },
      { title: '② ㄴ자 8×', body: '1~4 세 개를 곱해 8이 되는 건 1·2·4뿐이에요(2·2·2는 꺾인 칸이 나머지 두 칸과 줄을 같이 써서 안 돼요). 넷째 줄에는 이미 4가 있으니 4는 (3, 1)이에요. (4, 1)과 (4, 2)는 1·2로 메모해요.' },
      { title: '③ 9+ 케이지', body: '9는 2+3+4 또는 1+4+4예요. 4가 두 번 들어가려면 양 끝 (2, 3)과 (3, 2)가 4여야 하는데, (2, 3)의 세로줄에는 이미 4가 있어요. 그래서 2·3·4이고, 4는 양 끝이 아닌 (2, 2)예요(셋째 줄에도 4가 있어요). 양 끝은 2·3이에요.' },
      { title: '④ 네 칸 6×', body: '이 케이지의 네 칸은 모두 4가 이미 들어간 줄에 걸려 있어서 1~3만 쓸 수 있어요. 네 수를 곱해 6이 되려면 1·1·2·3뿐이에요. 넷째 세로줄의 세 칸은 서로 달라야 하니, 두 번 나오는 1 가운데 하나는 (3, 3)이에요.' },
      { title: '⑤ 줄에 하나 남은 자리', body: '넷째 줄은 (4, 1)·(4, 2)가 1·2, (4, 3)이 4예요. 남은 숫자 3은 (4, 4)에만 들어가요.' },
      { title: '⑥ 넷째 세로줄', body: '세로줄에 4와 3이 있으니 (2, 4)와 (3, 4)는 1·2예요. 셋째 줄에는 이미 1이 있으니 (3, 4)가 2, (2, 4)가 1이에요. 1×1×2×3 = 6으로 케이지도 맞아요.' },
      { title: '⑦ 4+ 케이지', body: '두 칸의 합이 4라면 1+3이에요(2+2는 같은 세로줄이라 안 돼요). 둘째 줄에는 이미 1이 있으니 (2, 1)이 3, (1, 1)이 1이에요.' },
      { title: '⑧ 마무리', body: '둘째 줄에 남은 숫자는 2라서 (2, 3) = 2, 9+에서 (3, 2) = 9 − 4 − 2 = 3이에요. 첫 줄의 1−는 2·3인데, 셋째 세로줄에 2가 있으니 (1, 3) = 3, (1, 2) = 2예요. 첫 세로줄에 1·3·4가 있으니 (4, 1) = 2, (4, 2) = 1. 완성이에요.' },
    ],
  },
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '케이지 안에서 숫자 겹치기 금지로 생각하기 — 같은 줄이 아니라면 케이지 안에서도 같은 숫자가 나올 수 있어요(ㄱ자 케이지의 양 끝처럼).',
    '−와 ÷의 순서 — 항상 큰 수에서 작은 수예요. 칸의 위치와는 상관없어요.',
    '판 크기 잊기 — 5×5에는 6이 없어요. 조합을 셀 때 1부터 N까지만 써요.',
    '메모 없이 머리로만 — 후보를 메모해 두면 줄 규칙과 케이지를 함께 보기 쉬워요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '칸을 누른 뒤 아래 숫자판이나 키보드 숫자로 넣어요. 화살표로 칸을 옮기고, Backspace로 지워요.',
    '메모 버튼(키보드 M)을 켜면 숫자가 작은 후보로 적혀요. 메모는 기록에 남지 않아요.',
    '케이지가 계산을 맞추면 숫자 돌이 노란 테두리로 웃어요. 틀리거나 줄에서 겹치면 찡그려요.',
    '막히면 후보가 둘뿐인 칸에서 "이 수라면?" 하고 한 번만 가정해 보세요. 곧 어긋나면 반대가 답이에요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 4×4로 감을 잡고, 6×6 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '켄켄 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '켄켄은 어떤 퍼즐인가요?', a: '일본의 수학 교사가 만든 계산 퍼즐로 알려져 있어요. 스도쿠처럼 줄마다 숫자를 한 번씩 넣고, 케이지마다 사칙연산을 맞춰요. PUZZLTHINK에서는 숫자를 바둑알 캐릭터에 담았어요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. 모든 맵은 정답이 하나뿐인지 컴퓨터로 확인하고, 사람이 쓰는 규칙만으로 끝까지 풀리는지도 확인한 뒤에 나와요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀어 성공하면 그 맵의 주인이 돼요. 다른 사람이 내 기록보다 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const KEN_EN: GuideCopy = {
  metaTitle: 'KenKen Rules & Strategies: How to Solve KenKen Puzzles',
  metaDescription: 'KenKen rules in four lines, then eight strategies in pictures: one-cell cages, big differences, splitting products, line sums and pairs. Ends with a solved 4×4.',
  keywords: ['KenKen', 'KenKen guide', 'how to solve KenKen', 'math puzzle', 'arithmetic puzzle', 'logic puzzle'],
  back: 'Back to KenKen', eyebrow: 'KENKEN GUIDE', title: 'How to Solve KenKen Puzzles', lead: 'Lines like sudoku, cages by arithmetic.',
  intro: 'To solve a KenKen, fill the one-cell cages first, then the cages with only one possible set of numbers, and use the "once per row and column" rule to place them. In KenKen every row and column holds the numbers 1 to N once, and the cells in each cage (the thick outlines) make the target in its corner with +, −, × or ÷. The eight strategies and the worked example below take you from a 4×4 to a 6×6 challenge without guessing.',
  tocTitle: 'Contents', rulesTitle: 'The rules',
  rules: [
    'Every row and every column holds each number from 1 to N once (N is the board size).',
    'A cage is a group of cells in a thick outline. Its numbers must make the target in its top-left corner.',
    '+ is a sum, × a product. − and ÷ appear only in two-cell cages: the larger number minus or divided by the smaller.',
    'A one-cell cage is simply its number. Inside a cage, numbers may repeat only if they are not in the same line.',
  ],
  principleTitle: 'The two rules in pictures',
  principles: [
    { title: 'Once per line', body: 'On a 4×4 board each line holds 1, 2, 3 and 4 once. This line\'s 6+ (2 + 4) and 2− (3 − 1) both hold too.' },
    { title: 'Cages by arithmetic', body: 'The four numbers of the 24× cage multiply to 24: 2 × 3 × 4 × 1. No number repeats in a line.' },
  ],
  sections: [
    { id: 'basic', title: 'Basic techniques', intro: 'What you can use the moment you see the board.', techs: [
      { id: 'kenOne', title: 'One-cell cages', body: 'A cage of one cell is its own target. Fill these first.' },
      { id: 'kenUnique', title: 'Cages with one filling', body: 'A two-cell 3+ is always 1 and 2; on 4×4 a two-cell 7+ is 3 and 4, and so is a two-cell 12×. You may not know which cell is which yet, but note both and you can strike those numbers from the rest of the line.' },
      { id: 'kenBig', title: 'Big differences and quotients', body: 'On a 4×4 board, 3− can only be 1 and 4. The bigger the difference or quotient, the fewer the fillings: on 6×6, 5− and 6÷ are both 1 and 6.' },
      { id: 'kenProduct', title: 'Split the product', body: 'Break a product into primes. On a 4×4 board a three-cell 24× can only be 2, 3 and 4. Fewer candidates decide the rest of the line too.' },
      { id: 'kenRepeat', title: 'Repeats in a bent cage', body: 'Inside a cage a number can repeat as long as the two cells share no line. The two ends of an L-shaped cage are in different rows and columns, so a 12× can be 2·3·2. Forget this and you strike out a right candidate.' },
    ] },
    { id: 'line', title: 'Line techniques', intro: 'Use "each number once per line" in your arithmetic.', techs: [
      { id: 'kenLine', title: 'The line sum', body: 'A 4×4 line adds up to 1 + 2 + 3 + 4 = 10. If three cells of a line form a 7+ cage, the fourth is 10 − 7 = 3. A 6×6 line adds up to 21.' },
      { id: 'kenHidden', title: 'A number with one place', body: 'If a number fits in only one cell of a line, it goes there. With the first two cells holding 1 and 2 between them, the 4 has only one place left.' },
      { id: 'kenPair', title: 'A shared pair', body: 'If two cells of a line both have only 1 and 3 left, those two numbers belong to them: strike 1 and 3 from every other cell of the line. Here the 2÷ could be 1·2 or 2·4; with 1 gone it is 2·4.' },
    ] },
  ],
  example: {
    title: 'Worked example — a 4×4 from start to finish',
    intro: 'A real 4×4 board from the game\'s practice mode, solved with only the techniques above. Gold marks the numbers each step places; small digits are noted candidates. Cells are named (row, column), with (1, 1) at the top left. The board has one answer and was checked by computer to solve without guessing.',
    steps: [
      { title: 'The puzzle', body: 'Seven cages: 4+, 1−, two one-cell 4s, 9+, 6× and 8×. Every row and column holds 1, 2, 3 and 4 once.' },
      { title: '① One-cell cages', body: '(1, 4) at the top right and (4, 3) at the bottom are one-cell 4s. Write the 4s in.' },
      { title: '② The bent 8×', body: 'Three numbers from 1–4 with product 8 can only be 1·2·4 (2·2·2 fails: the corner cell shares a line with both others). Row 4 already has a 4, so the 4 goes in (3, 1), and (4, 1) and (4, 2) are 1 and 2.' },
      { title: '③ The 9+', body: '9 is 2+3+4 or 1+4+4. Two 4s would have to sit at both ends, (2, 3) and (3, 2), but column 3 already has a 4. So the cage is 2·3·4, and the 4 is in neither end (row 3 has a 4 too): it is (2, 2). The ends are 2 and 3.' },
      { title: '④ The four-cell 6×', body: 'Every cell of this cage lies in a line that already has a 4, so only 1–3 can go in. Four numbers with product 6 must be 1·1·2·3. The three cells in column 4 must all differ, so one of the two 1s is (3, 3).' },
      { title: '⑤ The last spot in a row', body: 'Row 4 has 1 and 2 at (4, 1) and (4, 2) and a 4 at (4, 3). The 3 can only go in (4, 4).' },
      { title: '⑥ Column 4', body: 'Column 4 has 4 and 3, so (2, 4) and (3, 4) are 1 and 2. Row 3 already has a 1, so (3, 4) = 2 and (2, 4) = 1. Check the cage: 1×1×2×3 = 6.' },
      { title: '⑦ The 4+', body: 'Two cells adding to 4 are 1 and 3 (2+2 would repeat in one column). Row 2 already has a 1, so (2, 1) = 3 and (1, 1) = 1.' },
      { title: '⑧ Finishing', body: 'Row 2 is missing a 2, so (2, 3) = 2 and the 9+ gives (3, 2) = 9 − 4 − 2 = 3. The 1− in row 1 is 2 and 3; column 3 has a 2, so (1, 3) = 3 and (1, 2) = 2. Column 1 holds 1, 3 and 4, so (4, 1) = 2 and (4, 2) = 1. Solved.' },
    ],
  },
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Thinking a cage can\'t repeat a number — it can, as long as the two cells are not in the same line (like the ends of an L).',
    'Order in − and ÷ — always the larger number first, wherever the cells are.',
    'Forgetting the board size — a 5×5 board has no 6. Count fillings from 1 to N only.',
    'Keeping it all in your head — notes make it easy to see a cage and its lines together.',
  ],
  tipsTitle: 'Tips for speed',
  tips: [
    'Tap a cell, then a number on the pad or your keyboard. Arrows move between cells; Backspace clears.',
    'Turn on notes (or press M) to write small candidates. Notes are not part of your record.',
    'A cage that makes its target smiles with a lemon ring. A wrong cage or a repeat in a line frowns.',
    'When stuck, take a cell with two candidates and ask "what if it were this one?" once. If it breaks soon, it is the other.',
  ],
  ctaTitle: 'Ready to play?', ctaBody: 'Warm up on a 4×4 practice board, then claim new maps in the 6×6 challenge. Solve someone else\'s map faster than they did and it\'s yours.', ctaPlay: 'Play KenKen',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What is KenKen?', a: 'An arithmetic logic puzzle created in 2004 by the Japanese math teacher Tetsuya Miyamoto. Like sudoku, each line holds every number once; on top of that, each cage makes its target with +, −, × or ÷. On PUZZLTHINK the numbers sit on stone characters.' },
    { q: 'What are the rules of KenKen?', a: 'Two rules. Every row and every column holds each number from 1 to the board size once, and the numbers in each outlined cage make the target in its corner with the sign shown. A cage of one cell is simply its number.' },
    { q: 'Can a number repeat in a KenKen cage?', a: 'Yes, as long as the two cells are not in the same row or column. The two ends of an L-shaped cage can hold the same number.' },
    { q: 'Is KenKen the same as Calcudoku or Mathdoku?', a: 'The puzzle is the same. KenKen is a trademarked name, so other publishers call their versions Calcudoku or Mathdoku.' },
    { q: 'How is KenKen different from sudoku?', a: 'Both put each number once in every row and column. Sudoku adds boxes and gives you some numbers to start with; KenKen has no boxes and usually no given numbers, and uses cages with arithmetic targets instead.' },
    { q: 'Will I ever have to guess?', a: 'No. Every map is checked by computer to have one answer, and to be solvable to the end with the rules a person uses.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const HEX_KO: GuideCopy = {
  metaTitle: '육각 슬리더링크 공략 — 규칙과 안팎 칠하기, 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '육각 슬리더링크 처음이라면? 육각형 칸의 변을 이어 고리 하나를 만들고, 숫자는 그 칸을 두른 선의 개수예요. 0과 5, 점에서 이어 가기, 고리 안팎 칠하기, 하나의 고리 같은 실전 기술과 ⬡4 예제 풀이를 그림으로 정리했어요.',
  keywords: ['육각 슬리더링크', '헥사 슬리더링크', 'Hex Slitherlink', '슬리더링크 육각형', '슬리더링크 공략', '슬리더링크 푸는 법', '고리 퍼즐', '논리 퍼즐'],
  back: '육각 슬리더링크로 돌아가기', eyebrow: 'HEX SLITHERLINK GUIDE', title: '육각 슬리더링크 공략', lead: '변을 이어 고리 하나, 숫자는 둘레의 선.',
  intro: '육각 슬리더링크는 벌집처럼 놓인 육각형 칸의 변을 따라 선을 그어, 끊기거나 갈라지지 않는 고리 하나를 만드는 퍼즐이에요. 칸에 적힌 숫자는 그 칸의 여섯 변 중 선이 지나가는 변의 개수예요. 네모 슬리더링크와 달리 점마다 변이 세 개씩만 만나서, 한 점을 보면 다음 변이 금방 정해져요. 가장 강한 무기는 칸을 고리 안과 밖으로 나눠 칠하는 방법이에요. 아래 기술과 예제 하나면 ⬡6 챌린지도 풀 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '점과 점 사이의 변에 선을 그어 고리 하나를 만들어요.',
    '숫자는 그 육각형의 여섯 변 중 선이 지나가는 변의 개수예요. 숫자가 없는 칸은 몇 개든 괜찮아요.',
    '고리는 갈라지거나 엇갈리지 않아요. 점마다 선이 0개 또는 2개만 붙어요.',
    '고리는 딱 하나예요. 따로 떨어진 작은 고리가 생기면 안 돼요.',
  ],
  principleTitle: '그림으로 보는 두 규칙',
  principles: [
    { title: '숫자는 둘레의 선', body: '가운데 4는 여섯 변 중 넷에 선이 지나가요. 위의 2와 아래의 2, 옆의 1도 모두 맞아요. 노란 칸이 고리 안쪽이에요.' },
    { title: '점에는 선이 둘', body: '육각 판의 점에는 변이 세 개 만나요. 선이 둘 붙으면 남은 하나는 ✕예요. 셋 모두 그으면 고리가 갈라져요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '판을 처음 볼 때 바로 쓸 수 있는 기술이에요.', techs: [
      { id: 'hexZero', title: '0은 여섯 변 모두 ✕', body: '0 칸에는 선이 하나도 없어요. 여섯 변에 모두 ✕를 쳐 두면 이웃 칸의 숫자를 볼 때 훨씬 쉬워져요.' },
      { id: 'hexDot', title: '점에서 이어 가기', body: '점에 변은 셋뿐이라, 선 하나와 ✕ 하나가 붙으면 남은 변은 꼭 선이에요. 반대로 ✕가 둘이면 남은 변도 ✕예요(막다른 길).' },
      { id: 'hexFive', title: '5는 ✕ 하나만', body: '5는 여섯 변 중 다섯이 선이에요. ✕가 하나 정해지면 나머지 다섯 변은 모두 선이에요. 4와 2도 같은 방식으로 세어 보세요.' },
      { id: 'hexEdge', title: '가장자리의 0과 1은 밖', body: '판 가장자리 칸은 두 변이 판 바깥과 닿아요. 이 칸이 고리 안이라면 그 두 변에 모두 선이 생겨 2 이상이 되니, 가장자리의 0과 1은 밖이에요. 바깥 쪽 두 변은 ✕예요. 거꾸로 가장자리의 5와 6은 안이에요.' },
      { id: 'hexCorner', title: '꼭짓점의 4와 5는 안', body: '판 꼭짓점 칸은 세 변이 바깥과 닿아요. 이 칸이 밖이라면 선은 안쪽 이웃 셋과의 변에만 생겨 많아야 3이에요. 그래서 꼭짓점의 4와 5는 안이고, 바깥 세 변이 모두 선이에요. 5라면 안쪽 이웃 셋 중 둘이 밖이에요. 거꾸로 꼭짓점의 0, 1, 2는 밖이에요.' },
    ] },
    { id: 'inout', title: '안팎 칠하기', intro: '칸마다 고리 안인지 밖인지를 정하면, 선은 저절로 그어져요. 육각 슬리더링크의 핵심 기술이에요.', techs: [
      { id: 'hexInOut', title: '선은 안과 밖 사이에만', body: '이웃한 두 칸이 같은 쪽이면 사이 변은 ✕, 다른 쪽이면 선이에요. 그래서 칸의 안팎만 알면 변은 모두 정해져요.' },
      { id: 'hexRim', title: '판 바깥은 언제나 밖', body: '판의 테두리 너머는 모두 고리 밖이에요. 가장자리의 0은 바깥과 선 없이 붙어 있으니 밖이고, 0의 이웃도 모두 밖이에요.' },
      { id: 'hexCountIn', title: '숫자 = 다른 쪽 이웃의 수', body: '숫자는 그 칸과 다른 쪽에 있는 이웃(판 바깥 포함)의 수예요. 안쪽 2 칸의 이웃 둘이 벌써 밖이면, 남은 이웃 넷은 모두 안이에요.' },
      { id: 'hexWhich', title: '숫자 칸의 안팎', body: '1 칸의 이웃 둘이 벌써 밖이에요. 이 칸이 안이라면 다른 쪽 이웃이 둘이 되어 1을 넘으니, 이 칸은 밖이에요.' },
    ] },
    { id: 'advanced', title: '고급 기술', intro: '⬡5, ⬡6에서 막힐 때 쓰는 기술이에요.', techs: [
      { id: 'hexReach', title: '고리는 하나', body: '고리 안쪽 칸은 모두 한 덩어리로 이어져야 하고, 바깥 칸은 모두 판 밖까지 이어져야 해요. 가운데 칸이 밖이면 안쪽이 둘로 갈라지니, 이 칸은 안이에요.' },
      { id: 'hexProbe', title: '가정해 보기', body: '마지막 수단이에요. 한 칸을 안(또는 밖)이라고 가정하고 몇 수만 따라가 보세요. 점에 선이 셋 모이거나 숫자가 넘치면 가정이 틀린 거예요. 반대쪽이 답이에요.' },
    ] },
  ],
  example: {
    title: '예제 따라 풀기 — ⬡4 처음부터 끝까지',
    intro: '게임의 연습 ⬡4에서 실제로 나오는 판 하나를 안팎 칠하기로 풀어 봐요. 노란 칸이 고리 안, 파란 칸이 고리 밖, 금색 테두리가 그 단계에서 정한 칸이에요. 이웃한 두 칸의 안팎이 다르면 그 사이 변이 선이 되고, 금색 선이 새로 생긴 선이에요. 줄은 위에서부터 세요(4·5·6·7·6·5·4칸). 답은 하나뿐이고, 찍지 않고 풀리는지 컴퓨터로 확인했어요.',
    steps: [
      { title: '문제', body: '37칸에 숫자 13개. 0이 둘, 1이 셋, 5가 셋 있어요. 판 가장자리와 꼭짓점에 놓인 숫자부터 봐요.' },
      { title: '① 가장자리와 꼭짓점', body: '왼쪽 꼭짓점의 0, 둘째 줄 첫 칸의 1, 맨 아랫줄의 0과 1은 모두 밖이에요. 안이라면 판 바깥과 닿은 변마다 선이 생겨 숫자를 넘거든요. 오른쪽 아래 꼭짓점의 5는 반대로 안이에요. 밖이라면 선은 안쪽 이웃 셋과의 변에만 생겨 많아야 3이니까요.' },
      { title: '② 0의 이웃', body: '0은 둘레에 선이 하나도 없으니 이웃이 모두 자기와 같은 쪽, 곧 밖이에요. 두 0의 남은 이웃 여섯 칸을 밖으로 칠해요.' },
      { title: '③ 다 찬 1과 꼭짓점 5', body: '맨 아랫줄 1은 밖이고 오른쪽 이웃(꼭짓점 5)이 안이라, 선 하나를 벌써 채웠어요. 남은 이웃인 오른쪽 위 3은 밖이에요. 꼭짓점 5는 바깥 세 변과 왼쪽·왼쪽 위 이웃이 밖이라 선이 다섯이에요. 마지막 이웃인 오른쪽 위 칸은 안이에요.' },
      { title: '④ 숫자 세기', body: '셋째 줄의 1은 이웃 셋이 벌써 밖이라, 이 칸이 안이면 선이 셋이 돼요. 그래서 밖이에요. 여섯째 줄 2(밖)는 이웃 넷이 밖이니 남은 둘이 안이에요. 그 오른쪽 3(밖)은 이제 안쪽 이웃이 셋이라 다 찼고, 남은 이웃은 밖이에요.' },
      { title: '⑤ 둘째 줄의 5', body: '둘째 줄 5는 이웃 둘(두 개의 1)이 벌써 밖이에요. 이 칸이 밖이라면 안쪽 이웃이 다섯 필요한데 남은 이웃은 넷뿐이라, 이 칸은 안이에요. 그러면 두 1은 이 5와의 변으로 선 하나를 채웠으니, 나머지 이웃은 모두 밖이에요.' },
      { title: '⑥ 안쪽은 한 덩어리', body: '오른쪽 아래의 안쪽 칸 둘은 둘레가 거의 밖이라, 다른 안쪽 칸과 이어질 길이 다섯째 줄 오른쪽 끝 칸 하나뿐이에요. 그 칸은 안이에요. 그러면 다섯째 줄 3(밖)은 안쪽 이웃이 셋이 되어, 남은 두 이웃이 밖이에요.' },
      { title: '⑦ 길 이어 주기', body: '오른쪽 아래 안쪽 덩어리는 오른쪽 꼭짓점을 지나 위로만 나갈 수 있어요. 가운데 아래의 안쪽 두 칸은 왼쪽 아래로 가면 막다른 길이라, 한가운데 칸과 그 오른쪽 위 칸을 지나 위로 이어져요. 고리 안쪽이 둘로 나뉘면 안 되니까요.' },
      { title: '⑧ 남은 숫자', body: '셋째 줄 3(밖)은 안쪽 이웃이 셋이 되어 남은 이웃이 밖이에요. 다섯째 줄 4(안)는 바깥 이웃이 셋이라 하나가 더 밖이에요. 둘째 줄 5(안)는 이웃 다섯이 밖이니 마지막 이웃인 맨 윗줄 둘째 칸이 안이고, 그 칸은 오른쪽 옆 칸으로 이어져요. 왼쪽 아래에 홀로 남은 칸은 안쪽과 이을 수 없으니 밖이에요.' },
      { title: '⑨ 오른쪽 위 5와 완성', body: '둘째 줄 넷째 칸의 5는 안쪽 이웃이 둘, 바깥 이웃이 하나예요. 이 칸이 안이라면 선이 많아야 넷이라 밖이고, 그러면 남은 이웃 셋이 모두 안이에요. 고리 하나가 완성됐어요!' },
    ],
  },
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '네모 슬리더링크처럼 생각하기 — 육각 판의 점에는 변이 셋뿐이에요. 넷이 아니라서 한 점의 상태가 훨씬 빨리 정해져요.',
    '판 바깥 잊기 — 테두리 너머는 언제나 밖이에요. 가장자리 칸의 숫자를 셀 때 바깥도 이웃으로 세요.',
    '작은 고리 만들기 — 숫자를 다 맞춰도 고리가 둘이면 정답이 아니에요. 안쪽은 한 덩어리여야 해요.',
    '✕를 아끼기 — 선이 없는 변에 ✕를 쳐 두면 점에서 이어 가기를 바로 쓸 수 있어요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '펜으로 변을 탭하면 선, 한 번 더 탭하면 지워져요. 점에서 점으로 끌면 한 번에 여러 변을 그어요(선 위에서 시작하면 지워요). ✕는 마커로, 지우개로는 한 변씩 지워요.',
    '선이 셋 모인 점은 빨갛게, 선이 숫자보다 많은 칸은 빨간 점선으로 알려 줘요. 숫자를 맞춘 칸은 옅어지고, 크리스마스 에디션에서는 금별이 붙어요.',
    '크리스마스 에디션에서는 그은 선이 전구 줄이 돼요. 고리를 완성하면 전구가 차례로 켜지고 맨 위에 별이 떠요.',
    '0부터 ✕를 치고, 가장자리 칸에서 안팎을 정해 안쪽으로 들어오세요. 막히면 하나의 고리 규칙을 떠올려요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '연습 ⬡4로 감을 잡고, ⬡6 챌린지에서 새 맵을 차지해 보세요. 남의 맵을 그 사람보다 빨리 풀면 뺏을 수도 있어요.', ctaPlay: '육각 슬리더링크 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '육각 슬리더링크는 어떤 퍼즐인가요?', a: '네모 칸으로 하는 슬리더링크를 육각형 벌집 판으로 옮긴 퍼즐이에요. 숫자만큼 변을 이어 고리 하나를 만드는 규칙은 같지만, 점마다 변이 셋이라 생각하는 방식이 달라져요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. 모든 맵은 정답이 하나뿐이고, 사람이 쓰는 규칙만으로 끝까지 풀리는지 컴퓨터로 확인한 뒤에 나와요.' },
    { q: '⬡4, ⬡6은 무슨 뜻인가요?', a: '육각형 판의 한 변에 놓인 칸 수예요. ⬡4는 37칸, ⬡5는 61칸, ⬡6은 91칸이에요.' },
    { q: '챌린지 기록은 어떻게 매겨지나요?', a: '새로운 맵을 풀어 성공하면 그 맵의 주인이 돼요. 다른 사람이 내 기록보다 빨리 풀면 맵을 뺏겨요. 랭킹은 지금 가진 맵 개수로 정해져요.' },
  ],
};

const HEX_EN: GuideCopy = {
  metaTitle: 'How to Solve Hexagonal Slitherlink: Rules & Techniques',
  metaDescription: 'Slitherlink on hexagons: what 0s and 5s tell you, following a dot, colouring inside and outside, the one-loop rule, and a full board solved step by step.',
  keywords: ['hex slitherlink', 'hexagonal slitherlink', 'slitherlink guide', 'how to solve slitherlink', 'loop puzzle', 'logic puzzle'],
  back: 'Back to Hex Slitherlink', eyebrow: 'HEX SLITHERLINK GUIDE', title: 'How to Solve Hexagonal Slitherlink', lead: 'One loop along the sides; each number counts its lines.',
  intro: 'In hex slitherlink you draw along the sides of a honeycomb of hexagons to make one loop that never breaks or branches. A number in a cell says how many of its six sides the loop uses. Unlike square slitherlink only three sides meet at each dot, so one dot often decides the next side. The strongest tool is colouring each cell inside or outside the loop. These techniques and one worked example take you through a ⬡6 challenge.',
  tocTitle: 'Contents', rulesTitle: 'The rules',
  rules: [
    'Draw lines along the sides between dots to make a single loop.',
    'A number counts how many of that hexagon\'s six sides carry the loop. A cell without a number can have any count.',
    'The loop never branches or crosses: every dot has 0 or 2 lines.',
    'There is exactly one loop. No small separate loops.',
  ],
  principleTitle: 'The two rules in pictures',
  principles: [
    { title: 'A number counts its lines', body: 'The 4 in the middle has the loop on four of its six sides. The 2s and 1s around it hold too. The gold cells are inside the loop.' },
    { title: 'Two lines per dot', body: 'Three sides meet at each dot of a hex board. With two lines on a dot, the third side is ✕. Drawing all three would branch the loop.' },
  ],
  sections: [
    { id: 'basic', title: 'Basic techniques', intro: 'What you can use the moment you see the board.', techs: [
      { id: 'hexZero', title: 'A 0 crosses all six', body: 'A 0 has no line at all. Cross its six sides first and the numbers next to it get much easier.' },
      { id: 'hexDot', title: 'Follow the dot', body: 'A dot has only three sides, so one line and one ✕ means the third side is a line. Two ✕ mean the third is ✕ too (a dead end).' },
      { id: 'hexFive', title: 'A 5 has one ✕', body: 'A 5 uses five of its six sides. Once one side is crossed, the other five are lines. Count 4s and 2s the same way.' },
      { id: 'hexEdge', title: 'Edge 0s and 1s are outside', body: 'A cell on the edge of the board has two sides on the outside. If it were inside the loop, both would be lines, making at least 2, so an edge 0 or 1 is outside and its two outer sides are ✕. The other way round, an edge 5 or 6 is inside.' },
      { id: 'hexCorner', title: 'Corner 4s and 5s are inside', body: 'A corner cell has three sides on the outside. If it were outside, its only lines would be with its three inner neighbours, at most 3. So a corner 4 or 5 is inside and its three outer sides are lines; a 5 then has two of its three inner neighbours outside. The other way round, a corner 0, 1 or 2 is outside.' },
    ] },
    { id: 'inout', title: 'Inside and outside', intro: 'Decide whether each cell is inside or outside the loop and the lines draw themselves. This is the key technique of hex slitherlink.', techs: [
      { id: 'hexInOut', title: 'Lines only between inside and outside', body: 'Two neighbouring cells on the same side get ✕ between them; on different sides, a line. Know every cell\'s side and every side is known.' },
      { id: 'hexRim', title: 'Beyond the board is outside', body: 'Everything past the board\'s edge is outside the loop. A 0 on the edge touches the outside with no line, so it is outside, and so are all its neighbours.' },
      { id: 'hexCountIn', title: 'A number counts the other side', body: 'A number is how many neighbours (the outside of the board included) are on the other side from its cell. An inside 2 with two outside neighbours already has all its other four neighbours inside.' },
      { id: 'hexWhich', title: 'Which side is the number on?', body: 'This 1 already has two outside neighbours. If it were inside, two neighbours would differ from it, more than 1, so it is outside.' },
    ] },
    { id: 'advanced', title: 'Advanced techniques', intro: 'For when ⬡5 and ⬡6 boards stall.', techs: [
      { id: 'hexReach', title: 'One loop', body: 'The inside cells must form one piece, and every outside cell must reach the edge of the board. If the middle cell were outside, the inside would split in two, so it is inside.' },
      { id: 'hexProbe', title: 'What if?', body: 'The last resort. Suppose a cell is inside (or outside) and follow a few moves. If a dot gets three lines or a number overflows, the guess was wrong: it is the other side.' },
    ] },
  ],
  example: {
    title: 'Worked example — a ⬡4 from start to finish',
    intro: 'A real ⬡4 board from the game\'s practice mode, solved by colouring cells. Yellow cells are inside the loop, blue cells outside, and a gold ring marks what each step decides. Wherever two neighbouring cells differ, the side between them is a line; gold lines are new. Rows are counted from the top (4, 5, 6, 7, 6, 5 and 4 cells). The board has one answer and was checked by computer to solve without guessing.',
    steps: [
      { title: 'The puzzle', body: '37 cells and 13 numbers: two 0s, three 1s and three 5s. Start with the numbers on the edge and in the corners.' },
      { title: '① Edges and corners', body: 'The 0 in the left corner, the 1 at the start of row 2, and the 0 and 1 on the bottom row are all outside: inside, every side they share with the outside would be a line, too many for the number. The 5 in the bottom-right corner is the opposite: outside, its only lines would be with its three inner neighbours, at most 3. So it is inside.' },
      { title: '② Around the 0s', body: 'A 0 has no lines at all, so all its neighbours are on its side: outside. Colour the six remaining neighbours of the two 0s.' },
      { title: '③ A full 1 and the corner 5', body: 'The bottom-row 1 is outside and its right neighbour (the corner 5) is inside: that is its one line. Its last open neighbour, the 3 above to the right, is outside. The corner 5 now has five lines (three outer sides, its left and upper-left neighbours), so its last neighbour, upper right, is inside.' },
      { title: '④ Counting', body: 'The 1 in row 3 has three neighbours outside already; inside, it would have three lines, so it is outside. The 2 in row 6 (outside) has four neighbours outside, so its other two are inside. The 3 to its right (outside) now has three inside neighbours, so its last one is outside.' },
      { title: '⑤ The 5 in row 2', body: 'Two neighbours of the row-2 5 (the two 1s) are outside. Outside, it would need five inside neighbours with only four left, so it is inside. Both 1s now have their one line against this 5, so all their other neighbours are outside.' },
      { title: '⑥ One inside piece', body: 'The two inside cells at the bottom right are nearly walled in; their only way to the rest of the inside is the last cell of row 5. It is inside. The row-5 3 (outside) now has three inside neighbours, so its other two are outside.' },
      { title: '⑦ Joining up', body: 'The bottom-right inside piece can only go on up through the right corner. The two inside cells below the middle hit a dead end to the lower left, so they connect upward through the centre cell and the one above right of it. The inside must stay one piece.' },
      { title: '⑧ The remaining numbers', body: 'The row-3 3 (outside) has three inside neighbours, so its last one is outside. The row-5 4 (inside) has three outside neighbours and needs one more. The row-2 5 (inside) has five outside neighbours, so its sixth, the second cell of the top row, is inside, and it connects through its right-hand neighbour. The lone cell at the lower left cannot reach the inside, so it is outside.' },
      { title: '⑨ The top-right 5', body: 'The 5 in the fourth cell of row 2 has two inside neighbours and one outside. Inside, it could have at most four lines, so it is outside, and its other three neighbours are inside. One loop, done!' },
    ],
  },
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Thinking in squares — a hex dot has three sides, not four, so a dot settles much sooner.',
    'Forgetting the outside — past the edge is always outside. Count it as a neighbour of edge cells.',
    'Making small loops — meeting every number with two loops is still wrong. The inside must be one piece.',
    'Saving ✕ marks — crossing empty sides lets you follow dots at once.',
  ],
  tipsTitle: 'Tips for speed',
  tips: [
    'With the pen, tap a side for a line and tap again to clear it. Drag from dot to dot to draw several sides at once (start on a line to erase). ✕ comes from the marker; the eraser clears one side.',
    'A dot with three lines turns red, and a cell with too many lines gets a red dashed ring. A met number fades (a little gold star in the Christmas edition).',
    'In the Christmas edition your lines become a string of fairy lights. Close the loop and they light up one by one, with a star on top.',
    'Cross the 0s first, then settle edge cells inside or outside and work inwards. When stuck, think of the one-loop rule.',
  ],
  ctaTitle: 'Ready to play?', ctaBody: 'Warm up on a ⬡4 practice board, then claim new maps in the ⬡6 challenge. Solve someone else\'s map faster than they did and it\'s yours.', ctaPlay: 'Play Hex Slitherlink',
  faqTitle: 'FAQ',
  faq: [
    { q: 'What is hex slitherlink?', a: 'Slitherlink moved from a square grid to a honeycomb. The rule is the same, one loop that meets every number, but with three sides per dot the thinking changes.' },
    { q: 'Will I ever have to guess?', a: 'No. Every map has one answer and is checked by computer to be solvable to the end with the rules a person uses.' },
    { q: 'What do ⬡4 and ⬡6 mean?', a: 'The number of cells along one side of the hexagonal board. ⬡4 has 37 cells, ⬡5 61 and ⬡6 91.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

/** 블록쌓기's guide is a src/content/guides page (the newer system), so it has no copy here. */
const LIGHT_KO: GuideCopy = {
  metaTitle: '라이트업(아카리) 공략 — 전구 퍼즐 규칙과 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '라이트업(아카리) 처음이라면? 전구로 모든 칸을 밝히되 전구끼리 비추면 안 되고, 숫자는 옆 전구 수예요. 0의 둘레, 꽉 찬 숫자, 밝힐 방법이 하나뿐인 칸 같은 풀이 기술과 6×6 예제 풀이를 그림으로 정리했어요.',
  keywords: ['라이트업', '아카리', 'Light Up', 'Akari', '라이트업 공략', '라이트업 푸는 법', '아카리 공략', '전구 퍼즐', '논리 퍼즐'],
  back: '라이트업으로 돌아가기', eyebrow: 'LIGHT UP GUIDE', title: '라이트업(아카리) 공략', lead: '숫자로 전구를 놓고, 어두운 칸에서 거꾸로.',
  intro: '라이트업은 하얀 칸에 전구를 놓아 판 전체를 밝히는 퍼즐이에요. 일본에서는 아카리(明かり, 불빛)라고 불러요. 전구는 검은 칸에 막힐 때까지 가로·세로로 빛을 보내고, 두 전구가 서로를 비추면 안 돼요. 실마리는 두 군데서 나와요. 하나는 숫자 칸(옆에 전구가 몇 개인지), 다른 하나는 아직 어두운 칸(누가 나를 밝혀 줄 수 있는지)이에요. 아래 기술 여섯 개와 예제 하나면 쉬움부터 어려움까지 찍지 않고 풀 수 있어요.',
  tocTitle: '목차', rulesTitle: '기본 규칙',
  rules: [
    '하얀 칸에 전구를 놓아요. 전구는 자기 칸과, 같은 가로줄·세로줄을 검은 칸이나 판 끝까지 비춰요.',
    '모든 하얀 칸이 빛을 받아야 해요.',
    '두 전구가 서로를 비추면 안 돼요. 같은 줄에 두려면 사이에 검은 칸이 있어야 해요.',
    '숫자가 적힌 검은 칸은 위·아래·왼쪽·오른쪽에 붙은 전구 수예요. 숫자 없는 검은 칸은 빛만 막아요.',
  ],
  principleTitle: '그림으로 보는 두 규칙',
  principles: [
    { title: '빛은 검은 칸까지', body: '전구 하나가 가로줄과 세로줄을 비춰요. 오른쪽과 위의 검은 칸에서 빛이 멈춰요. 대각선으로는 빛이 가지 않아요.' },
    { title: '전구끼리는 서로 안 보이게', body: '윗줄의 두 전구는 서로를 비춰서 빨갛게 찡그려요. 아랫줄 두 전구는 사이에 검은 칸이 있어서 괜찮아요.' },
  ],
  sections: [
    { id: 'basic', title: '기본 기술', intro: '숫자 칸에서 바로 정할 수 있는 곳이에요.', techs: [
      { id: 'lightZero', title: '0의 둘레는 점', body: '0이 적힌 검은 칸의 네 옆에는 전구가 없어요. 점을 찍어 두면 나중에 "이 칸을 밝힐 수 있는 자리"를 셀 때 헷갈리지 않아요.' },
      { id: 'lightFull', title: '꽉 찬 숫자', body: '숫자 옆에 전구를 둘 수 있는 칸이 숫자만큼밖에 없으면 모두 전구예요. 가장자리의 3, 구석의 2, 어디서든 4가 처음부터 정해져요. 1 옆이 점과 검은 칸으로 막혀 한 칸만 남았을 때도 같아요.' },
      { id: 'lightDone', title: '다 찬 숫자', body: '숫자만큼 전구가 붙으면 나머지 옆 칸에는 전구가 없어요. 바로 점을 찍어요. 숫자가 노란 테두리로 바뀌면 다 찬 거예요.' },
    ] },
    { id: 'light', title: '빛 기술', intro: '전구가 비추는 칸과 아직 어두운 칸으로 정하는 기술이에요.', techs: [
      { id: 'lightLit', title: '빛이 닿은 칸엔 전구 금지', body: '이미 빛을 받은 칸에 전구를 두면 그 빛을 보낸 전구와 서로 비추게 돼요. 그래서 노란 칸은 전구 후보에서 빠져요. 전구 하나가 가로줄과 세로줄의 후보를 한꺼번에 지워 줘요.' },
      { id: 'lightOnly', title: '밝힐 방법이 하나뿐인 칸', body: '아직 어두운 칸을 하나 골라, 이 칸을 밝힐 수 있는 자리(자기 자신과 같은 줄의 빛 안 받은 빈칸)를 세어 보세요. 하나뿐이면 거기가 전구예요. 점 찍힌 칸이 벽 사이에 갇혀 있을 때 자주 나와요. 판 중반부터는 이 기술이 주력이에요.' },
    ] },
    { id: 'advanced', title: '고급 기술', intro: '보통·어려움에서 막힐 때 쓰는 기술이에요.', techs: [
      { id: 'lightDiag3', title: '3의 대각선', body: '3 옆 네 칸 중 세 칸이 전구예요. 대각선 칸에 전구를 두면 그 칸과 맞닿은 3의 옆 칸 둘이 모두 막혀 전구 자리가 둘밖에 안 남아요. 그래서 3(과 4)의 대각선 네 칸은 점이에요. 판 가장자리의 2도 같은 이유로 안쪽 대각선 두 칸에 전구가 없어요.' },
    ] },
  ],
  example: {
    title: '예제 따라 풀기 — 6×6 처음부터 끝까지',
    intro: '게임의 생성기가 만든 6×6 판 하나를 위 기술만으로 풀어 봐요(게임의 쉬움은 7×7이에요). 금색 테두리가 각 단계에서 새로 정한 칸, 작은 점이 "전구 없음" 표시, 노란 칸이 불이 들어온 칸이에요. 칸은 (줄, 칸)으로 불러요. (1, 1)이 왼쪽 위예요. 답은 하나뿐이고, 찍지 않고 풀리는지 컴퓨터로 확인했어요.',
    steps: [
      { title: '문제', body: '숫자 칸 여섯 개(0 둘, 1 넷)와 숫자 없는 검은 칸 넷. 0부터 찾아요.' },
      { title: '① 0의 둘레', body: '(1, 3)의 0과 (6, 2)의 0 옆 칸에는 전구가 없어요. (1, 2), (1, 4), (2, 3), (5, 2), (6, 3)에 점을 찍어요.' },
      { title: '② 꽉 찬 1', body: '(5, 1)의 1은 아래가 검은 칸, 오른쪽이 점이라 남은 위 칸 (4, 1)이 전구예요. 빛이 넷째 줄 전체와 (3, 1)까지 퍼져요.' },
      { title: '③ 위쪽 1', body: '(1, 5)의 1도 왼쪽이 점, 오른쪽이 검은 칸이라 아래 (2, 5)가 전구예요. 둘째 줄과 다섯째 세로줄이 밝아져요.' },
      { title: '④ 아래쪽 1 두 개', body: '(6, 4)의 1은 왼쪽이 점이고 오른쪽 (6, 5)는 이미 빛을 받아 전구를 둘 수 없어요. 위 (5, 4)가 전구예요. (5, 6)의 1도 위·왼쪽이 다 빛을 받아서 아래 (6, 6)이 전구예요.' },
      { title: '⑤ 구석의 어두운 칸', body: '(1, 1)은 아직 어두워요. 오른쪽 (1, 2)는 점이라 전구를 못 두고 그 너머는 검은 칸, 아래도 검은 칸이에요. 이 칸을 밝힐 방법은 자기 자리에 전구를 두는 것뿐이에요.' },
      { title: '⑥ 마지막 한 수', body: '(6, 3)은 점이 찍힌 어두운 칸이에요. 양옆이 검은 칸이라 위쪽에서만 빛이 올 수 있는데, (5, 3)과 (4, 3)은 이미 빛을 받았고 (2, 3)은 점이에요. 남은 자리는 (3, 3) 하나뿐! 전구를 놓으면 셋째 줄까지 모두 밝아져 완성이에요.' },
    ],
  },
  mistakesTitle: '자주 하는 실수',
  mistakes: [
    '대각선도 빛이 간다고 생각하기 — 빛은 가로·세로로만 가요. 대각선으로 놓인 두 전구는 괜찮아요.',
    '숫자 없는 검은 칸에도 전구 수 맞추기 — 숫자 없는 검은 칸은 빛을 막기만 해요. 옆에 전구가 몇 개든 상관없어요.',
    '빛을 받은 칸에 전구 두기 — 노란 칸에 전구를 두면 그 빛을 보낸 전구와 서로 비춰요.',
    '숫자만 보고 어두운 칸 잊기 — 숫자를 다 맞춰도 어두운 칸이 남아요. 그 칸을 밝힐 수 있는 자리를 세는 게 후반의 핵심이에요.',
  ],
  tipsTitle: '빠르게 푸는 꿀팁',
  tips: [
    '하얀 칸을 탭하면 전구 → 점 → 지우기 순서로 바뀌어요. 점이나 빈 칸에서 시작해 드래그하면 지나가는 칸에 같은 표시를 칠해요.',
    '0부터 점을 찍고, 꽉 찬 숫자로 첫 전구를 놓으세요. 거의 모든 판이 이렇게 시작돼요.',
    '서로 비추는 두 전구는 빨갛게 찡그리고, 전구가 너무 많은 숫자도 빨개져요. 숫자가 노란 테두리로 바뀌면 다 찬 거예요.',
    '막히면 어두운 칸을 하나씩 훑으며 "이 칸을 밝힐 수 있는 자리"를 세어 보세요. 그래도 안 되면 후보가 둘뿐인 곳에서 "여기에 놓으면?" 하고 한 번만 따라가 보세요. 곧 막히면 반대가 답이에요.',
    '되돌리기는 버튼이나 Ctrl/⌘+Z로 원하는 만큼 할 수 있어요.',
  ],
  ctaTitle: '이제 직접 풀어 볼까요?', ctaBody: '쉬움 7×7로 감을 잡고, 보통 10×10과 어려움 14×14에 도전해 보세요. 로그인 없이 바로 풀 수 있어요.', ctaPlay: '라이트업 하러 가기',
  faqTitle: '자주 묻는 질문',
  faq: [
    { q: '라이트업과 아카리는 같은 퍼즐인가요?', a: '네. 일본의 퍼즐 잡지에서 알려진 퍼즐로, 아카리(明かり, 불빛)라고도 불러요. 영어로는 Light Up 또는 Akari라고 해요. 미술관의 모든 방을 조명으로 비춘다는 뜻에서 "미술관"이라는 이름으로도 알려져 있어요.' },
    { q: '대각선으로 놓인 전구도 서로 비추나요?', a: '아니요. 빛은 가로·세로로만 가요. 대각선으로 붙은 두 전구는 괜찮아요.' },
    { q: '숫자 없는 검은 칸 옆에도 전구를 둬도 되나요?', a: '네. 숫자 없는 검은 칸은 빛을 막는 벽일 뿐, 옆 전구 수에는 제한이 없어요.' },
    { q: '찍어야 하는 문제도 있나요?', a: '없어요. 모든 판은 정답이 하나뿐인지 컴퓨터로 확인하고, 사람이 쓰는 규칙으로 끝까지 풀리는지도 확인한 뒤에 나와요. 쉬움은 기본 규칙만으로, 보통과 어려움은 "여기에 놓으면?" 추론을 몇 번 써야 풀려요.' },
    { q: '랭킹이나 챌린지도 있나요?', a: '네. 맵 뺏기에서 새 맵을 차지하거나 남의 맵을 더 빨리 풀어 빼앗을 수 있고, 가장 많은 맵을 가진 사람이 1위 왕관을 받아요. 난이도별 연습도 그대로 있어요.' },
  ],
};

const LIGHT_EN: GuideCopy = {
  metaTitle: 'How to Solve Light Up (Akari): Rules & Techniques',
  metaDescription: 'Light Up (Akari) rules and six techniques in pictures: 0s, full numbers and the only bulb that can light a dark cell, then a 6×6 solved step by step.',
  keywords: ['Light Up', 'Akari', 'Light Up puzzle', 'how to solve Akari', 'Akari strategy', 'Light Up rules', 'bulb puzzle', 'Nikoli puzzle', 'logic puzzle'],
  back: 'Back to Light Up', eyebrow: 'LIGHT UP GUIDE', title: 'How to Solve Light Up (Akari)', lead: 'Place bulbs from the numbers, then work back from the dark.',
  intro: 'In Light Up you place bulbs in white cells until the whole board is lit. In Japan it is called Akari ("light"). A bulb shines along its row and column until a black cell stops it, and no two bulbs may shine on each other. Clues come from two places: the numbered cells (how many bulbs touch them) and the cells still dark (who could possibly light them). These six techniques and one worked example take you from Easy to Hard without a single guess.',
  tocTitle: 'Contents', rulesTitle: 'The rules',
  rules: [
    'Place bulbs in white cells. A bulb lights its own cell and its row and column, up to a black cell or the edge.',
    'Every white cell must be lit.',
    'No bulb may light another bulb: two bulbs in one line need a black cell between them.',
    'A numbered black cell tells how many bulbs touch it, above, below, left and right. A black cell without a number only blocks light.',
  ],
  principleTitle: 'The two rules in pictures',
  principles: [
    { title: 'Light runs to a black cell', body: 'One bulb lights its row and column. The black cells to the right and above stop the light. Light never travels diagonally.' },
    { title: 'Bulbs must not see each other', body: 'The two bulbs in the top row light each other, so they frown in red. The two in the bottom row have a black cell between them and are fine.' },
  ],
  sections: [
    { id: 'basic', title: 'Basic techniques', intro: 'What the numbered cells settle the moment you see the board.', techs: [
      { id: 'lightZero', title: 'Dots around a 0', body: 'A 0 has no bulb next to it. Dot its four neighbours; later, when you count who could light a cell, the dots keep you honest.' },
      { id: 'lightFull', title: 'A full number', body: 'When a number has exactly as many free neighbours as it needs, they are all bulbs. An edge 3, a corner 2 and any 4 are settled from the start, and so is a 1 hemmed in by dots and black cells until one cell is left.' },
      { id: 'lightDone', title: 'A finished number', body: 'Once a number has all its bulbs, its other neighbours get none: dot them. A number that turns gold is finished.' },
    ] },
    { id: 'light', title: 'Light techniques', intro: 'Decide cells from where the light falls and where it is still dark.', techs: [
      { id: 'lightLit', title: 'No bulb in a lit cell', body: 'A bulb in a lit cell would shine on the bulb that lights it. So lit cells drop out as candidates: one bulb clears its whole row and column.' },
      { id: 'lightOnly', title: 'The only cell that can light it', body: 'Pick a dark cell and count the places that could still light it: itself and the unlit free cells in its row and column. If there is only one, the bulb goes there. It often happens to a dotted cell boxed in by walls, and from midgame on it is your main tool.' },
    ] },
    { id: 'advanced', title: 'Advanced technique', intro: 'For when Normal and Hard boards stall.', techs: [
      { id: 'lightDiag3', title: 'Diagonals of a 3', body: 'A 3 has bulbs on three of its four sides. A bulb on a diagonal cell would see two of those sides at once, leaving room for only two bulbs. So the four diagonal cells of a 3 (and a 4) are dots. For the same reason an edge 2 has no bulb on its two inner diagonals.' },
    ] },
  ],
  example: {
    title: 'Worked example — a 6×6 from start to finish',
    intro: 'A 6×6 board from the game\'s generator, solved with only the techniques above (the game\'s Easy boards are 7×7). A gold frame marks what each step decides, a small dot means "no bulb here", and yellow cells are lit. Cells are named (row, column), with (1, 1) at the top left. The board has one answer and was checked by computer to solve without guessing.',
    steps: [
      { title: 'The puzzle', body: 'Six numbered cells (two 0s, four 1s) and four plain black cells. Start with the 0s.' },
      { title: '① Around the 0s', body: 'No bulb touches the 0 at (1, 3) or the 0 at (6, 2). Dot (1, 2), (1, 4), (2, 3), (5, 2) and (6, 3).' },
      { title: '② A full 1', body: 'The 1 at (5, 1) has a black cell below and a dot to its right, so the cell above, (4, 1), is its bulb. Light fills row 4 and reaches (3, 1).' },
      { title: '③ The top 1', body: 'The 1 at (1, 5) has a dot on its left and a black cell on its right, so (2, 5) below it is a bulb. Row 2 and column 5 light up.' },
      { title: '④ Two 1s at the bottom', body: 'The 1 at (6, 4) has a dot on its left, and (6, 5) on its right is already lit, so no bulb can go there: (5, 4) above is the bulb. The 1 at (5, 6) has both its upper and left neighbours lit, so (6, 6) below it is a bulb.' },
      { title: '⑤ The dark corner', body: '(1, 1) is still dark. Its right neighbour (1, 2) is dotted and black cells lie beyond it and below. The only way to light it is a bulb in the cell itself.' },
      { title: '⑥ The last move', body: '(6, 3) is a dotted, dark cell. Black cells sit on both sides, so its light can only come from above, but (5, 3) and (4, 3) are already lit and (2, 3) is dotted. That leaves (3, 3) alone. A bulb there lights row 3 and the board is solved.' },
    ],
  },
  mistakesTitle: 'Common mistakes',
  mistakes: [
    'Thinking light goes diagonally — it only runs along rows and columns. Two bulbs touching at a corner are fine.',
    'Counting bulbs at plain black cells — a black cell without a number only blocks light; any number of bulbs may touch it.',
    'Putting a bulb in a lit cell — it would shine on the bulb that lit it.',
    'Watching only the numbers — when every number is happy there are often dark cells left. Counting who could light them is the late-game skill.',
  ],
  tipsTitle: 'Tips for speed',
  tips: [
    'Tap a white cell to cycle bulb → dot → empty. Start a drag on a dot or an empty cell to paint the same mark across cells.',
    'Dot around the 0s, then place the first bulbs from full numbers. Nearly every board opens this way.',
    'Two bulbs that see each other frown in red, and so does a number with too many bulbs. A number with a gold ring is done.',
    'When stuck, sweep the dark cells and count who could light each one. If that fails, try "what if a bulb goes here?" in a spot with two candidates. If it soon breaks, the other choice is right.',
    'Undo as far back as you like with the button or Ctrl/⌘+Z.',
  ],
  ctaTitle: 'Ready to play?', ctaBody: 'Warm up on Easy 7×7, then take on Normal 10×10 and Hard 14×14. No sign-in needed.', ctaPlay: 'Play Light Up',
  faqTitle: 'FAQ',
  faq: [
    { q: 'Are Light Up and Akari the same puzzle?', a: 'Yes. It was made famous by Japanese puzzle magazines as Akari ("light"), and is called Light Up in English. It is also known as "Bijutsukan" (art gallery), after the idea of lighting every room of a gallery.' },
    { q: 'Do bulbs light each other diagonally?', a: 'No. Light only runs along rows and columns, so two bulbs touching at a corner are fine.' },
    { q: 'Can I put bulbs next to a black cell without a number?', a: 'Yes. A plain black cell is just a wall that blocks light; it sets no limit on the bulbs around it.' },
    { q: 'Will I ever have to guess?', a: 'No. Every board is checked by computer to have one answer and to be solvable with the rules a person uses. Easy needs only the plain rules; Normal and Hard need a few "what if" steps.' },
    { q: 'Are there rankings or a challenge?', a: 'Yes. In the map challenge you claim new boards or steal others\' boards by solving them faster, and whoever holds the most boards wears the crown. Practice at three levels is still there.' },
  ],
};

export type LegacyLogicId = Exclude<LogicGameId, 'blockstack' | 'blockglass' | 'kakuro'>; // 카쿠로's guide lives in src/content/guides/kakuro.tsx
export const GUIDE_COPY: Record<LegacyLogicId, Record<'ko' | 'en', GuideCopy>> = {
  masyu: { ko: MASYU_KO, en: MASYU_EN },
  nonogram: { ko: NONO_KO, en: NONO_EN },
  starbattle: { ko: STAR_KO, en: STAR_EN },
  binairo: { ko: BIN_KO, en: BIN_EN },
  onestroke: { ko: PATH_KO, en: PATH_EN },
  colorlink: { ko: LINK_KO, en: LINK_EN },
  magicswap: { ko: MAGIC_KO, en: MAGIC_EN },
  nurikabe: { ko: NURI_KO, en: NURI_EN },
  hitori: { ko: HITORI_KO, en: HITORI_EN },
  kenken: { ko: KEN_KO, en: KEN_EN },
  hexslither: { ko: HEX_KO, en: HEX_EN },
  lightup: { ko: LIGHT_KO, en: LIGHT_EN },
};
