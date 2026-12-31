// 안개 슬리더 guide. Rules follow supabase/migrations/20271226100000_fog_slither.sql and src/lib/fogSlither.ts:
// square boards (maps 8×8 / 9×9 / 10×10, practice 5×5 / 7×7 / 10×10), 3 lamps, a settled edge reveals the 1–2 cells it touches,
// a wrong settle costs a lamp and the edge is set the right way, one Dawn Wind per board (3×3 around a cell),
// score = time + 30 s a miss + 20 s for the wind, maps are members-only (claim a new one, or one try per map to steal
// it with a lower score; ranked by maps held), the clock never stops.
// No board here comes from the pool: every example is drawn by hand.
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'fogSlither',
  origin: { kind: 'original' },
  updated: '2026-12-16',
  related: ['slitherlink', 'hexslither', 'nonogram', 'hitori'],
  ko: {
    meta: {
      title: '안개 슬리더 공략 — 하는 법, 안개 걷는 순서, 등불 아끼는 요령 | PUZZLTHINK 오리지널 퍼즐',
      description: '숫자가 안개에 숨은 슬리더링크, 안개 슬리더 공략. 하는 법, 첫 수 찾기, 0과 3으로 안개 걷기, 어느 변부터 확정할지, 연필과 새벽바람 쓰는 때, 맵 차지·맵 뺏기 기록 계산까지.',
      keywords: ['안개 슬리더', '안개 슬리더 공략', '안개 슬리더링크', '슬리더링크 공략', '슬리더링크 하는 법', '안개 슬리더 맵 뺏기', '슬리더링크 맵 뺏기'],
    },
    title: '안개 슬리더 공략',
    lead: '보이는 숫자로 확신할 수 있는 변만 확정하고, 걷힌 안개를 다음 단서로 써요.',
    intro: [
      '안개 슬리더는 **슬리더링크** 위에 **안개**를 덮은 PUZZLTHINK 오리지널 퍼즐이에요. 규칙은 슬리더링크와 같지만, 처음엔 숫자 대부분이 보이지 않아요. 변 하나를 선이나 ✕로 **확정**할 때마다 그 변에 닿은 칸의 안개가 걷히고, 그 숫자가 다음 수를 알려 줘요.',
      '그래서 이 퍼즐은 "어디에 선이 있나"와 함께 "어디부터 걷어야 길이 열리나"를 같이 생각하게 돼요. 이 공략은 규칙, 첫 수 찾는 법, 안개를 걷는 순서, 등불(목숨)을 아끼는 요령을 차례로 다뤄요. 예시 판은 모두 공략용으로 손으로 만든 판이에요.',
    ],
    gamePageTitle: '안개 슬리더 — 숫자가 안개에 숨은 슬리더링크',
    summary: '하는 법, 첫 수 찾기, 안개 걷는 순서, 등불 아끼기, 연필과 새벽바람, 맵 차지와 뺏기.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '어떤 게임인가요',
        blocks: [
          { type: 'p', text: '슬리더링크는 숫자가 처음부터 모두 보이는 퍼즐이에요. 판 전체를 한눈에 보고 가장 쉬운 곳부터 풀면 되죠. 안개 슬리더는 그 판을 **새벽 호수의 안개** 속에 숨겼어요. 플레이어는 등불지기가 되어 호숫가 둘레길에 등불을 하나씩 걸고, 등불이 비추는 곳의 숫자만 볼 수 있어요.' },
          { type: 'p', text: '판은 모두 **보이는 숫자만으로 끝까지 논리적으로 풀리도록** 만들었어요. 어느 순서로 풀어도, 확실한 수만 두면 언젠가 다음 확실한 수가 나와요. 찍지 않아도 돼요.' },
          { type: 'p', text: '숨은 숫자와 정답은 **서버에만** 있어요. 화면에는 안개가 걷힌 숫자만 오고, 변을 확정할 때마다 서버가 맞는지 확인해요. 그래서 페이지를 뒤져도 판이 나오지 않아요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '점과 점 사이의 변에 선을 그어 **하나의 닫힌 고리**를 만들어요. 고리는 갈라지거나 엇갈리지 않고, 한 점을 두 번 지나지 않아요.',
            '칸의 숫자는 **그 칸을 두른 네 변 가운데 선의 개수**예요. 숫자가 없는 칸(빈 칸)은 몇 개든 괜찮아요.',
            '처음엔 칸 대부분이 **안개**에 덮여 있어요. 변을 **등불(선)** 또는 **✕(선 없음)**로 확정하면, 그 변에 닿은 칸 1~2개의 안개가 걷혀요.',
            '확정은 서버가 바로 확인해요. 맞으면 그대로 남고, **틀리면 등불 하나가 꺼지고** 그 변은 맞는 쪽으로 정해져요(흉터가 남아요). 등불 3개가 다 꺼지면 그 판은 끝이에요.',
            '**연필**은 확정 없이 그려 보는 도구예요. 서버에 가지 않고 안개도 걷히지 않아요.',
            '**새벽바람**은 한 판에 한 번, 고른 칸 둘레 3×3의 안개를 걷어요. 기록에 20초가 붙어요.',
            '모든 변이 정해지면 고리에 불이 돌고 안개가 걷히며 클리어예요.',
          ] },
          { type: 'h3', text: '맵 모으기와 연습' },
          { type: 'table', head: ['', '새로운 맵', '맵 뺏기', '연습'], rows: [
            ['판', '아무도 풀지 않은 8×8 · 9×9 · 10×10', '남이 가진 맵 (크기별로)', '5×5 입문 · 7×7 보통 · 10×10 어려움'],
            ['기회', '몇 개든 (로그인)', '맵마다 한 번 (로그인)', '몇 판이든, 로그인 없이도'],
            ['이기면', '그 맵이 내 맵', '주인보다 기록이 좋으면 내 맵', '—'],
            ['기록', '시간 + 실수 1번당 30초 + 새벽바람 20초', '같음 (주인 기록을 넘기면 그 자리에서 끝)', '기록 없음'],
            ['포기', '가능 (정답은 안 보여 줘요)', '가능 (다시 못 해요)', '가능, 정답을 보여 줘요'],
          ] },
          { type: 'p', text: '순위는 **지금 가진 맵 개수**예요. 세 크기를 모두 합친 **종합 순위**가 기본이고, 8×8 · 9×9 · 10×10 **크기별 순위**도 따로 있어요. 맵을 뺏기면 개수가 줄어요. 맵은 한 번에 하나씩 풀고, 다른 맵을 시작하면 하던 맵은 실패로 끝나요.' },
          { type: 'callout', tone: 'note', title: '같은 맵, 다른 방향', text: '같은 맵이라도 사람마다 판이 **돌아가거나 뒤집혀** 나와요. 난이도는 똑같고, 남의 화면을 그대로 따라 그리면 틀려요.' },
        ],
      },
      {
        id: 'first-moves',
        onGamePage: true,
        level: 'beginner',
        title: '첫 수 찾기',
        lead: '모든 판에는 처음 보이는 숫자만으로 둘 수 있는 확실한 수가 있어요.',
        blocks: [
          { type: 'cards', items: [
            { title: '0 둘레는 모두 ✕', body: '0이 보이면 그 칸의 네 변에 ✕를 놓아요. ✕ 네 개가 이웃 칸 네 개의 안개를 걷어 줘서, 첫 수로 가장 좋아요.', tag: '가장 쉬움' },
            { title: '모서리의 3', body: '판의 모서리 칸에 3이 있으면 모서리를 이루는 두 바깥 변은 선이에요. 등불 두 개를 걸고 시작해요.' },
            { title: '모서리의 1', body: '판의 모서리 칸에 1이 있으면 모서리의 두 바깥 변은 ✕예요. 선이 모서리 점에 들어오면 나갈 곳이 없기 때문이에요.' },
            { title: '나란한 3·3', body: '3 두 개가 옆으로 붙어 있으면 둘 사이 변과 양쪽 바깥 변(세 줄 모두)은 선이에요.' },
          ] },
          { type: 'p', text: '첫 수를 두면 그 변에 닿은 칸이 드러나요. 새로 나온 숫자가 0이거나 이미 다 찬 숫자라면, 그 칸 둘레를 또 확정할 수 있어요. 이렇게 **안개가 걷히는 사슬**을 따라가는 게 기본 흐름이에요.' },
        ],
      },
      {
        id: 'reading-fog',
        level: 'intermediate',
        title: '안개를 걷는 순서',
        lead: '확실한 수가 여럿일 때는, 더 많은 정보를 여는 쪽을 먼저 두세요.',
        blocks: [
          { type: 'list', items: [
            '**두 칸에 닿는 변을 먼저.** 판 안쪽 변은 칸 두 개를, 테두리 변은 한 개를 걷어요. 같은 확신이라면 안쪽 변이 정보가 두 배예요.',
            '**안개 쪽으로 뻗는 변을 먼저.** 이미 보이는 칸 사이의 변은 새로 걷히는 칸이 없어요. 안개에 닿는 변을 확정해야 새 숫자가 나와요.',
            '**✕도 아끼지 마세요.** ✕는 선만큼 안개를 걷어요. 선을 더 그을 데가 없으면, 확실한 ✕로 안개를 여는 것도 좋은 수예요.',
            '**빈 칸도 정보예요.** 안개가 걷혔는데 숫자가 없다면, 그 칸은 어떤 개수도 될 수 있다는 뜻이에요. 그 칸은 단서가 아니니 옆의 숫자를 보세요.',
          ] },
          { type: 'callout', tone: 'tip', title: '선 끝을 따라가기', text: '선이 한 점에 하나만 들어와 있고 나갈 수 있는 변이 하나뿐이면 그 변은 선이에요. 안개와 상관없이 쓸 수 있는 규칙이라, 막혔을 때 가장 먼저 찾아볼 곳이에요.' },
        ],
      },
      {
        id: 'saving-lamps',
        level: 'intermediate',
        title: '등불 아끼기',
        blocks: [
          { type: 'p', text: '확정은 되돌릴 수 없어요. **"아마 이거겠지"는 연필로**, 확실할 때만 등불이나 ✕를 거세요. 연필로 그린 선은 다른 기기와 공유되지 않고 이 기기에만 남아요.' },
          { type: 'p', text: '휴대폰에서는 **두 번 탭** 설정이 기본으로 켜져 있어요. 첫 탭은 후보로 표시만 하고, 같은 변을 한 번 더 탭해야 확정돼요. 손가락이 빗나가 등불을 잃는 일을 막아 줘요.' },
          { type: 'p', text: '틀린 변에는 붉은 흉터가 남고 맞는 쪽으로 정해져요. 등불은 잃었지만 그 변의 정답과, 그 변에 닿은 칸은 얻었어요. 거기서 다시 이어 가면 돼요.' },
        ],
      },
      {
        id: 'what-if',
        level: 'advanced',
        title: '막혔을 때: 한 수 가정',
        blocks: [
          { type: 'p', text: '보통·어려움 판에는 패턴만으로는 안 풀리는 곳이 있어요. 그럴 때는 변 하나를 **연필로 가정**해 보세요. "여기가 선이라면" 하고 따라가다 어느 점에 선이 세 개 모이거나, 숫자가 넘치거나, 고리가 일찍 닫히면 그 가정은 틀렸어요. 그러면 그 변은 ✕로 확정할 수 있어요.' },
          { type: 'p', text: '모든 판은 **한 수 가정**보다 깊은 추론 없이 풀리도록 만들었어요. 가정을 두 겹 세 겹 쌓아야 할 것 같다면, 아직 못 본 쉬운 수가 있다는 신호예요.' },
          { type: 'p', text: '그래도 막히면 **새벽바람**을 쓰세요. 걷히지 않은 숫자가 몰려 있는 곳 한가운데 칸을 고르면 가장 많이 걷혀요. 맵에선 20초가 붙지만, 실수 하나(30초)보다 싸요.' },
        ],
      },
      {
        id: 'scoring',
        title: '기록과 순위',
        blocks: [
          { type: 'p', text: '맵 기록은 **걸린 시간 + 실수 1번당 30초 + 새벽바람 20초**예요. 시계는 서버에서 재고, 창을 닫아도 멈추지 않아요. 맵을 열면 바로 끝까지 푸는 게 좋아요.' },
          { type: 'p', text: '맵 뺏기에서는 화면 위 막대에 **주인 기록까지 남은 시간**이 보여요. 실수와 바람을 더한 기록이 주인 기록에 닿으면 그 자리에서 도전이 끝나요.' },
          { type: 'p', text: '세 크기를 합친 종합 순위와 크기별 순위가 있어요. 모두 **가진 맵 개수** 순, 같으면 가진 맵 가운데 가장 좋은 기록 순이에요. 맵에서는 실패해도 정답을 보여 주지 않아요. 다른 사람이 계속 도전하는 맵이라서요.' },
        ],
      },
    ],
    faq: [
      { q: '안개 슬리더는 슬리더링크와 뭐가 다른가요?', a: '고리와 숫자의 규칙은 같아요. 다른 점은 숫자 대부분이 안개에 숨어 있고, 변을 확정할 때마다 그 변에 닿은 칸이 드러난다는 것, 그리고 틀린 확정은 등불(목숨)을 하나 잃는다는 거예요.' },
      { q: '찍어야 하는 판도 있나요?', a: '없어요. 모든 판은 처음 보이는 숫자에서 시작해, 확실한 수를 두고 드러난 숫자를 쓰는 것만으로 끝까지 풀리는지 만들 때 확인했어요.' },
      { q: '맵 모으기는 왜 로그인해야 하나요?', a: '맵의 주인과 기록이 남고 그걸로 순위를 겨루기 때문이에요. 연습은 로그인 없이 몇 판이든 할 수 있어요.' },
      { q: '슬리더링크 대항전에서도 안개 판을 하나요?', a: '네. 12/21 시즌부터 대항전의 모든 칸이 안개 판이에요(바깥 10×10, 안쪽 11×11, 왕좌 12×12). 지도·칸 차지·뺏기 규칙은 그대로이고, 기록은 시간 + 실수 1번당 30초예요. 새벽바람은 쓸 수 없고, 판을 5초 이상 떠나면 미인정돼요.' },
      { q: '내 맵을 뺏기면 다시 찾아올 수 있나요?', a: '한 맵에는 한 번만 도전할 수 있어서 같은 맵은 다시 못 해요. 새로운 맵을 차지하거나 다른 사람의 맵을 뺏어 개수를 늘려 보세요.' },
      { q: '같은 맵인데 왜 모양이 달라 보여요?', a: '같은 맵을 사람마다 돌리거나 뒤집어서 보여 줘요. 난이도와 풀이는 똑같아요.' },
      { q: '연필로 그린 선은 어디에 저장되나요?', a: '지금 쓰는 기기에만 저장돼요. 서버로 가지 않고, 안개도 걷지 않고, 기록에도 영향이 없어요.' },
      { q: '실수했는데 판이 왜 바뀌었어요?', a: '틀린 변은 맞는 쪽으로 정해지고 붉은 흉터가 남아요. 등불은 하나 꺼지지만 그 변의 정답과 닿은 칸을 얻으니, 거기서 이어 가면 돼요.' },
    ],
    cta: { title: '첫 맵을 차지해 볼까요?', body: '아무도 풀지 않은 맵이 8×8부터 10×10까지 기다려요. 연습은 로그인 없이 바로.', button: '안개 슬리더 하러 가기' },
  },
  en: {
    meta: {
      title: 'Fog Slither guide — rules, which fog to lift first, keeping your lamps | a PUZZLTHINK original',
      description: 'A guide to Fog Slither, the slitherlink with its numbers hidden in fog: the rules, finding a first move, lifting fog with 0s and 3s, which edge to settle first, when to use the Pencil and the Dawn Wind, and how claiming and stealing maps works.',
      keywords: ['Fog Slither', 'Fog Slither guide', 'Fog Slitherlink', 'slitherlink strategy', 'how to play slitherlink', 'slitherlink map challenge'],
    },
    title: 'Fog Slither guide',
    lead: 'Settle only the edges the visible numbers prove, and use the fog you lift as your next clue.',
    intro: [
      'Fog Slither is a PUZZLTHINK original: a **slitherlink** laid under **fog**. The rules are slitherlink\'s, but most numbers start out of sight. Each time you **settle** an edge as a line or an ✕, the fog lifts off the cells it touches, and the numbers there tell you where to go next.',
      'So besides "where are the lines" you also think about "where should I open up first". This guide covers the rules, finding a first move, the order to lift the fog in and how to keep your lamps (lives). Every example board was drawn by hand for the guide.',
    ],
    gamePageTitle: 'Fog Slither — a slitherlink with its numbers hidden in fog',
    summary: 'Rules, first moves, the order to lift the fog, keeping lamps, Pencil and Dawn Wind, claiming and stealing maps.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: 'What kind of game is it?',
        blocks: [
          { type: 'p', text: 'In a slitherlink every number is in plain sight from the start: you scan the whole board and begin wherever it is easiest. Fog Slither hides that board in the **mist of a lake at dawn**. You are the lamp keeper, hanging lamps one by one along the shore path, and you only see the numbers your lamps light up.' },
          { type: 'p', text: 'Every board is built to be **solvable by logic from what you can see**. Whatever order you go in, as long as you only make moves you are sure of, another sure move always turns up. You never have to guess.' },
          { type: 'p', text: 'The hidden numbers and the answer stay **on the server**. Your screen only gets the numbers you have uncovered, and the server checks each edge you settle. Digging through the page will not find the board.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            'Draw lines between dots to make **one closed loop**. It never branches or crosses and never passes a dot twice.',
            'A number counts **how many of the four sides of its cell are lines**. A cell without a number (a blank) can have any count.',
            'Most cells start under **fog**. Settle an edge as a **Lamp (line)** or an **✕ (no line)** and the fog lifts off the one or two cells it touches.',
            'The server checks every settle at once. Right, and it stays; **wrong, and a lamp goes out** and the edge is set the right way (it keeps a scar). When all three lamps are out, the board is over.',
            'The **Pencil** sketches without settling. Nothing goes to the server and no fog lifts.',
            'The **Dawn Wind**, once a board, lifts the fog in the 3×3 around a cell you pick. It adds 20 s to your score.',
            'When every edge is settled, light runs around the loop, the fog lifts and the board is cleared.',
          ] },
          { type: 'h3', text: 'Map collection and practice' },
          { type: 'table', head: ['', 'New map', 'Steal a map', 'Practice'], rows: [
            ['Board', 'An 8×8, 9×9 or 10×10 nobody has solved', 'A map someone holds, by size', '5×5 starter · 7×7 medium · 10×10 hard'],
            ['Tries', 'As many as you like (sign-in)', 'One per map (sign-in)', 'As many as you like, no sign-in'],
            ['Win', 'The map is yours', 'Beat the holder\'s score and it is yours', '—'],
            ['Score', 'Time + 30 s a miss + 20 s for the wind', 'The same (it ends once you pass the holder)', 'Not recorded'],
            ['Give up', 'Yes (no answer shown)', 'Yes (no second try)', 'Yes, and the answer is shown'],
          ] },
          { type: 'p', text: 'The ranking counts **the maps you hold now**. The main one is **overall**, all sizes together; **8×8, 9×9 and 10×10** each have their own too. Lose a map and the count drops. Maps are solved one at a time: starting another ends the one in progress as a loss.' },
          { type: 'callout', tone: 'note', title: 'Same map, turned around', text: 'Even on the same map, each player sees the board **rotated or mirrored**. The difficulty is identical; copying someone else\'s screen line for line goes wrong.' },
        ],
      },
      {
        id: 'first-moves',
        onGamePage: true,
        level: 'beginner',
        title: 'Finding a first move',
        lead: 'Every board has a sure move using only the numbers you can see at the start.',
        blocks: [
          { type: 'cards', items: [
            { title: 'A 0: ✕ all around', body: 'Put an ✕ on all four sides of a 0. Those four ✕s lift the fog off up to four neighbours, which makes it the best opening there is.', tag: 'Easiest' },
            { title: 'A 3 in a corner', body: 'A 3 in a corner cell of the board has both outer edges of the corner as lines. Start with two lamps.' },
            { title: 'A 1 in a corner', body: 'A 1 in a corner cell has both outer edges of the corner as ✕: a line entering the corner dot would have nowhere to go.' },
            { title: 'Two 3s side by side', body: 'Two 3s next to each other have the edge between them and both far edges as lines, all three.' },
          ] },
          { type: 'p', text: 'Your first move uncovers the cells it touches. If a new number is a 0, or already has all its lines, you can settle around it too. Following this **chain of lifting fog** is the basic rhythm of the game.' },
        ],
      },
      {
        id: 'reading-fog',
        level: 'intermediate',
        title: 'Which fog to lift first',
        lead: 'When you have several sure moves, play the one that opens up more.',
        blocks: [
          { type: 'list', items: [
            '**Inner edges first.** An edge inside the board touches two cells; one on the rim touches one. Equally sure, the inner one tells you twice as much.',
            '**Edges reaching into the fog first.** An edge between two cells you can already see uncovers nothing new. Settle the ones touching fog to get new numbers.',
            '**Do not save your ✕s.** An ✕ lifts as much fog as a line. When there is no line left to draw, a sure ✕ is a fine way to open things up.',
            '**A blank is news too.** If the fog lifts and there is no number, that cell can take any count. It is no clue, so look at its neighbours.',
          ] },
          { type: 'callout', tone: 'tip', title: 'Follow the line ends', text: 'If a dot has one line in and only one free edge out, that edge is a line. This works regardless of the fog, so it is the first thing to look for when you are stuck.' },
        ],
      },
      {
        id: 'saving-lamps',
        level: 'intermediate',
        title: 'Keeping your lamps',
        blocks: [
          { type: 'p', text: 'A settled edge cannot be undone. **"Probably" goes in Pencil**; settle a lamp or an ✕ only when you are sure. Pencil marks stay on this device and are never shared.' },
          { type: 'p', text: 'On phones **two-tap** is on by default: the first tap only marks a candidate, and a second tap on the same edge settles it. It stops a slipped finger from costing you a lamp.' },
          { type: 'p', text: 'A wrong edge gets a red scar and is set the right way. You lost a lamp, but you gained that edge\'s answer and the cells it touches. Carry on from there.' },
        ],
      },
      {
        id: 'what-if',
        level: 'advanced',
        title: 'When stuck: one what-if',
        blocks: [
          { type: 'p', text: 'Medium and hard boards have spots that patterns alone do not crack. **Pencil in** one edge and follow it: "if this is a line…". If some dot ends up with three lines, a number overflows or the loop closes early, the guess was wrong, and that edge is a sure ✕.' },
          { type: 'p', text: 'Every board is built to need nothing deeper than **one what-if**. If it feels like you need to stack guesses two or three deep, there is an easier move you have not spotted yet.' },
          { type: 'p', text: 'Still stuck? Use the **Dawn Wind**. Pick the middle of the thickest patch of fog to lift the most. On a map it costs 20 s, cheaper than a miss (30 s).' },
        ],
      },
      {
        id: 'scoring',
        title: 'Scores and ranking',
        blocks: [
          { type: 'p', text: 'A map score is **time taken + 30 s a miss + 20 s for the wind**. The server keeps the clock, and closing the window does not stop it: once you open a map, solve it through.' },
          { type: 'p', text: 'When stealing, the bar above the board shows **how much time is left before the holder\'s score**. Once your score (misses and wind included) reaches it, the try ends on the spot.' },
          { type: 'p', text: 'There is an overall ranking for all sizes together, and one for each size. All go by **maps held**, then by the best score among them. A map never shows its answer, even after a loss, because others keep trying it.' },
        ],
      },
    ],
    faq: [
      { q: 'How is Fog Slither different from slitherlink?', a: 'The loop and number rules are the same. The differences: most numbers are hidden in fog, each settled edge uncovers the cells it touches, and a wrong settle costs a lamp (a life).' },
      { q: 'Will I ever have to guess?', a: 'No. Every board was checked when it was made: starting from the numbers you see, making sure moves and using what they uncover solves it to the end.' },
      { q: 'Why do I need to sign in to collect maps?', a: 'Maps keep their holder and record, and the ranking is built from them. Practice needs no sign-in, as many boards as you like.' },
      { q: 'Is the Slitherlink Region Clash played under fog too?', a: 'Yes. From the 12/21 season every Clash cell is a fog board (10×10 outside, 11×11 inside, 12×12 for the throne). The map, taking and stealing cells work as before, and the record is time + 30 s per miss. There is no dawn wind, and leaving the board for 5 s or more voids the try.' },
      { q: 'Can I win back a map someone stole?', a: 'Each map allows one try, so not that one. Claim a new map or steal someone else\'s to raise your count again.' },
      { q: 'It is the same map, so why does mine look different?', a: 'Each player sees the same map rotated or mirrored. The difficulty and the solve are identical.' },
      { q: 'Where are my Pencil marks saved?', a: 'Only on the device you are using. They never go to the server, lift no fog and do not touch your score.' },
      { q: 'I made a mistake and the board changed. Why?', a: 'A wrong edge is set the right way and keeps a red scar. You lose a lamp but gain that edge\'s answer and the cells it touches, so carry on from there.' },
    ],
    cta: { title: 'Claim your first map?', body: 'Maps nobody has solved are waiting, from 8×8 to 10×10. Practice right away, no sign-in.', button: 'Play Fog Slither' },
  },
};

export default guide;
