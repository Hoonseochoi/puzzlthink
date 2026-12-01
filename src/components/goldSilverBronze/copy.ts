// 금은동 words, Korean and English. The tone is PUZZLTHINK's: a quiet weighing room at midnight, a brass scale,
// stones with faces. "무게는 보여 주고, 색은 숨긴다." No casino words beyond the betting ones the game needs.
import type { CSSProperties } from 'react';
import { accentVars } from '../ui/gameUi';
import type { EndReason, GsbColor } from '@/lib/goldSilverBronze';
import type { GsbLevel } from '@/lib/goldSilverBronzeAi';

export const GSB_ACCENT = '#f2c14e';
export const GSB_INK = '#1b1405';
export const GSB_ROOT_STYLE: CSSProperties = {
  ...accentVars(GSB_ACCENT, GSB_INK),
  background: 'radial-gradient(90% 55% at 50% -8%, rgba(255,196,110,0.22) 0%, rgba(80,52,20,0.18) 32%, transparent 62%), radial-gradient(120% 70% at 50% 110%, #0d2a36 0%, #0a1820 40%, #08090d 78%)',
};

const ko = {
  title: '금은동', back: '금은동', you: '나', guest: '손님', rules: '규칙', again: '다시 하기', close: '닫기', showResult: '결과 보기', replay: '복기',
  sound: '소리', notes: '추리 노트', levelName: { normal: '보통', hard: '어려움' } as Record<GsbLevel, string>,
  color: { gold: '금', silver: '은', bronze: '동' } as Record<GsbColor, string>,
  colorLong: { gold: '금 바둑알', silver: '은 바둑알', bronze: '동 바둑알' } as Record<GsbColor, string>,
  grams: (g: number) => `${g}g`,
  chips: (n: number) => `${n}칩`,
  round: (n: number) => `ROUND ${n}`,
  leaderTag: '선',
  pot: '판돈', carried: (n: number) => `이월 ${n}`,
  remaining: '남은 무게', pouch: '내 주머니',
  // Phases
  leadYou: '선이에요 — 3~12g을 올리세요', leadOpp: (n: string) => `${n} 님이 선이에요`,
  followYou: (lo: number, hi: number) => `${lo}~${hi}g 사이로 올리세요`, followOpp: (n: string) => `${n} 님이 바둑알을 고르는 중`,
  placedSay: (n: string, w: number) => `${n} · ${w}g`,
  range: (lo: number, hi: number) => `허용 ${lo}~${hi}g`,
  anteSay: (a: number) => `모두 기본 베팅 ${a}칩`,
  betYou: '힛 · 스테이 · 다이', betOpp: (n: string) => `${n} 님이 고민 중`,
  thinking: '생각 중',
  waitTurn: '차례를 기다려요',
  // Picker
  pickHint: '바둑알을 눌러 저울에 올려요. 올린 알을 누르면 내려요.',
  maxGold: (n: number) => (n > 0 ? `이 무게엔 금이 최대 ${n}개` : '이 무게엔 금이 못 들어가요'),
  tooLight: (lo: number) => `${lo}g 이상이어야 해요`, tooHeavy: (hi: number) => `${hi}g 이하여야 해요`,
  clear: '비우기', placeBtn: (w: number) => `${w}g 올리기`, placeEmpty: '바둑알을 골라요',
  killHint: (n: string, w: number) => `킬 웨이트: ${w}g 이상 올리면 ${n} 님이 범위를 못 맞춰 게임이 끝나요`,
  killDanger: (w: number) => `조심: 남은 무게가 ${w}g이에요. 상대가 선일 때 무거운 무게를 올리면 게임이 끝날 수 있어요`,
  // Bets
  die: '다이', stay: '스테이', check: '스테이', call: (n: number) => `콜 ${n}`, hit: '힛', allIn: (n: number) => `올인 ${n}`, plus: (n: number) => `+${n}`,
  noDie: '체크할 수 있을 땐 다이할 수 없어요',
  stamp: { check: 'STAY', call: 'CALL', fold: 'DIE', bet: 'HIT', raise: 'HIT', place: '', ante: '', showdown: '', kill: 'KILL' } as Record<string, string>,
  // Showdown
  reveal: '공개!', compare: '금 → 은 → 동 순서로 비교해요', tie: '무승부 — 판돈은 다음 라운드로', foldWin: (n: string) => `${n} 님이 판돈을 가져가요 (패 비공개)`,
  winsPot: (n: string, pot: number) => `${n} · +${pot}칩`, youWinPot: (pot: number) => `내가 가져가요 · +${pot}칩`,
  decidedBy: { gold: '금 개수로 결정', silver: '금이 같아 은 개수로 결정', bronze: '금·은이 같아 동 개수로 결정', tie: '금·은·동 모두 같아요' },
  hidden: '비공개', next: '다음 라운드', nextIn: (s: number) => `${s}초 뒤 다음 라운드`,
  // End
  ending: {
    leaderWeight: (n: string) => `${n} 님이 선으로 3g을 올릴 수 없어 끝났어요`,
    followerWeight: (n: string) => `킬 웨이트! ${n} 님이 무게 범위를 맞출 수 없어 끝났어요`,
    lastStanding: () => '기본 베팅을 낼 수 없는 사람이 생겨 끝났어요',
    forfeit: () => '상대가 나가서 끝났어요',
  } as Record<EndReason, (n: string) => string>,
  winYou: '승리!', loseYou: '패배', drawYou: '공동 1위', win: (n: string) => `${n} 님 승리`, placeOf: (p: number) => `${p}위`,
  final: 'FINAL', leftover: '남은 바둑알', leftoverNote: '남은 바둑알은 칩으로 바꿔 주지 않아요.', rounds: (n: number) => `${n}라운드`,
  revealPersona: '이번 상대의 진짜 성향', viewGame: '테이블 보기',
  // Notes
  notesTitle: '추리 노트', notesLead: '공개된 정보만으로 계산했어요. 다이한 판의 알은 무게로만 짐작해요.',
  notesLeft: (w: number) => `남은 ${w}g`, notesRange: (min: number, max: number) => (min === max ? `${min}` : `${min}~${max}`),
  notesRound: (r: number) => `R${r}`, notesShown: '공개', notesFolded: '다이 · 비공개', notesOut: '탈락', notesVoid: '무효',
  notesNow: '지금 저울에', notesMine: '내 기록',
  // Same device
  localTitle: '한 기기에서', localPlayers: '몇 명이서 할까요?', localNames: '이름 (비워 두면 1P, 2P…)', localStart: '시작',
  passTo: (n: string) => `${n} 님 차례`, passHint: '다른 사람은 화면을 보지 마세요. 준비되면 누르세요.', passReady: '내 차례 보기', hideBtn: '가리기',
  // Rooms
  online: 'ONLINE', lobby: 'LOBBY', lobbyTitle: '금은동 친구 방', inviteTitle: '친구 초대', inviteDesc: '링크나 4자리 코드를 보내면 바로 들어와요.',
  copy: '링크 복사', copied: '복사됨', share: '공유', start: '게임 시작', needTwo: '두 사람이 모이면 시작해요', waitingHost: '방장이 시작하길 기다려요', roomFull: '자리가 다 찼어요 (관전)',
  nickname: '닉네임', rename: '변경', connecting: '연결 중…', unconfigured: '온라인 기능이 설정되지 않았어요.', connectionError: '연결에 문제가 있어요.', roomNotFound: '방을 찾지 못했어요.', hostOffline: '방장이 잠시 나갔어요.', backToEntry: '처음으로',
  joined: (n: string) => `${n} 님이 들어왔어요`, left2: (n: string) => `${n} 님이 나갔어요`, shareText: '금은동 한 판 해요! 무게는 보여 주고, 색은 숨기는 게임', rematchWait: '방장이 다시 시작하길 기다려요', emptySeat: '빈 자리',
  tableSize: '인원', fillAi: '빈자리 AI로 채우기', aiLevel: 'AI 실력', sizeN: (n: number) => `${n}명`,
  fairTitle: '공정하게', fair: ['내 주머니와 저울 위 알은 내 화면과 방장 브라우저에만 있어요. 다른 사람에게는 무게만 가요.', '공개는 쇼다운에서만. 다이한 판의 알은 게임이 끝날 때까지 아무도 몰라요.', '한 번에 30초. 시간을 넘기면 그 차례는 AI가 대신하고, 돌아오면 다시 넘겨받아요.'],
  clock: (s: number) => `${s}초`,
  // Rules sheet
  quick: [
    '각자 금 3개(3g)·은 10개(2g)·동 20개(1g), 합쳐 49g의 바둑알과 칩 40개로 시작해요.',
    '선이 3~12g만큼 바둑알을 저울에 올려요. 공개되는 건 무게뿐이에요.',
    '나머지는 차례로 선의 무게 ±2g 안에서 올려요. 그다음 모두 기본 베팅 3칩.',
    '선부터 힛(+3·+6·올인) / 스테이(체크·콜) / 다이. 힛은 한 라운드에 두 번까지.',
    '쇼다운: 금이 많은 쪽, 같으면 은, 그것도 같으면 동이 많은 쪽이 이겨요. 무게는 상관없어요.',
    '다이한 사람의 알은 공개되지 않아요. 올린 알은 승패와 상관없이 사라져요.',
    '누가 무게를 못 맞추거나(선 3g 미만, 후는 범위 밖) 한 명만 남으면 끝. 칩이 많은 사람이 이겨요.',
  ],
  tips: [
    '상대의 남은 무게는 공개돼요. 49g에서 빼 나가면 남은 금의 개수가 보이기 시작해요.',
    '선이 가볍게 올리면 금이 들어갈 자리가 좁아져요. 3g에는 금이 많아야 1개예요.',
    '앞서 있다면 킬 웨이트: 상대 남은 무게 + 3g 이상을 올리면 그 자리에서 게임이 끝나요.',
  ],
  siteDiff: '방송과 다른 점',
  siteDiffs: [
    '『더 타임 호텔』 파이널의 3인 규칙(칩 40개, 남은 알은 칩으로 바꾸지 않음)을 따르고, 1:1과 4인전도 열었어요.',
    '선은 3g 이상 올려야 해요(1g 판으로 시간을 끄는 걸 막으려고). 후는 방송처럼 ±2g이에요.',
    '베팅은 힛 +3·+6·올인 / 스테이 / 다이로 단순하게, 한 라운드 힛은 두 번까지예요. 아무도 못 받는 만큼은 걸 수 없어요.',
    '무승부 판돈은 다음 라운드 승자에게 넘어가고, 게임이 끝날 때 남은 이월 판돈은 나눠 돌려줘요.',
    '토끼 대신 바둑알이에요. 금·은·동 무게(3·2·1g)와 개수는 방송과 같아요.',
  ],
  aiNote: 'AI는 내 화면에 보이는 정보만으로 둬요. 어려움은 다이한 판까지 무게로 계산해 남은 알을 추적하고, 보통은 추적하지 않아요.',
  aiPersonas: '오늘의 상대들', personaNote: '성향은 매 판 무작위. 무엇이었는지는 게임이 끝나면 공개돼요.',
  tellNote: '생각하는 시간도 버릇이에요. 성향마다 강할 때 빨라지기도, 느려지기도 해요.',
};

export type GsbCopy = typeof ko;

const en: GsbCopy = {
  title: 'Gold Silver Bronze', back: 'Gold Silver Bronze', you: 'You', guest: 'Guest', rules: 'Rules', again: 'Play again', close: 'Close', showResult: 'Result', replay: 'Replay',
  sound: 'Sound', notes: 'Notes', levelName: { normal: 'Normal', hard: 'Hard' },
  color: { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' },
  colorLong: { gold: 'gold stone', silver: 'silver stone', bronze: 'bronze stone' },
  grams: (g) => `${g}g`,
  chips: (n) => `${n} chips`,
  round: (n) => `ROUND ${n}`,
  leaderTag: '1st',
  pot: 'Pot', carried: (n) => `carried ${n}`,
  remaining: 'Weight left', pouch: 'Your pouch',
  leadYou: 'You open — put 3–12 g on the scale', leadOpp: (n) => `${n} opens`,
  followYou: (lo, hi) => `Put ${lo}–${hi} g on the scale`, followOpp: (n) => `${n} is choosing stones`,
  placedSay: (n, w) => `${n} · ${w} g`,
  range: (lo, hi) => `${lo}–${hi} g allowed`,
  anteSay: (a) => `Everyone antes ${a}`,
  betYou: 'Hit · Stay · Die', betOpp: (n) => `${n} is thinking`,
  thinking: 'thinking',
  waitTurn: 'Waiting for your turn',
  pickHint: 'Tap a stone to put it on the scale; tap one on the scale to take it back.',
  maxGold: (n) => (n > 0 ? `This weight fits at most ${n} gold` : 'No gold fits this weight'),
  tooLight: (lo) => `At least ${lo} g`, tooHeavy: (hi) => `At most ${hi} g`,
  clear: 'Clear', placeBtn: (w) => `Place ${w} g`, placeEmpty: 'Pick stones',
  killHint: (n, w) => `Kill weight: put ${w} g or more and ${n} cannot match — the game ends now`,
  killDanger: (w) => `Careful: you have ${w} g left. An opponent who opens heavy can end the game`,
  die: 'Die', stay: 'Stay', check: 'Stay', call: (n) => `Call ${n}`, hit: 'Hit', allIn: (n) => `All in ${n}`, plus: (n) => `+${n}`,
  noDie: 'You cannot fold when you can check',
  stamp: { check: 'STAY', call: 'CALL', fold: 'DIE', bet: 'HIT', raise: 'HIT', place: '', ante: '', showdown: '', kill: 'KILL' },
  reveal: 'Reveal!', compare: 'Gold first, then silver, then bronze', tie: 'A tie — the pot carries over', foldWin: (n) => `${n} takes the pot (hands stay hidden)`,
  winsPot: (n, pot) => `${n} · +${pot}`, youWinPot: (pot) => `Yours · +${pot}`,
  decidedBy: { gold: 'Decided on gold', silver: 'Same gold — decided on silver', bronze: 'Same gold and silver — decided on bronze', tie: 'Gold, silver and bronze all equal' },
  hidden: 'Hidden', next: 'Next round', nextIn: (s) => `Next round in ${s}s`,
  ending: {
    leaderWeight: (n) => `${n} cannot open with 3 g — game over`,
    followerWeight: (n) => `Kill weight! ${n} cannot match the weight — game over`,
    lastStanding: () => 'Someone could not pay the ante — game over',
    forfeit: () => 'An opponent left — game over',
  },
  winYou: 'You win!', loseYou: 'You lose', drawYou: 'Shared first', win: (n) => `${n} wins`, placeOf: (p) => `#${p}`,
  final: 'FINAL', leftover: 'Stones left', leftoverNote: 'Leftover stones are not turned into chips.', rounds: (n) => `${n} rounds`,
  revealPersona: 'Who they really were', viewGame: 'View table',
  notesTitle: 'Notes', notesLead: 'From public information only. Folded rounds are known by their weight alone.',
  notesLeft: (w) => `${w} g left`, notesRange: (min, max) => (min === max ? `${min}` : `${min}–${max}`),
  notesRound: (r) => `R${r}`, notesShown: 'Shown', notesFolded: 'Folded · hidden', notesOut: 'Out', notesVoid: 'Void',
  notesNow: 'On the scale', notesMine: 'Your rounds',
  localTitle: 'One phone', localPlayers: 'How many players?', localNames: 'Names (blank = 1P, 2P…)', localStart: 'Start',
  passTo: (n) => `${n}'s turn`, passHint: 'Everyone else, look away. Tap when ready.', passReady: 'Show my turn', hideBtn: 'Hide',
  online: 'ONLINE', lobby: 'LOBBY', lobbyTitle: 'Gold Silver Bronze room', inviteTitle: 'Invite friends', inviteDesc: 'Send the link or the 4-digit code.',
  copy: 'Copy link', copied: 'Copied', share: 'Share', start: 'Start', needTwo: 'Starts with two people', waitingHost: 'Waiting for the host', roomFull: 'The room is full (watching)',
  nickname: 'Nickname', rename: 'Rename', connecting: 'Connecting…', unconfigured: 'Online play is not set up.', connectionError: 'Connection problem.', roomNotFound: 'Room not found.', hostOffline: 'The host stepped away.', backToEntry: 'Back',
  joined: (n) => `${n} joined`, left2: (n) => `${n} left`, shareText: 'A game of Gold Silver Bronze? The weight is shown, the colours are not.', rematchWait: 'Waiting for the host to restart', emptySeat: 'Empty seat',
  tableSize: 'Players', fillAi: 'Fill empty seats with AI', aiLevel: 'AI level', sizeN: (n) => `${n}`,
  fairTitle: 'Fair play', fair: ['Your pouch and your stones on the scale live on your screen and the host’s browser only; others get the weight.', 'Hands are shown at showdowns only. A folded hand stays secret until the game is over.', '30 seconds a move. Run out and the AI plays that turn; come back and the seat is yours again.'],
  clock: (s) => `${s}s`,
  quick: [
    'Each player has 3 gold (3 g), 10 silver (2 g) and 20 bronze (1 g) stones — 49 g — and 40 chips.',
    'The first player puts 3–12 g of stones on the scale. Only the weight is shown.',
    'Everyone else in turn puts a weight within ±2 g of it. Then everyone antes 3.',
    'From the first player: Hit (+3, +6, all in) / Stay (check or call) / Die. Two hits a round at most.',
    'Showdown: more gold wins; equal gold, more silver; then more bronze. Weight does not matter.',
    'A folded hand is never shown. Stones on the scale are used up, win or lose.',
    'When someone cannot make the weight (under 3 g to open, or out of range) or one player is left, the most chips wins.',
  ],
  tips: [
    'Everyone’s remaining weight is public. Count down from 49 g and their gold starts to show.',
    'A light opening leaves little room for gold: 3 g holds at most one.',
    'Ahead? Kill weight: open with their remaining weight + 3 g or more and the game ends on the spot.',
  ],
  siteDiff: 'How this differs from the show',
  siteDiffs: [
    'Follows the three-player final of The Time Hotel (40 chips, no chips for leftover stones), and adds 1:1 and four-player tables.',
    'The opener must put at least 3 g (no stalling with 1 g rounds). Followers keep the show’s ±2 g.',
    'Betting is simplified to Hit +3 / +6 / all in, Stay and Die, with two hits a round. Nobody can bet more than the others can call.',
    'A tied pot goes to the next round’s winner; a pot still carried when the game ends is shared back.',
    'Go stones instead of rabbits; the weights (3, 2, 1 g) and counts are the show’s.',
  ],
  aiNote: 'The AI sees only what your screen shows. Hard tracks the stones left, folded rounds included, from their weights; Normal does not.',
  aiPersonas: 'Tonight’s opponents', personaNote: 'Each match draws its personalities; they are revealed at the end.',
  tellNote: 'Think time is a habit too: some get quicker when strong, some slower.',
};

export const gsbCopy = (locale: string): GsbCopy => (locale === 'en' ? en : ko);
