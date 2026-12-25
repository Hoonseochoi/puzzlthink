// 왜 질까: 슬리더링크. Records only: every saved move log replayed on its map with the ordinary rules, so each line can be
// called decided or not at the moment it was drawn, and right or wrong against the solution.
import type { DevlogArticle } from './types';
import MistakeBoard from '@/components/devlog/MistakeBoard';
import { PairedBars } from '@/components/devlog/figures';
import { slFar, slFork } from './data/losing-boards';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

const fork = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '상황' : 'Position', spec: { kind: 'slither', data: slFork.on }, idx: slFork.base, hl: { dots: [slFork.dot], labels: [{ edge: slFork.good, text: 'A', tone: 'q' }, { edge: slFork.bad, text: 'B', tone: 'q' }] }, caption: ko ? '선이 두 3(A3·B3) 사이 아래 점에서 멈췄어요. 위로 가는 A와 오른쪽으로 가는 B, 둘 다 돼 보여요.' : 'The line stops at the dot below the two 3s (A3 and B3). Up (A) or right (B): both look possible.' },
      { label: ko ? '흔한 실수' : 'The mistake', tone: 'bad', spec: { kind: 'slither', data: slFork.wrong }, idx: slFork.base + 1, hl: { moveEdges: [slFork.bad], cells: [[2, 0], [2, 1]] }, caption: ko ? 'B로 그으면 B3의 3은 끝나요. 하지만 A3에 남은 선은 윗변뿐이고, 그걸 그으면 두 칸만 두른 작은 고리가 닫혀요.' : 'B finishes the 3 on B3. But then A3 can only take its top side, and that closes a tiny loop around the two cells.' },
      { label: ko ? '이렇게' : 'Better', tone: 'good', spec: { kind: 'slither', data: slFork.right }, idx: slFork.base + 1, hl: { moveEdges: [slFork.good], cells: [[2, 0], [2, 1]] }, caption: ko ? 'A로 올라가면 두 3이 한 번에 채워지고 선은 밖으로 계속 이어져요.' : 'A fills both 3s at once and the line stays open to the rest of the board.' },
    ]} />
  );
};
const far = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MistakeBoard locale={loc} views={[
      { label: ko ? '찍은 순간' : 'The guess', spec: { kind: 'slither', data: slFar.wrong }, idx: slFar.base + 1, hl: { moveEdges: [slFar.bad], dots: [slFar.dot] }, caption: ko ? '오른쪽 아래 3의 모서리에서 나온 선을 왼쪽으로 이었어요. 사실은 위로 꺾였어야 해요. 이상한 점은 안 보여요.' : 'From the 3 in the corner the line was carried on to the left. It should have turned up. Nothing looks wrong.' },
      { label: ko ? '열 줄 뒤' : 'Ten lines on', tone: 'bad', spec: { kind: 'slither', data: slFar.wrong }, idx: slFar.base + 11, hl: { edges: [slFar.bad] }, caption: ko ? '규칙대로 열 줄을 더 그었어요. 숫자도 맞고, 끊긴 선도, 일찍 닫힌 고리도 없어요. 여전히 멀쩡해 보여요.' : 'Ten more lines, each forced by a rule. The numbers fit, nothing is cut off, no loop has closed. It still looks fine.' },
      { label: ko ? '스무 줄 뒤' : 'Twenty lines on', tone: 'bad', spec: { kind: 'slither', data: slFar.wrong }, idx: slFar.base + 21, hl: { edges: [slFar.bad], dots: [23] }, caption: ko ? '이제야 오른쪽에서 선 하나가 갈 곳을 잃어요. 틀린 곳은 여기가 아니라 스무 줄 전의 그 선이에요.' : 'Only now does a line on the right run out of places to go. The error is not here. It is the line drawn twenty lines ago.' },
    ]} />
  );
};
const chart = (loc: Loc) => {
  const ko = loc === 'ko';
  return <PairedBars title={ko ? '그 선이 맞았던 비율' : 'Share of lines that were right'} bins={ko ? ['길이 하나', '길이 둘', '쉬운 규칙으로 못 정하는 변'] : ['One way on', 'Two ways on', 'Not settled by the basic rules']}
    a={[98, 83, 64]} b={[98, 77, 59]} labels={ko ? ['끝까지 푼 판', '그만둔 판'] : ['Finished boards', 'Abandoned boards']}
    note={ko ? '양쪽 기록이 모두 있는 사람끼리 비교했어요. 한 사람 안에서도 못 푼 날은 갈림길에서 더 많이 틀려요.' : 'The same people on both sides: even within one person, forks go worse on the boards they give up.'} />;
};

const article: DevlogArticle = {
  slug: 'lose-slitherlink', category: 'losing', games: ['slitherlink'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '슬리더링크 막히는 이유 — 갈림길에서 찍고, 틀린 줄 모르고 계속 가요 | PUZZLTHINK',
      description: '슬리더링크를 풀다 그만둔 판은 어디서 틀렸을까요? 저장된 수순을 다시 놓아 찾은 두 가지 이유, 갈림길에서 찍은 선과 스무 줄 뒤에야 드러나는 실수를 판 그림으로 보여 드려요. 체크리스트도 있어요.',
      keywords: ['슬리더링크 막힐 때', '슬리더링크 푸는 법', '슬리더링크 실수', '슬리더링크 공략', '슬리더링크 팁', '슬리더링크 갈림길', '슬리더링크 어려움'],
    },
    title: '슬리더링크, 조용한 판이 이미 틀렸을 수 있어요',
    lead: '그만둔 판 열 개 중 여섯 개에 틀린 선이 있었고, 대부분은 티가 안 났어요.',
    intro: [
      '슬리더링크를 풀다 보면 어느 순간 더 그을 데가 없어요. 규칙을 몰라서일까요? 저장된 수순을 맵 위에 처음부터 다시 놓아 봤어요. 선 하나하나가 그 순간 **정해진 선**이었는지, **찍은 선**이었는지 가려낼 수 있거든요.',
      '답은 뜻밖이었어요. 규칙으로 정해지는 자리는 다들 거의 안 틀려요. 막힌 판은 대개 그보다 훨씬 전에, 둘 중 하나를 고르는 자리에서 이미 어긋나 있었어요.',
    ],
    summary: '길이 하나인 자리는 98% 맞아요. 막힌 판은 둘 중 하나를 고른 자리에서 이미 틀려 있고, 티는 한참 뒤에 나요.',
    sections: [
      waySection('ko', 1, {
        id: 'fork', title: '갈림길에서 찍어요', lead: '선 끝에서 갈 곳이 둘이면, 이어 긋고 싶은 마음부터 의심해요.',
        text: ['그리던 선의 끝은 눈길을 끌어요. 갈 곳이 하나면 당연히 그으면 되고, 둘이면 "아마 이쪽"이 돼요. 문제는 바로 그 "아마"예요.'],
        basis: [['rec', '갈 길이 하나뿐인 선 끝에서는 98%가 맞았어요. 길이 둘이면 끝까지 푼 판에서 83%, 그만둔 판에서 77%로 떨어져요. 갈림길 다섯 번에 한 번꼴로 틀린다는 뜻이에요.']],
        chart: chart('ko'),
        figure: fork('ko'),
        caption: '한 수 앞만 봐도 갈리는 갈림길이에요. 옆에 붙은 3을 같이 보면 답이 하나로 정해져요.',
        why: ['3 하나만 보면 A도 B도 맞아요. 틀린 이유는 **옆 칸을 같이 보지 않아서**예요. 선 끝에 집중할수록 시야가 그 점 하나로 좁아져요.'],
        instead: ['갈 길이 둘이면 긋지 말고, 한쪽을 골랐을 때 **옆 숫자의 다음 선**이 어디가 되는지 봐요.', '작은 고리가 닫히거나 숫자가 넘치면 그쪽은 ✕예요. 남은 쪽이 답이에요.', '한 수 앞으로도 안 갈리면 그대로 두고 다른 데로 가요. 다른 곳의 선이나 ✕ 하나가 갈림길을 풀어 줘요.'],
      }),
      waySection('ko', 2, {
        id: 'quiet-error', title: '틀린 줄 모르고 계속 가요', lead: '실수보다 비싼 건, 실수한 자리를 잊는 거예요.',
        text: ['틀린 선을 그으면 바로 이상해질 것 같지만, 그렇지 않아요. 그 선을 바탕으로 다음 선이 규칙대로 척척 이어지기도 해요.'],
        basis: [
          ['rec', '30번 넘게 두고 그만둔 판의 59%에 틀린 선이 남아 있었어요. 그런데 숫자가 넘치거나 선이 끊기는 등 **눈에 보이는 모순**이 있던 판은 22%뿐이에요. 열 판 중 네 판 가까이는 틀렸는데 멀쩡해 보였어요.'],
          ['read', '그림의 판은 틀린 선 하나를 그은 뒤 쉬운 규칙만 따라 이어 그은 거예요. 스무 줄을 더 긋고서야 처음으로 모순이 보여요.'],
        ],
        figure: far('ko'),
        caption: '탭을 차례로 눌러 보세요. 파란 선이 처음에 찍은 선이에요.',
        why: ['슬리더링크의 숫자는 이웃만 말해 줘요. 고리가 하나로 이어지는지는 판을 다 채워 갈 때쯤에야 드러나요.', '그리고 틀리는 건 못 푸는 사람만이 아니에요. **끝까지 푼 판에도 거의 다 틀린 선이 있었어요.** 차이는 되돌리는 속도예요. 푼 판의 실수는 절반이 바로 다음 수에 고쳐졌고, 스무 수 넘게 끌거나 끝내 못 고친 실수는 푼 판이 11%, 그만둔 판이 18%였어요.'],
        instead: ['찍어야 할 때는 **어디서 찍었는지** 기억해 둬요. "오른쪽 아래 3" 정도면 충분해요.', '모순이 보이면 그 자리를 고치지 말고, 마지막으로 찍은 자리로 돌아가요.', '열 줄쯤 술술 풀렸다면 한 번 멈춰요. 그 열 줄이 전부 찍은 선 하나에 기대고 있지는 않나요?'],
      }),
      checklist('ko', {
        items: ['이 선 끝에서 갈 길이 정말 하나인가?', '둘이라면, 옆 숫자의 다음 선까지 봤나?', '이쪽으로 가면 작은 고리가 닫히지 않나?', '방금 그은 건 정해진 선인가, 찍은 선인가?', '막혔다면 마지막으로 찍은 곳은 어디였지?'],
        limits: '그만둔 판은 중간에 저장된 것만 볼 수 있었어요. 시작하자마자 나간 판은 빠져 있어요. 그리고 기록은 왜 그만뒀는지까지는 말해 주지 않아요. 틀려서가 아니라 그냥 바빴을 수도 있어요.',
        links: [{ href: '/slitherlink', label: '슬리더링크 풀기' }, { href: '/slitherlink/guide', label: '슬리더링크 공략', sub: '모양별 풀이 기술' }, { href: '/devlog/ranker-simsimhan-panda95', label: '심심한 판다95님의 공략법', sub: '선 끝에서 갈 수 없는 쪽부터 지우기' }],
      }),
    ],
    sources: losingSources('ko', [
      '저장된 수순을 맵 위에 다시 놓고, 선을 긋는 순간마다 그 변이 쉬운 규칙(숫자, 점, 작은 고리)으로 정해지는지, 답과 같은지 확인했어요.',
      '"보이는 모순"은 숫자보다 많은 선, 채울 수 없는 숫자, 갈 곳 없는 선 끝, 일찍 닫힌 고리예요.',
      '그림의 5×5 판은 답이 하나뿐인 연습판이고, 이어 그은 선도 같은 규칙으로 프로그램이 놓았어요.',
    ]),
  },
  en: {
    meta: {
      title: 'Why you get stuck in Slitherlink: guessed forks and silent errors | PUZZLTHINK',
      description: 'Where do abandoned Slitherlink boards go wrong? Replaying saved solves shows two causes: a guess where a line has two ways on, and an error that stays invisible for twenty lines. With boards and a checklist.',
      keywords: ['Slitherlink stuck', 'Slitherlink mistakes', 'how to solve Slitherlink', 'Slitherlink tips', 'Slitherlink strategy', 'Slitherlink fork'],
    },
    title: 'Slitherlink: a quiet board can already be wrong',
    lead: 'Six in ten abandoned boards held a wrong line, and most gave no sign of it.',
    intro: [
      'At some point in a Slitherlink there is nowhere left to draw. Is it a rule you don\'t know? We replayed saved solves on their maps from the first line, which shows whether each line was **already decided** at that moment or **a guess**.',
      'The answer was a surprise. Where a rule decides, hardly anyone errs. A stuck board has usually gone wrong much earlier, at a spot with two choices.',
    ],
    summary: 'With one way on, 98% are right. Stuck boards went wrong earlier, at a choice of two, and show it much later.',
    sections: [
      waySection('en', 1, {
        id: 'fork', title: 'Guessing at the fork', lead: 'When a line end has two ways on, distrust the urge to keep drawing.',
        text: ['The end of the line you are drawing pulls the eye. With one way on, you simply draw it. With two, it becomes "probably this way", and that "probably" is the problem.'],
        basis: [['rec', 'At a line end with one way on, 98% of lines were right. With two ways it falls to 83% on finished boards and 77% on abandoned ones: about one fork in five goes wrong.']],
        chart: chart('en'),
        figure: fork('en'),
        caption: 'One step of looking ahead settles this fork: read the neighbouring 3 as well and only one way is left.',
        why: ['Looking at one 3 alone, A and B both work. The mistake is **not reading the next cell with it**. The harder you stare at the line end, the smaller your view gets.'],
        instead: ['With two ways, don\'t draw. Pick one in your head and see where the **neighbouring number\'s next line** would go.', 'If a small loop closes or a number overflows, that way is a ✕ and the other is the answer.', 'If one step ahead doesn\'t settle it, leave it. A line or ✕ from elsewhere will.'],
      }),
      waySection('en', 2, {
        id: 'quiet-error', title: 'Carrying on without knowing', lead: 'Forgetting where you guessed costs more than guessing wrong.',
        text: ['You would expect a wrong line to look odd at once. It doesn\'t. The next lines may follow from it smoothly, rule after rule.'],
        basis: [
          ['rec', 'Of boards abandoned after more than 30 moves, 59% still had a wrong line. Yet only 22% showed **any visible contradiction** such as an overfull number or a cut-off line. Nearly four boards in ten were wrong and looked fine.'],
          ['read', 'The board below has one wrong line, then only lines forced by easy rules. It takes twenty more before the first contradiction can be seen.'],
        ],
        figure: far('en'),
        caption: 'Go through the tabs in order. The blue line is the original guess.',
        why: ['A number speaks only for its own cell. Whether everything joins into one loop shows up when the board is nearly full.', 'And it isn\'t only strugglers who err: **almost every finished board had wrong lines too.** The difference is how fast they were undone. On finished boards half the errors were fixed on the very next move, and 11% lasted over twenty moves or were never fixed, against 18% on abandoned boards.'],
        instead: ['If you must guess, remember **where**. "The 3 at the bottom right" is enough.', 'When a contradiction appears, don\'t patch it there. Go back to your last guess.', 'If ten lines just flowed, pause. Do all ten rest on one guess?'],
      }),
      checklist('en', {
        items: ['Does this line end really have only one way on?', 'If two, have I read the neighbouring number\'s next line?', 'Would this way close a small loop?', 'Was that line decided, or guessed?', 'If I\'m stuck, where was my last guess?'],
        limits: "Only abandoned boards that had been saved midway could be read; ones left at once are missing. And records don't say why someone stopped. They may simply have been busy.",
        links: [{ href: '/slitherlink', label: 'Play Slitherlink' }, { href: '/slitherlink/guide', label: 'Slitherlink guide', sub: 'Techniques shape by shape' }, { href: '/devlog/ranker-simsimhan-panda95', label: "심심한 판다95's playbook", sub: "At a line end, rule out where it can't go" }],
      }),
    ],
    sources: losingSources('en', [
      'Saved solves were replayed on their maps; at each line we checked whether the basic rules (numbers, dots, small loops) already decided it and whether it matches the solution.',
      '"Visible contradiction" means too many lines on a number, a number that can no longer be filled, a line end with no way on, or a loop closed early.',
      'The 5×5 boards are practice boards with one solution, and the follow-up lines were placed by a program using the same rules.',
    ]),
  },
};
export default article;
