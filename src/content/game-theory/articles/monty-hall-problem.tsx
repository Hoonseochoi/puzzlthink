// 운과 확률 2: 몬티홀 문제. The answer under each host rule is worked out exactly in the text and can be replayed in
// MontyHallSim. History follows primary sources only: Selvin's 1975 letters, the Parade column (September 1990) and
// John Tierney's New York Times report of 21 July 1991 (letters count, Monty Hall's dining-room trials and his advice).
import type { GTArticle } from '../types';
import { HundredDoors, MontyGroups, TdChallenge } from '@/components/game-theory/ThreeDoorsFigures';
import { MontyHallSim } from '@/components/game-theory/ThreeDoorsLab';

const article: GTArticle = {
  slug: 'monty-hall-problem',
  category: 'luck',
  updated: '2026-12-18',
  games: ['threeDoors'],
  related: ['three-doors-odds', 'what-is-luck', 'three-doors-lucky-icons', 'signaling-cheap-talk'],
  ko: {
    meta: {
      title: '몬티홀 문제(몬티홀 딜레마) — 문을 바꾸면 왜 2/3일까? 직접 해 보는 시뮬레이터 | 운과 확률',
      description: '자동차 1대와 염소 2마리, 사회자가 염소 문을 열어 주면 바꾸는 게 왜 2/3일까요. 세 가지 쉬운 설명, 베이즈 계산, 1,000판 시뮬레이터, 사회자의 규칙이 바뀌면 답이 어떻게 바뀌는지, 마릴린 보스 사반트 칼럼과 몬티 홀의 실험까지. 3개의 문 게임과 무엇이 다른지도 정리했어요.',
      keywords: ['몬티홀 문제', '몬티홀 딜레마', '몬티 홀 문제', '몬티홀 문제 쉽게', '몬티홀 시뮬레이션', '몬티홀 역설', '염소와 자동차 문제', '세 개의 문 확률', '조건부 확률', '베이즈 정리 예시'],
    },
    title: '몬티홀 문제: 문을 바꾸면 왜 2/3일까',
    lead: '사회자가 문을 열어 주는 순간, 남은 두 문은 반반이 아니에요.',
    intro: [
      '문이 3개 있어요. 하나 뒤에는 자동차, 나머지 둘 뒤에는 염소. 내가 문 하나를 고르면, 어느 문에 자동차가 있는지 아는 사회자가 내가 고르지 않은 문 중 염소가 있는 문을 하나 열어 보여 줘요. 그리고 묻죠. "남은 문으로 바꾸시겠어요?"',
      '답은 **바꾸는 게 유리하다**예요. 그대로 있으면 1/3, 바꾸면 2/3의 확률로 자동차를 받아요. 박사 학위 서명을 단 사람 1,000명 가까이가 이 답이 틀렸다고 편지를 보냈을 만큼 직관에 어긋나는 문제예요. 이 글에서는 왜 2/3인지 세 가지 방법으로 설명하고, 직접 1,000판을 돌려 보고, 사회자의 규칙이 조금만 바뀌어도 답이 달라진다는 걸 확인해요.',
      'PUZZLTHINK의 [3개의 문](/three-doors)도 문 3개 중 하나를 고르는 게임이고, 통과 확률도 마침 2/3예요. 하지만 두 문제는 전혀 다른 이유로 2/3가 나와요. 그 차이도 글 끝에서 정리해요.',
    ],
    summary: '사회자가 염소 문을 열면 바꾸는 게 왜 2/3인지 세 가지로 설명하고, 시뮬레이터로 1,000판 확인. 사회자 규칙에 따라 답이 바뀌는 이유와 역사, 3개의 문과의 차이.',
    sections: [
      {
        id: 'rules', title: '먼저, 규칙을 정확히',
        lead: '몬티홀 문제의 답은 사회자가 어떤 규칙으로 움직이는지에 달려 있어요. 보통 "몬티홀 문제"라고 하면 이 규칙을 말해요.',
        blocks: [
          { type: 'list', ordered: true, items: [
            '자동차는 세 문 중 하나에 무작위로 놓여요.',
            '참가자가 문 하나를 골라요.',
            '사회자는 자동차가 어디 있는지 **알고**, 참가자가 고르지 않은 문 중 **염소가 있는 문을 반드시 하나** 열어요. 두 문 모두 염소라면 아무거나 열어요.',
            '사회자는 **언제나** 남은 문으로 바꿀 기회를 줘요.',
          ] },
          { type: 'callout', tone: 'tip', title: '답', text: '그대로 있으면 **1/3**, 바꾸면 **2/3**. 바꾸는 쪽이 두 배 유리해요.' },
          { type: 'p', text: '3번과 4번이 핵심이에요. 사회자가 모르고 아무 문이나 연 거라면, 또는 마음 내킬 때만 바꿀 기회를 준다면 답이 달라져요. 이건 뒤의 "사회자의 규칙이 전부예요"에서 다뤄요.' },
        ],
      },
      {
        id: 'why', title: '왜 2/3일까: 세 가지 설명',
        blocks: [
          { type: 'h3', text: '1. 내 문의 확률은 1/3에서 움직이지 않아요' },
          { type: 'p', text: '처음 고를 때 내 문에 자동차가 있을 확률은 1/3, 나머지 두 문 **어딘가에** 있을 확률은 2/3예요. 사회자는 내 문에 무엇이 있든 상관없이 언제나 염소 문 하나를 열 수 있고, 실제로 열어요. 그러니 사회자가 문을 연 사건은 **내 문에 대해서는 아무것도 알려 주지 않아요.** 내 문은 여전히 1/3이고, 나머지 두 문이 나눠 갖던 2/3는 이제 닫힌 문 하나에 모두 몰려요.' },
          { type: 'figure', node: <MontyGroups en={false} />, caption: '사회자는 나머지 두 문 중 염소 문을 골라 열어 줄 뿐이에요. 묶음 전체의 2/3는 그대로 남은 한 문에 모여요.' },
          { type: 'h3', text: '2. 경우를 모두 세 봐요' },
          { type: 'p', text: '1번 문을 골랐다고 해요(어느 문이든 계산은 같아요). 자동차가 있을 수 있는 자리는 세 곳이고 확률은 똑같이 1/3이에요.' },
          { type: 'table', head: ['자동차 위치', '확률', '사회자가 여는 문', '그대로', '바꾸기'], rows: [
            ['1번 (내 문)', '1/3', '2번이나 3번', '🚗 자동차', '🐐 염소'],
            ['2번', '1/3', '3번 (2번은 못 열어요)', '🐐 염소', '🚗 자동차'],
            ['3번', '1/3', '2번 (3번은 못 열어요)', '🐐 염소', '🚗 자동차'],
          ], caption: '바꾸기는 세 경우 중 두 경우에 이겨요. 처음에 염소를 골랐다면(2/3) 사회자가 남은 염소를 치워 주니까, 바꾸면 반드시 자동차예요.' },
          { type: 'h3', text: '3. 문이 100개라면' },
          { type: 'p', text: '문이 100개이고 자동차가 하나라고 해 봐요. 내가 하나를 고르면, 사회자가 나머지 99개 중 염소 문 98개를 열고 하나만 닫아 둬요. 내 문이 맞을 확률은 처음부터 1/100이었고, 사회자가 굳이 남겨 둔 그 한 문에는 99/100이 몰려 있어요. 문이 3개일 때도 같은 원리가 덜 눈에 띄게 일어날 뿐이에요.' },
          { type: 'figure', node: <HundredDoors en={false} />, caption: '사회자는 자동차를 피해 98개를 열어야 하니까, 남긴 문 하나가 "사회자가 피해 간 문"일 가능성이 매우 커요.' },
          { type: 'h3', text: '덤: 베이즈 정리로 정확히 계산하기' },
          { type: 'p', text: '1번을 고르고 사회자가 3번을 열었다고 해요. 자동차가 1·2·3번에 있을 사전 확률은 각각 1/3이에요. 각 경우에 사회자가 **3번을 열 확률**은 자동차가 1번이면 1/2(2번과 3번 중 아무거나), 2번이면 1(3번밖에 못 열어요), 3번이면 0이에요.' },
          { type: 'p', text: '곱하면 1/3 × 1/2 = **1/6**, 1/3 × 1 = **1/3**, 1/3 × 0 = **0**. 합 1/2로 나누면 자동차가 1번에 있을 확률 1/3, **2번에 있을 확률 2/3**이에요. 계산의 핵심은 "사회자가 3번을 열 수밖에 없었던" 2번 쪽 경우가 "아무거나 열 수 있었던" 1번 쪽보다 두 배 그럴듯하다는 데 있어요.' },
        ],
      },
      {
        id: 'simulator', title: '직접 해 보기: 1,000판 시뮬레이터',
        lead: '말로 설득되지 않으면 돌려 보는 게 가장 빨라요. 몬티 홀 자신도 식탁에서 20판을 직접 해 보고 나서 답을 인정했어요.',
        blocks: [
          { type: 'figure', node: <MontyHallSim en={false} />, caption: '"1,000판 돌리기"는 같은 판을 그대로 있기와 바꾸기로 한 번씩 해 봐요. 누를 때마다 쌓여요. 위쪽 탭으로 사회자의 규칙을 바꿀 수 있어요.' },
          { type: 'p', text: '1,000판이면 바꾸기의 승률은 대부분 63~70% 사이에 들어와요(정확한 답 66.7%에서 표준편차 약 1.5%p). 한두 판 직접 해서는 운이 섞이니까, 한꺼번에 여러 판을 돌려야 2/3가 또렷하게 보여요.' },
        ],
      },
      {
        id: 'host', title: '사회자의 규칙이 전부예요',
        lead: '문 3개, 자동차 1대, 염소 2마리는 같아도 사회자가 어떻게 움직이느냐에 따라 답이 1/2도, 1도, 0도 될 수 있어요.',
        blocks: [
          { type: 'h3', text: '모르는 사회자: 바꿔도 1/2' },
          { type: 'p', text: '사회자도 자동차 위치를 모르고, 남은 두 문 중 아무거나 열었는데 **우연히** 염소가 나왔다고 해요. 이때는 바꾸든 안 바꾸든 1/2이에요. 처음에 염소를 골랐다면(2/3) 사회자가 연 문이 자동차일 확률이 절반이라, "염소가 나왔다"는 사실 자체가 내 문이 자동차일 가능성을 끌어올려요. 계산하면 내 문 (1/3) : 남은 문 (2/3 × 1/2 = 1/3)으로 반반이에요. 시뮬레이터의 "모르는 사회자" 탭이 이 경우예요.' },
          { type: 'h3', text: '좋아하는 문이 있는 사회자: 평균은 2/3, 상황마다 다르게' },
          { type: 'p', text: '사회자가 열 수만 있으면 언제나 3번 문을 연다고 해 봐요. 내가 1번을 골랐을 때 사회자가 **2번**을 열었다면 3번을 열 수 없었다는 뜻, 곧 자동차가 3번에 있다는 뜻이라 바꾸면 100% 이겨요. 사회자가 3번을 열었다면 자동차는 1번과 2번에 똑같이 그럴듯해서 바꿔도 1/2이에요. 두 경우를 평균하면 (2/3 × 1/2) + (1/3 × 1) = 2/3로, 바꾸기가 손해 보는 경우는 없어요.' },
          { type: 'h3', text: '마음대로 하는 사회자: 바꾸면 0이 될 수도' },
          { type: 'p', text: '사회자가 문을 열고 바꿀 기회를 줄지 말지를 **그때그때 고를 수 있다면** 이야기가 완전히 달라져요. 참가자가 자동차를 골랐을 때만 기회를 준다면 바꾸는 사람은 언제나 염소를 받아요. 마틴 가드너는 규칙에 "사회자는 반드시 빈 문을 열고 바꿀 기회를 준다"가 들어가지 않으면 문제가 제대로 정의되지 않는다고 지적했고, 실제 몬티 홀도 똑같은 이야기를 했어요(아래 역사 참고).' },
          { type: 'callout', tone: 'note', title: '정리', text: '몬티홀 문제는 "문 뒤에 무엇이 있느냐"보다 "사회자의 행동이 무엇을 알려 주느냐"의 문제예요. 같은 장면을 봐도, 그 장면이 어떤 규칙에서 나왔는지에 따라 담긴 정보가 달라요. 게임 이론의 [신호와 값싼 말](/game-theory/signaling-cheap-talk)과 같은 뿌리예요.' },
        ],
      },
      {
        id: 'history', title: '수학자들이 틀렸던 문제: 짧은 역사',
        blocks: [
          { type: 'list', items: [
            '**1959년**: 마틴 가드너가 Scientific American 칼럼에서 구조가 같은 "세 죄수 문제"를 소개했어요.',
            '**1975년**: 통계학자 스티브 셀빈이 학술지 The American Statistician에 독자 편지 두 통을 보냈어요. 2월 편지 "A Problem in Probability"에서 문제를 내고, 8월 편지 "On the Monty Hall Problem"에서 이 문제를 "몬티홀 문제"라고 불렀어요. 이름은 미국 TV 게임쇼 「Let’s Make a Deal」의 진행자 몬티 홀에게서 왔어요.',
            '**1990년 9월**: 잡지 Parade의 칼럼 「Ask Marilyn」에 독자가 이 문제를 보냈고, 마릴린 보스 사반트는 "바꾸세요"라고 답했어요. 뉴욕타임스 보도에 따르면 그녀는 약 1만 통의 편지를 받았고 대부분이 반대 의견이었으며, 반대 편지 중 1,000통 가까이에 박사 학위 서명이 붙어 있었어요.',
            '**1991년 7월**: 뉴욕타임스의 존 티어니 기자가 베벌리힐스의 몬티 홀 집에서 직접 실험했어요. 바꾸지 않은 10판에서는 자동차 4번, 바꾼 10판에서는 자동차 8번. 몬티 홀은 "그녀의 답이 맞다"고 인정했어요.',
          ] },
          { type: 'p', text: '그런데 같은 기사에서 몬티 홀은 반전을 보여 줘요. 실제 방송에서 그는 문을 열고 바꿀 기회를 줄 **의무가 없었고**, 대개 주지 않았다고요. 그는 참가자가 처음에 틀린 문을 고르면 곧바로 그 문을 열어 염소를 주고, 맞는 문을 고르면 바꾸라고 부추겨 여덟 판을 내리 이겼어요. 그의 결론은 이랬어요. 사회자가 언제나 문을 열고 바꿀 기회를 줘야 한다면 바꾸세요. 하지만 사회자가 고를 수 있다면 조심하세요.' },
          { type: 'p', text: '직관이 왜 이렇게 틀릴까요? 가장 큰 이유는 "닫힌 문이 2개 남았으니 반반"이라는 생각이에요. 남은 경우들이 똑같이 그럴듯하다고 여기는 습관은 대부분 잘 맞지만, 사회자처럼 **정보를 가진 누군가가 고른 결과**를 볼 때는 틀려요. 여기에 "바꿨다가 틀리면 더 억울하다"는 마음이 더해져, 사람들은 처음 고른 문에 머무는 쪽으로 기울어요.' },
          { type: 'p', text: '흥미롭게도 2010년 한 실험에서는 비둘기가 사람보다 잘했어요. 허브랜슨과 슈뢰더는 비둘기에게 몬티홀 문제와 같은 구조의 선택을 반복해서 시켰는데, 훈련이 쌓이자 비둘기는 거의 언제나 바꾸는 쪽을 골랐어요. 같은 방식으로 훈련한 사람들은 오래 연습해도 최적 전략에 이르지 못했어요. 이론을 따지기보다 결과를 그대로 세는 쪽이 이 문제에서는 오히려 유리했던 셈이에요.' },
        ],
      },
      {
        id: 'vs-three-doors', title: '3개의 문과 무엇이 다를까',
        lead: '둘 다 문이 3개고 2/3가 나오지만, 2/3가 나오는 이유가 완전히 달라요.',
        blocks: [
          { type: 'table', head: ['', '몬티홀 문제', '3개의 문'], rows: [
            ['좋은 문', '1개 (자동차)', '2개 (퍼띵 바둑알)'],
            ['정해지는 때', '게임 시작 전에 이미', '**문을 고르는 순간** 서버가 뽑음'],
            ['사회자', '있음, 답을 알고 문을 열어 줌', '없음'],
            ['고른 뒤 얻는 정보', '염소 문 하나', '없음 (바로 결과)'],
            ['가장 좋은 전략', '바꾸기: 2/3', '어떤 전략이든 2/3'],
            ['2/3의 이유', '사회자가 준 **정보**', '3개 중 2개가 좋은 문이라서'],
            ['반복', '한 번으로 끝', '헬 바둑알을 만날 때까지 계속'],
          ] },
          { type: 'p', text: '몬티홀 문제에서 바꾸기가 유리한 건 사회자가 **답을 알고** 움직이기 때문이에요. 그의 선택에 자동차 위치에 대한 정보가 새어 나오고, 바꾸기는 그 정보를 쓰는 방법이에요. 3개의 문에는 그런 정보가 아예 없어요. 헬 문은 미리 정해져 있지 않고, 내가 문을 누른 다음에 서버가 세 문 중 하나를 똑같은 확률로 뽑아요. 내가 1번을 고르든, 지난 방과 같은 자리를 고르든, 오래 망설이든 헬이 내 문일 확률은 1/3이에요. **고르는 방법을 아무리 바꿔도 2/3는 움직이지 않아요.**' },
          { type: 'h3', text: '만약 3개의 문에 사회자가 있다면?' },
          { type: 'p', text: '재미있는 상상을 해 봐요. 헬 문을 미리 정해 두고, 사회자가 내가 고르지 않은 문 중 **퍼띵 바둑알 문을 하나** 열어 보여 준 다음 바꿀 기회를 준다면? 이번에는 **바꾸면 손해**예요. 그대로 있으면 2/3, 바꾸면 1/3로 통과해요.' },
          { type: 'p', text: '이유는 원래 몬티홀의 거울상이에요. 내가 처음에 퍼띵 문을 골랐다면(2/3) 나머지 두 문은 퍼띵 하나, 헬 하나라서 사회자는 퍼띵 문을 열 수밖에 없고, 남은 문은 헬이에요. 내가 헬 문을 골랐을 때(1/3)만 남은 문이 퍼띵이에요. 좋은 것이 하나일 때는 바꾸고, 좋은 것이 둘일 때는 버티는 거죠. 시뮬레이터의 "3개의 문 + 사회자" 탭에서 1,000판을 돌려 보면 바꾸기가 33% 근처에 모여요.' },
          { type: 'callout', tone: 'tip', title: '3개의 문에서 정말 할 수 있는 일', text: '확률을 바꾸는 방법은 없어요. 할 수 있는 건 판을 거듭하는 것뿐이고, 판이 쌓이면 최고 기록은 꾸준히 올라가요. 얼마나 올라가는지는 [운이 좋다는 건 무엇일까](/game-theory/what-is-luck)에서, 방마다의 확률은 [3개의 문 확률표](/game-theory/three-doors-odds)에서 볼 수 있어요.' },
          { type: 'figure', node: <TdChallenge en={false} line="사회자도, 요령도 없어요. 2/3를 몇 번 연속으로 뚫을 수 있을까요?" /> },
        ],
      },
    ],
    refs: [
      { title: 'Steve Selvin, "A Problem in Probability" (letter), The American Statistician 29(1):67, February 1975' },
      { title: 'Steve Selvin, "On the Monty Hall Problem" (letter), The American Statistician 29(3):134, August 1975' },
      { title: 'Marilyn vos Savant, "Ask Marilyn", Parade, 9 September 1990' },
      { title: 'John Tierney, "Behind Monty Hall’s Doors: Puzzle, Debate and Answer?", The New York Times, 21 July 1991', url: 'https://www.nytimes.com/1991/07/21/us/behind-monty-hall-s-doors-puzzle-debate-and-answer.html' },
      { title: 'Martin Gardner, "Mathematical Games" (the three prisoners problem), Scientific American, 1959' },
      { title: 'Walter T. Herbranson, Julia Schroeder, "Are birds smarter than mathematicians? Pigeons (Columba livia) perform optimally on a version of the Monty Hall Dilemma", Journal of Comparative Psychology 124(1):1–13, 2010' },
      { title: 'Jason Rosenhouse, The Monty Hall Problem: The Remarkable Story of Math’s Most Contentious Brain Teaser, Oxford University Press, 2009' },
    ],
  },
  en: {
    meta: {
      title: 'The Monty Hall problem — why switching wins 2/3 of the time, with a simulator you can run | Luck and probability',
      description: 'One car, two goats, and a host who opens a goat door: why switching wins two times in three. Three plain explanations, the Bayes calculation, a 1,000-game simulator, how the answer changes with the host’s rules, the Parade column and Monty Hall’s own experiment, and how it differs from our Three Doors game.',
      keywords: ['Monty Hall problem', 'Monty Hall problem explained', 'Monty Hall simulator', 'Monty Hall paradox', 'three doors probability puzzle', 'car and goats problem', 'should you switch doors', 'conditional probability example', 'Bayes theorem example'],
    },
    title: 'The Monty Hall problem: why switching wins 2/3 of the time',
    lead: 'Once the host opens a door, the two doors left are not fifty-fifty.',
    intro: [
      'There are three doors. Behind one is a car; behind the other two, goats. You pick a door. The host, who knows where the car is, opens one of the doors you did not pick to show a goat, then asks: "Do you want to switch to the other door?"',
      'The answer is **yes, switch**. Staying wins the car with probability 1/3; switching wins it with 2/3. It runs so hard against intuition that close to a thousand people signing with PhDs wrote in to say the answer was wrong. This article explains why it is 2/3 in three different ways, lets you play 1,000 games at once, and shows that a small change in the host’s rules changes the answer.',
      'Our [Three Doors](/three-doors) is also a pick-one-of-three game, and its pass rate is also 2/3. But the two 2/3s come from completely different places, and the end of the article sets them side by side.',
    ],
    summary: 'Why switching wins 2/3 once the host opens a goat door, explained three ways and checked with a 1,000-game simulator. How the host’s rules change the answer, the history, and how it differs from Three Doors.',
    sections: [
      {
        id: 'rules', title: 'First, the exact rules',
        lead: 'The answer depends entirely on how the host behaves. When people say "the Monty Hall problem", they mean these rules.',
        blocks: [
          { type: 'list', ordered: true, items: [
            'The car is placed behind one of the three doors at random.',
            'You pick a door.',
            'The host **knows** where the car is and **always** opens one of the other doors **that hides a goat**. If both hide goats, he picks either.',
            'The host **always** offers you the switch.',
          ] },
          { type: 'callout', tone: 'tip', title: 'The answer', text: 'Stay: **1/3**. Switch: **2/3**. Switching is twice as good.' },
          { type: 'p', text: 'Rules 3 and 4 carry all the weight. If the host opened a door without knowing, or offered the switch only when he felt like it, the answer would be different. That is the subject of "The host’s rules are everything" below.' },
        ],
      },
      {
        id: 'why', title: 'Why 2/3: three explanations',
        blocks: [
          { type: 'h3', text: '1. Your door stays at 1/3' },
          { type: 'p', text: 'When you pick, your door has the car with probability 1/3, and the car is **somewhere among** the other two with probability 2/3. Whatever is behind your door, the host can always open a goat door, and he does. So his opening a door **tells you nothing about your own door.** It stays at 1/3, and the 2/3 the other two doors shared now sits entirely on the one that is still closed.' },
          { type: 'figure', node: <MontyGroups en />, caption: 'The host only clears a goat out of the other two. The pair’s 2/3 ends up on the one door left.' },
          { type: 'h3', text: '2. Count every case' },
          { type: 'p', text: 'Say you picked door 1 (any door works the same). The car can be in three places, each with probability 1/3.' },
          { type: 'table', head: ['Car behind', 'Chance', 'Host opens', 'Stay', 'Switch'], rows: [
            ['Door 1 (yours)', '1/3', 'door 2 or 3', '🚗 car', '🐐 goat'],
            ['Door 2', '1/3', 'door 3 (he cannot open 2)', '🐐 goat', '🚗 car'],
            ['Door 3', '1/3', 'door 2 (he cannot open 3)', '🐐 goat', '🚗 car'],
          ], caption: 'Switching wins in two cases out of three. If your first pick was a goat (2/3), the host removes the other goat, so switching always lands on the car.' },
          { type: 'h3', text: '3. Imagine 100 doors' },
          { type: 'p', text: 'Now there are 100 doors and one car. You pick one; the host opens 98 of the other 99, all goats, and leaves one closed. Your door had a 1 in 100 chance from the start, and the one door the host went out of his way to leave closed carries the other 99 in 100. With three doors the same thing happens, just less visibly.' },
          { type: 'figure', node: <HundredDoors en />, caption: 'The host has to steer around the car while opening 98 doors, so the one he leaves is very likely the one he was avoiding.' },
          { type: 'h3', text: 'Bonus: the exact Bayes calculation' },
          { type: 'p', text: 'You picked door 1 and the host opened door 3. Before that, the car was behind each door with probability 1/3. The chance that the host **opens door 3** is 1/2 if the car is behind door 1 (he could open 2 or 3), 1 if it is behind door 2 (door 3 is his only option), and 0 if it is behind door 3.' },
          { type: 'p', text: 'Multiply: 1/3 × 1/2 = **1/6**, 1/3 × 1 = **1/3**, 1/3 × 0 = **0**. Divide by their total, 1/2, and the car is behind door 1 with probability 1/3 and **behind door 2 with probability 2/3**. The heart of it: the world where the host *had to* open door 3 is twice as likely, given what you saw, as the world where he merely *chose* to.' },
        ],
      },
      {
        id: 'simulator', title: 'Try it: a 1,000-game simulator',
        lead: 'If the arguments do not convince you, running it does. Monty Hall himself accepted the answer after playing 20 games at his dining table.',
        blocks: [
          { type: 'figure', node: <MontyHallSim en />, caption: '"+1,000 games" plays every game both ways, staying and switching, on the same doors, and keeps adding up. The tabs at the top change the host’s rules.' },
          { type: 'p', text: 'Over 1,000 games, switching usually lands between 63% and 70% (the exact answer is 66.7%, with a standard deviation of about 1.5 points). A handful of games by hand is mostly luck; it takes many games at once for the 2/3 to show clearly.' },
        ],
      },
      {
        id: 'host', title: 'The host’s rules are everything',
        lead: 'Same three doors, same car and goats, but depending on how the host behaves the answer can be 1/2, 1 or 0.',
        blocks: [
          { type: 'h3', text: 'A host who does not know: 1/2 either way' },
          { type: 'p', text: 'Suppose the host does not know where the car is either, opens one of the other doors at random, and it **happens** to be a goat. Now staying and switching are both 1/2. If your first pick was a goat (2/3), the host had a fifty-fifty chance of revealing the car, so the mere fact that he showed a goat makes your own door more likely. Your door (1/3) against the other (2/3 × 1/2 = 1/3): even. That is the "Host who does not know" tab in the simulator.' },
          { type: 'h3', text: 'A host with a favourite door: 2/3 on average, different case by case' },
          { type: 'p', text: 'Suppose the host always opens door 3 when he can. You picked door 1. If he opens **door 2**, he could not open door 3, which means the car is there: switching wins 100%. If he opens door 3, the car is equally likely behind door 1 or 2, so switching is 1/2. On average (2/3 × 1/2) + (1/3 × 1) = 2/3, and there is no case where switching hurts.' },
          { type: 'h3', text: 'A host who does as he pleases: switching can drop to 0' },
          { type: 'p', text: 'If the host can **choose each time** whether to open a door and offer a switch, everything changes. If he offers it only when you have picked the car, everyone who switches gets a goat. Martin Gardner pointed out that the problem is not well defined unless the rules say the host must always open an empty door and offer the switch, and the real Monty Hall said the same thing (see the history below).' },
          { type: 'callout', tone: 'note', title: 'In short', text: 'The Monty Hall problem is less about what is behind the doors than about what the host’s action tells you. The same scene carries different information depending on the rule that produced it. It grows from the same root as [signalling and cheap talk](/game-theory/signaling-cheap-talk).' },
        ],
      },
      {
        id: 'history', title: 'The puzzle mathematicians got wrong: a short history',
        blocks: [
          { type: 'list', items: [
            '**1959**: Martin Gardner presented the "three prisoners problem", which has the same structure, in his Scientific American column.',
            '**1975**: The statistician Steve Selvin sent two letters to The American Statistician. In February, "A Problem in Probability" posed the puzzle; in August, "On the Monty Hall Problem" called it by that name, after Monty Hall, host of the American game show "Let’s Make a Deal".',
            '**September 1990**: A reader sent the puzzle to Marilyn vos Savant’s "Ask Marilyn" column in Parade, and she answered "switch". According to The New York Times she received about 10,000 letters, most of them disagreeing, and close to 1,000 of the critical ones were signed by people with PhDs.',
            '**July 1991**: The New York Times reporter John Tierney played it with Monty Hall at Hall’s home in Beverly Hills. Ten games without switching: four cars. Ten games switching: eight cars. Hall agreed that her answer was right.',
          ] },
          { type: 'p', text: 'In the same article Hall then showed the twist. On the real show he was **under no obligation** to open a door and offer a switch, and usually he did not. He went on to win eight games in a row: when the contestant started on a wrong door, he opened it at once and handed over the goat; when the contestant started on the right one, he coaxed him into switching. His conclusion: if the host must always open a door and offer the switch, switch; if he gets to choose, beware.' },
          { type: 'p', text: 'Why does intuition fail so badly? Mostly because of the thought "two closed doors, so fifty-fifty". Treating the remaining possibilities as equally likely usually works, but not when you are looking at **a choice made by someone who knows more than you**. Add the feeling that switching away from the car would sting more than sticking with a goat, and people lean towards staying.' },
          { type: 'p', text: 'Curiously, in a 2010 study pigeons did better than people. Herbranson and Schroeder gave pigeons repeated choices with the same structure as the Monty Hall problem, and with training the birds came to switch almost every time. People trained the same way did not reach the best strategy even after long practice. Here, simply counting outcomes beat reasoning about them.' },
        ],
      },
      {
        id: 'vs-three-doors', title: 'How it differs from Three Doors',
        lead: 'Both have three doors and both produce a 2/3, but for completely different reasons.',
        blocks: [
          { type: 'table', head: ['', 'Monty Hall problem', 'Three Doors'], rows: [
            ['Good doors', '1 (the car)', '2 (lucky stones)'],
            ['Decided', 'Before the game starts', '**The moment you pick**, by the server'],
            ['Host', 'Yes, knows the answer and opens a door', 'None'],
            ['Information after you pick', 'One goat door', 'None (straight to the result)'],
            ['Best strategy', 'Switch: 2/3', 'Any strategy: 2/3'],
            ['Where the 2/3 comes from', 'The host’s **information**', 'Two of the three doors are good'],
            ['Repeats', 'One round', 'Until you meet the hell stone'],
          ] },
          { type: 'p', text: 'Switching pays in the Monty Hall problem because the host acts **knowing the answer**. Information about the car leaks out through his choice, and switching is how you use it. Three Doors has no such information at all. The hell door is not set in advance: after you press a door, the server draws one of the three with equal probability. Whether you always pick door 1, pick where the last hell stone was, or hesitate for a minute, the chance that the hell stone is behind your door is 1/3. **No way of choosing moves the 2/3.**' },
          { type: 'h3', text: 'What if Three Doors had a host?' },
          { type: 'p', text: 'Here is a fun thought experiment. Fix the hell door in advance, and let a host open one of the doors you did not pick **that hides a lucky stone**, then offer the switch. This time **switching hurts**: stay and you pass with 2/3, switch and you pass with 1/3.' },
          { type: 'p', text: 'It is Monty Hall in a mirror. If your first pick was a lucky door (2/3), the other two are one lucky and one hell, so the host must open the lucky one and the door left is hell. Only when you first picked hell (1/3) is the remaining door lucky. With one good door, switch; with two good doors, stay. Run 1,000 games on the "Three Doors + a host" tab and switching settles around 33%.' },
          { type: 'callout', tone: 'tip', title: 'What you can actually do in Three Doors', text: 'Nothing changes the odds. What you can do is play more runs, and the more you play, the higher your best record climbs. How much is worked out in [What does it mean to be lucky?](/game-theory/what-is-luck), and the odds for every room are in [the Three Doors odds table](/game-theory/three-doors-odds).' },
          { type: 'figure', node: <TdChallenge en line="No host, no trick. How many times in a row can you beat 2/3?" /> },
        ],
      },
    ],
    refs: [
      { title: 'Steve Selvin, "A Problem in Probability" (letter), The American Statistician 29(1):67, February 1975' },
      { title: 'Steve Selvin, "On the Monty Hall Problem" (letter), The American Statistician 29(3):134, August 1975' },
      { title: 'Marilyn vos Savant, "Ask Marilyn", Parade, 9 September 1990' },
      { title: 'John Tierney, "Behind Monty Hall’s Doors: Puzzle, Debate and Answer?", The New York Times, 21 July 1991', url: 'https://www.nytimes.com/1991/07/21/us/behind-monty-hall-s-doors-puzzle-debate-and-answer.html' },
      { title: 'Martin Gardner, "Mathematical Games" (the three prisoners problem), Scientific American, 1959' },
      { title: 'Walter T. Herbranson, Julia Schroeder, "Are birds smarter than mathematicians? Pigeons (Columba livia) perform optimally on a version of the Monty Hall Dilemma", Journal of Comparative Psychology 124(1):1–13, 2010' },
      { title: 'Jason Rosenhouse, The Monty Hall Problem: The Remarkable Story of Math’s Most Contentious Brain Teaser, Oxford University Press, 2009' },
    ],
  },
};

export default article;
