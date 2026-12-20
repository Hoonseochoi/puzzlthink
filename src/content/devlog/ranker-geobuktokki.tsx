// 고수들의 비법: 거북토끼님의 노노그램 (15×15). Aggregates of the player's own clears and of a sample of other players'
// clears (2026-12-20). The challenge boards are live, so no replay: technique diagrams from the nonogram guide instead.
import type { DevlogArticle } from './types';
import { type Loc, baseSources, closing, keySection, phaseSection, techs, versus, weekly } from './masters-kit';

const P = {
  clears: 468, rank: 2, med: 214, best: 92, first10: 462, last10: 148,
  weeks: [311, 246, 183, 159], weekClears: [140, 55, 193, 80], xUse: [99, 15, 7, 12], pauses: [11, 10, 6, 5],
  xUseAll: 36, zeroFirst: 93, slackFirst: 0.13, drag: 44, burst: 46, gap: 0.48, pausesAll: 7,
};
const S = { med: 352, xUse: 90, zeroFirst: 80, slackFirst: 0.47, drag: 34, burst: 38, gap: 0.62, pauses: 13.5 };
const mmss = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '거북토끼님의 노노그램 공략법 — 꽉 찬 줄부터, ✕는 아껴서 | 고수들의 비법' : "거북토끼's Nonogram playbook: tight lines first, ✕ only when needed | Masters' secrets",
      description: ko
        ? `노노그램 15×15 순위 2위 거북토끼님의 클리어 ${P.clears}판 분석. 첫 10판 ${mmss(P.first10, 'ko')} → 마지막 10판 ${mmss(P.last10, 'ko')}. 여유 0인 줄부터 칠하기, ✕ 없이 풀기, 한 줄을 한 번에 긋는 리듬을 따라 해 보세요.`
        : `${P.clears} Nonogram clears by the #2 player on 15×15: ${mmss(P.first10, 'en')} over the first ten, ${mmss(P.last10, 'en')} over the last. Tight lines first, solving without ✕, one line in one stroke.`,
      keywords: ko ? ['노노그램 공략', '노노그램 잘하는 법', '노노그램 빨리 푸는 법', '네모로직 공략', '노노그램 15x15', '거북토끼', '고수들의 비법'] : ['Nonogram strategy', 'how to solve nonograms fast', 'Picross tips', 'PUZZLTHINK'],
    },
    title: ko ? '거북토끼님의 노노그램 공략법' : "거북토끼's Nonogram playbook",
    lead: ko ? '여유 없는 줄부터 칠하고, ✕는 거의 쓰지 않아요.' : 'Fill the lines with no room first, and barely touch ✕.',
    intro: ko ? [
      `거북토끼님은 노노그램(15×15) 순위 **${P.rank}위**예요. 클리어 ${P.clears}판의 중앙값은 **${mmss(P.med, 'ko')}**로, 다른 플레이어 표본의 중앙값 ${mmss(S.med, 'ko')}보다 2분 넘게 빨라요. 가장 빠른 판은 ${mmss(P.best, 'ko')}예요.`,
      `더 눈에 띄는 건 성장이에요. 처음 10판의 중앙값은 ${mmss(P.first10, 'ko')}, 마지막 10판은 **${mmss(P.last10, 'ko')}**예요. 그 사이에 바뀐 게 하나 있어요. **✕를 거의 쓰지 않게 됐어요.** 이 글은 그 변화와, 처음부터 갖고 있던 두 가지 습관을 정리했어요.`,
    ] : [
      `거북토끼 is **#${P.rank}** on the Nonogram (15×15) ranking. Their ${P.clears} clears have a median of **${mmss(P.med, 'en')}**, over two minutes faster than the other players' sample (${mmss(S.med, 'en')}). Their best is ${mmss(P.best, 'en')}.`,
      `The growth stands out more: ${mmss(P.first10, 'en')} median over the first ten clears, **${mmss(P.last10, 'en')}** over the last ten. One thing changed in between: **they almost stopped using ✕.** This post covers that change and two habits they had from the start.`,
    ],
    summary: ko ? `첫 10판 ${mmss(P.first10, 'ko')} → 마지막 10판 ${mmss(P.last10, 'ko')}. 여유 0인 줄부터, ✕는 클리어의 ${P.xUseAll}%에서만.` : `${mmss(P.first10, 'en')} → ${mmss(P.last10, 'en')}. Tight lines first; ✕ in only ${P.xUseAll}% of clears.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '클리어 시간 (중앙값)' : 'Clear time (median)', me: mmss(P.med, loc), all: mmss(S.med, loc) },
            { label: ko ? '✕를 한 번이라도 쓴 판' : 'Clears with any ✕', me: `${P.xUseAll}%`, all: `${S.xUse}%` },
            { label: ko ? '첫 15칸 중 여유 0인 줄 위의 칸' : 'First 15 fills on a line with no room', me: `${P.zeroFirst}%`, all: `${S.zeroFirst}%` },
            { label: ko ? '한 판에 5초 넘게 멈춘 횟수' : 'Pauses over 5 s per board', me: String(P.pausesAll), all: String(S.pauses) },
          ], ko ? ['거북토끼님', '표본'] : ['this player', 'sample']) },
          { type: 'p', text: ko ? '"표본"은 기록 미인정 이력이 없는 다른 플레이어들의 15×15 클리어예요. "여유"는 줄 길이에서 단서 숫자의 합과 사이 칸 수를 뺀 값이에요. 15칸 줄에 [7, 7]이면 7+1+7=15라 여유가 0이고, 칠할 자리가 하나로 정해져요.' : '"Sample" is other players\' 15×15 clears with no flagged records. A line\'s "room" is its length minus the clue sum and the gaps between them: [7, 7] on a 15-cell line is 7+1+7 = 15, room 0, so there is only one way to fill it.' },
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-tight', title: '여유가 없는 줄부터', lead: '첫 수는 "확실히 칠할 수 있는 줄"에서 시작해요.',
        explain: [
          '노노그램에서 가장 싼 수는 여유가 0인 줄이에요. 계산할 것 없이 단서대로 칠하면 끝이에요. 여유가 작은 줄(1~2)도 겹치는 부분은 바로 칠할 수 있어요. 거북토끼님은 판을 열면 이런 줄부터 찾아요.',
          '여유 0인 줄을 먼저 칠하면 그 줄과 엇갈리는 줄마다 칸이 하나씩 생겨요. 다음 줄의 계산이 쉬워지니, 판 전체가 빨라져요.',
        ],
        evidence: `처음 칠한 15칸 가운데 **${P.zeroFirst}%**가 여유 0인 줄 위의 칸이었어요(표본 ${S.zeroFirst}%). 첫 15칸이 놓인 줄의 여유 평균은 ${P.slackFirst}칸으로, 표본(${S.slackFirst}칸)의 3분의 1도 안 돼요.`,
        figure: techs([['fullLine', ko ? '여유 0: 그대로 칠해요' : 'Room 0: fill as is'], ['overlap', ko ? '여유 3: 가운데 4칸이 겹쳐요' : 'Room 3: the middle 4 overlap'], ['multiOverlap', ko ? '단서가 둘이어도 겹침이 생겨요' : 'Two clues still overlap']]),
        caption: ko ? '노노그램 공략의 기본 기술 그림' : 'Basic techniques from the Nonogram guide',
        drill: ['판을 열면 칠하기 전에 3초만 쓰세요. 단서 합 + 칸 사이 수가 15인 줄을 찾아요.', '그런 줄을 모두 칠한 뒤에 여유 1~2인 줄의 겹침으로 넘어가요.', '그다음에야 단서가 작은 줄을 봐요.'],
        mistake: '눈에 띄는 큰 숫자 하나부터 붙잡으면 여유가 큰 줄에서 오래 헤매요. 큰 숫자라도 여유가 크면 칠할 수 있는 칸이 거의 없어요.',
      } : {
        id: 'key-tight', title: 'Lines with no room first', lead: 'The first move comes from a line that is certain.',
        explain: [
          'The cheapest moves in a nonogram are lines with zero room: no thinking, just fill them by the clues. Lines with little room (1–2) also give their overlap at once. 거북토끼 looks for these as soon as a board opens.',
          'Each zero-room line puts one filled cell on every line that crosses it, making the next lines easier, and the whole board speeds up.',
        ],
        evidence: `Of the first 15 cells filled, **${P.zeroFirst}%** were on a zero-room line (sample ${S.zeroFirst}%). The average room of those lines was ${P.slackFirst} cells, under a third of the sample's ${S.slackFirst}.`,
        figure: techs([['fullLine', 'Room 0: fill as is'], ['overlap', 'Room 3: the middle 4 overlap'], ['multiOverlap', 'Two clues still overlap']]),
        caption: 'Basic techniques from the Nonogram guide',
        drill: ['When a board opens, spend three seconds before filling: find lines where clue sum + gaps = 15.', 'Fill all of them, then move to the overlaps of lines with room 1–2.', 'Only then look at lines with small clues.'],
        mistake: 'Grabbing the biggest number first can strand you on a line with lots of room. Big clues with lots of room give almost no cells.',
      }),
      keySection(loc, 2, ko ? {
        id: 'key-nox', title: '✕는 꼭 필요할 때만', lead: '빈칸으로 남겨도 헷갈리지 않으면 ✕를 찍지 않아요.',
        explain: [
          '✕는 "여기는 비어 있다"를 표시하는 도구예요. 그런데 다 칠한 줄의 나머지 칸은 어차피 비어 있어요. 그 칸에 하나하나 ✕를 찍으면 손이 그만큼 더 움직여요. 15×15 한 판에서 다른 플레이어들은 ✕를 중앙값 93개 찍어요.',
          '거북토끼님은 2주째부터 ✕를 거의 찍지 않았어요. 대신 단서를 다 채운 줄은 "끝난 줄"로 머릿속에서 지우는 것 같아요. (이 부분은 짐작이에요. 기록에는 ✕를 안 찍었다는 사실만 남아요.)',
        ],
        evidence: `첫 주에는 클리어의 **${P.xUse[0]}%**에서 ✕를 썼는데, 2주째부터는 ${P.xUse[1]}% → ${P.xUse[2]}% → ${P.xUse[3]}%였어요. 같은 기간 다른 플레이어들은 매주 88~94%가 ✕를 썼어요. 같은 4주 사이 중앙값은 ${mmss(P.weeks[0], 'ko')}에서 ${mmss(P.weeks[3], 'ko')}로 줄었어요.`,
        figure: weekly(loc, ko ? '거북토끼님: ✕를 쓴 클리어의 비율 (주별, %)' : '거북토끼: share of clears that used any ✕ (by week, %)', P.xUse, { unit: '%', series: ko ? '✕ 사용' : 'used ✕' }),
        drill: ['다음 판은 ✕ 없이 풀어 보세요. 막히는 곳에서만 ✕를 찍어요.', '다 채운 줄의 단서를 손가락으로 가리고 "끝"이라고 생각해요.', '세 판쯤 뒤에 시간이 줄었는지 보세요. 오히려 늘었다면 ✕를 다시 써도 괜찮아요.'],
        mistake: '모든 빈칸에 ✕를 찍는 건 안전하지만 느려요. 다만 ✕를 빼고 헷갈려 틀린 칸이 늘면 손해예요. 거북토끼님도 틀린 칸은 표본보다 많은 편이었어요(한 판 평균 11칸, 표본 5칸). 빨리 고칠 수 있을 때만 이 방법이 이득이에요.',
      } : {
        id: 'key-nox', title: '✕ only when you need it', lead: 'If a blank cell is clear enough left blank, no ✕.',
        explain: [
          '✕ marks "this cell is empty". But once a line\'s clues are filled, its other cells are empty anyway. Marking each one costs hand movement: other players put down a median of 93 ✕ per 15×15 board.',
          'From their second week, 거북토끼 almost stopped marking ✕. They seem to treat a filled line as "done" in their head instead. (An inference: the records only show the ✕ were not placed.)',
        ],
        evidence: `In week 1, **${P.xUse[0]}%** of their clears used ✕; then ${P.xUse[1]}% → ${P.xUse[2]}% → ${P.xUse[3]}%. Other players stayed at 88–94% every week. Over the same four weeks their median fell from ${mmss(P.weeks[0], 'en')} to ${mmss(P.weeks[3], 'en')}.`,
        figure: weekly(loc, '거북토끼: share of clears that used any ✕ (by week, %)', P.xUse, { unit: '%', series: 'used ✕' }),
        drill: ['Solve your next board without ✕. Mark one only where you get stuck.', 'Cover a filled line\'s clue with a finger and think "done".', 'After about three boards, check whether your time dropped. If it rose, going back to ✕ is fine.'],
        mistake: 'Crossing every blank is safe but slow. Dropping ✕ only pays if it does not confuse you: 거북토끼 also had more wrong cells than the sample (11 per board vs 5). It works when you fix them fast.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-stroke', title: '한 줄은 한 번에 긋고, 멈추지 않기', lead: '칠할 칸이 정해지면 드래그로 한 번에, 다음 줄로 바로.',
        explain: [
          '여유 0인 줄이나 겹침으로 정해진 칸은 이어져 있는 경우가 많아요. 한 칸씩 누르는 대신 드래그로 긋으면 손이 덜 움직여요.',
          '그리고 멈추는 시간이 적어요. 한 줄을 끝내면 바로 엇갈리는 줄로 넘어가니, "다음에 뭘 하지?"를 고민할 일이 적어요.',
        ],
        evidence: `거북토끼님 수의 **${P.drag}%**가 드래그였어요(표본 ${S.drag}%). 수와 수 사이 간격의 중앙값은 ${P.gap}초(표본 ${S.gap}초), 0.4초 안에 이어진 수가 ${P.burst}%(표본 ${S.burst}%)예요. 5초 넘게 멈춘 횟수는 한 판 평균 ${P.pausesAll}번으로 표본(${S.pauses}번)의 절반쯤이고, 첫 주 ${P.pauses[0]}번에서 마지막 주 ${P.pauses[3]}번으로 줄었어요.`,
        drill: ['이어진 칸 3개 이상은 무조건 드래그로 긋는 연습을 해요.', '한 줄을 끝내면, 방금 칠한 칸과 엇갈리는 줄을 바로 봐요.', '5초 넘게 멈췄다면 여유가 가장 작은 줄로 돌아가요.'],
        mistake: '빈 판을 훑어보며 "어디부터 할까" 오래 고민하는 것. 방금 칠한 칸이 다음 줄의 힌트예요.',
      } : {
        id: 'key-stroke', title: 'One line in one stroke, no stopping', lead: 'Once the cells are certain, drag them in one go and move on.',
        explain: [
          'Cells settled by zero room or overlap are often in a run. Dragging them instead of tapping each saves hand movement.',
          'And there is little stopping: finish a line, jump to a line that crosses it, and there is less "what next?" to think about.',
        ],
        evidence: `**${P.drag}%** of their moves were drags (sample ${S.drag}%). The median gap between moves is ${P.gap} s (sample ${S.gap} s), and ${P.burst}% of moves came within 0.4 s of the last (sample ${S.burst}%). Pauses over 5 s: ${P.pausesAll} per board, about half the sample's ${S.pauses}, down from ${P.pauses[0]} in week 1 to ${P.pauses[3]} in the last week.`,
        drill: ['Drag every run of three or more cells.', 'Finish a line, then look straight at the lines crossing the cells you just filled.', 'If you stop for over 5 s, go back to the line with the least room.'],
        mistake: 'Scanning an empty board wondering where to start. The cells you just filled are the next line\'s hint.',
      }),
      phaseSection('phases', ko ? '시작·퍼뜨리기·마무리' : 'Start, spread, finish', ko ? '거북토끼님의 한 판을 세 구간으로 나누면 이래요.' : 'One board in three parts.', ko ? [
        { name: '시작 — 여유 0과 겹침', text: ['여유 0인 줄을 모두 칠하고, 여유가 작은 줄의 겹침을 채워요(KEY 1). 첫 수까지 걸린 시간은 중앙값 2.5초로 표본(2.7초)과 비슷해요. 오래 훑지 않고 바로 시작해요.'] },
        { name: '퍼뜨리기 — 방금 칠한 칸에서 다음 줄로', text: ['칠한 칸과 엇갈리는 줄을 차례로 풀어요. 드래그 비율이 높고 멈춤이 적은 구간이에요(KEY 3). ✕는 여기서도 거의 쓰지 않아요(KEY 2).'] },
        { name: '마무리 — 남은 칸 세기', text: ['남은 칸이 적어지면 단서와 칠한 칸 수를 비교해 마지막 칸을 채워요. 틀린 칸이 있으면 이때 드러나니, 단서와 다른 줄을 먼저 확인해요.'] },
      ] : [
        { name: 'Start: zero room and overlaps', text: ['Fill every zero-room line, then the overlaps of lines with little room (KEY 1). The first move comes at a median 2.5 s, about the sample\'s 2.7 s: no long scan.'] },
        { name: 'Spread: from the cells just filled', text: ['Work through the lines crossing the filled cells. The most dragging and least stopping happens here (KEY 3), still with almost no ✕ (KEY 2).'] },
        { name: 'Finish: count what is left', text: ['With few cells left, compare each clue with its filled cells to place the last ones. Any wrong cell shows up now, so check lines that disagree with their clues first.'] },
      ]),
      {
        id: 'growth',
        title: ko ? '4주 동안의 변화' : 'Four weeks of growth',
        lead: ko ? '✕를 줄인 2주째와, 멈춤이 줄어든 3주째에 크게 빨라졌어요.' : 'Big steps in week 2, when ✕ dropped, and week 3, when the pauses shrank.',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '거북토끼님의 주별 클리어 시간 (15×15, 중앙값, 초)' : "거북토끼's clear time by week (15×15, median, seconds)", P.weeks, { unit: '' }) },
          { type: 'table', head: ko ? ['주', '클리어', '중앙값', '✕를 쓴 판', '5초+ 멈춤'] : ['Week', 'Clears', 'Median', 'Used ✕', 'Pauses 5 s+'], rows: P.weeks.map((w, i) => [ko ? `${i + 1}주째` : `Week ${i + 1}`, String(P.weekClears[i]), mmss(w, loc), `${P.xUse[i]}%`, String(P.pauses[i])]) },
          { type: 'p', text: ko ? '1주째에서 2주째로 넘어가며 ✕ 사용이 99%에서 15%로 떨어지고 1분쯤 빨라졌어요. 3주째에는 ✕는 그대로인데 멈춤이 10번에서 6번으로 줄며 또 1분쯤 빨라졌어요. 하나씩 바꿔 간 흐름이에요.' : 'From week 1 to 2, ✕ use fell from 99% to 15% and a minute came off. In week 3, ✕ stayed low while pauses fell from 10 to 6, and another minute came off. One change at a time.' },
        ],
      },
      closing(loc, {
        slug: 'ranker-geobuktokki',
        key: ko ? '여유 0인 줄을 찾는 3초가 판 전체를 빠르게 해요.' : 'Three seconds spent finding zero-room lines speed up the whole board.',
        why: ko ? `거북토끼님은 첫 15칸의 ${P.zeroFirst}%를 여유 0인 줄에서 칠했어요. 확실한 칸부터 놓으면 엇갈리는 줄이 차례로 풀려요. ✕를 줄이는 건 그다음 단계예요.` : `거북토끼 put ${P.zeroFirst}% of their first 15 cells on zero-room lines. Certain cells first make the crossing lines fall in turn. Cutting ✕ comes after.`,
        games: [
          { href: '/nonogram', label: ko ? '노노그램 하러 가기' : 'Play Nonogram', sub: ko ? '15×15 타임 챌린지' : '15×15 time challenge' },
          { href: '/nonogram/guide', label: ko ? '노노그램 공략' : 'Nonogram guide', sub: ko ? '겹침, 끝 밀기, 닿지 않는 칸' : 'Overlap, edge push, unreachable cells' },
        ],
        related: ['ranker-goguma', 'ranker-xogh'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `거북토끼님의 노노그램 15×15 클리어 ${P.clears}판의 칸 순서와 시간.`,
      '비교 표본: 기록 미인정 이력이 없는 다른 플레이어들의 15×15 클리어 2,500판.',
      '"여유"와 겹침의 정의: 노노그램 공략(/nonogram/guide)의 기술과 같아요.',
    ] : [
      `The order and timing of every cell in 거북토끼's ${P.clears} Nonogram 15×15 clears.`,
      'Comparison sample: 2,500 15×15 clears by other players with no flagged records.',
      'Room and overlap are defined as in the Nonogram guide (/nonogram/guide).',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-geobuktokki',
  category: 'players',
  games: ['nonogram'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
