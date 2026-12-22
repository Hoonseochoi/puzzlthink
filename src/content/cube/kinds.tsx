// 큐브 종류: sizes, other shapes and shape-changing cubes. Facts checked 2026-12-23: official events in the WCA
// Regulations 9b (worldcubeassociation.org/regulations); 3×3 count and "20 turns" at cube20.org; 2×2, Skewb and Pyraminx
// counts at jaapsch.net and speedsolving.com; inventors and years at the puzzles' Wikipedia and speedsolving.com pages.
import { FaceFigure, MirrorFigure, SizeFigure } from '@/components/puzzleCube/CubeFigures';
import type { GuideCopy } from '@/content/guides/types';

export const updated = '2026-12-23';
export const label = { ko: '큐브 칼럼', en: 'CUBE ARTICLE' };

export const ko: GuideCopy = {
  meta: {
    title: '큐브 종류 총정리 — 2×2부터 7×7, 피라밍크스, 메가밍크스, 스큐브, 스퀘어-1, 미러 큐브 | PUZZLTHINK',
    description: '큐브 종류를 한눈에 정리했어요. 2×2·3×3·4×4부터 7×7까지 크기별 차이와 난이도, 피라밍크스·메가밍크스·스큐브·스퀘어-1 같은 특이한 큐브, 미러 큐브처럼 모양이 변하는 큐브, 세계큐브협회(WCA) 공식 종목과 고르는 법까지.',
    keywords: ['큐브 종류', '2x2 큐브', '4x4 큐브', '5x5 큐브', '피라밍크스', '메가밍크스', '스큐브', '스퀘어원', '미러 큐브', '큐브 난이도', '큐브 대회 종목', '큐브 추천'],
  },
  title: '큐브 종류: 2×2부터 모양이 변하는 큐브까지',
  lead: '크기가 다른 것, 모양이 다른 것, 돌리면 모양이 변하는 것.',
  intro: [
    '큐브라고 하면 3×3을 떠올리지만, 돌려서 맞추는 퍼즐은 수백 가지가 넘어요. 다행히 갈래는 단순해요. **층 수가 다른 큐브**, **회전축이 다른 퍼즐**, 그리고 원리는 3×3인데 **생김새만 바꾼 큐브**. 이 세 갈래만 알면 처음 보는 큐브도 어떻게 풀지 짐작할 수 있어요.',
    '세계큐브협회(WCA)의 공식 종목인 것은 따로 표시했어요. 어떤 큐브부터 사면 좋을지는 마지막에 정리했어요.',
  ],
  summary: '크기별 큐브, 피라밍크스와 메가밍크스 같은 다른 모양, 변형 큐브까지. 차이와 난이도, 고르는 법.',
  sections: [
    {
      id: 'sizes', title: '크기가 다른 큐브: 2×2에서 7×7까지',
      lead: '층이 늘어날수록 어려워지지만, 3×3을 풀 줄 알면 나머지는 거의 이어져요.',
      blocks: [
        { type: 'cards', items: [
          { title: '2×2', tag: 'WCA 공식', body: '꼭짓점 8개뿐이라 3×3에서 배운 꼭짓점 공식으로 풀려요. 만들 수 있는 모양은 3,674,160가지이고, 어떤 모양이든 11번 안에 풀 수 있어요. 가운데가 없어서 색 배치를 외우고 있어야 해요.', figure: <SizeFigure n={2} /> },
          { title: '3×3', tag: 'WCA 공식', body: '모든 큐브의 기준이에요. 모양은 43,252,003,274,489,856,000가지. 2010년에 연구자들이 컴퓨터로 모든 경우를 살펴, 어떤 모양이든 20번 안에 풀린다는 것을 보였어요.', figure: <SizeFigure n={3} /> },
          { title: '4×4', tag: 'WCA 공식', body: '한 면의 가운데가 네 조각이고 서로 자리를 바꿔요. 가운데를 모으고 모서리를 둘씩 짝지은 다음 3×3처럼 풀어요. 3×3에는 없는 모양(패리티)이 나와서 공식이 두어 개 더 필요해요.', figure: <SizeFigure n={4} /> },
          { title: '5×5, 6×6, 7×7', tag: 'WCA 공식', body: '4×4와 같은 방법이에요. 홀수인 5×5와 7×7은 한가운데 조각이 고정이라 면의 색을 찾기 쉬워요. 새로 어려워지기보다 오래 걸리는 쪽이에요.', figure: <SizeFigure n={5} /> },
        ] },
        { type: 'callout', tone: 'note', title: '큰 큐브는 3×3으로 줄여서 풀어요', text: '가운데 조각들을 한 덩어리로, 모서리 조각들을 한 줄로 묶고 나면 남는 건 커다란 3×3이에요. 그래서 큰 큐브를 배우기 전에 3×3을 막힘없이 푸는 게 먼저예요.' },
      ],
    },
    {
      id: 'shapes', title: '모양과 회전축이 다른 퍼즐',
      lead: '층을 나누는 방향이 달라서, 3×3 공식이 그대로 통하지 않는 것도 있어요.',
      blocks: [
        { type: 'cards', items: [
          { title: '피라밍크스', tag: 'WCA 공식', body: '정사면체예요. 우베 메페르트가 1970년대 초에 고안했고 1981년에 나왔어요. 네 끝은 혼자 도는 장식에 가까워서, 끝을 빼면 933,120가지로 3×3보다 훨씬 쉬워요. 첫 번째 "다른 모양"으로 좋아요.', figure: <FaceFigure kind="pyraminx" /> },
          { title: '메가밍크스', tag: 'WCA 공식', body: '정십이면체라 면이 12개예요. 겁나는 생김새와 달리 푸는 순서는 3×3의 층별 해법과 비슷하고, 면이 많은 만큼 오래 걸려요. 끈기를 시험하는 퍼즐이에요.', figure: <FaceFigure kind="megaminx" /> },
          { title: '스큐브', tag: 'WCA 공식', body: '겉은 정육면체인데 꼭짓점을 축으로 비스듬히 돌아요. 토니 더럼이 만들었어요. 한 번 돌릴 때마다 큐브의 절반이 움직여서 어지럽지만, 3,149,280가지뿐이고 짧은 공식 하나로 풀 수 있어요.', figure: <FaceFigure kind="skewb" /> },
          { title: '스퀘어-1', tag: 'WCA 공식', body: '1990년에 카렐 흐르셸과 보이테흐 콥스키가 만든 퍼즐이에요. 조각의 각도가 서로 달라서 돌리면 정육면체 모양이 무너져요. 색보다 먼저 모양을 되돌려야 하는 드문 퍼즐이에요.', figure: <FaceFigure kind="square1" /> },
        ] },
        { type: 'p', text: '큐브는 아니지만 양면에 시계가 아홉 개씩 달린 **클락**도 WCA 공식 종목이에요. 바늘을 모두 12시로 맞추면 끝나요.' },
      ],
    },
    {
      id: 'mods', title: '생김새만 바꾼 큐브',
      lead: '대부분 속은 3×3이라 푸는 법도 같아요. 달라지는 건 조각을 알아보는 방법이에요.',
      blocks: [
        { type: 'cards', items: [
          { title: '미러 큐브', body: '색이 하나뿐이고 조각의 두께가 저마다 달라요. 2006년에 다케지 히데토시가 만들었어요. 색 대신 **높이**로 제자리를 찾아요. 섞으면 삐죽삐죽한 조각 작품이 돼요.', figure: <MirrorFigure /> },
          { title: '보이드 큐브', body: '3×3에서 가운데 여섯 조각을 없애고 구멍을 뚫은 큐브예요. 오카모토 가쓰히코가 만들었어요. 가운데가 없어 면의 색을 스스로 정해야 하고, 3×3에서는 나올 수 없는 모양을 만날 때가 있어요.' },
          { title: '기어 큐브', body: '모서리가 톱니라서 한 면을 돌리면 옆 층까지 맞물려 돌아요. 브램 코언의 생각을 바탕으로 오스카 판 데벤터르가 설계했어요. 복잡해 보여도 실제로는 3×3보다 쉬운 편이에요.' },
          { title: '그림이 있는 큐브', body: '면마다 사진이나 화살표가 그려진 3×3이에요. 가운데 조각이 **어느 쪽을 보는지**까지 맞춰야 해서, 보통 큐브에서는 필요 없는 공식이 하나 더 필요해요.' },
        ] },
      ],
    },
    {
      id: 'compare', title: '한눈에 비교하기',
      blocks: [
        { type: 'table', caption: '난이도는 3×3을 풀 줄 아는 사람을 기준으로 한 저희의 평가예요.', head: ['퍼즐', '난이도', '3×3 지식', '이런 분께'], rows: [
          ['2×2', '쉬움', '꼭짓점 공식 그대로', '빨리 하나 완성해 보고 싶은 분'],
          ['피라밍크스', '쉬움', '거의 필요 없음', '아이와 함께, 첫 큐브로'],
          ['스큐브', '보통', '필요 없음', '색다른 움직임이 궁금한 분'],
          ['3×3', '보통', '여기서 시작', '하나만 고른다면'],
          ['미러 큐브', '보통', '그대로', '3×3이 익숙해진 분'],
          ['4×4', '어려움', '필요', '다음 단계를 찾는 분'],
          ['메가밍크스', '어려움', '필요', '오래 붙잡고 있는 걸 좋아하는 분'],
          ['5×5 이상', '어려움', '필요', '4×4가 끝난 분'],
          ['스퀘어-1', '매우 어려움', '별로 도움 안 됨', '새로 배우는 재미를 찾는 분'],
        ] },
      ],
    },
    {
      id: 'events', title: '대회에서는 어떤 큐브를 할까요?',
      blocks: [
        { type: 'p', text: '세계큐브협회(WCA)의 공식 종목은 17개예요. 2×2부터 7×7까지 크기별 종목, 피라밍크스·메가밍크스·스큐브·스퀘어-1·클락, 그리고 3×3을 다르게 푸는 종목(한 손, 눈 가리고, 가장 적은 회전, 눈 가리고 여러 개)과 4×4·5×5 눈 가리고 풀기가 있어요.' },
        { type: 'list', items: [
          '시작하기 전에 살펴보는 시간은 **15초 안쪽**이에요. 퍼즐띵크 큐브의 챌린지도 같은 15초를 써요.',
          '많은 종목이 다섯 번 풀어서 가장 빠른 것과 가장 느린 것을 빼고 평균을 내요.',
          '섞는 순서는 컴퓨터가 정하고, 같은 조의 참가자는 같은 모양을 받아요.',
        ] },
      ],
    },
    {
      id: 'history', title: '큐브는 어디서 왔을까요?',
      blocks: [
        { type: 'p', text: '3×3 큐브는 1974년 헝가리 부다페스트의 건축학 교수 에르뇌 루비크가 만들었어요. 1977년에 부다페스트에서 먼저 팔리기 시작했고, 1980년에 세계로 나가면서 큰 유행이 됐어요. 1982년에는 부다페스트에서 첫 세계 대회가 열렸고, 미국의 민 타이가 22.95초로 우승했어요.' },
        { type: 'p', text: '그 뒤로 자석이 든 큐브처럼 도구가 좋아지고 해법이 인터넷으로 퍼지면서 기록은 몰라보게 빨라졌어요. 지금의 공식 기록은 WCA 누리집에서 종목별로 볼 수 있어요.' },
      ],
    },
    {
      id: 'choose', title: '처음 산다면: 고르는 법',
      blocks: [
        { type: 'list', ordered: true, items: [
          '**3×3 하나면 충분해요.** 배운 것이 다른 큐브로 가장 많이 이어져요.',
          '**자석이 든 제품이 편해요.** 층이 제자리에 딱 멈춰서 어긋난 채로 돌리다 걸리는 일이 줄어요. 비싼 것일 필요는 없어요.',
          '**스티커 대신 색 플라스틱.** 벗겨질 일이 없어요.',
          '**색을 구분하기 어렵다면** 무늬가 있는 제품을 고르세요. 퍼즐띵크 큐브에서는 설정의 "색마다 무늬 넣기"를 켜면 돼요.',
        ] },
        { type: 'callout', tone: 'tip', title: '사기 전에 먼저 돌려 보세요', text: '3×3이 나와 맞는지 궁금하면 브라우저에서 먼저 해 볼 수 있어요. 가이드를 켜면 첫날에도 한 개를 끝까지 맞출 수 있어요.' },
      ],
    },
  ],
  faq: [
    { q: '가장 쉬운 큐브는 무엇인가요?', a: '피라밍크스와 2×2예요. 피라밍크스는 끝을 뺀 모양이 933,120가지, 2×2는 3,674,160가지로 3×3보다 훨씬 적고, 외울 공식도 짧아요.' },
    { q: '3×3을 풀 줄 알면 4×4도 풀 수 있나요?', a: '거의 그래요. 가운데를 모으고 모서리를 짝짓는 두 단계를 더 배우면 나머지는 3×3이에요. 4×4에서만 나오는 패리티 공식이 추가로 필요해요.' },
    { q: '미러 큐브는 어떻게 푸나요?', a: '3×3과 완전히 같은 방법으로 풀려요. 색 대신 조각의 두께를 보고 제자리를 찾는다는 점만 달라요.' },
    { q: '큐브는 정말 20번 안에 풀 수 있나요?', a: '네. 2010년에 모든 경우를 확인한 결과, 어떤 3×3이든 20번 안에 풀 수 있어요. 180도 회전도 한 번으로 세는 방식이에요. 다만 그 길은 컴퓨터가 찾은 것이고, 사람이 쓰는 입문 해법은 보통 100번이 넘어요.' },
  ],
  cta: { title: '모든 큐브의 기준, 3×3부터', body: '설치도 로그인도 없이 바로 돌려 볼 수 있어요. 처음이라면 GUIDE ON과 함께 시작하세요.', button: '3×3 돌려 보기' },
};

export const en: GuideCopy = {
  meta: {
    title: 'Kinds of Cubes: 2×2 to 7×7, Pyraminx, Megaminx, Skewb, Square-1 and Mirror Cubes | PUZZLTHINK',
    description: 'A tour of twisty puzzles: how 2×2, 3×3, 4×4 and bigger cubes differ and how hard they are, the odd shapes (Pyraminx, Megaminx, Skewb, Square-1), cubes that change shape like the mirror cube, the official WCA events, and how to choose your first one.',
    keywords: ['types of cubes', 'kinds of twisty puzzles', '2x2 cube', '4x4 cube', 'Pyraminx', 'Megaminx', 'Skewb', 'Square-1', 'mirror cube', 'WCA events', 'which cube to buy first'],
  },
  title: 'Kinds of cubes: from 2×2 to the ones that change shape',
  lead: 'Different sizes, different shapes, and some that lose their shape as you turn them.',
  intro: [
    'Say "cube" and people think of the 3×3, yet there are hundreds of puzzles solved by turning. The family tree is simple, though: cubes with **more or fewer layers**, puzzles with **different axes**, and cubes that are 3×3 inside but **look like something else**. Know these three branches and you can guess how to tackle a puzzle you have never seen.',
    'Those that are official events of the World Cube Association (WCA) are marked. At the end we sum up which one to buy first.',
  ],
  summary: 'Cubes by size, other shapes such as the Pyraminx and Megaminx, and shape-shifters: how they differ, how hard they are, and how to choose.',
  sections: [
    {
      id: 'sizes', title: 'By size: from 2×2 to 7×7',
      lead: 'More layers mean more work, but once you can solve a 3×3 most of it carries over.',
      blocks: [
        { type: 'cards', items: [
          { title: '2×2', tag: 'WCA EVENT', body: 'Eight corners and nothing else, so the corner formulas of the 3×3 solve it. It has 3,674,160 positions and any of them can be solved in 11 turns or fewer. There are no centres, so you need to know the colour scheme.', figure: <SizeFigure n={2} /> },
          { title: '3×3', tag: 'WCA EVENT', body: 'The yardstick for all the others, with 43,252,003,274,489,856,000 positions. In 2010 researchers checked every case by computer and showed that any position can be solved in 20 turns or fewer.', figure: <SizeFigure n={3} /> },
          { title: '4×4', tag: 'WCA EVENT', body: 'Each centre is four pieces that move around. You gather the centres, pair up the edges, and then solve it like a 3×3. It has positions a 3×3 never shows (parity), so you need a couple of extra formulas.', figure: <SizeFigure n={4} /> },
          { title: '5×5, 6×6, 7×7', tag: 'WCA EVENT', body: 'The same method as the 4×4. The odd sizes, 5×5 and 7×7, have a fixed middle piece on each face, which tells you its colour. They are longer rather than harder.', figure: <SizeFigure n={5} /> },
        ] },
        { type: 'callout', tone: 'note', title: 'Big cubes are reduced to a 3×3', text: 'Join the centre pieces into one block and the edge pieces into one bar, and what is left is a large 3×3. So get comfortable with the 3×3 before you go bigger.' },
      ],
    },
    {
      id: 'shapes', title: 'Other shapes, other axes',
      lead: 'These are cut in different directions, so 3×3 formulas do not always carry over.',
      blocks: [
        { type: 'cards', items: [
          { title: 'Pyraminx', tag: 'WCA EVENT', body: 'A tetrahedron, devised by Uwe Mèffert in the early 1970s and released in 1981. The four tips turn by themselves and hardly count; without them it has 933,120 positions, far easier than a 3×3. A good first "other shape".', figure: <FaceFigure kind="pyraminx" /> },
          { title: 'Megaminx', tag: 'WCA EVENT', body: 'A dodecahedron with twelve faces. It looks frightening, but the order of solving is much like the layer method of a 3×3; there is simply a lot of it. A test of patience.', figure: <FaceFigure kind="megaminx" /> },
          { title: 'Skewb', tag: 'WCA EVENT', body: 'A cube on the outside that turns at a slant, around its corners. Tony Durham invented it. Half the puzzle moves with every turn, which is dizzying, but it has only 3,149,280 positions and can be solved with one short formula.', figure: <FaceFigure kind="skewb" /> },
          { title: 'Square-1', tag: 'WCA EVENT', body: 'Invented in 1990 by Karel Hršel and Vojtěch Kopský. Its pieces have different angles, so turning it breaks the cube shape. It is one of the rare puzzles where you restore the shape before the colours.', figure: <FaceFigure kind="square1" /> },
        ] },
        { type: 'p', text: 'Not a cube at all, but also a WCA event: the **Clock**, with nine dials on each side. Set every hand to twelve and you are done.' },
      ],
    },
    {
      id: 'mods', title: 'The same cube in disguise',
      lead: 'Most are 3×3 cubes inside and solve the same way. What changes is how you recognise a piece.',
      blocks: [
        { type: 'cards', items: [
          { title: 'Mirror cube', body: 'One colour, and pieces of different thickness. Hidetoshi Takeji invented it in 2006. You find a piece’s place by its **height** instead of its colour, and a mixed one looks like a jagged sculpture.', figure: <MirrorFigure /> },
          { title: 'Void cube', body: 'A 3×3 with its six centres removed, leaving holes right through. Katsuhiko Okamoto invented it. You have to decide the colour of each face yourself, and now and then you meet a position a 3×3 cannot have.' },
          { title: 'Gear cube', body: 'Its edges are gears, so turning one face drives the layer next to it. Oskar van Deventer designed it from an idea by Bram Cohen. It looks complicated and is in fact easier than a 3×3.' },
          { title: 'Picture cubes', body: 'A 3×3 with photos or arrows on its faces. The centres must also **point the right way**, which takes one more formula that a normal cube never needs.' },
        ] },
      ],
    },
    {
      id: 'compare', title: 'Side by side',
      blocks: [
        { type: 'table', caption: 'The difficulty is our own estimate, for someone who can solve a 3×3.', head: ['Puzzle', 'Difficulty', '3×3 knowledge', 'Good for'], rows: [
          ['2×2', 'Easy', 'Corner formulas as they are', 'Finishing something soon'],
          ['Pyraminx', 'Easy', 'Hardly needed', 'A first puzzle, or one to share with a child'],
          ['Skewb', 'Medium', 'Not needed', 'Trying a different kind of turning'],
          ['3×3', 'Medium', 'This is where it starts', 'If you only choose one'],
          ['Mirror cube', 'Medium', 'All of it', 'Those at home with a 3×3'],
          ['4×4', 'Hard', 'Needed', 'The next step up'],
          ['Megaminx', 'Hard', 'Needed', 'People who enjoy a long solve'],
          ['5×5 and up', 'Hard', 'Needed', 'When the 4×4 is done'],
          ['Square-1', 'Very hard', 'Little help', 'Learning something new from scratch'],
        ] },
      ],
    },
    {
      id: 'events', title: 'Which cubes are used in competitions?',
      blocks: [
        { type: 'p', text: 'The World Cube Association has 17 official events: every size from 2×2 to 7×7; Pyraminx, Megaminx, Skewb, Square-1 and Clock; and other ways of solving a 3×3 (one-handed, blindfolded, in the fewest moves, several blindfolded), plus the 4×4 and 5×5 blindfolded.' },
        { type: 'list', items: [
          'You may look at the puzzle for **under 15 seconds** before you start. The challenge in Puzzlthink Cube uses the same 15 seconds.',
          'In many events you solve five times, the best and the worst are dropped, and the rest are averaged.',
          'A computer chooses the scrambles, and everyone in a group gets the same ones.',
        ] },
      ],
    },
    {
      id: 'history', title: 'Where did the cube come from?',
      blocks: [
        { type: 'p', text: 'The 3×3 cube was made in 1974 by Ernő Rubik, a professor of architecture in Budapest, Hungary. It first went on sale in Budapest in 1977 and became a craze when it reached the rest of the world in 1980. The first world championship took place in Budapest in 1982; Minh Thai of the United States won it with 22.95 seconds.' },
        { type: 'p', text: 'Since then better hardware, such as cubes with magnets, and methods shared online have made times unrecognisably faster. The current records for every event are on the WCA website.' },
      ],
    },
    {
      id: 'choose', title: 'Buying your first one',
      blocks: [
        { type: 'list', ordered: true, items: [
          '**One 3×3 is enough.** What you learn on it carries over to more puzzles than anything else.',
          '**Magnets help.** Layers stop where they should, so you jam it less often. It does not have to be expensive.',
          '**Coloured plastic instead of stickers.** Nothing to peel off.',
          '**If colours are hard to tell apart,** choose one with textures or symbols. In Puzzlthink Cube, turn on "A mark on every colour" in the settings.',
        ] },
        { type: 'callout', tone: 'tip', title: 'Turn one before you buy one', text: 'Not sure the 3×3 is for you? Try it in your browser first. With the guide on you can finish a cube on your first day.' },
      ],
    },
  ],
  faq: [
    { q: 'Which cube is the easiest?', a: 'The Pyraminx and the 2×2. Leaving out its tips, the Pyraminx has 933,120 positions and the 2×2 has 3,674,160, both far fewer than a 3×3, and their formulas are short.' },
    { q: 'If I can solve a 3×3, can I solve a 4×4?', a: 'Nearly. Learn two more stages, gathering the centres and pairing the edges, and the rest is a 3×3. You also need the parity formulas that only the 4×4 has.' },
    { q: 'How do you solve a mirror cube?', a: 'Exactly like a 3×3. The only difference is that you find a piece’s place by its thickness instead of its colour.' },
    { q: 'Can a cube really be solved in 20 turns?', a: 'Yes. In 2010 every case was checked, and any 3×3 can be solved in 20 turns or fewer, counting a half turn as one. A computer finds those solutions; the beginner’s method usually takes more than 100 turns.' },
  ],
  cta: { title: 'Start with the yardstick, the 3×3', body: 'Turn one right now, with nothing to install and no sign-in. If it is your first, start with GUIDE ON.', button: 'Turn a 3×3' },
};
