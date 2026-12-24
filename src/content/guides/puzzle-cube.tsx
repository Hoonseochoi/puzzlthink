// 큐브 맞추는 법: the beginner's method exactly as the game's GUIDE ON does it (src/lib/cube/guide.ts), stage by stage.
// Formulas come from src/lib/cube/formulas.ts and pictures from the engine; scripts/puzzle-cube/formulas.test.ts keeps
// them right. Rules of the challenge: supabase/migrations/20280101000800_puzzle_cube.sql.
import { BeforeFigure, StageFigure, TopFigure, TurnGrid, alg } from '@/components/puzzleCube/CubeFigures';
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'puzzleCube',
  origin: { kind: 'classic' },
  updated: '2026-12-23',
  related: ['parking', 'puzzleSnug', 'blockstack', 'colorlink'],
  ko: {
    meta: {
      title: '큐브 맞추는 법 — 3×3 큐브 맞추기 8단계, 초보도 외울 공식은 몇 개뿐 | PUZZLTHINK',
      description: '3×3 큐브 맞추는 법을 처음부터 끝까지 8단계로 정리했어요. 흰 꽃잎과 십자, 꼭짓점, 가운데 층, 노란 층까지 단계마다 목표 모양 그림과 공식을 보여 드려요. 막히면 브라우저에서 바로 GUIDE ON으로 따라 해 보세요.',
      keywords: ['큐브 맞추기', '큐브 맞추는 법', '3x3 큐브 맞추는 법', '큐브 공식', '큐브 초보', '큐브 맞추는 방법', '큐브 푸는 법', '큐브 첫 단계', '큐브 십자 맞추기', '큐브 마지막 층'],
    },
    title: '큐브 맞추는 법: 처음부터 끝까지 8단계',
    lead: '한 면이 아니라 한 층씩. 공식 몇 개면 누구나 끝까지 갈 수 있어요.',
    intro: [
      '3×3 큐브 맞추기에서 많은 분이 막히는 이유는 한 면만 보고 맞추기 때문이에요. 한 면의 색을 다 모아도 옆 색이 어긋나 있으면 다음 층을 쌓을 수 없어요. 그래서 이 글은 **아래에서 위로 한 층씩** 쌓는 입문 해법을 써요. 외울 것은 네 번에서 여덟 번 돌리는 짧은 공식 몇 개뿐이고, 나머지는 눈으로 보고 풀 수 있어요.',
      '손에 큐브가 없어도 괜찮아요. 퍼즐띵크 큐브의 연습 모드에서 **GUIDE ON**을 켜면 지금 만들 모양, 볼 조각, 다음에 돌릴 곳을 큐브 위에 그대로 보여 드려요. 이 글의 8단계와 같은 순서예요.',
    ],
    summary: '흰 꽃잎부터 노란 꼭짓점까지, 목표 그림과 함께 따라 하는 3×3 큐브 입문 해법 8단계.',
    sections: [
      {
        id: 'before', title: '시작하기 전에: 큐브를 보는 눈', onGamePage: true,
        lead: '조각의 종류와 가운데의 비밀만 알면 절반은 이해한 거예요.',
        blocks: [
          { type: 'list', items: [
            '**가운데 6개**는 색이 하나예요. 아무리 돌려도 서로의 자리가 바뀌지 않아서, 가운데 색이 곧 그 면의 색이에요.',
            '**모서리 12개**는 색이 두 개, **꼭짓점 8개**는 색이 세 개예요. 모서리는 모서리 자리로만, 꼭짓점은 꼭짓점 자리로만 움직여요.',
            '흔한 색 배치에서는 **흰색 반대편이 노란색, 파란색 반대편이 초록색, 빨간색 반대편이 주황색**이에요. 이 글의 그림과 퍼즐띵크 큐브도 이 배치예요.',
            '스티커 한 칸이 아니라 **조각 하나**를 옮긴다고 생각하세요. 흰색·초록색 모서리는 흰 면과 초록 면이 만나는 딱 한 곳이 제자리예요.',
          ] },
          { type: 'callout', tone: 'tip', title: '한 면만 맞추면 왜 안 될까요?', text: '흰 면을 다 채웠는데 옆면 첫 줄 색이 뒤죽박죽이라면, 조각들이 제자리에 있는 게 아니라 흰색만 위로 보이는 상태예요. 단계마다 **옆 색도 함께** 맞추는 이유예요.' },
        ],
      },
      {
        id: 'notation', title: '공식 읽는 법 30초', onGamePage: true,
        blocks: [
          { type: 'p', text: '공식은 어느 면을 어느 쪽으로 돌릴지 적은 글자예요. U는 위, D는 아래, R은 오른쪽, L은 왼쪽, F는 앞, B는 뒤. 글자만 있으면 그 면을 정면에서 볼 때 **시계 방향으로 90도**, 뒤에 작은따옴표(\')가 붙으면 **반대로 90도**, 2가 붙으면 **두 번(180도)**이에요.' },
          { type: 'figure', wide: true, node: <TurnGrid turns={['R', "R'", 'U', "U'", 'L', "L'", 'F', "F'"]} names={{ R: '오른쪽을 위로', "R'": '오른쪽을 아래로', U: '윗줄을 왼쪽으로', "U'": '윗줄을 오른쪽으로', L: '왼쪽을 아래로', "L'": '왼쪽을 위로', F: '앞면을 시계 방향', "F'": '앞면을 반대로' }} />, caption: '맞춘 큐브에서 한 번 돌린 모습. 화살표가 도는 방향이에요.' },
          { type: 'p', text: '왼쪽과 아래쪽은 처음에 헷갈리기 쉬워요. "그 면을 마주 보고 시계 방향"이라서, 앞에서 보면 L은 아래로, R은 위로 움직여요. 더 많은 공식은 **큐브 공식** 칼럼에 모아 두었어요.' },
        ],
      },
      {
        id: 'cross', title: '1~2단계: 흰 꽃잎, 그리고 흰 십자', level: 'beginner', onGamePage: true,
        lead: '공식 없이 눈으로 하는 단계예요. 여기서 조각이 움직이는 감을 익혀요.',
        blocks: [
          { type: 'steps', items: [
            { title: '노란 가운데를 위로 들어요', body: '흰 십자를 바로 만들면 옆 색까지 맞추기가 어려워요. 그래서 먼저 노란 가운데 둘레에 흰 모서리 네 개를 모아 **꽃 모양**을 만들어요. 옆 색은 아직 신경 쓰지 않아도 돼요.', figure: <StageFigure stage="petals" gid="cgp" /> },
            { title: '꽃잎의 옆 색을 가운데와 맞춰요', body: '꽃잎 하나를 골라 옆 색을 보세요. 윗면(U)만 돌려서 그 색이 **같은 색 가운데** 바로 위에 오게 해요.' },
            { title: '그 면을 두 번 돌려요', body: '색이 맞은 면을 180도 돌리면 꽃잎이 흰 면으로 내려가요. 네 번 되풀이하면 옆 색까지 맞은 흰 십자가 돼요.', figure: <StageFigure stage="cross" gid="cgc" /> },
          ] },
          { type: 'callout', tone: 'note', text: '꽃잎을 모을 때, 이미 있는 꽃잎이 밀려날 것 같으면 **먼저 윗면을 돌려 빈자리를 데려온 다음** 옆면을 돌려요.' },
        ],
      },
      {
        id: 'corners', title: '3단계: 흰 꼭짓점 넣기', level: 'beginner', onGamePage: true,
        lead: '이 글에서 가장 많이 쓰는 공식이 나와요. 네 번만 돌리면 돼요.',
        blocks: [
          { type: 'p', text: '노란 면을 위로 둔 채로, 윗층에서 흰색이 있는 꼭짓점을 찾아요. 흰색 말고 나머지 두 색을 보고, 그 두 색 가운데가 만나는 모서리 **바로 위**로 데려와요. 그다음 흰색이 어디를 보는지에 따라 골라요.' },
          { type: 'cards', items: [
            { title: '흰색이 오른쪽을 볼 때', body: `앞 오른쪽 위에 두고 ${alg('cornerRight')}`, figure: <BeforeFigure id="cornerRight" /> },
            { title: '흰색이 왼쪽을 볼 때', body: `앞 왼쪽 위에 두고 ${alg('cornerLeft')}. 오른손 공식의 거울이고, 그림은 왼쪽 앞에서 본 모습이에요.`, figure: <BeforeFigure id="cornerLeft" /> },
          ] },
          { type: 'list', items: [
            `흰색이 **위를 보면** 앞 오른쪽 위에 두고 ${alg('cornerRight')}을 **세 번** 되풀이해요.`,
            '흰 꼭짓점이 아랫층에 잘못 끼어 있으면, 그 자리를 앞 오른쪽에 두고 같은 공식을 한 번 써서 윗층으로 꺼낸 다음 다시 넣어요.',
          ] },
          { type: 'figure', node: <StageFigure stage="corners" gid="cgk" />, caption: '3단계가 끝난 모습을 흰 면 쪽에서 본 그림. 옆면 첫 줄도 색이 맞아 있어요.' },
          { type: 'callout', tone: 'tip', title: '여섯 번이면 제자리', text: `${alg('cornerRight')}은 여섯 번 되풀이하면 처음 모양으로 돌아와요. 손에 익힐 때 맞춘 큐브에서 여섯 번을 이어서 돌려 보면, 틀리지 않았는지 바로 알 수 있어요.` },
        ],
      },
      {
        id: 'middle', title: '4단계: 가운데 층 모서리', level: 'beginner',
        lead: '노란색이 없는 모서리를 옆으로 밀어 넣어요.',
        blocks: [
          { type: 'p', text: '윗층에서 **노란색이 없는 모서리**를 찾아 옆 색을 같은 색 가운데와 맞춰요. 앞면에 거꾸로 선 T 모양이 보여요. 이제 윗면에 보이는 색이 오른쪽 면 색인지 왼쪽 면 색인지 보고 골라요.' },
          { type: 'cards', items: [
            { title: '오른쪽 자리로', body: `${alg('middleRight')}`, figure: <BeforeFigure id="middleRight" /> },
            { title: '왼쪽 자리로', body: `${alg('middleLeft')} 그림은 왼쪽 앞에서 본 모습이에요.`, figure: <BeforeFigure id="middleLeft" /> },
          ] },
          { type: 'callout', tone: 'note', text: '윗층의 모서리에 모두 노란색이 있는데 가운데 층이 아직 안 맞았다면, 잘못 끼인 모서리가 있는 거예요. 그 자리를 앞 오른쪽에 두고 오른쪽 공식을 한 번 쓰면 밖으로 나와요.' },
        ],
      },
      {
        id: 'yellow-cross', title: '5~6단계: 노란 십자와 그 옆 색', level: 'beginner',
        blocks: [
          { type: 'p', text: `아래 두 층이 끝났어요. 이제부터는 아래를 흐트러뜨리지 않는 공식만 써요. 윗면의 노란 **모서리**만 보고 모양을 고른 다음 ${alg('yellowCross')}를 써요.` },
          { type: 'cards', items: [
            { title: '가로 한 줄이면 한 번', body: '줄이 가로로 오게 들고 공식을 쓰면 십자가 돼요.', figure: <TopFigure id="crossLine" yellow="edges" /> },
            { title: 'ㄱ자면 두 번', body: '노란 모서리가 **뒤와 왼쪽**에 오게 들고 공식을 쓰면 가로줄이 돼요. 윗면을 맞춰 한 번 더 써요. 하나도 없으면 먼저 한 번 써서 ㄱ자를 만들어요.', figure: <TopFigure id="crossAngle" yellow="edges" /> },
          ] },
          { type: 'p', text: `십자가 되면 윗면을 돌려 가며 십자의 옆 색을 가운데 색과 견줘요. 늘 두 개 이상 맞는 자리가 있어요. 맞은 둘이 **뒤와 오른쪽**에 오게 들고 ${alg('yellowEdges')}을 쓴 다음 윗면을 맞추면 네 옆 색이 모두 맞아요. 맞은 둘이 서로 마주 보면 아무 쪽에서나 한 번 쓰고 다시 찾아요.` },
          { type: 'figure', node: <StageFigure stage="yedges" gid="cge" />, caption: '6단계가 끝난 모습. 꼭짓점 네 개만 남았어요.' },
        ],
      },
      {
        id: 'yellow-corners', title: '7~8단계: 노란 꼭짓점, 그리고 끝', level: 'beginner',
        blocks: [
          { type: 'steps', items: [
            { title: '자리를 먼저 맞춰요', body: `색이 뒤집혀 있어도 괜찮으니, 세 색이 그 자리와 맞는 꼭짓점을 찾아요. 하나 있으면 **앞 오른쪽**에 두고 ${alg('yellowPlaces')}을 써요. 나머지 셋이 자리를 바꿔요. 안 맞으면 한 번 더. 하나도 없으면 아무 쪽에서나 한 번 쓰면 하나가 생겨요.`, figure: <StageFigure stage="yplaces" gid="cgq" /> },
            { title: '한 개씩 뒤집어요', body: `노란색이 위를 보지 않는 꼭짓점을 앞 오른쪽에 두고, 노란색이 위로 올 때까지 ${alg('yellowFaces')}를 되풀이해요. 두 번 아니면 네 번이에요.` },
            { title: '윗면만 돌려 다음 꼭짓점을 데려와요', body: '큐브를 통째로 돌리면 안 돼요. **드는 방향은 그대로 두고 윗면(U)만** 돌려 다음 꼭짓점을 앞 오른쪽으로 데려온 다음 같은 공식을 되풀이해요. 마지막 꼭짓점까지 하고 윗면을 맞추면 완성이에요!' },
          ] },
          { type: 'callout', tone: 'warn', title: '중간에 다 망가진 것 같아도 멈추지 마세요', text: '8단계 도중에는 아래층이 흐트러져 보여요. 정상이에요. 꼭짓점 하나를 끝낼 때마다 공식을 짝수 번 썼는지만 지키면, 마지막 꼭짓점과 함께 전부 제자리로 돌아와요. 여기서 가장 흔한 실수는 노란색이 위로 왔는데 공식을 **중간에 끊는 것**과 큐브를 통째로 돌리는 거예요.' },
        ],
      },
      {
        id: 'mistakes', title: '자주 막히는 곳과 푸는 법',
        blocks: [
          { type: 'table', head: ['이런 모양이면', '이유', '이렇게 해요'], rows: [
            ['흰 면은 다 찼는데 옆 줄 색이 안 맞아요', '꼭짓점이 다른 자리에 들어갔어요', '어긋난 꼭짓점을 꺼내 3단계를 다시 해요'],
            ['노란 모서리가 1개나 3개만 위를 봐요', '돌려서는 나올 수 없는 모양이에요', '분해했다가 잘못 끼운 큐브예요. 다시 조립해야 해요'],
            ['꼭짓점 하나만 돌아가 있어요', '꼭짓점이 제자리에서 비틀린 큐브예요', '그 꼭짓점을 손으로 살짝 비틀어 되돌려요'],
            ['8단계 뒤에도 아래층이 어긋나 있어요', '공식을 중간에 끊었거나 큐브를 통째로 돌렸어요', '3단계부터 다시 하면 금방 돌아와요'],
          ] },
          { type: 'p', text: '두 번째와 세 번째 줄은 실물 큐브에서만 생기는 일이에요. 퍼즐띵크 큐브는 늘 맞춘 큐브에서 돌려 섞기 때문에 반드시 풀 수 있어요.' },
        ],
      },
      {
        id: 'faster', title: '맞출 수 있게 됐다면: 빨라지는 순서', level: 'intermediate',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**멈추지 않기.** 빨리 돌리는 것보다 다음 조각을 찾느라 멈추는 시간이 훨씬 길어요. 조금 느리게 돌리면서 눈은 다음 조각을 찾으세요.',
            '**꽃잎 건너뛰기.** 흰 면을 아래에 두고 십자를 바로 만들어 보세요. 살펴보는 15초 동안 십자 순서를 미리 정하는 연습이 돼요.',
            '**큐브 덜 돌리기.** 큐브를 통째로 돌리는 횟수를 줄이면 시간이 크게 줄어요. 왼손 공식을 익히는 이유예요.',
            '**마지막 층 공식 늘리기.** 노란 면을 두 번에, 자리도 두 번에 끝내는 공식이 큐브 공식 칼럼에 그림과 함께 있어요.',
          ] },
          { type: 'p', text: '퍼즐띵크 큐브의 「오늘의 큐브」는 하루에 한 번 모두에게 같은 큐브가 나와요. 하루 3번 도전할 수 있고, 15초 살펴본 뒤 첫 회전부터 시계가 흘러요. 오늘 순위와 3일 랭킹에는 가장 빠른 기록이 올라가요. 가이드 없이 끝까지 가 봤다면 한 번 도전해 보세요.' },
        ],
      },
    ],
    faq: [
      { q: '큐브를 맞추는 데 공식을 몇 개나 외워야 하나요?', a: '이 글의 해법은 오른손·왼손 꼭짓점 공식, 가운데 층 공식 두 개, 노란 층 공식 네 개로 끝나요. 왼손은 오른손의 거울이라 실제로 새로 익히는 건 여섯 가지쯤이에요.' },
      { q: '얼마나 걸리면 처음 맞출 수 있나요?', a: '사람마다 다르지만, 글을 보며 따라 하면 첫날에도 끝까지 갈 수 있어요. 공식을 안 보고 맞추기까지는 며칠 동안 나눠서 연습하는 편이 좋아요.' },
      { q: '아무렇게나 섞은 큐브도 이 방법으로 풀리나요?', a: '네. 돌려서 섞은 큐브라면 어떤 모양이든 풀려요. 조각을 빼서 다시 끼웠거나 꼭짓점이 비틀린 큐브만 예외예요.' },
      { q: '실제 큐브가 없어도 연습할 수 있나요?', a: '퍼즐띵크 큐브의 연습 모드는 로그인 없이 브라우저에서 바로 열려요. GUIDE ON을 켜면 다음에 돌릴 곳을 보여 주고, 다르게 돌려도 거기서부터 다시 알려 줘요.' },
      { q: '흰색부터 시작해야 하나요?', a: '어느 색으로 시작해도 방법은 같아요. 처음에는 한 색으로 정해 두는 편이 조각을 찾기 쉬워서 흰색을 많이 써요.' },
    ],
    cta: { title: '이제 직접 돌려 볼 차례예요', body: 'GUIDE ON을 켜면 이 글의 8단계를 큐브가 직접 알려 줘요. 로그인 없이 바로 시작해요.', button: 'GUIDE ON으로 연습하기' },
    gamePageTitle: '퍼즐띵크 큐브: 온라인으로 하는 3×3 큐브 맞추기',
  },
  en: {
    meta: {
      title: 'How to Solve a 3×3 Cube: 8 Steps for Beginners, with Pictures',
      description: 'How to solve a 3×3 cube in eight steps: the daisy, white cross, corners, middle layer and yellow layer, each with a picture and its moves. Follow along in 3D.',
      keywords: ['how to solve a cube', 'how to solve a 3x3 cube', '3x3 cube for beginners', 'cube solving steps', 'beginner method cube', 'white cross', 'layer by layer method', 'last layer cube', 'cube tutorial'],
    },
    title: 'How to solve a cube: 8 steps from start to finish',
    lead: 'Not one face, but one layer at a time. A handful of formulas gets anyone to the end.',
    intro: [
      'Most people get stuck on a 3×3 cube because they collect one colour on one face. Even a full face is no use if the colours round its sides do not match, because no second layer fits on it. So this article uses the beginner’s **layer method**, building from the bottom up. All you memorise is a few short formulas, most of them eight turns or fewer. The rest you can do by eye.',
      'No cube at hand? Turn on **GUIDE ON** in the practice mode of Puzzlthink Cube, and it shows the shape to make, the pieces to watch and the next turn right on the cube, in the same eight steps as here.',
    ],
    summary: 'The beginner’s way to solve a 3×3 cube in eight steps, from the daisy to the last yellow corner, with a picture of every goal.',
    sections: [
      {
        id: 'before', title: 'Before you start: how to look at a cube', onGamePage: true,
        lead: 'Know the kinds of pieces and the secret of the centres, and you understand half of it.',
        blocks: [
          { type: 'list', items: [
            'The **6 centres** have one colour. They never change places with each other, so the centre tells you the colour of its face.',
            'The **12 edges** have two colours and the **8 corners** three. Edges only ever move to edge places, corners to corner places.',
            'In the usual colour scheme **white is opposite yellow, blue opposite green and red opposite orange**. The pictures here and Puzzlthink Cube use it too.',
            'Think of moving a **piece**, not a sticker. The white-green edge has exactly one home: where the white and the green face meet.',
          ] },
          { type: 'callout', tone: 'tip', title: 'Why is one full face not enough?', text: 'If white is full but the first row round the sides is a jumble, the pieces are not at home; they merely show white. That is why every step matches the **side colours as well**.' },
        ],
      },
      {
        id: 'notation', title: 'Reading a formula in 30 seconds', onGamePage: true,
        blocks: [
          { type: 'p', text: 'A formula says which face to turn, and which way. U is up, D down, R right, L left, F front, B back. A letter alone means **90° clockwise** as you look straight at that face, an apostrophe (\') means **90° the other way**, and a 2 means **twice (180°)**.' },
          { type: 'figure', wide: true, node: <TurnGrid turns={['R', "R'", 'U', "U'", 'L', "L'", 'F', "F'"]} names={{ R: 'right side up', "R'": 'right side down', U: 'top row to the left', "U'": 'top row to the right', L: 'left side down', "L'": 'left side up', F: 'front clockwise', "F'": 'front the other way' }} />, caption: 'One turn from a solved cube. The arrow shows the way it went.' },
          { type: 'p', text: 'Left and down confuse everyone at first. It is always "clockwise as you face that side", so from the front L moves down while R moves up. The **cube formulas** article has many more.' },
        ],
      },
      {
        id: 'cross', title: 'Steps 1–2: the daisy, then the white cross', level: 'beginner', onGamePage: true,
        lead: 'No formula here. This is where you get a feel for how pieces travel.',
        blocks: [
          { type: 'steps', items: [
            { title: 'Hold the yellow centre on top', body: 'Making the white cross at once, side colours and all, is hard. So first gather the four white edges round the yellow centre to make a **daisy**. Ignore the side colours for now.', figure: <StageFigure stage="petals" gid="cgpe" /> },
            { title: 'Match a petal’s side colour', body: 'Pick a petal and look at its side. Turn only the top (U) until that colour sits right above **the centre of the same colour**.' },
            { title: 'Turn that face twice', body: 'Give the matching face a half turn and the petal goes down to the white side. Do it four times and you have a white cross with its sides matched.', figure: <StageFigure stage="cross" gid="cgce" /> },
          ] },
          { type: 'callout', tone: 'note', text: 'If a turn would knock a finished petal away, **turn the top first to bring an empty place there**, then turn the side.' },
        ],
      },
      {
        id: 'corners', title: 'Step 3: the white corners', level: 'beginner', onGamePage: true,
        lead: 'Here comes the formula you will use most. It is four turns long.',
        blocks: [
          { type: 'p', text: 'Keep yellow on top and find a corner with white in the top layer. Look at its other two colours, and bring it **right above** the place where those two centres meet. Then see which way white is facing.' },
          { type: 'cards', items: [
            { title: 'White faces right', body: `Hold it at the front right and do ${alg('cornerRight')}`, figure: <BeforeFigure id="cornerRight" /> },
            { title: 'White faces left', body: `Hold it at the front left and do ${alg('cornerLeft')}, the mirror image of the first. The picture looks from the front left.`, figure: <BeforeFigure id="cornerLeft" /> },
          ] },
          { type: 'list', items: [
            `If white faces **up**, hold it at the front right and do ${alg('cornerRight')} **three times**.`,
            'If a white corner is stuck wrongly in the bottom layer, hold that place at the front right, do the same formula once to lift it out, and put it back properly.',
          ] },
          { type: 'figure', node: <StageFigure stage="corners" gid="cgke" />, caption: 'The end of step 3, seen from the white side. The first row round the sides matches too.' },
          { type: 'callout', tone: 'tip', title: 'Six times and you are home', text: `Do ${alg('cornerRight')} six times in a row and the cube is back where it was. Practise it on a solved cube: after six you know at once whether you made a slip.` },
        ],
      },
      {
        id: 'middle', title: 'Step 4: the edges of the middle layer', level: 'beginner',
        lead: 'Slide the edges without yellow in from the side.',
        blocks: [
          { type: 'p', text: 'Find an edge **without yellow** in the top layer and match its side colour with the centre of that colour. The front now shows an upside-down T. Look at the colour on top of the edge: does it belong to the right face or the left?' },
          { type: 'cards', items: [
            { title: 'In on the right', body: `${alg('middleRight')}`, figure: <BeforeFigure id="middleRight" /> },
            { title: 'In on the left', body: `${alg('middleLeft')} Seen from the front left.`, figure: <BeforeFigure id="middleLeft" /> },
          ] },
          { type: 'callout', tone: 'note', text: 'If every edge on top has yellow but the middle layer is not finished, one is stuck in the wrong place. Hold it at the front right and do the right-hand formula once to take it out.' },
        ],
      },
      {
        id: 'yellow-cross', title: 'Steps 5–6: the yellow cross and its sides', level: 'beginner',
        blocks: [
          { type: 'p', text: `Two layers are done. From here on every formula leaves them alone. Look only at the yellow **edges** on top, find the shape, and use ${alg('yellowCross')}.` },
          { type: 'cards', items: [
            { title: 'A line: once', body: 'Hold the line level, use the formula, and you have the cross.', figure: <TopFigure id="crossLine" yellow="edges" /> },
            { title: 'An L: twice', body: 'Hold the two yellow edges at the **back and left** and the formula makes a line; turn the top to level it and use it again. If no edge is up at all, use it once to get an L.', figure: <TopFigure id="crossAngle" yellow="edges" /> },
          ] },
          { type: 'p', text: `With the cross made, turn the top and compare the sides of the cross with the centres. There is always a position where at least two match. Hold those two at the **back and right**, do ${alg('yellowEdges')}, line up the top, and all four match. If the two are opposite each other, use the formula once from any side and look again.` },
          { type: 'figure', node: <StageFigure stage="yedges" gid="cgee" />, caption: 'The end of step 6. Only four corners to go.' },
        ],
      },
      {
        id: 'yellow-corners', title: 'Steps 7–8: the yellow corners, and done', level: 'beginner',
        blocks: [
          { type: 'steps', items: [
            { title: 'Places first', body: `Find a corner whose three colours belong where it is, even if it is twisted. Hold it at the **front right** and do ${alg('yellowPlaces')}: the other three change places. Not right yet? Once more. If no corner is at home, do it once from any side and one will be.`, figure: <StageFigure stage="yplaces" gid="cgqe" /> },
            { title: 'Turn them one at a time', body: `Hold a corner whose yellow is not on top at the front right and repeat ${alg('yellowFaces')} until yellow is on top. It takes two or four rounds.` },
            { title: 'Bring the next corner by turning only the top', body: 'Do not turn the whole cube. **Keep your hold and turn only the top (U)** to bring the next corner to the front right, then repeat the same formula. After the last corner, line up the top, and the cube is solved!' },
          ] },
          { type: 'callout', tone: 'warn', title: 'It looks broken halfway. Keep going', text: 'During step 8 the lower layers look scrambled. That is normal: as long as you finish every round of the formula, everything comes home together with the last corner. The two usual slips are **stopping in the middle of a round** because yellow is already up, and turning the whole cube.' },
        ],
      },
      {
        id: 'mistakes', title: 'Where people get stuck, and the way out',
        blocks: [
          { type: 'table', head: ['What you see', 'Why', 'What to do'], rows: [
            ['White is full, but the row round it does not match', 'A corner went into the wrong place', 'Take the wrong corner out and redo step 3'],
            ['Only 1 or 3 yellow edges face up', 'Turning can never produce this', 'The cube was taken apart and put together wrongly; reassemble it'],
            ['A single corner is twisted', 'The corner was twisted in its place', 'Twist that corner back gently by hand'],
            ['The lower layers are wrong after step 8', 'A round was cut short, or the whole cube was turned', 'Start again from step 3; it goes quickly'],
          ] },
          { type: 'p', text: 'The second and third rows only happen to real cubes. Puzzlthink Cube is always mixed by turning a solved cube, so it can always be solved.' },
        ],
      },
      {
        id: 'faster', title: 'You can solve it. How to get faster', level: 'intermediate',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Do not stop.** Searching for the next piece costs far more time than slow turning. Turn a little slower and let your eyes run ahead.',
            '**Skip the daisy.** Hold white at the bottom and build the cross directly. The 15 seconds of looking are for planning it.',
            '**Turn the whole cube less.** Every turn of the cube is lost time. That is what the left-hand formulas are for.',
            '**Learn more of the last layer.** The cube formulas article shows how to finish the yellow face in two looks and the places in two more.',
          ] },
          { type: 'p', text: 'Today\'s cube in Puzzlthink Cube is the same cube for everyone, once a day. You have three tries; you look for 15 seconds and the clock runs from your first turn. Your fastest time goes on today\'s ranking and the 3-day ranking. Once you have finished a cube without the guide, give it a try.' },
        ],
      },
    ],
    faq: [
      { q: 'How many formulas do I have to memorise?', a: 'The method here uses the right-hand and left-hand corner formulas, two for the middle layer and four for the yellow layer. The left-hand ones mirror the right-hand ones, so about six are really new.' },
      { q: 'How long until I can solve one?', a: 'It varies, but following along you can finish a cube on the first day. To do it from memory, a little practice over several days works better than one long sitting.' },
      { q: 'Does this work on any mixed cube?', a: 'Yes, on any cube that was mixed by turning. The only exceptions are cubes taken apart and put together wrongly, or with a corner twisted by hand.' },
      { q: 'Can I practise without a real cube?', a: 'The practice mode of Puzzlthink Cube opens in your browser without signing in. GUIDE ON shows the next turn, and if you turn something else it carries on from there.' },
      { q: 'Do I have to start with white?', a: 'Any colour works the same way. Sticking to one makes the pieces easier to find at first, and most people choose white.' },
    ],
    cta: { title: 'Now turn it yourself', body: 'With GUIDE ON the cube itself walks you through these eight steps. No sign-in needed.', button: 'Practise with GUIDE ON' },
    gamePageTitle: 'Puzzlthink Cube: solve a 3×3 cube online',
  },
};

export default guide;
