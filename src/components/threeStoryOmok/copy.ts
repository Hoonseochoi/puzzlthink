import type { CSSProperties } from 'react';
import { accentVars, fog } from '../ui/gameUi';
import type { Ending, WinKind } from '@/lib/threeStoryOmok';
import type { TsoLevel } from '@/lib/threeStoryOmokAi';

export const TSO_ACCENT = '#f5b83d';
export const TSO_INK = '#1a1206';
export const TSO_ROOT_STYLE: CSSProperties = {
  ...accentVars(TSO_ACCENT, TSO_INK),
  backgroundImage: fog('245, 184, 61'), // the same dark shell and haze as four-three / point-omok
};

const ko = {
  title: '3층 오목', back: '3층 오목', you: '나', opp: '상대', ai: 'AI', guest: '손님',
  rules: '규칙', again: '다시 하기', close: '닫기', showResult: '결과 보기', resign: '기권', resignConfirm: '정말 기권할까요? 이번 매치 전체가 패배로 끝나요.', cancel: '취소',
  levelName: { easy: '쉬움', normal: '보통', hard: '어려움', hell: '매우 어려움' } as Record<TsoLevel, string>,
  black: '빨강', white: '파랑',
  round: (n: number) => `${n}라운드`, bestOf: '3판 2선승', wins: '승',
  inHand: '남은 돌', firstIs: (n: string) => `선공 ${n}`, actions: '수', ofActions: (n: number, max: number) => `${n} / ${max}`,
  opening: '기본 배치', openingStep: (i: number) => `기본 배치 ${i} / 6`,
  openingHelp: '정중앙과 내 돌의 이웃 칸에는 놓을 수 없어요.',
  // Turn line
  turnYou: '내 차례', turnChip: '차례', turnOpp: (n: string) => `${n} 차례…`, thinking: '생각 중',
  hintOpening: (n: number) => `빈칸을 눌러 돌을 놓으세요 (${n}개 더)`,
  hintTurn: '빈칸을 눌러 놓거나, 내 돌(맨 위가 내 색인 더미)을 눌러 옮기세요',
  hintSelected: '빛나는 칸으로 옮겨요. 같은 높이의 더미까지 올라탈 수 있어요',
  hintPlace: '한 번 더 누르면 놓여요',
  hintNoStones: '손에 남은 돌이 없어요. 판 위의 내 돌을 옮기세요',
  confirmPlace: '여기 놓기', cancelPick: '취소',
  // Order choice
  chooseTitle: (n: number) => `${n}라운드 순서 정하기`,
  chooseYou: (first: boolean): string => (first ? '동전을 던져 내가 순서를 정해요.' : '지난 라운드에서 졌으니 내가 순서를 정해요.'),
  chooseOpp: (n: string) => `${n}이(가) 순서를 정하는 중…`,
  goFirst: '선공 (먼저 두기)', goSecond: '후공 (나중에 두기)',
  peekLast: '끝난 판 다시 보기', peekBack: (n: number) => `${n}라운드 순서 정하기로`, showBoard: '끝난 판 보기',
  chooseNote: '기본 배치는 선 1 → 후 2 → 선 2 → 후 1. 그다음 선공부터 한 수씩 번갈아 둬요.',
  // Round end
  roundWin: (who: string) => `${who} 승리`, roundDraw: '무승부',
  you2: '내가', youWin: '라운드 승리!', youLose: '라운드 패배',
  nextRound: '다음 라운드', nextIn: (s: number) => `${s}초 뒤 다음 라운드`,
  ending: {
    five: '오목 (정확히 5개)', top5: '3층 다섯', tri3: '이웃한 3층 셋', limit: '수 제한 (무승부)', stuck: '둘 다 둘 곳 없음 (무승부)', resign: '기권',
  } as Record<Ending, string>,
  winShort: { five: '오목', top5: '3층 다섯', tri3: '3층 셋' } as Record<WinKind, string>,
  // Match end
  matchWinYou: '매치 승리!', matchLoseYou: '매치 패배', matchDraw: '무승부', matchWin: (n: string) => `${n} 승리`,
  resultTitle: '3판 2선승 결과', resigned: (n: string) => `${n} 기권`,
  // Legend
  legendTop: '맨 위 돌 색만 판정에 들어가요', legendHeight: '더미 높이 (최대 3층)', legendGold: '금빛 = 3층 돌', legendLink: '이어진 3층 (셋이면 승리)',
  sound: '소리',
  // Rooms
  online: 'ONLINE', lobby: 'LOBBY', lobbyTitle: '3층 오목 1:1 방', inviteTitle: '친구 초대', inviteDesc: '링크나 4자리 코드를 보내면 같은 방에서 1:1로 둬요.',
  copy: '링크 복사', copied: '복사됨', share: '공유', emptySeat: '빈자리', nickname: '닉네임', rename: '변경',
  start: '게임 시작', needTwo: '두 명이 모이면 시작할 수 있어요', waitingHost: '방장이 시작하기를 기다려요', roomFull: '방이 가득 찼어요',
  connecting: '연결 중…', unconfigured: '온라인 기능이 아직 설정되지 않았어요.', connectionError: '연결에 문제가 생겼어요.', roomNotFound: '방을 찾지 못했어요.', hostOffline: '방장이 잠시 나갔어요.',
  backToEntry: '3층 오목으로', joined: (n: string) => `${n} 님이 들어왔어요`, left2: (n: string) => `${n} 님이 나갔어요`, rematchWait: '방장이 다시 시작하기를 기다려요', shareText: '3층 오목 한 판 둬요!',
  timeLeft: (s: number) => `${s}초`,
  fairTitle: '방 규칙', fair: ['한 수(순서 정하기 포함) 40초. 시간이 지나면 AI가 대신 둬요.', '나갔다 들어오면 "다시 참여"로 자리를 되찾아요.', '모든 정보가 공개예요. 더미 속 돌도 옆에서 보여요.'],
  // Rules sheet
  quick: [
    '삼각형 격자 위 91칸(한 변 6칸 육각형). 칸마다 이웃이 6개예요. 돌은 각자 25개.',
    '기본 배치: 선 1개 → 후 2개 → 선 2개 → 후 1개. 정중앙과 내 돌의 이웃 칸에는 못 놓아요.',
    '그다음 차례마다 빈칸에 돌을 놓거나, 맨 위가 내 돌인 더미에서 그 돌을 이웃 칸으로 옮겨요. 옮긴 칸에 돌이 있으면 그 위에 쌓여요(상대 돌 위도 돼요).',
    '최대 3층. 지금 서 있는 더미보다 높은 더미로는 못 가요(같은 높이까지는 올라탈 수 있어요).',
    '위에서 본 색으로 판정해요. 덮인 돌은 줄에서 빠져요.',
    '승리: 정확히 5목(6목 이상은 무효) · 3층에 내 돌 5개 · 이웃으로 이어진 3층 셋(일자·꺾인 모양·삼각형 모두).',
    '한 수로 두 사람 조건이 함께 채워지면 둔 사람이 이겨요. 3판 2선승, 진 사람이 다음 순서를 정해요.',
  ],
  tipTitle: '처음이라면',
  tips: ['상대 줄 위에 내 돌을 옮겨 올리면 막기와 공격이 한 번에 돼요.', '3층은 2층에 선 돌이 이웃한 2층 더미로 올라탈 때만 생겨요. 2층 더미 두 개가 나란히 생기면 주의!', '덮어 둔 상대 돌은 내 돌을 옮기는 순간 다시 드러나요.'],
  siteDiff: '방송과 다른 점',
  siteDiffs: [
    '판 크기는 방송에 나오지 않아 한 변 6칸 육각형(91칸)으로 정했어요. 돌 50개로는 판이 다 차지 않아 옮기고 덮는 수가 꼭 나와요.',
    '1라운드 순서는 투표 대신 동전 던지기로 정한 사람이 골라요. 그다음은 방송처럼 진 사람이 골라요.',
    '판이 끝나지 않는 것을 막으려고 한 라운드는 양쪽 합쳐 160수까지예요. 넘기면 무승부이고, 무승부 라운드는 승수에 들어가지 않아요(최대 5라운드).',
    '옆에서 보는 3D 판이라 더미 속 돌 색도 보여요. 방송처럼 외울 필요는 없어요.',
    '맨 위 돌만 옮길 수 있어요. 둘 곳이 없으면 차례를 넘겨요.',
    '투표·탈락 같은 쇼 요소는 없어요.',
  ],
  aiNote: 'AI는 판 위에 보이는 것만으로 둬요. 쉬움은 실수를 하고, 보통은 한 수 앞의 패배를 피하며, 어려움은 상대의 응수까지 읽어요. 매우 어려움은 이어지는 공격을 여러 수 앞까지 읽어서 한 수에 2초쯤 생각해요.',
};

export type TsoCopy = typeof ko;

const en: TsoCopy = {
  title: 'Three-Story Omok', back: 'Three-Story Omok', you: 'You', opp: 'Opponent', ai: 'AI', guest: 'Guest',
  rules: 'Rules', again: 'Play again', close: 'Close', showResult: 'Result', resign: 'Resign', resignConfirm: 'Resign? You lose the whole match at once.', cancel: 'Cancel',
  levelName: { easy: 'Easy', normal: 'Normal', hard: 'Hard', hell: 'Very Hard' },
  black: 'Rose', white: 'Sky',
  round: (n) => `Round ${n}`, bestOf: 'Best of 3', wins: 'W',
  inHand: 'In hand', firstIs: (n) => `${n} first`, actions: 'Moves', ofActions: (n, max) => `${n} / ${max}`,
  opening: 'Opening', openingStep: (i) => `Opening ${i} / 6`,
  openingHelp: 'Not on the centre, not next to your own stones.',
  turnYou: 'Your turn', turnChip: 'Turn', turnOpp: (n) => `${n}’s turn…`, thinking: 'Thinking',
  hintOpening: (n) => `Tap an empty cell to place (${n} more)`,
  hintTurn: 'Tap an empty cell to place, or a stack topped by your stone to move it',
  hintSelected: 'Move to a glowing cell. You may climb a stack as tall as yours',
  hintPlace: 'Tap again to place',
  hintNoStones: 'No stones left in hand: move one on the board',
  confirmPlace: 'Place here', cancelPick: 'Cancel',
  chooseTitle: (n) => `Round ${n}: choose the order`,
  chooseYou: (first) => (first ? 'The coin toss lets you choose the order.' : 'You lost the last round, so you choose.'),
  chooseOpp: (n) => `${n} is choosing the order…`,
  goFirst: 'Go first', goSecond: 'Go second',
  peekLast: 'See the finished board', peekBack: (n) => `Back to round ${n}'s order`, showBoard: 'See the board',
  chooseNote: 'Opening: first 1 → second 2 → first 2 → second 1, then one action each, first player first.',
  roundWin: (who) => `${who} wins`, roundDraw: 'Draw',
  you2: 'You', youWin: 'Round won!', youLose: 'Round lost',
  nextRound: 'Next round', nextIn: (s) => `Next round in ${s}s`,
  ending: { five: 'Five (exactly)', top5: 'Five on top', tri3: 'Three adjacent on top', limit: 'Move limit (draw)', stuck: 'Nobody can move (draw)', resign: 'Resigned' },
  winShort: { five: 'Five', top5: 'Five on top', tri3: 'Three on top' },
  matchWinYou: 'Match won!', matchLoseYou: 'Match lost', matchDraw: 'Draw', matchWin: (n) => `${n} wins`,
  resultTitle: 'Best of three', resigned: (n) => `${n} resigned`,
  legendTop: 'Only the top stone counts', legendHeight: 'Stack height (max 3)', legendGold: 'Gold = third level', legendLink: 'Linked third levels (three win)',
  sound: 'Sound',
  online: 'ONLINE', lobby: 'LOBBY', lobbyTitle: 'Three-Story Omok 1:1 room', inviteTitle: 'Invite a friend', inviteDesc: 'Send the link or the 4-digit code to play 1:1 in this room.',
  copy: 'Copy link', copied: 'Copied', share: 'Share', emptySeat: 'Empty', nickname: 'Nickname', rename: 'Rename',
  start: 'Start', needTwo: 'Two players are needed to start', waitingHost: 'Waiting for the host to start', roomFull: 'The room is full',
  connecting: 'Connecting…', unconfigured: 'Online play is not set up yet.', connectionError: 'Connection problem.', roomNotFound: 'Room not found.', hostOffline: 'The host stepped away.',
  backToEntry: 'Back to Three-Story Omok', joined: (n) => `${n} joined`, left2: (n) => `${n} left`, rematchWait: 'Waiting for the host to restart', shareText: 'A game of Three-Story Omok?',
  timeLeft: (s) => `${s}s`,
  fairTitle: 'Room rules', fair: ['40 s per action (the order choice too). When time runs out the AI plays for you.', 'Back after leaving? Press "Rejoin" to take your seat again.', 'Everything is public; stacks show every stone from the side.'],
  quick: [
    'A triangular grid of 91 cells (a hexagon, six per side); every cell has six neighbours. 25 stones each.',
    'Opening: first 1 → second 2 → first 2 → second 1, never on the centre or next to your own stones.',
    'Then on your turn place a stone on an empty cell, or move your top stone from a stack to a neighbouring cell, stacking it on any stone there (either colour).',
    'Three levels at most. A stone may not move onto a stack taller than the one it stands on (equal height is fine).',
    'Judged from above: covered stones leave their lines.',
    'Win with exactly five in a row (six or more do not count), five of your stones on the third level, or three of your third-level stones joined through neighbouring cells (a line, a bend or a triangle).',
    'If one move completes both players’ conditions, the mover wins. Best of three; the loser of a round chooses the next order.',
  ],
  tipTitle: 'First game?',
  tips: ['Moving a stone onto the opponent’s line blocks and attacks at once.', 'A third level appears only when a level-two stone climbs a neighbouring two-high stack: watch two such stacks side by side.', 'A stone you covered comes back the moment you move yours away.'],
  siteDiff: 'How this differs from the show',
  siteDiffs: [
    'The show never gave the board size, so it is a hexagon of side 6 (91 cells): 50 stones never fill it, so moving and covering always come up.',
    'In round 1 a coin toss, not a vote, picks who chooses the order; after that the loser chooses, as on the show.',
    'So a round always ends, it has at most 160 actions in all; then it is a draw, and drawn rounds do not count (five rounds at most).',
    'The 3D board shows the stones inside each stack from the side, so there is nothing to memorise.',
    'Only the top stone of a stack moves. With no legal action you pass.',
    'No votes or eliminations.',
  ],
  aiNote: 'The AI sees only the board. Easy makes mistakes, Normal avoids losing on the next move, Hard reads your reply too, and Very Hard reads whole chains of attack several moves deep, taking about 2 seconds a move.',
};

export const tsoCopy = (locale: string): TsoCopy => (locale === 'en' ? en : ko);
