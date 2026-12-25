// 왜 질까: 십이장기. Records give results and king entries; lost games keep no moves, so the habits are weighed by simulation.
import type { DevlogArticle } from './types';
import MistakeBoard from '@/components/devlog/MistakeBoard';
import { Bars } from '@/components/devlog/figures';
import { jgDrop, jgEntry, jgGreedy } from './data/losing-boards';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

const greedy = (loc: Loc) => {
  const ko = loc === 'ko', bad = { kind: 'janggi', data: jgGreedy.bad } as const;
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: bad, idx: jgGreedy.at, hl: { cells: [8, 10] }, caption: ko ? '아래쪽 차례예요. B2의 相으로 A3의 子를 잡을 수 있어요. 그런데 C2에 상대 相이 와 있어요.' : 'The lower side moves. The 相 on B2 can take the 子 on A3. But an enemy 相 stands on C2.' },
      { label: ko ? '흔한 실수' : 'The mistake', tone: 'bad', spec: bad, idx: jgGreedy.at + 1, hl: { move: [3], cells: [8, 10] }, caption: ko ? 'A3을 잡았어요. 말 하나를 벌었지만, C2의 相이 B1의 王을 겨누고 있는 건 그대로예요.' : 'Taken. One piece up, but the 相 on C2 is still aimed at the 王 on B1.' },
      { label: ko ? '바로 다음 수' : 'Next move', tone: 'bad', spec: bad, idx: jgGreedy.at + 2, hl: { move: [10] }, caption: ko ? '王이 잡혔어요. 끝이에요.' : 'The 王 is captured. Game over.' },
      { label: ko ? '이렇게' : 'Better', tone: 'good', spec: { kind: 'janggi', data: jgGreedy.good }, idx: jgGreedy.at + 1, hl: { move: [8] }, caption: ko ? '王으로 C2의 相을 잡아요. 이 자리에서 지지 않는 수는 이것 하나뿐이었어요.' : 'The 王 takes the 相 on C2. In this position it is the only move that doesn\'t lose.' },
    ]} />
  );
};
const drop = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: { kind: 'janggi', data: jgDrop.good }, idx: jgDrop.at, hl: { cells: [6, 10] }, caption: ko ? '상대 將이 A2까지 들어와 王 바로 옆까지 왔어요. 아래쪽 손에는 잡아 둔 子가 하나 있어요.' : 'The enemy 將 has come to A2, next to our 王. The lower side holds a captured 子.' },
      { label: ko ? '흔한 실수' : 'The mistake', tone: 'bad', spec: { kind: 'janggi', data: jgDrop.bad }, idx: jgDrop.at + 1, hl: { move: [7], cells: [6] }, caption: ko ? '판 위의 相을 B2로 불러들였어요. 將이 相을 잡으며 들어오고, 王은 몰리다 잡혀요. 판 위의 말로는 어떻게 둬도 져요.' : 'The 相 is pulled back to B2. The 將 takes it and hunts the 王 down. Every move with a piece on the board loses here.' },
      { label: ko ? '이렇게' : 'Better', tone: 'good', spec: { kind: 'janggi', data: jgDrop.good }, idx: jgDrop.at + 1, hl: { move: [7] }, caption: ko ? '손에 있던 子를 B2에 놓아요. 將이 들어올 길이 막히고 王은 버텨요. 버티는 수는 이것뿐이었어요.' : 'Drop the 子 from hand on B2. It blocks the 將 and the 王 holds. Nothing else does.' },
    ]} />
  );
};
const entry = (loc: Loc) => {
  const ko = loc === 'ko', bad = { kind: 'janggi', data: jgEntry.bad } as const;
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: bad, idx: jgEntry.at, hl: { cells: [3, 6] }, caption: ko ? '상대 王이 A3까지 내려왔어요. 한 칸만 더 오면 우리 진영 바로 앞이에요.' : 'The enemy 王 has walked down to A3, two steps from our camp.' },
      { label: ko ? '흔한 실수' : 'The mistake', tone: 'bad', spec: bad, idx: jgEntry.at + 1, hl: { move: [5], cells: [6, 9] }, caption: ko ? '將으로 공격하러 올라갔어요. 그런데 A2에도 A1에도 닿는 우리 말이 없어요.' : 'The 將 goes up to attack. But none of our pieces reaches A2 or A1.' },
      { label: ko ? '몇 수 뒤' : 'Moves later', tone: 'bad', spec: bad, idx: jgEntry.at + 6, hl: { move: [9] }, caption: ko ? '상대 王이 A1까지 들어왔어요. 다음 차례까지 잡지 못하면 입성 승리. 잡을 말이 없어요.' : 'The enemy 王 stands on A1. If it isn\'t captured before its next turn, it wins by entry. Nothing can reach it.' },
      { label: ko ? '이렇게' : 'Better', tone: 'good', spec: { kind: 'janggi', data: jgEntry.good }, idx: jgEntry.at + 1, hl: { move: [7], cells: [6] }, caption: ko ? '손에 있던 將을 B2에 놓아 A2를 지켜요. 상대 王이 A2로 오면 바로 잡을 수 있어요.' : 'Drop the 將 from hand on B2 to guard A2. If the enemy 王 steps there, it can be taken.' },
    ]} />
  );
};
const HABITS: Record<Loc, { label: string; value: number }[]> = {
  ko: [{ label: '습관 없음 (기준)', value: 51 }, { label: '王은 확인하고 잡기', value: 54 }, { label: '王을 안 움직임', value: 35 }, { label: '잡은 말을 안 놓음', value: 23 }, { label: '한 수 덜 읽음', value: 19 }, { label: '보이면 무조건 잡기', value: 15 }],
  en: [{ label: 'No habit (baseline)', value: 51 }, { label: 'Takes if king is safe', value: 54 }, { label: 'Never moves the king', value: 35 }, { label: 'Never drops pieces', value: 23 }, { label: 'Reads one move less', value: 19 }, { label: 'Always captures', value: 15 }],
};

const article: DevlogArticle = {
  slug: 'lose-12-janggi', category: 'losing', games: ['janggi'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '십이장기 지는 이유 3가지 — 무조건 잡기, 안 놓는 포로, 입성 | PUZZLTHINK',
      description: '십이장기에서 왜 질까요? 보이는 말을 무조건 잡으면 승률이 51%에서 15%로 떨어졌어요. 플레이 기록과 모의 대국으로 찾은 지는 습관 세 가지를 실제 판으로 보여 드리고, 두기 전 체크리스트로 정리했어요.',
      keywords: ['십이장기 지는 이유', '십이장기 이기는 법', '십이장기 전략', '십이장기 공략', '12장기 필승법', '십이장기 입성', '더 지니어스 십이장기'],
    },
    title: '십이장기, 잡을 수 있다고 다 잡으면 져요',
    lead: '잡기 전에 딱 한 가지, 내 王을 봐요.',
    intro: [
      '십이장기는 판이 열두 칸뿐이라 한 수의 값이 커요. AI와 두면 쉬움에서는 열에 하나도 안 지는데, 보통에서는 절반 넘게, 어려움에서는 넷 중 셋을 져요. 매우 어려움은 거의 못 이겨요.',
      '진 판의 수순은 저장되지 않아요. 그래서 "어떻게 졌는지"는 기록에 남는 것, 그러니까 **왕이 잡혔는지 입성을 당했는지**까지만 말할 수 있어요. 나머지는 같은 프로그램 둘을 붙이고 한쪽에만 나쁜 습관을 넣어 재 봤어요.',
    ],
    summary: '보이는 말을 무조건 잡으면 승률이 51%에서 15%로. 진 판 넷 중 하나는 상대 왕이 걸어 들어온 판이에요.',
    sections: [
      waySection('ko', 1, {
        id: 'greedy', title: '눈앞의 말을 무조건 잡아요', lead: '잡기는 좋은 수예요. 王을 확인한 다음에만요.',
        text: ['잡을 말이 보이면 손이 먼저 나가요. 십이장기에서는 잡은 말이 내 말이 되니 더 달콤하고요.'],
        basis: [['sim', '잡을 수 있으면 무조건 잡게 했더니 이긴 판이 51%에서 15%로 떨어졌어요. 그런데 "잡은 뒤 王이 바로 잡히면 참기" 하나만 더하니 54%로 돌아왔어요. 잡는 게 문제가 아니라 **안 보고** 잡는 게 문제예요.']],
        chart: <Bars title="한쪽에만 습관을 넣었을 때 이긴 판" items={HABITS.ko} note="세 수 앞을 읽는 프로그램끼리 습관마다 400판씩, 오차는 5%포인트 안쪽이에요. 사람의 승률이 아니에요." />,
        figure: greedy('ko'),
        why: ['말을 잡는 건 눈에 보이는 이득이고, 王이 위험한 건 상대 말의 길을 따라가 봐야 보여요. 특히 相의 대각선은 놓치기 쉬워요.'],
        instead: ['잡기 전에 상대 말 하나하나가 **내 王에 닿는지** 먼저 봐요. 말이 적어서 5초면 돼요.', '내 王이 위험하면 후보는 셋뿐이에요. 그 말을 잡거나, 王이 피하거나, 사이를 막거나.', '王이 안전하면 마음껏 잡아요.'],
      }),
      waySection('ko', 2, {
        id: 'hand', title: '잡은 말을 손에 쥐고만 있어요', lead: '손에 있는 말은 판 어디든 갈 수 있는 말이에요.',
        text: ['막혔을 때 우리는 판 위의 말만 봐요. 하지만 포로는 상대 진영을 뺀 빈칸이면 어디든 놓을 수 있어서, 먼 칸을 한 번에 지켜요.'],
        basis: [['sim', '포로를 한 번도 안 놓게 했더니 이긴 판이 51%에서 23%로 떨어졌어요.']],
        figure: drop('ko'),
        caption: '같은 자리에서 판 위의 말을 움직이는 수는 모두 져요. 포로를 놓는 수 하나만 버텨요.',
        why: ['포로는 판 밖에 있어서 수를 고를 때 후보에서 빠지기 쉬워요. "더 좋은 때 쓰자"고 아끼다가 판이 끝나기도 해요.'],
        instead: ['수를 고를 때 판 위의 말, 그다음 **손에 있는 말** 순서로 꼭 한 번씩 훑어요.', '王 옆 빈칸이 공격받으면 포로로 막을 수 있는지부터 봐요.', '놓을 칸은 내 다른 말이 지켜 주는 칸이 좋아요.'],
      }),
      waySection('ko', 3, {
        id: 'king-entry', title: '상대 王이 걸어 들어오는 걸 놓쳐요', lead: '공격만 보다가 문이 열려요.',
        text: ['상대 王이 내 진영에 들어와 한 차례를 버티면 져요. 상대 王은 잡을 대상이라고만 생각하기 쉬워서, 다가오는 게 위협으로 안 보여요.'],
        basis: [
          ['rec', '보통에서 진 판의 25%, 어려움에서 진 판의 22%가 입성으로 끝났어요. 사람이 입성으로 이긴 판은 이긴 판의 10%(보통)와 7%(어려움)뿐이에요. 게다가 많이 둘수록 줄어들 줄 알았는데, 같은 사람의 처음 다섯 판과 스무 판 무렵을 비교하니 보통에서 19%에서 31%로 **오히려 늘었어요.** 다른 실수는 줄고 이것만 남은 걸 수도 있어요.'],
          ['sim', '입성을 못 보게 한 프로그램은 승률이 거의 그대로였어요(50%). 프로그램끼리는 입성으로 끝나는 판이 드물어서예요. 그래서 이 습관의 값은 모의 대국으로는 잴 수 없었어요.'],
        ],
        figure: entry('ko'),
        why: ['王이 앞으로 나오면 "잡을 기회"로 보여요. 그래서 막기보다 공격하러 가고, 그 순간 뒤가 비어요.'],
        instead: ['상대 王이 셋째 줄로 내려오면(내 쪽에서 세 번째) 바로 경보예요.', '들어올 칸과 **그 앞 칸**에 내 말이 닿는지 봐요.', '안 닿으면 공격을 멈추고, 포로를 놓아 길부터 막아요.'],
      }),
      checklist('ko', {
        items: ['지금 상대 말 중 내 王에 닿는 게 있나?', '이 말을 잡고 나면, 다음 수에 王이 잡히지 않나?', '손에 있는 말을 놓는 수도 봤나?', '상대 王은 내 진영에서 몇 칸 떨어져 있지?', '내 진영의 빈칸마다 지키는 말이 있나?'],
        limits: '진 판의 수순이 없어서 사람들이 무조건 잡기를 얼마나 자주 하는지는 몰라요. 모의 대국은 그 습관이 얼마나 비싼지만 말해 줘요. 입성 패가 늘어난 이유도 기록으로는 확인할 수 없어요.',
        links: [{ href: '/janggi', label: '십이장기 두기' }, { href: '/janggi/guide', label: '십이장기 공략', sub: '첫 수 교환, 포로, 입성 수읽기' }, { href: '/devlog/ranker-killer', label: '킬러님의 공략법', sub: '두기 전에 상대가 갈 곳부터' }],
      }),
    ],
    sources: losingSources('ko', [
      '모의 대국: 세 수 앞을 읽는 같은 프로그램끼리, 습관마다 400판(선공을 번갈아).',
      '그림의 판: 프로그램끼리 둔 자리에서 가능한 수를 모두 매우 어려움 AI의 탐색으로 확인했어요.',
      '`src/lib/janggi.ts` — 규칙, 포로 놓기, 입성 판정',
    ]),
  },
  en: {
    meta: {
      title: 'Why you lose at 12 Janggi: greedy captures, idle prisoners, king entry | PUZZLTHINK',
      description: 'Capturing whenever possible cut wins from 51% to 15% in our simulation. Three losing habits in 12 Janggi from The Genius, found with play records and simulation, shown on real boards with a checklist.',
      keywords: ['12 Janggi strategy', '12 Janggi tips', 'why you lose at 12 Janggi', 'The Genius 12 Janggi', 'Dobutsu shogi tips', 'king entry'],
    },
    title: '12 Janggi: take everything you can and you lose',
    lead: 'Before you capture, look at one thing: your own king.',
    intro: [
      'The board has just twelve squares, so every move weighs a lot. Against the AI people lose fewer than one game in ten on Easy, over half on Normal and three in four on Hard. Very Hard is almost never beaten.',
      'Lost games keep no moves. The records can only say how a game ended: **king captured, or king entry**. For the rest we set two copies of one program against each other and gave one of them a bad habit.',
    ],
    summary: 'Capturing on sight cuts wins from 51% to 15%. And one loss in four is the enemy king walking in.',
    sections: [
      waySection('en', 1, {
        id: 'greedy', title: 'Taking whatever is in reach', lead: 'Capturing is good, once you have checked your king.',
        text: ['A piece comes within reach and the hand moves first. In 12 Janggi it is sweeter still, because what you capture becomes yours.'],
        basis: [['sim', 'A side that always captured when it could fell from 51% wins to 15%. Add one condition, "not if my king is taken next", and it was back at 54%. The capture isn\'t the problem. Capturing **without looking** is.']],
        chart: <Bars title="Wins with one habit added to one side" items={HABITS.en} note="Programs that read three moves ahead, 400 games per habit, within about 5 points. These are not people's win rates." />,
        figure: greedy('en'),
        why: ['A capture is a gain you can see. Danger to the king only shows if you trace each enemy piece\'s path, and the diagonals of the 相 (minister) are easy to miss.'],
        instead: ['Before capturing, check whether any enemy piece **reaches your king**. With so few pieces it takes five seconds.', 'If one does, you have three options: take it, move the king, or block.', 'If the king is safe, capture away.'],
      }),
      waySection('en', 2, {
        id: 'hand', title: 'Sitting on captured pieces', lead: 'A piece in hand is a piece that can be anywhere.',
        text: ['In trouble we look only at the pieces on the board. But a prisoner can be dropped on any empty square outside the enemy camp, so it can guard a distant square at once.'],
        basis: [['sim', 'A side that never dropped its prisoners fell from 51% to 23% wins.']],
        figure: drop('en'),
        caption: 'Here every move with a piece on the board loses. Only dropping the prisoner holds.',
        why: ['Prisoners sit off the board, so they drop out of your list of moves. Or you save them for a better moment, and the game ends first.'],
        instead: ['When choosing, go through the pieces on the board and then **the pieces in hand**, every time.', 'If a square beside your king is attacked, see first whether a drop can block it.', 'Drop where another piece of yours protects it.'],
      }),
      waySection('en', 3, {
        id: 'king-entry', title: 'Missing the king that walks in', lead: 'The door opens while you attack.',
        text: ['If the enemy king enters your camp and survives a turn, you lose. We think of that king as a target, so its approach doesn\'t look like a threat.'],
        basis: [
          ['rec', 'Of losses on Normal, 25% ended by king entry; on Hard, 22%. Only 10% (Normal) and 7% (Hard) of the wins people had came that way. You might expect this to fade with practice, but comparing the same people\'s first five games with those around their twentieth, it **rose** from 19% to 31% of losses on Normal. Perhaps other mistakes shrink and this one stays.'],
          ['sim', 'A program made blind to king entry won about as often as before (50%), because programs rarely finish a game that way. So simulation could not put a price on this habit.'],
        ],
        figure: entry('en'),
        why: ['A king that steps forward looks like a chance to capture it. So you attack instead of blocking, and leave your back door empty.'],
        instead: ['When the enemy king reaches the third rank from your side, sound the alarm.', 'Check that your pieces reach the entry square and **the square before it**.', 'If they don\'t, stop attacking and drop a prisoner in the way.'],
      }),
      checklist('en', {
        items: ['Does any enemy piece reach my king right now?', 'After this capture, can my king be taken next move?', 'Have I looked at dropping a piece from hand?', 'How far is the enemy king from my camp?', 'Is every empty square in my camp guarded?'],
        limits: "Without the moves of lost games we don't know how often people capture on sight; the simulation only says what the habit costs. Nor can the records explain why losses by entry rise.",
        links: [{ href: '/janggi', label: 'Play 12 Janggi' }, { href: '/janggi/guide', label: '12 Janggi guide', sub: 'Opening trade, prisoners, king entry' }, { href: '/devlog/ranker-killer', label: "킬러's playbook", sub: 'First count where the rival can go' }],
      }),
    ],
    sources: losingSources('en', [
      'Simulation: two copies of a program that reads three moves ahead, 400 games per habit with the first move alternating.',
      "Boards: positions from program games; every legal move was checked with the Very Hard AI's search.",
      '`src/lib/janggi.ts` — rules, drops, king entry',
    ]),
  },
};
export default article;
