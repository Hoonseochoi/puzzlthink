// 왜 질까: 벽바둑. Lost games keep no move list, so the three habits are weighed by simulation (one habit changed, the
// same player on both sides), and the records add the results and how people who beat 매우 어려움 played.
import type { DevlogArticle } from './types';
import MistakeBoard from '@/components/devlog/MistakeBoard';
import { Bars } from '@/components/devlog/figures';
import { wgEarly, wgSame, wgWall } from './data/losing-boards';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

const T = {
  ko: { on: '상황', bad: '흔한 실수', good: '이렇게' },
  en: { on: 'Position', bad: 'The mistake', good: 'Better' },
} as const;

const same = (loc: Loc) => (
  <MistakeBoard locale={loc} views={[
    { label: T[loc].on, spec: { kind: 'wallgo', data: wgSame }, idx: 0, hl: { cells: [[1, 1], [4, 1]] }, caption: loc === 'ko' ? '빨강 차례예요. 직전 차례에 B5의 말을 옮겼고, B2의 말은 쉬고 있어요.' : 'Red to move. The piece on B5 moved last turn; the one on B2 is resting.' },
    { label: T[loc].bad, tone: 'bad', spec: { kind: 'wallgo', data: wgSame }, idx: 1, hl: { move: [[3, 2]], moveWalls: ['3,2|4,2'] }, caption: loc === 'ko' ? 'B5의 말을 또 옮겨 C4로. 오른쪽은 이미 벽인데 아래까지 스스로 막았어요.' : 'The B5 piece again, to C4. There is already a wall on its right, and now it has closed the way down as well.' },
    { label: T[loc].good, tone: 'good', spec: { kind: 'wallgo', data: wgSame }, idx: 2, hl: { cells: [[2, 1]], move: [[2, 2]], moveWalls: ['2,1|2,2'] }, caption: loc === 'ko' ? '쉬던 B2의 말이 C3으로 나와 왼쪽에 벽. B3의 파란 말이 가운데로 곧장 나오는 길을 끊었어요.' : 'The idle B2 piece steps out to C3 and walls its left: the blue piece on B3 can no longer step straight into the middle.' },
  ]} />
);
const wall = (loc: Loc) => (
  <MistakeBoard locale={loc} views={[
    { label: T[loc].on, spec: { kind: 'wallgo', data: wgWall }, idx: 0, hl: { cells: [[3, 0], [1, 1]], move: [[1, 0]] }, caption: loc === 'ko' ? 'A4의 말을 A2로 올리는 건 정했어요. 남은 건 벽을 어느 쪽에 세울지예요.' : 'Red has decided to go from A4 up to A2. The question is which wall to build.' },
    { label: T[loc].bad, tone: 'bad', spec: { kind: 'wallgo', data: wgWall }, idx: 1, hl: { cells: [[1, 1]], moveWalls: ['1,0|2,0'] }, caption: loc === 'ko' ? '아래에 세우면 A3으로 돌아갈 길을 스스로 막아요. 왼쪽 위 땅은 B2의 파란 말과 나눠 써야 하고요.' : 'A wall below shuts Red off from A3, and the top-left land is shared with the blue piece on B2.' },
    { label: T[loc].good, tone: 'good', spec: { kind: 'wallgo', data: wgWall }, idx: 2, hl: { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], moveWalls: ['1,0|1,1'] }, caption: loc === 'ko' ? '오른쪽에 세우면 B2의 파란 말이 못 넘어와요. 왼쪽 위 칸들은 이제 빨간 말만 닿아요.' : 'A wall on the right keeps the blue piece on B2 out. For now only Red reaches the top-left squares.' },
  ]} />
);
const early = (loc: Loc) => (
  <MistakeBoard locale={loc} views={[
    { label: T[loc].on, spec: { kind: 'wallgo', data: wgEarly }, idx: 0, hl: { cells: [[5, 5], [3, 4]] }, caption: loc === 'ko' ? '벽이 아직 적고 가운데와 아래가 넓게 비어 있어요. F6의 빨간 말을 어디에 쓸까요?' : 'Few walls yet, and the middle and bottom are wide open. Where should the red piece on F6 go?' },
    { label: T[loc].bad, tone: 'bad', spec: { kind: 'wallgo', data: wgEarly }, idx: 1, hl: { cells: [[4, 6], [5, 6], [6, 6]], moveWalls: ['6,5|6,6'] }, caption: loc === 'ko' ? 'G7로 들어가 문을 닫았어요. 확실한 땅 3칸을 얻었지만, 말 하나가 판에서 사라진 셈이에요.' : 'Into G7 and shut the door. Three sure squares, but one piece has left the game.' },
    { label: T[loc].good, tone: 'good', spec: { kind: 'wallgo', data: wgEarly }, idx: 2, hl: { cells: [[3, 4]], move: [[4, 4]], moveWalls: ['4,3|4,4'] }, caption: loc === 'ko' ? '가운데 E5로 나와요. 위와 오른쪽이 벽인 E4의 파란 말은 이제 왼쪽으로만 나갈 수 있어요.' : 'Out to E5. The blue piece on E4, walled above and on its right, can now leave only to the left.' },
  ]} />
);

const HABITS: Record<Loc, { label: string; value: number }[]> = {
  ko: [{ label: '습관 없음 (기준)', value: 47 }, { label: '상대 길을 안 봄', value: 39 }, { label: '방을 일찍 닫음', value: 36 }, { label: '말 셋만 씀', value: 27 }, { label: '벽을 아무 데나', value: 8 }, { label: '말 하나만 씀', value: 4 }],
  en: [{ label: 'No habit (baseline)', value: 47 }, { label: "Ignores rival's reach", value: 39 }, { label: 'Closes rooms early', value: 36 }, { label: 'Uses three pieces', value: 27 }, { label: 'Random walls', value: 8 }, { label: 'Uses one piece', value: 4 }],
};

const article: DevlogArticle = {
  slug: 'lose-wallgo', category: 'losing', games: ['wallgo'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '벽바둑 지는 이유 3가지 — 말 하나만 쓰기, 아무 벽, 이른 방 | PUZZLTHINK',
      description: '벽바둑에서 왜 질까요? 플레이 기록과 모의 대국으로 확인한 지는 습관 세 가지를 실제 판 그림으로 보여 드려요. 노는 말 깨우기, 벽 방향 고르기, 방을 닫을 때, 두기 전 체크리스트까지.',
      keywords: ['벽바둑 지는 이유', '벽바둑 이기는 법', '벽바둑 전략', '벽바둑 공략', '벽바둑 AI 이기기', '데블스플랜 벽바둑', '벽바둑 실수'],
    },
    title: '벽바둑, 말 하나만 움직이면 져요',
    lead: '네 개의 말 중 몇 개가 일하고 있나요?',
    intro: [
      'AI와 1:1로 둔 [벽바둑](/wallgo)은 보통에서 절반 가까이, 어려움에서 열 판 중 일곱 판, 매우 어려움에서 열 판 중 아홉 판을 져요. 그런데 진 판을 보면 땅이 아예 없는 게 아니에요. 진 사람도 49칸 중 보통 19칸을 가져가요. **몇 칸 차이**로 지는 거예요.',
      '그 몇 칸은 어디서 새어 나갈까요? 진 판의 수순은 저장되지 않아서 "사람들이 이 실수를 몇 번 했다"고는 말할 수 없어요. 대신 같은 실력의 프로그램 둘을 붙이고 **한쪽에만 나쁜 습관을 하나씩** 넣어 봤어요. 습관마다 값이 얼마나 비싼지는 이렇게 잴 수 있어요.',
    ],
    summary: '진 사람도 19칸은 가져가요. 몇 칸을 새게 하는 습관은 노는 말, 방향 없는 벽, 너무 이른 방이에요.',
    sections: [
      waySection('ko', {
        id: 'same-piece', title: '움직이던 말만 또 움직여요', lead: '가장 비싼 습관이에요. 나머지 말은 서 있는 동안 땅을 잃어요.',
        text: ['벽바둑은 말이 닿는 칸이 곧 땅이에요. 한 말만 계속 옮기면 그 말 둘레는 튼튼해지지만, 다른 세 말 둘레는 상대 벽이 하나씩 들어와요.'],
        basis: [['sim', '한쪽이 말 하나만 쓰게 하면 이긴 판이 47%에서 4%로 떨어졌어요. 둘만 쓰면 6%, 셋을 써도 27%였어요. 말 하나를 놀리는 것만으로도 승률이 절반 가까이 줄어요.']],
        chart: <Bars title="한쪽에만 습관을 넣었을 때 이긴 판" items={HABITS.ko} note="같은 프로그램끼리 습관마다 400판씩. 오차는 5%포인트 안쪽이고, 비긴 판이 있어 기준이 50%보다 조금 낮아요. 사람의 승률이 아니에요." />,
        figure: same('ko'),
        caption: '이 자리에서 매우 어려움 엔진끼리 끝까지 16번씩 두게 했더니, 쉬던 말을 깨운 쪽은 15번 이겼고 같은 말을 또 움직인 쪽은 한 번도 못 이겼어요.',
        why: ['방금 옮긴 말에 눈이 머물기 때문일 거예요(짐작이에요). 그 말로 하던 계획을 잇고 싶어지죠. 하지만 다음에 좋은 수는 대개 **가장 오래 쉰 말** 쪽에 있어요.'],
        instead: ['두기 전에 네 말을 한 번씩 눈으로 짚어요.', '나갈 길이 두 개 이하로 줄어든 말이 있으면 그 말이 먼저예요.', '같은 말을 세 번 이어서 움직였다면, 이번 차례는 다른 말로 생각해 봐요.'],
      }),
      waySection('ko', {
        id: 'wall-side', title: '자리는 골랐는데 벽은 대충 세워요', lead: '좋은 칸에 가고도 벽 하나로 판이 뒤집혀요.',
        text: ['한 차례는 이동과 벽, 두 번의 결정이에요. 이동은 오래 고민하고 벽은 바로 누르기 쉬워요.'],
        basis: [['sim', '좋은 칸으로 가되 벽만 아무 방향에 세우게 했더니 이긴 판이 47%에서 8%로 떨어졌어요. 이동을 잘해도 벽을 막 세우면 거의 다 진다는 뜻이에요.']],
        figure: wall('ko'),
        caption: '같은 칸, 다른 벽이에요. 엔진끼리 끝까지 16번씩 두면 오른쪽 벽은 전부 이겼고 아래쪽 벽은 전부 졌어요.',
        why: ['벽은 상대만 막는 게 아니라 **내 말도** 막아요. 옮긴 말 바로 옆에 서니까, 방향을 안 보면 내 길부터 줄어요.'],
        instead: ['벽을 누르기 전에 "이 벽은 누구의 길을 막지?"를 한 번 물어요.', '벽을 세운 뒤 내 말이 나갈 길이 둘 이상 남는지 세요.', '상대 말과 내 말 사이에 세울 수 있으면 그 방향이 첫 후보예요.'],
      }),
      waySection('ko', {
        id: 'early-room', title: '작은 방을 너무 일찍 닫아요', lead: '확실한 3칸이 불확실한 10칸보다 싸요.',
        text: ['내 말만 있는 방을 만들면 안심이 돼요. 하지만 방을 닫는 데 쓴 차례와 말은 그동안 가운데 싸움에서 빠져요.'],
        basis: [
          ['rec', '매우 어려움을 이긴 판은 수순이 남아 있어요. 이긴 사람들은 자기 방을 판의 5분의 4쯤 지나서야 처음 완성했어요. 진 AI는 4분의 1쯤에 이미 방이 있었어요. 판의 중간에는 이긴 사람의 절반이 비기거나 밀리고 있었고요.'],
          ['sim', '방을 일찍 닫도록 욕심을 넣은 쪽은 47%에서 36%로 떨어졌어요.'],
        ],
        figure: early('ko'),
        caption: '엔진끼리 16번씩 두면 3칸 방을 닫은 쪽은 모두 졌고, 가운데로 나온 쪽은 9번 이기고 2번 비겼어요.',
        why: ['눈에 보이는 3칸은 세기 쉽고, 앞으로 얻을 땅은 세기 어려워요. 그래서 보이는 쪽을 고르게 돼요.'],
        instead: ['초반에는 방을 만들기보다 상대 말이 나갈 길을 줄여요.', '닫을 방이 작다면 그 말이 밖에서 더 할 일이 없는지 먼저 봐요.', '상대가 다음 차례에 들어올 수 있을 때, 그때 닫아도 늦지 않아요.'],
      }),
      checklist('ko', {
        items: ['네 말 중 가장 오래 쉰 말은 어디 있지?', '나갈 길이 하나뿐인 내 말이 있나?', '이 벽은 상대 길을 막나, 내 길을 막나?', '벽을 세운 뒤에도 내 말의 길이 둘 이상인가?', '지금 닫는 방, 정말 이번 차례에 닫아야 하나?'],
        limits: '진 판의 수순은 저장되지 않아서, 사람들이 어떤 실수를 가장 자주 하는지는 몰라요. 여기 있는 건 "그 습관을 가지면 얼마나 손해인가"예요. 이긴 사람들의 늦은 방도 이긴 이유라고 단정할 수는 없어요.',
        links: [{ href: '/wallgo', label: '벽바둑 온라인으로 두기', sub: '보통 난이도부터 1:1로' }, { href: '/wallgo/guide', label: '벽바둑 필승법과 규칙', sub: '1:1 배치, 문 닫기, 방의 모양' }, { href: '/devlog/ranker-killer', label: '킬러님의 공략법', sub: '매우 어려움을 이긴 수순' }],
      }),
    ],
    sources: losingSources('ko', [
      '모의 대국: 사이트의 형세 판단과 같은 식을 쓰는 프로그램끼리, 습관마다 400판(선공을 번갈아).',
      '그림의 판: 모의 대국에서 나온 자리를 src/lib/wallgoHell.ts(매우 어려움 AI)로 확인하고 양쪽 수마다 16번씩 이어 두게 했어요.',
      'src/lib/wallgo.ts — 규칙, 이동, 땅 계산',
    ]),
  },
  en: {
    meta: {
      title: 'Why you lose at Wall Go: one busy piece, careless walls, early rooms | PUZZLTHINK',
      description: 'Three losing habits in Wall Go, weighed with play records and simulation and shown on real boards: idle pieces, walls on the wrong side, rooms closed too early. With a checklist to use before every move.',
      keywords: ['Wall Go strategy', 'why you lose at Wall Go', 'how to win Wall Go', 'Wallgo tips', 'Wall Go mistakes', "Devil's Plan Wall Go"],
    },
    title: 'Wall Go: move one piece and you lose',
    lead: 'How many of your four pieces are working?',
    intro: [
      'One-on-one against the AI, people lose close to half their [Wall Go](/wallgo) games on Normal, seven in ten on Hard and nine in ten on Very Hard. Yet the losers are not wiped out: they typically end with 19 of the 49 squares. Games are lost **by a few squares**.',
      'Where do those squares leak away? Lost games are not stored move by move, so we can\'t say how often people make each mistake. Instead we set two equal programs against each other and gave **one side a single bad habit** at a time. That measures what each habit costs.',
    ],
    summary: 'Even losers keep about 19 squares. The few that leak away go to idle pieces, aimless walls and rooms closed too soon.',
    sections: [
      waySection('en', {
        id: 'same-piece', title: 'Moving the same piece again', lead: 'The most expensive habit. The others lose land while they stand still.',
        text: ['In Wall Go, the squares your pieces can reach are your land. Keep moving one piece and its surroundings get solid, while enemy walls creep in around the other three.'],
        basis: [['sim', 'With one side limited to a single piece, its wins fell from 47% to 4%. With two pieces it won 6%, with three 27%. Leaving just one piece idle nearly halves the win rate.']],
        chart: <Bars title="Wins with one habit added to one side" items={HABITS.en} note="Same program on both sides, 400 games per habit, within about 5 points. Draws put the baseline a little under 50%. These are not people's win rates." />,
        figure: same('en'),
        caption: 'From here the Very Hard engine played both sides out 16 times each: waking the idle piece won 15, moving the same piece again won none.',
        why: ['Probably because the eye stays on the piece you just moved (a guess). You want to finish its plan. The next good move is usually with **the piece that has rested longest**.'],
        instead: ['Before moving, look at each of your four pieces once.', 'If one is down to two exits or fewer, it comes first.', 'Moved the same piece three times running? Plan this turn with another one.'],
      }),
      waySection('en', {
        id: 'wall-side', title: 'Choosing the square, not the wall', lead: 'A good square can still lose the game by one wall.',
        text: ['A turn is two decisions, a move and a wall. It is easy to think long about the move and tap the wall at once.'],
        basis: [['sim', 'A side that moved to good squares but built its walls in a random direction dropped from 47% to 8% wins. Good moves with careless walls lose nearly everything.']],
        figure: wall('en'),
        caption: 'Same square, different wall. Played out 16 times each by the engine, the right-hand wall won every game and the lower wall lost every game.',
        why: ['A wall blocks **your own piece** as well as the rival\'s. It stands right beside the piece you moved, so without looking you cut your own way first.'],
        instead: ['Before you tap a wall, ask whose way it blocks.', 'Count that your piece still has two ways out afterwards.', 'If a wall can stand between a rival piece and yours, try that side first.'],
      }),
      waySection('en', {
        id: 'early-room', title: 'Closing a small room too soon', lead: 'Three sure squares are worth less than ten open ones.',
        text: ['A room with only your piece in it feels safe. But the turn and the piece that closed it are missing from the fight in the middle.'],
        basis: [
          ['rec', 'Wins against Very Hard do keep their moves. The winners completed their first room only about four fifths of the way through; the losing AI had one after about a quarter. At half time, half of the winners were level or behind.'],
          ['sim', 'A side made greedy for early rooms fell from 47% to 36%.'],
        ],
        figure: early('en'),
        caption: 'Played out 16 times each, closing the three-square room lost every game; stepping out to the middle won 9 and drew 2.',
        why: ['Three visible squares are easy to count and future land is not, so we take what we can see.'],
        instead: ['Early on, cut the rival\'s ways out rather than building rooms.', 'If the room is small, check whether that piece has more to do outside.', 'Close it when the rival could step in next turn. That is soon enough.'],
      }),
      checklist('en', {
        items: ['Which of my four pieces has rested longest?', 'Is one of mine down to a single way out?', "Does this wall block the rival's way or mine?", 'Does my piece still have two ways out after the wall?', 'Does this room really have to be closed this turn?'],
        limits: "Lost games keep no moves, so we don't know which mistake people make most. What you see here is how much each habit costs. The winners' late rooms may not be the reason they won, either.",
        links: [{ href: '/wallgo', label: 'Play Wall Go online', sub: 'One-on-one from Normal' }, { href: '/wallgo/guide', label: 'Wall Go rules and strategy', sub: 'Openings, gates, room shapes' }, { href: '/devlog/ranker-killer', label: "킬러's playbook", sub: 'Moves that beat Very Hard' }],
      }),
    ],
    sources: losingSources('en', [
      "Simulation: programs using the site's own position formula, 400 games per habit with the first move alternating.",
      'Boards: positions from those games, checked with src/lib/wallgoHell.ts (the Very Hard AI) and played out 16 times for each choice.',
      'src/lib/wallgo.ts — rules, moves, territory',
    ]),
  },
};
export default article;
