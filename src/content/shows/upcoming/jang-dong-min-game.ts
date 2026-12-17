// 장동민 게임 (가제): the brain-survival show 장동민 designed, aimed at 2027. Nothing about its games is public, so the
// page gathers what has been reported (each fact with its source), what we can reasonably expect (marked as a guess),
// and the games on PUZZLTHINK he played himself. Facts checked 2026-12-17; see ./shared.ts for the per-game checks.
import type { UpcomingShow } from '../types';
import { PLAYED_BY_JDM, SRC } from './shared';

const show: UpcomingShow = {
  slug: 'jang-dong-min-game',
  short: { ko: '장동민 게임', en: 'Jang Dong-min Game' },
  status: { ko: '2027년 공개 목표 · 공개 전', en: 'Aimed at 2027 · not yet released' },
  year: 2027,
  color: '#e0b04a',
  updated: '2026-12-17',
  columns: ['jang-dong-min-game-preview', 'jang-dong-min-games-to-play', 'jang-dong-min-strategy', 'survival-winners-common-traits'],
  pickGroups: [
    {
      id: 'played',
      title: { ko: '장동민이 직접 둔 게임 — 지금 바로 플레이', en: 'Games he played himself — play them now' },
      lead: {
        ko: '방송에서 장동민 본인이 직접 둔 게임 중 PUZZLTHINK에서 할 수 있는 네 가지예요. 대진은 회차별 기록으로 하나씩 확인했어요. 가입 없이 AI나 친구와 바로 둘 수 있어요.',
        en: 'Four games Jang Dong-min played himself on air that you can play on PUZZLTHINK. Every pairing was checked against the episode records. No sign-up: play the AI or a friend.',
      },
      picks: PLAYED_BY_JDM,
    },
    {
      id: 'seasons',
      title: { ko: '장동민이 우승한 시즌의 게임', en: 'Games from the seasons he won' },
      lead: {
        ko: '같은 시즌의 다른 출연자들이 데스매치나 챌린지에서 겨룬 게임이에요. 장동민 본인이 둔 게임은 아니지만, 그가 이긴 무대가 어떤 게임으로 짜여 있었는지 보여 줘요.',
        en: 'Games other players fought over in the same seasons’ death matches and challenges. He did not play these himself, but they show what the stages he won were built from.',
      },
      picks: [
        {
          site: 'blackWhite2', page: { show: 'the-genius-3', game: 'black-and-white-2' },
          tag: { ko: '더 지니어스: 블랙가넷 · 1·3회전 데스매치', en: 'Black Garnet · death match, rounds 1 and 3' },
          note: { ko: '99포인트를 아홉 라운드에 나눠 몰래 걸고, 한 자릿수인지 두 자릿수인지와 표시등만 보고 상대를 읽는 심리전이에요.', en: 'Split 99 points secretly over nine rounds and read the opponent from whether a bid has one digit or two, and from the lamps alone.' },
        },
        {
          site: 'twoSidedPoker', page: { show: 'the-genius-3', game: 'double-sided-poker' },
          tag: { ko: '더 지니어스: 블랙가넷 · 4·5회전 데스매치', en: 'Black Garnet · death match, rounds 4 and 5' },
          note: { ko: '앞면은 모두에게 보이고 뒷면은 숨겨진 양면 카드로, 어느 면으로 승부할지 골라 베팅하는 포커예요. 보이는 정보와 숨은 정보를 함께 계산해야 해요.', en: 'Poker with two-sided number cards, front public and back hidden: pick which side to fight with, then bet. You weigh what is shown against what is hidden.' },
        },
        {
          site: 'blackWhite', page: { show: 'the-genius-4', game: 'black-and-white' },
          tag: { ko: '더 지니어스: 그랜드 파이널 · 1회전 데스매치', en: 'Grand Final · round 1 death match' },
          note: { ko: '0부터 8까지 아홉 장을 한 장씩 내 큰 수가 이기되 상대 숫자는 색으로만 짐작하는, 시리즈를 대표하는 1:1 게임이에요. 타일 수를 줄인 판을 우리 게임 이론 글에서 끝까지 풀어 봤어요.', en: 'Nine tiles from 0 to 8, one at a time, higher wins, and you only ever see the colour of the opponent’s tile: the series’ signature one-on-one. Our game-theory section solves smaller versions to the end.' },
        },
        {
          site: 'indianPoker', page: { show: 'the-genius-4', game: 'indian-poker' },
          tag: { ko: '더 지니어스: 그랜드 파이널 · 5회전 데스매치', en: 'Grand Final · round 5 death match' },
          note: { ko: '내 카드만 못 보고 상대 카드는 보이는 베팅 게임이에요. 상대의 베팅이 곧 내 카드에 대한 정보예요.', en: 'You see the opponent’s card but not your own, so their bet is your information about your card.' },
        },
        {
          site: 'russianJanggi', page: { show: 'society-game-2', game: 'russian-janggi' },
          tag: { ko: '소사이어티 게임 2 · 4일차 챌린지', en: 'Society Game 2 · day-4 challenge' },
          note: { ko: '덮을 수 있는 틱택토로 상대 양동이에 물을 채우는, 두 마을(높동·마동)의 두뇌 대결과 버티기가 이어진 챌린지예요. 장동민은 이 시즌 높동 소속이었어요.', en: 'Tic-tac-toe where pieces can cover each other, with every loss filling the losing side’s bucket: a brain duel and an endurance test between the two villages. Jang was on Nopdong that season.' },
        },
      ],
    },
    {
      id: 'rules',
      title: { ko: '장동민이 뛴 메인 매치·결승 — 규칙 해설', en: 'Main matches and finals he played — rule pages' },
      lead: {
        ko: 'PUZZLTHINK에는 아직 없지만 장동민이 참가한 게임이에요. 더 지니어스의 메인 매치는 그 회전의 생존자 전원이 참가해서, 두 시즌 모두 끝까지 남은 그는 메인 매치를 전부 뛰었어요. 각 페이지에 규칙과 승부처를 정리했어요.',
        en: 'Not on PUZZLTHINK yet, but he played them. Every survivor plays The Genius’s main match, and he lasted to the end of both seasons, so he played all of them. Each page covers the rules and what decides the game.',
      },
      picks: [
        { page: { show: 'the-genius-3', game: 'chain-auction' }, tag: { ko: '블랙가넷 · 10회전 메인 매치', en: 'Black Garnet · round 10 main match' }, note: { ko: '숨긴 고유번호에 경매로 산 숫자·기호 타일을 붙여 10에 가까운 수식을 만들고, 남의 번호까지 맞히는 6인 경매예요. 경매가 곧 정보 공개라서, 무엇을 사느냐가 내 번호를 드러내요.', en: 'Build an expression near 10 from a hidden number and auctioned tiles, and guess everyone else’s number: a six-player auction where every purchase leaks information about your own number.' } },
        { page: { show: 'the-genius-3', game: 'same-number-hunt' }, tag: { ko: '블랙가넷 · 결승 2국', en: 'Black Garnet · final, game 2' }, note: { ko: '5초 동안 본 16칸을 기억해 목표 수가 되는 식을 부르는 기억력·암산 대결이에요.', en: 'Memorise sixteen cells in five seconds, then call equations that hit the target.' } },
        { page: { show: 'the-genius-3', game: 'betting-rock-paper-scissors' }, tag: { ko: '블랙가넷 · 결승 3국', en: 'Black Garnet · final, game 3' }, note: { ko: '관전자가 미리 낸 표식과 가위바위보로 겨루는 쪽과, 그 결과에 거는 쪽이 번갈아 바뀌는 칩 승부예요. 이 시즌에만 세 번 나왔어요.', en: 'A chip battle where the sides take turns playing rock-paper-scissors against markers set by the spectators and betting on the outcome. It appeared three times that season.' } },
        { page: { show: 'the-genius-4', game: 'number-janggi' }, tag: { ko: '그랜드 파이널 · 결승 1회전', en: 'Grand Final · final, game 1' }, note: { ko: '숫자를 숨긴 말끼리 부딪혀 합으로 승패를 가리는, 스트라테고를 닮은 숨은 정보 게임이에요.', en: 'Pieces with hidden numbers clash and the sums decide: a Stratego-like hidden-information game.' } },
        { page: { show: 'the-genius-4', game: 'cooperative-holdem' }, tag: { ko: '그랜드 파이널 · 10회전 메인 매치', en: 'Grand Final · round 10 main match' }, note: { ko: '플레이어와 게스트가 팀을 이뤄 한 명은 홀덤을, 한 명은 미니게임으로 공유 카드를 고르는 메인 매치예요. 내 패를 모르는 팀원과 신호 없이 손발을 맞춰야 해요.', en: 'Each player teams up with a guest: one plays hold’em while the other picks the shared cards through mini-games, so partners must coordinate without signals.' } },
        { page: { show: 'bloody-game-3', game: 'predict-wins' }, tag: { ko: '피의 게임3 · 4일차 머니 챌린지', en: 'Bloody Game 3 · day-4 money challenge' }, note: { ko: '오픈 카드와 첫 카드의 색을 따라 내며 겨루는 3인 트릭 게임이에요. 팀은 라운드마다 정확한 승수를 예측해야 점수를 얻어요. 장동민은 팀 대표로 두 라운드에 나섰어요.', en: 'A three-player trick game following the lead and open colours, where a team scores only by predicting its exact number of wins. Jang played two rounds for his team.' } },
      ],
    },
    {
      id: 'latest',
      title: { ko: '출연한 최신 시즌 — 데블스 플랜: 데드 어게인', en: 'His latest season — The Devil’s Plan: Dead Again' },
      lead: {
        ko: '2026년 11월에 공개된 시즌이라, 누가 어디까지 갔는지는 적지 않았어요. 이 시즌에 나온 게임 중 PUZZLTHINK에서 할 수 있는 것들이에요.',
        en: 'Released in November 2026, so we do not say who got how far. These are that season’s games you can play on PUZZLTHINK.',
      },
      picks: [
        { site: 'hitStay', page: { show: 'devils-plan-3', game: 'hit-stay' }, tag: { ko: '데블스 플랜: 데드 어게인 · 6일차', en: 'Dead Again · day 6' }, note: { ko: '8면체 주사위가 정한 한계 숫자에 카드 합을 맞추며 칩을 거는 5인 베팅 게임이에요.', en: 'A five-player betting game: build a card total against a limit number set by an eight-sided die.' } },
        { site: 'wallgo2', page: { show: 'devils-plan-3', game: 'wallgo-2' }, tag: { ko: '데블스 플랜: 데드 어게인 · 4일차', en: 'Dead Again · day 4' }, note: { ko: '말을 옮기고 벽을 세워 내 영역을 넓히는 추상 전략 게임이에요.', en: 'Move a piece, build a wall, grow your territory: an abstract strategy game.' } },
        { site: 'cardJanggi', page: { show: 'devils-plan-3', game: 'card-janggi' }, tag: { ko: '데블스 플랜: 데드 어게인 · 7일차', en: 'Dead Again · day 7' }, note: { ko: '행마 카드 다섯 장의 순서를 미리 정하고 그대로 말을 움직이는 1:1 장기예요.', en: 'Commit the order of five movement cards in advance, then move exactly as planned.' } },
        { site: 'colorLinkDuel', page: { show: 'devils-plan-3', game: 'color-link' }, tag: { ko: '데블스 플랜: 데드 어게인 · 7일차', en: 'Dead Again · day 7' }, note: { ko: '같은 색끼리 이은 길이 겹치지 않게 번갈아 놓고, 불가능해 보이면 증명을 요구하는 대결이에요.', en: 'Take turns linking colours without crossing, and demand proof when a link looks impossible.' } },
      ],
    },
  ],
  sources: [SRC.spotv, SRC.osen, SRC.namuJdmGame, SRC.jkn, SRC.wikiJdm, SRC.wikiG3, SRC.wikiG4, SRC.namuSg2, SRC.namuBg3d4],
  ko: {
    meta: {
      title: '장동민 게임 공개 전 총정리 — 장동민게임 정보, 장동민이 이긴 지니어스 게임 룰 · 온라인 무료로 해보기',
      description: '장동민이 직접 설계한 두뇌 서바이벌 「장동민 게임」(가제)의 공개 전 정보를 보도 출처와 함께 정리했어요. 지금까지 알려진 것과 아직 모르는 것, 장동민의 서바이벌 이력, 그리고 그가 더 지니어스에서 직접 둔 모노레일·십이장기·결! 합!·미스터리 사인을 온라인에서 무료로 해 볼 수 있어요.',
      keywords: ['장동민 게임', '장동민게임', '장동민 서바이벌', '장동민 두뇌 서바이벌', '장동민 넷플릭스', '장동민 게임 공개일', '장동민 지니어스 게임', '장동민 우승', '현정완 PD'],
    },
    title: '장동민 게임 공개 전 총정리 — 장동민이 이긴 게임 직접 해 보기',
    name: '장동민 게임 (가제)',
    lead: '두뇌 서바이벌의 최다 우승자가 이번엔 게임을 만드는 쪽에 섰어요. 공개 전에 확인된 정보와, 그가 방송에서 직접 둔 게임을 한 페이지에 모았어요.',
    intro: [
      '「장동민 게임」은 코미디언 장동민이 모든 게임을 직접 설계한다고 알려진 두뇌 서바이벌이에요. 2026년 4월 보도에서 제작 소식과 참가자 모집이 함께 알려졌고, 장동민은 2027년 공개를 목표로 한다고 말했어요. 정식 제목과 공개일, 게임은 아직 발표되지 않았어요.',
      '장동민은 「더 지니어스: 블랙가넷」, 「더 지니어스: 그랜드 파이널」, 「소사이어티 게임 2」, 「피의 게임3」에서 우승했어요. 이 페이지는 그 기록을 바탕으로 **공개 전에 확인할 수 있는 사실**만 출처와 함께 적고, 그가 **방송에서 직접 둔 게임**을 PUZZLTHINK에서 바로 해 볼 수 있게 연결했어요. 게임이 공개되면 게임별 규칙 정리를 이 페이지에 더할게요.',
    ],
    summary: '장동민이 직접 설계한 두뇌 서바이벌(가제). 2027년 공개 목표, 게임은 공개 전. 그가 직접 둔 지니어스 게임 4개를 바로 플레이.',
    facts: [
      ['제목', '정식 제목은 아직 발표 전이에요. 「장동민 게임」은 장동민이 직접 쓴 임시 이름으로 알려져 있고, 보도에서는 「장동민 서바이벌」(가제)로도 불려요.', '나무위키'],
      ['설계', '장동민이 모든 게임을 직접 설계하고, 처음으로 참가자가 아닌 설계자로 나서요.', 'SPOTV NEWS (2026-04-08)'],
      ['연출', '「피의 게임」 시리즈를 연출한 현정완 PD가 함께해요.', 'SPOTV NEWS (2026-04-08)'],
      ['공개처', '2026년 4월 8일 보도는 넷플릭스를 통해 제작 소식이 알려졌다고 전했어요. 공개일과 회차 수는 아직 발표 전이에요.', 'SPOTV NEWS (2026-04-08)'],
      ['참가자', '2026년 4월 8일 공개 모집이 시작돼 4월 30일에 마감된 것으로 알려져 있어요. 연예인과 일반인 모두 지원할 수 있었고, 장동민이 오디션으로 직접 뽑는다고 밝혔다고 해요.', 'SPOTV NEWS, 나무위키'],
      ['촬영', '2026년 7–8월에 촬영한 것으로 알려져 있어요.', '나무위키'],
      ['공개 시기', '장동민은 2027년 공개를 목표로 준비 중이라고 말했어요. 정확한 날짜는 발표 전이에요.', 'OSEN (2026-11)'],
      ['게임', '공개 전이에요. 어떤 게임이 나오는지는 확인된 정보가 없어요.', '—'],
    ],
    sections: [
      {
        id: 'career',
        title: '설계자 장동민의 서바이벌 이력',
        lead: '방송에서 확인되는 기록만 적었어요. 최근 시즌은 결과를 적지 않았어요.',
        blocks: [
          { type: 'table', head: ['시즌', '방송', '기록'], rows: [
            ['더 지니어스: 블랙가넷 (2014)', 'tvN', '**우승**. 10회전 데스매치 모노레일, 결승에서 십이장기·같은 숫자 찾기·베팅 가위바위보'],
            ['더 지니어스: 그랜드 파이널 (2015)', 'tvN', '**우승**. 8회전 데스매치 결! 합!, 11회전 데스매치 십이장기, 결승에서 숫자장기·미스터리 사인'],
            ['소사이어티 게임 2 (2017)', 'tvN', '**우승** (높동 소속)'],
            ['피의 게임3 (2024–2025)', '웨이브', '**우승**'],
            ['베팅 온 팩트 (2026)', '웨이브', '출연 (최근 시즌이라 결과는 적지 않아요)'],
            ['데블스 플랜: 데드 어게인 (2026)', '넷플릭스', '출연 (최근 시즌이라 결과는 적지 않아요)'],
          ], caption: '데스매치와 결승 대진은 영문 위키백과의 회차표로, 소속은 나무위키로 확인했어요.' },
          { type: 'p', text: '눈여겨볼 점은 그가 이긴 무대가 서로 아주 다르다는 거예요. 더 지니어스는 매 회전 개인 순위로 탈락 후보를 가리고 1:1 데스매치로 떠날 사람을 정하는 방식이고, 소사이어티 게임은 두 마을이 팀 챌린지로 겨루며 마을 안의 정치로 탈락자를 정하는 방식이에요. 피의 게임은 팀 생존과 머니 챌린지가 섞여 있어요. **규칙이 바뀌어도 이겼다**는 건, 특정 게임 하나가 아니라 게임을 읽는 방식 자체가 강했다는 뜻이에요.' },
        ],
      },
      {
        id: 'expect',
        title: '어떤 게임이 나올까 — PUZZLTHINK의 추측',
        lead: '아래는 공개된 사실이 아니라, 지금까지의 발언과 이력을 바탕으로 한 우리의 분석이에요.',
        blocks: [
          { type: 'p', text: '2026년 4월 보도에서 장동민은 제작진만으로는 볼 수 없는 사각지대가 있고, 직접 이겨 본 경험으로 그 틈을 채우겠다는 취지로 말했어요. 플레이어 출신 설계자가 가장 먼저 손볼 곳은 보통 세 군데예요.' },
          { type: 'list', items: [
            '**지배 전략 없애기**: 한 가지 수가 언제나 정답인 게임은 몇 판 만에 풀려요. 데스매치 단골이던 흑과 백도 수를 세어 보면 정답이 하나로 정해지지 않고 섞어 내야 하는 구조라 오래 살아남았어요. 우리 게임 이론 글에서 이 균형을 직접 계산해 봤어요.',
            '**규칙의 빈틈 막기**: 서바이벌에서 화제가 된 장면 중에는 제작진이 예상하지 못한 규칙 해석에서 나온 것이 많아요. 플레이어로서 그런 빈틈을 직접 파고들어 본 사람은, 설계할 때 그 빈틈부터 확인할 가능성이 커요.',
            '**킹메이커 줄이기**: 셋 이상이 겨루면 이길 수 없는 사람이 승자를 정해 버리는 일이 생겨요. 연합이 중요한 게임일수록 이 문제가 커서, 탈락 규칙과 보상 구조를 어떻게 짜느냐가 게임의 질을 가르게 돼요.',
          ] },
          { type: 'p', text: '그가 직접 둔 데스매치와 결승 게임(모노레일, 십이장기, 결! 합!, 미스터리 사인, 숫자장기)은 모두 **1:1이고, 규칙이 짧고, 운이 작다**는 공통점이 있어요. 이런 게임을 많이 이겨 본 설계자라면 짧은 규칙에서 깊은 수읽기가 나오는 게임을 좋아할 거라고 짐작할 수 있지만, 실제로 어떤 게임이 나올지는 공개 전까지 아무도 몰라요.' },
          { type: 'callout', tone: 'note', title: '공개되면', text: '게임이 공개되면 다른 방송처럼 게임마다 인원·준비물, 진행 순서, 승리 조건, 예외 규칙, 승부를 가르는 지점을 정리한 페이지를 이 아래에 더할게요.' },
        ],
      },
    ],
    faq: [
      { q: '장동민 게임은 언제 공개되나요?', a: '장동민은 2027년 공개를 목표로 한다고 말했어요(OSEN, 2026년 11월). 정확한 공개일은 아직 발표되지 않았어요.' },
      { q: '장동민 게임은 어디서 볼 수 있나요?', a: '2026년 4월 보도(SPOTV NEWS)는 넷플릭스를 통해 제작 소식과 참가자 모집이 알려졌다고 전했어요. 공개일과 회차 수는 아직 발표 전이에요.' },
      { q: '장동민 게임에는 어떤 게임이 나오나요?', a: '아직 공개되지 않았어요. 장동민이 모든 게임을 직접 설계한다는 것까지만 알려져 있어요. 그가 방송에서 직접 둔 모노레일, 십이장기, 결! 합!, 미스터리 사인은 PUZZLTHINK에서 지금 바로 해 볼 수 있어요.' },
      { q: '장동민이 우승한 두뇌 서바이벌은 무엇인가요?', a: '더 지니어스: 블랙가넷(2014), 더 지니어스: 그랜드 파이널(2015), 소사이어티 게임 2(2017), 피의 게임3(2024–2025)에서 우승했어요.' },
      { q: '이 페이지는 공식 페이지인가요?', a: '아니에요. PUZZLTHINK가 보도와 공개 자료를 바탕으로 만든 비공식 팬 가이드이고, 방송사·제작사·출연자와 관계가 없어요.' },
    ],
    disclaimer: '이 페이지는 PUZZLTHINK가 만든 비공식 팬 가이드예요. 넷플릭스, 제작사, 출연자와 관계가 없고, 방송 로고·포스터·출연자 사진을 쓰지 않아요. 공개 전 정보는 보도를 짧게 정리하고 출처를 달았으며, 공식 발표에 따라 달라질 수 있어요.',
  },
  en: {
    meta: {
      title: 'Jang Dong-min Game: everything known before release — and the games he won, playable online free',
      description: 'What has been reported about “Jang Dong-min Game” (working title), the brain-survival show Jang Dong-min designed himself: what is known, what is not, his survival-show record, and the four games he played on The Genius — Monorail, 12 Janggi, Gyul! Hap! and Mystery Sign — free to play online.',
      keywords: ['Jang Dong-min game', 'Jang Dong-min survival show', 'Jang Dong-min Netflix', '장동민 게임', 'The Genius Jang Dong-min', 'Korean brain survival show 2027'],
    },
    title: 'Jang Dong-min Game: everything known before release — play the games he won',
    name: 'Jang Dong-min Game (working title)',
    lead: 'The most decorated player in Korean brain-survival shows has moved to the other side of the table. What has been confirmed before release, and the games he played on air, on one page.',
    intro: [
      '“Jang Dong-min Game” is the brain-survival show for which comedian Jang Dong-min is reported to design every game himself. News of the production and an open casting call came out together in April 2026, and Jang has said he is aiming for a 2027 release. The final title, release date and games have not been announced.',
      'Jang won The Genius: Black Garnet, The Genius: Grand Final, Society Game 2 and Bloody Game 3. This page lists only **what can be confirmed before release**, each with its source, and links the **games he played himself on air** to versions you can play on PUZZLTHINK right now. Once the games are revealed, rule pages for each will be added here.',
    ],
    summary: 'The brain-survival show Jang Dong-min designed (working title), aimed at 2027; games not yet revealed. Play four Genius games he played himself.',
    facts: [
      ['Title', 'No final title yet. “Jang Dong-min Game” is known as his own placeholder name; reports also call it “Jang Dong-min Survival” (working title).', 'namu.wiki'],
      ['Design', 'Jang designs every game, his first time as designer rather than player.', 'SPOTV NEWS (8 Apr 2026)'],
      ['Director', 'Hyun Jung-wan, who directed the Bloody Game series.', 'SPOTV NEWS (8 Apr 2026)'],
      ['Where', 'The 8 April 2026 report said the production was announced through Netflix. No release date or episode count yet.', 'SPOTV NEWS (8 Apr 2026)'],
      ['Casting', 'An open call ran from 8 April to 30 April 2026, reportedly open to celebrities and the public, with Jang choosing players by audition.', 'SPOTV NEWS, namu.wiki'],
      ['Filming', 'Reportedly shot in July–August 2026.', 'namu.wiki'],
      ['Release', 'Jang said he is aiming for 2027. No date announced.', 'OSEN (Nov 2026)'],
      ['Games', 'Not revealed. Nothing confirmed about which games appear.', '—'],
    ],
    sections: [
      {
        id: 'career',
        title: 'The designer’s record as a player',
        lead: 'Only what the broadcasts confirm. Recent seasons carry no results.',
        blocks: [
          { type: 'table', head: ['Season', 'Network', 'Record'], rows: [
            ['The Genius: Black Garnet (2014)', 'tvN', '**Winner**. Round-10 death match Monorail; final: 12 Janggi, Same Number Hunt, Betting Rock-Paper-Scissors'],
            ['The Genius: Grand Final (2015)', 'tvN', '**Winner**. Death matches Gyul! Hap! (round 8) and 12 Janggi (round 11); final: Number Janggi, Mystery Sign'],
            ['Society Game 2 (2017)', 'tvN', '**Winner** (Nopdong village)'],
            ['Bloody Game 3 (2024–2025)', 'Wavve', '**Winner**'],
            ['Betting on Fact (2026)', 'Wavve', 'Cast member (recent season: no result given)'],
            ['The Devil’s Plan: Dead Again (2026)', 'Netflix', 'Cast member (recent season: no result given)'],
          ], caption: 'Death-match and final pairings checked against English Wikipedia’s episode tables; village from namu.wiki.' },
          { type: 'p', text: 'What stands out is how different the stages he won are. The Genius ranks individuals each round and sends someone home through a one-on-one death match; Society Game pits two villages against each other in team challenges and leaves elimination to village politics; Bloody Game mixes team survival with money challenges. **Winning under changing rules** means the strength was not one particular game but the way he reads games.' },
        ],
      },
      {
        id: 'expect',
        title: 'What games to expect — our guess',
        lead: 'Not announced facts: our own reading of what he has said and done so far.',
        blocks: [
          { type: 'p', text: 'In the April 2026 reports Jang said, in effect, that producers alone have blind spots, and that he would fill them with what he learned winning. A player turned designer usually fixes three things first.' },
          { type: 'list', items: [
            '**No dominant strategies.** A game where one move is always right is solved within a few plays. Black and White lasted as a death-match staple because, once you count it out, no single play is always correct — you have to mix. Our game-theory section computes that equilibrium.',
            '**No loopholes.** Many famous survival-show moments came from rule readings the producers never expected. Someone who has exploited such gaps as a player is likely to check for them first as a designer.',
            '**Fewer kingmakers.** With three or more players, someone who cannot win can decide who does. The more a game relies on alliances, the bigger this gets, and how elimination and rewards are structured decides the quality of the game.',
          ] },
          { type: 'p', text: 'The death matches and finals he played himself — Monorail, 12 Janggi, Gyul! Hap!, Mystery Sign, Number Janggi — are all **one-on-one, short to explain and low on luck**. A designer who has won many such games may well favour short rules that lead to deep reading, but nobody knows what the games will be until release.' },
          { type: 'callout', tone: 'note', title: 'After release', text: 'Once the games are revealed, pages for each game — players and components, how a round goes, how to win, edge cases and what decides it — will be added below, as for the other shows.' },
        ],
      },
    ],
    faq: [
      { q: 'When is Jang Dong-min Game released?', a: 'Jang has said he is aiming for 2027 (OSEN, November 2026). No exact date has been announced.' },
      { q: 'Where can I watch it?', a: 'An April 2026 report (SPOTV NEWS) said the production and casting call were announced through Netflix. The release date and episode count have not been announced.' },
      { q: 'Which games are in it?', a: 'Not revealed yet; only that Jang designs every game. Four games he played himself on air — Monorail, 12 Janggi, Gyul! Hap! and Mystery Sign — can be played on PUZZLTHINK now.' },
      { q: 'Which brain-survival shows has Jang Dong-min won?', a: 'The Genius: Black Garnet (2014), The Genius: Grand Final (2015), Society Game 2 (2017) and Bloody Game 3 (2024–2025).' },
      { q: 'Is this an official page?', a: 'No. It is an unofficial fan guide made by PUZZLTHINK from news reports and public information, with no connection to the broadcaster, the producers or the cast.' },
    ],
    disclaimer: 'This is an unofficial fan guide made by PUZZLTHINK, with no connection to Netflix, the producers or the cast, and it uses no show logos, posters or photos of people. Pre-release information is briefly summarised from news reports with sources and may change with official announcements.',
  },
};

export default show;
