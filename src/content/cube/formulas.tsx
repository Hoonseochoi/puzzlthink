// 큐브 공식: the notation, the beginner's set and the next step for the last layer. Every formula is printed from
// src/lib/cube/formulas.ts and tested in the engine (scripts/puzzle-cube/formulas.test.ts); the pictures are the cubes
// those formulas finish.
import { PatternFigure, TopFigure, TurnGrid, BeforeFigure, alg } from '@/components/puzzleCube/CubeFigures';
import type { GuideCard, GuideCopy } from '@/content/guides/types';
import type { AlgId } from '@/lib/cube/formulas';

const top = (id: AlgId, title: string, note: string, yellow: boolean | 'edges' = true): GuideCard => ({ title, body: `${alg(id)} ${note}`, figure: <TopFigure id={id} yellow={yellow} /> });
const ALL = ['U', 'D', 'R', 'L', 'F', 'B'].flatMap((f) => [f, `${f}'`]);

export const updated = '2026-12-23';
export const label = { ko: '큐브 칼럼', en: 'CUBE ARTICLE' };

export const ko: GuideCopy = {
  meta: {
    title: '큐브 공식 모음 — 3×3 큐브 기호 읽는 법, 기본 공식, 마지막 층 공식 (그림) | PUZZLTHINK',
    description: '3×3 큐브 공식을 그림과 함께 모았어요. U D L R F B 기호 읽는 법, 초보가 먼저 외울 공식, 노란 면을 두 번에 끝내는 공식, 자리를 맞추는 공식, 체커보드 같은 무늬 공식까지. 모든 공식은 게임 엔진에서 직접 돌려 확인했어요.',
    keywords: ['큐브 공식', '3x3 큐브 공식', '큐브 기호', '큐브 회전 기호', '큐브 마지막 층 공식', '큐브 OLL', '큐브 PLL', '2look OLL', '2look PLL', '큐브 무늬 공식', '큐브 체크무늬'],
  },
  title: '큐브 공식: 기호 읽기부터 마지막 층까지',
  lead: '그림을 보고 고르고, 그대로 돌리면 돼요.',
  intro: [
    '큐브 공식은 "이런 모양일 때 이렇게 돌리면 저렇게 바뀐다"를 적어 둔 것이에요. 외우는 양보다 **언제 쓰는지**를 아는 게 먼저라서, 이 글은 공식마다 쓰기 직전의 모양을 그림으로 붙였어요. 그림은 퍼즐띵크 큐브의 엔진이 공식을 거꾸로 돌려 그린 실제 큐브예요.',
    '처음이라면 **큐브 맞추는 법** 칼럼을 먼저 보고 오세요. 이미 한 번 맞춰 봤다면, 여기서 마지막 층 공식을 하나씩 늘려 가면 돼요.',
  ],
  summary: '회전 기호, 입문 공식, 두 번에 끝내는 노란 면과 자리 공식, 무늬 공식까지 그림으로 정리했어요.',
  sections: [
    {
      id: 'notation', title: '회전 기호 읽는 법',
      lead: '여섯 글자와 두 가지 표시가 전부예요.',
      blocks: [
        { type: 'figure', wide: true, node: <TurnGrid turns={ALL} names={{ U: '윗면 시계 방향', "U'": '윗면 반대로', D: '아랫면 시계 방향', "D'": '아랫면 반대로', R: '오른쪽 위로', "R'": '오른쪽 아래로', L: '왼쪽 아래로', "L'": '왼쪽 위로', F: '앞면 시계 방향', "F'": '앞면 반대로', B: '뒷면 시계 방향', "B'": '뒷면 반대로' }} />, caption: '시계 방향은 언제나 그 면을 마주 보고 따져요. 그래서 L과 B는 앞에서 보면 반대로 도는 것처럼 보여요.' },
        { type: 'table', head: ['표시', '뜻', '예'], rows: [
          ['글자만', '그 면을 시계 방향으로 90도', 'R'],
          ["작은따옴표 '", '시계 반대 방향으로 90도 (프라임이라고 읽어요)', "R'"],
          ['2', '180도. 어느 쪽으로 돌려도 같아요', 'R2'],
          ['괄호 ( )', '한 덩어리로 외우라는 표시예요. 도는 순서는 그대로예요', "(R U R' U')"],
          ['x, y, z', '큐브를 통째로 돌리기. R, U, F와 같은 방향이에요', 'y'],
          ['M, E, S', '가운데 층 돌리기. 이 글에서는 쓰지 않아요', 'M2'],
        ] },
        { type: 'callout', tone: 'tip', title: '퍼즐띵크 큐브의 키보드도 같은 글자예요', text: '컴퓨터에서는 U D L R F B 키가 그대로 그 면이고, Shift를 함께 누르면 작은따옴표가 붙은 회전이에요. 공식을 읽으면서 그대로 눌러 볼 수 있어요.' },
      ],
    },
    {
      id: 'basic', title: '먼저 외울 공식: 아래 두 층', level: 'beginner',
      lead: '모두 노란 면을 위로 들고 써요. 회색은 아직 신경 쓰지 않아도 되는 조각이에요. 왼쪽 공식은 오른쪽 공식의 거울이에요.',
      blocks: [
        { type: 'cards', items: [
          { title: '흰 꼭짓점, 오른쪽', body: `${alg('cornerRight')} 큐브에서 가장 많이 쓰는 네 번이에요. 여섯 번 되풀이하면 처음으로 돌아와요.`, figure: <BeforeFigure id="cornerRight" /> },
          { title: '흰 꼭짓점, 왼쪽', body: `${alg('cornerLeft')} 왼손으로 같은 일을 해요. 그림은 왼쪽 앞에서 본 모습이에요.`, figure: <BeforeFigure id="cornerLeft" /> },
          { title: '가운데 층, 오른쪽으로', body: `${alg('middleRight')} 앞의 넷은 오른쪽, 뒤의 넷은 앞면을 써요.`, figure: <BeforeFigure id="middleRight" /> },
          { title: '가운데 층, 왼쪽으로', body: `${alg('middleLeft')} 위 공식을 좌우로 뒤집은 모양이고, 그림은 왼쪽 앞에서 본 모습이에요.`, figure: <BeforeFigure id="middleLeft" /> },
        ] },
      ],
    },
    {
      id: 'cross', title: '노란 면 첫 번째: 십자 만들기', level: 'beginner',
      lead: '모서리 네 개의 노란색만 봐요. 그림은 위에서 내려다본 모습이고, 아래쪽이 앞이에요.',
      blocks: [
        { type: 'cards', items: [
          top('crossLine', '가로 한 줄', '줄을 가로로 들어요.', 'edges'),
          top('crossAngle', 'ㄱ자', '노란 모서리를 뒤와 왼쪽에 두어요. 한 번에 십자가 돼요.', 'edges'),
          top('crossDot', '하나도 없을 때', '위의 두 공식을 이어 붙인 거예요. 사이에 U2만 들어가요.', 'edges'),
        ] },
      ],
    },
    {
      id: 'orient', title: '노란 면 두 번째: 꼭짓점 뒤집기', level: 'intermediate',
      lead: '십자가 된 뒤에 나올 수 있는 모양은 일곱 가지뿐이에요. 하나를 골라 한 번 쓰면 윗면이 모두 노란색이 돼요.',
      blocks: [
        { type: 'cards', items: [
          top('sune', '노란 꼭짓점 1개 (오른손)', '노란 꼭짓점을 앞 왼쪽에 두어요. 앞면 오른쪽 위에 노란색이 보여요. 영어권에서는 Sune이라고 불러요.'),
          top('antisune', '노란 꼭짓점 1개 (반대)', '노란 꼭짓점을 뒤 오른쪽에 두어요. 바로 위 공식을 거꾸로 돌린 거예요.'),
          top('ocLights', '헤드라이트', '앞면에 노란색 두 개가 나란히 보이게 들어요.'),
          top('ocT', '옆으로 나란히', '노란 꼭짓점 두 개를 오른쪽에 두어요. 앞과 뒤에 노란색이 하나씩 있어요.'),
          top('ocBow', '대각선', '노란 꼭짓점이 뒤 오른쪽과 앞 왼쪽에 오게 들고, 앞면 오른쪽 위에 노란색이 있는지 확인해요.'),
          top('ocH', '0개, 앞뒤로 두 개씩', '앞면과 뒷면에 노란색이 두 개씩 보이게 들어요. 네 번짜리 첫 공식을 세 번 잇고 앞뒤에 F와 F\'를 붙인 거예요.'),
          top('ocPi', '0개, 왼쪽에 두 개', '왼쪽 면에 노란색 두 개가 나란히 오게 들어요.'),
        ] },
        { type: 'callout', tone: 'note', title: '두 개만 먼저 외워도 돼요', text: '노란 꼭짓점 1개짜리 공식만 알아도, 다른 모양에서 그 공식을 한두 번 더 써서 노란 면을 끝낼 수 있어요. 자주 만나는 모양부터 하나씩 늘리세요.' },
      ],
    },
    {
      id: 'permute', title: '마지막: 자리 맞추기', level: 'advanced',
      lead: '윗면은 노란색으로 다 찼고, 이제 자리만 바꿔요. 꼭짓점을 먼저, 모서리를 나중에 맞춰요.',
      blocks: [
        { type: 'h3', text: '꼭짓점 자리' },
        { type: 'cards', items: [
          top('permT', '옆면에 같은 색 꼭짓점 한 쌍이 있을 때', '그 한 쌍을 왼쪽 면에 두고 써요. 오른쪽 두 꼭짓점이 자리를 바꿔요.', false),
          top('permY', '같은 색 한 쌍이 없을 때', '대각선 두 꼭짓점이 자리를 바꿔요. 어느 쪽에서 써도 돼요.', false),
        ] },
        { type: 'h3', text: '모서리 자리' },
        { type: 'cards', items: [
          top('permUa', '셋이 도는 모양, 한쪽', '다 맞은 면을 뒤에 두고, 앞 모서리가 오른쪽 자리로 가야 할 때 써요.', false),
          top('permUb', '셋이 도는 모양, 반대쪽', '다 맞은 면을 뒤에 두고, 앞 모서리가 왼쪽 자리로 가야 할 때 써요.', false),
          top('permH', '마주 보는 것끼리', '앞과 뒤, 왼쪽과 오른쪽이 서로 바뀌어요. 한 바퀴 어디에서 써도 같아요.', false),
          top('permZ', '이웃한 것끼리', '이웃한 모서리끼리 둘씩 바뀌어요. 쓰고 나서 윗면을 돌려 맞춰요.', false),
        ] },
        { type: 'p', text: '여기까지 익히면 마지막 층을 길어도 네 번의 공식으로 끝내요. 스피드 큐빙에서는 노란 면을 한 번에 끝내는 공식 57가지(OLL), 자리를 한 번에 끝내는 공식 21가지(PLL)를 통째로 외우기도 하지만, 이 글의 공식만으로도 1분 안쪽을 충분히 노릴 수 있어요.' },
      ],
    },
    {
      id: 'patterns', title: '심심할 때: 무늬 만들기',
      lead: '맞춘 큐브에서 시작해요. 되돌리고 싶으면 거꾸로 돌리면 돼요.',
      blocks: [
        { type: 'cards', items: [
          { title: '체커보드', body: `${alg('checker')} 여섯 면을 모두 두 번씩 돌리기만 해도 나와요.`, figure: <PatternFigure id="checker" /> },
          { title: '여섯 개의 점', body: `${alg('dots')} 가운데만 다른 색이 돼요.`, figure: <PatternFigure id="dots" /> },
          { title: '큐브 속의 큐브', body: `${alg('cubeInCube')} 귀퉁이에 작은 큐브가 들어앉은 것처럼 보여요.`, figure: <PatternFigure id="cubeInCube" /> },
          { title: '슈퍼플립', body: `${alg('superflip')} 모서리 12개가 모두 제자리에서 뒤집혀 있어요. 풀려면 최소 20번을 돌려야 한다는 것이 처음으로 증명된 모양이에요.`, figure: <PatternFigure id="superflip" /> },
        ] },
      ],
    },
    {
      id: 'practice', title: '공식을 손에 익히는 법',
      blocks: [
        { type: 'list', items: [
          '**두세 덩어리로 끊어요.** 괄호로 묶은 곳이 한 번에 돌리는 덩어리예요. 글자보다 손의 움직임으로 기억돼요.',
          '**맞춘 큐브에서 연습해요.** 같은 공식을 되풀이하면 언젠가 꼭 처음으로 돌아와요. 첫 공식은 6번이고, R과 U만 번갈아 돌리면 105번이에요.',
          '**마지막 층만 섞어요.** 퍼즐띵크 큐브의 연습 모드에서 다시 섞기 → **마지막 층만**을 고르면 아래 두 층은 맞춰 둔 채로 나와요. 이 글의 공식을 바로 써 볼 수 있어요.',
        ] },
      ],
    },
  ],
  faq: [
    { q: '큐브 공식의 작은따옴표는 무슨 뜻인가요?', a: '그 면을 시계 반대 방향으로 90도 돌리라는 뜻이에요. R은 오른쪽 면을 시계 방향으로, R\'는 반대 방향으로 돌려요.' },
    { q: 'OLL과 PLL이 뭔가요?', a: '마지막 층을 두 단계로 끝내는 방법이에요. OLL은 윗면을 한 색으로 만드는 단계, PLL은 색은 그대로 두고 자리를 맞추는 단계예요. 이 글은 각각을 두 번에 나눠 끝내는, 외울 양이 적은 방법을 실었어요.' },
    { q: '공식을 몇 개 외우면 1분 안에 들 수 있나요?', a: '개수보다 멈추지 않는 게 중요해요. 이 글의 마지막 층 공식 열여섯 가지를 알면 공식이 부족해서 느린 일은 거의 없고, 그다음은 다음 조각을 미리 찾는 연습이에요.' },
    { q: '공식대로 했는데 다른 모양이 나와요.', a: '대부분은 드는 방향이 다르거나 L, B의 방향을 반대로 돌린 경우예요. 그림과 똑같이 든 다음 한 덩어리씩 천천히 돌려 보세요.' },
  ],
  cta: { title: '공식을 바로 돌려 보세요', body: '연습 모드는 로그인 없이 열려요. 마지막 층만 섞어서 공식 하나를 골라 되풀이해 보세요.', button: '연습하러 가기' },
};

export const en: GuideCopy = {
  meta: {
    title: '3×3 Cube Formulas: Notation, Beginner Algorithms and the Last Layer, with Pictures | PUZZLTHINK',
    description: 'The 3×3 cube algorithms you need, each with a picture of when to use it: how to read U D L R F B, the beginner’s formulas, the yellow face in two looks, placing the last pieces, and patterns such as the checkerboard. Every one was run and checked in our game’s own engine.',
    keywords: ['cube formulas', '3x3 cube algorithms', 'cube notation', 'cube moves', '2 look OLL', '2 look PLL', 'last layer algorithms', 'cube patterns', 'checkerboard cube pattern', 'beginner cube algorithms'],
  },
  title: 'Cube formulas: from reading the notation to the last layer',
  lead: 'Find the picture that matches, and turn what it says.',
  intro: [
    'A cube formula says: when it looks like this, turn that, and it becomes this. Knowing **when to use it** matters more than knowing many, so every formula here comes with a picture of the cube just before it. The pictures are real cubes: the engine of Puzzlthink Cube ran each formula backwards to draw them.',
    'New to this? Read **how to solve a cube** first. If you have solved one already, add the last-layer formulas here one at a time.',
  ],
  summary: 'Turn notation, the beginner’s set, the yellow face and the last places in two looks each, and patterns, all in pictures.',
  sections: [
    {
      id: 'notation', title: 'How to read the letters',
      lead: 'Six letters and two marks, that is all.',
      blocks: [
        { type: 'figure', wide: true, node: <TurnGrid turns={ALL} names={{ U: 'top clockwise', "U'": 'top, other way', D: 'bottom clockwise', "D'": 'bottom, other way', R: 'right side up', "R'": 'right side down', L: 'left side down', "L'": 'left side up', F: 'front clockwise', "F'": 'front, other way', B: 'back clockwise', "B'": 'back, other way' }} />, caption: 'Clockwise always means as you look straight at that face. That is why L and B seem to go the other way when seen from the front.' },
        { type: 'table', head: ['Mark', 'Meaning', 'Example'], rows: [
          ['Letter alone', 'That face 90° clockwise', 'R'],
          ["Apostrophe '", '90° counterclockwise (read “prime”)', "R'"],
          ['2', '180°; the direction makes no difference', 'R2'],
          ['Brackets ( )', 'Learn these as one chunk; the order stays the same', "(R U R' U')"],
          ['x, y, z', 'Turn the whole cube, the way R, U and F go', 'y'],
          ['M, E, S', 'Turn a middle layer; not used here', 'M2'],
        ] },
        { type: 'callout', tone: 'tip', title: 'The keyboard in Puzzlthink Cube uses the same letters', text: 'On a computer the U D L R F B keys are those faces, and Shift adds the apostrophe. You can read a formula and type it straight in.' },
      ],
    },
    {
      id: 'basic', title: 'Learn these first: the two lower layers', level: 'beginner',
      lead: 'Hold yellow on top for all of them. Grey pieces do not matter yet. The left-hand ones mirror the right-hand ones.',
      blocks: [
        { type: 'cards', items: [
          { title: 'White corner, on the right', body: `${alg('cornerRight')} The four most-used turns in cubing. Six rounds bring you back to the start.`, figure: <BeforeFigure id="cornerRight" /> },
          { title: 'White corner, on the left', body: `${alg('cornerLeft')} The same job with the left hand, seen from the front left.`, figure: <BeforeFigure id="cornerLeft" /> },
          { title: 'Middle layer, to the right', body: `${alg('middleRight')} The first four turns use the right side, the last four the front.`, figure: <BeforeFigure id="middleRight" /> },
          { title: 'Middle layer, to the left', body: `${alg('middleLeft')} The formula above with left and right swapped, seen from the front left.`, figure: <BeforeFigure id="middleLeft" /> },
        ] },
      ],
    },
    {
      id: 'cross', title: 'The yellow face, look one: the cross', level: 'beginner',
      lead: 'Look only at the yellow of the four edges. The pictures look down on the top, with the front at the bottom.',
      blocks: [
        { type: 'cards', items: [
          top('crossLine', 'A line', 'Hold the line level.', 'edges'),
          top('crossAngle', 'An L', 'Yellow edges at the back and left. It makes the cross in one go.', 'edges'),
          top('crossDot', 'None at all', 'The two formulas above joined together, with a U2 in between.', 'edges'),
        ] },
      ],
    },
    {
      id: 'orient', title: 'The yellow face, look two: the corners', level: 'intermediate',
      lead: 'With the cross made, only seven shapes are possible. Pick yours, use its formula once, and the whole top is yellow.',
      blocks: [
        { type: 'cards', items: [
          top('sune', 'One yellow corner (right hand)', 'Hold it at the front left; the front shows yellow at its top right. Cubers call it Sune.'),
          top('antisune', 'One yellow corner (the other way)', 'Hold it at the back right. This is the formula above run backwards.'),
          top('ocLights', 'Headlights', 'Hold the two yellow stickers that sit side by side in front.'),
          top('ocT', 'Side by side', 'Both yellow corners on the right, with one yellow sticker in front and one at the back.'),
          top('ocBow', 'Diagonal', 'Yellow corners at the back right and front left, and yellow at the top right of the front.'),
          top('ocH', 'None, two in front and two behind', 'Hold two yellow stickers in front and two at the back. It is the four-turn formula three times over, between an F and an F\'.'),
          top('ocPi', 'None, two on the left', 'Hold the pair of yellow stickers on the left side.'),
        ] },
        { type: 'callout', tone: 'note', title: 'You can start with fewer', text: 'With just the one-corner formulas you can still finish the yellow face from any other shape by using them once or twice more. Add the shapes you meet most often, one at a time.' },
      ],
    },
    {
      id: 'permute', title: 'The end: putting the pieces in place', level: 'advanced',
      lead: 'The top is all yellow, and only places are left. Corners first, then edges.',
      blocks: [
        { type: 'h3', text: 'Places of the corners' },
        { type: 'cards', items: [
          top('permT', 'One side has two corners of the same colour', 'Hold that pair on the left. The two corners on the right change places.', false),
          top('permY', 'No side has a matching pair', 'Two diagonal corners change places. Any side will do.', false),
        ] },
        { type: 'h3', text: 'Places of the edges' },
        { type: 'cards', items: [
          top('permUa', 'Three go round, one way', 'Hold the finished side at the back; use this when the front edge belongs on the right.', false),
          top('permUb', 'Three go round, the other way', 'Finished side at the back, and the front edge belongs on the left.', false),
          top('permH', 'Opposite edges swap', 'Front with back, left with right. It works from any side.', false),
          top('permZ', 'Neighbours swap', 'Neighbouring edges swap in pairs. Line up the top afterwards.', false),
        ] },
        { type: 'p', text: 'With these, the last layer never takes more than four formulas. Speedcubers go on to learn 57 formulas that finish the yellow face in one look (OLL) and 21 that finish the places in one (PLL), but the set here is plenty for solving in under a minute.' },
      ],
    },
    {
      id: 'patterns', title: 'For fun: patterns',
      lead: 'Start from a solved cube. To undo one, run it backwards.',
      blocks: [
        { type: 'cards', items: [
          { title: 'Checkerboard', body: `${alg('checker')} Just a half turn of every face.`, figure: <PatternFigure id="checker" /> },
          { title: 'Six dots', body: `${alg('dots')} Only the centres change colour.`, figure: <PatternFigure id="dots" /> },
          { title: 'Cube in a cube', body: `${alg('cubeInCube')} It looks as if a small cube sits in the corner.`, figure: <PatternFigure id="cubeInCube" /> },
          { title: 'Superflip', body: `${alg('superflip')} All 12 edges are flipped in their places. It was the first position proved to need 20 turns.`, figure: <PatternFigure id="superflip" /> },
        ] },
      ],
    },
    {
      id: 'practice', title: 'Getting a formula into your fingers',
      blocks: [
        { type: 'list', items: [
          '**Break it into two or three chunks.** Brackets mark turns that flow together. Your hands remember movements, not letters.',
          '**Practise on a solved cube.** Repeat any formula and the cube always comes back in the end: after 6 rounds for the first one here, and after 105 if you just alternate R and U.',
          '**Mix the last layer only.** In the practice mode of Puzzlthink Cube choose Mix again → **Last layer only**: the two lower layers stay solved, and you can use these formulas at once.',
        ] },
      ],
    },
  ],
  faq: [
    { q: 'What does the apostrophe mean in cube notation?', a: 'Turn that face 90° counterclockwise. R turns the right face clockwise, R\' turns it the other way.' },
    { q: 'What are OLL and PLL?', a: 'The two halves of the last layer. OLL makes the top one colour, and PLL then puts the pieces in their places. This article does each in two looks, which needs far fewer formulas.' },
    { q: 'How many formulas do I need to get under a minute?', a: 'Not stopping matters more than the number. With the sixteen last-layer formulas here you will rarely be slow for lack of a formula; after that it is about spotting the next piece early.' },
    { q: 'I followed the formula and got something else.', a: 'Usually the cube was held differently, or L or B went the wrong way. Hold it exactly as in the picture and go one chunk at a time.' },
  ],
  cta: { title: 'Try a formula right now', body: 'Practice opens without signing in. Mix the last layer only, pick one formula, and repeat it.', button: 'Go to practice' },
};
