// Paint it guide. Rules follow src/lib/paint/engine.ts (slide until a wall; every cell crossed takes the brush's colour; a
// push that does not move is not a push; a colour star changes the brush) and supabase/migrations/20280101014500_paint_it.sql
// (33 maps per KST day: 30 hard + 3 은하, the best score owns a map, first finished run only, points 1 / 3).
// The worked example is the tutorial's one-way lesson (src/lib/paint/lessons.ts, fewest 5).
import type { GameGuide, GuideCard } from './types';
import { PaintPicture } from '@/components/paintIt/PaintPicture';
import { LESSONS } from '@/lib/paint/lessons';

const lesson = (key: string) => LESSONS.find((l) => l.key === key)!.board;
const ONE_WAY = lesson('trap'), STAR = lesson('star');
const fig = (path: string, gid: string) => <PaintPicture board={ONE_WAY} path={path} gid={gid} tone={2} className="mx-auto block h-auto w-full max-w-[220px]" />;
const star = (path: string, gid: string) => <PaintPicture board={STAR} path={path} gid={gid} tone={1} className="mx-auto block h-auto w-full max-w-[240px]" />;
const steps = (items: { title: string; body: string }[]): GuideCard[] => {
  const frames = ['R', 'RU', 'RUL', 'RULD', 'RULDR'].map((p, i) => fig(p, `pg${i + 1}`));
  return items.map((item, i) => ({ ...item, figure: frames[i] }));
};

const guide: GameGuide = {
  game: 'paintIt',
  origin: { kind: 'original' },
  updated: '2027-01-01',
  related: ['parking', 'puzzleSnug', 'onestroke', 'colorlink'],
  ko: {
    meta: {
      title: 'Paint it 하는 법과 공략 — 은하 색칠 퍼즐을 가장 적게 밀어 칠하기 | PUZZLTHINK',
      description: 'PUZZLTHINK 오리지널 색칠 퍼즐 Paint it 하는 법과 공략. 한 번 밀면 벽까지 미끄러지며 지나간 칸이 모두 칠해지는 규칙, 못 돌아오는 길 알아보기, 두 색 은하 판, 점수(시간 + 초과 밀기 5초), 하루 33개의 별까지 정리했어요.',
      keywords: ['Paint it', '페인트잇', '색칠 퍼즐', '은하 색칠 퍼즐', '칸 칠하기 퍼즐', '미끄러지기 퍼즐', '색칠 퍼즐 공략', 'PUZZLTHINK 오리지널'],
    },
    title: 'Paint it 하는 법과 공략',
    lead: '어디를 칠할지보다 어디에 멈출지를 먼저 보면, 빈 칸이 남지 않아요.',
    intro: [
      'Paint it은 PUZZLTHINK가 만든 오리지널 색칠 퍼즐이에요. 은하를 칠하는 바둑알 화가를 밀면 **벽에 닿을 때까지 쭉 미끄러지고, 지나간 칸이 모두 물들어요.** 빈 칸을 전부 칠하면 판 전체가 은하로 피어나요.',
      '그냥 칠하기만 하면 되는 게 아니라 **얼마나 빨리, 몇 번 만에** 칠하느냐가 중요해요. 매일 열리는 33개의 별마다 주인이 있고, 더 좋은 점수로 칠하면 별을 가져와요.',
    ],
    gamePageTitle: 'Paint it — 쭉 미끄러지며 칠하는 은하 색칠 퍼즐',
    summary: '규칙, 멈출 자리 읽기, 못 돌아오는 길, 5번 예제, 두 색 은하 판, 점수 계산, 하루 33개의 별.',
    sections: [
      {
        id: 'background',
        title: '어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '미끄러지며 지나간 칸을 칠하는 **색칠 퍼즐**은 규칙이 한 줄인데도 순서를 따져야 해서 오래 사랑받는 갈래예요. Paint it은 여기에 **두 색이 겹치는 은하 판, 별의 주인과 뺏기**를 더했고, 판은 모두 컴퓨터가 새로 만들어요. 판마다 가능한 모든 밀기를 따져 **가장 적은 횟수**를 계산해 두기 때문에, 그 수가 목표로 보여요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '판 어디서든 **밀고 싶은 쪽으로 쓸어요.** 키보드는 방향키나 WASD예요. 미끄러지는 중에 다음 방향을 미리 밀어 둘 수 있어요.',
            '화가는 **벽이나 판의 끝**에 닿을 때까지 멈추지 않아요. 지나간 칸은 모두 칠해져요.',
            '칠한 칸은 **몇 번이든 다시 지나가도** 괜찮아요. 남은 칸이 0이 되면 끝이에요.',
            '바로 앞이 막혀 움직이지 않은 밀기는 세지 않아요. **되돌리기와 처음부터는 공짜**예요.',
            '남은 칸에 갈 길이 사라지면 화면이 알려 줘요. 그때 되돌리면 돼요.',
          ] },
          { type: 'table', head: ['난이도', '판', '색', '목표'], rows: [
            ['쉬움', '6×7', '한 가지', '6~9번'],
            ['보통', '7×8', '한 가지', '10~14번'],
            ['어려움', '8×9까지', '한 가지 + 못 돌아오는 길', '12~20번'],
            ['은하', '8×8까지', '두 가지 + 색별', '15번 이상'],
          ], caption: '연습은 로그인 없이 네 난이도를 끝없이 풀어요. 챌린지는 어려움 30개와 은하 3개가 하루마다 열려요.' },
        ],
      },
      {
        id: 'stops',
        onGamePage: true,
        level: 'beginner',
        title: '멈출 자리부터 읽어요',
        lead: '어느 칸을 칠하고 싶은지보다, 그 칸을 지나는 줄에 설 수 있는지를 먼저 보세요.',
        blocks: [
          { type: 'cards', items: [
            { title: '줄에 들어갈 문을 찾아요', body: '칸을 칠하려면 그 칸이 있는 줄을 지나가야 해요. 그 줄의 끝에 **멈춰 설 수 있는 자리**가 있는지부터 찾아요.' },
            { title: '외진 칸이 길을 정해요', body: '들어가는 길이 하나뿐인 칸부터 봐요. 그 길이 정해지면 앞뒤 순서도 함께 정해져요.' },
            { title: '벽 하나가 정류장이에요', body: '벽 바로 앞 칸은 화가가 설 수 있는 자리예요. 가운데 놓인 벽 하나가 새 방향으로 꺾을 기회예요.' },
            { title: '마지막 칸에서 거꾸로', body: '맨 끝에 칠할 줄을 하나 정하고, 그 줄에 들어서려면 어디 있어야 하는지를 거꾸로 따라가요.' },
          ] },
        ],
      },
      {
        id: 'one-way',
        onGamePage: true,
        level: 'intermediate',
        title: '못 돌아오는 길을 알아봐요',
        lead: '어려움 판의 함정은 대부분 이거예요. 들어갈 수는 있는데 나올 수가 없어요.',
        blocks: [
          { type: 'cards', items: [
            { title: '떠나기 전에 둘러봐요', body: '한쪽 구역을 떠나기 전에 **그쪽 빈 칸이 다 칠해졌는지** 봐요. 다시 설 수 없는 자리라면 지금이 마지막이에요.' },
            { title: '돌아올 자리를 찾아요', body: '저쪽으로 밀었을 때, 지금 이 자리에 다시 멈출 방법이 있나요? 없다면 그 밀기는 뒤로 미뤄요.' },
            { title: '빙빙 도는 칸은 끝이에요', body: '어디로 밀어도 같은 칸 몇 개만 오간다면 갇힌 거예요. 그 안의 칸은 **맨 마지막**에 칠해요.' },
            { title: '막히면 몇 번만 되돌려요', body: '처음부터 다시 할 필요는 없어요. 갈림길이 있던 자리까지만 되돌려도 충분해요.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: '예제 따라 풀기 — 5번 색칠',
        lead: '위나 아래로 먼저 가면 가운데 칸을 칠할 길이 사라져요. 처음 자리에 다시 멈출 수 없거든요.',
        blocks: [
          { type: 'figure', node: fig('', 'pg0'), caption: '화가는 왼쪽 셋째 줄에 있어요. 위아래로 길게 뚫린 왼쪽 줄에는 셋째 줄에서 멈출 벽이 없어요.' },
          { type: 'steps', items: steps([
            { title: '가운데 줄 먼저', body: '지금만 지날 수 있는 셋째 줄이에요. **오른쪽**으로 밀어 벽까지 칠해요. 1번.' },
            { title: '위로', body: '**위**로 밀어 맨 윗줄까지 올라가요. 2번.' },
            { title: '윗줄 칠하기', body: '**왼쪽**으로 밀면 윗줄이 모두 물들어요. 3번.' },
            { title: '왼쪽 줄 내려가기', body: '**아래**로 밀면 막는 벽이 없어 맨 아래까지 내려가요. 4번.' },
            { title: '아랫줄로 마무리', body: '**오른쪽**으로 밀어 마지막 칸까지 칠해요. 5번, 목표대로예요.' },
          ]) },
        ],
      },
      {
        id: 'galaxy',
        onGamePage: true,
        level: 'advanced',
        title: '은하 판 — 두 가지 색이 겹쳐요',
        lead: '칸마다 바라는 색이 기호로 보여요. 동그라미와 마름모, 색이 달라도 모양으로 알 수 있어요.',
        blocks: [
          { type: 'figure', node: star('RU', 'pgs'), caption: '마름모 색별을 지나 붓이 바뀐 모습이에요. 기호가 남은 칸은 아직 바라는 색이 아니에요.' },
          { type: 'cards', items: [
            { title: '색별을 지나면 붓이 바뀌어요', body: '멈추지 않고 **지나가기만 해도** 바뀌어요. 그 칸부터 새 색으로 칠해져요.' },
            { title: '마지막 색이 남아요', body: '이미 칠한 칸도 다른 색으로 지나가면 덮여요. 바라는 색을 덮었다면 다시 칠해야 해요.' },
            { title: '겹치는 칸을 먼저 봐요', body: '두 색 길이 만나는 칸에서는 **바라는 색의 길이 나중**이어야 해요. 여기서 순서가 정해져요.' },
            { title: '같은 색은 몰아서', body: '붓을 바꿀 때마다 길이 길어져요. 한 색으로 칠할 수 있는 줄을 묶으면 밀기가 줄어요.' },
          ] },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: '챌린지 — 하루 33개의 별',
        blocks: [
          { type: 'list', items: [
            '한국 시간으로 매일 **33개의 별**이 별길을 따라 열려요. 어려움 30개(1점)와 **은하** 3개(3점)예요. 모두에게 같은 판이에요.',
            '별을 열면 **서버가 시계를 켜요.** 나갔다 와도 시계는 계속 흐르고, 다시 열면 이어서 해요.',
            '**점수 = 시간 + 목표보다 더 민 횟수마다 5초.** 낮을수록 좋아요.',
            '가장 낮은 점수가 그 별의 **주인**이에요. 더 낮은 점수로 칠하면 별을 가져와요. 내 기록은 **처음 끝낸 한 판**뿐이고, 그다음은 재미로만 다시 할 수 있어요.',
            '오늘의 순위는 **가진 별의 점수 합계**예요. 같으면 먼저 차지한 사람이 앞서요. 지난 날의 별길도 계속 열려 있지만 순위는 그날 자정에 끝나요.',
            '챌린지 별을 하나라도 칠하면 「은하 화가」, 하루 순위가 마감될 때 1등이면 「은하의 1등」 아이콘을 받아요. 둘 다 영구 보유예요.',
          ] },
          { type: 'callout', tone: 'note', title: '밀기는 서버가 다시 밀어요', text: '끝내면 민 순서가 서버로 가고, 서버가 같은 판에서 처음부터 다시 밀어 횟수와 색칠을 확인해요. 시간도 서버의 시계로 재요.' },
        ],
      },
    ],
    faq: [
      { q: '되돌리기를 쓰면 점수에 불리한가요?', a: '아니요. 되돌린 밀기는 세지 않아요. 흐르는 시간만 점수에 들어가요.' },
      { q: '목표는 어떻게 정해져요?', a: '판을 만들 때 컴퓨터가 가능한 모든 밀기를 따져 가장 적은 횟수를 계산해 둬요. 그보다 적게 칠할 수는 없어요.' },
      { q: '색을 구별하기 어려워도 은하 판을 풀 수 있나요?', a: '네. 두 색은 밝기뿐 아니라 동그라미와 마름모 기호, 칠한 결이 달라서 색을 몰라도 풀 수 있어요.' },
      { q: '칠하던 별을 닫으면요?', a: '시계는 계속 흘러요. 다시 열면 화가가 처음 자리에서 다시 시작하고, 시간은 이어서 재요.' },
      { q: '자정을 넘겨 끝내면요?', a: '자정 직후 잠깐의 여유 시간 안에 끝내면 그날 순위에 들어가요. 그 뒤에는 지난 날의 기록으로만 남아요.' },
      { q: '산타의 빙판 배달은 어디로 갔나요?', a: '12월 31일로 배달을 마쳤고, 그 자리에 Paint it이 들어왔어요. 산타 게임의 기록과 아이콘, 모은 퍼즐피스는 그대로 남아 있어요.' },
    ],
    cta: { title: '오늘의 별길로 가 볼까요?', body: '첫 주인이 되거나, 더 빠른 붓으로 남의 별을 가져와 보세요. 로그인 없이 연습부터 바로.', button: 'Paint it 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play Paint it — paint puzzle tips to color every cell in the fewest pushes | PUZZLTHINK',
      description: 'How to play Paint it, the PUZZLTHINK original galaxy paint puzzle. Slide until a wall stops you and paint every cell on the way: finding stops, spotting one-way lanes, two-color Galaxy boards, the score (time + 5 s per extra push) and the 33 daily stars.',
      keywords: ['Paint it', 'paint puzzle', 'color puzzle', 'paint every cell', 'sliding puzzle', 'paint puzzle tips', 'galaxy puzzle', 'PUZZLTHINK original'],
    },
    title: 'How to play Paint it',
    lead: 'Look for where you will stop, not just what you want to paint, and no cell gets left behind.',
    intro: [
      'Paint it is a paint puzzle made by PUZZLTHINK. Push the painter, a go stone who colors galaxies, and they **slide until a wall stops them, painting every cell on the way**. Paint all the bare cells and the whole board blooms into a galaxy.',
      'Finishing is only half of it: **how fast and in how few pushes** matters. Each of the 33 stars that open every day has an owner, and a better score takes the star.',
    ],
    gamePageTitle: 'Paint it — a galaxy paint puzzle',
    summary: 'Rules, reading the stops, one-way lanes, a 5-push example, two-color Galaxy boards, the score and the 33 daily stars.',
    sections: [
      {
        id: 'background',
        title: 'What kind of puzzle is it?',
        blocks: [
          { type: 'p', text: "**Paint puzzles**, where you slide and color whatever you cross, have a one-line rule and still make you plan the order. Paint it adds **Galaxy boards with two overlapping colors, star owners and steals**, and a computer builds every board. Each board's **fewest pushes** is worked out by trying every possibility, and that number is the target you see." },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            '**Swipe anywhere on the board** toward where you want to go. Keyboard: arrow keys or WASD. You can queue the next push while still sliding.',
            'The painter does not stop until they meet **a wall or the edge**. Every cell they cross is painted.',
            'You can cross painted cells **as often as you like**. When no bare cell is left, you are done.',
            'A push that does not move you is not counted. **Undo and restart are free.**',
            'If a bare cell can no longer be reached, the screen tells you. Undo from there.',
          ] },
          { type: 'table', head: ['Level', 'Board', 'Colors', 'Target'], rows: [
            ['Easy', '6×7', 'One', '6–9'],
            ['Normal', '7×8', 'One', '10–14'],
            ['Hard', 'up to 8×9', 'One + one-way lanes', '12–20'],
            ['Galaxy', 'up to 8×8', 'Two + color stars', '15 or more'],
          ], caption: 'Practice has all four levels without end and needs no sign-in. The challenge opens 30 Hard and 3 Galaxy stars a day.' },
        ],
      },
      {
        id: 'stops',
        onGamePage: true,
        level: 'beginner',
        title: 'Read the stops first',
        lead: 'Before asking which cell to paint, ask whether you can stand in the lane that crosses it.',
        blocks: [
          { type: 'cards', items: [
            { title: 'Find the way into a lane', body: 'To paint a cell you have to slide along its row or column. Look for **a place to stop** at one end of it.' },
            { title: 'Corners decide the route', body: 'Start from cells with only one way in. Once that way is fixed, what comes before and after is often fixed too.' },
            { title: 'A wall is a bus stop', body: 'The cell just before a wall is somewhere you can stand. A lone wall in the middle is your chance to turn.' },
            { title: 'Work back from the last lane', body: 'Choose a lane to finish with, then trace back to where you must be standing to enter it.' },
          ] },
        ],
      },
      {
        id: 'one-way',
        onGamePage: true,
        level: 'intermediate',
        title: 'Spot the one-way lanes',
        lead: 'This is the usual trap on Hard boards: you can get in, but you cannot get back out.',
        blocks: [
          { type: 'cards', items: [
            { title: 'Look around before you leave', body: 'Before leaving an area, check that **its bare cells are all painted**. If you can never stand there again, this is your last chance.' },
            { title: 'Is there a way back?', body: 'After that push, could you ever stop on this cell again? If not, save the push for later.' },
            { title: 'Going round in circles', body: 'If every push just moves you between the same few cells, you are shut in. Paint such a loop **last**.' },
            { title: 'Undo only a few pushes', body: 'No need to restart. Going back to the last fork is usually enough.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: 'Worked example — five pushes',
        lead: 'Go up or down first and the middle cell is lost: you can never stop on the starting cell again.',
        blocks: [
          { type: 'figure', node: fig('', 'pge0'), caption: 'The painter starts on the left of the third row. The left column is open from top to bottom, so no wall stops you on that row.' },
          { type: 'steps', items: steps([
            { title: 'The middle row first', body: 'You can only cross the third row now. Push **right** and paint up to the wall. 1 push.' },
            { title: 'Up', body: 'Push **up** to the top row. 2 pushes.' },
            { title: 'Paint the top row', body: 'Push **left** and the whole top row takes the color. 3 pushes.' },
            { title: 'Down the left column', body: 'Push **down**: nothing stops you until the bottom. 4 pushes.' },
            { title: 'Finish along the bottom', body: 'Push **right** to the last cell. 5 pushes, on target.' },
          ]) },
        ],
      },
      {
        id: 'galaxy',
        onGamePage: true,
        level: 'advanced',
        title: 'Galaxy boards — two colors overlap',
        lead: 'Each cell shows the color it wants as a sign. Circle or diamond: the shape tells you even if the colors look alike.',
        blocks: [
          { type: 'figure', node: star('RU', 'pges'), caption: 'After passing the diamond star the brush has changed. Cells still showing a sign do not have the color they want yet.' },
          { type: 'cards', items: [
            { title: 'Color stars change your brush', body: 'Just **passing over** one is enough. From that cell on, you paint in the new color.' },
            { title: 'The last color stays', body: 'Crossing a painted cell with another color covers it. Cover a color it wanted and you will have to come back.' },
            { title: 'Check the crossings first', body: 'Where two routes cross, **the color the cell wants must come second**. That settles the order.' },
            { title: 'Group the same color', body: 'Every brush change costs distance. Paint lanes of one color together to save pushes.' },
          ] },
        ],
      },
      {
        id: 'daily',
        onGamePage: true,
        title: 'Challenge — 33 stars a day',
        blocks: [
          { type: 'list', items: [
            'Every KST day, **33 stars** open along the star road: 30 Hard (1 point) and 3 **Galaxy** (3 points). Everyone gets the same boards.',
            '**The server starts the clock** when you open a star. It keeps running if you leave; open it again to carry on.',
            '**Score = time + 5 s for each push over the target.** Lower is better.',
            'The lowest score **owns** the star, and a lower one takes it. Your record is your **first finished run** only; after that you can replay it just for fun.',
            "Today's ranking adds up **the points of the stars you own**; ties go to whoever took theirs first. Past roads stay open, but their ranking ended at that day's midnight.",
            'Paint any challenge star for the Galaxy Painter icon, and be No.1 when a day closes for Galaxy No.1. Both are yours for good.',
          ] },
          { type: 'callout', tone: 'note', title: 'The server pushes again', text: 'When you finish, your pushes go to the server, which replays them on the same board from the start to check the count and the paint. The time comes from its own clock.' },
        ],
      },
    ],
    faq: [
      { q: 'Does undo hurt my score?', a: 'No. Undone pushes are not counted; only the time that passes is.' },
      { q: 'How is the target set?', a: 'When a board is built, the computer tries every possible push and counts the fewest. Nobody can finish in fewer.' },
      { q: 'Can I play Galaxy boards if I have trouble telling colors apart?', a: 'Yes. The two colors also differ in sign (circle and diamond) and in the texture of the paint, so you never need to rely on color.' },
      { q: 'What if I close a star halfway?', a: 'The clock keeps running. Open it again and the painter starts from the beginning while the time carries on.' },
      { q: 'What if I finish after midnight?', a: "Finishing within a short grace after midnight still counts for that day's ranking. After that it stays as a past-day record only." },
      { q: "Where did Santa's Ice Delivery go?", a: 'It made its last delivery on December 31, and Paint it took its place. Your Santa records, icons and puzzle pieces are all still yours.' },
    ],
    cta: { title: "Ready for today's star road?", body: "Be a star's first owner, or take someone's with a faster brush. Practice right away, no sign-in.", button: 'Play Paint it' },
  },
};

export default guide;
