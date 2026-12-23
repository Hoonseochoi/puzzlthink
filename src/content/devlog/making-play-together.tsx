// 개발 이야기 #5: friend rooms, open matches and AI games — which games are more fun with whom, and why. Numbers from
// scripts/devlog/play-modes.py (read-only aggregates, 2026-12-03 early morning KST) and game_plays_daily. Aggregates only:
// no player is named or identifiable. Cells under 30 player-games are left out or marked 「적음」.
import type { DevlogArticle } from './types';
import { Bars, Formula, PairedBars, StackedRows } from '@/components/devlog/figures';

// Player-games per day (game_plays_daily: every finished game counted once per player, guests included).
const DAYS = ['11/17', '11/18', '11/19', '11/20', '11/21', '11/22', '11/23', '11/24', '11/25', '11/26', '11/27', '11/28', '11/29', '11/30', '12/1', '12/2'];
const DAY_AI = [7193, 4722, 4810, 5395, 5031, 4590, 4324, 3938, 7103, 13210, 14483, 13081, 9630, 10079, 9816, 8289];
const DAY_PEOPLE = [916, 1072, 1084, 1270, 1667, 3048, 2414, 1912, 3014, 7235, 8111, 10119, 10090, 7915, 7062, 5283];

// Mode mix by kind of game (signed-in player-games; 히든 워드's AI matches count as AI).
const MIX_PARTS = (loc: 0 | 1) => [
  { label: ['AI전', 'vs AI'][loc], color: '#8b90a0' },
  { label: ['친구대전', 'Friend room'][loc], color: '#2a78d6' },
  { label: ['오픈대전', 'Open match'][loc], color: '#eb6834' },
];
const MIX = (loc: 0 | 1) => [
  { label: ['완전정보 전략', 'Strategy'][loc], values: [88, 10, 2] },
  { label: ['운 (러시안 룰렛)', 'Luck (roulette)'][loc], values: [73, 24, 3] },
  { label: ['숨은 정보·심리전', 'Hidden info'][loc], values: [72, 23, 5] },
  { label: ['말·연상 (히든 워드)', 'Words (Hidden Word)'][loc], values: [47, 42, 11] },
];

// Share of a game's player-games played against people (friend + open), games with an AI and 150+ player-games.
const HUMAN_TOP: [string, string, number][] = [
  ['히든 워드 확장판', 'Hidden Word Plus', 51], ['Hit,Stay', 'Hit,Stay', 48], ['인디언 포커', 'Indian Poker', 36], ['포인트 오목', 'Point Gomoku', 32],
  ['무거운 13', 'Heavy 13', 31], ['그라데이션', 'Gradation', 29], ['히든 워드', 'Hidden Word', 27], ['러시안 룰렛', 'Russian Roulette', 25],
];
const HUMAN_LOW: [string, string, number][] = [
  ['십이장기', '12 Janggi', 6], ['러시아장기', 'Russian Janggi', 7], ['카드 장기', 'Card Janggi', 9], ['블라인드 오목', 'Blind Gomoku', 11],
  ['벽바둑', 'Wall Go', 11], ['뒤집기 오목', 'Flip Omok', 13], ['모노레일', 'Monorail', 13], ['벽바둑 II', 'Wall Go II', 16],
];

// "One more": share of finished games followed by another of the same game and mode by the same player within 15 min.
const RM_GAMES = (loc: 0 | 1) => [['Hit,Stay', 'Hit,Stay'], ['무거운 13', 'Heavy 13'], ['흑과 백', 'Black & White'], ['포인트 오목', 'Point Gomoku'], ['양면 포커', 'Two-Sided Poker'], ['컬러 링크', 'Color Link'], ['십이장기', '12 Janggi'], ['인디언 포커', 'Indian Poker'], ['벽바둑', 'Wall Go'], ['슬리더링크', 'Slitherlink'], ['러시아장기', 'Russian Janggi']].map((x) => x[loc]);
const RM_FRIEND = [33, 53, 61, 40, 61, 66, 64, 66, 36, 39, 83];
const RM_OPEN = [16, 29, 35, 30, 50, 54, 59, 63, 37, 36, 92];

const ELO = <>E<sub>A</sub> = 1 / (1 + 10<sup>(R<sub>B</sub> − R<sub>A</sub>)/400</sup>)</>;
const POISSON = <>P(N ≥ k) = 1 − Σ<sub>i&lt;k</sub> e<sup>−λw</sup> (λw)<sup>i</sup> / i!</>;

const article: DevlogArticle = {
  slug: 'making-play-together',
  category: 'making',
  games: ['hiddenWordLiar', 'hiddenWordPlus', 'hitStay', 'janggi'],
  play: ['hiddenWordLiar', 'hiddenWordPlus', 'hiddenWord', 'hitStay', 'indianPoker', 'heavy13', 'pointOmok', 'twoSidedPoker', 'blackWhite', 'janggi', 'russianJanggi', 'wallgo2', 'colorLinkDuel', 'slitherlink'],
  published: '2026-12-03',
  updated: '2026-12-03',
  ko: {
    meta: {
      title: '누구와 할 때 더 재밌을까 — 친구대전·오픈대전·AI전 기록으로 본 놀이의 심리학 | 개발 이야기',
      description: 'PUZZLTHINK의 친구대전·오픈대전·AI전 기록을 게임별로 나눠, 어떤 게임이 친구와, 모르는 사람과, 혼자 AI와 할 때 더 오래 하고 다시 오는지 살펴봤어요. 카이와의 놀이 분류, 몰입(flow), 운과 실력, Elo, 매칭의 수학, 마음 이론으로 이유를 풀었어요.',
      keywords: ['친구대전', '오픈대전', 'AI 대전', '보드게임 심리학', '몰입 이론', '카이와 놀이', '매칭 시스템', 'Elo', '마음 이론', '개발 이야기'],
    },
    title: '누구와 할 때 더 재밌을까',
    lead: '같은 게임도 상대에 따라 다른 놀이가 돼요. 18일 치 기록으로 확인해 봤어요.',
    intro: [
      'PUZZLTHINK의 대부분의 게임은 세 가지로 할 수 있어요. 혼자 **AI**와, 링크를 보내 **친구**와, 그리고 모르는 사람과 붙는 **오픈대전**으로요. 그런데 사람들이 고르는 방식은 게임마다 전혀 달랐어요. 십이장기는 판의 94%가 AI전이고, 히든 워드: 라이어는 AI가 아예 없는데도 하루 70~330판(한 판에 평균 5명)이 돌아가요.',
      '이 글은 그 차이를 숫자로 나눠 보고, 놀이에 관한 오래된 이론들로 이유를 찾아본 기록이에요. 결론부터 말하면 이래요. **혼자 실력을 겨루는 게임은 AI와, 사람의 마음을 읽는 게임은 사람과, 사람이 많이 필요한 게임은 모르는 사람과** 할 때 사람들이 더 오래 머물렀어요.',
    ],
    summary: '친구대전·오픈대전·AI전 기록으로 본 "누구와 할 때 재밌는 게임". 놀이 분류, 몰입, 운과 실력, Elo, 매칭의 수학으로 이유를 찾았어요.',
    sections: [
      {
        id: 'method',
        title: '무엇을 셌나',
        blocks: [
          { type: 'p', text: '기간은 11월 16일부터 12월 3일 새벽까지예요. 단위는 **"사람-판"**이에요. 한 사람이 한 판을 끝낼 때마다 하나로 세요. 둘이 친구대전 한 판을 하면 2, AI전 한 판은 1이에요. 날짜별 그래프는 로그인하지 않은 사람까지 센 판수 카운터를 쓰고, 게임별 지표는 로그인한 사람의 기록(약 13만 5천 사람-판)을 썼어요.' },
          { type: 'p', text: '"재미"는 직접 잴 수 없으니, 재미가 남기는 흔적을 대신 셌어요.' },
          { type: 'list', items: [
            '**한 판 더**: 한 판을 끝낸 사람이 15분 안에 같은 게임, 같은 방식으로 또 한 판을 끝낸 비율.',
            '**한 번 앉으면 몇 판**: 15분 넘게 쉬지 않고 이어서 둔 판의 묶음 하나에 든 판수.',
            '**다음 날 또**: 그날 게임을 한 사람이 다음 날에도 아무 게임이나 한 비율.',
            '**다른 날 다시 만남**: 친구·오픈대전에서 같은 상대와 서로 다른 날 다시 만난 비율(상대가 기록된 판만).',
          ] },
          { type: 'callout', tone: 'note', title: '조심해서 읽어 주세요', text: '중간에 나간 판은 대부분 기록이 남지 않아서 "끝까지 둔 비율"은 잴 수 없었어요. 그리고 오픈대전을 고르는 사람은 원래 열심인 사람일 수 있어요(자기 선택). 숫자는 "이 방식이 재미를 만든다"가 아니라 "이 방식에서 사람들이 이렇게 움직였다"예요. 30 사람-판이 안 되는 칸은 빼거나 「적음」으로 묶었어요.' },
        ],
      },
      {
        id: 'daily',
        title: '사람과 한 판이 AI를 넘은 날',
        blocks: [
          { type: 'figure', wide: true, node: <PairedBars title="날짜별 사람-판 (로그인 안 한 사람 포함)" bins={DAYS} a={DAY_AI} b={DAY_PEOPLE} labels={['AI전', '친구·오픈대전']} colors={['#8b90a0', '#2a78d6']} unit="" note="11월 17일에는 사람과 한 판이 AI전의 8분의 1이었는데, 11월 29일에는 10,090 대 9,630으로 처음 앞섰어요." /> },
          { type: 'p', text: '첫 주의 PUZZLTHINK는 "AI와 두는 사이트"였어요. 사람과 하는 판은 하루 1천 판 안팎이었죠. 11월 26일부터 달라졌어요. 히든 워드 확장판의 여럿이 하는 방, 그리고 11월 28일 히든 워드: 라이어가 열리면서 사람과 하는 판이 하루 1만 판까지 늘었고, **11월 29일에는 처음으로 AI전을 넘었어요.** 로그인한 사람만 보면 사람과 한 판 가운데 21%가 오픈대전, 나머지는 친구대전이었어요.' },
        ],
      },
      {
        id: 'kinds',
        title: '게임의 종류가 상대를 고른다',
        blocks: [
          { type: 'p', text: '프랑스의 사회학자 로제 카이와는 놀이를 네 가지로 나눴어요. 실력을 겨루는 **아곤**(경쟁), 운에 맡기는 **알레아**(우연), 다른 사람이 되어 보는 **미미크리**(흉내·역할), 어지러움을 즐기는 **일링크스**(현기증)예요. 우리 게임을 이 틀로 묶어서, 각각 누구와 했는지 나눠 봤어요.' },
          { type: 'figure', wide: true, node: <StackedRows title="게임 종류별로 누구와 했나 (로그인 플레이어의 사람-판)" rows={MIX(0)} parts={MIX_PARTS(0)} note="완전정보 전략은 벽바둑·십이장기·러시아장기·컬러 링크 등 11개, 숨은 정보·심리전은 인디언 포커·Hit,Stay·무거운 13 등 13개, 말·연상은 히든 워드 세 게임이에요." /> },
          { type: 'list', items: [
            '**아곤(완전정보 전략)**은 88%가 AI전이에요. 이기고 지는 게 실력으로만 정해지는 게임이에요.',
            '**알레아(운)**와 **숨은 정보·심리전**은 4분의 1이 사람과 해요.',
            '**미미크리(말·연상, 거짓말)**는 사람과 하는 판이 절반을 넘어요. 라이어는 아예 사람끼리만 해요.',
          ] },
        ],
      },
      {
        id: 'with-friends',
        title: '① 친구와 하면 재밌는 게임',
        blocks: [
          { type: 'figure', wide: true, node: <Bars title="사람과 한 판의 비율이 높은 게임 (AI도 있는 게임 중)" items={HUMAN_TOP.map(([ko, , v]) => ({ label: ko, value: v }))} note="히든 워드 두 게임은 AI(MORA)전을 포함해 계산했어요." /> },
          { type: 'p', text: '목록을 보면 공통점이 보여요. 히든 워드 확장판, Hit,Stay, 인디언 포커, 포인트 오목, 무거운 13은 모두 **상대가 무엇을 숨기고 있는지 읽어야 하는** 게임이에요. 심리학에서는 다른 사람의 생각과 의도를 짐작하는 능력을 **마음 이론**이라고 불러요. 이런 게임에서는 그 짐작 자체가 놀이예요. 그리고 상대가 잘 아는 친구일수록 짐작이 더 재밌어요. "쟤 지금 블러핑이야"가 맞았을 때의 쾌감은 AI에게서는 얻을 수 없죠. 4화에서 본 것처럼, AI가 아직 약한 곳이 바로 여기이기도 해요.' },
          { type: 'h3', text: '친구와는 "한 판 더"를 해요' },
          { type: 'figure', wide: true, node: <PairedBars title="한 판 더 (15분 안에 같은 게임 또 한 판), 친구대전과 오픈대전" bins={RM_GAMES(0)} a={RM_FRIEND} b={RM_OPEN} labels={['친구대전', '오픈대전']} note="친구대전과 오픈대전이 모두 30 사람-판 넘는 게임만. 11개 중 9개에서 친구대전이 같거나 더 높아요." /> },
          { type: 'p', text: 'Hit,Stay는 친구와 하면 33%가 바로 한 판 더 하는데, 모르는 사람과는 16%예요. 무거운 13은 53% 대 29%, 흑과 백은 61% 대 35%예요. 사회학에서 말하는 **호혜성**, 받은 만큼 돌려주려는 마음이 여기서 보여요. 친구에게 지면 "한 판만 더"는 거의 의무예요. 친구대전에서는 같은 사람을 **다른 날 다시 만나는** 비율도 6~12%였는데, 오픈대전에서는 0~4%였어요(짝이 적은 칸은 빼고).' },
          { type: 'callout', tone: 'note', title: '"운이 실력 차를 덮어 준다"는 확인하지 못했어요', text: '운이 큰 게임은 실력이 달라도 아무나 이길 수 있어서 친구끼리 하기 좋다는 이론이 있어요(운과 실력의 스펙트럼). 그런데 4판 넘게 둔 짝을 보면, 짝 안에서 더 잘하는 쪽이 이긴 비율이 숨은 정보 게임 72%(51쌍), 완전정보 전략 71%(84쌍)로 거의 같았어요. 짝의 수가 적어서 결론을 내기는 이르지만, 적어도 우리 데이터에서는 "운 덕분에 비슷해진다"가 친구 게임의 이유는 아니었어요. 더 그럴듯한 이유는 위의 마음 이론이에요.' },
        ],
      },
      {
        id: 'with-strangers',
        title: '② 모르는 사람과 하면 재밌는 게임',
        blocks: [
          { type: 'p', text: '오픈대전은 대부분의 게임에서 사람과 한 판의 5분의 1이 안 돼요. 예외가 하나 있어요. **히든 워드: 라이어**는 사람-판의 68%가 공개 테이블(누구나 앉는 자리)에서 나왔고, 그 비율은 날마다 올라갔어요.' },
          { type: 'table', caption: '히든 워드: 라이어, 공개 테이블에서 나온 사람-판의 비율', head: ['날짜', '공개 테이블', '친구 방', '공개 비율'], rows: [
            ['11/28 (첫날)', '189', '233', '45%'], ['11/29', '927', '647', '59%'], ['11/30', '499', '186', '73%'], ['12/1', '465', '91', '84%'], ['12/2', '382', '0', '100%'],
          ] },
          { type: 'p', text: '라이어는 4~10명이 있어야 시작해요. 친구 4명을 같은 시간에 모으기는 생각보다 어려워요. 경제학자 앨빈 로스가 말한 **"두꺼운 시장"**이 필요한 게임이에요. 기다리는 사람이 충분히 많아야 매칭이 성립하죠. 공개 테이블은 그 문제를 풀어 줬어요. 아무나 와서 앉고, 4명이 차면 저절로 시작하니까요.' },
          { type: 'figure', wide: true, node: <Formula note="사람이 1분에 평균 λ명 들어오고 w분 기다릴 때, k명 이상 모일 확률(포아송 분포). λw = 2면 4명이 모일 확률이 14%, λw = 6이면 85%예요. 사람이 조금만 늘어도 '판이 서는' 확률은 급격히 올라요. 이것이 사람이 사람을 부르는 네트워크 효과예요.">{POISSON}</Formula> },
          { type: 'p', text: '모르는 사람과 할 때 더 재밌는 이유도 있어요. 친구의 거짓말은 버릇을 아니까 쉽게 보이지만, 처음 보는 사람은 단서가 적어서 **마음 읽기가 더 팽팽해져요.** 실제로 라이어 공개 테이블은 한 번 앉으면 평균 8.8판(친구 방 7.5판), 다음 날 다시 온 비율은 60%(친구 방 51%)였어요.' },
          { type: 'p', text: '그런데 다른 게임의 오픈대전은 "한 판 더"가 낮아요. 실력이 맞지 않는 상대를 만나기 쉬워서예요. 두 사람의 실력 차를 이길 확률로 바꾸는 Elo 공식으로 보면, 실력 차가 200점만 나도 약한 쪽은 24%밖에 못 이겨요. 50 대 50에 가까운 상대일 때 사람들이 가장 오래 앉아 있는데, 오픈대전은 아직 실력으로 짝을 지어 주지 않아요.' },
          { type: 'figure', wide: true, node: <Formula note="A의 기대 승률. 실력 점수 R이 같으면 50%, 400점 차이면 약 9%예요.">{ELO}</Formula> },
          { type: 'p', text: '흥미롭게도 오픈대전을 하는 사람은 **다음 날 또 올** 확률이 더 높았어요. 친구대전과 오픈대전이 모두 있는 17개 게임 중 11개에서 그랬어요(예: 인디언 포커 50% 대 36%, 포인트 오목 64% 대 44%). 다만 이건 오픈대전에 들어오는 사람이 원래 열심인 사람이라서일 수 있어요.' },
        ],
      },
      {
        id: 'with-ai',
        title: '③ 혼자 AI와 하는 게 더 재밌는 게임',
        blocks: [
          { type: 'p', text: '이런 게임이 정말 있을까요? 데이터로는 **있어요.** 완전정보 전략 게임이에요.' },
          { type: 'figure', wide: true, node: <Bars title="사람과 한 판의 비율이 낮은 게임 (AI전이 대부분)" color="#8b90a0" items={HUMAN_LOW.map(([ko, , v]) => ({ label: ko, value: v }))} /> },
          { type: 'table', caption: '완전정보 전략 게임, AI전과 사람과의 대전', head: ['', 'AI전', '친구대전', '오픈대전'], rows: [
            ['한 번 앉으면 몇 판 (평균)', '4.8판', '2.3판', '2.6판'],
            ['한 판 더 (15분 안)', '79%', '56%', '61%'],
            ['십이장기: 한 번 앉으면', '7.5판', '2.8판', '2.5판'],
            ['러시아장기: 한 번 앉으면', '10.2판', '6.0판', '12.6판 (12명, 적음)'],
          ] },
          { type: 'p', text: '두 방식을 모두 5판 넘게 해 본 사람만 봐도 같아요. 십이장기(11명)는 판의 63%, 러시아장기(10명) 64%, 벽바둑 II(15명) 59%, 컬러 링크(17명) 59%를 AI와 뒀어요. 사람과 해 본 사람도 결국 AI 쪽에 더 오래 머물렀다는 뜻이에요.' },
          { type: 'h3', text: '왜 AI가 더 재밌을까: 몰입' },
          { type: 'p', text: '심리학자 칙센트미하이는 사람이 가장 몰입하는 순간이 **과제의 어려움과 내 실력이 딱 맞을 때**라고 했어요. 너무 쉬우면 지루하고, 너무 어려우면 불안해요. AI는 쉬움부터 매우 어려움까지 난이도를 내가 고를 수 있고, 기다림 없이 바로 다시 시작해요. 실력이 늘면 한 칸 올리면 돼요. 몰입의 통로를 따라 걷기 좋은 상대예요.' },
          { type: 'p', text: '그리고 **지는 게 덜 아파요.** 사람에게 지면 상대가 나를 어떻게 볼지 신경 쓰이지만, AI에게 지는 건 그냥 실험이에요. 사회심리학의 **사회적 촉진** 연구(자이언스, 1965)는 누군가 보고 있으면 쉬운 일은 더 잘하고 어려운 일은 더 못한다고 해요. 수를 깊이 읽어야 하는 장기 같은 게임은 "어려운 일"이라, 혼자일 때 오히려 마음 편히 깊이 생각할 수 있어요.' },
          { type: 'p', text: '반대로 Hit,Stay와 무거운 13은 AI전과 친구대전의 "한 번 앉으면 몇 판"이 거의 같았고(1.4 대 1.5, 2.0 대 2.1), 오히려 친구 쪽이 조금 길었어요. 마음 읽기가 핵심인 게임에서는 AI가 사람의 자리를 다 채우지 못해요.' },
        ],
      },
      {
        id: 'summary',
        title: '정리하면',
        blocks: [
          { type: 'cards', items: [
            { tag: '친구와', title: '마음을 읽고, 갚아 주는 게임', body: '히든 워드 확장판, Hit,Stay, 인디언 포커, 포인트 오목, 무거운 13. 상대를 알수록 짐작이 재밌고, 지면 "한 판만 더"가 나와요.' },
            { tag: '모르는 사람과', title: '사람이 많이 필요한 게임', body: '히든 워드: 라이어. 4명 이상이 모여야 하고, 처음 보는 사람의 거짓말이 더 팽팽해요. 공개 테이블이 판을 세워 줘요.' },
            { tag: '혼자 AI와', title: '실력만으로 겨루는 게임', body: '십이장기, 러시아장기, 벽바둑, 컬러 링크, 카드 장기. 난이도를 골라 몰입하고, 져도 부담이 없어요.' },
          ] },
          { type: 'p', text: '그래서 우리가 할 일도 보여요. 심리전 게임에는 친구를 부르기 쉬운 장치를, 오픈대전에는 실력이 비슷한 사람끼리 만나게 하는 매칭을, 전략 게임에는 촘촘한 난이도 사다리를 더 만들 거예요.' },
        ],
      },
      {
        id: 'limits',
        title: '이 분석의 한계',
        blocks: [
          { type: 'list', items: [
            '**대리 지표예요.** "한 판 더"와 "다음 날 또"는 재미의 흔적이지 재미 자체가 아니에요.',
            '**중간에 나간 판은 거의 안 보여요.** 끝까지 두지 않은 판은 기록이 남지 않아서 이탈률은 재지 못했어요.',
            '**자기 선택이 섞여 있어요.** 오픈대전이나 AI전을 고르는 사람은 처음부터 다른 사람들일 수 있어요.',
            '**사람-판은 인원수만큼 늘어나요.** 4명이 하는 판은 4로 세져서, 여럿이 하는 게임이 커 보여요. 그래서 비율과 사람당 지표를 함께 봤어요. 예외로 날짜별 카운터는 라이어를 판마다 한 번만 세서, 그 그래프의 사람과 한 판은 실제보다 조금 적게 나와요.',
            '**기간이 짧아요.** 18일, 그중 사람과 하는 게임이 커진 건 마지막 일주일이에요.',
          ] },
        ],
      },
    ],
    sources: [
      '분석 스크립트 `scripts/devlog/play-modes.py` (DB를 읽기 전용으로 읽고 집계 숫자만 출력, 2026-12-03 새벽 실행)',
      'game_plays_daily(로그인 여부와 상관없이 끝난 판을 사람마다 하나씩 세는 카운터), game_results(로그인한 사람의 기록). 오픈대전은 결과에 남는 open 표시로 구분했어요.',
      '이론: 카이와 『놀이와 인간』(1958), 칙센트미하이 『몰입』(1990), 자이언스(1965) 사회적 촉진, 프리맥·우드러프(1978) 마음 이론, 굴드너(1960) 호혜성 규범, 로스(2008) 시장 설계와 두꺼운 시장, 모부신 『운과 실력의 성공 방정식』(2012), Elo 레이팅.',
      '개인을 알아볼 수 있는 정보(아이디, 닉네임, 이메일)는 쓰지 않았어요.',
    ],
  },
  en: {
    meta: {
      title: 'Who is it more fun with? — friend rooms, open matches and AI games through the psychology of play | Making of',
      description: 'PUZZLTHINK’s friend rooms, open matches and AI games, split by game: which games people play longer and come back to with friends, with strangers, or alone against the AI — explained with Caillois’ kinds of play, flow, luck and skill, Elo, matchmaking maths and theory of mind.',
      keywords: ['friend match', 'open match', 'playing against AI', 'psychology of play', 'flow theory', 'Caillois', 'matchmaking', 'Elo', 'theory of mind', 'making of'],
    },
    title: 'Who is it more fun with?',
    lead: 'The same game becomes a different game depending on the opponent. Eighteen days of records, checked.',
    intro: [
      'Most PUZZLTHINK games can be played three ways: alone against the **AI**, with **friends** via a link, or against strangers in an **open match**. How people chose differed wildly by game. 94% of 12 Janggi is played against the AI, while Hidden Word: Liar has no AI at all and still runs 70–330 games a day, about five players each.',
      'This note splits that difference into numbers and looks for reasons in old theories of play. The short version: **people stayed longer with the AI in games of pure skill, with people in games of reading minds, and with strangers in games that need a crowd.**',
    ],
    summary: 'Friend rooms, open matches and AI games: which games are more fun with whom, explained with kinds of play, flow, luck and skill, Elo and matchmaking maths.',
    sections: [
      {
        id: 'method',
        title: 'What we counted',
        blocks: [
          { type: 'p', text: 'From 16 November to the early hours of 3 December. The unit is the **player-game**: one person finishing one game. A two-player friend game counts 2; an AI game counts 1. The daily chart uses the play counter, which includes signed-out players; per-game measures use signed-in players’ records (about 135,000 player-games).' },
          { type: 'p', text: 'Fun can’t be measured directly, so we counted the traces it leaves.' },
          { type: 'list', items: [
            '**One more**: the share of finished games followed within 15 minutes by another of the same game and mode by the same player.',
            '**Games per sitting**: games in one run with no break over 15 minutes.',
            '**Back next day**: the share of players who played any game the following day.',
            '**Met again**: in friend and open games, the share of opponent pairings that met again on a different day (games with recorded opponents only).',
          ] },
          { type: 'callout', tone: 'note', title: 'Read with care', text: 'Games abandoned halfway mostly leave no record, so completion rates could not be measured. People who choose open matches may simply be keener players (self-selection). The numbers say how people behaved in each mode, not that the mode caused the fun. Cells under 30 player-games are left out or marked “few”.' },
        ],
      },
      {
        id: 'daily',
        title: 'The day games with people overtook the AI',
        blocks: [
          { type: 'figure', wide: true, node: <PairedBars title="Player-games per day (signed-out players included)" bins={DAYS} a={DAY_AI} b={DAY_PEOPLE} labels={['vs AI', 'Friend and open']} colors={['#8b90a0', '#2a78d6']} unit="" note="On 17 November games with people were an eighth of AI games; on 29 November they moved ahead for the first time, 10,090 to 9,630." /> },
          { type: 'p', text: 'In its first week PUZZLTHINK was “a site for playing the AI”; games with people ran at about a thousand a day. From 26 November that changed. Hidden Word Plus party rooms and, on 28 November, Hidden Word: Liar pushed games with people to 10,000 a day, and **on 29 November they overtook the AI for the first time.** Among signed-in players, 21% of games with people were open matches and the rest friend rooms.' },
        ],
      },
      {
        id: 'kinds',
        title: 'The kind of game chooses the opponent',
        blocks: [
          { type: 'p', text: 'The French sociologist Roger Caillois sorted play into four kinds: **agon** (competition of skill), **alea** (chance), **mimicry** (pretending, playing a role) and **ilinx** (vertigo). We grouped our games the same way and looked at whom they were played with.' },
          { type: 'figure', wide: true, node: <StackedRows title="Whom each kind of game was played with (signed-in player-games)" rows={MIX(1)} parts={MIX_PARTS(1)} note="Strategy: 11 games such as Wall Go, 12 Janggi, Russian Janggi and Color Link. Hidden info: 13 games such as Indian Poker, Hit,Stay and Heavy 13. Words: the three Hidden Word games." /> },
          { type: 'list', items: [
            '**Agon (perfect-information strategy)** is 88% against the AI: games decided by skill alone.',
            '**Alea (luck)** and **hidden-information games** are a quarter with people.',
            '**Mimicry (words, association, lying)** is more than half with people, and Liar is people only.',
          ] },
        ],
      },
      {
        id: 'with-friends',
        title: '① Games that are fun with friends',
        blocks: [
          { type: 'figure', wide: true, node: <Bars title="Games with the highest share played against people (games that also have an AI)" items={HUMAN_TOP.map(([, en, v]) => ({ label: en, value: v }))} note="The two Hidden Word games include their AI (MORA) matches." /> },
          { type: 'p', text: 'The list has a common thread: Hidden Word Plus, Hit,Stay, Indian Poker, Point Gomoku and Heavy 13 are all games where **you must read what the other person is hiding**. Psychologists call the ability to guess others’ thoughts and intentions **theory of mind**, and in these games the guessing *is* the play. The better you know the person, the more fun the guessing: “they’re bluffing” landing right is a thrill no AI gives. As post 4 showed, this is exactly where AI is still weak.' },
          { type: 'h3', text: 'With friends, it’s “one more”' },
          { type: 'figure', wide: true, node: <PairedBars title="One more (another game within 15 min): friend rooms vs open matches" bins={RM_GAMES(1)} a={RM_FRIEND} b={RM_OPEN} labels={['Friend room', 'Open match']} note="Games with 30+ player-games in both modes. In 9 of 11, friend rooms are equal or higher." /> },
          { type: 'p', text: 'With friends, 33% of Hit,Stay games are followed straight away by another; with strangers, 16%. Heavy 13: 53% vs 29%. Black & White: 61% vs 35%. This is what sociologists call **reciprocity**, the urge to give back what you got: losing to a friend all but obliges “just one more”. In friend rooms 6–12% of pairings met again on another day; in open matches, 0–4% (leaving out cells with few pairs).' },
          { type: 'callout', tone: 'note', title: '“Luck evens out skill” didn’t show up', text: 'One theory says luck-heavy games suit friends because anyone can win (the luck–skill spectrum). But among pairs who played 4+ games, the stronger side won 72% in hidden-information games (51 pairs) and 71% in strategy games (84 pairs), almost the same. Too few pairs to be sure, but in our data “luck makes us even” was not the reason for friend games. Theory of mind is the likelier one.' },
        ],
      },
      {
        id: 'with-strangers',
        title: '② Games that are fun with strangers',
        blocks: [
          { type: 'p', text: 'In most games open matches are under a fifth of games with people. One exception: **Hidden Word: Liar**, where 68% of player-games came from open tables (anyone can sit down), and the share rose every day.' },
          { type: 'table', caption: 'Hidden Word: Liar, share of player-games at open tables', head: ['Date', 'Open table', 'Friend room', 'Open share'], rows: [
            ['11/28 (launch)', '189', '233', '45%'], ['11/29', '927', '647', '59%'], ['11/30', '499', '186', '73%'], ['12/1', '465', '91', '84%'], ['12/2', '382', '0', '100%'],
          ] },
          { type: 'p', text: 'Liar needs 4–10 players to start, and getting four friends together at the same moment is harder than it sounds. It is a game that needs what the economist Alvin Roth called a **thick market**: enough people waiting for a match to form. Open tables solved that: anyone can sit, and the game starts by itself once four are there.' },
          { type: 'figure', wide: true, node: <Formula note="With people arriving at λ a minute and a wait of w minutes, the chance that k or more gather (a Poisson distribution). At λw = 2 four players gather 14% of the time; at λw = 6, 85%. A few more people sharply raise the chance a table forms — the network effect of people bringing people.">{POISSON}</Formula> },
          { type: 'p', text: 'There is also a reason strangers are more fun here. You know a friend’s tells, so their lies are easy to spot; a stranger gives fewer clues, so **reading them is a tighter contest.** Liar’s open tables ran 8.8 games per sitting (friend rooms 7.5), and 60% of players came back the next day (friend rooms 51%).' },
          { type: 'p', text: 'In other games, though, open matches have a low “one more”. Strangers are often badly matched. By the Elo formula, which turns a rating gap into a chance of winning, a 200-point gap leaves the weaker side only 24%. People stay longest against near-even opponents, and open matches don’t yet pair people by skill.' },
          { type: 'figure', wide: true, node: <Formula note="A’s expected score: 50% for equal ratings R, about 9% for a 400-point gap.">{ELO}</Formula> },
          { type: 'p', text: 'Curiously, open-match players were **more likely to return the next day**: in 11 of the 17 games that have both modes (Indian Poker 50% vs 36%, Point Gomoku 64% vs 44%). That may simply be because the people who enter open matches are keener to begin with.' },
        ],
      },
      {
        id: 'with-ai',
        title: '③ Games that are more fun alone with the AI',
        blocks: [
          { type: 'p', text: 'Do such games exist? The data says **yes**: perfect-information strategy games.' },
          { type: 'figure', wide: true, node: <Bars title="Games with the lowest share against people (mostly vs AI)" color="#8b90a0" items={HUMAN_LOW.map(([, en, v]) => ({ label: en, value: v }))} /> },
          { type: 'table', caption: 'Perfect-information strategy: vs AI and vs people', head: ['', 'vs AI', 'Friend room', 'Open match'], rows: [
            ['Games per sitting (mean)', '4.8', '2.3', '2.6'],
            ['One more (within 15 min)', '79%', '56%', '61%'],
            ['12 Janggi: games per sitting', '7.5', '2.8', '2.5'],
            ['Russian Janggi: games per sitting', '10.2', '6.0', '12.6 (12 players, few)'],
          ] },
          { type: 'p', text: 'Even among people who played both modes 5+ times, it holds: 12 Janggi (11 players) put 63% of their games against the AI, Russian Janggi (10) 64%, Wall Go II (15) 59%, Color Link (17) 59%. People who had tried human opponents still stayed longer with the AI.' },
          { type: 'h3', text: 'Why the AI is more fun: flow' },
          { type: 'p', text: 'The psychologist Mihaly Csikszentmihalyi found that people are most absorbed when **the challenge matches their skill**: too easy is boring, too hard is anxious. Against the AI you choose the difficulty from Easy to Very Hard and restart instantly; as you improve you move up a step. It is an opponent that lets you walk the flow channel.' },
          { type: 'p', text: 'And **losing hurts less.** Losing to a person makes you wonder how they see you; losing to an AI is just an experiment. Research on **social facilitation** (Zajonc, 1965) found that being watched helps with easy tasks and hurts hard ones. Reading deep into a strategy game is a hard task, so alone you can think deeply and calmly.' },
          { type: 'p', text: 'By contrast, Hit,Stay and Heavy 13 had almost the same games per sitting against the AI and with friends (1.4 vs 1.5, 2.0 vs 2.1), slightly longer with friends. In games built on reading minds, the AI can’t fill a person’s seat.' },
        ],
      },
      {
        id: 'summary',
        title: 'In short',
        blocks: [
          { type: 'cards', items: [
            { tag: 'With friends', title: 'Games of reading and paying back', body: 'Hidden Word Plus, Hit,Stay, Indian Poker, Point Gomoku, Heavy 13. The better you know them, the more fun the guessing, and a loss brings “just one more”.' },
            { tag: 'With strangers', title: 'Games that need a crowd', body: 'Hidden Word: Liar. It needs four or more, and a stranger’s lie is a tighter contest. Open tables make the game happen.' },
            { tag: 'Alone with the AI', title: 'Games of pure skill', body: '12 Janggi, Russian Janggi, Wall Go, Color Link, Card Janggi. Pick a difficulty, get absorbed, lose without pressure.' },
          ] },
          { type: 'p', text: 'It also shows what to build next: easier ways to call friends into mind games, skill-based pairing for open matches, and a finer difficulty ladder for strategy games.' },
        ],
      },
      {
        id: 'limits',
        title: 'Limits of this analysis',
        blocks: [
          { type: 'list', items: [
            '**These are proxies.** “One more” and “back next day” are traces of fun, not fun itself.',
            '**Abandoned games are mostly invisible.** Unfinished games leave no record, so drop-out rates could not be measured.',
            '**Self-selection.** People who choose open matches or the AI may differ from the start.',
            '**Player-games scale with players.** A four-player game counts 4, so many-player games look bigger; shares and per-player measures were read alongside. One exception: the daily counter counts each Liar game once, so games with people are slightly undercounted in that chart.',
            '**A short window.** Eighteen days, and games with people grew mainly in the last week.',
          ] },
        ],
      },
    ],
    sources: [
      'Analysis script `scripts/devlog/play-modes.py` (reads the DB read-only, prints aggregates only; run early on 3 December 2026)',
      'game_plays_daily (a counter of finished games, one per player, signed in or not) and game_results (signed-in players’ records). Open matches are identified by the open mark kept in each result.',
      'Theory: Caillois, Man, Play and Games (1958); Csikszentmihalyi, Flow (1990); Zajonc (1965) social facilitation; Premack & Woodruff (1978) theory of mind; Gouldner (1960) the norm of reciprocity; Roth (2008) market design and thick markets; Mauboussin, The Success Equation (2012); Elo ratings.',
      'No information that identifies a person (id, nickname, e-mail) was used.',
    ],
  },
};

export default article;
