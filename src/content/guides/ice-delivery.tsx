// 산타의 빙판 배달 guide. Rules follow src/lib/ice/engine.ts (slide until the edge, a tree, a house or broken ice; thin ice
// breaks once he leaves it; a push that changes nothing is not a push) and supabase/migrations/…_ice_delivery.sql
// (33 maps per KST day: 30 hard + 3 우주산타, the best score owns a map, first finished run only, points 1 / 3).
// The worked example is the tutorial's thin-ice lesson (src/components/iceDelivery/IceTutorial.tsx, fewest 4, 3 without it).
import type { GameGuide, GuideCard } from './types';
import { IcePicture } from '@/components/iceDelivery/IcePicture';
import type { Board } from '@/lib/ice/engine';

const THIN: Board = { w: 5, h: 5, cells: '..X.H' + '....T' + '.....' + 'H....' + '..T..', start: 1 };
const fig = (path: string, gid: string) => <IcePicture board={THIN} path={path} gid={gid} className="mx-auto block h-auto w-full max-w-[240px]" />;
const steps = (items: { title: string; body: string }[]): GuideCard[] => {
  const frames = [fig('L', 'g1'), fig('LD', 'g2'), fig('LDU', 'g3'), fig('LDUR', 'g4')];
  return items.map((item, i) => ({ ...item, figure: frames[i] }));
};

const guide: GameGuide = {
  game: 'iceDelivery',
  origin: { kind: 'original' },
  updated: '2026-12-25',
  related: ['parking', 'puzzleSnug', 'slitherlink', 'blockstack'],
  ko: {
    meta: {
      title: '산타의 빙판 배달 하는 법과 공략 — 미끄러지는 산타로 최소 밀기 배달 | PUZZLTHINK',
      description: 'PUZZLTHINK 크리스마스 오리지널 산타의 빙판 배달(얼음 미끄러지기 퍼즐) 하는 법과 공략. 한 번 밀면 멈출 때까지 미끄러지는 규칙, 멈출 자리 찾기, 금 간 얼음 순서, 점수(시간 + 초과 밀기 5초), 하루 33곳 배달길과 우주산타까지 정리했어요.',
      keywords: ['산타의 빙판 배달', '얼음 퍼즐', '미끄러지기 퍼즐', '빙판 퍼즐', '크리스마스 퍼즐 게임', '산타 게임', '아이스 슬라이딩 퍼즐', '우주산타', 'PUZZLTHINK 오리지널'],
    },
    title: '산타의 빙판 배달 하는 법과 공략',
    lead: '산타가 어디서 멈추는지만 읽으면, 길은 저절로 보여요.',
    intro: [
      '산타의 빙판 배달은 PUZZLTHINK가 크리스마스에 맞춰 만든 오리지널 퍼즐이에요. 꽁꽁 언 마을에서 **산타를 밀어 모든 집에 선물을 배달**해요. 한 번 밀면 산타는 무언가에 닿을 때까지 쭉 미끄러져요.',
      '배달만이 아니라 **얼마나 빨리, 몇 번 만에** 하느냐가 중요해요. 매일 열리는 33곳의 집마다 주인이 있고, 더 좋은 점수로 배달하면 집을 가져와요.',
    ],
    gamePageTitle: '산타의 빙판 배달 — 쭉 미끄러지는 산타로 모든 집에 선물 배달',
    summary: '규칙, 멈출 자리 찾기, 금 간 얼음의 순서, 4번 예제, 점수 계산, 하루 33곳 배달길과 우주산타.',
    sections: [
      {
        id: 'background',
        title: '어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '얼음 위에서 미끄러져 멈출 때까지 가는 **얼음 미끄러지기 퍼즐**은 오래된 갈래예요. 산타의 빙판 배달은 여기에 **여러 집 배달, 깨지는 얼음, 주인과 뺏기**를 더한 PUZZLTHINK 오리지널이고, 판은 컴퓨터가 새로 만들어요. 판마다 **가장 적은 밀기 횟수**를 모든 경우를 따져 계산해 두기 때문에 그 수가 목표로 보여요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '판 어디서든 **밀고 싶은 쪽으로 쓸어요.** 키보드는 방향키나 WASD예요.',
            '산타는 **판의 끝, 나무, 집, 깨진 얼음**에 닿을 때까지 멈추지 않아요. 나무나 집에 닿으면 그 바로 앞 칸에 서요.',
            '**집에 부딪히면 선물이 들어가고** 창문에 불이 켜져요. 이미 받은 집은 그냥 벽이에요. 모든 집에 배달하면 끝이에요.',
            '**금 간 얼음**은 산타가 지나가거나 그 위에서 떠나는 순간 깨져서 물이 돼요. 그다음부터는 나무처럼 산타를 막아요.',
            '아무것도 바뀌지 않는 밀기(바로 앞이 막힌 쪽)는 세지 않아요. **되돌리기**는 공짜고 몇 번이든 돼요.',
          ] },
          { type: 'table', head: ['난이도', '판', '집', '목표'], rows: [
            ['쉬움', '6×7', '2', '4~6번'],
            ['보통', '7×8', '3', '7~10번'],
            ['어려움', '8×9', '4 + 금 간 얼음', '11~19번'],
            ['우주산타', '은하 판', '5 + 별다리', '20번 이상'],
          ], caption: '연습은 로그인 없이 네 난이도를 끝없이 풀어요. 챌린지는 어려움 30곳과 우주산타 3곳이 하루마다 열려요.' },
        ],
      },
      {
        id: 'stops',
        onGamePage: true,
        level: 'beginner',
        title: '멈출 자리부터 찾아요',
        lead: '산타를 어디로 보내고 싶은지가 아니라, 어디서 멈출 수 있는지를 먼저 보세요.',
        blocks: [
          { type: 'cards', items: [
            { title: '집 바로 옆 줄을 봐요', body: '집에 선물을 넣으려면 집과 **같은 줄이나 같은 칸**에 서서 집 쪽으로 밀어야 해요. 그 줄 어딘가에 멈출 수 있는 자리가 있는지부터 찾아요.' },
            { title: '나무는 정류장이에요', body: '나무 바로 앞 칸은 산타가 설 수 있는 자리예요. 판의 끝도 마찬가지예요. 멈출 자리를 이어서 길을 만들어요.' },
            { title: '배달한 집도 벽이 돼요', body: '선물을 받은 집은 그 자리에 남아 산타를 막아요. 한 집을 먼저 배달하면 다음 집으로 가는 정류장이 생기기도 해요.' },
            { title: '거꾸로 생각해요', body: '마지막 집에 넣는 밀기부터 거꾸로 따라가면, 그 전에 어디 서 있어야 하는지가 보여요.' },
          ] },
        ],
      },
      {
        id: 'thin',
        onGamePage: true,
        level: 'intermediate',
        title: '금 간 얼음은 순서가 전부예요',
        lead: '깨진 얼음은 길을 막지만, 새 정류장이 되기도 해요.',
        blocks: [
          { type: 'cards', items: [
            { title: '돌아올 길이면 나중에', body: '금 간 얼음을 건넌 뒤 같은 길로 돌아와야 한다면, 그 얼음은 **마지막에** 건너요. 먼저 건너면 길이 막혀요.' },
            { title: '깨진 물은 멈춤 자리', body: '물이 된 칸 바로 앞은 산타가 설 수 있는 자리예요. 일부러 깨서 정류장을 만드는 풀이도 있어요.' },
            { title: '그 위에서 멈춰도 깨져요', body: '금 간 얼음 위에 멈췄다면, 다음에 떠나는 순간 깨져요. 떠나는 방향을 잘 골라요.' },
            { title: '없었다면 더 짧았을 판', body: '챌린지의 금 간 얼음은 모두 의미가 있어요. 얼음이 없었다면 더 적게 밀어도 됐을 판만 골랐어요.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: '예제 따라 풀기 — 4번 배달',
        lead: '튜토리얼의 마지막 판이에요. 오른쪽 집으로 바로 가면 금 간 얼음이 깨져 왼쪽 집에 못 가요.',
        blocks: [
          { type: 'figure', node: fig('', 'g0'), caption: '산타 오른쪽에 금 간 얼음, 그 너머에 집이 하나. 왼쪽 아래에도 집이 있어요.' },
          { type: 'steps', items: steps([
            { title: '왼쪽 끝으로', body: '먼저 **왼쪽**으로 밀어 판의 끝에 붙어요. 1번.' },
            { title: '아래 집에 배달', body: '**아래**로 밀면 넷째 줄의 집에 부딪혀 선물이 들어가요. 2번.' },
            { title: '다시 위로', body: '**위**로 밀어 첫째 줄로 돌아와요. 3번.' },
            { title: '얼음을 건너 마지막 집', body: '이제 **오른쪽**으로 밀어요. 금 간 얼음을 건너 집에 부딪혀요. 얼음은 깨지지만 더 돌아올 필요가 없어요. 4번, 목표대로예요.' },
          ]) },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: '챌린지 — 하루 33곳 배달길',
        blocks: [
          { type: 'list', items: [
            '한국 시간으로 매일 **33곳**이 산타의 배달길로 열려요. 어려움 30곳(1점)과, 길이 밤하늘로 올라가는 **우주산타** 3곳(3점, 목표 20번 이상)이에요. 모두에게 같은 판이에요.',
            '집을 열면 **서버가 시계를 켜요.** 나갔다 와도 시계는 계속 흐르고, 다시 열면 이어서 해요.',
            '**점수 = 시간 + 목표보다 더 민 횟수마다 5초.** 낮을수록 좋아요. 되돌리기와 처음부터는 공짜예요.',
            '가장 낮은 점수가 그 집의 **주인**이에요. 더 낮은 점수로 배달하면 집을 가져와요. 내 기록은 **처음 끝낸 한 판**뿐이고, 그다음은 재미로만 다시 할 수 있어요.',
            '오늘의 순위는 **가진 집의 점수 합계**예요. 같으면 먼저 차지한 사람이 앞서요. 지난 날의 배달길도 계속 열려 있지만 순위는 그날 자정에 끝나요.',
            '12월 31일까지 챌린지 집을 하나라도 배달하면 「빙판 배달부」, 하루 순위가 마감될 때 1등이면 「산타의 1등」 아이콘을 받아요. 둘 다 영구 보유예요.',
          ] },
          { type: 'callout', tone: 'note', title: '밀기는 서버가 다시 밀어요', text: '끝내면 민 순서가 서버로 가고, 서버가 같은 판에서 처음부터 다시 밀어 횟수와 배달을 확인해요. 시간도 서버의 시계로 재요.' },
        ],
      },
    ],
    faq: [
      { q: '되돌리기를 쓰면 점수에 불리한가요?', a: '아니요. 되돌린 밀기는 세지 않아요. 흐르는 시간만 점수에 들어가요.' },
      { q: '목표는 어떻게 정해져요?', a: '판을 만들 때 컴퓨터가 가능한 모든 밀기를 따져 가장 적은 횟수를 계산해 둬요. 그보다 적게 배달할 수는 없어요.' },
      { q: '배달하던 집을 닫으면요?', a: '시계는 계속 흘러요. 다시 열면 산타가 처음 자리에서 다시 시작하고, 시간은 이어서 재요.' },
      { q: '자정을 넘겨 끝내면요?', a: '자정 직후 잠깐의 여유 시간 안에 끝내면 그날 순위에 들어가요. 그 뒤에는 지난 날의 기록으로만 남아요.' },
      { q: '음악은 어디서 왔나요?', a: '배달길 테마와 우주산타의 밤 버전 모두 Google Gemini로 만든 AI 음악이에요.' },
    ],
    cta: { title: '오늘의 배달길로 가 볼까요?', body: '첫 주인이 되거나, 더 빠른 배달로 남의 집을 가져와 보세요. 로그인 없이 연습부터 바로.', button: '산타의 빙판 배달 하러 가기' },
  },
  en: {
    meta: {
      title: "How to play Santa's Ice Delivery — sliding ice puzzle tips in the fewest pushes | PUZZLTHINK",
      description: "How to play Santa's Ice Delivery, the PUZZLTHINK Christmas original ice-sliding puzzle. Santa slides until something stops him: finding stops, crossing cracked ice in the right order, the score (time + 5 s per extra push), the 33-house daily route and Space Santa.",
      keywords: ["Santa's Ice Delivery", 'ice sliding puzzle', 'sliding puzzle', 'Christmas puzzle game', 'Santa game', 'ice puzzle', 'Space Santa', 'PUZZLTHINK original'],
    },
    title: "How to play Santa's Ice Delivery",
    lead: 'Read where Santa will stop, and the way shows itself.',
    intro: [
      "Santa's Ice Delivery is a PUZZLTHINK original made for Christmas. In a frozen village, **push Santa to deliver a present to every house**. One push and he slides all the way, until something stops him.",
      'Delivering is not all: **how fast and in how few pushes** matters. Each of the 33 houses that open every day has an owner, and a better score takes the house.',
    ],
    gamePageTitle: "Santa's Ice Delivery — slide Santa to every house",
    summary: 'Rules, finding stops, the order of cracked ice, a 4-push example, the score, the 33-house daily route and Space Santa.',
    sections: [
      {
        id: 'background',
        title: 'What kind of puzzle is it?',
        blocks: [
          { type: 'p', text: "**Ice-sliding puzzles**, where you glide until you hit something, are an old genre. Santa's Ice Delivery adds **several houses, breaking ice, owners and steals**, and the computer builds every board. Each board's **fewest pushes** is worked out by trying every possibility, and shown as its target." },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            '**Swipe anywhere on the board** toward where he should go. Keyboard: arrow keys or WASD.',
            'Santa does not stop until he meets **the edge, a tree, a house or broken ice**. At a tree or house he stops on the cell just before it.',
            '**Bump a house and its present drops in**; its windows light up. A house that already has its present is just a wall. Deliver to every house to finish.',
            '**Cracked ice** breaks into water the moment Santa crosses it or leaves it. From then on it stops him like a tree.',
            'A push that changes nothing is not counted. **Undo** is free and unlimited.',
          ] },
          { type: 'table', head: ['Level', 'Board', 'Houses', 'Target'], rows: [
            ['Easy', '6×7', '2', '4–6'],
            ['Normal', '7×8', '3', '7–10'],
            ['Hard', '8×9', '4 + cracked ice', '11–19'],
            ['Space Santa', 'galaxy', '5 + star bridges', '20+'],
          ], caption: 'Practice serves endless boards at four levels without sign-in. The challenge opens 30 hard houses and 3 Space Santa houses every day.' },
        ],
      },
      {
        id: 'stops',
        onGamePage: true,
        level: 'beginner',
        title: 'Find the stops first',
        lead: 'Look for where he can stop, not where you would like him to be.',
        blocks: [
          { type: 'cards', items: [
            { title: 'Look along the house', body: 'To deliver, Santa must stand **in the same row or column** as the house and push toward it. First find a place in that line where he can stop.' },
            { title: 'Trees are bus stops', body: 'The cell just before a tree is a place he can stand. So is the edge. Chain the stops into a route.' },
            { title: 'Delivered houses are walls too', body: 'A house that got its present stays and stops him. Delivering one first can make a stop for the next.' },
            { title: 'Think backwards', body: 'Start from the push that delivers the last house and work back: you see where he must stand before it.' },
          ] },
        ],
      },
      {
        id: 'thin',
        onGamePage: true,
        level: 'intermediate',
        title: 'Cracked ice is all about order',
        lead: 'Broken ice blocks the way, but it can also be a new stop.',
        blocks: [
          { type: 'cards', items: [
            { title: 'Need the way back? Cross it last', body: 'If you have to come back the way you went, cross the cracked ice **last**. Cross it early and the way is shut.' },
            { title: 'Water is a stop', body: 'The cell before broken ice is somewhere he can stand. Some solutions break ice on purpose to make a stop.' },
            { title: 'Stopping on it counts', body: 'If he stops on cracked ice, it breaks as soon as he leaves. Choose that direction with care.' },
            { title: 'It always matters', body: 'Cracked ice in the challenge is never decoration: without it, every one of those boards would take fewer pushes.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: 'Worked example — four pushes',
        lead: "The tutorial's last board. Go right first and the cracked ice breaks, so he can't reach the house on the left.",
        blocks: [
          { type: 'figure', node: fig('', 'h0'), caption: 'Cracked ice to Santa’s right with a house beyond it, and another house down on the left.' },
          { type: 'steps', items: steps([
            { title: 'To the left edge', body: 'Push **left** first, to the edge. 1 push.' },
            { title: 'Deliver below', body: 'Push **down**: he bumps the house in the fourth row and the present drops in. 2 pushes.' },
            { title: 'Back up', body: 'Push **up** to the top row again. 3 pushes.' },
            { title: 'Over the ice to the last house', body: 'Now push **right**: across the cracked ice into the house. The ice breaks, but there is no need to come back. 4 pushes, on target.' },
          ]) },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: "Challenge — the day's 33-house route",
        blocks: [
          { type: 'list', items: [
            "Every KST day, **33 houses** open along Santa's route: 30 hard ones (1 point) and 3 **Space Santa** houses where the road climbs into the night sky (3 points, target 20+). Everyone gets the same boards.",
            '**The server starts the clock** when you open a house. It keeps running if you leave; open it again to carry on.',
            '**Score = time + 5 s for each push over the target.** Lower is better. Undo and restart are free.',
            'The lowest score **owns** the house, and a lower one takes it. Your record is your **first finished run** only; after that you can replay it just for fun.',
            "Today's ranking adds up **the points of the houses you own**; ties go to whoever took theirs first. Past routes stay open, but their ranking ended at that day's midnight.",
            'Until Dec 31, deliver any challenge house for the Ice Courier icon, and be No.1 when a day closes for Santa’s No.1. Both are yours for good.',
          ] },
          { type: 'callout', tone: 'note', title: 'The server pushes again', text: 'When you finish, your pushes go to the server, which replays them on the same board from the start to check the count and the deliveries. The time comes from its own clock.' },
        ],
      },
    ],
    faq: [
      { q: 'Does undo hurt my score?', a: 'No. Undone pushes are not counted; only the time that passes is.' },
      { q: 'How is the target set?', a: 'When a board is built, the computer tries every possible push and counts the fewest. Nobody can deliver in fewer.' },
      { q: 'What if I close a house mid-delivery?', a: 'The clock keeps running. Open it again and Santa starts from the beginning while the time carries on.' },
      { q: 'What if I finish after midnight?', a: "Finishing within a short grace after midnight still counts for that day's ranking. After that it stays as a past-day record only." },
      { q: 'Where is the music from?', a: 'Both the route theme and the Space Santa night version are AI-generated with Google Gemini.' },
    ],
    cta: { title: "Ready for today's route?", body: "Be a house's first owner, or take someone's with a faster delivery. Practice right away, no sign-in.", button: "Play Santa's Ice Delivery" },
  },
};

export default guide;
