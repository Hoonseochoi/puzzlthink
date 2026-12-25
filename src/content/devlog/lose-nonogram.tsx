// 왜 질까: 노노그램. Records: every mark replayed against what its row and column numbers already decided at that moment.
import type { DevlogArticle } from './types';
import MistakeBoard from '@/components/devlog/MistakeBoard';
import { PairedBars } from '@/components/devlog/figures';
import { nono } from './data/losing-boards';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

const G: [number, number][] = [[1, 6], [2, 6], [3, 6]];
const guess = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: { kind: 'grid', data: nono }, idx: 0, hl: { labels: [{ cell: [3, 5], text: '?', tone: 'q' }] }, caption: ko ? '4행의 숫자는 2 1 1 2예요. 양 끝의 2는 자리가 보이는데, 가운데 1 두 개는 어디일까요? F4쯤?' : 'Row 4 reads 2 1 1 2. You can see where the 2s go, but the two 1s in the middle? F4, perhaps?' },
      { label: ko ? '짐작' : 'The guess', tone: 'bad', spec: { kind: 'grid', data: nono }, idx: 1, hl: { move: [[3, 5]], cells: G }, caption: ko ? 'F4를 칠하면 G4는 ✕가 되고, G열의 첫 숫자 3이 두 칸에서 끊겨요. 그걸 못 보고 다른 줄을 따라가면 이렇게 28칸을 더 표시하게 돼요.' : 'With F4 filled, G4 becomes ✕ and the 3 at the top of column G is cut off at two. Miss that, follow the other lines, and you add these 28 marks.' },
      { label: ko ? '이렇게' : 'Better', tone: 'good', spec: { kind: 'grid', data: nono }, idx: 4, hl: { move: [[3, 3], [3, 6]], cells: [[3, 4], [3, 5]] }, caption: ko ? 'G열의 3은 G2에서 시작하니 G4까지 칠해요. D열의 3도 마찬가지로 D4까지. 이걸로 4행의 1 두 개가 정해지고 F4는 저절로 ✕예요.' : 'The 3 in column G starts at G2, so it runs to G4. The 3 in column D runs to D4 the same way. Those are the two 1s of row 4, so F4 is a ✕.' },
    ]} />
  );
};
const extra = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: { kind: 'grid', data: nono }, idx: 0, hl: { cells: [[2, 0], [2, 1], [2, 2], [2, 3]] }, caption: ko ? '3행의 숫자는 4 4. 왼쪽 네 칸이 이미 다 찼어요.' : 'Row 3 reads 4 4. The four squares on the left are already filled.' },
      { label: ko ? '흔한 실수' : 'The mistake', tone: 'bad', spec: { kind: 'grid', data: nono }, idx: 2, hl: { move: [[2, 4]] }, caption: ko ? '칠하던 손이 E3까지 갔어요. 묶음이 다섯 칸이 됐고, E열까지 틀린 칸을 안고 가요.' : 'The filling hand ran on to E3. The block is five long now, and column E carries a wrong square too.' },
      { label: ko ? '이렇게' : 'Better', tone: 'good', spec: { kind: 'grid', data: nono }, idx: 3, hl: { move: [[2, 4], [2, 9]] }, caption: ko ? '묶음이 끝나면 바로 옆 E3에 ✕부터. J3은 J열의 4가 J2에서 시작해 정해진 칸이에요. 칠하면 이 줄은 끝.' : 'Block finished, so put a ✕ on E3 first. J3 is decided too, because the 4 in column J starts at J2. Fill it and the row is complete.' },
    ]} />
  );
};
const chart = (loc: Loc) => {
  const ko = loc === 'ko';
  return <PairedBars title={ko ? '표시한 칸이 맞았던 비율' : 'Marks that were right'} bins={ko ? ['숫자로 정해진 칸', '아직 모르는 칸'] : ['Decided by the numbers', 'Not decided yet']} a={[98, 75]} b={[98, 66]}
    labels={ko ? ['푼 판', '그만둔 판'] : ['Solved', 'Abandoned']} note={ko ? '양쪽 기록이 모두 있는 사람끼리 비교했어요. "정해진 칸"은 그 줄의 숫자와 표시만 보고 알 수 있는 칸이에요.' : 'The same people on both sides. "Decided" means the numbers and marks of its own line settle the square.'} />;
};

const article: DevlogArticle = {
  slug: 'lose-nonogram', category: 'losing', games: ['nonogram'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '노노그램 틀리는 이유 — 짐작한 칸부터 무너져요 | PUZZLTHINK',
      description: '노노그램(네모로직)은 어디서 틀릴까요? 정해진 칸은 98% 맞고 짐작한 칸은 셋 중 하나가 틀렸어요. 찍을 필요가 없는 이유와 한 칸 더 칠하는 실수를 판 그림으로 보여 드려요. 체크리스트도 있어요.',
      keywords: ['노노그램 푸는 법', '노노그램 막힐 때', '네모로직 푸는 법', '노노그램 공략', '노노그램 실수', '네모네모로직 팁', '노노그램 팁'],
    },
    title: '노노그램, 짐작한 칸부터 무너져요',
    lead: '틀린 칸을 표시한 모든 순간에, 확실한 칸이 남아 있었어요.',
    intro: [
      'PUZZLTHINK의 노노그램은 모두 한 줄씩만 따져도 끝까지 풀리게 만들어져요. 찍어야만 넘어가는 판은 없어요. 그런데도 그만둔 판의 절반 가까이에는 잘못 칠한 칸이 남아 있었어요.',
      '그래서 칸을 하나 표시할 때마다 물어봤어요. 그 줄의 숫자만 보고 **이미 정해진 칸**이었을까요, 아니면 아직 모르는 칸이었을까요?',
    ],
    summary: '정해진 칸은 98% 맞아요. 틀린 표시는 짐작한 칸과, 묶음 끝에서 한 칸 더 칠한 칸에서 나와요.',
    sections: [
      waySection('ko', 1, {
        id: 'guess-fill', title: '아직 모르는 칸을 짐작으로 칠해요', lead: '그럴듯한 칸과 정해진 칸은 달라요.',
        text: ['거의 다 채운 줄을 보면 남은 한두 칸을 마저 칠하고 싶어져요. 어디쯤일지 감도 오고요. 그 감이 꽤 자주 틀려요.'],
        basis: [
          ['rec', '정해진 칸은 푼 판이든 그만둔 판이든 98% 맞았어요. 아직 모르는 칸은 푼 판에서 75%, 그만둔 판에서 66%였어요. 그만둔 판의 틀린 표시는 절반이 이런 짐작이었어요.'],
          ['rec', '틀린 표시를 한 순간을 모두 확인했는데, **정해진 칸이 하나도 없던 때는 없었어요.** 늘 다른 줄에 수십 칸이 남아 있었어요.'],
        ],
        chart: chart('ko'),
        figure: guess('ko'),
        caption: '짐작한 칸 바로 옆에 이미 정해진 칸이 있었어요. 가로줄이 아니라 세로줄에요.',
        why: ['지금 보는 줄을 끝내고 싶어서예요. 그런데 그 줄이 안 풀리는 건 대개 **교차하는 줄**에서 올 정보가 아직 안 왔기 때문이에요.'],
        instead: ['한 줄에서 더 알 수 있는 게 없으면 바로 떠나요. 남은 칸은 다른 줄이 채워 줘요.', '방금 칠한 칸이 지나는 세로줄(가로줄)로 옮겨 가요. 새 정보는 거기 있어요.', '"아마 여기"라는 말이 떠오르면 그 칸은 비워 둬요.'],
      }),
      waySection('ko', 2, {
        id: 'one-too-many', title: '묶음 끝에서 한 칸 더 칠해요', lead: '아는데도 틀리는, 손의 실수예요.',
        text: ['이미 다 찬 묶음 바로 옆 칸은 반드시 ✕예요. 누구나 알아요. 그런데 이 칸을 칠한 실수가 꽤 많아요.'],
        basis: [['rec', '틀린 표시 중 이 "한 칸 더"가 그만둔 판에서 22%, 푼 판에서는 31%였어요. 잘 푸는 사람도 손은 미끄러져요. 실수는 보통 2초면 고치지만, 30초를 넘기면 다시 찾는 데 2분쯤 걸렸어요.']],
        figure: extra('ko'),
        caption: '왼쪽 묶음은 네 칸에서 끝나요. E3은 비워야 하는 칸이에요.',
        why: ['이어서 칠하는 동작에는 멈출 신호가 없어요. 그리고 묶음 하나가 길어지면 교차하는 줄도 틀린 칸을 안게 되는데, 그쪽에서 이상함을 느낄 때쯤이면 원인은 이미 멀리 있어요.', '그만둔 판의 44%에는 **숫자와 이미 안 맞는 줄**이 있었어요. 그 줄을 봤다면 되돌릴 수 있었을 거예요.'],
        instead: ['묶음을 다 칠하면 양쪽 끝에 ✕를 먼저 찍고 다음으로 가요. ✕가 울타리가 돼 줘요.', '길게 칠한 뒤에는 칸 수를 한 번 세요.', '한 줄이 끝날 때마다 교차하는 줄 하나를 골라 숫자와 맞는지 봐요.'],
      }),
      checklist('ko', {
        items: ['이 칸, 이 줄의 숫자만으로 설명할 수 있나?', '"아마"라면, 교차하는 줄은 봤나?', '다 찬 묶음 양 끝에 ✕를 찍었나?', '길게 칠한 묶음의 칸 수가 맞나?', '이상하면, 숫자와 안 맞는 줄부터 찾았나?'],
        limits: '"모르는 칸"은 한 줄만 보고 정해지지 않는다는 뜻이에요. 두 줄을 함께 따져 알아낸 칸도 여기 들어가니 전부 찍은 건 아니에요. 그만둔 이유가 실수였는지도 기록에는 없어요.',
        links: [{ href: '/nonogram', label: '노노그램 풀기' }, { href: '/nonogram/guide', label: '노노그램 공략', sub: '겹침, 끝에서 밀기' }, { href: '/devlog/ranker-geobuktokki', label: '거북토끼님의 공략법', sub: '여유 0 → 큰 겹침 → 끝에서 밀기' }],
      }),
    ],
    sources: losingSources('ko', [
      '15×15 판의 저장된 수순을 다시 놓고, 표시하는 순간마다 그 칸이 가로줄이나 세로줄의 숫자만으로 정해지는지 확인했어요.',
      '`src/lib/nonogram.ts` — 한 줄 풀이만으로 끝까지 풀리는 판만 만드는 생성기',
      '그림의 10×10 판은 같은 생성기로 새로 만든 연습판이에요. 28칸은 짐작한 칸을 둔 채 줄마다 정해지는 칸을 차례로 채운 결과예요.',
    ]),
  },
  en: {
    meta: {
      title: 'Why nonograms go wrong: it starts with the square you guessed | PUZZLTHINK',
      description: 'Where do nonogram (picross) mistakes come from? Squares the numbers decide were 98% right; guessed squares were wrong up to one time in three. See why you never need to guess, on real boards, with a checklist.',
      keywords: ['nonogram tips', 'how to solve nonograms', 'nonogram stuck', 'picross tips', 'nonogram mistakes', 'nonogram without guessing'],
    },
    title: 'Nonograms: it starts with the square you guessed',
    lead: 'At every single wrong mark, a certain square was still available.',
    intro: [
      'Every PUZZLTHINK nonogram is built so that it can be solved one line at a time. None of them needs a guess. Even so, nearly half of the abandoned boards were left with a wrongly filled square.',
      'So for each mark we asked: had the numbers of that line **already decided** the square, or was it still unknown?',
    ],
    summary: 'Decided squares are 98% right. Wrong marks come from guesses and from running one square past a finished block.',
    sections: [
      waySection('en', 1, {
        id: 'guess-fill', title: 'Filling a square you don\'t know yet', lead: 'Plausible and decided are not the same.',
        text: ['A line that is almost done begs for its last square or two, and you have a feeling where they go. That feeling is wrong quite often.'],
        basis: [
          ['rec', 'Decided squares were right 98% of the time on solved and abandoned boards alike. Undecided ones were right 75% of the time on solved boards and 66% on abandoned ones. Half of the wrong marks on abandoned boards were guesses like this.'],
          ['rec', 'We checked every moment a wrong mark was made. **Never once were the decided squares used up.** Dozens were always waiting in other lines.'],
        ],
        chart: chart('en'),
        figure: guess('en'),
        caption: 'A decided square sat right beside the guess: in the column, not in the row.',
        why: ['You want to finish the line you are on. But a line that won\'t finish is usually waiting for news from **the lines that cross it**.'],
        instead: ['When a line has nothing more to tell you, leave. Other lines will fill it.', 'Move to the lines crossing the squares you just marked. The new information is there.', 'If the word "probably" comes to mind, leave the square empty.'],
      }),
      waySection('en', 2, {
        id: 'one-too-many', title: 'One square past the block', lead: 'You know the rule. Your hand doesn\'t.',
        text: ['The square next to a finished block is always a ✕. Everybody knows it, and yet filling it is a common mistake.'],
        basis: [['rec', '"One too many" made up 22% of wrong marks on abandoned boards and 31% on solved ones, so strong solvers slip too. Most slips are fixed in about two seconds. Once one survives thirty seconds, finding it takes around two minutes.']],
        figure: extra('en'),
        caption: 'The left block ends after four squares. E3 has to stay empty.',
        why: ['A filling stroke has no signal to stop. One long block then spoils the lines that cross it, and by the time those feel wrong, the cause is far away.', 'On 44% of abandoned boards some line **already disagreed with its numbers**. Seeing that line would have been the way back.'],
        instead: ['Finish a block, cross both of its ends, then move on. The crosses are your fence.', 'After a long stroke, count the squares once.', 'After each finished line, check one crossing line against its numbers.'],
      }),
      checklist('en', {
        items: ["Can this line's numbers alone explain this square?", 'If it is a "probably", have I read the crossing line?', 'Are both ends of the finished block crossed?', 'Did I count the long block?', 'Something is off: which line disagrees with its numbers?'],
        limits: '"Not decided" means one line alone doesn\'t settle it. Squares worked out from two lines together are in there too, so not all of them were guesses. Nor do records say whether a mistake was why someone stopped.',
        links: [{ href: '/nonogram', label: 'Play Nonogram' }, { href: '/nonogram/guide', label: 'Nonogram guide', sub: 'Overlaps, pushing from the edge' }, { href: '/devlog/ranker-geobuktokki', label: "거북토끼's playbook", sub: 'Zero room, big overlaps, edge pushes' }],
      }),
    ],
    sources: losingSources('en', [
      'Saved solves on 15×15 boards were replayed; at each mark we checked whether the numbers of its row or column alone decided the square.',
      '`src/lib/nonogram.ts` — the generator keeps only boards that solve line by line',
      'The 10×10 board is a new practice board from the same generator. The 28 marks are what the lines decide, one after another, once the guess is in place.',
    ]),
  },
};
export default article;
