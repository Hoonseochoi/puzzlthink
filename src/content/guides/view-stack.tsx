// 시점 쌓기 guide. Rules and numbers follow src/lib/viewstack.ts (PRESETS: 3×3 up to 3 high with 4 colours, 4×4 up to
// 3 high with 5 colours and 1 glass cube, 5×5 up to 4 high with 6 colours, 2 glass cubes and one hidden side view;
// viewsOf, isSolved, countSolutions and generate's one-answer check), src/components/logic/ViewStackBoard.tsx (tap to
// stack, 420 ms long press or the eraser to take the top cube off, glass capped at the board's count, views tap to
// turn the preview) and the shared logic challenge (src/components/logic/LogicGame.tsx, logic_finish: 5×5 new map /
// steal, 30 s floor, one try per board, rooms of 2–4 from src/lib/logicRoom.ts). The worked example's views were
// computed with viewsOf and the board was checked to have one answer with countSolutions.
import type { GameGuide } from './types';
import ViewStackFigure from '@/components/logic/ViewStackFigure';

/** A build from stacks listed per cell (row-major, back row first), each bottom to top. */
const stack = (n: number, H: number, cols: number[][]) => {
  const b = new Array<number>(n * n * H).fill(0);
  cols.forEach((c, i) => c.forEach((v, z) => { b[z * n * n + i] = v; }));
  return b;
};
// 1 red, 2 orange, 3 yellow, 4 green, 5 sky, 6 indigo, 9 glass.
const EXAMPLE = stack(3, 3, [[6, 6, 1], [4], [], [5], [3, 2], [], [], [1], [4, 5]]);
const GLASS_EX = stack(3, 3, [[], [], [], [], [3, 9, 1], [], [4], [], []]);
const fig = (build: number[], locale: string, extra: Partial<Parameters<typeof ViewStackFigure>[0]> = {}) => <ViewStackFigure n={3} height={3} build={build} locale={locale} {...extra} />;

const guide: GameGuide = {
  game: 'viewstack',
  origin: { kind: 'classic' },
  updated: '2026-11-30',
  related: ['slitherlink', 'magicswap', 'colorlink', 'nonogram'],
  ko: {
    meta: {
      title: '시점 쌓기 공략 — 정면도·측면도로 블록 쌓기, 유리 블록과 숨은 면 | PUZZLTHINK',
      description: '위·앞·뒤·왼쪽·오른쪽 그림 다섯 장에 맞게 색 블록을 쌓는 시점 쌓기 공략. 그림 읽는 법, 높이 찾기, 앞에서 가리는 블록 추리, 유리 블록과 숨은 면, 블록 수 규칙, 3×3 실전 풀이까지.',
      keywords: ['시점 쌓기 공략', '시점 쌓기 규칙', '쌓기나무 공략', '정면도 측면도 퍼즐', '투상도 퍼즐 풀이', '블록 쌓기 퍼즐', '공간 지각 퍼즐'],
    },
    title: '시점 쌓기 공략',
    lead: '그림 다섯 장을 겹쳐 읽으면, 보이지 않는 칸까지 보여요.',
    intro: [
      '시점 쌓기는 위·앞·오른쪽·뒤·왼쪽에서 본 그림 다섯 장만 보고, 바닥 칸 위에 색 블록을 쌓아 똑같은 모양을 만드는 공간 추리 퍼즐이에요. 그림마다 그쪽에서 바라볼 때 처음 눈에 들어오는 블록의 색이 칸마다 그려져 있어요. 판에는 블록 수(유리 포함)도 적혀 있어서, 그림과 개수가 모두 맞는 모양은 딱 하나뿐이에요. 컴퓨터가 판을 만들 때마다 다른 답이 없는지 끝까지 확인해요.',
      '이 공략은 게임 화면의 짧은 규칙보다 깊이 들어가요. 그림 하나가 정확히 무엇을 말해 주는지, 두 그림을 겹쳐 높이를 찾는 법, 앞 블록에 가린 블록을 다른 그림으로 찾는 법, 유리 블록과 숨은 면을 읽는 법을 차례로 보고, 마지막에 3×3 판 하나를 처음부터 끝까지 같이 풀어요.',
    ],
    gamePageTitle: '시점 쌓기 온라인 — 정면도·측면도에 맞춰 색 블록 쌓는 퍼즐',
    summary: '그림 읽는 법, 높이 찾기, 가린 블록 추리, 유리 블록·숨은 면, 3×3 실전 풀이.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '시점 쌓기는 어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '정면도·측면도·평면도처럼 여러 방향에서 본 그림으로 입체를 떠올리는 문제는 수학 교과서의 쌓기나무부터 공간 지각 시험까지 오래 쓰여 온 퍼즐이에요. 시점 쌓기는 여기에 **색**을 더했어요. 그림이 모양(어디에 블록이 있는지)만이 아니라 **어떤 블록이 맨 앞에 있는지**까지 알려 주니까, 색을 따라가면 가려진 줄의 깊이까지 추리할 수 있어요.' },
          { type: 'p', text: '그림만으로는 모양이 여러 개 나올 수 있어서, PUZZLTHINK는 **블록 수**를 함께 알려 줘요. 그리고 퍼즐을 더 재미있게 만드는 규칙 두 가지를 더했어요. 어느 그림에도 안 보이는 **유리 블록**(4×4부터)과, 옆 그림 한 장이 가려진 **숨은 면**(5×5)이에요. 둘 다 컴퓨터가 정답이 하나뿐인 판만 내보내요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '규칙',
        blocks: [
          { type: 'list', ordered: true, items: [
            '바닥은 3×3, 4×4 또는 5×5 칸이에요. 칸마다 블록을 바닥부터 쌓아요. 공중에 뜬 블록은 없어요.',
            '**위 그림**은 칸마다 맨 위 블록의 색이에요. 빈 칸은 그 칸에 블록이 하나도 없다는 뜻이에요.',
            '**앞·오른쪽·뒤·왼쪽 그림**은 그쪽에서 똑바로 바라볼 때, 층마다·줄마다 처음 보이는 블록의 색이에요. 맨 아래 줄이 바닥 층이에요.',
            '다섯 그림이 모두 맞고, 블록 수(유리 포함)와 유리 블록 수도 같으면 완성이에요.',
            '**유리 블록**은 어느 그림에도 안 보여요. 그 뒤나 아래의 블록이 비쳐 보이고, 쌓은 줄의 맨 위에는 올 수 없어요.',
            '**숨은 면**: 5×5에서는 옆 그림 하나가 ?로 가려져 있어요. 나머지 그림과 블록 수만으로도 답은 하나예요.',
          ] },
          { type: 'figure', node: fig(EXAMPLE, 'ko'), caption: '블록 10개짜리 3×3 모양과 그 다섯 그림. 그림 아래쪽이 바닥 층이에요.' },
          { type: 'table', head: ['크기', '최고 높이', '색', '유리 블록', '숨은 면'], rows: [
            ['3×3', '3층', '4색', '없음', '없음'],
            ['4×4', '3층', '5색', '1개', '없음'],
            ['5×5 (챌린지)', '4층', '6색', '2개', '옆 그림 1장'],
          ], caption: '크기별 판 구성' },
        ],
      },
      {
        id: 'controls',
        onGamePage: true,
        title: '조작법',
        blocks: [
          { type: 'cards', items: [
            { title: '탭으로 쌓기', body: '아래 팔레트에서 색을 고르고 바닥 칸을 누르면 그 칸 맨 위에 블록이 하나 올라가요. 칸 왼쪽의 색 막대가 아래부터 쌓인 순서, 오른쪽 위 숫자가 높이예요.' },
            { title: '길게 눌러 빼기', body: '칸을 길게 누르거나 지우개 도구로 누르면 맨 위 블록 하나가 빠져요. 되돌리기(Ctrl/⌘+Z)도 한 번에 하나씩 돼요.' },
            { title: '그림은 늘 위에', body: '목표 그림 다섯 장은 쌓는 동안 화면 위쪽에 계속 붙어 있어요. 그림이 맞으면 초록 ✓, 내가 쌓은 모양이 그 그림과 다른 색을 보여 주는 칸에는 빨간 테두리가 생겨요.' },
            { title: '미리보기 돌리기', body: '가운데 3D 미리보기는 한 손가락으로 밀어서 돌리고(위아래로 밀면 눈높이), 90° 버튼으로 딱딱 돌릴 수 있어요. 위쪽 그림을 누르면 미리보기가 그 방향에서 바라보고, 바닥 판의 그쪽 변이 빛나요.' },
          ] },
        ],
      },
      {
        id: 'reading',
        level: 'beginner',
        onGamePage: true,
        title: '입문: 그림 한 장이 알려 주는 것',
        lead: '그림을 "모양"이 아니라 "줄마다 맨 앞 블록의 목록"으로 읽어 보세요.',
        blocks: [
          { type: 'p', text: '앞 그림의 한 세로줄은 바닥 판의 한 열(왼쪽에서 몇 번째 열)을 앞에서 본 거예요. 그 줄에서 **색이 칠해진 가장 높은 층**이 그 열에서 가장 높은 탑의 높이예요. 오른쪽·왼쪽 그림의 한 줄은 바닥 판의 한 행을 옆에서 본 거라, 그 행에서 가장 높은 탑의 높이를 알려 줘요.' },
          { type: 'p', text: '그래서 어떤 칸의 높이는 **그 칸의 열 높이와 행 높이 중 작은 쪽을 넘을 수 없어요.** 앞 그림에서 3층인 열과 옆 그림에서 3층인 행이 만나는 칸이 3층 탑의 후보예요. 위 그림의 빈 칸은 높이가 0으로 정해져 있으니 후보에서 빼요.' },
          { type: 'callout', tone: 'tip', title: '뒤 그림과 오른쪽 그림은 좌우가 뒤집혀요', text: '뒤에서 보면 바닥 판의 오른쪽 열이 그림의 왼쪽에 와요. 오른쪽 그림은 판의 앞쪽 행이 그림의 왼쪽이에요. 헷갈리면 그 그림을 눌러 미리보기를 그 방향으로 돌려 보세요.' },
        ],
      },
      {
        id: 'colours',
        level: 'beginner',
        title: '입문: 색으로 맨 앞 블록 찾기',
        blocks: [
          { type: 'p', text: '앞 그림의 어느 층에 노란색이 있다면, 그 열에서 그 층의 블록 중 **가장 앞에 있는 블록이 노란색**이에요. 그 열에서 그 층까지 올라오는 칸이 하나뿐이면 바로 정해지고, 여러 개면 위 그림의 맨 위 색과 비교해서 걸러요.' },
          { type: 'p', text: '특히 강력한 단서는 **맨 위 블록**이에요. 어떤 칸의 맨 위 블록은 위 그림에 항상 보이니까, 앞 그림에서 그 높이에 다른 색이 보인다면 그 칸보다 앞에 같은 높이 이상인 탑이 있거나, 그 칸이 그 높이까지 오지 않는다는 뜻이에요.' },
          { type: 'callout', tone: 'note', text: '정답 모양에서는 모든 블록이 다섯 그림 중 적어도 하나에 보여요(숨은 면이 있으면 남은 그림 기준). 어느 그림에도 안 보이는 블록은 색을 정할 방법이 없으니까, 그런 판은 처음부터 나오지 않아요.' },
        ],
      },
      {
        id: 'glass',
        level: 'intermediate',
        title: '중급: 유리 블록 읽기',
        blocks: [
          { type: 'p', text: '유리 블록은 받침대예요. 어느 그림에도 색이 없고, 그 뒤나 아래에 있는 블록이 그대로 비쳐 보여요. 맨 위에는 올 수 없으니, 유리 블록 위에는 반드시 색 블록이 하나 이상 있어요.' },
          { type: 'p', text: '찾는 방법은 **떠 있는 색**이에요. 옆 그림의 한 줄에서 위층에는 색이 있는데 바로 아래층이 비어 있다면, 그 줄에는 그 층에 색 블록이 하나도 없다는 뜻이에요. 블록은 떠 있을 수 없으니 위층 블록을 받치는 건 유리예요. 앞 그림과 옆 그림에서 같은 높이가 동시에 비어 있는 칸을 찾으면 유리 자리가 나와요.' },
          { type: 'figure', node: fig(GLASS_EX, 'ko'), caption: '가운데 칸은 노랑 · 유리 · 빨강. 앞과 옆 그림 모두 2층이 비어 있는데 3층에 빨강이 떠 있어요.' },
          { type: 'callout', tone: 'warn', title: '유리 개수도 정해져 있어요', text: '판에 적힌 유리 블록 수만큼만 쓸 수 있어요(팔레트의 유리 칸에 남은 개수가 보여요). 유리를 맨 위에 올려 둔 칸은 빨간 테두리로 표시되고, 그 상태로는 완성되지 않아요.' },
        ],
      },
      {
        id: 'hidden-side',
        level: 'advanced',
        title: '고급: 숨은 면과 블록 수',
        blocks: [
          { type: 'p', text: '5×5에서는 앞·오른쪽·뒤·왼쪽 중 한 장이 ?로 가려져 있어요. 가려진 쪽의 정보는 **반대편 그림**과 위 그림으로 채워요. 예를 들어 왼쪽 그림이 가려졌다면, 오른쪽 그림이 줄마다 가장 오른쪽 블록을, 앞·뒤 그림이 열마다 양 끝 블록을 알려 주니, 각 행의 왼쪽 끝 블록은 앞·뒤·위 그림 중 하나가 보여 주는 블록이어야 해요.' },
          { type: 'p', text: '마지막 결정타는 **블록 수**예요. 높이 후보를 다 줄였는데도 두 칸 중 어느 쪽이 한 층 더 높은지 남는다면, 지금까지 확정한 블록 수를 세어 판의 총 개수와 비교하세요. 남는 블록이 0개면 더 쌓을 곳이 없고, 1개면 후보 중 한 곳만 올라가요.' },
          { type: 'list', items: [
            '확정된 칸부터 쌓고 카운터(블록 n/총수)를 보면서 남은 개수를 계산하세요.',
            '그림이 모두 ✓인데 완성이 안 되면 블록 수나 유리 수가 다른 거예요. 앞 블록에 완전히 가려지는 자리에 블록을 더 넣거나 뺀 경우가 많아요.',
            '숨은 면은 미리보기로 돌려 봐도 목표 그림이 안 나와요. 대신 내가 쌓은 모양이 다른 네 그림과 개수를 다 맞추면 숨은 면도 저절로 맞아요.',
          ] },
        ],
      },
      {
        id: 'walkthrough',
        title: '실전 풀이: 3×3, 블록 10개',
        lead: '위 규칙 그림의 판을 처음부터 풀어 봐요. 칸은 "뒤 줄·가운데 줄·앞 줄"과 "왼쪽·가운데·오른쪽 열"로 불러요.',
        blocks: [
          { type: 'steps', items: [
            { title: '빈 칸 지우기', body: '위 그림의 빈 칸은 뒤 줄 오른쪽, 가운데 줄 오른쪽, 앞 줄 왼쪽이에요. 이 세 칸은 높이 0. 나머지 여섯 칸의 맨 위 색도 위 그림에서 바로 읽어요: 뒤 줄 왼쪽 빨강, 뒤 줄 가운데 초록, 가운데 줄 왼쪽 하늘, 가운데 칸 주황, 앞 줄 가운데 빨강, 앞 줄 오른쪽 하늘.' },
            { title: '3층 탑 찾기', body: '앞 그림의 맨 위층(3층)에는 왼쪽 열에만 빨강이 있어요. 왼쪽 열에서 맨 위가 빨강인 칸은 뒤 줄 왼쪽뿐이니, 그 칸이 3층이고 꼭대기가 빨강이에요. 왼쪽 그림 3층에서도 뒤 줄 자리에 빨강이 있어 맞아떨어져요.' },
            { title: '오른쪽 열', body: '오른쪽 열에 블록이 있는 칸은 앞 줄 오른쪽뿐이에요. 앞 그림에서 오른쪽 열은 2층 하늘, 1층 초록이니 그 칸은 초록 위에 하늘, 높이 2예요.' },
            { title: '가운데 열', body: '앞 그림 가운데 열 2층은 주황이에요. 맨 앞의 앞 줄 가운데 칸은 꼭대기가 빨강이라, 2층까지 있었다면 앞 그림에 빨강이 보였을 거예요. 그래서 그 칸은 1층(빨강)이고, 2층의 주황은 바로 뒤 가운데 칸의 꼭대기예요: 가운데 칸 높이 2.' },
            { title: '가린 블록은 옆에서', body: '가운데 칸의 1층은 앞 줄 빨강에 가려 앞에서는 안 보여요. 오른쪽 그림 1층에서 가운데 줄 자리가 노랑이고, 그 줄 오른쪽 칸은 비어 있으니 가장 오른쪽 블록인 가운데 칸 1층이 노랑이에요.' },
            { title: '왼쪽 열 마무리', body: '앞 그림 왼쪽 열 2층은 남색이에요. 가운데 줄 왼쪽 칸은 꼭대기가 하늘이라 2층이면 하늘이 보였을 테니 1층짜리예요. 그러면 2층 남색은 뒤 줄 왼쪽 탑의 가운데 블록. 그 탑의 1층은 왼쪽 그림 1층 뒤 줄 자리에서 남색으로 보여요: 남색·남색·빨강.' },
            { title: '마지막 칸과 개수 확인', body: '뒤 줄 가운데 칸은 꼭대기가 초록이에요. 뒤 그림 2층에서 그 열 자리가 주황(가운데 칸)이니 이 칸은 2층에 닿지 않아요: 높이 1. 합계 3 + 1 + 1 + 2 + 1 + 2 = 10개, 판의 블록 수와 같아서 완성이에요.' },
          ] },
        ],
      },
      {
        id: 'mistakes',
        title: '자주 하는 실수',
        blocks: [
          { type: 'list', items: [
            '뒤·오른쪽 그림을 앞 그림과 같은 방향으로 읽기. 뒤 그림의 왼쪽 끝은 판의 오른쪽 열이에요.',
            '앞 그림의 색을 "그 열의 모든 칸"에 칠하기. 그 색은 그 층에서 가장 앞에 있는 블록 하나의 색이에요.',
            '높이만 맞추고 색 순서를 안 보기. 칸 왼쪽의 색 막대로 아래부터 쌓인 순서를 확인하세요.',
            '유리를 꼭대기에 두기. 유리 위에는 꼭 색 블록이 있어야 해요.',
            '그림이 다 ✓인데 개수를 안 세기. 앞 블록에 완전히 가린 자리는 그림을 바꾸지 않고 개수만 바꿔요.',
          ] },
        ],
      },
      {
        id: 'modes',
        title: '모드: 챌린지 · 맵 뺏기 · 연습 · 친구 대결',
        blocks: [
          { type: 'cards', items: [
            { title: '새로운 맵 (챌린지)', body: '서버가 내준 5×5 판(4층, 6색, 유리 2개, 숨은 면 1장)을 풀면 그 맵의 주인이 돼요. 시간은 서버가 재고, 완성하면 서버가 입력 기록을 처음부터 다시 쌓아 그림과 개수를 확인해요. 랭킹은 가진 맵 개수로 정해져요.' },
            { title: '맵 뺏기', body: '다른 사람이 가진 맵을 그 사람 기록 안에 풀면 그 맵을 뺏어 와요. 맵 하나당 한 번만 도전할 수 있어요.' },
            { title: '연습', body: '3×3 · 4×4 · 5×5를 몇 판이든 풀 수 있어요. 막히면 포기하기로 정답 모양을 볼 수 있어요.' },
            { title: '친구 대결', body: '친구 방이나 공개방에서 2~4명이 같은 판을 동시에 풀고, 먼저 완성한 사람이 이겨요.' },
          ] },
          { type: 'callout', tone: 'note', text: '챌린지 중에 다른 앱으로 2초 넘게 세 번 나가면(20분 안 기록) 그 기록은 인정되지 않아요. 너무 빠른 기록이나 사람 손으로 보기 어려운 입력 간격도 치팅 감시에 걸리고, 결과창에서 오류 제보를 할 수 있어요.' },
        ],
      },
      {
        id: 'glossary',
        title: '용어',
        blocks: [
          { type: 'glossary', items: [
            { term: '그림(시점)', def: '한 방향에서 본 모습. 칸마다 그쪽에서 처음 보이는 블록의 색.' },
            { term: '층', def: '바닥에서 몇 번째 블록인지. 옆 그림의 맨 아래 줄이 1층.' },
            { term: '열 높이 · 행 높이', def: '앞·뒤 그림이 알려 주는 열의 최고 높이, 옆 그림이 알려 주는 행의 최고 높이.' },
            { term: '유리 블록', def: '어느 그림에도 안 보이는 투명 블록. 맨 위에 올 수 없어요.' },
            { term: '숨은 면', def: '5×5에서 ?로 가려진 옆 그림 한 장.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: '정답이 정말 하나뿐인가요?', a: '네. 판을 만들 때마다 컴퓨터가 높이, 유리 위치, 모든 블록의 색까지 전부 따져 보고, 그림과 블록 수가 맞는 모양이 하나일 때만 내보내요.' },
      { q: '그림이 다 맞았는데 완성이 안 돼요.', a: '블록 수나 유리 블록 수가 판과 다를 거예요. 화면의 카운터(블록 n/총수, 유리 n/총수)를 확인하고, 앞 블록에 완전히 가려지는 자리를 살펴보세요. 유리를 맨 위에 둔 칸(빨간 테두리)도 고쳐야 해요.' },
      { q: '유리 블록은 어떻게 찾나요?', a: '옆 그림에서 위층에는 색이 있는데 그 아래층이 빈 줄을 찾으세요. 그 층에는 색 블록이 없으니 위 블록을 받치는 건 유리예요. 앞 그림과 옆 그림의 빈 층이 만나는 칸이 유리 자리예요.' },
      { q: '숨은 면이 있으면 찍어야 하나요?', a: '아니요. 숨은 면이 있는 판도 나머지 네 그림과 블록 수만으로 답이 하나인지 확인한 판이에요. 반대편 그림과 위 그림으로 가려진 쪽을 채워 추리하면 돼요.' },
      { q: '블록을 잘못 놓았어요.', a: '칸을 길게 누르면 맨 위 블록이 빠지고, 되돌리기 버튼이나 Ctrl/⌘+Z로 한 번씩 되돌릴 수 있어요. 지우개 도구를 켜면 탭으로도 빠져요.' },
      { q: '랭킹은 어떻게 정해지나요?', a: '5×5 새로운 맵을 풀어 가진 맵의 개수로 정해져요. 다른 사람이 내 맵을 내 기록보다 빨리 풀면 그 맵을 뺏기니, 맵을 지키려면 빠르게 푸는 게 좋아요.' },
    ],
    cta: { title: '그림 다섯 장, 정답은 하나', body: '3×3 연습판으로 그림 읽는 감을 잡고, 5×5 새로운 맵에 도전해 보세요.', button: '시점 쌓기 하러 가기' },
  },
  en: {
    meta: {
      title: 'View Stack guide — read the views, find the heights, glass cubes and the hidden side | PUZZLTHINK',
      description: 'How to solve View Stack: what each view tells you, finding heights from two views, cubes hidden behind others, glass cubes, the hidden side, the cube count and a full 3×3 walkthrough.',
      keywords: ['View Stack guide', 'View Stack rules', 'orthographic views puzzle', 'cube stacking puzzle solution', 'front side top view puzzle', 'spatial reasoning puzzle'],
    },
    title: 'View Stack guide',
    lead: 'Read the five views together and you can see the cells no view shows.',
    intro: [
      'View Stack is a spatial logic puzzle: from five drawings — top, front, right, back and left — stack coloured cubes on a base grid until your build looks exactly like that. Each drawing shows, per cell, the colour of the first cube seen from that side. The board also gives the number of cubes (glass included), and only one build fits the views and the count. The computer checks every board for a second answer before it is handed out.',
      'This guide goes deeper than the short rules on the game page: what one view tells you exactly, how two views give heights, how to find cubes hidden behind others, how to read glass cubes and the hidden side, and finally a 3×3 board solved from start to finish.',
    ],
    gamePageTitle: 'View Stack online — stack coloured cubes to match the views',
    summary: 'Reading views, finding heights, hidden cubes, glass and the hidden side, a 3×3 walkthrough.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: 'What is View Stack?',
        blocks: [
          { type: 'p', text: 'Picturing a solid from its front, side and top drawings is an old puzzle, from school cube-stacking exercises to spatial reasoning tests. View Stack adds **colour**. A view tells you not only where cubes are but **which cube is in front**, so following the colours lets you work out depth along a hidden line.' },
          { type: 'p', text: 'Views alone often fit several builds, so PUZZLTHINK also gives the **cube count**. Two house rules make the puzzle richer: **glass cubes** that no view shows (4×4 and up) and a **hidden side** view covered with ? (5×5). Every board still has exactly one answer.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'Rules',
        blocks: [
          { type: 'list', ordered: true, items: [
            'The base is 3×3, 4×4 or 5×5. Cubes stack from the floor up; nothing floats.',
            'The **top view** shows the colour of the top cube in each cell. An empty cell there means no cubes at all.',
            'The **front, right, back and left views** show, for each layer and line, the colour of the first cube seen from that side. Their bottom row is the floor layer.',
            'All five views match and the cube count (glass included) and glass count are right: solved.',
            '**Glass cubes** show in no view: you see what is behind or below them. A glass cube can never be the top of its stack.',
            '**Hidden side**: on 5×5 one side view is covered with ?. The other views and the count still give one answer.',
          ] },
          { type: 'figure', node: fig(EXAMPLE, 'en'), caption: 'A 3×3 build of 10 cubes and its five views. The bottom of each side view is the floor layer.' },
          { type: 'table', head: ['Size', 'Highest stack', 'Colours', 'Glass', 'Hidden side'], rows: [
            ['3×3', '3', '4', 'none', 'none'],
            ['4×4', '3', '5', '1', 'none'],
            ['5×5 (challenge)', '4', '6', '2', '1 side view'],
          ], caption: 'Boards by size' },
        ],
      },
      {
        id: 'controls',
        onGamePage: true,
        title: 'Controls',
        blocks: [
          { type: 'cards', items: [
            { title: 'Tap to stack', body: 'Pick a colour in the palette and tap a base cell: one cube goes on top. The colour ticks on the left of a cell show the stack bottom to top; the number is its height.' },
            { title: 'Long-press to remove', body: 'Long-press a cell, or tap it with the eraser, to take the top cube off. Undo (Ctrl/⌘+Z) goes back one step at a time.' },
            { title: 'Views always in sight', body: 'The five target views stay pinned at the top while you build. A matching view turns green with ✓; a red ring marks a cell your build shows in the wrong colour.' },
            { title: 'Turn the preview', body: 'Drag the 3D preview with one finger to turn it (up and down for the eye height), or use the 90° buttons. Tap a view to turn the preview to that side; that edge of the base glows.' },
          ] },
        ],
      },
      {
        id: 'reading',
        level: 'beginner',
        onGamePage: true,
        title: 'Beginner: what one view tells you',
        lead: 'Read a view not as a shape but as a list of front-most cubes, line by line.',
        blocks: [
          { type: 'p', text: 'One column of the front view is one column of the base seen from the front. Its **highest coloured layer** is the height of the tallest stack in that column. One column of a side view is one row of the base, so it gives the tallest stack in that row.' },
          { type: 'p', text: 'So a cell can be **no taller than the smaller of its column height and its row height**. Where a column that is 3 high in the front view meets a row that is 3 high in a side view, a 3-high stack may stand. Cells empty in the top view are 0 and drop out.' },
          { type: 'callout', tone: 'tip', title: 'The back and right views are mirrored', text: 'From behind, the base’s right column is on the left of the drawing; in the right view, the front row is on the left. When in doubt, tap that view and the preview turns to it.' },
        ],
      },
      {
        id: 'colours',
        level: 'beginner',
        title: 'Beginner: colours find the front-most cube',
        blocks: [
          { type: 'p', text: 'Yellow on a layer of the front view means the **front-most cube on that layer of that column is yellow**. If only one cell of the column reaches that layer, it is settled; otherwise compare with the top colours.' },
          { type: 'p', text: 'The strongest clue is the **top cube**: it always shows in the top view. If the front view shows another colour at that height, either a stack at least that tall stands in front, or the cell does not reach that height.' },
          { type: 'callout', tone: 'note', text: 'In the answer every cube shows in at least one view (with a hidden side, in one of the others). A cube no view shows could be any colour, so such boards are never made.' },
        ],
      },
      {
        id: 'glass',
        level: 'intermediate',
        title: 'Intermediate: reading glass cubes',
        blocks: [
          { type: 'p', text: 'A glass cube is a stand: no view shows it, and whatever is behind or below it shows through. It never goes on top, so a glass cube always holds at least one coloured cube.' },
          { type: 'p', text: 'Look for a **floating colour**. If a line of a side view has colour on an upper layer but nothing just below, no coloured cube stands on that layer of that line. Cubes cannot float, so the one holding it up is glass. Find the cell where the front and side views are both empty at the same height.' },
          { type: 'figure', node: fig(GLASS_EX, 'en'), caption: 'The middle cell is yellow, glass, red. Front and side views are both empty on layer 2, with red floating above.' },
          { type: 'callout', tone: 'warn', title: 'The glass count is fixed too', text: 'You can only use as many glass cubes as the board says (the glass swatch shows how many are left). A cell with glass on top gets a red ring and the board will not count as solved.' },
        ],
      },
      {
        id: 'hidden-side',
        level: 'advanced',
        title: 'Advanced: the hidden side and the count',
        blocks: [
          { type: 'p', text: 'On 5×5 one of the front, right, back and left views is covered. Fill in what it would say from the **opposite view** and the top view. If the left view is hidden, the right view gives the right-most cube of each row and the front and back views give both ends of each column, so the left-most cube of each row must be one those views show.' },
          { type: 'p', text: 'The last word is the **cube count**. When two cells are left and you cannot tell which one is a layer taller, count the cubes you have settled and compare with the total. No cubes left: nothing more goes up. One left: only one of them rises.' },
          { type: 'list', items: [
            'Stack the settled cells first and watch the counter (cubes n/total) to see how many are left.',
            'All views ✓ but not solved: the cube or glass count is off, usually a cube fully hidden behind another, added or missing.',
            'The preview cannot show the hidden target. Match the other four views and the count and the hidden side matches by itself.',
          ] },
        ],
      },
      {
        id: 'walkthrough',
        title: 'Walkthrough: 3×3, 10 cubes',
        lead: 'The board from the rules picture, solved from scratch. Cells are named back / middle / front row and left / middle / right column.',
        blocks: [
          { type: 'steps', items: [
            { title: 'Clear the empty cells', body: 'The top view is empty at back-right, middle-right and front-left: height 0. The other six top colours read straight off: back-left red, back-middle green, middle-left sky, centre orange, front-middle red, front-right sky.' },
            { title: 'Find the 3-high stack', body: 'Layer 3 of the front view has red only in the left column. The only left-column cell with a red top is back-left, so it is 3 high with red on top. The left view’s layer 3 has red at the back row too.' },
            { title: 'Right column', body: 'Only front-right has cubes in the right column. The front view shows sky on layer 2 and green on layer 1: green, then sky, height 2.' },
            { title: 'Middle column', body: 'Layer 2 of the middle column is orange. Front-middle has a red top, so at height 2 the front view would show red: it is 1 high (red). The orange is the top of the centre cell behind it: height 2.' },
            { title: 'Hidden cubes from the side', body: 'The centre’s bottom cube is hidden behind front-middle’s red. In the right view, layer 1 of the middle row is yellow and middle-right is empty, so the right-most cube there, the centre’s bottom one, is yellow.' },
            { title: 'Finish the left column', body: 'Layer 2 of the left column is indigo. Middle-left has a sky top, so it is 1 high. The indigo is the middle cube of the back-left stack, whose bottom cube shows indigo in the left view’s layer 1: indigo, indigo, red.' },
            { title: 'Last cell and the count', body: 'Back-middle has a green top. The back view’s layer 2 shows orange (the centre) in its column, so back-middle does not reach layer 2: height 1. Total 3 + 1 + 1 + 2 + 1 + 2 = 10, the board’s count: solved.' },
          ] },
        ],
      },
      {
        id: 'mistakes',
        title: 'Common mistakes',
        blocks: [
          { type: 'list', items: [
            'Reading the back and right views the same way round as the front. The back view’s left edge is the base’s right column.',
            'Painting a front-view colour on every cell of the column. It is the colour of one cube: the front-most on that layer.',
            'Getting the heights right but not the order of colours. Check the colour ticks on each cell.',
            'Leaving glass on top. Glass always holds a coloured cube.',
            'Not counting once every view is ✓. A cube fully hidden behind another changes the count, not the views.',
          ] },
        ],
      },
      {
        id: 'modes',
        title: 'Modes: challenge, steal, practice, friends',
        blocks: [
          { type: 'cards', items: [
            { title: 'New map (challenge)', body: 'Solve a 5×5 board from the server (4 high, 6 colours, 2 glass cubes, one hidden side) to own it. The server keeps the time and rebuilds your moves to check the views and count. The ranking counts maps owned.' },
            { title: 'Steal a map', body: 'Solve someone’s map within their time to take it over. One try per map.' },
            { title: 'Practice', body: '3×3, 4×4 and 5×5, as many as you like. Stuck? Give up to see the answer.' },
            { title: 'Friends', body: 'In a friend or open room 2–4 players race on the same board; the first to finish wins.' },
          ] },
          { type: 'callout', tone: 'note', text: 'Leaving for another app for over 2 seconds three times (in a run under 20 minutes) voids a challenge record. Very fast times or input timing no hand would make are flagged too, and the result offers an appeal.' },
        ],
      },
      {
        id: 'glossary',
        title: 'Glossary',
        blocks: [
          { type: 'glossary', items: [
            { term: 'View', def: 'The build seen from one side: per cell, the first cube’s colour.' },
            { term: 'Layer', def: 'Which cube from the floor. The bottom row of a side view is layer 1.' },
            { term: 'Column / row height', def: 'The tallest stack in a column (front and back views) or a row (side views).' },
            { term: 'Glass cube', def: 'A clear cube no view shows. Never on top.' },
            { term: 'Hidden side', def: 'The side view covered with ? on 5×5.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: 'Is there really only one answer?', a: 'Yes. For every board the computer goes through heights, glass positions and every cube’s colour, and keeps the board only if one build fits the views and the count.' },
      { q: 'Every view matches but it is not solved.', a: 'The cube or glass count differs from the board. Check the counters (cubes n/total, glass n/total) and look at places fully hidden behind other cubes. A cell with glass on top (red ring) must be fixed too.' },
      { q: 'How do I find glass cubes?', a: 'Look for a side-view line with colour on an upper layer and nothing just below. No coloured cube stands on that layer there, so glass holds the cube up. The cell where the empty layers of the front and side views meet is the glass spot.' },
      { q: 'Do I have to guess with a hidden side?', a: 'No. Boards with a hidden side were checked to have one answer from the other four views and the count. Fill in the hidden side from the opposite view and the top view.' },
      { q: 'I put a cube in the wrong place.', a: 'Long-press the cell to take its top cube off, or undo with the button or Ctrl/⌘+Z. With the eraser on, a tap removes it too.' },
      { q: 'How does the ranking work?', a: 'By the number of 5×5 maps you own. Someone who solves your map faster than your time takes it, so speed keeps your maps.' },
    ],
    cta: { title: 'Five views, one answer', body: 'Get the feel on a 3×3 practice board, then take on a 5×5 new map.', button: 'Play View Stack' },
  },
};

export default guide;
