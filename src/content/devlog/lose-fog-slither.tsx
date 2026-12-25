// 왜 질까: 안개 슬리더. The best-documented game of the series: the server judges every settled side, so right and wrong are exact.
import type { DevlogArticle } from './types';
import MistakeBoard from '@/components/devlog/MistakeBoard';
import { Bars } from '@/components/devlog/figures';
import { fogFork, fogLast } from './data/losing-boards';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

const last = (f: { on: { moves: readonly unknown[] } }) => f.on.moves.length - 1;
const fork = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: { kind: 'fog', data: fogFork.on }, idx: last(fogFork), hl: { dots: [fogFork.dot], labels: [{ edge: fogFork.good, text: 'A', tone: 'q' }, { edge: fogFork.bad, text: 'B', tone: 'q' }] }, caption: ko ? 'C3 왼쪽 위에서 선이 멈췄어요. 아래(A)도 왼쪽(B)도 열려 있어요. 여기서 고르면 반반의 도박이에요.' : 'The line stops at the top left of C3. Down (A) and left (B) are both open. Choosing now is a gamble.' },
      { label: ko ? '다른 곳 보기' : 'Look elsewhere', tone: 'good', spec: { kind: 'fog', data: fogFork.next }, idx: last(fogFork) + 1, hl: { moveEdges: [fogFork.safe], cells: [[3, 1], [3, 2]] }, caption: ko ? '아래 C4의 2는 위가 ✕, 오른쪽은 0의 변이에요. 그래서 왼쪽 변은 확실한 선. 걸었더니 B4의 안개가 걷히고 1이 나왔어요.' : 'Below, the 2 on C4 has a ✕ on top and a 0 on its right, so its left side is certain. Settling it lifts the fog from B4: a 1.' },
      { label: ko ? '갈림길 풀림' : 'Fork solved', tone: 'good', spec: { kind: 'fog', data: fogFork.next }, idx: last(fogFork) + 1, hl: { cells: [[3, 1]], moveEdges: [fogFork.good], edges: [fogFork.safe] }, caption: ko ? 'B4의 1은 이미 찼어요. 그 선이 이어질 곳은 위쪽뿐이라 A가 답이 돼요. 등불은 하나도 안 썼어요.' : 'The 1 on B4 is already full, so that line can only run up: A is the answer. Not one lamp spent.' },
    ]} />
  );
};
const lamp = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '마지막 등불' : 'Last lamp', spec: { kind: 'fog', data: fogLast.on }, idx: last(fogLast), hl: { dots: [fogLast.dot], labels: [{ edge: fogLast.good, text: 'A', tone: 'q' }, { edge: fogLast.bad, text: 'B', tone: 'q' }] }, caption: ko ? '등불이 하나 남았다고 해 봐요. D3 왼쪽 위에서 선이 멈췄고 왼쪽(A)과 아래(B)가 열려 있어요. 틀리면 끝이에요.' : 'Say one lamp is left. The line stops at the top left of D3, with left (A) and down (B) open. Wrong means over.' },
      { label: ko ? '10초만 더' : 'Ten seconds more', tone: 'good', spec: { kind: 'fog', data: fogLast.next }, idx: last(fogLast) + 1, hl: { moveEdges: [fogLast.safe], cells: [[2, 3]] }, caption: ko ? '바로 옆, E2의 2 아래를 지나온 선은 D3의 오른쪽으로 내려갈 수밖에 없어요. 걸면 D3의 1이 보여요.' : 'Right beside it, the line under the 2 on E2 can only turn down the right side of D3. Settle it and D3 shows a 1.' },
      { label: ko ? '답이 나옴' : 'The answer', tone: 'good', spec: { kind: 'fog', data: fogLast.next }, idx: last(fogLast) + 1, hl: { cells: [[2, 3]], edges: [fogLast.safe], moveEdges: [fogLast.good] }, caption: ko ? 'D3의 1은 오른쪽 변으로 찼으니 왼쪽 변(B)은 ✕. 선은 A로 가요. 찍을 필요가 없는 자리였어요.' : 'That right side fills the 1 on D3, so its left side (B) is a ✕ and the line goes A. There was nothing to guess.' },
    ]} />
  );
};
const lamps = (loc: Loc) => (
  <Bars title={loc === 'ko' ? '100번 확정할 때 틀린 횟수 (같은 사람들)' : 'Wrong settles per 100 (the same people)'} unit=""
    items={loc === 'ko' ? [{ label: '등불 3개일 때', value: 2.2 }, { label: '등불 2개일 때', value: 3.6 }, { label: '등불 1개일 때', value: 4.5 }] : [{ label: 'Three lamps left', value: 2.2 }, { label: 'Two lamps left', value: 3.6 }, { label: 'One lamp left', value: 4.5 }]}
    note={loc === 'ko' ? '세 단계의 기록이 모두 충분한 사람만 비교했어요. 뒤로 갈수록 판이 어려워지는 몫도 섞여 있을 수 있어요.' : 'Only people with enough moves at every stage. Part of the rise may be the board getting harder later on.'} />
);

const article: DevlogArticle = {
  slug: 'lose-fog-slither', category: 'losing', games: ['fogSlither'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '안개 슬리더 등불 꺼지는 이유 — 확실한 곳은 거의 늘 남아 있었어요 | PUZZLTHINK',
      description: '안개 슬리더에서 등불은 언제 꺼질까요? 확정한 변을 모두 살펴보니 실수의 98%에서 다른 곳에 확실한 변이 남아 있었어요. 갈림길을 피하는 법과 마지막 등불을 지키는 법을 판 그림으로 설명해요.',
      keywords: ['안개 슬리더', '안개 슬리더 공략', '안개 슬리더 등불', '안개 슬리더 팁', '안개 슬리더 푸는 법', '슬리더링크 안개', '안개 슬리더 실수'],
    },
    title: '안개 슬리더, 등불이 꺼질 때 확실한 곳은 따로 있었어요',
    lead: '틀린 순간의 98%, 판 어딘가에는 정답이 정해진 변이 있었어요.',
    intro: [
      '안개 슬리더는 확정할 때마다 서버가 맞았는지 바로 알려 줘요. 덕분에 사람들이 **정확히 어느 순간에** 등불을 잃는지 볼 수 있어요. 이 시리즈에서 기록이 가장 또렷한 게임이에요.',
      '실수는 판 전체에 고르게 퍼져 있지 않았어요. 한 가지 모양의 자리와, 한 가지 순간에 몰려 있었어요.',
    ],
    summary: '틀린 확정의 절반은 두 갈래 길에서 나와요. 그때마다 거의 항상 다른 곳에 확실한 변이 있었어요.',
    sections: [
      waySection('ko', 1, {
        id: 'fog-fork', title: '안개 앞 갈림길에서 골라요', lead: '선을 끝까지 따라가고 싶은 마음이 등불을 꺼요.',
        text: ['선 끝에서 갈 길이 둘인데, 그걸 정해 줄 숫자는 안개 속에 있어요. 정보가 없으니 아무리 오래 봐도 답이 안 나와요. 그런데도 고르게 돼요.'],
        basis: [
          ['rec', '길이 하나인 선 끝은 99.7% 맞았는데 둘이면 90.8%였어요. 그럴듯해 보이지만, 틀린 확정의 **약 절반**이 이 두 갈래 길 하나에서 나왔어요.'],
          ['rec', '틀린 순간의 98%에서 판의 다른 곳에는 정답이 정해진 변이 있었고, 80%에서는 그중 하나가 **안개까지 걷어 주는** 변이었어요.'],
        ],
        figure: fork('ko'),
        caption: '세 탭을 차례로 보세요. 갈림길을 푼 건 갈림길이 아니라 아래쪽의 확실한 변이에요.',
        why: ['방금 이은 선 끝에 눈이 가 있으니까요. 확실한 변은 대개 멀리 있고, 거기로 눈을 옮기는 건 흐름이 끊기는 일처럼 느껴져요.'],
        instead: ['선 끝의 길이 둘이고 옆 칸이 안개면, 그 자리는 **지금 풀 문제가 아니에요**. 손을 떼요.', '보이는 숫자를 한 바퀴 돌며 꽉 찼거나 남은 변이 딱 맞는 칸을 찾아요.', '확실한 변이 여러 개면 갈림길 옆 안개를 걷는 변부터 걸어요.'],
      }),
      waySection('ko', 2, {
        id: 'last-lamp', title: '등불을 잃고 바로 또 잃어요', lead: '마지막 등불이 가장 오래 버텨야 하는데, 가장 빨리 꺼져요.',
        text: ['등불이 줄면 더 조심할 것 같죠. 기록은 반대예요. 같은 사람들이 등불이 줄수록 **더 자주** 틀렸어요.'],
        basis: [['rec', '진 판에서 세 번째 등불은 절반 가까이가 두 번째를 잃고 **10초 안에** 꺼졌어요. 반면 끝까지 푼 판에서는 두 실수 사이가 보통 38초였어요. 한 번도 안 틀리고 푼 판은 셋 중 하나가 안 돼요. 실수는 해도 돼요. 이어서 하지만 않으면요.']],
        chart: lamps('ko'),
        figure: lamp('ko'),
        why: ['실수한 뒤 사람들은 평소보다 조금 느려지기는 해요. 그래도 열에 일곱은 3초 안에 다음 변을 확정했어요. 방금 틀린 **같은 자리 근처**를 이어서 보고 있으니, 모르는 게 그대로인 채로 한 번 더 고르는 셈이에요(이 이유는 저희 짐작이에요).'],
        instead: ['등불이 꺼지면 그 근처에서 손을 떼고, 판의 반대쪽에서 확실한 변을 하나 찾아요.', '틀린 변은 맞는 쪽으로 정해지고 새 숫자도 보여요. 그 정보부터 읽어요.', '마지막 등불에서는 "왜 확실한지" 한마디로 말할 수 있는 변만 걸어요.'],
      }),
      checklist('ko', {
        items: ['이 변이 확실한 이유를 숫자 하나로 말할 수 있나?', '갈 길이 둘이면, 정해 줄 숫자가 안개 속에 있지 않나?', '판의 다른 곳에서 꽉 찬 숫자를 찾아봤나?', '방금 등불을 잃었다면, 지금 보는 곳이 그 옆은 아닌가?', '이 변을 걸면 어느 안개가 걷히지?'],
        limits: '"정답이 정해진 변"은 저희 프로그램이 아는 기본 규칙과 그 연결로 판정했어요. 더 깊은 수읽기로는 풀 수 있던 갈림길도 있을 거예요. 등불이 줄수록 더 틀리는 이유가 마음 때문인지 판이 어려워져서인지도 기록만으로는 나눌 수 없어요.',
        links: [{ href: '/fog-slither', label: '안개 슬리더 하기' }, { href: '/fog-slither/guide', label: '안개 슬리더 공략', sub: '안개 걷는 순서, 등불 아끼기' }, { href: '/devlog/ranker-dd', label: 'DD님의 공략법', sub: '5초 넘게 고민되면 다른 곳으로' }],
      }),
    ],
    sources: losingSources('ko', [
      '8×8 맵의 수순을 다시 놓고, 확정하는 순간 보이던 숫자만으로 그 변이 정해지는지 확인했어요.',
      '그림의 5×5 판은 답이 하나뿐인 연습판이에요. "확실한 변"과 걷히는 칸은 게임과 같은 규칙으로 확인했어요.',
    ]),
  },
  en: {
    meta: {
      title: 'Why your lamps go out in Fog Slither: a certain side was almost always open | PUZZLTHINK',
      description: 'When do lamps go out in Fog Slither? At 98% of mistakes, a side with a certain answer was open elsewhere on the board. How to leave forks alone and protect your last lamp, shown on boards.',
      keywords: ['Fog Slither', 'Fog Slither tips', 'Fog Slither strategy', 'Slitherlink with fog', 'Fog Slither lamps', 'how to play Fog Slither'],
    },
    title: 'Fog Slither: when your lamp went out, a sure side was elsewhere',
    lead: 'At 98% of mistakes, some side on the board already had a certain answer.',
    intro: [
      'In Fog Slither the server tells you at once whether a settled side is right. That lets us see **the exact moment** people lose a lamp. No game in this series has clearer records.',
      'The mistakes are not spread evenly. They gather at one kind of spot, and at one kind of moment.',
    ],
    summary: 'Half of all wrong settles come from two-way forks, and almost every time a certain side was open elsewhere.',
    sections: [
      waySection('en', 1, {
        id: 'fog-fork', title: 'Choosing at a fork in the fog', lead: 'The urge to follow the line to its end puts lamps out.',
        text: ['A line end has two ways on, and the number that would decide it is under the fog. No amount of staring helps, because the information isn\'t there. People choose anyway.'],
        basis: [
          ['rec', 'Line ends with one way on were 99.7% right; with two, 90.8%. That sounds fine, but **about half** of all wrong settles came from these two-way forks alone.'],
          ['rec', 'At 98% of mistakes a side with a certain answer was open elsewhere, and at 80% one of those would also have **lifted some fog**.'],
        ],
        figure: fork('en'),
        caption: 'Read the three tabs in order. What solved the fork was a certain side below it, not the fork itself.',
        why: ['Your eyes are on the end you just drew. The certain side is usually far away, and going there feels like breaking your flow.'],
        instead: ['Two ways on and fog beside them: this is **not a problem to solve now**. Let go of it.', 'Tour the visible numbers for one that is full, or whose open sides exactly match what it still needs.', 'With several certain sides, take the one that lifts fog beside the fork first.'],
      }),
      waySection('en', 2, {
        id: 'last-lamp', title: 'Losing the next lamp right away', lead: 'The last lamp has to last longest, and goes out fastest.',
        text: ['You would think fewer lamps means more care. The records say the opposite: the same people were wrong **more often** as their lamps ran down.'],
        basis: [['rec', 'On lost boards, nearly half of the third lamps went out **within ten seconds** of the second. On solved boards the two mistakes were typically 38 seconds apart. Fewer than one solved board in three was free of mistakes. Mistakes are fine, as long as they don\'t come in a row.']],
        chart: lamps('en'),
        figure: lamp('en'),
        why: ['After a mistake people do slow down a little. Even so, seven in ten settle the next side within three seconds. You are still looking at **the same area**, so you choose again with the same thing unknown (this reason is our own guess).'],
        instead: ['When a lamp goes out, leave that area and find one certain side across the board.', 'The wrong side is set right for you and may show a new number. Read that first.', 'On the last lamp, settle only sides whose reason you can say in one sentence.'],
      }),
      checklist('en', {
        items: ['Can I name the number that makes this side certain?', 'With two ways on, is the deciding number under fog?', 'Have I looked for full numbers elsewhere?', 'If I just lost a lamp, am I still looking right beside it?', 'Which fog will this side lift?'],
        limits: "\"Certain\" means decided by the basic rules our program knows, alone or chained. Deeper reading could have solved some of those forks. And the records can't separate nerves from boards getting harder as lamps run down.",
        links: [{ href: '/fog-slither', label: 'Play Fog Slither' }, { href: '/fog-slither/guide', label: 'Fog Slither guide', sub: 'Clearing order, saving lamps' }, { href: '/devlog/ranker-dd', label: "DD's playbook", sub: 'Over 5 seconds? Look elsewhere' }],
      }),
    ],
    sources: losingSources('en', [
      'Solves on 8×8 maps were replayed; at each settle we checked whether the numbers visible at that moment already decided the side.',
      "The 5×5 boards are practice boards with one solution. The certain sides and the cells they uncover were checked with the game's own rules.",
    ]),
  },
};
export default article;
