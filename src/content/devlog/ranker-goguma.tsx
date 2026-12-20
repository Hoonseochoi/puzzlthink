// 고수들의 비법: 고구마말랭이님의 스타배틀 (10×10, 별 하나씩). Aggregates of the player's own clears and of a sample of
// other players' clears (2026-12-20). Challenge boards are live: technique diagrams from the Star Battle guide, no replay.
import type { DevlogArticle } from './types';
import { type Loc, baseSources, closing, keySection, phaseSection, techs, versus, weekly } from './masters-kit';

const P = {
  clears: 1517, med: 44, best: 17, others: 71, first10: 143, last10: 38, q1: 34, q3: 62,
  weeks: [55, 45, 37, 35], weekClears: [448, 578, 162, 329],
  firstMove: 1.8, gap: 0.13, burst: 74, pauses: 1, pauseEarly: 25, wrong: 0, erase: 1, starsEarly: 30, dotsBefore: 20, rankFirst: 0.36, rankLast: 0.58,
};
const S = { firstMove: 2.4, gap: 0.18, burst: 60, pauses: 2, pauseEarly: 40, wrong: 1, erase: 2, starsEarly: 20, dotsBefore: 21, rankFirst: 0.36, rankLast: 0.61 };
const sec = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '고구마말랭이님의 스타배틀 공략법 — 1,517판 1위의 작은 영역, 이른 별, 끊김 없는 박자 | 고수들의 비법' : "고구마말랭이's Star Battle playbook: 1,517 clears at #1 | Masters' secrets",
      description: ko
        ? `스타배틀 1위 고구마말랭이님의 클리어 ${P.clears.toLocaleString('en-US')}판 분석. 처음 10판 ${sec(P.first10, 'ko')} → 마지막 10판 ${sec(P.last10, 'ko')}. 작은 영역부터 좁히기, 틀린 별 0개로 일찍 별 두기, 0.1초대 박자를 따라 해 보세요.`
        : `${P.clears.toLocaleString('en-US')} Star Battle clears by the #1 player: ${sec(P.first10, 'en')} over the first ten, ${sec(P.last10, 'en')} over the last. Small regions first, early stars with none wrong, and a tenth-of-a-second beat.`,
      keywords: ko ? ['스타배틀 공략', '스타배틀 잘하는 법', '스타배틀 빨리 푸는 법', '스타 배틀 퍼즐', '고구마말랭이', '고수들의 비법'] : ['Star Battle strategy', 'how to solve Star Battle fast', 'Two Not Touch tips', 'PUZZLTHINK'],
    },
    title: ko ? '고구마말랭이님의 스타배틀 공략법' : "고구마말랭이's Star Battle playbook",
    lead: ko ? '모두가 아는 순서를, 틀리지 않고, 가장 빠른 박자로.' : 'The order everyone knows, without mistakes, at the fastest beat.',
    intro: ko ? [
      `고구마말랭이님은 스타배틀 순위 **1위**예요. 클리어가 **${P.clears.toLocaleString('en-US')}판**이고, 기록이 있는 25일 동안 하루 평균 60판쯤 풀었어요. 중앙값은 ${sec(P.med, 'ko')}로 다른 플레이어 표본(${sec(P.others, 'ko')})보다 27초 빠르고, 가장 빠른 판은 ${sec(P.best, 'ko')}예요.`,
      `처음부터 빨랐던 건 아니에요. 처음 10판의 중앙값은 ${sec(P.first10, 'ko')}였고, 마지막 10판은 **${sec(P.last10, 'ko')}**예요. 기록을 보면 놀랍게도 별을 두는 순서는 다른 사람들과 거의 같아요. 다른 건 **틀리지 않는다는 것**과 **박자**였어요.`,
    ] : [
      `고구마말랭이 is **#1** on the Star Battle ranking with **${P.clears.toLocaleString('en-US')} clears**, about 60 a day over the 25 days they played. Their median is ${sec(P.med, 'en')}, 27 s faster than the other players' sample (${sec(P.others, 'en')}); their best is ${sec(P.best, 'en')}.`,
      `They were not fast from the start: ${sec(P.first10, 'en')} median over the first ten clears, **${sec(P.last10, 'en')}** over the last ten. Surprisingly, the order they place stars in is almost the same as everyone else's. What differs is that **they don't make mistakes**, and **the beat**.`,
    ],
    summary: ko ? `1위, ${P.clears.toLocaleString('en-US')}판. 처음 10판 ${sec(P.first10, 'ko')} → 마지막 10판 ${sec(P.last10, 'ko')}. 작은 영역부터, 틀린 별 0개, 수 사이 ${P.gap}초.` : `#1 with ${P.clears.toLocaleString('en-US')} clears: ${sec(P.first10, 'en')} → ${sec(P.last10, 'en')}. Small regions first, zero wrong stars, ${P.gap} s between moves.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '클리어 시간 (중앙값)' : 'Clear time (median)', me: sec(P.med, loc), all: sec(P.others, loc) },
            { label: ko ? '수와 수 사이 (중앙값)' : 'Gap between moves (median)', me: `${P.gap}${ko ? '초' : ' s'}`, all: `${S.gap}${ko ? '초' : ' s'}` },
            { label: ko ? '판의 앞 절반에 둔 별' : 'Stars placed in the first half', me: `${P.starsEarly}%`, all: `${S.starsEarly}%` },
            { label: ko ? '정답이 아닌 칸에 둔 별 (한 판)' : 'Stars on a wrong cell (per board)', me: String(P.wrong), all: String(S.wrong) },
          ], ko ? ['고구마말랭이님', '표본'] : ['this player', 'sample']) },
          { type: 'p', text: ko ? '스타배틀 챌린지는 10×10 판에 줄·열·영역마다 별이 하나씩, 별끼리는 대각선으로도 닿으면 안 돼요. "표본"은 기록 미인정 이력이 없는 다른 플레이어들의 클리어 2,500판이에요. 판 크기는 같아요.' : 'The Star Battle challenge is 10×10 with one star per row, column and region, and stars may not touch, even diagonally. "Sample" is 2,500 clears by other players with no flagged records, on the same board size.' },
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-small', title: '작은 영역부터 좁혀요', lead: '별 자리가 적은 영역이 가장 먼저 정해져요.',
        explain: [
          '영역이 작을수록 별이 갈 수 있는 칸이 적어요. 2×2 영역은 어디에 별을 두든 그 둘레 칸들을 동시에 지워요. 그래서 작은 영역 둘레부터 점을 찍으면 다른 영역이 빨리 좁혀져요.',
          '이건 고구마말랭이님만의 비법이 아니라 모든 고수가 하는 기본이에요. 그래서 더 중요해요. 이 순서를 지키지 않으면 아무리 손이 빨라도 따라가기 어려워요.',
        ],
        evidence: `영역을 크기 순으로 0(가장 작음)~1(가장 큼)로 매기면, 고구마말랭이님이 처음 둔 별 4개는 평균 **${P.rankFirst}**, 마지막 4개는 ${P.rankLast}에 있었어요. 표본도 ${S.rankFirst} → ${S.rankLast}로 거의 같아요. 작은 영역이 먼저, 큰 영역이 나중이에요.`,
        figure: techs([['smallRegion', ko ? '작은 영역: 둘레를 먼저 지워요' : 'Small region: clear around it first'], ['lShape', ko ? 'ㄴ자 영역의 공통 칸' : 'The shared cell of an L'], ['confinedRow', ko ? '한 줄에 갇힌 영역' : 'A region inside one row']]),
        caption: ko ? '스타배틀 공략의 기술 그림' : 'Techniques from the Star Battle guide',
        drill: ['판을 열면 가장 작은 영역 세 개를 손가락으로 짚어 보세요.', '그 영역들의 별이 어디에 가든 지워지는 칸(공통 칸)에 점을 찍어요.', '그다음 한 줄 안에 갇힌 영역을 찾아 그 줄의 나머지 칸에 점을 찍어요.'],
        mistake: '큰 영역부터 별을 찾는 것. 큰 영역은 자리가 많아 마지막까지 정해지지 않아요.',
      } : {
        id: 'key-small', title: 'Narrow the small regions first', lead: 'Regions with few possible spots settle first.',
        explain: [
          'The smaller a region, the fewer cells its star can use. Wherever a 2×2 region\'s star goes, it rules out its neighbours. Dotting around the small regions first narrows the others quickly.',
          'This is not 고구마말랭이\'s secret; every strong player does it. That is why it matters: skip this order and fast hands won\'t save you.',
        ],
        evidence: `Rank regions by size from 0 (smallest) to 1 (largest): 고구마말랭이's first four stars sit at **${P.rankFirst}** on average, the last four at ${P.rankLast}. The sample is almost the same (${S.rankFirst} → ${S.rankLast}). Small regions first, big ones last.`,
        figure: techs([['smallRegion', 'Small region: clear around it first'], ['lShape', 'The shared cell of an L'], ['confinedRow', 'A region inside one row']]),
        caption: 'Techniques from the Star Battle guide',
        drill: ['When the board opens, point at the three smallest regions.', 'Dot the cells ruled out wherever their stars go (the shared cells).', 'Then find a region confined to one row and dot the rest of that row.'],
        mistake: 'Looking for stars in the big regions first. They have so many spots they settle last.',
      }),
      keySection(loc, 2, ko ? {
        id: 'key-early', title: '별을 일찍, 그리고 틀리지 않게', lead: '점으로 좁히다가, 자리가 하나 남는 순간 바로 별.',
        explain: [
          '많은 플레이어는 판의 대부분을 점으로 채운 뒤에야 별을 몰아서 둬요. 고구마말랭이님은 별 자리가 하나로 정해지면 그 즉시 둬요. 별 하나는 둘레 8칸과 줄·열·영역을 한꺼번에 지우니까, 일찍 둘수록 남은 판이 빨리 줄어요.',
          '그런데도 틀린 별이 없어요. "일찍"은 "아무 데나"가 아니라 "확실해지는 즉시"예요.',
        ],
        evidence: `판의 앞 절반(시간 기준)에 둔 별이 **${P.starsEarly}%**(표본 ${S.starsEarly}%)예요. 첫 별 전에 찍은 점은 ${P.dotsBefore}개로 표본(${S.dotsBefore}개)과 같아요. 출발은 같은데, 그다음 별이 더 빨리 따라와요. 한 판에서 정답이 아닌 칸에 둔 별은 중앙값 **${P.wrong}개**(표본 ${S.wrong}개), 지운 횟수는 ${P.erase}번(표본 ${S.erase}번)이에요.`,
        figure: techs([['blocker', ko ? '별 하나가 지우는 칸' : 'What one star rules out'], ['twoRows', ko ? '두 줄에 갇힌 두 영역' : 'Two regions in two rows'], ['rowOneRegion', ko ? '한 영역으로 채워진 줄' : 'A row that is one region']]),
        drill: ['별을 하나 두면 둘레 8칸, 같은 줄·열, 같은 영역의 나머지 칸에 바로 점을 찍어요.', '점을 찍을 때마다 "이제 칸이 하나뿐인 영역이나 줄이 생겼나?"를 봐요.', '생겼으면 기다리지 말고 별을 둬요.'],
        mistake: '확실한 별을 미뤄 두고 점만 계속 찍는 것. 별이 지워 줄 칸을 손으로 하나씩 지우게 돼요.',
      } : {
        id: 'key-early', title: 'Stars early, and never wrong', lead: 'Narrow with dots; the moment one spot is left, place the star.',
        explain: [
          'Many players dot most of the board and only then place stars in a batch. 고구마말랭이 places a star the moment its spot is settled. One star clears its eight neighbours plus its row, column and region, so the earlier it lands, the faster the rest shrinks.',
          'And still no wrong stars. "Early" means "as soon as it is certain", not "anywhere".',
        ],
        evidence: `**${P.starsEarly}%** of their stars land in the first half of the solve, by time (sample ${S.starsEarly}%). Dots before the first star: ${P.dotsBefore}, the same as the sample's ${S.dotsBefore}. Same start; the stars that follow come sooner. Median stars on a wrong cell per board: **${P.wrong}** (sample ${S.wrong}); erases: ${P.erase} (sample ${S.erase}).`,
        figure: techs([['blocker', 'What one star rules out'], ['twoRows', 'Two regions in two rows'], ['rowOneRegion', 'A row that is one region']]),
        drill: ['After each star, dot its eight neighbours and the rest of its row, column and region right away.', 'After every dot, ask: is any region or line down to one cell?', 'If so, place the star without waiting.'],
        mistake: 'Holding back a certain star and dotting on. You end up clearing by hand what the star would clear for free.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-beat', title: '0.1초대 박자, 멈춤은 끝에서', lead: '한 판에 멈추는 일은 한 번, 그것도 판 후반에.',
        explain: [
          '고구마말랭이님 수의 4분의 3은 앞 수에서 0.4초 안에 이어져요. 점을 찍는 손이 다음 칸을 찾는 눈보다 늦지 않다는 뜻이에요.',
          '멈추는 일도 적고, 멈추더라도 판 후반이에요. 초반은 KEY 1·2로 생각 없이 풀리고, 마지막 큰 영역 몇 개에서만 잠깐 따져 보는 거예요(짐작이에요).',
        ],
        evidence: `수와 수 사이 중앙값 **${P.gap}초**(표본 ${S.gap}초), 0.4초 안에 이어진 수 **${P.burst}%**(표본 ${S.burst}%). 5초 넘게 멈춘 횟수는 한 판 중앙값 ${P.pauses}번(표본 ${S.pauses}번)이고, 그 멈춤이 판 앞 절반에 있었던 비율은 ${P.pauseEarly}%(표본 ${S.pauseEarly}%)예요. 첫 수까지는 ${P.firstMove}초(표본 ${S.firstMove}초)예요.`,
        drill: ['다음 판은 첫 수를 2초 안에 두세요. 가장 작은 영역 둘레의 점이면 충분해요.', '점은 드래그로 줄째 찍어요.', '멈추고 싶어지면 그게 판 후반인지 보세요. 초반에 멈췄다면 KEY 1의 순서를 놓친 거예요.'],
        mistake: '판을 열자마자 전체를 오래 훑는 것. 고구마말랭이님의 멈춤은 대부분 판 후반에 있어요.',
      } : {
        id: 'key-beat', title: 'A tenth-of-a-second beat, pauses at the end', lead: 'One pause per board, and late in it.',
        explain: [
          'Three quarters of 고구마말랭이\'s moves follow the last within 0.4 s: the hand placing dots never waits for the eye finding the next cell.',
          'Pauses are rare, and when they come they come late. KEYs 1 and 2 carry the opening without thought; only the last big regions need a moment (an inference).',
        ],
        evidence: `Median gap between moves **${P.gap} s** (sample ${S.gap} s); **${P.burst}%** of moves within 0.4 s (sample ${S.burst}%). Median 5 s+ pauses per board: ${P.pauses} (sample ${S.pauses}), with ${P.pauseEarly}% of them in the first half (sample ${S.pauseEarly}%). First move at ${P.firstMove} s (sample ${S.firstMove} s).`,
        drill: ['Make your first move within two seconds next board: a dot around the smallest region will do.', 'Drag dots a line at a time.', 'When you want to stop, check whether it is late in the board. Stopping early means KEY 1\'s order slipped.'],
        mistake: 'Scanning the whole board at length the moment it opens. 고구마말랭이\'s pauses are mostly late in the board.',
      }),
      phaseSection('phases', ko ? '시작·퍼뜨리기·마무리' : 'Start, spread, finish', ko ? '고구마말랭이님의 한 판을 세 구간으로 나누면 이래요.' : 'One board in three parts.', ko ? [
        { name: '시작 — 작은 영역 둘레에 점 20개', text: [`첫 수 ${P.firstMove}초. 가장 작은 영역들과 한 줄에 갇힌 영역 둘레에 점을 찍어요(KEY 1). 첫 별까지 점은 약 ${P.dotsBefore}개, 시간은 판의 15% 지점이에요.`] },
        { name: '퍼뜨리기 — 별, 점, 별', text: ['자리가 하나 남은 영역에 별을 두고 바로 둘레를 점으로 지워요(KEY 2). 별 하나가 다음 별을 부르는 구간이라 가장 빨라요.'] },
        { name: '마무리 — 큰 영역 몇 개', text: ['남은 큰 영역은 두 줄씩 묶어 보면 자리가 정해져요. 멈춤이 있다면 대부분 여기예요(KEY 3).'] },
      ] : [
        { name: 'Start: about 20 dots around small regions', text: [`First move at ${P.firstMove} s. Dot around the smallest regions and regions confined to a row (KEY 1). About ${P.dotsBefore} dots and 15% of the solve before the first star.`] },
        { name: 'Spread: star, dots, star', text: ['Place a star in any region down to one spot and clear its surroundings at once (KEY 2). One star calls the next: the fastest part.'] },
        { name: 'Finish: the last big regions', text: ['Look at the remaining big regions two rows at a time to settle them. Any pause is usually here (KEY 3).'] },
      ]),
      {
        id: 'growth',
        title: ko ? '1,517판이 만든 변화' : 'What 1,517 boards changed',
        lead: ko ? '처음 10판과 마지막 10판 사이, 시간이 4분의 1이 됐어요.' : 'Between the first ten boards and the last ten, the time fell to a quarter.',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '고구마말랭이님의 주별 클리어 시간 (중앙값, 초)' : "고구마말랭이's clear time by week (median, seconds)", P.weeks) },
          { type: 'p', text: ko ? `주별 클리어 수는 ${P.weekClears.join(' · ')}판이에요. 첫 주에 이미 448판을 풀었어요. 처음 10판은 ${sec(P.first10, 'ko')}였지만 첫 주 전체의 중앙값은 ${sec(P.weeks[0], 'ko')}예요. 첫 주 안에 크게 빨라졌다는 뜻이에요. 이후 3주 동안은 매주 몇 초씩 줄었어요. 판의 절반은 ${sec(P.q1, 'ko')}~${sec(P.q3, 'ko')} 사이에 끝나요.` : `Weekly clears: ${P.weekClears.join(' · ')}. They solved 448 boards in week one alone. Their first ten took ${sec(P.first10, 'en')}, yet week one's median was ${sec(P.weeks[0], 'en')}: most of the speed came inside that first week. The next three weeks each shaved off a few seconds. Half their boards finish between ${sec(P.q1, 'en')} and ${sec(P.q3, 'en')}.` },
        ],
      },
      closing(loc, {
        slug: 'ranker-goguma',
        key: ko ? '자리가 하나 남는 순간, 기다리지 말고 별.' : 'The moment one spot is left, place the star.',
        why: ko ? `별을 두는 순서는 1위도 다른 사람과 같아요. 다른 건 확실해진 별을 바로 둔다는 것(앞 절반에 ${P.starsEarly}%)과, 그런데도 틀리지 않는다는 것(틀린 별 ${P.wrong}개)이에요.` : `The #1 player's star order is the same as everyone's. The difference: certain stars go down at once (${P.starsEarly}% in the first half), and none are wrong (${P.wrong} per board).`,
        games: [
          { href: '/star-battle', label: ko ? '스타배틀 하러 가기' : 'Play Star Battle', sub: ko ? '10×10 타임 챌린지' : '10×10 time challenge' },
          { href: '/star-battle/guide', label: ko ? '스타배틀 공략' : 'Star Battle guide', sub: ko ? '작은 영역, ㄴ자, 두 줄 묶기' : 'Small regions, L-shapes, two rows' },
        ],
        related: ['ranker-hamster29', 'ranker-geobuktokki'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `고구마말랭이님의 스타배틀 10×10 클리어 ${P.clears.toLocaleString('en-US')}판의 칸 순서와 시간.`,
      '비교 표본: 기록 미인정 이력이 없는 다른 플레이어들의 10×10 클리어 2,500판(시간 비교는 전체 클리어의 중앙값).',
      '영역 크기 순위, 별·점 판정: 각 판의 정답과 영역을 다시 만들어 셌어요.',
    ] : [
      `The order and timing of every cell in 고구마말랭이's ${P.clears.toLocaleString('en-US')} Star Battle 10×10 clears.`,
      'Comparison sample: 2,500 10×10 clears by other players with no flagged records (times: the median of all their clears).',
      'Region size ranks and star/dot checks: each board\'s answer and regions were rebuilt for the count.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-goguma',
  category: 'players',
  games: ['starbattle'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
