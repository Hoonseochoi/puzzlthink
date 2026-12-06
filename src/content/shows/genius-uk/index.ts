// Genius Game (ITV, 2025): the British remake of The Genius. ITV1, 2025-04-30 – 2025-06-11, 8 episodes, one round per
// episode, eleven players. Games in broadcast order; a game used twice has one page, placed at its first appearance.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, itvPress, listing, namuMain } from './shared';
import { codeBreakers, goldHeist, lightsOff, mediaMoguls, safariRace } from './main';
import { blackAndWhite, diamondDilemma, pictureHunt, pokerFace, sameOrDifferent, zombieGame } from './remade';
import { diceDeception, goldenTriangle, hiddenNoughts, tacticalRps } from './duels';

const show: Show = {
  slug: 'genius-game-uk',
  series: 'the-genius',
  short: { ko: '지니어스 게임(영국)', en: 'Genius Game (UK)' },
  aired: { start: '2025-04-30', end: '2025-06-11' },
  network: { ko: 'ITV (영국)', en: 'ITV (UK)' },
  episodes: 8,
  color: '#2c6e8f',
  spoiler: true,
  updated: '2026-12-07',
  games: [
    goldHeist, sameOrDifferent, zombieGame, hiddenNoughts, codeBreakers, pokerFace, lightsOff, tacticalRps,
    safariRace, blackAndWhite, diamondDilemma, pictureHunt, mediaMoguls, diceDeception, goldenTriangle,
  ],
  sources: [namuMain, itvPress, listing, broadcast],
  ko: {
    meta: {
      title: '영국판 더 지니어스 「Genius Game」 게임 정리 — ITV 지니어스 게임 메인 매치·데스매치·결승 규칙',
      description: '더 지니어스를 영국 ITV가 리메이크한 「Genius Game」(2025, 8부작)의 게임 15개를 방송 순서대로 정리했어요. 골드 하이스트, 코드 브레이커스, 라이츠 오프, 사파리 레이스, 미디어 모굴스 같은 새 게임과 결! 합!·인디언 포커·흑과 백 등 원작 게임이 어떻게 바뀌었는지, 히든 틱택토·사기 주사위·황금 삼각형까지.',
      keywords: ['영국판 더 지니어스', 'Genius Game', '지니어스 게임', '더 지니어스 영국', 'ITV Genius Game', '데이비드 테넌트 지니어스', '더 지니어스 리메이크'],
    },
    title: '영국판 더 지니어스 「Genius Game」 게임 정리',
    name: 'Genius Game (영국판 더 지니어스)',
    lead: '한국의 「더 지니어스」가 영국에서 다시 만들어졌어요. 열한 명, 여덟 회전, 가넷과 생명의 징표는 그대로이고, 게임의 절반은 새로 만들었어요. 그 열다섯 게임을 방송 순서대로 모았어요.',
    intro: [
      '「Genius Game」은 영국 ITV가 tvN의 「더 지니어스」 포맷을 사 와 만든 리메이크예요. 2025년 4월 30일 ITV1에서 첫 방송을 시작해 6월 11일 결승까지 모두 8부작으로 방송됐어요. 배우 데이비드 테넌트가 게임을 만든 "크리에이터" 역할로 나와, 원작에서는 따로 있던 주최자와 진행자를 한 사람이 맡았어요.',
      '형식은 원작을 충실히 따라요. 매 회전 전원이 메인 매치를 하고, 꼴찌가 고른 상대와 1:1 데스매치를 해서 한 명씩 떨어져요. 원작의 13명·12회전이 11명·8회전으로 줄면서, 마지막 몇 회전은 압축된 구조로 바뀌었어요.',
      '흥미로운 점은 게임 구성이에요. **열다섯 게임 중 여섯 개는 원작의 게임**(결! 합!, 좀비 게임, 인디언 포커, 흑과 백, 콩의 딜레마, 같은 그림 찾기)을 이름만 바꾸거나 조금 고쳐 다시 썼어요. 이런 게임은 이 페이지에서 무엇이 달라졌는지를 중심으로 적고, 원작 페이지로 이어 두었어요. 그중 결! 합!, 인디언 포커, 흑과 백은 PUZZLTHINK에서 바로 해 볼 수 있어요.',
      '나머지 아홉 개는 영국판에서 처음 나온 게임이에요. 금고를 털며 서로를 신고하는 **골드 하이스트**, 모두가 아는 답을 숨기는 첩보 요원이 끼어 있는 **코드 브레이커스**, 5초만 본 색으로 거래하는 **라이츠 오프**, 응원 코인으로 동물 경주를 움직이는 **사파리 레이스**, 봉인 투자로 언론사를 차지하는 **미디어 모굴스**가 메인 매치였어요. 데스매치와 결승에는 기억으로 하는 **히든 틱택토**, 관전자가 손패를 만들어 주는 **전략 가위바위보**, 세 명이 거짓 합을 선언하는 **사기 주사위**, 빈칸 하나를 두고 다투는 **황금 삼각형**이 새로 쓰였어요.',
      '원작과 나란히 보면 영국판이 어디를 바꿨는지가 잘 보여요. 원작의 「풍요와 기근」이 골드 하이스트로 바뀌면서 모두가 똑같이 나누는 평화로운 해법이 막혔고, 좀비 게임은 치료제가 싸지면서 감염이 덜 치명적이 됐어요. 이 페이지의 게임 해설은 이런 차이가 게임의 성격을 어떻게 바꾸는지에 대한 우리의 분석이에요.',
    ],
    summary: '2025년 4–6월 ITV 방송. 원작 「더 지니어스」의 형식을 따르는 11명·8회전 리메이크로, 새 게임 9개와 원작 게임 6개가 쓰였어요.',
    format: [
      { type: 'p', text: '게임의 화폐는 원작처럼 **가넷**이에요. 모두 가넷 1개로 시작하고, 가넷 1개는 상금 1,000파운드의 가치가 있어요. 최종 우승자는 가진 가넷만큼을 상금으로 받아요. 규칙에 어긋나지 않는 행동은 모두 허용되지만 폭력과 절도는 금지예요.' },
      { type: 'table', head: ['구분', '내용'], rows: [
        ['메인 매치', '생존자 전원이 참가해요. 우승자는 **생명의 징표**를 받아 그 회전의 탈락을 피하고, 단독 우승자는 여분의 징표 하나를 최하위가 아닌 다른 사람에게 줄 수 있어요.'],
        ['데스매치', '메인 매치의 최하위(탈락 후보)가 징표가 없는 사람 한 명을 지목해 1:1로 겨뤄요. 진 사람이 탈락하고, 탈락자의 가넷은 이긴 사람이 가져가요.'],
        ['7회전', '다섯 명이 남은 회전이에요. 메인 매치 우승자는 바로 결승에 오르고, 최하위는 데스매치 없이 즉시 탈락해요. 나머지 세 명이 3인 데스매치를 해서 한 명만 결승에 올라, 이 회전에만 세 명이 떨어져요.'],
        ['결승 (8회전)', '두 사람이 세 경기 중 두 경기를 먼저 이기면 우승이에요. 탈락자들이 추첨으로 받은 아이템 10개 중 9개를 탈락 순서대로 공개적으로 한 사람에게 지원하고, 남은 하나는 가넷이 많은 사람이 가져가요. 아이템은 모두 한 번씩만 써요.'],
      ] },
      { type: 'list', items: [
        '원작과 달리 노트에 적어 몰래 대화하는 필담이 금지됐어요.',
        '한 명이 딜러룸에 들어가 있는 동안 나머지는 헤드폰을 쓰고 대화를 멈췄어요. 딜러룸 입장 순서는 회전마다 따로 정했어요.',
        '이름표가 없어 게임 중에 누가 가넷을 몇 개 가졌는지 한눈에 알 수 없었어요.',
      ] },
    ],
    extra: [
      { id: 'remakes', title: '원작에서 가져온 게임', blocks: [
        { type: 'table', head: ['영국판 이름', '원작 게임', '주요 차이'], rows: [
          ['Same or Different', '결! 합!', '5라운드, 버저, 점수 실시간 표시'],
          ['Zombie Game', '좀비 게임 (시즌1)', '20분 라운드, 치료제 가넷 1개, 우승 보상 가넷 1개'],
          ['Poker Face', '인디언 포커', '가넷을 칩으로 바꿀 수 없음, 기본 베팅이 점점 커짐'],
          ['Black and White', '흑과 백 (시즌2)', '지목된 사람이 첫 라운드의 선'],
          ['Diamond Dilemma', '콩의 딜레마 (시즌1)', '우승자에게 가넷 1개씩'],
          ['Picture Hunt', '같은 그림 찾기', '둘 다 10번째 칸에서 출발, 탈락 후보가 순서 결정'],
        ] },
        { type: 'p', text: '골드 하이스트는 원작 시즌1의 「풍요와 기근」을 뼈대로 하지만, 금고 구성과 신고·감옥 규칙이 달라 새 게임으로 다뤘어요.' },
      ] },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'Genius Game (ITV) games — every main match, death match and final game of the British The Genius',
      description: 'All fifteen games of ITV’s Genius Game (2025, eight episodes), the British remake of The Genius, in broadcast order: new games like Gold Heist, Code Breakers, Lights Off, Safari Race and Media Moguls, how Korean classics like Gyul! Hap!, Indian Poker and Black and White changed, and Hidden Noughts and Crosses, Dice Deception and Golden Triangle.',
      keywords: ['Genius Game', 'Genius Game ITV', 'David Tennant Genius Game', 'The Genius UK', 'Genius Game games', 'Genius Game rules'],
    },
    title: 'Genius Game (ITV) — every game of the British The Genius',
    name: 'Genius Game (UK)',
    lead: 'Korea’s The Genius, remade in Britain: eleven players, eight rounds, garnets and tokens of life intact, and half the games new. Here are all fifteen, in broadcast order.',
    intro: [
      'Genius Game is ITV’s remake of tvN’s The Genius. It premiered on ITV1 on 30 April 2025 and ran for eight episodes to the final on 11 June. David Tennant plays “The Creator”, the game’s maker, combining the roles of host and organiser that the original kept separate.',
      'The format follows the original closely: every round, everyone plays a main match, then last place picks an opponent for a one-on-one death match and the loser leaves. Shrinking from thirteen players and twelve rounds to eleven and eight compressed the closing rounds.',
      'The game list is the interesting part. **Six of the fifteen are games from the original** — Gyul! Hap!, Zombie Game, Indian Poker, Black and White, Bean Dilemma and Same Picture Hunt — renamed or lightly changed. Their pages here focus on what changed and link to the original pages; Gyul! Hap!, Indian Poker and Black and White are playable on PUZZLTHINK.',
      'The other nine were new. The main matches were **Gold Heist** (rob vaults and tip each other off), **Code Breakers** (a group puzzle with a secret agent who already knows the answer), **Lights Off** (trading colours you saw for five seconds), **Safari Race** (steer an animal race with backing coins) and **Media Moguls** (sealed investments in media outlets). The new death matches and final games were the memory duel **Hidden Noughts and Crosses**, **Tactical Rock-Paper-Scissors** with spectator-built hands, the three-way bluffing race **Dice Deception** and **Golden Triangle**, a fight over a single empty space.',
      'Set beside the original, the changes are revealing: turning Feast and Famine into Gold Heist removed the peaceful even split, and a cheaper cure made infection in Zombie Game far less final. The analysis on these pages is our own reading of how such changes alter each game.',
    ],
    summary: 'ITV, April–June 2025: an eleven-player, eight-round remake that keeps The Genius’s format, with nine new games and six from the original.',
    format: [
      { type: 'p', text: 'As in the original the currency is the **garnet**: everyone starts with one, each is worth £1,000, and the winner takes home the value of the garnets they hold. Anything within the rules is allowed except violence and theft.' },
      { type: 'table', head: ['Stage', 'How it works'], rows: [
        ['Main match', 'All survivors play. The winner takes a **token of life** and is safe that round; a sole winner gets a second token to give to anyone but last place.'],
        ['Death match', 'Last place (the elimination candidate) names someone without a token for a one-on-one game. The loser is eliminated and the winner takes their garnets.'],
        ['Round 7', 'With five left, the main match winner goes straight to the final and last place is eliminated at once. The other three play a three-way death match for the last final place, so three players leave this round.'],
        ['Final (round 8)', 'Best of three games. Eliminated players draw ten advantages and publicly back a finalist with nine of them, in order of elimination; the last goes to whoever holds more garnets. Each advantage works once.'],
      ] },
      { type: 'list', items: [
        'Unlike the original, passing written notes was banned.',
        'While one player was in the dealer room, the others wore headphones and stopped talking; the entry order was set afresh each round.',
        'There were no name boards, so garnet totals could not be read at a glance during play.',
      ] },
    ],
    extra: [
      { id: 'remakes', title: 'Games taken from the original', blocks: [
        { type: 'table', head: ['British name', 'Original game', 'Main changes'], rows: [
          ['Same or Different', 'Gyul! Hap!', 'Five rounds, buzzers, live scores'],
          ['Zombie Game', 'Zombie Game (season 1)', '20-minute rounds, one-garnet cure, one-garnet reward'],
          ['Poker Face', 'Indian Poker', 'No garnets for chips, rising base bet'],
          ['Black and White', 'Black and White (season 2)', 'The nominated player leads round 1'],
          ['Diamond Dilemma', 'Bean Dilemma (season 1)', 'One garnet for each winner'],
          ['Picture Hunt', 'Same Picture Hunt', 'Both start on the tenth card; the candidate picks the order'],
        ] },
        { type: 'p', text: 'Gold Heist is built on season one’s Feast and Famine, but its vaults, tip-offs and jail make it a different game, so it is treated as new.' },
      ] },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
