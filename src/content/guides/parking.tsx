// 오늘의 주차장 guide. Rules follow src/lib/parking.ts (the engine, the BFS solver, LEVEL_MOVES, stars) and
// supabase/migrations/20271228100000_parking.sql (lots with owners: 30 new lots per KST day, 3 of them hidden stages
// (hell), a 30-minute hold on a new lot, fewer moves steals, a tie keeps the owner, the fewest moves locks the lot, points
// hard 1 / hell 3, ranking by points held). From 12/22 lots deal boards of 20–29 fewest moves and hidden stages 30+
// (20271231150000_parking_20plus.sql). 솔로 챌린지 (members, 19 or fewer, records only): 20271231160000_parking_solo_challenge.sql.
// Solo mode (easy / normal / hard practice boards) has no points.
// The worked example is DEMO in src/components/parking/ParkingArt.tsx (3 moves: C down 3, D up 1, the hypercar out).
import type { GameGuide, GuideCard } from './types';
import { DEMO, LotPicture } from '@/components/parking/ParkingArt';

const fig = (moved?: Record<string, number>, gateUp = false) => <LotPicture board={DEMO} moved={moved} gateUp={gateUp} className="mx-auto block h-auto w-full max-w-[260px]" />;
const steps = (items: { title: string; body: string }[]): GuideCard[] => {
  const frames = [fig({ C: 3 }), fig({ C: 3, D: -1 }), fig({ C: 3, D: -1, a: 4 }, true)];
  return items.map((item, i) => ({ ...item, figure: frames[i] }));
};

const guide: GameGuide = {
  game: 'parking',
  origin: { kind: 'original' },
  updated: '2026-12-22',
  related: ['kakuro', 'lightup', 'blockstack', 'slitherlink'],
  ko: {
    meta: {
      title: '오늘의 주차장 하는 법과 공략 — 차 빼기 퍼즐 최소 수로 푸는 요령 | PUZZLTHINK',
      description: 'PUZZLTHINK 오리지널 오늘의 주차장(주차 퍼즐, 차 빼기 퍼즐) 하는 법과 공략. 규칙, 하이퍼카 길 거꾸로 따라가기, 출구 줄을 막는 대형차는 끝까지 내려야 하는 이유, 최소 수 요령, 새로운 맵·30분 규칙·뺏기·잠금·히든 스테이지 : 헬모드까지 정리했어요.',
      keywords: ['오늘의 주차장', '주차장 뺏기', '주차 퍼즐', '차 빼기 퍼즐', '주차장 퍼즐 공략', '하이퍼카', '슬라이딩 퍼즐', '교통 체증 퍼즐', '최소 수', 'PUZZLTHINK 오리지널'],
    },
    title: '오늘의 주차장 하는 법과 공략',
    lead: '하이퍼카의 길에서 거꾸로 생각하면, 어떤 차를 어디로 보내야 할지 보여요.',
    intro: [
      '오늘의 주차장은 PUZZLTHINK가 만든 오리지널 퍼즐이에요. 꽉 막힌 6×6 네온 주차장에서 **하이퍼카를 빛의 게이트로 빼내는** 슬라이딩 퍼즐이에요. 차는 앞뒤로만 움직이고 옆으로는 못 가요. 막아선 차들을 밀고 당겨 하이퍼카의 길을 열면 끝이에요.',
      '푸는 것만이 아니라 **몇 수 만에** 푸느냐가 중요해요. 주차장마다 주인이 있고, 주인보다 적은 수로 빼면 그 주차장과 점수를 뺏어요. 이 공략은 규칙, 출구 줄을 여는 생각법, 수를 줄이는 요령을 차례로 다뤄요.',
    ],
    gamePageTitle: '오늘의 주차장 — 차를 밀어 하이퍼카를 빼는 주차 퍼즐',
    summary: '규칙, 하이퍼카 길 거꾸로 보기, 대형차와 기둥, 최소 수 요령, 3수 예제, 새로운 맵·뺏기·잠금·히든 스테이지.',
    sections: [
      {
        id: 'background',
        title: '어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '막힌 차를 밀어 길을 여는 **슬라이딩 블록 퍼즐**은 나무 장난감부터 종이 퍼즐까지 오래된 갈래예요. PUZZLTHINK의 오늘의 주차장은 이 갈래의 규칙에 **주인·뺏기·점수**를 더한 오리지널 게임이고, 판은 컴퓨터가 새로 만들어요. 판마다 **가장 적은 수(최소 수)**를 모든 경우를 따져 계산해 두기 때문에, 내 풀이가 최소인지 바로 알 수 있어요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '주차장은 **6×6** 칸이에요. **하이퍼카**는 위에서 셋째 줄에 있고, 그 줄 **오른쪽 끝에 출구**가 있어요.',
            '차는 **자기 길이 방향으로만** 움직여요. 가로로 선 차는 왼쪽·오른쪽, 세로로 선 차는 위·아래로만 가요. 다른 차나 **기둥**을 뚫고 지나갈 수 없어요.',
            '차는 2칸짜리 **스포츠카·픽업**, 3칸짜리 **화물차·수송차**, 1칸짜리 **호버 포드**가 있어요. 호버 포드는 몸통 양옆에 그려진 짧은 레일 방향으로만 가요. 잡으면 화살표가 떠서 갈 수 있는 방향을 보여 줘요.',
            '하이퍼카가 출구 앞(셋째 줄 오른쪽 두 칸)에 닿으면 차가 빠져나가며 끝나요.',
          ] },
          { type: 'h3', text: '수 세기와 조작' },
          { type: 'list', items: [
            '차를 손가락(마우스)으로 끌어요. 차가 손을 따라오고, 놓으면 가까운 칸에 딱 맞춰 서요. 막힌 쪽으로 끌면 살짝 튕겨요.',
            '**한 번 끌면 1수**예요. 한 칸을 가든 네 칸을 가든 1수예요. 같은 차를 다시 끌면 또 1수예요.',
            '**되돌리기**는 몇 번이든 할 수 있고, 되돌린 수는 세지 않아요. **처음부터**를 누르면 수가 0으로 돌아가요.',
            '키보드로는 차를 눌러 고른 뒤 화살표로 한 칸, Shift+화살표로 끝까지 밀어요. Z나 Backspace는 되돌리기예요.',
          ] },
          { type: 'table', head: ['난이도', '최소 수', '어디서', '느낌'], rows: [
            ['쉬움', '5~9수', '솔로 모드', '막은 차가 몇 대 안 돼요'],
            ['중간', '10~16수', '솔로 모드', '한 차를 빼려면 다른 차부터 비켜야 해요'],
            ['어려움', '17~25수', '솔로 모드', '여러 차가 줄줄이 얽혀 있어요'],
            ['챌린지 주차장', '20~29수', '챌린지 1점', '하루 30곳 중 27곳, 긴 사슬을 차례로 풀어야 해요'],
            ['히든 스테이지 : 헬모드', '30수 이상', '챌린지 3점', '하루 30곳 중 3곳, 같은 차를 여러 번 오가야 해요'],
          ], caption: '솔로 모드는 로그인 없이 쉬움·중간·어려움을 풀어요. 최소 수로 풀면 ★3, 조금 넘기면 ★2, 풀기만 해도 ★1이에요.' },
        ],
      },
      {
        id: 'backward',
        onGamePage: true,
        level: 'beginner',
        title: '하이퍼카의 길에서 거꾸로 생각하기',
        lead: '무작정 차를 움직이기 전에, 출구 줄부터 보세요.',
        blocks: [
          { type: 'p', text: '하이퍼카 앞에 있는 칸들을 하나씩 보며 **그 칸을 막은 차**를 찾아요. 그 차가 어느 쪽으로 비켜야 하는지, 비키려면 또 **어떤 차가 먼저 움직여야 하는지** 따라가면 해야 할 일이 거꾸로 줄을 서요. 가장 끝에 있는, 바로 움직일 수 있는 차부터 움직이면 돼요.' },
          { type: 'cards', items: [
            { title: '세로 대형차는 끝까지 내려야 해요', body: '3칸 대형차가 출구 줄을 지나면, 6칸 높이에서 출구 줄을 비우는 자리는 **맨 아래(넷째~여섯째 줄)** 하나뿐이에요. 위로는 아무리 올려도 출구 줄에 걸려요. 그래서 대형차 밑 세 칸을 비우는 것이 먼저예요.' },
            { title: '세로 2칸 차는 위아래 둘 다', body: '2칸 차는 위로 올려 첫째·둘째 줄에 두거나, 아래로 내려 넷째 줄 밑에 둘 수 있어요. 어느 쪽이 덜 막혔는지, 나중에 다른 차의 길을 막지 않는지 보고 골라요.' },
            { title: '출구 줄에 가로 차는 없어요', body: '하이퍼카와 같은 줄에는 다른 가로 차가 없어요. 출구 줄을 막는 건 언제나 **세로 차**예요. 그 세로 차들만 보면 돼요.' },
            { title: '기둥은 영원히 그 자리', body: '기둥(빛나는 네모 기둥)은 움직이지 않아요. 기둥 옆 차는 갈 수 있는 쪽이 하나뿐인 경우가 많아서, 오히려 단서가 돼요.' },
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
          { type: 'callout', tone: 'tip', title: '최소 수는 언제나 화면에', text: '주차장 화면에는 그 판의 **최소 수**가 늘 보여요. 내 수가 최소 수보다 많다면 더 짧은 길이 반드시 있어요. 주인 수와 최소 수 사이를 노리면 뺏을 수 있어요.' },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: '예제 따라 풀기 — 3수 주차장',
        lead: '타이틀 화면에 나오는 주차장이에요. 최소 3수예요.',
        blocks: [
          { type: 'figure', node: fig(), caption: '하이퍼카 앞 칸을 막은 건 바로 오른쪽의 세로 2칸 차와 오른쪽 끝의 세로 대형차예요.' },
          { type: 'steps', items: steps([
            { title: '대형차를 끝까지 내려요', body: '오른쪽 끝 대형차는 3칸이라 맨 아래까지 내려야 출구 줄이 비어요. 밑 세 칸이 비어 있으니 **한 번에 세 칸** 내려요. 1수.' },
            { title: '2칸 차는 위로', body: '하이퍼카 앞 세로 2칸 차는 아래로 내리면 밑의 가로 차에 걸려 출구 줄을 다 비우지 못해요. **위로 한 칸** 올려요. 2수.' },
            { title: '하이퍼카를 출구로', body: '이제 길이 비었어요. 하이퍼카를 **한 번에 끝까지** 끌면 빛의 게이트가 열리며 빠져나가요. 3수, 최소 수예요.' },
          ]) },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: '챌린지 — 새로운 맵, 뺏기, 잠금, 히든 스테이지',
        blocks: [
          { type: 'list', items: [
            '**새로운 맵 받기**를 누르면 아직 주인 없는 오늘의 주차장 하나를 받아요. 새 주차장은 **한국 시간 하루 30곳**만 열리고, 모두 **최소 20수 이상**인 어려운 판이에요. 보통 주차장(20~29수)은 **1점**이에요.',
            '받은 주차장은 **30분** 동안 나만 풀 수 있어요. 30분 안에 빼면 첫 **주인**이 되고, 못 빼면 다른 사람에게 다시 풀려요. 한 번에 한 곳만 받아 둘 수 있어요.',
            '주인이 있는 주차장은 누구나 도전할 수 있어요. 주인보다 **적은 수**로 빼면 주차장과 점수를 뺏어요. 수가 같으면 먼저 뺀 주인이 지켜요. 빼앗기면 다음에 들어왔을 때 알려 드려요.',
            '누군가 **최소 수**로 빼면 그 주차장은 **잠겨요.** 더는 뺏을 수 없고, 주인의 풀이를 다시보기로 볼 수 있어요.',
            '30곳 중 무작위 3곳은 숨겨진 **「히든 스테이지 : 헬모드」**예요. 받는 순간 화면이 붉게 바뀌며 드러나요. 최소 **30수 이상**으로 훨씬 어렵고, 차지하면 **3점**과 히든 스테이지 전용 아이콘을 받아요. 주인이 생기기 전에는 목록에 보통 주차장처럼 보이지 않아요.',
            '오늘의 새 주차장이 다 나가면 남의 주차장을 뺏을 수밖에 없어요. 랭킹은 **가진 주차장의 점수 합계**, 같으면 먼저 도달한 사람이 앞서요. 1위는 왕관을 받아요.',
            '주차장에는 힌트가 없어요. 로그인하지 않아도 풀 수는 있지만 기록은 남지 않아요.',
          ] },
          { type: 'callout', tone: 'note', title: '수는 서버가 다시 세요', text: '끝내면 끌었던 순서가 그대로 서버로 가고, 서버가 같은 판에서 처음부터 다시 움직여 수를 세요. 화면의 숫자가 아니라 이 결과로 뺏기가 정해져요.' },
        ],
      },
      {
        id: 'solo-challenge',
        onGamePage: true,
        title: '솔로 챌린지 — 최소수 클리어 모으기',
        blocks: [
          { type: 'list', items: [
            '로그인한 회원이 푸는 **번호가 붙은 고정 목록**이에요. 최소 **19수 이하** 주차장들이고, 챌린지 주차장으로 나간 적 없는 판만 모았어요.',
            '**주인도 뺏기도 없어요.** 원하는 판을 골라 몇 번이든 풀 수 있고, 판마다 내 **최고 기록(가장 적은 수)**만 남아요.',
            '그 판의 **최소 수로 풀면 최소수 클리어 1판**이에요. 목록에서 금색으로 바뀌어요. 최소 수보다 많게 풀면 파란색(클리어)이에요.',
            '**솔로 챌린지 랭킹**은 최소수 클리어 판 수로 매기고, 같으면 먼저 도달한 사람이 앞서요. 챌린지 점수 랭킹·왕관과는 따로예요.',
            '힌트와 풀이는 없어요. 끝내면 서버가 끌었던 순서를 다시 움직여 수를 세요. 로그인 없이 연습하려면 **솔로 모드**를 쓰세요.',
          ] },
        ],
      },
    ],
    faq: [
      { q: '한 칸씩 끌면 수가 더 많아지나요?', a: '네. 한 번 끌 때마다 1수라서, 같은 차를 한 칸씩 세 번 끌면 3수예요. 한 번에 세 칸 끌면 1수예요.' },
      { q: '되돌리기를 쓰면 기록에 불리한가요?', a: '아니요. 되돌린 수는 세지 않아요. 남은 수만 기록돼요.' },
      { q: '최소 수는 어떻게 알아요?', a: '판을 만들 때 컴퓨터가 가능한 모든 움직임을 따져 가장 짧은 풀이의 수를 계산해 둬요. 그 수보다 적게 풀 수는 없어요.' },
      { q: '주인과 같은 수로 빼면 어떻게 되나요?', a: '먼저 뺀 주인이 지켜요. 뺏으려면 한 수라도 적어야 해요.' },
      { q: '받아 둔 주차장을 30분 안에 못 풀면요?', a: '다른 사람에게 다시 풀려요. 30분이 지나 빼내도 차지할 수 없어요. 못 풀 것 같으면 「놓아주기」로 먼저 풀어 줄 수 있어요.' },
      { q: '잠긴 주차장은 다시 풀 수 없나요?', a: '풀 수는 있어요. 다만 이미 최소 수라 더는 뺏을 수 없어요. 주인의 풀이를 다시보기로 보며 배워 보세요.' },
      { q: '솔로 모드에는 힌트가 있나요?', a: '있어요. 솔로 모드에서는 다음 한 수를 보여 주는 힌트를 쓸 수 있어요. 힌트를 쓴 판은 별이 ★1로 기록돼요. 챌린지 주차장에는 힌트가 없어요.' },
      { q: '히든 스테이지는 어떻게 만나요?', a: '새로운 맵을 받을 때 무작위로 걸려요. 하루 30곳 중 3곳뿐이라, 남은 수는 「오늘 남은 새 주차장 18 · 히든 2」처럼 보여 드려요. 어느 주차장인지는 받는 순간에만 알 수 있어요.' },
    ],
    cta: { title: '내 주차장을 가져 볼까요?', body: '새로운 맵을 받아 첫 주인이 되거나, 남의 주차장을 적은 수로 뺏어 보세요. 로그인 없이 솔로 모드부터 바로.', button: '오늘의 주차장 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play Today’s Parking Lot — tips for the car parking puzzle in the fewest moves | PUZZLTHINK',
      description: 'How to play Today’s Parking Lot, the PUZZLTHINK original sliding car puzzle. The rules, reading the hypercar’s path backwards, why a long vehicle across the exit row must go all the way down, how to save moves, and how new lots, the 30-minute hold, stealing, locking and the Hidden Stage: Hell Mode work.',
      keywords: ['Today’s Parking Lot', 'parking puzzle', 'car parking puzzle', 'unblock the car', 'sliding block puzzle', 'traffic jam puzzle', 'fewest moves', 'PUZZLTHINK original'],
    },
    title: 'How to play Today’s Parking Lot',
    lead: 'Work backwards from the hypercar’s path and you see which car has to go where.',
    intro: [
      'Today’s Parking Lot is a PUZZLTHINK original sliding puzzle on a packed 6×6 neon lot: **drive the hypercar out through the light gate.** Cars only roll forward and back, never sideways. Push and pull the cars in the way until the hypercar’s path is clear.',
      'Solving is not all: **how many moves** you take matters. Every lot has an owner, and getting out in fewer moves than the owner steals the lot and its points. This guide covers the rules, how to open the exit row, and how to save moves.',
    ],
    gamePageTitle: 'Today’s Parking Lot — slide the cars and get the hypercar out',
    summary: 'Rules, reading the path backwards, long vehicles and pillars, saving moves, a 3-move example, new lots, stealing, locking and hidden stages.',
    sections: [
      {
        id: 'background',
        title: 'What kind of puzzle is it?',
        blocks: [
          { type: 'p', text: 'Sliding-block puzzles where you shuffle blocked cars out of the way are an old family, from wooden toys to paper puzzles. PUZZLTHINK’s Today’s Parking Lot is an original game that adds **owners, steals and points** to that family’s rules, on lots the computer builds fresh. For every lot it works out the **fewest possible moves** by trying every position, so you always know whether your solution is the shortest.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            'The lot is **6×6**. The **hypercar** sits in the third row from the top, and the **exit** is at the right end of that row.',
            'A car moves **only along its length**: a car lying across goes left and right, one standing up goes up and down. Nothing passes through another car or a **pillar**.',
            'There are 2-cell **sports cars and pickups**, 3-cell **haulers and transports**, and 1-cell **hover pods**. A hover pod glides only along the short rails drawn on either side of it; grab it and arrows show the way.',
            'Once the hypercar reaches the exit (the right two cells of the third row) it drives out and you are done.',
          ] },
          { type: 'h3', text: 'Counting moves and controls' },
          { type: 'list', items: [
            'Drag a car with your finger or mouse. It follows your hand and snaps to the nearest cell when you let go; drag into something and it bounces back.',
            '**One drag is one move**, whether the car goes one cell or four. Dragging the same car again is another move.',
            '**Undo** as often as you like; undone moves don’t count. **Restart** puts the count back to 0.',
            'On a keyboard, pick a car, then arrows move it one cell and Shift+arrow as far as it goes. Z or Backspace undoes.',
          ] },
          { type: 'table', head: ['Level', 'Fewest moves', 'Where', 'Feel'], rows: [
            ['Easy', '5–9', 'Solo mode', 'Only a few cars in the way'],
            ['Normal', '10–16', 'Solo mode', 'One car has to wait for another to move'],
            ['Hard', '17–25', 'Solo mode', 'Cars tangled in chains'],
            ['Challenge lot', '20–29', 'Challenge 1 pt', '27 of the 30 daily lots; long chains to untangle in order'],
            ['Hidden Stage: Hell Mode', '30+', 'Challenge 3 pt', '3 of the 30 daily lots; some cars go back and forth'],
          ], caption: 'Solo mode has Easy, Normal and Hard, no sign-in. The fewest moves earn ★3, a little over earns ★2, and any clear earns ★1.' },
        ],
      },
      {
        id: 'backward',
        onGamePage: true,
        level: 'beginner',
        title: 'Work backwards from the hypercar',
        lead: 'Before moving anything, look at the exit row.',
        blocks: [
          { type: 'p', text: 'Go along the cells in front of the hypercar and find **the car blocking each one**. Ask which way it has to move and **which car has to move first** to let it. Following that chain lines up the work backwards: start with the car at the end of the chain that can move right now.' },
          { type: 'cards', items: [
            { title: 'A standing long vehicle goes all the way down', body: 'If a 3-cell vehicle crosses the exit row, the only spot in six rows that clears that row is **the bottom (rows 4–6).** No position higher up does. So emptying the three cells below it comes first.' },
            { title: 'A standing car can go either way', body: 'A 2-cell car clears the exit row at the top (rows 1–2) or below it (rows 4–6). Pick the side that is less blocked and won’t block another car later.' },
            { title: 'No other car lies across the exit row', body: 'The hypercar’s row never holds another car lying across, so whatever blocks the exit row is always **a car standing up**. Those are the ones to watch.' },
            { title: 'Pillars never move', body: 'A pillar (grey square) stays put. A car next to one often has only one way to go, which makes it a clue.' },
          ] },
        ],
      },
      {
        id: 'fewest',
        onGamePage: true,
        level: 'intermediate',
        title: 'Saving moves',
        lead: 'Today’s Parking Lot is a contest of moves, and the same solution can cost more or less depending on how you drag.',
        blocks: [
          { type: 'cards', items: [
            { title: 'Push all the way at once', body: 'One cell and then another is 2 moves. If you know where a car is going, drag it **there in one go**: 1 move.' },
            { title: 'Spot the car you move twice', body: 'A solution that moves a car down and then back up usually has a shorter version. Check whether it can go **straight to its final spot** first.' },
            { title: 'Try another order', body: 'If you move B to free A, see whether B’s new spot also opens C’s way. A car that does two jobs in one move saves moves.' },
            { title: 'Undo freely', body: 'Undone moves don’t count, so try several paths and replay the shortest one at no cost. If everything jams, Restart takes you back to 0.' },
          ] },
          { type: 'callout', tone: 'tip', title: 'The fewest moves are always on screen', text: 'Every lot always shows its **fewest moves**. If your count is higher, a shorter path exists. Land between the owner’s count and the fewest, and the lot is yours.' },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: 'Worked example — a 3-move lot',
        lead: 'The lot from the title screen. Its fewest is 3 moves.',
        blocks: [
          { type: 'figure', node: fig(), caption: 'The hypercar is blocked by a standing 2-cell car just ahead of it and a standing long vehicle at the far right.' },
          { type: 'steps', items: steps([
            { title: 'Send the long vehicle all the way down', body: 'The vehicle at the far right is 3 cells long, so only the bottom clears the exit row. The three cells below are free: drag it **down three in one go.** 1 move.' },
            { title: 'The car goes up', body: 'Lower the standing car and the car lying below stops it before the exit row is clear, so move it **up one.** 2 moves.' },
            { title: 'Out goes the hypercar', body: 'The path is clear. Drag the hypercar **all the way in one go**; the light gate opens and it drives out. 3 moves, the fewest.' },
          ]) },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: 'Challenge — new lots, stealing, locking, hidden stages',
        blocks: [
          { type: 'list', items: [
            'Tap **Get a new lot** to get one of today’s lots nobody owns yet. Only **30 open each day** (Korean time), and every one needs **20 or more moves**; a regular lot (20–29) is worth **1 pt**.',
            'A lot you take is yours alone for **30 minutes**. Get out in time and you become its first **owner**; otherwise it is freed for others. You can hold one at a time.',
            'Anyone can challenge an owned lot. Get out in **fewer moves** than the owner to steal the lot and its points. On a tie, the earlier owner keeps it. If yours is stolen, you’ll be told next time you visit.',
            'When someone gets out in **the fewest moves**, the lot **locks**: no one can steal it, and the owner’s solution can be replayed.',
            'Three of the 30, at random, are a hidden **“Hidden Stage: Hell Mode”**. The screen turns red the moment you take one. They need **30 or more moves**, and owning one gives **3 pt** and the hidden stage’s own icon. Until it has an owner it doesn’t show in the list.',
            'Once today’s new lots are gone, stealing is the only way to gain. The ranking adds up the **points of the lots you hold**; on a tie, whoever got there first leads. #1 wears the crown.',
            'Lots have no hints. You can play without signing in, but nothing is recorded.',
          ] },
          { type: 'callout', tone: 'note', title: 'The server recounts', text: 'When you finish, the order of your drags goes to the server, which replays them on the same lot from the start and counts the moves. That count, not the number on screen, decides the steal.' },
        ],
      },
      {
        id: 'solo-challenge',
        onGamePage: true,
        title: 'Solo challenge — collect fewest-move clears',
        blocks: [
          { type: 'list', items: [
            'A **fixed, numbered list** for signed-in members: lots that need **19 moves or fewer**, none of which has ever been a challenge lot.',
            '**No owners and no stealing.** Pick any board, play it as often as you like; each board keeps only your **best (fewest) count**.',
            'Clear a board **in its fewest moves** and it counts: it turns gold in the list. A clear with more moves shows blue (cleared).',
            'The **solo challenge ranking** goes by how many boards you cleared in the fewest; on a tie, whoever got there first leads. It is separate from the points ranking and its crown.',
            'No hints, no solutions. When you finish, the server replays your drags to count the moves. To practise without signing in, use **solo mode**.',
          ] },
        ],
      },
    ],
    faq: [
      { q: 'Does dragging one cell at a time cost more?', a: 'Yes. Every drag is a move, so dragging a car one cell three times is 3 moves; one drag of three cells is 1.' },
      { q: 'Does undo hurt my record?', a: 'No. Undone moves are not counted; only the moves that stand are recorded.' },
      { q: 'How do you know the fewest moves?', a: 'When a lot is built, the computer tries every possible position and counts the shortest solution. Nobody can do better than that number.' },
      { q: 'What if I tie the owner?', a: 'The earlier owner keeps the lot. You need at least one move fewer to steal it.' },
      { q: 'What if I don’t solve a lot within 30 minutes?', a: 'It is freed for others, and getting out after that doesn’t win it. If you’re stuck, use “Let go” to free it yourself.' },
      { q: 'Can I play a locked lot?', a: 'Yes, but it is already at the fewest moves, so it can’t be stolen. Replay the owner’s solution and learn from it.' },
      { q: 'Are there hints in solo mode?', a: 'Yes. Solo mode has a hint that shows the next move; a board solved with a hint records ★1. Challenge lots have no hints.' },
      { q: 'How do I find a hidden stage?', a: 'It comes at random when you get a new lot. Only 3 of the 30 each day, so the lobby shows how many are left (“New lots left today: 18 · hidden 2”). Which lot it is, you only learn when you take it.' },
    ],
    cta: { title: 'Want a lot of your own?', body: 'Take a new lot and be its first owner, or steal someone’s in fewer moves. Try solo mode right away, no sign-in needed.', button: 'Play Today’s Parking Lot' },
  },
};

export default guide;
