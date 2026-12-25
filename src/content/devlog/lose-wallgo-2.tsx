// 왜 질까: 벽바둑 II. Same method as lose-wallgo: records for results and for the wins against 매우 어려움, simulation for
// what a habit costs. ■ square and ● round pieces are drawn as in the game.
import type { DevlogArticle } from './types';
import MistakeBoard from '@/components/devlog/MistakeBoard';
import { Bars, PairedBars } from '@/components/devlog/figures';
import { wg2Early, wg2Kind, wg2Trap } from './data/losing-boards';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

const T = {
  ko: { on: '상황', bad: '흔한 실수', good: '이렇게' },
  en: { on: 'Position', bad: 'The mistake', good: 'Better' },
} as const;

const early = (loc: Loc) => (
  <MistakeBoard locale={loc} views={[
    { label: T[loc].on, spec: { kind: 'wallgo', data: wg2Early }, idx: 0, hl: { cells: [[0, 2], [4, 2], [5, 3]] }, caption: loc === 'ko' ? '빨강 차례예요. C1의 둥근 말로 왼쪽 위에 방을 만들 수도 있고, D6의 네모 말로 C5의 파란 말에 다가갈 수도 있어요.' : 'Red to move. The round piece on C1 can make a room at the top left, or the square piece on D6 can close in on the blue one on C5.' },
    { label: T[loc].bad, tone: 'bad', spec: { kind: 'wallgo', data: wg2Early }, idx: 1, hl: { cells: [[1, 1], [2, 1], [2, 2]], moveWalls: ['0,1|1,1'] }, caption: loc === 'ko' ? 'B2로 들어가 위를 막으면 B2·B3·C3 세 칸이 내 방이에요. 얻은 건 그게 전부예요.' : 'Into B2 with a wall on top: B2, B3 and C3 are Red\'s room. That is all it gains.' },
    { label: T[loc].good, tone: 'good', spec: { kind: 'wallgo', data: wg2Early }, idx: 2, hl: { cells: [[4, 2]], move: [[5, 2]], moveWalls: ['4,2|5,2'] }, caption: loc === 'ko' ? 'C6으로 가서 위에 벽. C5의 파란 말은 아래가 막혀 B5로 돌아 나가야 해요.' : 'To C6 with a wall on top: the blue piece on C5 can no longer go down and must go round by B5.' },
  ]} />
);
const kind = (loc: Loc) => (
  <MistakeBoard locale={loc} views={[
    { label: T[loc].on, spec: { kind: 'wallgo', data: wg2Kind }, idx: 0, hl: { cells: [[3, 0], [3, 3], [4, 1]] }, caption: loc === 'ko' ? 'B5의 파란 말은 위아래가 벽이에요. 옆길 하나만 막으면 갇혀요. A4의 네모와 D4의 둥근 말 중 누가 갈까요?' : 'The blue piece on B5 has walls above and below. Which piece shuts its side: the square on A4 or the round one on D4?' },
    { label: T[loc].bad, tone: 'bad', spec: { kind: 'wallgo', data: wg2Kind }, idx: 1, hl: { move: [[3, 2]], moveWalls: ['3,2|4,2'] }, caption: loc === 'ko' ? '네모 말로 곧게 C4까지. 아래에 벽을 세워서 B5의 파란 말은 C5로 그냥 나와요.' : 'The square piece, straight to C4. With the wall below it, Blue simply walks out through C5.' },
    { label: T[loc].good, tone: 'good', spec: { kind: 'wallgo', data: wg2Kind }, idx: 2, hl: { cells: [[4, 0], [4, 1]], move: [[4, 2]], moveWalls: ['4,2|4,3'] }, caption: loc === 'ko' ? '둥근 말은 D5를 거쳐 꺾어서 C5에 닿아요. 파란 말에게 남은 칸은 A5뿐이에요.' : 'The round piece turns the corner through D5 and lands on C5. Blue has only A5 left to step to.' },
  ]} />
);
const trap = (loc: Loc) => (
  <MistakeBoard locale={loc} views={[
    { label: T[loc].on, spec: { kind: 'wallgo', data: wg2Trap }, idx: 0, hl: { cells: [[4, 1]], move: [[5, 1]] }, caption: loc === 'ko' ? 'B5의 네모 말은 세 면이 벽이라 움직인다면 B6뿐이에요. 벽은 왼쪽일까요, 위쪽일까요?' : 'The square on B5 has walls on three sides, so B6 is its only move. Wall on the left, or on top?' },
    { label: T[loc].bad, tone: 'bad', spec: { kind: 'wallgo', data: wg2Trap }, idx: 1, hl: { cells: [[4, 1], [5, 1]], moveWalls: ['5,0|5,1'] }, caption: loc === 'ko' ? '왼쪽을 막으면 남는 방은 B5와 B6 두 칸. 이 말은 여기서 끝이에요.' : 'Close the left and its whole world is B5 and B6. This piece is finished.' },
    { label: T[loc].good, tone: 'good', spec: { kind: 'wallgo', data: wg2Trap }, idx: 2, hl: { cells: [[5, 0]], moveWalls: ['4,1|5,1'] }, caption: loc === 'ko' ? '위를 막으면 죽은 칸 B5 하나만 버리고, A6으로 나가는 길이 살아 있어요.' : 'Close the top and only the dead square B5 is lost. The way out through A6 stays open.' },
  ]} />
);

const HABITS: Record<Loc, { label: string; value: number }[]> = {
  ko: [{ label: '습관 없음 (기준)', value: 50 }, { label: '방을 일찍 닫음', value: 41 }, { label: '상대 길을 안 봄', value: 39 }, { label: '네모 말만 씀', value: 15 }, { label: '둥근 말만 씀', value: 6 }, { label: '벽을 아무 데나', value: 6 }],
  en: [{ label: 'No habit (baseline)', value: 50 }, { label: 'Closes rooms early', value: 41 }, { label: "Ignores rival's reach", value: 39 }, { label: 'Square pieces only', value: 15 }, { label: 'Round pieces only', value: 6 }, { label: 'Random walls', value: 6 }],
};
const rooms = (loc: Loc) => (
  <PairedBars title={loc === 'ko' ? '매우 어려움을 이긴 판에서 처음 자기 방을 완성한 때' : 'When each side first completed a room, in wins against Very Hard'}
    bins={loc === 'ko' ? ['벽바둑', '벽바둑 II'] : ['Wall Go', 'Wall Go II']} a={[78, 68]} b={[26, 35]}
    labels={loc === 'ko' ? ['이긴 사람', '진 AI'] : ['The human winner', 'The losing AI']}
    note={loc === 'ko' ? '판 전체를 100%로 봤을 때의 지점이에요(중앙값끼리 나눈 값).' : 'As a share of the whole game (from the medians).'} />
);

const article: DevlogArticle = {
  slug: 'lose-wallgo-2', category: 'losing', games: ['wallgo2'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '벽바둑 2(II) 지는 이유 3가지 — 이른 방, 한 종류 말, 나를 가두는 벽 | PUZZLTHINK',
      description: '벽바둑 II에서 왜 질까요? 매우 어려움 AI를 이긴 판의 기록과 모의 대국으로 찾은 지는 습관 세 가지. 방을 닫는 때, 네모 말과 둥근 말 나눠 쓰기, 내 말을 가두지 않는 벽을 판 그림으로 설명해요.',
      keywords: ['벽바둑 2 지는 이유', '벽바둑 II 이기는 법', '벽바둑2 전략', '벽바둑 2 공략', '벽바둑 네모 말 둥근 말', '감옥매치 벽바둑', '벽바둑 2 AI 이기기'],
    },
    title: '벽바둑 II, 방을 일찍 잠그면 져요',
    lead: '이긴 사람은 AI보다 두 배 늦게 방을 닫았어요.',
    intro: [
      '벽바둑 II를 AI와 1:1로 두면 보통에서 열 판 중 네댓 판, 어려움에서 여섯 판, 매우 어려움에서 아홉 판을 져요. 진 사람의 땅은 보통 17~18칸, 절반(24칸)에서 예닐곱 칸 모자라요.',
      '다행히 매우 어려움을 **이긴 판**은 수순이 남아 있어요. 그래서 이 글은 두 가지를 겹쳐 봤어요. 이긴 사람들이 실제로 어떻게 뒀는지, 그리고 프로그램 한쪽에 나쁜 습관을 넣으면 얼마나 지는지예요.',
    ],
    summary: '매우 어려움을 이긴 사람들은 방을 늦게 닫았어요. 이른 방, 한 종류만 쓰는 말, 내 말을 가두는 벽이 땅을 새게 해요.',
    sections: [
      waySection('ko', 1, {
        id: 'early-room', title: '방부터 잠가요', lead: '확실한 세 칸을 챙기는 동안 가운데가 넘어가요.',
        text: ['내 말만 있는 방이 생기면 마음이 놓여요. 하지만 방은 나중에도 닫을 수 있고, 길목은 지금 아니면 못 막아요.'],
        basis: [
          ['rec', '매우 어려움을 이긴 판에서 사람은 판의 68% 지점에서야 첫 방을 완성했어요. AI는 35% 지점이었어요. 그리고 이긴 판의 셋 중 둘은 중간까지 비기거나 밀리고 있었어요. 중간에 뒤져 보여도 진 게 아니에요.'],
          ['sim', '방을 일찍 닫는 습관을 넣은 쪽은 이긴 판이 50%에서 41%로 줄었어요.'],
        ],
        chart: rooms('ko'),
        figure: early('ko'),
        caption: '엔진끼리 끝까지 12번씩 두면 파란 말의 길을 끊은 쪽은 모두 이겼고, 세 칸 방을 닫은 쪽은 4번만 이겼어요.',
        why: ['세 칸은 바로 셀 수 있지만, 상대 길을 끊어 얻는 땅은 몇 차례 뒤에야 보여요. 그래서 앞의 것이 더 커 보여요.'],
        instead: ['방을 닫기 전에 "상대가 다음 차례에 여기로 들어올 수 있나?"를 봐요. 못 들어오면 미뤄요.', '미룬 차례는 나갈 길이 가장 적은 상대 말에게 써요.', '중간에 밀려 보여도 방의 수 말고 길의 수를 비교해요.'],
      }),
      waySection('ko', 2, {
        id: 'one-kind', title: '한 종류의 말만 써요', lead: '네모는 곧게, 둥근 말은 꺾어서. 둘은 하는 일이 달라요.',
        text: ['네모 말은 같은 방향으로 두 칸까지, 둥근 말은 한 칸 간 뒤 옆으로 꺾어 한 칸 더 가요. 그래서 모퉁이 뒤의 칸은 둥근 말만 한 번에 닿아요.'],
        basis: [['sim', '둥근 말만 쓰게 하면 이긴 판이 50%에서 6%로, 네모 말만 쓰게 하면 15%로 떨어졌어요.']],
        chart: <Bars title="한쪽에만 습관을 넣었을 때 이긴 판" items={HABITS.ko} note="같은 프로그램끼리 습관마다 400판씩, 오차는 5%포인트 안쪽이에요. 사람의 승률이 아니에요." />,
        figure: kind('ko'),
        caption: '엔진끼리 12번씩 두면 둥근 말로 꺾어 들어간 쪽이 10번, 네모 말로 곧게 간 쪽이 2번 이겼어요.',
        why: ['곧은 길은 눈에 바로 들어오는데, 꺾이는 길은 한 번 더 생각해야 보여요.'],
        instead: ['갇히기 직전인 상대 말을 찾고, 남은 문 칸에 **어느 말이** 닿는지 두 종류로 나눠 세요.', '긴 줄을 가로막을 땐 네모, 모퉁이 문을 닫을 땐 둥근 말이 먼저예요.', '내 말이 갇힐 때도 같아요. 둥근 말에게 꺾을 자리가 남았는지 봐요.'],
      }),
      waySection('ko', 3, {
        id: 'self-trap', title: '내 벽에 내 말이 갇혀요', lead: '벽바둑 II에서는 제자리에 머무를 수 없어서 더 아파요.',
        text: ['벽은 방금 옮긴 말 바로 옆에 서요. 좁은 곳에서 방향을 잘못 고르면 그 말의 마지막 문을 내 손으로 닫게 돼요.'],
        basis: [
          ['read', '그림의 B6은 오른쪽과 아래가 이미 벽이에요. 남은 문은 왼쪽(A6)과 위쪽(B5)인데, B5는 세 면이 막힌 막다른 칸이에요. 왼쪽을 막으면 갈 곳이 그 한 칸뿐이에요.'],
          ['sim', '이동은 그대로 두고 벽만 아무 방향에 세우면 이긴 판이 50%에서 6%로 떨어졌어요.'],
        ],
        figure: trap('ko'),
        caption: '같은 이동, 다른 벽이에요. 엔진끼리 12번씩 두면 위쪽 벽은 모두 이기고 왼쪽 벽은 모두 졌어요.',
        why: ['벽을 "상대를 막는 것"으로만 생각하면 내 문을 세지 않아요.'],
        instead: ['벽을 세운 다음의 내 말을 상상하고 문이 몇 개인지 세요. 하나 이하면 다른 방향이에요.', '버릴 칸이 있다면 이미 막다른 쪽을 버려요.', '좁은 곳에 있는 말은 문이 둘일 때 미리 빼요.'],
      }),
      checklist('ko', {
        items: ['이 방, 지금 안 닫으면 정말 뺏기나?', '나갈 길이 가장 적은 상대 말은 누구지?', '그 문에 닿는 말은 네모인가, 둥근 말인가?', '벽을 세운 뒤 내 말의 문은 몇 개지?', '밀려 보여도 길의 수는 어때?'],
        limits: '진 판의 수순은 저장되지 않아요. 이긴 사람들이 방을 늦게 닫았다는 건 기록이지만, 그래서 이겼다고까지는 말할 수 없어요. 모의 대국의 숫자는 우리 프로그램끼리의 결과라 사람과 꼭 같지는 않아요.',
        links: [{ href: '/wallgo-2', label: '벽바둑 II 두기', sub: '1:1로 AI와' }, { href: '/wallgo-2/guide', label: '벽바둑 II 공략', sub: '두 말의 길, 동률 규칙' }, { href: '/devlog/ranker-baksudal', label: '박수달님의 공략법', sub: '문을 세고 벽으로 닫기' }],
      }),
    ],
    sources: losingSources('ko', [
      '모의 대국: 사이트의 형세 판단과 같은 식을 쓰는 프로그램끼리, 습관마다 400판(선공을 번갈아).',
      '그림의 판: 모의 대국에서 나온 자리를 `src/lib/wallgoHell.ts`(매우 어려움 AI)로 확인하고 양쪽 수마다 12번씩 이어 두게 했어요.',
      '`src/lib/wallgo.ts` — 네모·둥근 말의 이동, 땅 계산',
    ]),
  },
  en: {
    meta: {
      title: 'Why you lose at Wall Go II: early rooms, one kind of piece, self-traps | PUZZLTHINK',
      description: 'Three losing habits in Wall Go II, found in wins against the Very Hard AI and in simulation: closing rooms too early, using only square or only round pieces, and walls that trap your own piece. With boards and a checklist.',
      keywords: ['Wall Go II strategy', 'Wall Go 2 tips', 'why you lose at Wall Go II', 'how to win Wall Go 2', 'square and round pieces', "Devil's Plan Wall Go"],
    },
    title: 'Wall Go II: lock your room early and you lose',
    lead: 'The winners closed their rooms twice as late as the AI.',
    intro: [
      'One-on-one against the AI, people lose four or five Wall Go II games in ten on Normal, six on Hard and nine on Very Hard. A loser typically holds 17 or 18 squares, six or seven short of half.',
      'Luckily, **wins** against Very Hard keep their moves. So this column lays two things side by side: how those winners actually played, and how much a program loses when one side is given a bad habit.',
    ],
    summary: 'People who beat Very Hard closed their rooms late. Early rooms, one kind of piece and self-made traps are where land leaks away.',
    sections: [
      waySection('en', 1, {
        id: 'early-room', title: 'Locking the room first', lead: 'While you pocket three sure squares, the middle goes.',
        text: ['A room with only your piece in it is a relief. But a room can be closed later; a gate often can\'t.'],
        basis: [
          ['rec', 'In wins against Very Hard, people completed their first room 68% of the way through the game; the AI had one at 35%. And in two wins out of three, the human was level or behind at half time. Looking behind in the middle is not losing.'],
          ['sim', 'With a habit of closing rooms early, one side\'s wins fell from 50% to 41%.'],
        ],
        chart: rooms('en'),
        figure: early('en'),
        caption: 'Played out 12 times each by the engine, cutting the blue piece\'s way won every game; closing the three-square room won 4.',
        why: ['Three squares can be counted now. Land won by cutting a way shows up only a few turns later, so the first looks bigger.'],
        instead: ['Before closing, ask whether the rival can step in next turn. If not, wait.', 'Spend the turn you saved on the rival piece with the fewest ways out.', 'If you seem behind at half time, compare ways out, not finished rooms.'],
      }),
      waySection('en', 2, {
        id: 'one-kind', title: 'Using only one kind of piece', lead: 'Squares go straight, rounds turn the corner. They do different jobs.',
        text: ['A square piece goes up to two squares in one direction; a round piece goes one and may turn to go one more. Only a round piece reaches the square behind a corner in one turn.'],
        basis: [['sim', 'Using only round pieces cut wins from 50% to 6%; only square pieces, to 15%.']],
        chart: <Bars title="Wins with one habit added to one side" items={HABITS.en} note="Same program on both sides, 400 games per habit, within about 5 points. These are not people's win rates." />,
        figure: kind('en'),
        caption: 'Played out 12 times each, turning in with the round piece won 10 and going straight with the square won 2.',
        why: ['Straight paths jump out at you. A path that bends takes a second thought.'],
        instead: ['Find the rival piece that is nearly shut in, then check **which kind** can reach its last door.', 'Squares for blocking long lines, rounds for shutting a door round a corner.', 'The same goes for your own piece in trouble: does the round one still have room to turn?'],
      }),
      waySection('en', 3, {
        id: 'self-trap', title: 'Trapped by your own wall', lead: 'It hurts more in Wall Go II, where a piece may not stay put.',
        text: ['A wall goes up right beside the piece you moved. In a tight spot the wrong side shuts that piece\'s last door.'],
        basis: [
          ['read', 'On the board below, B6 already has walls on its right and below. Its doors are the left (A6) and the top (B5), and B5 is a dead end walled on three sides. Close the left and that one square is all it has.'],
          ['sim', 'Keeping the moves but building walls in random directions cut wins from 50% to 6%.'],
        ],
        figure: trap('en'),
        caption: 'Same move, different wall. Played out 12 times each, the upper wall won every game and the left wall lost every game.',
        why: ['If a wall is only "something that blocks the rival", you never count your own doors.'],
        instead: ['Picture your piece after the wall and count its doors. One or none: choose another side.', 'If something must be given up, give up the side that is already dead.', 'Take a piece out of a narrow place while it still has two doors.'],
      }),
      checklist('en', {
        items: ['If I leave this room open, can it really be taken?', 'Which rival piece has the fewest ways out?', 'Who reaches that door, a square or a round piece?', 'How many doors does my piece have after the wall?', 'I look behind, but how do the ways out compare?'],
        limits: "Lost games keep no moves. That winners closed their rooms late is a record; that it is why they won is not. The simulation shows our programs playing each other, which need not match people exactly.",
        links: [{ href: '/wallgo-2', label: 'Play Wall Go II', sub: 'One-on-one against the AI' }, { href: '/wallgo-2/guide', label: 'Wall Go II guide', sub: 'How both pieces move, ties' }, { href: '/devlog/ranker-baksudal', label: "박수달's playbook", sub: 'Count the doors, wall the last' }],
      }),
    ],
    sources: losingSources('en', [
      "Simulation: programs using the site's own position formula, 400 games per habit with the first move alternating.",
      'Boards: positions from those games, checked with `src/lib/wallgoHell.ts` (the Very Hard AI) and played out 12 times for each choice.',
      '`src/lib/wallgo.ts` — moves of the square and round pieces, territory',
    ]),
  },
};
export default article;
