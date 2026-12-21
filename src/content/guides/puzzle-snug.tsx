// 퍼즐 스너그 guide. Rules follow src/lib/snug.ts (the 21 pieces, orientations, the board string) and
// supabase/migrations/20280101000000_puzzle_snug.sql (30 maps per KST day, 3 of them 블랙홀 worth 3 points, one try
// per member per map, the server's clock, fastest verified clear owns a map, a tie keeps the owner, the placement log
// replayed on the server, ranking by points held over all days). Maps never close: 20280101000200_puzzle_snug_days.sql
// lists them by date. Practice levels: 5×5 입문, 6×6 쉬움, 7×7 보통, 9×9 어려움.
// Battles: supabase/migrations/20280101000100_puzzle_snug_battle.sql (2–4 seats, 8/10/15 min, 45 s after the first
// finish, places by time then cells filled). The worked example is the demo planet in src/components/puzzleSnug/SnugArt.tsx (one solution).
import type { GameGuide, GuideCard } from './types';
import { BoardPicture, DEMO_BOARD, DEMO_FILL, DEMO_N } from '@/components/puzzleSnug/SnugArt';

/** The demo board with only the pieces in `show` placed. */
const fig = (show: string, gid: string) => {
  const fill = DEMO_FILL.split('').map((ch, i) => (show.includes(ch) ? ch : DEMO_BOARD[i])).join('');
  return <BoardPicture board={DEMO_BOARD} n={DEMO_N} fill={fill} gid={gid} className="mx-auto block h-auto w-full max-w-[240px]" />;
};
const steps = (items: { title: string; body: string }[]): GuideCard[] => {
  const frames = [fig('e', 'psg1'), fig('ec', 'psg2'), fig('ecq', 'psg3'), fig('ecqbmh', 'psg4')];
  return items.map((item, i) => ({ ...item, figure: frames[i] }));
};

const guide: GameGuide = {
  game: 'puzzleSnug',
  origin: { kind: 'original' },
  updated: '2026-12-22',
  related: ['blockstack', 'parking', 'kakuro', 'nurikabe'],
  ko: {
    meta: {
      title: '퍼즐 스너그 하는 법과 공략 — 폴리오미노 조각 맞추기 빨리 푸는 요령 | PUZZLTHINK',
      description: 'PUZZLTHINK 오리지널 퍼즐 스너그(폴리오미노·펜토미노 조각 맞추기) 하는 법과 공략. 21가지 조각, 탭 회전·튕겨 뒤집기 조작, 좁은 곳부터 채우기, 칸 수 세기, 체스판 색칠로 막다른 곳 찾기, 예제 풀이, 챌린지 맵 뺏기와 블랙홀 맵까지 정리했어요.',
      keywords: ['퍼즐 스너그', '폴리오미노 퍼즐', '펜토미노 퍼즐', '조각 맞추기 공략', '블록 퍼즐', '타일링 퍼즐', '테트로미노', '논리 퍼즐', 'PUZZLTHINK 오리지널'],
    },
    title: '퍼즐 스너그 하는 법과 공략',
    lead: '가장 좁은 곳에 들어갈 수 있는 조각은 생각보다 적어요. 거기서부터 채우세요.',
    intro: [
      '퍼즐 스너그는 PUZZLTHINK가 만든 오리지널 퍼즐이에요. 별자리·행성 모양으로 뚫린 판의 빈칸을 **행성 구슬로 이어진 조각**으로 남김없이 채우면 끝이에요. 조각은 1칸부터 5칸까지 모양이 다른 **21가지**(폴리오미노)이고, 판마다 그중 몇 개가 주어져요. 컴퓨터가 모든 경우를 따져 **답이 딱 하나인 판**만 내요.',
      '챌린지에서는 **얼마나 빨리** 푸느냐가 중요해요. 맵마다 주인이 있고, 주인보다 빨리 풀면 그 맵과 점수를 뺏어요. 이 공략은 규칙과 조작, 빨리 푸는 생각법, 예제 풀이, 챌린지 규칙을 차례로 다뤄요.',
    ],
    gamePageTitle: '퍼즐 스너그 — 행성 조각을 별자리 판에 꼭 맞추는 폴리오미노 퍼즐',
    summary: '규칙과 조작, 좁은 곳부터 채우기, 칸 수와 체스판 색칠, 조각별 자리, 예제 풀이, 챌린지 맵·뺏기·블랙홀, 친구·오픈 대전과 복기.',
    sections: [
      {
        id: 'background',
        title: '어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '정사각형 칸을 변끼리 이어 붙인 모양을 **폴리오미노**라고 해요. 2칸은 도미노, 4칸은 테트로미노, 5칸은 펜토미노라고 부르고, 이 조각들로 정해진 모양을 빈틈없이 덮는 **타일링 퍼즐**은 오래된 갈래예요. 퍼즐 스너그는 1~5칸 조각 21가지 전부를 쓰는 판을 컴퓨터가 새로 만들고, **답이 하나뿐인지 증명된 판**만 내는 PUZZLTHINK 오리지널이에요. 이름의 스너그(snug)는 "꼭 맞는다"는 뜻이에요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '판의 **빈 소켓을 모두** 조각으로 채우면 클리어예요. 판 밖과 구멍(검은 칸)에는 놓을 수 없어요.',
            '아래 트레이의 조각은 **모두 한 번씩** 써야 해요. 남는 조각도, 남는 칸도 없어요.',
            '점선 테두리 조각은 처음부터 놓여 있는 **고정 조각**이라 움직이지 않아요.',
            '조각은 돌리거나 뒤집어도 돼요. 판마다 **맞는 방법은 딱 하나**예요.',
          ] },
          { type: 'h3', text: '조작' },
          { type: 'list', items: [
            '**끌어서 놓기**: 조각을 끌어 판에 놓으면 가장 가까운 맞는 자리로 쏙 들어가요. 맞는 자리가 없는 곳에 놓으면 트레이로 돌아가요. 놓인 조각도 다시 끌어 옮기거나 판 밖으로 빼낼 수 있어요.',
            '**탭 = 회전**: 조각을 톡 누르면 누른 구슬을 중심으로 시계 방향 90° 돌아요. 판 위에서 돌린 조각이 그 자리에 맞지 않으면 트레이로 돌아가요.',
            '**튕기기 = 뒤집기**: 조각을 위나 아래로 짧고 빠르게 튕기면 거울처럼 뒤집혀요. 끄는 중에 다른 손가락으로 화면을 톡 치면 들고 있는 조각이 돌아요.',
            '**마우스**: 휠로 회전(아래로 시계 방향), 오른쪽 클릭으로 뒤집기, 끄는 중 R·F 키도 돼요. Esc는 고른 조각을 트레이로 보내요.',
          ] },
          { type: 'table', head: ['모드', '판', '조각', '특징'], rows: [
            ['연습 입문', '5×5', '2~4개', '조작 익히기'],
            ['연습 쉬움', '6×6', '3개 이상', '구멍 있는 작은 행성'],
            ['연습 보통', '7×7', '4개 이상', '별·하트·로켓 모양'],
            ['연습 어려움', '9×9', '5~7개', '챌린지와 같은 크기'],
            ['챌린지 맵', '9×9', '8~10개', '하루 27곳, 1점'],
            ['블랙홀 맵', '9×9', '11개 이상', '하루 3곳, 3점'],
          ], caption: '연습은 로그인 없이 언제든 새 판을 받아요. 힌트와 이지 모드(맞는 자리 미리보기)는 연습에서만 써요.' },
        ],
      },
      {
        id: 'narrow',
        onGamePage: true,
        level: 'beginner',
        title: '가장 좁은 곳부터 채우기',
        lead: '넓은 가운데보다 구석과 좁은 통로에 답이 숨어 있어요.',
        blocks: [
          { type: 'p', text: '빈칸 하나하나를 보며 **"이 칸을 덮을 수 있는 조각이 몇 가지인가"**를 생각해 보세요. 넓은 곳은 거의 모든 조각이 들어가지만, 구멍 옆 한 칸짜리 통로나 막힌 모서리는 들어갈 수 있는 조각과 방향이 몇 개 없어요. 선택지가 가장 적은 칸부터 채우면 틀릴 일이 줄고, 한 조각이 들어가면 그 옆 칸들의 선택지도 줄어들어 연쇄로 풀려요.' },
          { type: 'cards', items: [
            { title: '일자 통로', body: '폭이 1칸인 줄은 **일자 조각**(2·3·4·5칸 막대)이나 그 줄 끝에서 꺾이는 조각만 들어가요. 통로 길이를 세면 어느 막대인지 바로 보여요.' },
            { title: '튀어나온 한 칸', body: '세 면이 막힌 칸은 **조각의 끝**이 들어가는 자리예요. 그 칸에서 이어지는 한 방향만 보면 돼요.' },
            { title: '고정 조각 옆', body: '고정 조각은 판을 나누는 벽이에요. 고정 조각과 구멍 사이에 생긴 작은 방부터 채워요.' },
          ] },
        ],
      },
      {
        id: 'count',
        onGamePage: true,
        level: 'intermediate',
        title: '칸 수 세기와 큰 조각 먼저',
        lead: '조각을 하나 놓을 때마다 남는 방의 크기를 세어 보세요.',
        blocks: [
          { type: 'p', text: '조각을 놓다 보면 판이 여러 **방**(이어진 빈칸 덩어리)으로 갈라져요. 각 방의 칸 수는 남은 조각들의 칸 수를 더해 정확히 맞출 수 있어야 해요. 예를 들어 남은 조각이 5·4·3칸인데 3칸짜리 방과 7칸짜리 방이 생겼다면, 7칸은 4+3으로만 채울 수 있으니 3칸 방에는 5칸 조각이 들어갈 수 없어 막혀요. 이렇게 **방 크기가 안 맞는 수는 바로 되돌리면** 시간을 아껴요.' },
          { type: 'cards', items: [
            { title: '큰 조각부터 자리 잡기', body: '5칸 조각, 특히 **십자(X)**·**W**·**U** 처럼 모양이 까다로운 조각은 들어갈 수 있는 자리가 적어요. 작은 조각은 마지막 빈틈을 메우는 데 쓰고, 큰 조각을 먼저 놓으세요.' },
            { title: '한 칸 구멍 조심', body: '1칸짜리 빈칸이 생겼는데 트레이에 1칸 조각(태양)이 없다면 그 수는 틀렸어요. 1칸 조각이 있다면 그 칸이 바로 태양의 자리일 때가 많아요.' },
            { title: '체스판 색칠', body: '판을 체스판처럼 두 색으로 칠하면, 대부분의 조각은 두 색을 같은 수만큼(또는 1칸 차이로) 덮어요. T자(4칸)는 3:1로 한쪽 색을 더 덮어요. 남은 방의 두 색 칸 수가 남은 조각으로 맞출 수 없는 차이라면 그 방은 막다른 곳이에요.' },
          ] },
          { type: 'callout', tone: 'tip', title: '빠르게 풀려면', text: '조각을 돌리는 데 시간을 쓰지 마세요. 끌기 전에 트레이에서 **탭으로 방향을 먼저 맞추고** 한 번에 놓으면 가장 빨라요. 놓을 자리 근처에 대충 놓아도 가장 가까운 맞는 자리로 들어가요.' },
        ],
      },
      {
        id: 'shapes',
        level: 'intermediate',
        title: '조각마다 들어가는 자리가 정해져 있어요',
        lead: '21조각의 성격을 알면 트레이를 보는 순간 자리가 보여요.',
        blocks: [
          { type: 'p', text: '같은 5칸이라도 들어갈 수 있는 자리의 수는 크게 달라요. **십자(X)**는 사방이 열린 한가운데 칸이 있어야 하고, **U**는 오목한 홈이나 고정 조각을 감싸는 자리, **W**는 계단 모양 테두리에만 들어가요. 반대로 **L·막대**처럼 길쭉한 조각은 테두리를 따라 어디든 들어가서 마지막에 쓰기 좋아요. 트레이를 볼 때 **까다로운 조각부터 "어디에만 들어가나"** 찾고, 쉬운 조각은 남겨 두세요.' },
          { type: 'table', head: ['조각', '잘 맞는 자리', '언제 놓나'], rows: [
            ['십자 X (5칸)', '네 방향이 모두 열린 칸', '가장 먼저: 자리가 한두 곳뿐'],
            ['U (5칸)', '오목한 홈, 고정 조각 끝을 감싸는 곳', '일찍'],
            ['W·Z·S 계단 (4~5칸)', '계단 모양 테두리, 대각선 가장자리', '일찍'],
            ['T (4·5칸)', '벽에서 한 칸 튀어나온 홈', '중간'],
            ['L·J·막대 (2~5칸)', '긴 테두리, 좁은 통로', '나중: 빈틈 메우기'],
            ['태양 (1칸)·도미노 (2칸)', '마지막 남는 한두 칸', '맨 마지막'],
          ], caption: '뒤집어야만 맞는 조각(S↔Z, L↔J, N, F 등)은 탭만으로는 절대 안 맞아요. 아무리 돌려도 어긋나면 튕겨서 뒤집으세요.' },
          { type: 'cards', items: [
            { title: '테두리를 따라가기', body: '바깥 테두리는 한쪽이 막힌 칸이 길게 이어진 곳이에요. 구석에서 시작해 테두리를 한 방향으로 돌며 채우면, 가운데에 넓고 다루기 쉬운 방 하나만 남아요.' },
            { title: '홀짝으로 막다른 곳 찾기', body: '체스판처럼 칠했을 때 흰 칸과 검은 칸 수의 차이는 T자·F자 같은 조각이 맞춰 줘요. 차이를 만들 조각이 다 놓였는데 남은 방의 색이 안 맞으면, 방금 놓은 수부터 되돌리세요.' },
            { title: '두 갈래면 둘 다 세어 보기', body: '어떤 칸에 들어갈 조각이 두 가지로 좁혀졌다면, 각각 놓았을 때 남는 방 크기를 세어 보세요. 한쪽은 거의 항상 남은 조각 칸 수와 안 맞아요.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: '예제 풀이',
        lead: '구멍 하나 있는 6×6 행성: 고정 조각은 오로라(L)와 얼음별, 나머지 6조각으로 채워요.',
        blocks: [
          { type: 'figure', node: fig('', 'psg0'), caption: '맨 아래 줄은 양 끝이 구멍이고, 가운데 두 칸 위는 얼음별이 막고 있어요.' },
          { type: 'steps', items: steps([
            { title: '맨 아래 4칸 통로: 해왕성(4칸 막대)', body: '맨 아래 줄 가운데 두 칸은 위가 얼음별로 막혀 옆으로만 이어지고, 왼쪽 끝 칸은 오른쪽으로만 이어져요. 양 끝 구멍 사이 4칸을 한 번에 채우는 **4칸 막대**가 딱 맞아요.' },
            { title: '왼쪽 세로 통로: 화성(3칸 막대)', body: '왼쪽 끝 세로 3칸은 오른쪽이 오로라로, 아래가 구멍으로 막혀 있어요. 폭 1칸, 길이 3칸이니 **3칸 막대**예요.' },
            { title: '위쪽 모서리: 민트 위성(V자 5칸)', body: '남은 칸은 16칸, 남은 조각은 도미노(2)·L(4)·N(5)·V(5)예요. 왼쪽 위 칸은 아래가 오로라로 막혀 오른쪽으로만 이어져요. 맨 윗줄 세 칸에서 아래로 꺾는 **V자**를 넣어야 나머지가 남은 조각으로 꼭 맞게 갈라져요.' },
            { title: '나머지 8칸: 도미노·N·L', body: '오른쪽 위의 계단 모양은 **N자**, 그 아래 꺾인 4칸은 **L자**, 가운데 남은 두 칸은 **도미노**예요. 답은 이 하나뿐이에요.' },
          ]) },
        ],
      },
      {
        id: 'challenge',
        onGamePage: true,
        title: '챌린지 맵과 뺏기',
        blocks: [
          { type: 'list', items: [
            '챌린지 맵은 **한국 시간 하루 30곳**이 열려요. 모두 9×9 판이고 별·행성·도넛 같은 여러 모양이에요.',
            '열린 맵은 **닫히지 않고 날짜별로 계속 쌓여요.** 로비의 날짜 줄에서 오늘, 어제, 그 전날을 골라 그날의 30곳을 볼 수 있고, 지난 맵도 주인이 없으면 차지하고 주인이 있으면 뺏을 수 있어요.',
            '맵마다 **도전은 한 번**이에요. 시작을 누르면 판이 나타나고 서버의 시계가 바로 돌아요. 도중에 다른 맵을 시작하면 앞의 도전은 실패로 끝나요.',
            '처음 푼 사람이 맵의 **주인**이 되고, 주인보다 **빨리** 풀면 그 맵을 뺏어요. 같은 시간이면 주인이 지켜요. 내 맵은 다시 도전할 수 없어요.',
            '30곳 중 3곳은 들어가 보기 전까지 모르는 **블랙홀 맵**이에요. 조각이 11개 이상인 어려운 판이고, 차지하면 **3점**이에요. 나머지 맵은 1점이에요.',
            '순위는 **모든 날짜에 걸쳐** 지금 가진 맵의 점수를 더한 누적 점수로 정해요. 1등은 퍼즐 스너그 왕관을 받고, 맵을 처음 차지하면·10곳·50곳·100곳·블랙홀·1분 안에 풀기에 아이콘을 받아요.',
          ] },
          { type: 'callout', tone: 'note', title: '시간은 서버가 재요', text: '판은 시작할 때만 서버에서 오고, 끝내면 조각을 놓은 순서가 서버로 가요. 서버가 같은 판에서 처음부터 다시 놓아 보고, 자기 시계로 잰 시간으로 뺏기를 정해요. 사람 손으로 불가능할 만큼 빠른 풀이는 기록되지 않아요.' },
        ],
      },
      {
        id: 'battle',
        onGamePage: true,
        title: '친구 대전과 오픈 대전',
        lead: '모두에게 같은 판이 같은 순간 열리고, 먼저 채우는 사람이 이겨요.',
        blocks: [
          { type: 'list', items: [
            '대전은 **2~4명**이 함께해요. 방장이 판 크기(6×6 쉬움 · 7×7 보통 · 9×9 어려움)를 고르고, 모두 같은 판을 받아요. 제한 시간은 8·10·15분이에요.',
            '내 판은 가운데, 상대들은 둘레에 행성으로 보여요. 상대 판은 가려져 있고 **채운 비율(%)만** 실시간으로 보여요. 1등에게는 불꽃이 붙고 50·80·90%를 넘을 때마다 빛·불꽃·심장 박동 효과가 바뀌어요.',
            '누군가 먼저 다 채우면 나머지에게 **45초**가 주어져요. 순위는 다 채운 시간, 못 채웠다면 **채운 칸 수**로 정해요.',
            '끝나면 모두의 풀이가 **2×2 화면에서 동시에 다시 재생**돼요. 재생·일시 정지, 속도(×1~×8), 원하는 시점으로 넘기기도 돼요.',
          ] },
          { type: 'cards', items: [
            { title: '상대 %에 흔들리지 않기', body: '%는 판 위에 놓인 조각의 칸 수예요. 틀린 자리에 큰 조각을 먼저 놓아도 %는 오르지만 결국 빼야 해요. 상대가 빨리 올라가도 좁은 곳부터 채우는 원칙을 지키세요.' },
            { title: '45초가 시작되면', body: '다 채우기 어렵다면 남은 시간에는 **확실한 자리에 큰 조각부터** 놓아 칸 수를 늘리세요. 못 채운 사람끼리는 채운 칸 수로 순위를 가려요.' },
            { title: '복기로 배우기', body: '1등이 어느 구석부터 손댔는지, 어디서 조각을 뺐다 놓았는지 복기 화면에서 비교해 보세요. 같은 판이라 차이가 바로 보여요.' },
          ] },
          { type: 'callout', tone: 'note', title: '대전도 서버가 판정해요', text: '판은 시작 순간 서버가 모두에게 같이 나눠 줘요. 조각을 놓을 때마다 놓은 순서가 서버로 가고, 서버가 같은 판에서 다시 놓아 보며 채운 칸 수와 완성 시간을 자기 시계로 기록해요. 화면의 %와 순위도 모두 서버가 센 값이에요.' },
        ],
      },
    ],
    faq: [
      { q: '퍼즐 스너그는 무료인가요?', a: '네. 연습과 튜토리얼은 로그인 없이 무료로 할 수 있고, 챌린지 맵을 차지하려면 로그인만 하면 돼요.' },
      { q: '답이 정말 하나뿐인가요?', a: '네. 판을 만들 때 컴퓨터가 모든 조각의 모든 방향과 자리를 따져 답이 정확히 하나인 판만 남겨요.' },
      { q: '조각은 어떻게 돌리고 뒤집나요?', a: '터치로는 조각을 탭하면 90° 회전, 위아래로 짧게 튕기면 뒤집기예요. 마우스로는 휠로 회전, 오른쪽 클릭으로 뒤집기, 끄는 중 R·F 키도 돼요.' },
      { q: '챌린지 맵을 다시 풀 수 있나요?', a: '맵마다 도전은 한 번뿐이에요. 대신 날마다 새 맵 30곳이 열리고, 지난 맵 중 아직 도전하지 않은 맵에도 언제든 도전할 수 있어요.' },
      { q: '지난 날짜의 맵은 사라지나요?', a: '아니요. 맵은 하루 30곳씩 열리고 닫히지 않아요. 로비의 날짜 줄에서 날짜를 고르면 그날의 맵이 나오고, 주인이 없으면 차지하고 주인이 있으면 뺏을 수 있어요. 점수와 순위도 모든 날짜를 합친 누적이에요.' },
      { q: '블랙홀 맵은 어떻게 찾나요?', a: '목록에서는 보통 맵과 똑같이 보여요. 시작해 봐야 블랙홀인지 알 수 있고, 누군가 차지한 블랙홀은 오늘의 블랙홀 목록에 나와요.' },
      { q: '친구와 대결할 수 있나요?', a: '네. 게임 시작 화면에서 친구 대전 방을 만들어 링크나 방 코드로 2~4명을 부르거나, 오픈 대전 방을 열어 누구나 들어오게 할 수 있어요. 끝나면 모두의 풀이를 함께 복기해요.' },
      { q: '조작법을 다시 보고 싶어요.', a: '게임 화면 오른쪽 위의 ? 버튼을 누르면 언제든 조작법 튜토리얼이 열려요. 웹(마우스)과 앱(터치) 조작이 함께 나와요.' },
      { q: '배경 음악은 무엇인가요?', a: '음악: AI 생성 (Google Gemini). 오른쪽 위 음표 버튼으로 끄고 켤 수 있고, 효과음과 따로 기억돼요.' },
    ],
    cta: { title: '지금 한 판 맞춰 볼까요?', body: '튜토리얼 네 판이면 조작을 다 익혀요. 그다음 오늘의 맵 30곳에서 주인을 노려 보세요.', button: '퍼즐 스너그 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play Puzzle Snug and strategy — solve polyomino fitting puzzles faster | PUZZLTHINK',
      description: 'How to play PUZZLTHINK’s original Puzzle Snug (a polyomino / pentomino fitting puzzle) and how to solve it fast: the 21 pieces, tap-to-turn and flick-to-flip controls, filling the narrowest spots first, counting cells, checkerboard colouring, a worked example, stealing challenge maps and black hole maps.',
      keywords: ['Puzzle Snug', 'polyomino puzzle', 'pentomino puzzle', 'tiling puzzle', 'block fitting puzzle', 'tetromino', 'logic puzzle', 'PUZZLTHINK original'],
    },
    title: 'How to play Puzzle Snug, and how to solve it faster',
    lead: 'Few pieces fit into the narrowest spot on the board. Start there.',
    intro: [
      'Puzzle Snug is an original puzzle made for PUZZLTHINK. Fill every empty socket of a star- or planet-shaped board with **pieces made of planet balls**. The pieces are the **21 shapes** of one to five cells (polyominoes), and each board gives you some of them. The computer checks every possibility and only deals **boards with exactly one solution**.',
      'In the challenge, **speed** matters. Every map has an owner, and a faster clear steals the map and its points. This guide covers the rules and controls, how to think faster, a worked example and the challenge rules.',
    ],
    gamePageTitle: 'Puzzle Snug — a polyomino puzzle: fit the planet pieces into the outline',
    summary: 'Rules and controls, narrowest spots first, counting cells and checkerboard colouring, each piece’s spots, a worked example, challenge maps, steals, black holes, and friend battles with replays.',
    sections: [
      {
        id: 'background',
        title: 'What kind of puzzle is it?',
        blocks: [
          { type: 'p', text: 'Shapes made of squares joined edge to edge are called **polyominoes**: a domino has two cells, a tetromino four and a pentomino five. **Tiling puzzles**, where such pieces cover a given shape with no gaps, are an old family. Puzzle Snug is a PUZZLTHINK original that builds fresh boards from all 21 pieces of one to five cells and only deals boards **proven to have a single solution**. “Snug” means fitting just right.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            'Fill **every empty socket** of the board with pieces to clear it. Nothing goes outside the board or into its holes (the dark cells).',
            'Every piece in the tray is used **exactly once**. No piece and no cell is left over.',
            'Pieces with a dashed ring are **fixed**: they start on the board and never move.',
            'Pieces may be turned and flipped. Every board has **exactly one way** to fit.',
          ] },
          { type: 'h3', text: 'Controls' },
          { type: 'list', items: [
            '**Drag and drop**: drop a piece on the board and it snaps into the nearest spot where it fits; drop it where it cannot fit and it returns to the tray. Placed pieces can be dragged again, or dragged off the board.',
            '**Tap = turn**: a tap turns the piece 90° clockwise around the ball you touched. A piece on the board that no longer fits where it is goes back to the tray.',
            '**Flick = flip**: a quick short flick up or down mirrors the piece. While dragging, tap the screen with a second finger to turn the piece in your hand.',
            '**Mouse**: wheel to turn (down is clockwise), right-click to flip, or R and F while dragging. Escape sends the selected piece back to the tray.',
          ] },
          { type: 'table', head: ['Mode', 'Board', 'Pieces', 'Notes'], rows: [
            ['Practice Intro', '5×5', '2–4', 'Learn the controls'],
            ['Practice Easy', '6×6', '3+', 'Small planets with holes'],
            ['Practice Normal', '7×7', '4+', 'Stars, hearts, rockets'],
            ['Practice Hard', '9×9', '5–7', 'Challenge-sized'],
            ['Challenge map', '9×9', '8–10', '27 a day, 1 point'],
            ['Black hole map', '9×9', '11+', '3 a day, 3 points'],
          ], caption: 'Practice deals a new board any time, no sign-in needed. Hints and easy mode (a preview of where a piece fits) are practice-only.' },
        ],
      },
      {
        id: 'narrow',
        onGamePage: true,
        level: 'beginner',
        title: 'Fill the narrowest spots first',
        lead: 'The answer hides in the corners and narrow passages, not in the open middle.',
        blocks: [
          { type: 'p', text: 'Look at each empty cell and ask **how many pieces could cover it**. Almost anything fits in the open middle, but a one-cell passage next to a hole or a boxed-in corner leaves only a few pieces and directions. Fill the cells with the fewest options first: you make fewer mistakes, and each piece you place cuts the options of the cells around it, so the rest falls in a chain.' },
          { type: 'cards', items: [
            { title: 'One-wide passages', body: 'A strip one cell wide takes only **straight pieces** (bars of 2, 3, 4 or 5) or a piece that bends at the strip’s end. Count the strip and you know which bar.' },
            { title: 'A cell walled on three sides', body: 'A cell closed on three sides holds **the end of a piece**. Only the one open direction matters.' },
            { title: 'Next to fixed pieces', body: 'Fixed pieces are walls. Start with the small rooms between fixed pieces and holes.' },
          ] },
        ],
      },
      {
        id: 'count',
        onGamePage: true,
        level: 'intermediate',
        title: 'Count the cells, place big pieces first',
        lead: 'Every time you place a piece, count the size of the rooms it leaves.',
        blocks: [
          { type: 'p', text: 'As you place pieces the board splits into **rooms** (connected groups of empty cells). Each room’s size must be made exactly from the sizes of pieces still in the tray. Say the tray holds pieces of 5, 4 and 3 cells and you have made a 3-cell room and a 7-cell room: 7 can only be 4 + 3, so the 5 has nowhere to go and the move is dead. **Take back a move that leaves rooms of impossible size** right away, and you save time.' },
          { type: 'cards', items: [
            { title: 'Big pieces first', body: 'Five-cell pieces, especially awkward ones like the **X (plus)**, **W** and **U**, have few places to go. Save the small pieces for the last gaps and place the big ones first.' },
            { title: 'Watch single cells', body: 'A lone empty cell with no one-cell piece (the sun) in the tray means the move was wrong. If the sun is in the tray, that lone cell is often its home.' },
            { title: 'Checkerboard colouring', body: 'Colour the board like a chessboard: most pieces cover the two colours equally (or within one). The T tetromino covers them 3 to 1. If a room’s colour counts differ by more than the remaining pieces can make up, the room is a dead end.' },
          ] },
          { type: 'callout', tone: 'tip', title: 'To solve faster', text: 'Don’t spend time turning pieces on the board. **Tap to set the direction in the tray first**, then drop it in one go. You don’t need to aim exactly: it snaps into the nearest spot where it fits.' },
        ],
      },
      {
        id: 'shapes',
        level: 'intermediate',
        title: 'Every piece has its kind of spot',
        lead: 'Know the character of the 21 pieces and you see their spots the moment you look at the tray.',
        blocks: [
          { type: 'p', text: 'Pieces of the same size fit in very different numbers of places. The **X (plus)** needs a cell open on all four sides, the **U** wants a notch or the end of a fixed piece to wrap around, and the **W** only fits stair-shaped edges. Long pieces like the **L and the bars** fit almost anywhere along an edge, so keep them for last. When you look at the tray, ask **“where can only this go?”** for the awkward pieces first.' },
          { type: 'table', head: ['Piece', 'Fits best', 'When to place'], rows: [
            ['X plus (5)', 'A cell open on all four sides', 'First: only one or two spots'],
            ['U (5)', 'A notch, around the end of a fixed piece', 'Early'],
            ['W, Z, S stairs (4–5)', 'Stepped edges, diagonal borders', 'Early'],
            ['T (4–5)', 'A one-cell bump off a wall', 'Middle'],
            ['L, J, bars (2–5)', 'Long edges, narrow corridors', 'Late: filling gaps'],
            ['Sun (1), domino (2)', 'The last one or two cells', 'Last'],
          ], caption: 'Pieces that must be mirrored (S↔Z, L↔J, N, F…) never fit by turning alone. If it never lines up, flick to flip.' },
          { type: 'cards', items: [
            { title: 'Follow the border', body: 'The outer border is a long run of cells closed on one side. Start in a corner and work around the border in one direction; you end with one wide, easy room in the middle.' },
            { title: 'Parity finds dead ends', body: 'Colour the board like a chessboard: pieces like the T and F make up the difference between light and dark cells. If those pieces are down and a room’s colours still don’t match, undo the last move.' },
            { title: 'Two choices? Count both', body: 'When a cell is down to two pieces, count the rooms each would leave. One of them almost always leaves a room no remaining pieces can fill.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'beginner',
        title: 'A worked example',
        lead: 'A 6×6 planet with one hole: the aurora (L) and the ice world are fixed, and six pieces fill the rest.',
        blocks: [
          { type: 'figure', node: fig('', 'psg0'), caption: 'The bottom row has holes at both ends, and the ice world sits above its middle two cells.' },
          { type: 'steps', items: steps([
            { title: 'The 4-cell strip at the bottom: Neptune (bar of 4)', body: 'The middle two cells of the bottom row are blocked by the ice world above, so they only connect sideways, and the leftmost cell only connects to the right. **The bar of 4** fills the four cells between the corner holes in one go.' },
            { title: 'The left column: Mars (bar of 3)', body: 'The three cells down the left edge are walled by the aurora on the right and a hole below. One wide, three long: **the bar of 3**.' },
            { title: 'The top corner: the mint moon (V of 5)', body: 'Sixteen cells are left for the domino (2), L (4), N (5) and V (5). The top-left cell is blocked by the aurora below, so it only connects to the right. **The V**, three cells along the top row bending down at the end, is what leaves the rest in shapes the other pieces fill exactly.' },
            { title: 'The last 8 cells: domino, N and L', body: 'The staircase on the top right is the **N**, the bent four below it the **L**, and the two cells left in the middle the **domino**. This is the only answer.' },
          ]) },
        ],
      },
      {
        id: 'challenge',
        onGamePage: true,
        title: 'Challenge maps and steals',
        blocks: [
          { type: 'list', items: [
            '**Thirty challenge maps open every day** (Korea time). All are 9×9 boards in many shapes: stars, planets, rings and more.',
            'Maps **never close; they pile up by date.** Pick today, yesterday or any earlier day on the lobby’s date strip to see that day’s thirty. An old map can still be claimed if it has no owner, or stolen if it has one.',
            '**One try per map.** Press start and the board appears with the server’s clock already running. Starting another map midway ends the earlier try as a fail.',
            'The first to clear a map becomes its **owner**; a **faster** clear steals it. A tie keeps the owner. You can’t replay a map you own.',
            'Three of the thirty are **black hole maps**, unknown until you go in. They have 11 or more pieces and are worth **3 points**; the others are worth 1.',
            'The ranking is your total over **all days**: the points of every map you hold now. The #1 gets the Puzzle Snug crown, and icons come with your first map, 10, 50 and 100 maps, a black hole and a clear under a minute.',
          ] },
          { type: 'callout', tone: 'note', title: 'The server keeps the time', text: 'The board comes from the server only at the start, and when you finish the order you placed the pieces goes back to it. The server places them again on the same board and decides the steal by its own clock. Clears too fast for human hands are not recorded.' },
        ],
      },
      {
        id: 'battle',
        onGamePage: true,
        title: 'Friend battles and open battles',
        lead: 'Everyone gets the same board at the same moment; the first to fill it wins.',
        blocks: [
          { type: 'list', items: [
            'Battles are for **2–4 players**. The host picks the size (6×6 easy, 7×7 normal, 9×9 hard) and everyone gets the same board, with 8, 10 or 15 minutes.',
            'Your board sits in the middle and your rivals orbit it as planets. Their boards stay hidden: you only see **how much each has filled**, live. The leader is on fire, and glow, sparks and a heartbeat kick in at 50, 80 and 90%.',
            'Once someone fills the board, everyone else has **45 seconds**. Places go by finish time, then by **cells filled**.',
            'At the end, every solve **replays together in a 2×2 view**, with play, pause, speed (×1 to ×8) and a scrubber.',
          ] },
          { type: 'cards', items: [
            { title: 'Ignore their %', body: 'The % counts the cells of pieces on the board. A big piece in the wrong place still raises it, but it has to come out later. Keep filling the narrowest spots first.' },
            { title: 'When the 45 seconds start', body: 'If you won’t finish, use the time to place **sure pieces, biggest first**. Among non-finishers, cells filled decide the order.' },
            { title: 'Learn from the replay', body: 'Compare where the winner started and where they took pieces back out. Same board, so the difference is plain.' },
          ] },
          { type: 'callout', tone: 'note', title: 'The server judges battles too', text: 'The server deals the board to everyone at the start. Each move sends your placement order; the server replays it on the same board and records cells filled and finish time by its own clock. The % and places on screen are the server’s counts.' },
        ],
      },
    ],
    faq: [
      { q: 'Is Puzzle Snug free?', a: 'Yes. Practice and the tutorial are free without signing in; to own challenge maps you just need to sign in.' },
      { q: 'Is there really only one answer?', a: 'Yes. When a board is made, the computer tries every direction and position of every piece and keeps only boards with exactly one solution.' },
      { q: 'How do I turn and flip pieces?', a: 'On touch, tap a piece to turn it 90° and flick it up or down to flip it. With a mouse, use the wheel to turn and right-click to flip, or R and F while dragging.' },
      { q: 'Can I replay a challenge map?', a: 'Each map has one try. Thirty new maps open every day, and you can play any earlier map you haven’t tried yet.' },
      { q: 'Do old days’ maps go away?', a: 'No. Thirty maps open a day and never close. Pick a date on the lobby’s date strip to see that day’s maps; claim one with no owner or steal one that has an owner. Points and the ranking add up over all days.' },
      { q: 'How do I find a black hole map?', a: 'In the list it looks like any other map. You only know when you start it; black holes someone owns appear in today’s black hole list.' },
      { q: 'Can I race my friends?', a: 'Yes. On the start screen, create a battle room and invite 2–4 players with the link or room code, or open an open room anyone can join. Afterwards everyone’s solves replay together.' },
      { q: 'How do I see the controls again?', a: 'Press the ? button at the top right of the game at any time to open the controls tutorial. It shows both mouse (web) and touch (app) controls.' },
      { q: 'What is the background music?', a: 'Music: AI-generated (Google Gemini). Turn it on or off with the note button at the top right; it is remembered apart from sound effects.' },
    ],
    cta: { title: 'Fit one now?', body: 'Four tutorial boards teach every control. Then go after the owners of today’s 30 maps.', button: 'Play Puzzle Snug' },
  },
};

export default guide;
