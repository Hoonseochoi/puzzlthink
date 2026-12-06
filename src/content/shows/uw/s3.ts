// 대학전쟁3 (University War 3). Coupang Play, 2025-12-12 – 2026-01-23, 8 episodes (two on the first day, then one
// every Friday). Six teams split into a medical and a science-engineering division for rounds 1–3, then
// university against university; a revival match in round 3 and a three-game final.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, namuMain, tvdb } from './shared';
import { betweenNumbers, exitStrategy3, miningAndInvesting, parallelEquations, primeOrNot, riddlePoker, threeWaySplit, twoSidedBingo } from './s3-a';
import { averageDilemma, blockOmok, equationDeathNote, lucky21, mazeCraft, rainbowChess, relayMatch3, secretClub, signalInvestigation3, xrayPoker } from './s3-b';

const show: Show = {
  slug: 'university-war-3',
  series: 'university-war',
  short: { ko: '대학전쟁3', en: 'University War 3' },
  aired: { start: '2025-12-12', end: '2026-01-23' },
  network: { ko: '쿠팡플레이', en: 'Coupang Play' },
  episodes: 8,
  color: '#9b6cf0',
  spoiler: true,
  updated: '2026-12-07',
  games: [
    parallelEquations, primeOrNot, miningAndInvesting, twoSidedBingo,
    betweenNumbers, threeWaySplit, exitStrategy3, riddlePoker,
    signalInvestigation3, lucky21, relayMatch3,
    averageDilemma, blockOmok,
    secretClub, xrayPoker,
    rainbowChess, equationDeathNote, mazeCraft,
  ],
  sources: [
    namuMain(3),
    tvdb,
    { label: { ko: 'ZDNet Korea — 「대학전쟁3」 12월 12일 공개, 메디컬과 이공계 참가 대학 보도 (2025년 11월 30일)', en: 'ZDNet Korea — University War 3 premieres 12 December, with the medical and science-engineering universities (30 November 2025)' }, url: 'https://zdnet.co.kr/view/?no=20251128183320' },
    broadcast(3),
  ],
  ko: {
    meta: {
      title: '대학전쟁3 게임 정리 — 쿠팡플레이 대학전쟁 시즌3 전 게임 규칙 18개',
      description: '쿠팡플레이 「대학전쟁3」(2025–2026)에 나온 게임 18개를 방송 순서대로 정리했어요. 메디컬 대 이공계의 계열전과 개인 학교전으로 바뀐 형식, 소수 결과 채굴과 투자부터 수수께끼 포커, 럭키 21, 평균의 딜레마, 비공개 동아리, 투시 포커, 결승 레인보우 체스·수식 데스노트·메이즈 크래프트까지.',
      keywords: ['대학전쟁3', '대학전쟁 시즌3', '대학전쟁3 게임', '대학전쟁3 게임 정리', '대학전쟁 메디컬 이공계', '쿠팡플레이 대학전쟁3', '대학전쟁 레인보우 체스'],
    },
    title: '대학전쟁3 게임 정리',
    name: '대학전쟁3',
    lead: '학교 대신 계열이 먼저 싸워요. 메디컬 대 이공계로 시작해 학교 대항전으로 좁혀지는 시즌3의 게임 18개를 방송 순서대로 모았어요.',
    intro: [
      '「대학전쟁3」은 쿠팡플레이 두뇌 서바이벌 「대학전쟁」의 세 번째 시즌이에요. 2025년 12월 12일 1·2화가 함께 공개되고, 이후 매주 금요일 한 편씩 나와 2026년 1월 23일 8화로 끝났어요. 여섯 팀이 의대 쪽 세 팀의 **메디컬** 계열과 공대·이공계 쪽 세 팀의 **이공계** 계열로 나뉘어 시작해요.',
      '이번 시즌의 가장 큰 특징은 **두 단계의 경쟁**이에요. 앞 회전에서는 같은 계열의 세 팀이 한편이 되어 상대 계열과 겨루고, 진 계열 안에서 하위 팀이 데스 매치로 가요. 그래서 메인 매치마다 "계열을 이기게 하는 일"과 "계열 안에서 꼴찌를 피하는 일"이 함께 걸려 있어요. 4회전부터는 계열이 사라지고 남은 학교끼리 겨뤄요.',
      '게임의 결도 달라졌어요. 숨은 규칙을 실험으로 찾는 수수께끼 포커, 자기 정체조차 모르는 비공개 동아리, 숫자를 숨긴 말로 싸우는 레인보우 체스처럼 **보이지 않는 정보를 추리하는 게임**이 많고, 시세를 질문으로 사는 채굴과 투자, 카드 예산을 짜는 평균의 딜레마처럼 **자원 관리**가 중심인 게임도 들어왔어요. 각 게임 페이지에는 규칙과 함께 경우의 수와 전략을 따진 PUZZLTHINK의 분석을 적었어요.',
    ],
    summary: '2025년 12월 – 2026년 1월 공개된 시즌3. 메디컬 대 이공계 계열전에서 학교전으로, 패자부활전 포함 게임 18개.',
    format: [
      { type: 'p', text: '시즌3은 회전이 진행될수록 형식이 바뀌어요. 크게 세 시기로 나눠 볼 수 있어요.' },
      { type: 'steps', items: [
        { title: '1–2회전: 선발전이 있는 계열전', body: '학교마다 두 명이 에이스 선발전에 나가 계열별 에이스를 한 명씩 뽑고, 두 에이스가 베네핏 매치에서 1:1로 붙어요. 이긴 쪽의 팀이 메인 매치 베네핏을 받아요. 메인 매치는 계열 대 계열이고, 진 계열의 하위 팀이 데스 매치로 가요.' },
        { title: '3회전: 계열전과 패자부활', body: '이번 회전부터 선발전과 베네핏 매치가 없어지고 메인 매치와 데스 매치만 열려요. 데스 매치 뒤에는 그때까지 떨어진 팀들이 겨루는 패자부활전(릴레이 매치)이 깜짝 공지돼, 한 팀이 돌아왔어요.' },
        { title: '4회전부터: 학교 대항전', body: '계열이 사라지고 남은 학교들이 각자 겨뤄요. 메인 매치의 하위 팀이 데스 매치로 가고, 5회전 메인 매치의 1위는 결승으로 바로 가요.' },
      ] },
      { type: 'list', items: [
        '**팀**: 학교당 4명, 여섯 팀. 메디컬 세 팀과 이공계 세 팀(같은 학교에서 계열별로 나온 팀이 있어요).',
        '**계열 규칙**: 한 계열에 한 팀만 남으면 계열은 사라지고 학교별 대결로 바뀌어요.',
        '**결승**: 남은 두 팀이 세 게임(레인보우 체스, 수식 데스노트, 메이즈 크래프트)을 치르고, 두 게임을 먼저 이긴 팀이 우승해요.',
        '**상금**: 우승 팀에 8,000만 원.',
      ] },
      { type: 'callout', tone: 'note', title: '이 페이지가 다루지 않는 것', text: '최근 방송이라 결과를 알고 싶지 않은 분도 있을 거예요. 어느 계열·학교가 이겼는지, 누가 활약했는지는 적지 않았고, 게임의 규칙과 구조만 다뤄요.' },
    ],
    extra: [
      {
        id: 'series',
        title: '세 시즌에 걸쳐 돌아온 게임',
        blocks: [
          { type: 'p', text: '대학전쟁은 같은 이름의 게임을 시즌마다 다시 내되, 매번 겨루는 능력을 바꿔 왔어요. 세 시즌을 함께 보면 제작진이 같은 틀에 무엇을 더해 왔는지가 보여요.' },
          { type: 'table', head: ['게임', '시즌1', '시즌2', '시즌3'], rows: [
            ['시그널 수사', '미리 쓴 20자 카드로 범인을 알려 주는 소통 게임', '가상의 언어를 해독해 인상착의를 읽는 언어 추리', '반쪽 문장과 CCTV 사진을 조립하는 대형 사건 추리'],
            ['출구 전략', '결승. 모두가 말하며 직접 움직이는 4:4 탈출', '말 없는 이동 말과 지시하는 리더의 연합전', '한 칸씩 걸으며 잡는 헌터가 더해진 계열전'],
            ['릴레이 매치', '이긴 사람이 다음 상대를 고르는 에이스 매치', '—', '목숨을 나눠 갖는 패자부활전'],
            ['미로', '—', '삼중 미로: 지도 세 장을 머릿속에서 합치기', '메이즈 크래프트: 상대가 만든 미로를 외우기'],
            ['레인보우', '—', '레인보우 수열: 색별 수열 암기', '레인보우 체스: 숫자를 숨긴 무지개 말'],
          ] },
          { type: 'p', text: '흐름을 보면 시즌1이 **혼자 재는 능력**(암산, 암기)에서 출발했다면, 시즌3으로 갈수록 **정보를 어떻게 얻고 숨기느냐**(질문을 사는 채굴과 투자, 규칙을 실험하는 수수께끼 포커, 정체를 숨기는 비공개 동아리)가 중심으로 옮겨 왔어요.' },
        ],
      },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'University War 3 games — all 18 games of Coupang Play’s University War season 3',
      description: 'All eighteen games of Coupang Play’s University War 3 (2025–2026) in broadcast order: the medical-versus-science division format that becomes a university contest, from Prime or Not and Mining and Investing to Riddle Poker, Lucky 21, Average Dilemma, Secret Club, X-ray Poker and the final’s Rainbow Chess, Equation Death Note and Maze Craft.',
      keywords: ['University War 3', 'University War season 3', 'University War 3 games', 'Coupang Play University War', '대학전쟁3'],
    },
    title: 'University War 3 games',
    name: 'University War 3',
    lead: 'Divisions fight before universities do. The eighteen games of season 3, from medical against science and engineering down to university against university, in broadcast order.',
    intro: [
      'University War 3 (대학전쟁3) is the third season of Coupang Play’s brain-survival show. Episodes 1 and 2 came out together on 12 December 2025, then one each Friday until episode 8 on 23 January 2026. Six teams start in two divisions: three **medical** teams and three **science-engineering** teams.',
      'The season’s signature is **competition on two levels**. In early rounds the three teams of a division fight as one side against the other, and the bottom teams of the losing division go to the death match, so every main match asks you both to carry your division and to avoid last place inside it. From round 4 the divisions disappear and the remaining universities compete directly.',
      'The games changed too. Many are about **deducing hidden information** — Riddle Poker’s experiments on a secret rule, Secret Club where nobody knows their own identity, Rainbow Chess with hidden piece strengths — and others centre on **managing resources**, like buying price hints in Mining and Investing or budgeting cards in Average Dilemma. Each game page adds PUZZLTHINK’s analysis of the counting and strategy behind it.',
    ],
    summary: 'Season 3, released December 2025 – January 2026: medical against science-engineering, then university against university, eighteen games including a revival match.',
    format: [
      { type: 'p', text: 'Season 3’s format changes as it goes, in three phases.' },
      { type: 'steps', items: [
        { title: 'Rounds 1–2: division play with selections', body: 'Two players per university sit an ace selection that picks one ace per division; the two aces meet one-on-one in the benefit match, and the winner’s team gets a main-match benefit. The main match is division against division, and the losing division’s bottom teams go to the death match.' },
        { title: 'Round 3: division play and a revival', body: 'From here the selection and benefit match are dropped, leaving the main and death matches. After the death match a surprise revival (the Relay Match) among the eliminated teams brought one back.' },
        { title: 'Round 4 on: universities', body: 'Divisions vanish and the remaining universities compete for themselves. The bottom main-match teams go to the death match, and round 5’s main-match winner goes straight to the final.' },
      ] },
      { type: 'list', items: [
        '**Teams**: six teams of four; three medical and three science-engineering (one university fields a team in each).',
        '**Division rule**: when only one team of a division remains, divisions end and it becomes university against university.',
        '**Final**: the last two teams play three games (Rainbow Chess, Equation Death Note, Maze Craft); the first to win two takes the title.',
        '**Prize**: ₩80 million for the winning team.',
      ] },
      { type: 'callout', tone: 'note', title: 'What this page leaves out', text: 'This is a recent season, so results are left out: no division, university or player outcomes, only the rules and structure of the games.' },
    ],
    extra: [
      {
        id: 'series',
        title: 'Games that returned across three seasons',
        blocks: [
          { type: 'p', text: 'University War brings back game names each season but changes what they test. Seen together, the three seasons show what the producers kept adding to the same frames.' },
          { type: 'table', head: ['Game', 'Season 1', 'Season 2', 'Season 3'], rows: [
            ['Signal Investigation', 'Describe a culprit with pre-written 20-character cards', 'Decode an invented language to read a description', 'Assemble half-sentences and CCTV stills into a case'],
            ['Exit Strategy', 'Final: a 4:4 escape where everyone talks and moves', 'An alliance match of silent movers and directing leaders', 'Division play with a one-step hunter that captures'],
            ['Relay Match', 'An ace match where the winner picks the next opponent', '—', 'A revival match with shared lives'],
            ['Mazes', '—', 'Triple Maze: merge three maps in your head', 'Maze Craft: memorise a maze your opponent built'],
            ['Rainbow', '—', 'Rainbow Sequence: memorise colour-coded sequences', 'Rainbow Chess: rainbow pieces with hidden numbers'],
          ] },
          { type: 'p', text: 'Season 1 started from **skills you measure alone** (mental arithmetic, memory); by season 3 the centre has moved to **how information is gained and hidden** — buying questions in Mining and Investing, experimenting in Riddle Poker, concealing identities in Secret Club.' },
        ],
      },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
