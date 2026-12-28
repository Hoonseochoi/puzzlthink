// 퍼즐하프 guide. The rules follow src/lib/half/geometry.ts and supabase/migrations/…_puzzle_half.sql (ten shapes per KST
// day: 2 easy, 3 medium, 3 hard, 2 very hard, one cut each, the mean error ranks). Every number in a picture is measured
// from the drawn outline; the figures in the text are plain geometry (a line through a triangle's centre of mass parallel
// to a side leaves 4 : 5; a circle's cut that misses the middle by 1 % of the diameter is 1.3 points off).
import type { GameGuide } from './types';
import { DONUT, HEART, HEART_CUT, HalfPicture } from '@/components/puzzleHalf/HalfArt';
import type { Cut, Rings } from '@/lib/half/geometry';

const TRIANGLE: Rings = [[5000, 900, 9400, 8700, 600, 8700]], L_SHAPE: Rings = [[1500, 900, 4300, 900, 4300, 6300, 9100, 6300, 9100, 9100, 1500, 9100]];
const fig = (rings: Rings, look: 'rose' | 'amber' | 'teal', gid: string, cut: Cut, state: 'cut' | 'line' = 'cut') => <HalfPicture rings={rings} look={look} gid={gid} cut={cut} state={state} className="mx-auto block h-auto w-full max-w-[220px]" />;
const MEDIAN: Cut = [5000, -200, 5000, 9800], FLAT: Cut = [-200, 6100, 10200, 6100], THROUGH: Cut = [700, 7700, 9900, 1140], ACROSS: Cut = [4300, 300, 5600, 9700], CORNER: Cut = [1300, 9300, 4700, 5900 - 200];

const guide: GameGuide = {
  game: 'puzzleHalf',
  origin: { kind: 'original' },
  updated: '2026-12-28',
  related: ['puzzleCube', 'puzzleSnug', 'parking', 'hexagon'],
  ko: {
    meta: {
      title: '퍼즐하프 하는 법과 공략 — 도형을 50 : 50으로 자르는 요령 | PUZZLTHINK',
      description: '도형을 한 번에 잘라 양쪽 넓이를 50 : 50으로 맞추는 퍼즐하프 하는 법과 공략. 대칭 찾기, 무게중심의 함정, 구멍과 떨어진 조각 다루기, 선 놓고 자르기로 미세하게 맞추는 법과 순위 계산을 그림으로 정리했어요.',
      keywords: ['퍼즐하프', '퍼즐하프 공략', '반으로 자르기 게임', '50대50 자르기', '도형 반으로 나누기', '넓이 이등분', '도형 이등분', '무게중심', 'PUZZLTHINK 오리지널'],
    },
    title: '퍼즐하프 하는 법과 공략',
    lead: '반은 모양이 아니라 넓이예요. 그걸 알면 이상한 도형도 겁나지 않아요.',
    gamePageTitle: '퍼즐하프 — 도형을 한 번에 50 : 50으로',
    intro: [
      '퍼즐하프는 **도형 하나를 곧은 선 하나로 딱 한 번 잘라** 양쪽 넓이를 50 : 50에 가깝게 만드는 PUZZLTHINK 오리지널이에요. 동그라미처럼 쉬운 도형에서 시작해 구멍 난 치즈, 소용돌이, 나라 지도까지 나와요.',
      '자르기 전에는 퍼센트도, 가운데 표시도 보여 주지 않아요. 눈으로 재고, 긋고, 결과를 보며 웃는 게임이에요. 이 글에는 눈을 덜 속는 방법을 모았어요.',
    ],
    summary: '규칙, 대칭 찾기, 무게중심의 함정, 구멍과 떨어진 조각, 선을 미세하게 맞추는 법, 순위 계산.',
    sections: [
      { id: 'rules', onGamePage: true, title: '하는 법', blocks: [
        { type: 'list', items: [
          '**그어서 자르기**: 도형을 가로질러 쓱 그어요. 손을 떼는 순간, 출발점과 끝점을 지나는 곧은 선으로 잘려요. 천천히 그으면 잘릴 선이 보이고, 출발점으로 돌아오면 취소돼요.',
          '**선 놓고 자르기**: 떠 있는 선의 양 끝을 잡아 돌리고 가운데를 잡아 옮겨요. 화살표 단추로 조금씩 맞춘 뒤 「자르기」를 눌러요.',
          '선의 **같은 쪽에 있는 조각은 모두 한편**이에요. 여러 개로 떨어져도 넓이를 더해요.',
          '**구멍은 넓이가 아니에요.** 뚫린 만큼 그쪽이 가벼워요.',
          '선이 도형을 지나지 않으면 기회는 그대로예요.',
        ] },
        { type: 'figure', node: fig(HEART, 'rose', 'gh1', HEART_CUT), caption: '자르고 나면 양쪽 넓이가 0.1%까지 나와요.' },
      ] },
      { id: 'symmetry', onGamePage: true, level: 'beginner', title: '먼저 대칭을 찾아요', lead: '접어서 겹치는 선이 있으면 그 선이 정답이에요.', blocks: [
        { type: 'cards', items: [
          { title: '접히는 선', body: '하트, 별, 나뭇잎처럼 좌우가 같은 도형은 **접는 선을 따라** 자르면 정확히 반이에요. 기울어져 있어도 접는 선은 있어요.', figure: fig(TRIANGLE, 'amber', 'gh2', MEDIAN) },
          { title: '돌려도 같은 모양', body: '네모, 평행사변형, S자처럼 **반 바퀴 돌려도 똑같은 도형**은 한가운데 점만 지나면 어느 방향으로 잘라도 반이에요. 가장 찾기 쉬운 방향을 고르세요.' },
        ] },
        { type: 'callout', tone: 'tip', title: '모서리에서 모서리로', text: '네모는 마주 보는 모서리를 잇는 선이 가장 쉬워요. 눈이 기댈 점이 두 개나 있으니까요. 허공의 가운데를 노리는 것보다 훨씬 정확해요.' },
      ] },
      { id: 'balance', level: 'intermediate', title: '무게중심의 함정', lead: '균형이 맞는 점을 지난다고 늘 반은 아니에요.', blocks: [
        { type: 'p', text: '손가락 하나로 받쳐서 기울지 않는 점이 무게중심이에요. 좋은 출발점이지만 정답은 아니에요. 정삼각형을 **무게중심을 지나 밑변과 나란하게** 자르면 위쪽은 44.4%, 아래쪽은 55.6%예요. 멀리 뻗은 얇은 끝은 균형에는 크게 작용하지만 넓이는 작기 때문이에요.' },
        { type: 'figure', node: fig(TRIANGLE, 'amber', 'gh3', FLAT), caption: '무게중심을 지나게 잘랐는데도 반이 아니에요.' },
        { type: 'list', items: ['뾰족하게 길어지는 도형은 선을 **뚱뚱한 쪽으로** 조금 더 옮겨요.', '긴 손잡이가 달린 도형(숟가락, 돋보기)은 손잡이를 무시하지 말고, 손잡이 넓이만큼 머리 쪽을 덜 잘라요.', '삼각형은 꼭짓점과 마주 보는 변의 가운데를 이으면 언제나 반이에요.'] },
      ] },
      { id: 'holes', level: 'intermediate', title: '구멍과 떨어진 조각', blocks: [
        { type: 'cards', items: [
          { title: '구멍의 가운데를 지나요', body: '동그라미에 동그란 구멍이 하나라면, **두 원의 가운데를 잇는 선**이 정확히 반이에요. 구멍도 도형도 함께 반으로 나뉘어요.', figure: fig(DONUT, 'teal', 'gh4', THROUGH) },
          { title: '빗겨 가면 구멍 쪽이 가벼워요', body: '구멍이 한쪽에 몰려 있으면 그쪽을 **더 넓게** 줘야 해요. 구멍 크기만큼을 눈으로 옮겨 보세요.', figure: fig(DONUT, 'teal', 'gh5', ACROSS) },
          { title: '큰 조각부터 세요', body: '섬이나 발자국처럼 떨어진 도형은 큰 조각 두세 개로 먼저 저울을 맞추고, 작은 조각은 나중에 더해요.' },
          { title: '큰 조각 하나만 갈라요', body: '조각이 여럿이면 선이 지나는 조각은 하나면 충분해요. 나머지를 양쪽으로 나눠 놓고, 모자란 만큼만 그 조각에서 잘라 와요.' },
        ] },
      ] },
      { id: 'hard', level: 'advanced', title: '어려운 도형을 다루는 순서', blocks: [
        { type: 'list', ordered: true, items: [
          '**네모로 바꿔 봐요.** 울퉁불퉁한 가장자리는 튀어나온 곳과 들어간 곳을 서로 메우면 단순한 덩어리가 돼요.',
          '**자르기 쉬운 방향을 골라요.** 선이 도형을 짧게 지나는 방향일수록 자리가 조금 틀려도 넓이가 덜 변해요. 긴 도형은 가로질러 짧게 자르세요.',
          '**두 덩이로 견줘 봐요.** 선을 놓고 한쪽을 다른 쪽에 포개는 상상을 해요. 남는 쪽으로 선을 옮겨요.',
          '**조금씩 옮겨요.** 어려운 도형은 「선 놓고 자르기」에서 화살표로 맞추는 편이 안전해요.',
        ] },
        { type: 'figure', node: fig(L_SHAPE, 'teal', 'gh6', CORNER), caption: 'ㄴ자 도형은 꺾인 모서리 근처에서 비스듬히 자르면 쉬워요. 하지만 두 팔의 길이가 다르면 반이 아니에요.' },
        { type: 'callout', tone: 'note', title: '얼마나 틀리면 얼마나 벗어날까요', text: '동그라미를 자를 때 선이 가운데에서 지름의 1%만 빗나가도 51.3 : 48.7이 돼요. 2%면 52.5 : 47.5예요.' },
      ] },
      { id: 'daily', title: '오늘의 하프, 솔로, 순위', blocks: [
        { type: 'list', items: [
          '한국 시간으로 매일 0시에 **모두에게 같은 도형 10개**가 열려요. 쉬움 2, 보통 3, 어려움 3, 매우 어려움 2개가 차례로 나오고, 도형마다 기회는 한 번이에요.',
          '순위는 **10번이 50 : 50에서 벗어난 정도의 평균**으로 정해요. 정확도는 100에서 시작해 1%p 벗어날 때마다 2점씩 깎여요. 평균 50.8 : 49.2라면 98.40이에요.',
          '평균이 같으면 **도형을 보고 자르기까지 걸린 시간의 합**이 짧은 사람이 위예요.',
          '**누적 순위**도 있어요. 하루 순위 1등은 10점, 2등은 9점, 이렇게 10등은 1점을 받고, 모든 날의 점수를 더해 겨뤄요. 점수는 그날이 끝나고 밤 12시 20분에 더해져요. 날짜별 순위는 「지난 기록」에서 볼 수 있어요.',
          '10개를 다 자르면 「사이좋은 반쪽」, 하루 1등이면 「하프 1등」, 어려움 이상 도형을 50.0 : 50.0으로 자르면 「정확히 반」 아이콘을 받아요. 모두 계속 가질 수 있어요.',
        ] },
        { type: 'h3', text: '솔로: 모든 도형 깨기' },
        { type: 'list', items: [
          '지금까지 만든 **도형 1000여 개가 무작위로 하나씩** 나와요. 난이도도 무작위예요. 하루 제한이 없고, 나갔다 와도 이어서 해요.',
          '반반에서 **5%p 안으로** 자르면(45 : 55보다 좋으면) 클리어예요. 벗어난 도형은 나중에 다시 나와요.',
          '솔로 순위는 따로 있어요. **깬 개수**가 많은 순서이고, 같으면 솔로에서 자른 모든 도형의 **평균 정확도**가 높은 사람이 위예요.',
          '자를 때마다 **현재 순위와 바로 위 상대**가 도형 위에 보여요. 깬 개수가 같으면 하나만 더 깨도 앞질러요.',
          '오늘과 내일의 「오늘의 하프」 도형은 솔로에 나오지 않아요. 「정확히 반」 아이콘은 솔로에서도 받을 수 있어요.',
        ] },
        { type: 'h3', text: 'HELL: 절대 반으로 안 잘릴 것 같은 도형' },
        { type: 'list', items: [
          '솔로 도형 사이에 **괴물 도형 10개**가 섞여 있어요. 화면이 불타는 색으로 바뀌면 HELL이에요. 깨는 기준과 순위에 들어가는 방식은 다른 도형과 같아요.',
          '같은 도형이라도 **나올 때마다 다른 각도**예요. 지난번에 자른 자리를 외워도 소용없고, 넓이를 다시 재야 해요.',
          '하나라도 **50.0 : 50.0**으로 자르면 「찬란한 반반」 아이콘을 받아요.',
          '한 번 깬 HELL 도형도 **정확히 반으로 자를 때까지 가끔 다시** 나와요. 다시 나온 도형은 깬 개수에 또 더해지지 않아요.',
        ] },
        { type: 'callout', tone: 'tip', title: 'HELL에서는 짧게 지나가는 선으로', text: '구멍과 가시가 많은 도형은 한가운데가 반이 아닌 경우가 많아요. 선이 도형 안을 짧게 지나는 방향을 고르면, 손이 조금 빗나가도 넓이가 덜 변해요.' },
        { type: 'callout', tone: 'note', title: '넓이는 서버가 다시 재요', text: '보낸 선으로 서버가 같은 도형을 다시 잘라 넓이를 계산해요. 화면 크기나 기기에 따라 결과가 달라지지 않아요.' },
      ] },
    ],
    faq: [
      { q: '하다가 나가면 어떻게 돼요?', a: '자른 도형은 바로 저장돼요. 그날 안에 돌아오면 다음 도형부터 이어서 할 수 있어요. 화면에 떠 있던 도형의 시간은 계속 흘러요.' },
      { q: '로그인하지 않아도 할 수 있나요?', a: '네. 연습 도형은 몇 번이든 자를 수 있고, 지난 도형이나 연습 도형 10개로 같은 방식의 판도 해 볼 수 있어요. 솔로, 순위, 아이콘은 로그인한 사람만 할 수 있어요.' },
      { q: '구부러진 선으로 자를 수 있나요?', a: '아니요. 그은 길이 휘어도 출발점과 끝점을 잇는 곧은 선으로 잘려요.' },
      { q: '「정확히 반」은 왜 쉬운 도형에서는 안 나와요?', a: '동그라미나 네모는 대칭 덕분에 반을 찾기 쉬워서, 어려움과 매우 어려움에서만 줘요.' },
      { q: '나라 지도는 정확한가요?', a: '공개 지도 자료인 Natural Earth의 윤곽을 게임에 맞게 단순하게 다듬었어요. 아주 작은 섬은 빠져 있어요. 넓이 퍼즐을 위한 그림이라 실제 국경을 나타내는 자료로 쓰지는 마세요.' },
    ],
    cta: { title: '오늘 도형 10개, 잘라 볼까요?', body: '하나에 한 번. 평균이 50 : 50에 얼마나 가까운지 확인해 보세요. 연습은 로그인 없이 바로.', button: '퍼즐하프 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play Puzzle Half — tips for cutting any shape 50/50 | PUZZLTHINK',
      description: 'How to play Puzzle Half and cut any shape into two equal areas with one line: finding symmetry, why the balance point can fool you, holes and separate pieces, fine-tuning a placed line, and how accuracy is ranked.',
      keywords: ['Puzzle Half', 'how to cut a shape in half', 'cut in half game tips', 'bisect area', '50/50 game', 'area puzzle', 'centroid', 'PUZZLTHINK original'],
    },
    title: 'How to play Puzzle Half',
    lead: 'Half is about area, not looks. Keep that in mind and no shape is too odd.',
    gamePageTitle: 'Puzzle Half — one cut, 50 : 50',
    intro: [
      'Puzzle Half is a PUZZLTHINK original: **cut one shape once, with one straight line**, and get the two areas as close to 50 : 50 as you can. It starts with circles and ends with holey cheese, spirals and whole countries.',
      'No percentage and no centre mark is shown before the cut. You judge, you cut, you laugh. Here is how to be fooled a little less often.',
    ],
    summary: 'Rules, finding symmetry, the balance-point trap, holes and separate pieces, fine-tuning, and how the ranking works.',
    sections: [
      { id: 'rules', onGamePage: true, title: 'How it works', blocks: [
        { type: 'list', items: [
          '**Swipe to cut**: drag across the shape. When you let go, it is cut along the straight line through your start and end points. Drag slowly to see the line first; go back to the start to cancel.',
          '**Place a line**: drag either end of the floating line to turn it and the middle to move it. Fine-tune with the arrow buttons, then press Cut.',
          'Everything on **the same side of the line counts together**, even in separate pieces.',
          '**Holes are not area.** The side with the hole is lighter.',
          'A line that misses the shape costs nothing.',
        ] },
        { type: 'figure', node: fig(HEART, 'rose', 'geh1', HEART_CUT), caption: 'After the cut, both areas show to 0.1%.' },
      ] },
      { id: 'symmetry', onGamePage: true, level: 'beginner', title: 'Look for symmetry first', lead: 'If it folds onto itself, the fold is the answer.', blocks: [
        { type: 'cards', items: [
          { title: 'The fold', body: 'Hearts, stars and leaves match left and right: cut **along the fold** and you have an exact half. A tilted shape still has its fold.', figure: fig(TRIANGLE, 'amber', 'geh2', MEDIAN) },
          { title: 'Same after half a turn', body: 'Squares, parallelograms and S shapes look the same **after half a turn**. Any line through their middle point halves them, so choose the direction that is easiest to judge.' },
        ] },
        { type: 'callout', tone: 'tip', title: 'Corner to corner', text: 'In a square the easiest cut joins two opposite corners: your eye gets two points to aim at instead of an invisible middle.' },
      ] },
      { id: 'balance', level: 'intermediate', title: 'The balance-point trap', lead: 'A line through the balance point is not always a half.', blocks: [
        { type: 'p', text: 'The balance point is where the shape would rest on one fingertip. It is a good place to start, not the answer. Cut an equilateral triangle **through its balance point, parallel to the base**, and the top is 44.4% and the bottom 55.6%. A thin far tip matters a lot for balance but has little area.' },
        { type: 'figure', node: fig(TRIANGLE, 'amber', 'geh3', FLAT), caption: 'Straight through the balance point, and still not half.' },
        { type: 'list', items: ['When a shape tapers to a point, move the line a little **towards the fat end**.', 'With a long handle (spoon, magnifier), do not ignore the handle: take that much less from the head.', 'In a triangle, a line from a corner to the middle of the opposite side is always exactly half.'] },
      ] },
      { id: 'holes', level: 'intermediate', title: 'Holes and separate pieces', blocks: [
        { type: 'cards', items: [
          { title: 'Go through the middle of the hole', body: 'For a disc with one round hole, **the line through both centres** is an exact half: it halves the disc and the hole together.', figure: fig(DONUT, 'teal', 'geh4', THROUGH) },
          { title: 'Otherwise the hole side is light', body: 'When the hole sits on one side, give that side **more room**. Picture moving an area the size of the hole across the line.', figure: fig(DONUT, 'teal', 'geh5', ACROSS) },
          { title: 'Count the big pieces first', body: 'With islands or footprints, balance the two or three big pieces first and add the small ones later.' },
          { title: 'Split just one piece', body: 'The line only needs to cut through one piece. Share out the rest, then take from that piece whatever is missing.' },
        ] },
      ] },
      { id: 'hard', level: 'advanced', title: 'A routine for hard shapes', blocks: [
        { type: 'list', ordered: true, items: [
          '**Turn it into a block.** Fill the dents of a ragged edge with its bumps until you see a simple lump.',
          '**Choose a forgiving direction.** The shorter the line runs inside the shape, the less a small slip changes the areas. Cut long shapes across, not along.',
          '**Compare the two lumps.** Imagine laying one side over the other and move the line towards the one that sticks out.',
          '**Creep up on it.** For hard shapes, placing a line and using the arrows is the safer way.',
        ] },
        { type: 'figure', node: fig(L_SHAPE, 'teal', 'geh6', CORNER), caption: 'An L is easiest to cut on the slant near its corner, but when its arms differ in length that is not a half.' },
        { type: 'callout', tone: 'note', title: 'How much does a slip cost?', text: 'Miss the middle of a circle by just 1% of its diameter and you get 51.3 : 48.7. At 2% it is 52.5 : 47.5.' },
      ] },
      { id: 'daily', title: "Today's Halves, solo and the rankings", blocks: [
        { type: 'list', items: [
          '**The same ten shapes for everybody** open at midnight in Korea: 2 easy, 3 medium, 3 hard and 2 very hard, in that order, one cut each.',
          'You are ranked by **how far your ten cuts were from 50 : 50 on average**. Accuracy starts at 100 and loses 2 for every point off: an average of 50.8 : 49.2 is 98.40.',
          'On a tie, the **shorter total time** from seeing a shape to cutting it wins.',
          'There is an **all-time ranking** too. Each day, 1st place earns 10 points, 2nd earns 9, and so on down to 1 point for 10th, and the points of every day add up. They are added 20 minutes after midnight in Korea. Past days has the ranking of each day.',
          'Cut all ten for the Two Halves icon, finish a day in 1st place for Half No.1, and cut a Hard or Very hard shape at 50.0 : 50.0 for Exactly Half. All of them are yours to keep.',
        ] },
        { type: 'h3', text: 'Solo: clear every shape' },
        { type: 'list', items: [
          '**More than 1,000 shapes come one by one in random order**, whatever their difficulty. There is no daily limit, and you can leave and carry on.',
          'A cut **within 5 points of half** (45 : 55 or better) clears the shape. Any other shape comes back later.',
          'Solo has its own ranking: **most shapes cleared** first, then the higher **average accuracy** of all your solo cuts.',
          'Every cut shows **your place and the player right above you**. If you are level on shapes, one more clear takes you past.',
          "The shapes of Today's Halves for today and tomorrow are not dealt in solo. Exactly Half can be earned in solo too.",
        ] },
        { type: 'h3', text: 'HELL: shapes that refuse to be halved' },
        { type: 'list', items: [
          '**Ten monsters** are hidden among the solo shapes. When the screen turns to fire, it is one of them. They clear and count like any other shape.',
          'The same shape comes **at a new angle every time**, so remembering your last line does not help. You have to judge it afresh.',
          'Cut any of them at **50.0 : 50.0** for the Radiant Half icon.',
          'A HELL shape you have cleared still **comes back now and then until you halve it exactly**. It does not add to your clears a second time.',
        ] },
        { type: 'callout', tone: 'tip', title: 'In HELL, keep the line short', text: 'In shapes full of holes and spikes the middle is often not the half. Choose a direction where the line runs a short way inside the shape: a small slip then changes the areas less.' },
        { type: 'callout', tone: 'note', title: 'The server measures again', text: 'Your line is sent to the server, which cuts the same shape again. The result does not depend on your screen or device.' },
      ] },
    ],
    faq: [
      { q: 'What if I leave in the middle?', a: 'Each cut is saved at once. Come back the same day and carry on with the next shape. The clock of the shape that was on screen keeps running.' },
      { q: 'Can I play without signing in?', a: 'Yes. Practice shapes can be cut as often as you like, and you can play a round of ten earlier or practice shapes. Solo, the rankings and the icons need an account.' },
      { q: 'Can I cut along a curve?', a: 'No. However your finger wanders, the cut is the straight line from where you started to where you let go.' },
      { q: 'Why does Exactly Half not count on easy shapes?', a: 'Symmetry makes the half of a circle or a square easy to find, so the icon is kept for Hard and Very hard shapes.' },
      { q: 'Are the country shapes accurate?', a: 'They are simplified from Natural Earth, a public-domain map data set, and very small islands are left out. They are drawings for an area puzzle, not a statement about borders.' },
    ],
    cta: { title: "Ready for today's ten shapes?", body: 'One cut each. See how close to 50 : 50 your average gets. Practice needs no sign-in.', button: 'Play Puzzle Half' },
  },
};
export default guide;
