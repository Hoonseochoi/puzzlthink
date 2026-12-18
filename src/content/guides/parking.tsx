// 주차장 뺏기 guide. Rules follow src/lib/parking.ts (the engine, the BFS solver, LEVEL_MOVES, stars) and
// supabase/migrations/20271228100000_parking.sql (오늘의 주차장: one drag = one move, undo takes it back, fewer moves
// steals, a tie keeps the holder, the fewest moves locks the lot, weekdays 어려움 and weekends 최고 난도).
// The worked example is DEMO in src/components/parking/ParkingArt.tsx (3 moves: C down 3, D up 1, the red car out).
import type { GameGuide, GuideCard } from './types';
import { DEMO, LotPicture } from '@/components/parking/ParkingArt';

const fig = (moved?: Record<string, number>, gateUp = false) => <LotPicture board={DEMO} moved={moved} gateUp={gateUp} className="mx-auto block h-auto w-full max-w-[260px]" />;
const steps = (items: { title: string; body: string }[]): GuideCard[] => {
  const frames = [fig({ C: 3 }), fig({ C: 3, D: -1 }), fig({ C: 3, D: -1, a: 4 }, true)];
  return items.map((item, i) => ({ ...item, figure: frames[i] }));
};

const guide: GameGuide = {
  game: 'parking',
  origin: { kind: 'classic' },
  updated: '2026-12-18',
  related: ['kakuro', 'lightup', 'blockstack', 'slitherlink'],
  ko: {
    meta: {
      title: '주차장 뺏기 하는 법과 공략 — 차 빼기 퍼즐 최소 수로 푸는 요령 | PUZZLTHINK',
      description: '주차장 뺏기(주차 퍼즐, 차 빼기 퍼즐) 하는 법과 공략. 규칙, 빨간 차 길 거꾸로 따라가기, 출구 줄을 막는 트럭은 끝까지 내려야 하는 이유, 한 번에 끝까지 미는 최소 수 요령, 오늘의 주차장 뺏기와 잠금 규칙까지 정리했어요.',
      keywords: ['주차장 뺏기', '주차 퍼즐', '차 빼기 퍼즐', '주차장 퍼즐 공략', '빨간 차 빼기', '슬라이딩 퍼즐', '교통 체증 퍼즐', '최소 수'],
    },
    title: '주차장 뺏기 하는 법과 공략',
    lead: '빨간 차의 길에서 거꾸로 생각하면, 어떤 차를 어디로 보내야 할지 보여요.',
    intro: [
      '주차장 뺏기는 꽉 막힌 6×6 주차장에서 **빨간 차를 출구로 빼내는** 슬라이딩 퍼즐이에요. 차는 앞뒤로만 움직이고 옆으로는 못 가요. 막아선 차들을 밀고 당겨 빨간 차의 길을 열면 끝이에요.',
      '푸는 것만이 아니라 **몇 수 만에** 푸느냐가 중요해요. 매일 모두에게 같은 「오늘의 주차장」이 열리고, 주인보다 적은 수로 빼면 그 주차장을 뺏어요. 이 공략은 규칙, 출구 줄을 여는 생각법, 수를 줄이는 요령을 차례로 다뤄요.',
    ],
    gamePageTitle: '주차장 뺏기 — 차를 밀어 빨간 차를 빼는 주차 퍼즐',
    summary: '규칙, 빨간 차 길 거꾸로 보기, 트럭과 기둥, 최소 수 요령, 3수 예제, 오늘의 주차장 뺏기·잠금.',
    sections: [
      {
        id: 'background',
        title: '어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '막힌 차를 밀어 길을 여는 **슬라이딩 블록 퍼즐**은 나무 장난감부터 종이 퍼즐까지 오래된 갈래예요. PUZZLTHINK의 주차장 뺏기는 이 갈래의 규칙을 바탕으로 판을 컴퓨터가 새로 만들어요. 판마다 **가장 적은 수(최소 수)**를 모든 경우를 따져 계산해 두기 때문에, 내 풀이가 최소인지 바로 알 수 있어요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '주차장은 **6×6** 칸이에요. **빨간 차**는 위에서 셋째 줄에 있고, 그 줄 **오른쪽 끝에 출구**가 있어요.',
            '차는 **자기 길이 방향으로만** 움직여요. 가로로 선 차는 왼쪽·오른쪽, 세로로 선 차는 위·아래로만 가요. 다른 차나 **기둥**을 뚫고 지나갈 수 없어요.',
            '차는 2칸짜리 **승용차**, 3칸짜리 **트럭·버스**, 1칸짜리 **스쿠터**가 있어요.',
            '빨간 차가 출구 앞(셋째 줄 오른쪽 두 칸)에 닿으면 차가 빠져나가며 끝나요.',
          ] },
          { type: 'h3', text: '수 세기와 조작' },
          { type: 'list', items: [
            '차를 손가락(마우스)으로 끌어요. 차가 손을 따라오고, 놓으면 가까운 칸에 딱 맞춰 서요. 막힌 쪽으로 끌면 살짝 튕겨요.',
            '**한 번 끌면 1수**예요. 한 칸을 가든 네 칸을 가든 1수예요. 같은 차를 다시 끌면 또 1수예요.',
            '**되돌리기**는 몇 번이든 할 수 있고, 되돌린 수는 세지 않아요. **처음부터**를 누르면 수가 0으로 돌아가요.',
            '키보드로는 차를 눌러 고른 뒤 화살표로 한 칸, Shift+화살표로 끝까지 밀어요. Z나 Backspace는 되돌리기예요.',
          ] },
          { type: 'table', head: ['연습 난이도', '최소 수', '느낌'], rows: [
            ['입문', '4~8수', '막은 차가 몇 대 안 돼요'],
            ['보통', '9~15수', '한 차를 빼려면 다른 차부터 비켜야 해요'],
            ['어려움', '16~24수', '여러 차가 줄줄이 얽혀 있어요 (평일 오늘의 주차장)'],
            ['최고 난도', '25수 이상', '같은 차를 여러 번 오가야 해요 (주말 오늘의 주차장)'],
          ], caption: '연습에서는 최소 수로 풀면 ★3, 조금 넘기면 ★2, 풀기만 해도 ★1이에요.' },
        ],
      },
      {
        id: 'backward',
        onGamePage: true,
        level: 'beginner',
        title: '빨간 차의 길에서 거꾸로 생각하기',
        lead: '무작정 차를 움직이기 전에, 출구 줄부터 보세요.',
        blocks: [
          { type: 'p', text: '빨간 차 앞에 있는 칸들을 하나씩 보며 **그 칸을 막은 차**를 찾아요. 그 차가 어느 쪽으로 비켜야 하는지, 비키려면 또 **어떤 차가 먼저 움직여야 하는지** 따라가면 해야 할 일이 거꾸로 줄을 서요. 가장 끝에 있는, 바로 움직일 수 있는 차부터 움직이면 돼요.' },
          { type: 'cards', items: [
            { title: '세로 트럭은 끝까지 내려야 해요', body: '3칸 트럭이 출구 줄을 지나면, 6칸 높이에서 출구 줄을 비우는 자리는 **맨 아래(넷째~여섯째 줄)** 하나뿐이에요. 위로는 아무리 올려도 출구 줄에 걸려요. 그래서 트럭 밑 세 칸을 비우는 것이 먼저예요.' },
            { title: '세로 승용차는 위아래 둘 다', body: '2칸 승용차는 위로 올려 첫째·둘째 줄에 두거나, 아래로 내려 넷째 줄 밑에 둘 수 있어요. 어느 쪽이 덜 막혔는지, 나중에 다른 차의 길을 막지 않는지 보고 골라요.' },
            { title: '출구 줄에 가로 차는 없어요', body: '빨간 차와 같은 줄에는 다른 가로 차가 없어요. 출구 줄을 막는 건 언제나 **세로 차**예요. 그 세로 차들만 보면 돼요.' },
            { title: '기둥은 영원히 그 자리', body: '기둥(회색 네모)은 움직이지 않아요. 기둥 옆 차는 갈 수 있는 쪽이 하나뿐인 경우가 많아서, 오히려 단서가 돼요.' },
          ] },
        ],
      },
      {
        id: 'fewest',
        onGamePage: true,
        level: 'intermediate',
        title: '수를 줄이는 요령',
        lead: '오늘의 주차장은 수로 겨뤄요. 같은 풀이도 끄는 방법에 따라 수가 달라져요.',
        blocks: [
          { type: 'cards', items: [
            { title: '한 번에 끝까지 밀어요', body: '한 칸 밀고 또 한 칸 밀면 2수예요. 가야 할 곳이 정해졌다면 **한 번에 끝까지** 끌어요. 1수예요.' },
            { title: '두 번 움직일 차를 찾아요', body: '같은 차를 내렸다가 다시 올리는 풀이는 대개 더 짧은 길이 있어요. 처음부터 **최종 자리로 한 번에** 보낼 수 있는지 먼저 따져요.' },
            { title: '순서를 바꿔 보세요', body: '차 A를 빼려고 B를 먼저 비켰다면, B를 비킨 자리가 C의 길도 열어 주는지 보세요. 한 번 비킨 차가 두 가지 일을 하면 수가 줄어요.' },
            { title: '되돌리기를 아끼지 마세요', body: '되돌린 수는 세지 않아요. 여러 길을 시험해 보고, 가장 짧은 길로 다시 가도 손해가 없어요. 모두 막히면 「처음부터」로 0수부터 다시 해요.' },
          ] },
          { type: 'callout', tone: 'tip', title: '최소 수는 언제나 화면에', text: '오늘의 주차장 화면에는 그 판의 **최소 수**가 늘 보여요. 내 수가 최소 수보다 많다면 더 짧은 길이 반드시 있어요. 주인 수와 최소 수 사이를 노리면 뺏을 수 있어요.' },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: '예제 따라 풀기 — 3수 주차장',
        lead: '타이틀 화면에 나오는 주차장이에요. 최소 3수예요.',
        blocks: [
          { type: 'figure', node: fig(), caption: '빨간 차 앞 칸을 막은 건 세로 승용차(셋째 칸 줄 바로 오른쪽)와 오른쪽 끝의 세로 트럭이에요.' },
          { type: 'steps', items: steps([
            { title: '트럭을 끝까지 내려요', body: '오른쪽 끝 트럭은 3칸이라 맨 아래까지 내려야 출구 줄이 비어요. 밑 세 칸이 비어 있으니 **한 번에 세 칸** 내려요. 1수.' },
            { title: '승용차는 위로', body: '빨간 차 앞 세로 승용차는 아래로 내리면 밑의 가로 차에 걸려 출구 줄을 다 비우지 못해요. **위로 한 칸** 올려요. 2수.' },
            { title: '빨간 차를 출구로', body: '이제 길이 비었어요. 빨간 차를 **한 번에 끝까지** 끌면 차단기가 올라가며 빠져나가요. 3수, 최소 수예요.' },
          ]) },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: '오늘의 주차장 — 뺏기와 잠금',
        blocks: [
          { type: 'list', items: [
            '매일 **한국 시간 자정**에 모두에게 같은 주차장이 열려요. 평일에는 어려움(16~24수), 주말에는 최고 난도(25수 이상) 판이에요.',
            '처음 빼낸 사람이 **주인**이 돼요. 주인보다 **적은 수**로 빼면 주차장을 뺏어요. 수가 같으면 먼저 뺀 주인이 지켜요.',
            '누군가 **최소 수**로 빼면 그 주차장은 **잠겨요.** 더는 뺏을 수 없고, 주인의 풀이를 다시보기로 볼 수 있어요. 잠기기 전에는 그날이 끝나야 풀이가 공개돼요.',
            '오늘의 주차장에는 힌트가 없어요. 몇 번이든 다시 도전할 수 있어요.',
            '랭킹은 **가진 주차장 수**, 같으면 **잠근 주차장 수**로 정해요. 1위는 왕관을 받아요. 로그인하지 않아도 풀 수는 있지만 기록은 남지 않아요.',
          ] },
          { type: 'callout', tone: 'note', title: '수는 서버가 다시 세요', text: '끝내면 끌었던 순서가 그대로 서버로 가고, 서버가 같은 판에서 처음부터 다시 움직여 수를 세요. 화면의 숫자가 아니라 이 결과로 뺏기가 정해져요.' },
        ],
      },
    ],
    faq: [
      { q: '한 칸씩 끌면 수가 더 많아지나요?', a: '네. 한 번 끌 때마다 1수라서, 같은 차를 한 칸씩 세 번 끌면 3수예요. 한 번에 세 칸 끌면 1수예요.' },
      { q: '되돌리기를 쓰면 기록에 불리한가요?', a: '아니요. 되돌린 수는 세지 않아요. 남은 수만 기록돼요.' },
      { q: '최소 수는 어떻게 알아요?', a: '판을 만들 때 컴퓨터가 가능한 모든 움직임을 따져 가장 짧은 풀이의 수를 계산해 둬요. 그 수보다 적게 풀 수는 없어요.' },
      { q: '주인과 같은 수로 빼면 어떻게 되나요?', a: '먼저 뺀 주인이 지켜요. 뺏으려면 한 수라도 적어야 해요.' },
      { q: '잠긴 주차장은 다시 풀 수 없나요?', a: '풀 수는 있어요. 다만 이미 최소 수라 더는 뺏을 수 없어요. 주인의 풀이를 다시보기로 보며 배워 보세요.' },
      { q: '연습에는 힌트가 있나요?', a: '있어요. 연습판에서는 다음 한 수를 보여 주는 힌트를 쓸 수 있어요. 힌트를 쓴 판은 별이 ★1로 기록돼요. 오늘의 주차장에는 힌트가 없어요.' },
    ],
    cta: { title: '오늘의 주차장, 주인이 있을까요?', body: '최소 수로 빼서 잠가 보세요. 로그인 없이 연습부터 바로.', button: '주차장 뺏기 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play Parking Steal — tips for the car parking puzzle in the fewest moves | PUZZLTHINK',
      description: 'How to play Parking Steal, the sliding car puzzle. The rules, reading the red car’s path backwards, why a truck across the exit row must go all the way down, how to save moves, and how stealing and locking today’s lot work.',
      keywords: ['Parking Steal', 'parking puzzle', 'car parking puzzle', 'unblock the car', 'sliding block puzzle', 'traffic jam puzzle', 'fewest moves'],
    },
    title: 'How to play Parking Steal',
    lead: 'Work backwards from the red car’s path and you see which car has to go where.',
    intro: [
      'Parking Steal is a sliding puzzle on a packed 6×6 lot: **get the red car out of the exit.** Cars only roll forward and back, never sideways. Push and pull the cars in the way until the red car’s path is clear.',
      'Solving is not all: **how many moves** you take matters. Everyone gets the same “today’s lot” each day, and getting out in fewer moves than its holder takes the lot. This guide covers the rules, how to open the exit row, and how to save moves.',
    ],
    gamePageTitle: 'Parking Steal — slide the cars and get the red one out',
    summary: 'Rules, reading the path backwards, trucks and pillars, saving moves, a 3-move example, stealing and locking today’s lot.',
    sections: [
      {
        id: 'background',
        title: 'What kind of puzzle is it?',
        blocks: [
          { type: 'p', text: 'Sliding-block puzzles where you shuffle blocked cars out of the way are an old family, from wooden toys to paper puzzles. PUZZLTHINK’s Parking Steal uses that family’s rules on lots the computer builds fresh. For every lot it works out the **fewest possible moves** by trying every position, so you always know whether your solution is the shortest.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            'The lot is **6×6**. The **red car** sits in the third row from the top, and the **exit** is at the right end of that row.',
            'A car moves **only along its length**: a car lying across goes left and right, one standing up goes up and down. Nothing passes through another car or a **pillar**.',
            'There are 2-cell **cars**, 3-cell **trucks and buses**, and 1-cell **scooters**.',
            'Once the red car reaches the exit (the right two cells of the third row) it drives out and you are done.',
          ] },
          { type: 'h3', text: 'Counting moves and controls' },
          { type: 'list', items: [
            'Drag a car with your finger or mouse. It follows your hand and snaps to the nearest cell when you let go; drag into something and it bounces back.',
            '**One drag is one move**, whether the car goes one cell or four. Dragging the same car again is another move.',
            '**Undo** as often as you like; undone moves don’t count. **Restart** puts the count back to 0.',
            'On a keyboard, pick a car, then arrows move it one cell and Shift+arrow as far as it goes. Z or Backspace undoes.',
          ] },
          { type: 'table', head: ['Practice level', 'Fewest moves', 'Feel'], rows: [
            ['Easy', '4–8', 'Only a few cars in the way'],
            ['Normal', '9–15', 'One car has to wait for another to move'],
            ['Hard', '16–24', 'Cars tangled in chains (weekday daily lot)'],
            ['Expert', '25+', 'Some cars have to go back and forth (weekend daily lot)'],
          ], caption: 'In practice, the fewest moves earn ★3, a little over earns ★2, and any clear earns ★1.' },
        ],
      },
      {
        id: 'backward',
        onGamePage: true,
        level: 'beginner',
        title: 'Work backwards from the red car',
        lead: 'Before moving anything, look at the exit row.',
        blocks: [
          { type: 'p', text: 'Go along the cells in front of the red car and find **the car blocking each one**. Ask which way it has to move and **which car has to move first** to let it. Following that chain lines up the work backwards: start with the car at the end of the chain that can move right now.' },
          { type: 'cards', items: [
            { title: 'A standing truck goes all the way down', body: 'If a 3-cell truck crosses the exit row, the only spot in six rows that clears that row is **the bottom (rows 4–6).** No position higher up does. So emptying the three cells below the truck comes first.' },
            { title: 'A standing car can go either way', body: 'A 2-cell car clears the exit row at the top (rows 1–2) or below it (rows 4–6). Pick the side that is less blocked and won’t block another car later.' },
            { title: 'No other car lies across the exit row', body: 'The red car’s row never holds another car lying across, so whatever blocks the exit row is always **a car standing up**. Those are the ones to watch.' },
            { title: 'Pillars never move', body: 'A pillar (grey square) stays put. A car next to one often has only one way to go, which makes it a clue.' },
          ] },
        ],
      },
      {
        id: 'fewest',
        onGamePage: true,
        level: 'intermediate',
        title: 'Saving moves',
        lead: 'Today’s lot is a contest of moves, and the same solution can cost more or less depending on how you drag.',
        blocks: [
          { type: 'cards', items: [
            { title: 'Push all the way at once', body: 'One cell and then another is 2 moves. If you know where a car is going, drag it **there in one go**: 1 move.' },
            { title: 'Spot the car you move twice', body: 'A solution that moves a car down and then back up usually has a shorter version. Check whether it can go **straight to its final spot** first.' },
            { title: 'Try another order', body: 'If you move B to free A, see whether B’s new spot also opens C’s way. A car that does two jobs in one move saves moves.' },
            { title: 'Undo freely', body: 'Undone moves don’t count, so try several paths and replay the shortest one at no cost. If everything jams, Restart takes you back to 0.' },
          ] },
          { type: 'callout', tone: 'tip', title: 'The fewest moves are always on screen', text: 'Today’s lot always shows its **fewest moves**. If your count is higher, a shorter path exists. Land between the holder’s count and the fewest, and the lot is yours.' },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: 'Worked example — a 3-move lot',
        lead: 'The lot from the title screen. Its fewest is 3 moves.',
        blocks: [
          { type: 'figure', node: fig(), caption: 'The red car is blocked by a standing car just ahead of it and a standing truck at the far right.' },
          { type: 'steps', items: steps([
            { title: 'Send the truck all the way down', body: 'The truck at the far right is 3 cells long, so only the bottom clears the exit row. The three cells below are free: drag it **down three in one go.** 1 move.' },
            { title: 'The car goes up', body: 'Lower the standing car and the car lying below stops it before the exit row is clear, so move it **up one.** 2 moves.' },
            { title: 'Out goes the red car', body: 'The path is clear. Drag the red car **all the way in one go**; the gate lifts and it drives out. 3 moves, the fewest.' },
          ]) },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: 'Today’s lot — stealing and locking',
        blocks: [
          { type: 'list', items: [
            'Every day at **midnight Korean time** everyone gets the same lot: Hard (16–24 moves) on weekdays, Expert (25+) at weekends.',
            'The first person to get out becomes the **holder**. Get out in **fewer moves** than the holder and the lot is yours. On a tie, the earlier holder keeps it.',
            'When someone gets out in **the fewest moves**, the lot **locks**: no one can steal it, and the holder’s solution can be replayed. Until it locks, the solution stays hidden until the day ends.',
            'There are no hints on today’s lot, and you can retry as often as you like.',
            'The ranking counts **lots held**, then **lots locked**. #1 wears the crown. You can play without signing in, but nothing is recorded.',
          ] },
          { type: 'callout', tone: 'note', title: 'The server recounts', text: 'When you finish, the order of your drags goes to the server, which replays them on the same lot from the start and counts the moves. That count, not the number on screen, decides the steal.' },
        ],
      },
    ],
    faq: [
      { q: 'Does dragging one cell at a time cost more?', a: 'Yes. Every drag is a move, so dragging a car one cell three times is 3 moves; one drag of three cells is 1.' },
      { q: 'Does undo hurt my record?', a: 'No. Undone moves are not counted; only the moves that stand are recorded.' },
      { q: 'How do you know the fewest moves?', a: 'When a lot is built, the computer tries every possible position and counts the shortest solution. Nobody can do better than that number.' },
      { q: 'What if I tie the holder?', a: 'The earlier holder keeps the lot. You need at least one move fewer to steal it.' },
      { q: 'Can I play a locked lot?', a: 'Yes, but it is already at the fewest moves, so it can’t be stolen. Replay the holder’s solution and learn from it.' },
      { q: 'Are there hints in practice?', a: 'Yes. Practice lots have a hint that shows the next move; a lot solved with a hint records ★1. Today’s lot has no hints.' },
    ],
    cta: { title: 'Does today’s lot have a holder yet?', body: 'Get out in the fewest moves and lock it. Practice right away, no sign-in needed.', button: 'Play Parking Steal' },
  },
};

export default guide;
