// 게임 연구소's articles at the moment they help: which piece to offer after a loss, a slow clear or a personal best.
//
// Plain data, safe in client code (the article registries under src/content are server-only: never import them here).
// Every line says what the article really holds, and every href, #section included, is checked in both languages by
//   node scripts/reads/check-links.mjs      (run it after editing this file or renaming an article section)
//
// Keyed by the game page's path ("/wallgo"), as GuideNudge takes it. Three lists per game:
// - lost: a lost game, a failed floor or board, a 복기 of a loss, a low win rate
// - slow: a clear slower than the average, few clears
// - best: a personal best, a win over a hard AI, the game's ranking (how a top player does it)
// The game's own guide is not listed: it always comes first (readStore.ts) and is what is left when a list runs out.

/** Where a card was shown. It goes to analytics with the article, and picks the list. */
export type ReadMoment = 'lost' | 'slow' | 'best' | 'tower' | 'region' | 'replay' | 'records' | 'rank';
export type ReadKind = 'guide' | 'mistakes' | 'why' | 'ai' | 'master' | 'theory' | 'data' | 'story';
export type Read = { href: string; kind: ReadKind; ko: string; en: string };
export type GameReads = { lost?: Read[]; slow?: Read[]; best?: Read[] };

/** The small line over the title: what kind of piece it is. */
export const READ_LABEL: Record<ReadKind, { ko: string; en: string }> = {
  guide: { ko: '공략 보시고', en: 'Read the guide' },
  mistakes: { ko: '공략', en: 'Guide' },
  why: { ko: '사람들이 지는 까닭', en: 'Why people lose' },
  ai: { ko: 'AI의 약점', en: 'Gaps in the AI' },
  master: { ko: '고수의 비법', en: 'How the best play' },
  theory: { ko: '퍼즐의 게임이론', en: 'The theory behind it' },
  data: { ko: '기록으로 본 퍼즐', en: 'What the records show' },
  story: { ko: '퍼즐의 탑 이야기', en: 'From the tower' },
};

const r = (kind: ReadKind, href: string, ko: string, en: string): Read => ({ kind, href, ko, en });
const why = (at: string, ko: string, en: string) => r('why', `/devlog/lose-${at}`, ko, en);
const ai = (slug: string, ko: string, en: string) => r('ai', `/devlog/ai-${slug}#exploits`, ko, en);
const master = (at: string, ko: string, en: string) => r('master', `/devlog/ranker-${at}`, ko, en);
const theory = (at: string, ko: string, en: string) => r('theory', `/game-theory/${at}`, ko, en);
const data = (at: string, ko: string, en: string) => r('data', `/devlog/${at}`, ko, en);
/** The guide's own "common mistakes" section. */
const mistakes = (path: string) => r('mistakes', `${path}/guide#mistakes`, '자주 하는 실수, 나도 했을까요?', 'Common mistakes: was it one of these?');
const secondGame = data('practice-curves#curve', '가장 크게 빨라지는 건 두 번째 판이에요', 'The second game is where you speed up most');

export const READS: Record<string, GameReads> = {
  // ── 벽바둑 · 장기 · 말 놓기 ──
  '/wallgo': {
    lost: [
      why('wallgo#same-piece', '움직이던 말만 또 움직이고 있지 않나요?', 'Moving the same piece again and again?'),
      why('wallgo#wall-side', '자리만 고르고, 벽은 대충 세우지 않았나요?', 'You chose the square. Did you choose the wall?'),
      why('wallgo#early-room', '작은 방을 너무 일찍 닫으면 왜 질까요?', 'Why closing a small room too soon loses'),
      ai('wallgo', '어려움 AI가 못 보는 두 턴 뒤의 함정', 'The trap two turns away that Hard cannot see'),
      mistakes('/wallgo'),
    ],
    best: [master('killer#moment-wallgo-trap', '세 면이 막힌 AI 말, 마지막 한 면을 닫는 법', 'An AI piece with three sides closed: shutting the last one')],
  },
  '/wallgo-2': {
    lost: [
      why('wallgo-2#early-room', '방부터 잠그고 있지 않나요?', 'Locking the room first?'),
      why('wallgo-2#one-kind', '한 종류의 말만 쓰고 있지 않나요?', 'Using only one kind of piece?'),
      why('wallgo-2#self-trap', '내 벽에 내 말이 갇히는 순간', 'When your own wall traps your own piece'),
      mistakes('/wallgo-2'),
    ],
    best: [
      master('baksudal#moment-placement', 'AI를 이긴 10판 중 7판이 같은 배치예요', 'Seven of ten wins over the AI open the same way'),
      master('killer#moment-wallgo-cut', 'AI 말과 빈 땅 사이, 문 하나를 닫는 법', 'One door between the AI and empty land, and how to shut it'),
    ],
  },
  '/janggi': {
    lost: [
      why('12-janggi#greedy', '눈앞의 말을 무조건 잡고 있지 않나요?', 'Taking whatever is in reach?'),
      why('12-janggi#hand', '잡은 말을 손에 쥐고만 있지 않나요?', 'Sitting on the pieces you captured?'),
      why('12-janggi#king-entry', '상대 王이 걸어 들어오는 걸 놓치지 않았나요?', 'Did you miss the king walking in?'),
      ai('twelve-janggi', '어려움 AI가 미리 못 막는 王의 길', 'The king march Hard may not stop in time'),
      mistakes('/janggi'),
    ],
    best: [
      master('killer#moment-janggi-ban', '기다려서 반복 금지를 끌어내는 법', 'Waiting until the repetition ban moves the AI'),
      master('killer#moment-janggi-drop', '지켜지는 칸에 장을 놓는 한 수', 'One drop: the rook on a guarded square'),
    ],
  },
  '/russian-janggi': {
    lost: [
      mistakes('/russian-janggi'),
      ai('russian-janggi', '어려움 AI는 네 수째의 이중 위협을 못 막아요', 'Hard does not prevent a fork on the fourth ply'),
    ],
    best: [
      master('hamster29#moment-cover', '막지 말고, 작은 말을 덮어 보세요', 'Do not block. Cover the small piece'),
      master('killer#more-ai', '첫 수는 가장 큰 컵을 가운데에', 'Open with the largest cup in the centre'),
    ],
  },
  '/card-janggi': { lost: [mistakes('/card-janggi'), r('ai', '/devlog/ai-hidden-info#exploits', '카드 장기 AI가 빠지는 평균의 함정', 'Card Janggi’s AI and the trap of the average')] },
  '/laser-janggi': { lost: [mistakes('/laser-janggi')] },
  '/nine-mens-morris': { lost: [mistakes('/nine-mens-morris')] },
  '/monorail': {
    lost: [mistakes('/monorail')],
    best: [master('xogh#monorail', '어려움 AI를 세 번째 차례에 끝내는 사람', 'Beating the hard AI by the third turn')],
  },
  '/color-link-duel': {
    lost: [mistakes('/color-link-duel'), ai('color-link-duel', '보통 AI는 깨진 판을 절반은 못 알아봐요', 'Normal misses half the broken boards')],
    best: [master('killer#more-ai', '처음 네 판을 지고, 그 뒤로 거의 안 진 기록', 'Lost the first four, then hardly ever again')],
  },

  // ── 오목 ──
  '/blind-gomoku': {
    lost: [mistakes('/blind-gomoku'), ai('blind-gomoku', 'AI가 잊어버린 돌로 줄을 만들어 보세요', 'Build a line from stones the AI forgot')],
    best: [master('killer#moment-gomoku', '넷과 열린 셋을 한 번에 만드는 한 점', 'One stone that makes a four and an open three')],
  },
  '/point-omok': { lost: [mistakes('/point-omok'), r('ai', '/devlog/ai-hidden-info#exploits', '초반 베팅에 AI의 성격이 드러나요', 'Early bets give the AI’s temperament away')] },
  '/flip-omok': { lost: [mistakes('/flip-omok')] },
  '/four-three': { lost: [mistakes('/four-three')] },
  '/three-story-omok': { lost: [theory('three-story-omok-lines#centre', '다섯 칸 줄은 어디에 몰려 있을까요?', 'Where the lines of five crowd together')] },

  // ── 심리 · 카드 · 경매 ──
  '/black-white': {
    lost: [
      mistakes('/black-white'),
      theory('solving-black-white#big-tiles', '가장 큰 타일은 언제 써야 할까요?', 'When should the biggest tiles go?'),
      ai('black-white', 'AI의 계산이 어긋나는 첫 수', 'The opening that throws off the AI’s sums'),
      theory('solving-black-white#first-leader', '먼저 내는 쪽이 불리한 까닭', 'Why leading first is a handicap'),
    ],
  },
  '/black-white-2': { lost: [mistakes('/black-white-2'), ai('black-white', 'AI는 내 점수를 20점 단위로만 봐요', 'The AI only sees your points in 20s')] },
  '/hit-stay': { lost: [mistakes('/hit-stay'), ai('hit-stay', 'AI가 공개한 카드는 성격을 말해요', 'The AI’s face-up card gives its temperament away')] },
  '/indian-poker': {
    lost: [
      mistakes('/indian-poker'),
      theory('indian-poker-equilibrium#response', '계산해 본 답: 언제 접어야 할까요?', 'Worked out: when should you fold?'),
      ai('indian-poker', '베팅을 읽는 AI를 거꾸로 속이는 법', 'Turning the AI’s bet-reading against it'),
    ],
  },
  '/choice-holdem': { lost: [theory('choice-holdem-split#lessons', '나누는 사람과 고르는 사람, 누가 유리할까요?', 'The one who splits or the one who picks?')] },
  '/time-auction': { lost: [mistakes('/time-auction'), theory('time-auction-equilibrium#price-of-time', '1초는 몇 점일까요?', 'How many points is one second worth?')] },
  '/gold-silver-bronze': {
    lost: [
      theory('gold-silver-bronze-bids#silver', '승부는 은이 갈라요. 왜일까요?', 'Silver decides the hand. Why?'),
      theory('gold-silver-bronze-bids#tilt', '진 뒤에 금을 더 거는 버릇', 'The habit of betting more gold after a loss'),
    ],
  },
  '/russian-roulette': { lost: [mistakes('/russian-roulette'), theory('russian-roulette-odds#brave', '용감한 선택이 맞는 때가 있어요', 'There is a time when the brave choice is right')] },
  '/sniper-holdem': { lost: [r('mistakes', '/sniper-holdem/guide#probabilities', '그 족보, 얼마나 자주 나올까요?', 'How often does that hand come up?')] },
  '/two-sided-poker': { lost: [mistakes('/two-sided-poker')] },
  '/heavy13': { lost: [mistakes('/heavy13')] },
  '/gradation': { lost: [mistakes('/gradation')] },
  '/piggy-bank': { lost: [mistakes('/piggy-bank')] },

  // ── 말 · 계산 ──
  '/hidden-word': { lost: [mistakes('/hidden-word'), theory('hidden-word-search#explore', '새 단어를 찔러 볼까, 가까운 말을 팔까', 'Try somewhere new, or dig where it is warm?')] },
  '/hidden-word-plus': { lost: [mistakes('/hidden-word-plus')] },
  '/hidden-word-liar': { lost: [theory('hidden-word-liar-survival#vote', '투표는 어떻게 라이어를 놓칠까요?', 'How a vote lets the liar go')] },
  '/gyulhap': {
    lost: [
      mistakes('/gyulhap'),
      data('when-to-call-gyul#timing', '결을 외칠까, 한 번 더 볼까?', 'Call gyul now, or check once more?'),
      data('when-to-call-gyul#after', '합을 찾은 뒤, 더 없을 확률', 'After a hap: the chance that none is left'),
    ],
  },
  '/equation-signal': { lost: [mistakes('/equation-signal')] },
  '/equation-tower': { lost: [mistakes('/equation-tower')] },
  '/hexagon': { lost: [mistakes('/hexagon')] },
  '/nemo-count': { lost: [mistakes('/nemo-count')] },
  '/2048': {
    lost: [
      mistakes('/2048'),
      theory('merge2048-nature#corner', '구석 요령은 왜 반쪽짜리 답일까요?', 'Why the corner trick is half an answer'),
      theory('merge2048-nature#simulation', '다섯 전략을 200판씩 돌려 봤어요', 'Five strategies, 200 games each'),
    ],
  },

  // ── 논리 퍼즐 ──
  '/slitherlink': {
    lost: [
      why('slitherlink#fork', '갈림길에서 찍고 있지 않나요?', 'Guessing at the fork?'),
      why('slitherlink#quiet-error', '틀린 줄 모르고 계속 가는 판', 'Carrying on without knowing it is wrong'),
    ],
    slow: [
      master('guat#moment-zero-three', '0을 지우면, 대각선의 3이 보여요', 'Cross out a 0, and the diagonal 3s light up'),
      data('slitherlink-clock#erase', '지우개는 막힌 자리의 기록이에요', 'The eraser records where you got stuck'),
      master('guat#moment-shelf', '벽과 0 사이의 점에는 선이 못 들어가요', 'A dot boxed in by the wall and a 0 takes no line'),
      secondGame,
    ],
    best: [
      master('simsimhan-panda95#moment-side-by-side', '나란한 3을 보자마자 긋는 선', 'The lines to draw the moment 3s sit side by side'),
      master('simsimhan-panda95#moment-little-loop', '남은 두 선 끝, 잇지 않고 밀어내는 까닭', 'Two line ends side by side: why not to join them'),
    ],
  },
  '/hex-slitherlink': {
    lost: [
      why('hex-slitherlink#small-number', '작은 숫자 옆에서 시작하고 있지 않나요?', 'Starting beside a small number?'),
      why('hex-slitherlink#no-cross', '✕ 없이 갈림길을 만나고 있지 않나요?', 'Meeting a fork without crosses?'),
    ],
    slow: [
      why('hex-slitherlink#small-number', '작은 숫자 옆에서 시작하고 있지 않나요?', 'Starting beside a small number?'),
      theory('slitherlink-inside-outside#hex-corners', '육각판의 선물, 세 칸만 만나는 꼭짓점', 'The hexagon’s gift: corners where only three cells meet'),
    ],
  },
  '/fog-slither': {
    lost: [
      why('fog-slither#fog-fork', '안개 앞 갈림길에서 고르고 있지 않나요?', 'Choosing at a fork in the fog?'),
      why('fog-slither#last-lamp', '등불을 잃고, 바로 또 잃지 않았나요?', 'Lost a lamp, then the next one right away?'),
      master('guat#moment-fog-blind', '안개 속으로 들어가는 수에도 근거가 있어요', 'Even a move into the fog has its reason'),
    ],
    slow: [
      master('guat#moment-fog-corner', '보이는 숫자 중 모서리부터', 'Start from a visible number in a corner'),
      theory('slitherlink-inside-outside#info', '안개를 어떤 순서로 열까요?', 'In what order should the fog open?'),
    ],
    best: [
      master('dd#moment-corner2', '모서리의 2, 안개 속으로 먼저 긋는 두 선', 'The corner 2: two lines drawn into the fog first'),
      master('dd#moment-diagonal3', '대각선의 두 3, 네 선을 1초 안에', 'Two diagonal 3s: four lines in under a second'),
    ],
  },
  '/star-battle': {
    lost: [
      why('star-battle#too-soon', '자리가 좁혀지기 전에 돌을 놓지 않았나요?', 'Placing before the spots narrow?'),
      why('star-battle#no-clash', '안 부딪치니까 맞다고 믿지 않았나요?', 'No clash, so it must be right?'),
      why('star-battle#drag-cross', '✕를 끌다가 답을 지우지 않았나요?', 'Did a dragged cross cover the answer?'),
    ],
    slow: [
      master('goguma#moment-stuck', '막히면 세요: 두 줄에 구역이 둘뿐일 때', 'Stuck? Count: two rows with only two regions'),
      master('hamster29#moment-two-rows', '두 구역이 두 줄 안에 갇히면, 나머지는 ✕', 'Two regions locked in two rows: the rest is ✕'),
      secondGame,
    ],
    best: [
      master('goguma#moment-two-cells', '두 칸만 남으면, 둘에 닿는 칸은 ✕', 'Two cells left: what touches both is ✕'),
      master('goguma#moment-row', '구역이 한 줄에 갇히는 순간을 보는 눈', 'Seeing the moment a region is stuck in one row'),
    ],
  },
  '/nonogram': {
    lost: [
      why('nonogram#guess-fill', '아직 모르는 칸을 짐작으로 칠하지 않았나요?', 'Filling a square you do not know yet?'),
      why('nonogram#one-too-many', '묶음 끝에서 한 칸 더 칠하지 않았나요?', 'One square past the block?'),
    ],
    slow: [
      master('geobuktokki#moment-zero', '판을 열면, 여유 0인 줄부터', 'When the board opens: zero-room lines first'),
      data('line-logic-nonograms#one-line', '줄 하나만 보고 칠할 수 있는 칸', 'The cells one line alone gives you'),
      master('geobuktokki#moment-wall', '끝난 줄의 빈칸은 이미 벽이에요', 'The blanks of a finished line are walls already'),
      secondGame,
    ],
    best: [
      master('geobuktokki#moment-overlap', '큰 숫자는 가운데가 겹쳐요', 'A big clue overlaps in the middle'),
      master('geobuktokki#moment-ends', '긴 줄은 양 끝에서부터 맞춰요', 'Long lines: match them from both ends'),
    ],
  },
  '/color-link': {
    slow: [
      master('jorilli#moment-corner', '첫 획은 빈 구석에서', 'The first stroke starts in an empty corner'),
      master('jorilli#moment-bend', '막다른 칸이 생기면 선을 구부려요', 'When a cell becomes a dead end, bend the line'),
      secondGame,
    ],
    best: [
      master('jorilli#moment-lanes', '벽 쪽 두 줄은 나란히, 한 번에', 'Two lanes by the wall: side by side, in one go'),
      master('jorilli#moment-wall', '방금 그은 선이 새 벽이 돼요', 'A line just drawn becomes a new wall'),
    ],
  },
  '/one-stroke': {
    slow: [
      data('one-stroke-hamiltonian#forced', '고를 필요 없이 정해지는 칸이 있어요', 'Some cells leave you no choice at all'),
      data('one-stroke-hamiltonian#human', '사람들은 이 길을 어떻게 그렸을까요?', 'How did people draw this path?'),
      secondGame,
    ],
  },
  '/binairo': {
    slow: [master('xogh#moment-one-left', '남은 한 개는 빈칸 셋을 끊는 자리에', 'The last one goes where it breaks up three blanks'), secondGame],
  },
  '/masyu': {
    slow: [master('xogh#moment-small-loop', '흰 진주로 잇기 전에, 고리가 닫히나요?', 'Before joining through a white pearl: does a loop close?')],
    best: [master('xogh#moment-edge-black', '벽 쪽 검은 진주부터 보는 까닭', 'Why the black pearls by the wall come first')],
  },
  '/light-up': {
    slow: [theory('light-up-np-complete#three-rules', '사람이 쓰는 세 가지 규칙이면 거의 풀려요', 'Three human rules solve almost every board')],
    best: [master('xogh#moment-two-twos', '한 줄을 나눠 쓰는 2 두 개', 'Two 2s sharing one row')],
  },
  '/nurikabe': {
    slow: [
      master('hamster29#moment-paint-carve', '판을 다 칠하고, 구석부터 파내는 방법', 'Paint the whole board, then carve from a corner'),
      theory('hitori-nurikabe-connectivity#nurikabe-sea', '바다의 출구를 찾아보세요', 'Look for the way out of the sea'),
    ],
    best: [master('hamster29#moment-one-way', '숫자 옆이 셋 막히면, 남은 한 칸이 섬이에요', 'Three sides of a number blocked: the fourth is island')],
  },
  '/hitori': { slow: [theory('hitori-nurikabe-connectivity#hitori-cut', '끊김 규칙 하나로 정해지는 칸', 'The cells the no-cut rule settles')] },
  '/kenken': { slow: [theory('kenken-constraint-propagation#advice', '우리 계산과 줄 규칙이 서로를 좁혀요', 'Cage sums and row rules narrow each other')] },
  '/kakuro': {
    slow: [
      theory('kakuro-sum-partitions#forced-digit', '여러 가지여도 꼭 들어가는 숫자가 있어요', 'The digit every combination must hold'),
      theory('kakuro-sum-partitions#table', '3은 1+2, 외워 둘 만한 조합들', '3 is 1+2: the sums worth knowing'),
    ],
  },
  '/magic-square': {
    slow: [
      data('magic-square-swaps#fingerprint', '틀린 줄 수를 보면 후보 칸이 보여요', 'Count the wrong lines, and the suspects show'),
      data('magic-square-swaps#human', '사람들은 이 판을 어떻게 고쳤을까요?', 'How did people repair these boards?'),
    ],
  },
  '/play': {
    lost: [mistakes('/play')],
    slow: [r('data', '/lab/sudoku/classic#data', '스도쿠 1,000개를 풀어 보니', 'What 1,000 sudoku puzzles showed'), mistakes('/play')],
  },
  '/puzzle-cube': {
    slow: [
      r('mistakes', '/puzzle-cube/guide#faster', '맞출 수 있게 됐다면, 빨라지는 순서', 'Once you can solve it: the order to get faster'),
      r('data', '/puzzle-cube/formulas#practice', '공식을 손에 익히는 법', 'Getting a formula into your fingers'),
    ],
  },

  // ── 운 ── (3개의 문's own result already carries two columns; this one is for the tower and 지역대전)
  '/three-doors': { slow: [theory('three-doors-odds#table', '그 방까지 갈 확률, 표로 볼까요?', 'The odds of reaching that room, in a table')] },
};

/** 퍼즐의 탑, once the floor's own game has nothing new to offer. */
export const TOWER_READS: readonly Read[] = [
  r('story', '/devlog/killer-tower-100#walls', '100층까지 간 사람이 가장 많이 막힌 층', 'The floors that stopped the first climber to reach 100'),
  r('story', '/devlog/killer-tower-100#key-speech', '100층에 처음 오른 사람이 남긴 말', 'In their own words: the first to floor 100'),
];

/** The reads for a moment, best first, without the guide. */
export function readsFor(path: string, moment: ReadMoment): readonly Read[] {
  const g = READS[path] ?? {};
  switch (moment) {
    case 'lost': case 'replay': return g.lost ?? [];
    case 'slow': return g.slow ?? [];
    case 'best': case 'rank': return g.best ?? [];
    case 'tower': return [...(g.lost ?? []), ...(g.slow ?? []), ...TOWER_READS];
    case 'region': case 'records': return [...(g.lost ?? []), ...(g.slow ?? [])];
  }
}
