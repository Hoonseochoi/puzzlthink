// 마슈 · 노노그램 · 스타배틀 공략 pages: copy (ko / en) and the small pictures for each technique.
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
  // 히토리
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
  metaTitle: 'Masyu Guide — Black & White Pearl Rules and Solving Techniques | PUZZLTHINK',
  metaDescription: 'New to Masyu? The black and white pearl rules, edge patterns, three whites in a row, no small loops and more, explained with pictures.',
  keywords: ['Masyu', 'Masyu guide', 'how to solve Masyu', 'pearl puzzle', 'Nikoli puzzle', 'logic puzzle'],
  back: 'Back to Masyu', eyebrow: 'MASYU GUIDE', title: 'Masyu Guide', lead: 'Go straight through white, turn on black.',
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
  metaTitle: 'Nonogram Guide — From Overlap to Advanced Techniques | PUZZLTHINK',
  metaDescription: 'New to nonograms? Reading the clues, overlap, full lines, edge pushing, unreachable cells and more, explained with pictures.',
  keywords: ['Nonogram', 'Picross', 'Griddler', 'nonogram guide', 'how to solve nonograms', 'logic puzzle', 'picture puzzle'],
  back: 'Back to Nonogram', eyebrow: 'NONOGRAM GUIDE', title: 'Nonogram Guide', lead: 'Find the picture from numbers alone.',
  intro: 'A nonogram hides a picture: the numbers beside each row and column tell you which cells to fill. Fill only the cells that are certain, one line at a time, and you never need to guess. The techniques below are how you find those cells.',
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
    { q: 'Are Picross and nonograms the same?', a: 'Yes. Nonogram, Picross, Griddlers and Paint by Numbers are names for the same puzzle.' },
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
  metaTitle: 'Star Battle Guide — Rules and Solving Techniques | PUZZLTHINK',
  metaDescription: 'New to Star Battle? One per row, column and region, no touching, then small regions, regions stuck in a row, two regions in two rows and more, explained with pictures.',
  keywords: ['Star Battle', 'Star Battle guide', 'how to solve Star Battle', 'queens puzzle tips', 'Two Not Touch', 'logic puzzle'],
  back: 'Back to Star Battle', eyebrow: 'STAR BATTLE GUIDE', title: 'Star Battle Guide', lead: 'Find where stones can\'t go first.',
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
  metaTitle: 'Binairo Guide — Black & White Stone Rules and Techniques | PUZZLTHINK',
  metaDescription: 'New to Binairo (Takuzu)? No three in a row, half and half, reading = and × signs and more, explained with stone pictures.',
  keywords: ['Binairo', 'Takuzu', 'binary puzzle', 'Binairo guide', 'how to solve Takuzu', 'logic puzzle'],
  back: 'Back to Binairo', eyebrow: 'BINAIRO GUIDE', title: 'Binairo Guide', lead: 'Never three, always half.',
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
  metaTitle: 'One Stroke Guide — Visit Every Cell in Number Order | PUZZLTHINK',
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
  metaTitle: 'Color Link Guide — Connect the Colour Pairs, Fill Every Cell | PUZZLTHINK',
  metaDescription: 'New to Numberlink (Arukone)? Pairs along walls, corners, leaving no empty cell and not blocking other pairs, explained with pictures.',
  keywords: ['Color Link', 'Numberlink', 'Arukone', 'connect the dots puzzle', 'colour pairs puzzle', 'logic puzzle'],
  back: 'Back to Color Link', eyebrow: 'COLOR LINK GUIDE', title: 'Color Link Guide', lead: 'Same colours together, no cell left empty.',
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
  metaTitle: 'Magic Square Swap Guide — How to Find the Swapped Numbers | PUZZLTHINK',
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
  metaDescription: '누리카베 처음이라면? 숫자마다 그 크기의 섬 하나, 바다는 한 덩어리, 2×2 돌 덩어리 금지. 1의 둘레, 두 섬 사이, 닿지 않는 칸, 나갈 길이 하나뿐인 섬 같은 실전 풀이 기술을 그림으로 정리했어요.',
  keywords: ['누리카베', '섬 만들기', 'Nurikabe', '누리카베 공략', '누리카베 푸는 법', '섬 퍼즐', '니코리 퍼즐', '논리 퍼즐'],
  back: '누리카베로 돌아가기', eyebrow: 'NURIKABE GUIDE', title: '누리카베(섬 만들기) 공략', lead: '섬은 숫자만큼, 바다는 한 덩어리로.',
  intro: '누리카베는 숫자가 적힌 칸마다 그 숫자 크기의 섬을 만들고, 나머지 칸을 바둑알 바다로 채우는 퍼즐이에요. 잘 푸는 사람은 섬보다 바다를 먼저 봐요. 섬이 될 수 없는 칸을 돌로 채우다 보면 섬 모양이 저절로 드러나거든요. 아래 기술 일곱 개면 10×10 챌린지도 찍지 않고 풀 수 있어요.',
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
  metaTitle: 'Nurikabe Guide — Island and Sea Rules, Solving Techniques | PUZZLTHINK',
  metaDescription: 'New to Nurikabe? One island per number, one connected sea, no 2×2 pools. Learn the real techniques with pictures: around the 1s, between two islands, unreachable cells, islands with one way out.',
  keywords: ['Nurikabe', 'Nurikabe guide', 'how to solve Nurikabe', 'island puzzle', 'Nikoli puzzle', 'logic puzzle'],
  back: 'Back to Nurikabe', eyebrow: 'NURIKABE GUIDE', title: 'Nurikabe Guide', lead: 'Islands as big as their numbers, one sea.',
  intro: 'In Nurikabe every number grows an island of exactly that many cells, and every other cell is sea, laid with stones. Good solvers look at the sea first: fill the cells that can\'t be island and the islands appear by themselves. These seven techniques take you through a 10×10 challenge without a single guess.',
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
  metaDescription: '히토리 처음이라면? 줄마다 같은 숫자는 한 번만, 돌끼리는 붙지 않게, 남은 칸은 한 덩어리로. 혼자인 숫자, 사이에 낀 칸, 나란히 붙은 쌍, 끊기면 안 되는 칸 같은 실전 기술을 그림으로 정리했어요.',
  keywords: ['히토리', 'Hitori', '히토리 공략', '히토리 푸는 법', '숫자 지우기 퍼즐', '니코리 퍼즐', '논리 퍼즐'],
  back: '히토리로 돌아가기', eyebrow: 'HITORI GUIDE', title: '히토리 공략', lead: '겹치는 숫자는 덮고, 남은 칸은 하나로.',
  intro: '히토리는 숫자가 가득한 판에서 겹치는 숫자를 바둑알로 덮어, 가로·세로 줄마다 같은 숫자가 한 번씩만 남게 하는 퍼즐이에요. 이름은 일본어로 "혼자"라는 뜻이에요. 잘 푸는 사람은 덮을 칸보다 남길 칸을 먼저 찾아요. 남길 칸이 정해지면 덮을 칸이 따라오거든요. 아래 기술 여섯 개면 10×10 챌린지도 찍지 않고 풀 수 있어요.',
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
    ] },
    { id: 'chain', title: '이어 가기 기술', intro: '한 칸을 정하면 둘레가 따라 정해져요.', techs: [
      { id: 'hitoriBeside', title: '돌 옆은 남기기', body: '돌을 하나 놓으면 위·아래·왼쪽·오른쪽 네 칸은 모두 남겨요. 돌끼리는 붙을 수 없으니까요.' },
      { id: 'hitoriTwin', title: '남긴 숫자의 짝 덮기', body: '동그라미 친 숫자와 같은 숫자가 같은 줄에 있으면 그 칸은 덮어요. 덮으면 그 옆은 남기고, 남기면 짝을 덮고… 이렇게 사슬처럼 풀려요.' },
    ] },
    { id: 'link', title: '연결 기술', intro: '남은 칸이 한 덩어리여야 한다는 규칙으로 칸을 정해요.', techs: [
      { id: 'hitoriCut', title: '끊기면 안 되는 칸', body: '어떤 칸을 덮으면 남은 칸이 둘로 갈라진다면 그 칸은 남겨요. 구석 칸이 돌에 둘러싸이기 직전일 때, 마지막 출구를 지켜 주세요.' },
    ] },
  ],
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
  metaTitle: 'Hitori Guide — Covering Repeated Numbers, Solving Techniques | PUZZLTHINK',
  metaDescription: 'New to Hitori? Each number once per row and column, no two stones touching, the rest in one piece. Learn the real techniques with pictures: lone numbers, sandwiches, adjacent pairs and cells that must not be cut.',
  keywords: ['Hitori', 'Hitori guide', 'how to solve Hitori', 'number puzzle', 'Nikoli puzzle', 'logic puzzle'],
  back: 'Back to Hitori', eyebrow: 'HITORI GUIDE', title: 'Hitori Guide', lead: 'Cover the repeats, keep the rest in one piece.',
  intro: 'Hitori starts with a board full of numbers. Cover repeated numbers with stones until every row and column has each number at most once. The name is Japanese for "alone". Good solvers look for the cells that stay before the cells to cover: once a cell stays, the cells to cover follow. These six techniques take you through a 10×10 challenge without a single guess.',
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
    ] },
    { id: 'chain', title: 'Chain techniques', intro: 'Deciding one cell decides its neighbours.', techs: [
      { id: 'hitoriBeside', title: 'Keep the cells beside a stone', body: 'Every stone keeps its four neighbours: stones can never touch.' },
      { id: 'hitoriTwin', title: 'Cover a kept number\'s twins', body: 'If a ringed number has a twin in its row or column, cover the twin. Its neighbours then stay, their twins are covered, and the board unravels like a chain.' },
    ] },
    { id: 'link', title: 'Connection technique', intro: 'Use the one-piece rule to decide cells.', techs: [
      { id: 'hitoriCut', title: 'A cell that must not be cut', body: 'If covering a cell would split the uncovered cells in two, it stays. Watch corner cells about to be walled in and keep their last way out.' },
    ] },
  ],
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
    { q: 'What is Hitori?', a: 'A shading logic puzzle made famous by Japanese puzzle magazines. True to its name ("alone"), the goal is to leave every number alone in its lines. On PUZZLTHINK you cover cells with stones instead of shading them.' },
    { q: 'Will I ever have to guess?', a: 'No. Every map is checked by computer to have one answer, and to be solvable to the end with the rules a person uses.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const KEN_KO: GuideCopy = {
  metaTitle: '켄켄 공략 — 케이지 계산과 줄 규칙, 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '켄켄 처음이라면? 줄마다 1부터 N까지 한 번씩, 케이지는 적힌 덧셈·뺄셈·곱셈·나눗셈을 맞춰요. 칸 하나 케이지, 큰 차와 몫, 곱 쪼개기, 줄의 합, 한 자리뿐인 숫자 같은 실전 기술을 그림으로 정리했어요.',
  keywords: ['켄켄', 'KenKen', '켄켄 공략', '켄켄 푸는 법', '계산 퍼즐', '숫자 퍼즐', '스도쿠 비슷한 퍼즐', '논리 퍼즐'],
  back: '켄켄으로 돌아가기', eyebrow: 'KENKEN GUIDE', title: '켄켄 공략', lead: '줄은 스도쿠처럼, 케이지는 계산으로.',
  intro: '켄켄은 가로·세로 줄마다 1부터 N까지 한 번씩 넣으면서, 굵은 선으로 묶인 칸(케이지)의 숫자가 적힌 계산을 맞추게 하는 퍼즐이에요. 스도쿠처럼 줄 규칙을 쓰지만, 처음 실마리는 케이지의 계산에서 나와요. 케이지마다 가능한 조합을 떠올려 후보를 메모하면 판이 차례로 풀려요. 아래 기술 다섯 개면 6×6 챌린지도 풀 수 있어요.',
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
      { id: 'kenBig', title: '큰 차와 몫', body: '4×4에서 3−는 1과 4뿐이에요(4−1). 차나 몫이 클수록 조합이 적어요. 6×6의 5−는 1과 6, 6÷는 1과 6이에요.' },
      { id: 'kenProduct', title: '곱 쪼개기', body: '곱은 소인수로 쪼개 보세요. 4×4에서 칸 세 개의 24×는 2, 3, 4의 곱뿐이에요. 후보가 줄면 같은 줄의 다른 칸도 정해져요.' },
    ] },
    { id: 'line', title: '줄 기술', intro: '줄마다 1부터 N까지 한 번씩이라는 규칙을 계산에 써요.', techs: [
      { id: 'kenLine', title: '줄의 합', body: '4×4의 한 줄 합은 1+2+3+4 = 10이에요. 같은 줄의 세 칸이 7+ 케이지라면 남은 한 칸은 10−7 = 3이에요. 6×6의 줄 합은 21이에요.' },
      { id: 'kenHidden', title: '한 자리뿐인 숫자', body: '줄에서 어떤 숫자가 들어갈 수 있는 칸이 하나뿐이면 그 칸이 답이에요. 앞의 두 칸이 1, 2 중 하나씩이라면 4는 남은 칸에만 들어가요.' },
    ] },
  ],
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
  metaTitle: 'KenKen Guide — Cage Arithmetic and Line Rules, Solving Techniques | PUZZLTHINK',
  metaDescription: 'New to KenKen? Every number once per row and column, and every cage makes its sum, difference, product or quotient. Learn the real techniques with pictures: one-cell cages, big differences, splitting products, line sums and hidden singles.',
  keywords: ['KenKen', 'KenKen guide', 'how to solve KenKen', 'math puzzle', 'arithmetic puzzle', 'logic puzzle'],
  back: 'Back to KenKen', eyebrow: 'KENKEN GUIDE', title: 'KenKen Guide', lead: 'Lines like sudoku, cages by arithmetic.',
  intro: 'In KenKen every row and column holds the numbers 1 to N once, and the cells in each cage (the thick outlines) make the target in its corner. The line rule is sudoku\'s, but the first clues come from the arithmetic: think of the fillings each cage allows, note the candidates, and the board unravels. These five techniques take you through a 6×6 challenge.',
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
      { id: 'kenBig', title: 'Big differences and quotients', body: 'On a 4×4 board, 3− can only be 1 and 4. The bigger the difference or quotient, the fewer the fillings: on 6×6, 5− and 6÷ are both 1 and 6.' },
      { id: 'kenProduct', title: 'Split the product', body: 'Break a product into primes. On a 4×4 board a three-cell 24× can only be 2, 3 and 4. Fewer candidates decide the rest of the line too.' },
    ] },
    { id: 'line', title: 'Line techniques', intro: 'Use "each number once per line" in your arithmetic.', techs: [
      { id: 'kenLine', title: 'The line sum', body: 'A 4×4 line adds up to 1 + 2 + 3 + 4 = 10. If three cells of a line form a 7+ cage, the fourth is 10 − 7 = 3. A 6×6 line adds up to 21.' },
      { id: 'kenHidden', title: 'A number with one place', body: 'If a number fits in only one cell of a line, it goes there. With the first two cells holding 1 and 2 between them, the 4 has only one place left.' },
    ] },
  ],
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
    { q: 'What is KenKen?', a: 'An arithmetic logic puzzle created by a Japanese math teacher. Like sudoku, each line holds every number once; on top of that, each cage makes its target with +, −, × or ÷. On PUZZLTHINK the numbers sit on stone characters.' },
    { q: 'Will I ever have to guess?', a: 'No. Every map is checked by computer to have one answer, and to be solvable to the end with the rules a person uses.' },
    { q: 'How does the challenge ranking work?', a: 'Clear a new map and it is yours. If someone solves it faster than your time, they take it. The ranking counts the maps you own.' },
  ],
};

const HEX_KO: GuideCopy = {
  metaTitle: '육각 슬리더링크 공략 — 규칙과 안팎 칠하기, 풀이 기술 총정리 | PUZZLTHINK',
  metaDescription: '육각 슬리더링크 처음이라면? 육각형 칸의 변을 이어 고리 하나를 만들고, 숫자는 그 칸을 두른 선의 개수예요. 0과 5, 점에서 이어 가기, 고리 안팎 칠하기, 하나의 고리 같은 실전 기술을 그림으로 정리했어요.',
  keywords: ['육각 슬리더링크', '헥사 슬리더링크', 'Hex Slitherlink', '슬리더링크 육각형', '슬리더링크 공략', '슬리더링크 푸는 법', '고리 퍼즐', '논리 퍼즐'],
  back: '육각 슬리더링크로 돌아가기', eyebrow: 'HEX SLITHERLINK GUIDE', title: '육각 슬리더링크 공략', lead: '변을 이어 고리 하나, 숫자는 둘레의 선.',
  intro: '육각 슬리더링크는 벌집처럼 놓인 육각형 칸의 변을 따라 선을 그어, 끊기거나 갈라지지 않는 고리 하나를 만드는 퍼즐이에요. 칸에 적힌 숫자는 그 칸의 여섯 변 중 선이 지나가는 변의 개수예요. 네모 슬리더링크와 달리 점마다 변이 세 개씩만 만나서, 한 점을 보면 다음 변이 금방 정해져요. 가장 강한 무기는 칸을 고리 안과 밖으로 나눠 칠하는 방법이에요. 아래 기술이면 ⬡6 챌린지도 풀 수 있어요.',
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
  metaTitle: 'Hex Slitherlink Guide — Rules, Inside/Outside Colouring and Solving Techniques | PUZZLTHINK',
  metaDescription: 'New to hex slitherlink? Join the sides of the hexagons into one loop; each number counts the lines around its cell. Learn the real techniques with pictures: 0s and 5s, following a dot, colouring inside and outside, and the one-loop rule.',
  keywords: ['hex slitherlink', 'hexagonal slitherlink', 'slitherlink guide', 'how to solve slitherlink', 'loop puzzle', 'logic puzzle'],
  back: 'Back to Hex Slitherlink', eyebrow: 'HEX SLITHERLINK GUIDE', title: 'Hex Slitherlink Guide', lead: 'One loop along the sides; each number counts its lines.',
  intro: 'In hex slitherlink you draw along the sides of a honeycomb of hexagons to make one loop that never breaks or branches. A number in a cell says how many of its six sides the loop uses. Unlike square slitherlink only three sides meet at each dot, so one dot often decides the next side. The strongest tool is colouring each cell inside or outside the loop. These techniques take you through a ⬡6 challenge.',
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
// 라이트업's rules and tips are on its own page (TextGuide, LightUpGuide messages); no separate /light-up/guide page yet.
export type LegacyLogicId = Exclude<LogicGameId, 'blockstack' | 'blockglass' | 'lightup' | 'kakuro'>; // 라이트업 and 카쿠로 have their guides in the page (TextGuide, GameArticle)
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
};
