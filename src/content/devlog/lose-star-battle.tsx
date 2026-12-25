// 왜 질까: 스타배틀. Records: every stone replayed with the count of squares still open in its row, column and region.
import type { DevlogArticle } from './types';
import MistakeBoard from '@/components/devlog/MistakeBoard';
import { PairedBars } from '@/components/devlog/figures';
import { starFar, starGuess } from './data/losing-boards';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

const guess = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: { kind: 'grid', data: starGuess }, idx: 0, hl: { cells: [[3, 3], [4, 3], [4, 4]] }, caption: ko ? '빈 판이에요. D4·D5·E5 세 칸짜리 구역이 작아서 눈에 띄어요. 하나 놓아 볼까요?' : 'An empty board. The small region D4, D5, E5 stands out. Just try one?' },
      { label: ko ? '흔한 실수' : 'The mistake', tone: 'bad', spec: { kind: 'grid', data: starGuess }, idx: 1, hl: { move: [[3, 3]], cells: [[2, 3], [2, 4], [3, 4]] }, caption: ko ? 'D4에 놓는 순간 옆 구역 D3·E3·E4가 전부 ✕예요. 그 구역에는 이제 돌을 놓을 수 없어요.' : 'A stone on D4 crosses out all of the next region: D3, E3 and E4. That region can no longer have a stone.' },
      { label: ko ? '이렇게' : 'Better', tone: 'good', spec: { kind: 'grid', data: starGuess }, idx: 2, hl: { cells: [[0, 2], [0, 3]] }, caption: ko ? '두 칸짜리 구역 C1·D1부터. 둘 중 어디든 1행이고 C2·D2에 닿아요. 돌 없이 ✕ 여섯 개가 확정돼요.' : 'Start from the two-square region C1–D1. Either way it takes row 1 and touches C2 and D2: six sure crosses, no stone yet.' },
    ]} />
  );
};
const far = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '찍은 돌' : 'The guess', spec: { kind: 'grid', data: starFar }, idx: 0, hl: { move: [[2, 3]] }, caption: ko ? '세 칸 구역에서 D3을 골랐어요. 부딪치는 돌도, 빈 구역도 없어요. 맞는 것 같죠?' : 'D3 was picked from a three-square region. No clash, no empty region. Looks right, doesn\'t it?' },
      { label: ko ? '네 개 뒤' : 'Four stones on', tone: 'bad', spec: { kind: 'grid', data: starFar }, idx: 1, hl: { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]] }, caption: ko ? '그 뒤 C1, E5, F2, B4는 모두 규칙대로 놓았어요. 서로 닿는 돌은 없는데 A열에 돌을 놓을 칸이 사라졌어요.' : 'C1, E5, F2 and B4 all followed by rule. No two stones touch, but column A has no square left.' },
      { label: ko ? '정답' : 'The answer', tone: 'good', spec: { kind: 'grid', data: starFar }, idx: 2, hl: { move: [[2, 4]] }, caption: ko ? '그 구역의 답은 바로 옆 칸 E3이었어요. 고칠 돌은 마지막 돌이 아니라 첫 번째 돌이에요.' : 'That region\'s answer was E3, one square over. The stone to fix is the first one, not the last.' },
    ]} />
  );
};
const drag = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '확실한 ✕' : 'Sure crosses', tone: 'good', spec: { kind: 'grid', data: starGuess }, idx: 2, hl: { cells: [[1, 2], [1, 3]] }, caption: ko ? '2행에서 확실한 ✕는 C2와 D2, 두 칸이에요.' : 'In row 2 only two crosses are certain: C2 and D2.' },
      { label: ko ? '더 끌었어요' : 'Dragged on', tone: 'bad', spec: { kind: 'grid', data: starGuess }, idx: 3, hl: { move: [[1, 0]], cells: [[1, 1]] }, caption: ko ? '손가락이 두 칸 더 갔어요. A2는 진짜 자리였는데 ✕ 밑에 묻혀서 다시 안 보게 돼요.' : 'The finger went two squares further. A2 was a true square; under a ✕, nobody looks at it again.' },
    ]} />
  );
};
const chart = (loc: Loc) => {
  const ko = loc === 'ko';
  return <PairedBars title={ko ? '놓은 돌이 맞았던 비율 — 그때 구역에 남은 자리 수별' : 'Stones that were right, by squares left in the region'} bins={ko ? ['자리가 하나', '둘', '셋~넷', '다섯 이상'] : ['Only one spot', 'Two', 'Three or four', 'Five or more']}
    a={[98, 60, 61, 48]} b={[94, 50, 39, 27]} labels={ko ? ['푼 판', '못 푼 판'] : ['Solved', 'Not solved']}
    note={ko ? '"자리가 하나"는 행·열·구역 중 어디서든 그 칸만 남은 경우예요. 양쪽 기록이 모두 있는 사람끼리 비교했어요.' : '"Only one spot" means the last open square of its row, column or region. The same people are on both sides.'} />;
};

const article: DevlogArticle = {
  slug: 'lose-star-battle', category: 'losing', games: ['starbattle'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '스타배틀 막히는 이유 — 자리가 둘이면 아직 놓을 때가 아니에요 | PUZZLTHINK',
      description: '스타배틀을 풀다 왜 꼬일까요? 플레이 기록을 보니 마지막 남은 자리에 놓은 돌은 98% 맞고, 자리가 남았을 때 찍은 돌은 절반쯤만 맞았어요. 흔한 실수 세 가지를 판 그림과 체크리스트로 정리했어요.',
      keywords: ['스타배틀 푸는 법', '스타배틀 공략', '스타배틀 막힐 때', '스타배틀 팁', '별 배치 퍼즐', '스타 배틀 퍼즐', '스타배틀 실수'],
    },
    title: '스타배틀, 자리가 둘이면 아직 놓을 때가 아니에요',
    lead: '이 게임은 돌을 놓는 게임이 아니라 ✕를 놓는 게임이에요.',
    intro: [
      '스타배틀은 행, 열, 구역마다 돌을 하나씩, 서로 닿지 않게 놓는 퍼즐이에요. 규칙이 한 줄이라 금방 시작할 수 있고, 그래서 금방 꼬이기도 해요.',
      '돌을 놓을 때마다 그 구역에 **자리가 몇 개 남아 있었는지** 세어 봤어요. 푼 판과 못 푼 판의 차이는 거의 여기서 갈렸어요.',
    ],
    summary: '마지막 남은 자리는 98% 맞아요. 못 푼 판은 자리가 여럿일 때 돌부터 놓았고, 틀려도 티가 안 났어요.',
    sections: [
      waySection('ko', 1, {
        id: 'too-soon', title: '자리가 좁혀지기 전에 돌을 놓아요', lead: '둘 중 하나를 고르면 정말로 반반이에요.',
        text: ['돌을 놓으면 나아간 느낌이 들어요. ✕가 우수수 생기니까요. 하지만 틀린 돌이 만든 ✕는 전부 틀린 정보예요.'],
        basis: [['rec', '푼 판에서는 돌 열 개 중 여덟 개가 자리가 하나로 좁혀진 뒤에 놓였어요. 못 푼 새 맵에서는 열 개 중 네 개뿐이었어요. 그리고 못 푼 판의 틀린 돌은 절반 넘게(57%) **첫 번째나 두 번째 돌**이었어요.']],
        chart: chart('ko'),
        figure: guess('ko'),
        why: ['작은 구역은 "여기부터"라는 신호로 보여요. 맞는 말이에요. 다만 작은 구역에서 먼저 얻을 건 돌이 아니라 **✕**예요.'],
        instead: ['구역의 남은 칸이 모두 한 행이나 한 열에 있으면, 그 줄의 다른 칸을 ✕로 지워요.', '남은 칸 전부에 닿는 바깥 칸도 ✕예요.', '돌은 행·열·구역 중 하나라도 자리가 하나로 줄었을 때 놓아요.'],
      }),
      waySection('ko', 2, {
        id: 'no-clash', title: '안 부딪치니까 맞다고 믿어요', lead: '틀린 돌은 대부분 아무와도 부딪치지 않아요.',
        text: ['규칙을 어긴 돌은 바로 보여요. 그래서 안 어긋난 돌은 맞는 돌처럼 느껴져요.'],
        basis: [['rec', '틀린 돌 중 놓자마자 다른 돌과 부딪친 건 열에 하나꼴(7~12%)이었어요. 못 푼 새 맵의 38%에는 끝까지 틀린 돌이 남아 있었는데, 눈에 보이게 부딪친 판은 9%뿐이었어요.']],
        figure: far('ko'),
        caption: '돌끼리는 멀쩡한데 A열이 비었어요. 돌이 아니라 빈 줄을 봐야 보이는 실수예요.',
        why: ['눈은 놓은 돌을 따라가요. 그런데 이 퍼즐의 모순은 돌이 있는 곳이 아니라 **돌이 없는 줄**에서 먼저 생겨요.'],
        instead: ['돌을 놓을 때마다 새로 생긴 ✕ 때문에 자리가 0이 된 행·열·구역이 없는지 훑어요.', '빈 줄이 나오면 마지막 돌이 아니라 **좁혀지지 않았을 때 놓은 돌**부터 의심해요.', '찍어야 한다면 그 돌을 기억해 둬요.'],
      }),
      waySection('ko', 3, {
        id: 'drag-cross', title: '✕를 끌다가 답을 지워요', lead: '돌만 틀리는 게 아니에요. ✕도 틀려요.',
        text: ['✕는 끌어서 한 번에 여러 개를 그을 수 있어요. 빠른 만큼 한두 칸 더 가기도 쉬워요.'],
        basis: [['rec', '못 푼 판의 셋 중 하나쯤에는 돌이 들어갈 칸에 ✕가 있었어요. 그중 절반 넘게가 끌어서 그은 ✕였어요.']],
        figure: drag('ko'),
        why: ['✕를 친 칸은 다시 안 보게 돼요. 그래서 틀린 ✕는 틀린 돌보다 늦게 발견돼요.'],
        instead: ['끌기는 돌 하나가 지운 줄처럼 이유가 분명한 곳에만 써요.', '끌고 나면 양쪽 끝 칸만 다시 확인해요.', '자리가 0인 구역이 나왔는데 돌은 다 맞아 보이면, 그 구역의 ✕를 하나씩 이유를 대 봐요.'],
      }),
      checklist('ko', {
        items: ['이 돌, 행·열·구역 중 어디서 마지막 자리인가?', '돌 말고 ✕로 먼저 얻을 게 없나?', '방금 돌 때문에 자리가 0이 된 줄은 없나?', '끌어서 그은 ✕의 끝 칸은 맞나?', '꼬였다면, 좁혀지기 전에 놓은 돌이 어느 거지?'],
        limits: '못 푼 판 중에는 시간제한에 걸린 기록 도전도 있어요. 실수가 아니라 시간이 모자랐던 판까지 섞여 있다는 뜻이라, 새 맵과 기록 도전을 나눠서 셌어요.',
        links: [{ href: '/star-battle', label: '스타배틀 풀기' }, { href: '/star-battle/guide', label: '스타배틀 공략', sub: '구역을 줄이는 기술' }, { href: '/devlog/ranker-goguma', label: '고구마말랭이님의 공략법', sub: '쉬운 규칙은 보자마자, 생각은 세기에' }],
      }),
    ],
    sources: losingSources('ko', [
      '10×10 판의 저장된 수순을 다시 놓고, 돌마다 행·열·구역에 남은 자리를 세었어요. 칸을 여러 번 눌러 표시를 바꾼 건 한 번으로 봤어요.',
      '그림의 6×6 판은 답이 하나뿐인 연습판이에요.',
    ]),
  },
  en: {
    meta: {
      title: "Why you get stuck in Star Battle: two spots left means don't place yet | PUZZLTHINK",
      description: 'Why do Star Battle boards fall apart? In our records, stones on the last open square were right 98% of the time; stones placed earlier, about half. Three common mistakes on real boards, with a checklist.',
      keywords: ['Star Battle tips', 'Star Battle strategy', 'how to solve Star Battle', 'Star Battle stuck', 'Star Battle puzzle mistakes', 'star placement puzzle'],
    },
    title: "Star Battle: two spots left means don't place yet",
    lead: 'This is less a game of placing stones than of placing crosses.',
    intro: [
      'Star Battle wants one stone in every row, column and region, none touching. The rule fits in one line, so it is quick to start and quick to tangle.',
      'For every stone we counted **how many squares its region still had open**. That is where solved and unsolved boards part.',
    ],
    summary: 'The last open square is right 98% of the time. Unsolved boards placed stones earlier, and the errors stayed quiet.',
    sections: [
      waySection('en', 1, {
        id: 'too-soon', title: 'Placing before the spots narrow', lead: 'Choosing one of two really is a coin toss.',
        text: ['A stone feels like progress because crosses spread out from it. But every ✕ made by a wrong stone is wrong information.'],
        basis: [['rec', 'On solved boards eight stones in ten went down after the choice had narrowed to one. On unsolved new maps only four in ten did. And over half (57%) of the wrong stones on unsolved boards were the **first or second stone**.']],
        chart: chart('en'),
        figure: guess('en'),
        why: ['A small region looks like a sign saying "start here", and it is. But what it gives first is **crosses**, not a stone.'],
        instead: ['If a region\'s open squares all lie in one row or column, cross out the rest of that line.', 'Outside squares that touch every open square of the region are ✕ too.', 'Place a stone when a row, column or region is down to a single square.'],
      }),
      waySection('en', 2, {
        id: 'no-clash', title: 'No clash, so it must be right', lead: 'Most wrong stones clash with nothing.',
        text: ['A stone that breaks a rule is seen at once. So one that doesn\'t feels correct.'],
        basis: [['rec', 'Only about one wrong stone in ten (7–12%) clashed with another when placed. Of unsolved new maps, 38% still held a wrong stone at the end, but just 9% showed a visible clash.']],
        figure: far('en'),
        caption: 'The stones look fine; column A is empty. You see this mistake by looking at lines without stones.',
        why: ['Your eyes follow the stones. In this puzzle the contradiction shows up first in **the line that has none**.'],
        instead: ['After each stone, scan for a row, column or region that the new crosses left with no square.', 'If you find one, suspect **the stone you placed before it had narrowed**, not the last one.', 'If you must guess, remember which stone it was.'],
      }),
      waySection('en', 3, {
        id: 'drag-cross', title: 'Dragging a cross over the answer', lead: 'Stones aren\'t the only thing you get wrong.',
        text: ['You can drag to cross out several squares at once. It is fast, and it is easy to go a square or two too far.'],
        basis: [['rec', 'On about a third of unsolved boards, a square that needed a stone had a ✕ on it. More than half of those crosses were made by dragging.']],
        figure: drag('en'),
        why: ['Nobody looks at a crossed square again. That is why a wrong ✕ is found later than a wrong stone.'],
        instead: ['Drag only where the reason is plain, such as the line a stone has just closed.', 'After a drag, check the two end squares.', 'A region has no square left but every stone looks right? Give a reason for each ✕ in it.'],
      }),
      checklist('en', {
        items: ['Is this the last square of a row, a column or a region?', 'Could I get crosses first instead?', 'Did that stone leave some line with no square?', 'Are the ends of my dragged crosses right?', 'If it is tangled, which stone went down too early?'],
        limits: 'Some unsolved boards are record attempts that ran out of time rather than going wrong, so new maps and record attempts were counted separately.',
        links: [{ href: '/star-battle', label: 'Play Star Battle' }, { href: '/star-battle/guide', label: 'Star Battle guide', sub: 'Ways to shrink a region' }, { href: '/devlog/ranker-goguma', label: "고구마말랭이's playbook", sub: 'Simple rules on sight, thinking for counts' }],
      }),
    ],
    sources: losingSources('en', [
      'Saved solves on 10×10 boards were replayed, counting the open squares of the row, column and region for each stone. Tapping a square several times to change its mark counts once.',
      'The 6×6 board is a practice board with one solution.',
    ]),
  },
};
export default article;
