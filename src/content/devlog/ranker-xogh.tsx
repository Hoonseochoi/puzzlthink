// 고수들의 비법: Xogh님의 퍼즐 올라운드 (비나이로, 마슈, 라이트업, 모노레일 …). Aggregates of the player's own clears and
// games and of other players' (2026-12-20). The logic challenge boards are live: technique diagrams, no replay.
import type { DevlogArticle } from './types';
import { type Loc, baseSources, closing, keySection, phaseSection, techs, versus, weekly } from './masters-kit';

const BIN = { clears: 1347, med: 47, best: 27, others: 68, first10: 138, last10: 38, weeks: [63, 47, 42, 41], first: 1.1, firstS: 1.4, burst: 68, burstS: 52, gap: 0.25, gapS: 0.39, pausesS: 1, pair: 40, gapRule: 11, sign: 22, count: 16, other: 10, countLate: 40, countLateS: 36 };
const MAS = { clears: 241, med: 122, best: 49, others: 288, weeks: [274, 191, 133, 99, 87] };
const LIGHT = { clears: 46, med: 31, others: 62 };
const MONO = { games: 43, wins: 43, avg: 54 };
const CARD = { games: 43, wins: 22, avg: 24.7 };
const TOP = { top10: 19, top3: 7 };
const sec = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? 'Xogh님의 퍼즐 올라운드 공략법 — 비나이로·마슈 1위의 바로 시작하고 멈추지 않는 법 | 고수들의 비법' : "Xogh's all-round puzzle playbook: start at once, never stop (#1 in Binairo and Masyu) | Masters' secrets",
      description: ko
        ? `비나이로·마슈 1위, 순위표 ${TOP.top10}곳 10위 안. Xogh님의 기록으로 본 공통 습관(1초 만의 첫 수, 멈춤 0번)과 비나이로·마슈·라이트업·모노레일 게임별 미니 공략.`
        : `#1 in Binairo and Masyu, top 10 on ${TOP.top10} rankings. Xogh's habits across games (a first move in about a second, zero pauses) and mini-guides for Binairo, Masyu, Light Up and Monorail.`,
      keywords: ko ? ['비나이로 공략', '마슈 공략', '라이트업 공략', '모노레일 공략', '퍼즐 잘하는 법', 'Xogh', '고수들의 비법'] : ['Binairo strategy', 'Masyu strategy', 'Light Up tips', 'logic puzzle speed', 'PUZZLTHINK'],
    },
    title: ko ? 'Xogh님의 퍼즐 올라운드 공략법' : "Xogh's all-round puzzle playbook",
    lead: ko ? '특별한 비기보다, 바로 시작하고 멈추지 않는 박자예요.' : 'Not a secret trick: a tempo that starts at once and never stops.',
    intro: ko ? [
      `Xogh님은 **비나이로 1위, 마슈 1위**, 모노레일과 라이트업 2위예요. 10위 안에 든 순위표가 ${TOP.top10}개, 그중 3위 안이 ${TOP.top3}개예요. 비나이로만 ${BIN.clears.toLocaleString('en-US')}판을 풀었어요.`,
      `여러 게임을 잘하는 사람에게는 게임마다 다른 비법이 있을까요? 기록을 보면 오히려 반대예요. 비나이로에서 Xogh님이 쓰는 규칙은 다른 플레이어들과 **거의 똑같은 비율**이에요. 다른 건 박자였어요. 이 글은 게임을 넘어 통하는 세 가지 KEY와 게임별 미니 공략이에요.`,
    ] : [
      `Xogh is **#1 in Binairo and #1 in Masyu**, #2 in Monorail and Light Up, and top 10 on ${TOP.top10} rankings (${TOP.top3} of them top 3). In Binairo alone they have ${BIN.clears.toLocaleString('en-US')} clears.`,
      `Does someone good at many games have a trick for each? The records say the opposite. In Binairo, Xogh uses the rules in **almost exactly the same proportions** as everyone else. What differs is the tempo. Here are three KEYs that carry across games, then a mini-guide per game.`,
    ],
    summary: ko ? `비나이로·마슈 1위, ${TOP.top10}개 순위표 10위 안. 첫 수 1초, 멈춤 0번, 많이 풀며 빨라지기.` : `#1 in Binairo and Masyu, top 10 on ${TOP.top10} boards: a first move in a second, no pauses, getting faster by volume.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '비나이로 클리어 (중앙값)' : 'Binairo clear (median)', me: sec(BIN.med, loc), all: sec(BIN.others, loc) },
            { label: ko ? '마슈 클리어 (중앙값)' : 'Masyu clear (median)', me: sec(MAS.med, loc), all: sec(MAS.others, loc) },
            { label: ko ? '라이트업 클리어 (중앙값)' : 'Light Up clear (median)', me: sec(LIGHT.med, loc), all: sec(LIGHT.others, loc) },
            { label: ko ? '모노레일 어려움 AI 승률' : 'Monorail win rate vs the hard AI', me: `${Math.round((100 * MONO.wins) / MONO.games)}%`, all: `${MONO.avg}%` },
          ], ko ? ['Xogh님', '다른 플레이어'] : ['Xogh', 'others']) },
          { type: 'p', text: ko ? `모노레일은 어려움 AI와 ${MONO.games}판을 둬서 **한 판도 지지 않았어요**. 카드장기도 어려움 AI 상대로 ${CARD.games}판 ${CARD.wins}승(평균 승률 ${CARD.avg}%)이에요.` : `In Monorail they played the hard AI ${MONO.games} times and **never lost**. In Card Janggi it is ${CARD.wins} wins in ${CARD.games} against the hard AI (average ${CARD.avg}%).` },
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-start', title: '판을 열면 1초 안에 첫 수', lead: '전체를 훑어보지 않고, 확실한 곳 하나를 바로 둬요.',
        explain: [
          '퍼즐을 열면 판 전체를 다 읽고 싶어져요. 그런데 첫 수는 판 어디에나 하나쯤 있는 "확실한 수"면 충분해요. 비나이로라면 같은 색 두 칸 옆, 마슈라면 가장자리의 검은 진주예요.',
          '첫 수를 두면 그 옆 칸이 따라 정해지기 시작해요. 판을 읽는 일과 두는 일이 동시에 진행되는 셈이에요.',
        ],
        evidence: `첫 수까지 걸린 시간의 중앙값은 비나이로 **${BIN.first}초**(다른 플레이어 ${BIN.firstS}초), 라이트업 1.3초, 마슈 1.5초, 누리카베 1.5초였어요. 게임이 달라도 1초대로 같아요.`,
        drill: ['다음 판은 시작하자마자 "확실한 수 하나"만 찾아서 두세요. 비나이로: 같은 색이 둘 붙은 곳의 양 끝.', '그 수 옆에서 이어지는 수를 따라가요.', '막히면 그때 판 전체를 훑어요.'],
        mistake: '판 전체를 먼저 읽느라 10초를 쓰는 것. 다 읽고 나도 첫 수는 결국 가장 확실한 한 칸이에요.',
      } : {
        id: 'key-start', title: 'First move within a second', lead: 'No full scan: play one certain cell straight away.',
        explain: [
          'A fresh board tempts you to read all of it. But a first move only needs one certain cell, and every board has one: in Binairo the ends of two same-colour cells, in Masyu a black pearl on the edge.',
          'Once it is down, its neighbours start to follow, so reading the board and playing it happen together.',
        ],
        evidence: `Median time to the first move: Binairo **${BIN.first} s** (others ${BIN.firstS} s), Light Up 1.3 s, Masyu 1.5 s, Nurikabe 1.5 s. Different games, same one-second start.`,
        drill: ['Next board, find just one certain move the moment it opens. In Binairo: both ends of a same-colour pair.', 'Follow the moves that chain from it.', 'Scan the whole board only when stuck.'],
        mistake: 'Spending ten seconds reading the board first. After reading it all, the first move is still the most certain cell.',
      }),
      keySection(loc, 2, ko ? {
        id: 'key-tempo', title: '같은 규칙, 더 빠른 박자', lead: '비법은 새 규칙이 아니라, 아는 규칙을 쉬지 않고 이어 쓰는 거예요.',
        explain: [
          '비나이로의 규칙은 넷이에요. 같은 색 셋 금지(둘 옆 막기, 사이 메우기), 한 줄에 흑백 반반, 그리고 = / × 표시. Xogh님이 정한 칸을 그 순간 어떤 규칙으로 정할 수 있었는지 나눠 보면, 다른 플레이어들과 비율이 거의 같아요.',
          '차이는 시간에 있어요. 수와 수 사이가 짧고, 5초 넘게 멈추는 일이 거의 없어요. 즉 다음 수를 찾는 속도가 빨라요. (짐작이에요: 기록은 수만 보여 주고 시선은 보여 주지 않아요.)',
        ],
        evidence: `비나이로 한 판의 수를 규칙별로 나누면 둘 옆 막기 ${BIN.pair}%, 사이 메우기 ${BIN.gapRule}%, 표시 ${BIN.sign}%, 반반 세기 ${BIN.count}%, 그 밖 ${BIN.other}%로 다른 플레이어 표본과 같았어요. 반면 수 사이 간격 중앙값은 **${BIN.gap}초**(표본 ${BIN.gapS}초), 0.4초 안에 이어진 수는 **${BIN.burst}%**(표본 ${BIN.burstS}%), 5초 넘는 멈춤은 한 판 중앙값 **0번**(표본 ${BIN.pausesS}번)이었어요.`,
        figure: techs([['binPair', ko ? '둘 옆 막기' : 'Block beside a pair'], ['binGap', ko ? '사이 메우기' : 'Fill the gap'], ['binSign', ko ? '= / × 표시' : '= / × signs'], ['binCount', ko ? '반반 세기' : 'Count to half']]),
        caption: ko ? '비나이로 공략의 기본 규칙 그림' : 'The basic rules from the Binairo guide',
        drill: ['한 판을 풀며 규칙을 이 순서로만 찾아요: 둘 옆 → 사이 → 표시 → 반반.', '한 규칙으로 더 둘 곳이 없을 때만 다음 규칙으로 넘어가요.', '세기는 판 끝에 몰아서 해요. Xogh님도 반반 세기의 40%를 마지막 4분의 1에 썼어요(표본 36%).'],
        mistake: '어려운 규칙(남은 두 칸 나누기 같은)을 처음부터 찾는 것. 쉬운 규칙만으로 판의 대부분이 풀려요. 쉬운 걸 빨리 하는 게 먼저예요.',
      } : {
        id: 'key-tempo', title: 'Same rules, faster tempo', lead: 'The secret is not a new rule but using the known ones without a break.',
        explain: [
          'Binairo has four rules: no three in a row (block beside a pair, fill a gap), half black and half white per line, and the = / × signs. Sort each of Xogh\'s cells by the rule that could settle it at that moment, and the proportions match other players.',
          'The difference is time: short gaps between moves and almost no pause over 5 s. They find the next move faster. (An inference: the records show moves, not eyes.)',
        ],
        evidence: `Xogh's Binairo moves by rule: block beside a pair ${BIN.pair}%, fill a gap ${BIN.gapRule}%, signs ${BIN.sign}%, count to half ${BIN.count}%, other ${BIN.other}%, the same as the sample. But the median gap between moves is **${BIN.gap} s** (sample ${BIN.gapS} s), **${BIN.burst}%** of moves come within 0.4 s (sample ${BIN.burstS}%), and the median number of 5 s+ pauses per board is **zero** (sample ${BIN.pausesS}).`,
        figure: techs([['binPair', 'Block beside a pair'], ['binGap', 'Fill the gap'], ['binSign', '= / × signs'], ['binCount', 'Count to half']]),
        caption: 'The basic rules from the Binairo guide',
        drill: ['Solve a board looking for rules in this order only: pair → gap → signs → half.', 'Move to the next rule only when the current one has nothing left.', 'Save counting for the end. Xogh used 40% of their counting in the last quarter (sample 36%).'],
        mistake: 'Hunting for hard rules (like splitting the last two cells) from the start. The easy rules solve most of the board: doing those fast comes first.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-volume', title: '많이 풀며 빨라지기', lead: '첫 주의 시간은 상관없어요. 매주 조금씩 줄어드는지만 봐요.',
        explain: [
          'Xogh님의 기록은 거의 모든 게임에서 첫 주가 가장 느려요. 마슈는 첫 주 4분 34초에서 다섯 번째 주 1분 27초가 됐어요.',
          '게임을 여러 개 잘하는 비결은 "처음부터 잘하기"가 아니라 "빨리 익숙해지기"인 것 같아요. 판을 많이 풀면서 같은 모양을 자주 만나기 때문이에요(짐작이에요).',
        ],
        evidence: `비나이로는 처음 10판 중앙값 ${sec(BIN.first10, 'ko')}에서 마지막 10판 **${sec(BIN.last10, 'ko')}**로 72% 줄었어요. 마슈는 주별 중앙값이 ${MAS.weeks.map((w) => sec(w, 'ko')).join(' → ')}로 매주 줄었어요.`,
        figure: weekly(loc, ko ? 'Xogh님의 마슈 주별 클리어 시간 (중앙값, 초)' : "Xogh's Masyu clear time by week (median, seconds)", MAS.weeks),
        drill: ['새 퍼즐을 시작하면 첫 주에는 시간을 보지 말고 하루 몇 판씩만 풀어요.', '2주째부터 주별 중앙값을 적어 봐요.', '줄지 않는 주가 오면 그 게임 공략의 기술 하나를 골라 그것만 연습해요.'],
        mistake: '첫 판의 시간을 순위표와 비교하고 그만두는 것. Xogh님도 비나이로 첫 10판은 2분이 넘었어요.',
      } : {
        id: 'key-volume', title: 'Get faster by volume', lead: 'Week one\'s time does not matter. Watch only whether it drops each week.',
        explain: [
          'In almost every game, Xogh\'s first week is their slowest. Masyu went from 4:34 in week one to 1:27 in week five.',
          'The trick to being good at many games looks less like "good from the start" and more like "used to it quickly": many boards mean meeting the same shapes often (an inference).',
        ],
        evidence: `Binairo: ${sec(BIN.first10, 'en')} median over the first ten clears, **${sec(BIN.last10, 'en')}** over the last ten, 72% less. Masyu's weekly median fell every week: ${MAS.weeks.map((w) => sec(w, 'en')).join(' → ')}.`,
        figure: weekly(loc, "Xogh's Masyu clear time by week (median, seconds)", MAS.weeks),
        drill: ['In week one of a new puzzle, ignore the clock and solve a few boards a day.', 'From week two, write down the weekly median.', 'When a week does not improve, pick one technique from that game\'s guide and practise only that.'],
        mistake: 'Comparing your first board with the ranking and quitting. Xogh\'s first ten Binairo boards took over two minutes too.',
      }),
      {
        id: 'mini',
        title: ko ? '게임별 미니 공략' : 'Mini-guides by game',
        lead: ko ? '세 KEY 위에, 게임마다 기록으로 보이는 한두 가지를 더했어요.' : 'On top of the three KEYs, one or two things per game from the records.',
        blocks: [
          { type: 'h3', text: ko ? `비나이로 — 1위, ${BIN.clears.toLocaleString('en-US')}판` : `Binairo: #1, ${BIN.clears.toLocaleString('en-US')} clears` },
          { type: 'p', text: ko ? `주별 중앙값 ${BIN.weeks.map((w) => sec(w, 'ko')).join(' → ')}. 쉬운 규칙(둘 옆·사이·표시)으로 판의 4분의 3을 채우고, 반반 세기는 끝에 몰아요(KEY 2). 가장 빠른 판은 ${sec(BIN.best, 'ko')}예요.` : `Weekly median ${BIN.weeks.map((w) => sec(w, 'en')).join(' → ')}. The easy rules (pair, gap, signs) fill three quarters of the board; counting comes at the end (KEY 2). Best: ${sec(BIN.best, 'en')}.` },
          { type: 'h3', text: ko ? `마슈 — 1위, ${MAS.clears}판` : `Masyu: #1, ${MAS.clears} clears` },
          { type: 'p', text: ko ? `중앙값 ${sec(MAS.med, 'ko')}, 다른 플레이어 ${sec(MAS.others, 'ko')}. 마슈는 판이 커서 첫 수가 더 중요해요. 가장자리의 검은 진주(꺾이는 방향이 정해져요)와 흰 진주 줄(셋 이상 나란하면 모두 가로질러요)부터 두면 첫 수가 1초 안에 나와요.` : `Median ${sec(MAS.med, 'en')} vs others' ${sec(MAS.others, 'en')}. Boards are big, so the first move matters more. Black pearls on the edge (their turn is forced) and rows of white pearls (three or more in a line all cross) give a first move inside a second.` },
          { type: 'figure', node: techs([['edgeBlack', ko ? '가장자리 검은 진주' : 'Black pearl on the edge'], ['whiteRow', ko ? '흰 진주 셋이 나란히' : 'Three whites in a row'], ['blackPair', ko ? '검은 진주 둘이 붙으면' : 'Two blacks side by side']]) },
          { type: 'h3', text: ko ? `라이트업 — 2위` : 'Light Up: #2' },
          { type: 'p', text: ko ? `클리어 ${LIGHT.clears}판, 중앙값 ${sec(LIGHT.med, 'ko')}(다른 플레이어 ${sec(LIGHT.others, 'ko')}). 첫 수 1.3초, 5초 넘는 멈춤은 한 판에 1번 안팎이에요. 숫자 칸 둘레의 확실한 전구부터 켜는 KEY 1이 그대로 통해요.` : `${LIGHT.clears} clears, median ${sec(LIGHT.med, 'en')} (others ${sec(LIGHT.others, 'en')}). First move at 1.3 s, about one 5 s+ pause per board. KEY 1 works as is: light the certain bulbs around number cells first.` },
          { type: 'h3', text: ko ? `모노레일 — 2위, 어려움 AI ${MONO.games}전 전승` : `Monorail: #2, ${MONO.games}–0 against the hard AI` },
          { type: 'p', text: ko ? `모노레일은 AI 대국이에요. 어려움 AI의 평균 승률은 ${MONO.avg}%인데 Xogh님은 ${MONO.games}판을 모두 이겼어요. 퍼즐처럼 "확실한 수부터, 쉬지 않고"가 대국에서도 통한 것 같아요(짐작이에요). 자세한 수 읽기는 모노레일 공략을 보세요.` : `Monorail is played against the AI. The hard AI is beaten ${MONO.avg}% of the time on average; Xogh won all ${MONO.games}. "Certain moves first, no stopping" seems to carry into a match too (an inference). See the Monorail guide for reading the moves.` },
        ],
      },
      phaseSection('phases', ko ? '시작·퍼뜨리기·마무리 (퍼즐 공통)' : 'Start, spread, finish (any puzzle)', ko ? '어느 퍼즐이든 Xogh님의 한 판은 이렇게 흘러가요.' : 'In any puzzle, a board of Xogh\'s flows like this.', ko ? [
        { name: '시작', text: ['확실한 칸 하나를 1초 안에(KEY 1). 판을 다 읽지 않아요.'] },
        { name: '퍼뜨리기', text: ['방금 둔 칸에서 이어지는 쉬운 규칙만 계속 써요. 멈춤이 가장 적은 구간이에요(KEY 2).'] },
        { name: '마무리', text: ['세기 같은 무거운 규칙은 남은 칸이 적을 때 써요. 비나이로에서 반반 세기의 40%가 마지막 4분의 1에 있어요.'] },
      ] : [
        { name: 'Start', text: ['One certain cell within a second (KEY 1). No full read.'] },
        { name: 'Spread', text: ['Keep using the easy rules that chain from the last cell. The fewest pauses are here (KEY 2).'] },
        { name: 'Finish', text: ['Heavy rules like counting wait until few cells are left: 40% of Binairo counting happens in the last quarter.'] },
      ]),
      closing(loc, {
        slug: 'ranker-xogh',
        key: ko ? '어려운 규칙을 찾기 전에, 쉬운 규칙을 멈추지 말고.' : 'Before hunting for hard rules, keep the easy ones going.',
        why: ko ? 'Xogh님은 비나이로에서 다른 사람과 같은 규칙을 같은 비율로 썼어요. 다른 건 멈추지 않는 박자였어요. 쉬운 규칙을 빨리 쓰는 연습이 어떤 퍼즐에서든 가장 먼저 통해요.' : 'In Binairo, Xogh used the same rules in the same proportions as everyone else. The difference was a tempo that never stopped. Practising the easy rules fast pays first in any puzzle.',
        games: [
          { href: '/binairo', label: ko ? '비나이로 하러 가기' : 'Play Binairo' },
          { href: '/masyu', label: ko ? '마슈 하러 가기' : 'Play Masyu' },
          { href: '/binairo/guide', label: ko ? '비나이로 공략' : 'Binairo guide' },
          { href: '/masyu/guide', label: ko ? '마슈 공략' : 'Masyu guide' },
        ],
        related: ['ranker-hamster29', 'ranker-geobuktokki'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `Xogh님의 비나이로 클리어 ${BIN.clears.toLocaleString('en-US')}판(수 기록이 있는 판 1,077판), 마슈 ${MAS.clears}판, 라이트업 ${LIGHT.clears}판, 누리카베 53판의 수 순서와 시간, 모노레일·카드장기 AI 대국 기록.`,
      '비교: 기록 미인정 이력이 없는 다른 플레이어들의 같은 게임 클리어(비나이로 규칙 분석은 1,545판 표본).',
      '비나이로 규칙 분류: 각 칸을 그 순간 판에서 정할 수 있었던 가장 쉬운 규칙으로 셌어요.',
    ] : [
      `Move order and timing of Xogh's ${BIN.clears.toLocaleString('en-US')} Binairo clears (1,077 with move records), ${MAS.clears} Masyu, ${LIGHT.clears} Light Up and 53 Nurikabe clears; Monorail and Card Janggi AI games.`,
      'Comparison: other players\' clears of the same games with no flagged records (Binairo rules: a 1,545-clear sample).',
      'Binairo rules: each cell counted under the easiest rule that could settle it on the board at that moment.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-xogh',
  category: 'players',
  games: ['binairo', 'masyu', 'lightup', 'monorail'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
