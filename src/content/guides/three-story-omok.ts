// 3층 오목 guide. Rules follow src/lib/threeStoryOmok.ts (the [show]/[site] rule list at its top: side-6 hexagon of 91
// cells, 25 stones each, the 1-2-2-1 opening, place or move the top stone onto a neighbour, three levels, no stack taller
// than your own, exactly five / five on top / three adjacent on top, the mover wins ties, best of three, 160-action
// limit) and src/lib/threeStoryOmokRoom.ts (40 s an action in rooms). AI levels: src/lib/threeStoryOmokAi.ts.
// Broadcast facts: src/content/shows/bgx/three-story-omok.ts. Figures: scripts/three-story-omok/sim.ts and hell.ts (2026-12-11).
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'threeStoryOmok',
  origin: { kind: 'show', show: 'bgx' },
  updated: '2026-12-20',
  related: ['russianJanggi', 'fourThree', 'pointOmok', 'flipOmok'],
  ko: {
    meta: {
      title: '3층 오목 공략 — 피의 게임X 데스매치 규칙, 덮기와 3층 만들기 | PUZZLTHINK',
      description: '피의 게임X 3일차 데스매치 3층 오목 공략. 삼각형 격자와 돌 25개, 1-2-2-1 기본 배치, 놓기와 옮겨 쌓기, 높이 규칙, 정확히 5목·3층 다섯·이웃한 3층 셋, 덮기로 막고 공격하는 법과 3층을 쌓는 순서까지.',
      keywords: ['3층 오목 공략', '3층 오목 규칙', '피의 게임X 3층 오목', '3층 오목 룰', '쌓는 오목', '피의게임X 데스매치'],
    },
    title: '3층 오목 공략',
    lead: '오목인데 돌이 움직이고, 쌓여요. 위에서 본 색만 세니, 덮는 한 수가 막기이자 공격이에요.',
    intro: [
      '3층 오목은 삼각형 격자 위에서 하는 1:1 오목이에요. 차례마다 돌을 새로 놓거나, 판 위의 내 돌을 이웃 칸으로 옮겨요. 옮긴 칸에 돌이 있으면 그 위에 쌓이고, 판정은 **위에서 본 맨 위 돌 색**으로만 해요. 그래서 상대 줄 한가운데에 내 돌을 올리면 그 줄이 끊기고, 그 칸은 내 줄의 일부가 돼요.',
      '이 공략은 헷갈리기 쉬운 판정(장목, 동시 승리, 높이 규칙)부터 덮기 싸움, 3층 승리를 준비하는 순서, AI 네 단계의 성격까지 정리했어요.',
    ],
    gamePageTitle: '3층 오목 온라인 — 피의 게임X 데스매치 쌓는 오목을 웹에서',
    summary: '놓기와 옮겨 쌓기, 높이 규칙, 세 가지 승리, 덮기로 막고 공격하기, 3층 쌓는 순서.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '3층 오목은 어떤 게임인가요',
        blocks: [
          { type: 'p', text: '웨이브 「피의 게임X」(2026) 3일차 데스매치에 나온 게임이에요. 탈락 후보 두 사람이 3판 2선승으로 겨뤘어요. PUZZLTHINK 버전은 방송 규칙을 그대로 따르고, 방송에 나오지 않은 판 크기는 한 변 6칸 육각형(91칸)으로 정했어요.' },
          { type: 'p', text: 'AI(**쉬움**·**보통**·**어려움**·**매우 어려움**)와 1:1로 하거나, 친구 방·공개방에서 사람끼리 둘 수 있어요. 한 라운드는 보통 양쪽 합쳐 30~40수, 5~10분이에요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '기본 규칙',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**판**: 삼각형 격자의 교점 91칸. 칸마다 이웃이 여섯이고, 줄은 세 방향으로 나 있어요. 돌은 각자 **25개**.',
            '**기본 배치 1-2-2-1**: 선이 1개, 후가 2개, 선이 2개, 후가 1개를 놓아요. **정중앙**과 **내 돌의 이웃 칸**에는 놓을 수 없어요(상대 돌 옆은 괜찮아요).',
            '**차례**: 그다음부터 한 번씩 번갈아 둬요. 빈칸에 돌을 **놓거나**, 맨 위가 내 돌인 더미에서 그 돌을 이웃 칸으로 **옮겨요**. 옮긴 칸에 돌이 있으면 그 위에 쌓여요. 상대 돌 위도 돼요.',
            '**높이**: 더미는 **최대 3층**. 지금 서 있는 더미보다 **높은 더미로는 못 가요**. 1층 돌은 빈칸이나 1층 더미로, 2층 돌은 2층 더미까지 올라탈 수 있어요.',
            '**판정**: 위에서 본 맨 위 돌 색만 세요. 덮인 돌은 줄에서 빠지고, 위의 돌이 떠나면 다시 드러나요.',
            '**승리**: 한 줄로 **정확히 5개**(6개 이상은 무효), **3층에 내 돌 5개**, 또는 이웃으로 **이어진 3층 셋**(일자·꺾인 모양·삼각형 모두). 한 수로 두 사람의 조건이 함께 채워지면 **둔 사람이** 이겨요. 내 수 때문에 상대 조건만 채워지면(덮었던 돌을 드러내면) 상대가 이겨요.',
            '**매치**: 3판 2선승. 1라운드는 동전 던지기로 정한 사람이, 그다음은 **직전 라운드에서 진 사람이** 선공·후공을 골라요.',
          ] },
          { type: 'callout', tone: 'note', title: '사이트에서 정한 것', text: '판 크기(91칸), 1라운드 동전 던지기, 맨 위 돌만 옮기기, 둘 곳이 없으면 차례 넘기기, 한 라운드 양쪽 합쳐 **160수**를 넘기면 무승부(승수에 안 들어가고 최대 5라운드)는 방송에 없어서 사이트에서 정했어요.' },
        ],
      },
      {
        id: 'covering',
        onGamePage: true,
        level: 'beginner',
        title: '덮기: 한 수로 막고 공격하기',
        blocks: [
          { type: 'p', text: '보통 오목에서 막는 수는 내 줄에 도움이 안 될 때가 많아요. 3층 오목에서는 상대 줄의 돌 위에 내 돌을 **옮겨 올리면** 그 칸이 내 색이 되면서 상대 줄이 끊겨요. 막기와 공격이 한 수에 일어나요.' },
          { type: 'cards', columns: 1, items: [
            { title: '놓아서 막은 칸은 다시 덮여요', body: '빈칸에 놓아 막으면, 상대가 옆 돌을 옮겨 그 위에 올릴 수 있어요. 그러면 상대 돌이 한 칸 옮겨 가면서 줄이 다시 이어지기도 해요. 막을 때는 **상대가 덮을 수 없는 자리**(상대 돌이 이웃에 없거나, 더 낮은 더미만 이웃한 자리)인지 먼저 봐요.' },
            { title: '옮기면 빈자리가 생겨요', body: '돌을 옮기면 그 돌이 서 있던 칸이 비거나 아래 돌이 드러나요. 내 줄에서 돌을 빼 상대를 덮으면 내 줄이 끊길 수 있고, 덮어 둔 상대 돌을 드러내면 **상대가 이길 수도** 있어요(그 경우 상대 승리).' },
            { title: '높은 더미는 안전한 칸', body: '2층 더미 위의 돌은 1층 돌이 덮을 수 없어요. 내 줄의 중요한 칸을 2층으로 올려 두면 상대는 2층 돌로만 덮을 수 있어요.' },
          ] },
        ],
      },
      {
        id: 'third-level',
        level: 'intermediate',
        title: '3층 승리를 준비하는 순서',
        blocks: [
          { type: 'p', text: '3층은 **2층에 선 돌이 이웃한 2층 더미 위로 올라탈 때**만 생겨요. 1층 돌은 2층 더미에 오를 수 없으니까요. 그래서 3층 하나를 만들려면 2층 더미 두 개가 나란히 있어야 하고, 올라간 쪽은 1층이 줄어들어요.' },
          { type: 'list', ordered: true, items: [
            '1층 돌을 이웃 돌 위로 옮겨 **2층 더미**를 만들어요.',
            '그 옆에 2층 더미를 하나 더 만들어요.',
            '내 돌이 맨 위인 2층 더미의 돌을 옆 2층 더미로 옮기면 **3층**이 돼요(옮긴 쪽 더미는 1층으로 내려가요).',
            '이웃으로 이어진 3층 셋(일자·꺾인 모양·삼각형 모두), 또는 어디든 3층 다섯을 만들면 승리.',
          ] },
          { type: 'callout', tone: 'warn', title: '상대의 2층 쌍을 보세요', text: '2층 더미 두 개가 나란히 생기면 다음 수에 3층이 생길 수 있어요. 이웃한 3층 두 개가 생기면 그 양 끝 어디에 3층이 하나만 더 붙어도 지니까, 그 전에 한쪽 더미를 덮거나 흩어 두세요. AI 대국에서도 3층 승리는 열 판에 한두 번이지만, 나오면 대부분 막을 수 없는 쌍에서 나와요.' },
        ],
      },
      {
        id: 'opening',
        level: 'intermediate',
        title: '기본 배치와 초반',
        blocks: [
          { type: 'p', text: '기본 배치에서는 내 돌끼리 붙일 수 없어서 처음 여섯 돌이 흩어지고, 서로의 돌이 섞여요. 두 칸 떨어진 자리(사이에 빈칸 하나)는 놓을 수 있으니, **한 칸 건너 같은 줄**에 놓아 두면 배치가 끝난 뒤 사이를 채워 줄을 만들기 쉬워요.' },
          { type: 'p', text: '후공은 기본 배치에서 2개를 먼저 놓고 마지막 돌도 놓지만, 배치가 끝나면 선공이 먼저 둬요. AI끼리 둔 판에서는 선공이 조금 더 이겼어요(어려움 대 어려움 120판에서 56%).' },
        ],
      },
      {
        id: 'ai',
        title: 'AI 네 단계',
        blocks: [
          { type: 'table', head: ['단계', '성격'], rows: [
            ['쉬움', '한 번에 이길 수 있으면 대개 이기지만, 막기를 자주 놓쳐요. 규칙을 익히기 좋아요.'],
            ['보통', '한 수 뒤에 지는 수를 피하고, 판을 점수로 읽어 가장 좋아 보이는 수를 둬요.'],
            ['어려움', '내 수마다 상대의 좋은 응수를 여러 개 읽고, 그 뒤에 생기는 위협까지 계산해요. AI끼리 120판에서 보통을 77% 이겼어요.'],
            ['매우 어려움', '이어지는 공격과 막기를 여러 수 앞까지 읽어요. 한 수에 2초쯤 생각하고, AI끼리 96판에서 어려움을 모두 이겼어요.'],
          ] },
          { type: 'p', text: 'AI는 판에 보이는 것만으로 둬요. 어려움 AI를 이기면 **어려움 클리어**로 기록돼요. 매우 어려움은 2027년 1월 6일부터 [AI 헬모드](/hell)에 들어가요. 그날부터 이길 때마다 블랙피스를 1개 받고, 처음 이기면 번호가 새겨진 인증서를 받아요.' },
        ],
      },
    ],
    faq: [
      { q: '3층 오목에서 6목은 이기나요?', a: '아니요. 위에서 봤을 때 정확히 5개일 때만 이겨요. 6개 이상 이어지면 그 줄은 무효예요.' },
      { q: '상대 돌 위에도 쌓을 수 있나요?', a: '네. 이웃 칸의 더미가 지금 내 돌이 선 더미보다 높지 않으면 누구 돌 위든 올라갈 수 있어요. 맨 위 돌 색만 판정에 들어가요.' },
      { q: '덮인 돌은 어떻게 되나요?', a: '줄에서 빠져요. 위의 돌이 다른 칸으로 옮겨 가면 다시 드러나 줄에 들어가요.' },
      { q: '두 사람이 동시에 승리 조건을 만들면?', a: '그 수를 둔 사람이 이겨요. 내 수가 상대 조건만 채우면(덮어 둔 돌을 드러내면) 상대가 이겨요.' },
      { q: '판이 끝나지 않으면?', a: '한 라운드는 양쪽 합쳐 160수까지예요. 넘기면 무승부이고 승수에 들어가지 않아요. 매치는 최대 5라운드예요.' },
    ],
    cta: { title: '첫 3층을 쌓아 볼까요?', body: 'AI와 한 라운드는 5~10분이에요. 쉬움부터 시작해도 좋아요.', button: '3층 오목 하러 가기' },
    disclaimer: 'PUZZLTHINK는 「피의 게임X」·웨이브와 관련 없는 비공식 팬 프로젝트예요. 프로그램 이름은 게임을 설명하려고만 썼어요. 실제 돈이 걸린 게임과는 관련이 없어요.',
  },
  en: {
    meta: {
      title: 'Three-Story Omok guide — The Bloody Game X death match rules, covering and building the third level | PUZZLTHINK',
      description: 'A guide to Three-Story Omok from The Bloody Game X: the triangular grid and 25 stones, the 1-2-2-1 opening, placing and moving onto stacks, the height rule, exactly five, five on top and three adjacent on top, covering to block and attack, and how a third level is built.',
      keywords: ['Three-Story Omok guide', 'Three-Story Omok rules', 'Bloody Game X', 'stacking gomoku strategy'],
    },
    title: 'Three-Story Omok guide',
    lead: 'Gomoku where stones move and stack. Only the top colour counts, so one covering move blocks and attacks.',
    intro: [
      'Three-Story Omok is a 1:1 gomoku on a triangular grid. Each turn you place a new stone or move one of yours to a neighbouring cell; if a stone is there, yours goes on top, and only **top stones count, seen from above**. Put your stone in the middle of their line and the line breaks while the cell joins yours.',
      'This guide covers the easily-confused rulings (overlines, simultaneous wins, the height rule), covering fights, how to prepare a third-level win, and the four AI levels.',
    ],
    gamePageTitle: 'Three-Story Omok online — the stacking gomoku from The Bloody Game X',
    summary: 'Place or stack, the height rule, three ways to win, covering, building the third level.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: 'What Three-Story Omok is',
        blocks: [
          { type: 'p', text: 'The day-3 death match of Wavve’s The Bloody Game X (2026): two candidates for elimination played best of three. PUZZLTHINK follows the show’s rules; the board size, never given on the show, is a hexagon of side 6 (91 cells).' },
          { type: 'p', text: 'Play 1:1 against the AI (**Easy**, **Normal**, **Hard**, **Very Hard**) or with people in friend and open rooms. A round usually takes 30–40 actions in all, 5–10 minutes.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'Rules',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Board**: the 91 points of a triangular grid, six neighbours each, lines in three directions. **25 stones** each.',
            '**Opening 1-2-2-1**: first places 1, second 2, first 2, second 1 — never on the **centre** or **next to your own stones** (next to theirs is fine).',
            '**Turns**: then one action each in turn: **place** a stone on an empty cell, or **move** your top stone from a stack to a neighbouring cell, stacking it on whatever is there (either colour).',
            '**Height**: **three levels** at most, and never onto a stack **taller than the one you stand on**: a level-1 stone goes to an empty cell or a single stone; a level-2 stone may climb a two-high stack.',
            '**Judging**: only top stones count. Covered stones leave their lines and come back when the stone above leaves.',
            '**Winning**: **exactly five** in a line (six or more do not count), **five of your stones on the third level**, or **three third-level stones joined through neighbouring cells** (a line, a bend or a triangle). If one move completes both players’ conditions, **the mover** wins; if your move completes only theirs (by uncovering a stone), they win.',
            '**Match**: best of three. A coin toss picks who chooses the order in round 1; after that **the loser of the last round** chooses.',
          ] },
          { type: 'callout', tone: 'note', title: 'Site rules', text: 'The board size (91 cells), the round-1 coin toss, moving only top stones, passing with no legal action, and the **160-action** round limit (a draw that counts for nobody, five rounds at most) are this site’s choices.' },
        ],
      },
      {
        id: 'covering',
        onGamePage: true,
        level: 'beginner',
        title: 'Covering: block and attack in one move',
        blocks: [
          { type: 'p', text: 'In plain gomoku a block often does nothing for your own lines. Here, **moving** your stone onto a stone of their line turns that cell your colour and breaks their line in one go.' },
          { type: 'cards', columns: 1, items: [
            { title: 'A placed block can be covered', body: 'Block by placing on an empty cell and they may move a neighbouring stone on top of it, sometimes sliding their line back together. When you block, check that **they cannot cover the cell** (no stone of theirs next to it, or only lower stacks).' },
            { title: 'Moving leaves a hole', body: 'The cell you move from empties or shows the stone below. Taking a stone out of your line to cover theirs can break your own line, and uncovering one of their stones can **win the round for them**.' },
            { title: 'High stacks are safe cells', body: 'A stone on a two-high stack cannot be covered by a level-1 stone. Raise the key cell of your line to level two and only their level-2 stones can cover it.' },
          ] },
        ],
      },
      {
        id: 'third-level',
        level: 'intermediate',
        title: 'Building toward a third-level win',
        blocks: [
          { type: 'p', text: 'A third level appears **only when a stone standing at level two climbs a neighbouring two-high stack** — level-1 stones cannot climb a two-high stack. So you need two two-high stacks side by side, and the one you climb from drops back to one.' },
          { type: 'list', ordered: true, items: [
            'Move a level-1 stone onto a neighbour: a **two-high stack**.',
            'Build a second one next to it.',
            'Move your top stone from one onto the other: **level three** (the stack you left drops to one).',
            'Three third-level stones joined through neighbours (a line, a bend or a triangle), or five anywhere, win.',
          ] },
          { type: 'callout', tone: 'warn', title: 'Watch their pairs of two-high stacks', text: 'Two two-high stacks side by side can make a third level next move, and once two adjacent third levels stand, one more joined to either end wins. Break or cover one of the stacks early. In AI games third-level wins come once or twice in ten rounds, nearly always from a pair left alone.' },
        ],
      },
      {
        id: 'opening',
        level: 'intermediate',
        title: 'The opening',
        blocks: [
          { type: 'p', text: 'Your opening stones may not touch each other, so the first six scatter and mix. Two apart (one empty cell between) is allowed: **skip one cell on the same line**, and filling the gap later builds a line quickly.' },
          { type: 'p', text: 'The second player places two stones first and the last opening stone, but the first player moves first afterwards. In AI games the first player won slightly more often (56% of 120 Hard-vs-Hard rounds).' },
        ],
      },
      {
        id: 'ai',
        title: 'The four AI levels',
        blocks: [
          { type: 'table', head: ['Level', 'Style'], rows: [
            ['Easy', 'Usually takes a win in one, often misses blocks. Good for learning the rules.'],
            ['Normal', 'Never walks into a loss on the next move and plays the best-looking action by its evaluation.'],
            ['Hard', 'Reads several good replies to each candidate and the threats after them. Beat Normal in 77% of 120 AI rounds.'],
            ['Very Hard', 'Reads chains of attack and defence several moves ahead, about 2 seconds a move. Beat Hard in all 96 AI rounds.'],
          ] },
          { type: 'p', text: 'The AI sees only the board. A win against Hard counts as a **Hard clear**. Very Hard joins [AI Hell Mode](/hell) on January 6, 2027 (KST): from then on every win is a black piece, and your first earns a numbered certificate.' },
        ],
      },
    ],
    faq: [
      { q: 'Does six in a row win in Three-Story Omok?', a: 'No. Only exactly five, seen from above. A line of six or more counts for nothing.' },
      { q: 'Can I stack on my opponent’s stones?', a: 'Yes — on any stack next to you that is not taller than the one your stone stands on. Only the top colour counts.' },
      { q: 'What happens to covered stones?', a: 'They leave their lines, and come back when the stone above moves away.' },
      { q: 'What if both players complete a win at once?', a: 'The mover wins. If your move completes only theirs (by uncovering a stone), they win.' },
      { q: 'What if a round never ends?', a: 'A round has at most 160 actions in all; then it is a draw that counts for nobody. A match has at most five rounds.' },
    ],
    cta: { title: 'Ready to build your first third level?', body: 'A round against the AI takes 5–10 minutes. Easy is a fine place to start.', button: 'Play Three-Story Omok' },
    disclaimer: 'PUZZLTHINK is an unofficial fan project, not affiliated with The Bloody Game X or Wavve. The programme name is used only to describe the game. It has nothing to do with real-money gambling.',
  },
};

export default guide;
