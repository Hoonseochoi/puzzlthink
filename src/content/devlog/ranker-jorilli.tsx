// 고수들의 비법: 조릴리님의 컬러링크 (7×7). Aggregates of the player's own clears and of a sample of other players'
// clears (2026-12-20). Challenge boards are live: technique diagrams from the Color Link guide, no replay.
import type { DevlogArticle } from './types';
import { type Loc, baseSources, closing, keySection, phaseSection, techs, versus } from './masters-kit';

const P = { clears: 2252, days: 9, maxDay: 429, med: 11.0, best: 5.1, q1: 9.1, q3: 14.1, first10: 12.1, last10: 11.6, under10: 37, firstMove: 1.1, strokes: 10, perPair: 1.43, edgeStart: 92, gap: 0.12, burst: 81, erase: 0 };
const S = { med: 19.5, firstMove: 1.7, strokes: 13, perPair: 1.86, edgeStart: 88, gap: 0.17, burst: 74, erase: 1 };
const s1 = (x: number, loc: Loc) => (loc === 'ko' ? `${x}초` : `${x} s`);

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '조릴리님의 컬러링크 공략법 — 11초에 끝내는 한 획 한 쌍 | 고수들의 비법' : "조릴리's Color Link playbook: one stroke per pair, done in 11 seconds | Masters' secrets",
      description: ko
        ? `컬러링크 1위 조릴리님의 클리어 ${P.clears.toLocaleString('en-US')}판 분석. 중앙값 ${s1(P.med, 'ko')}, 판의 37%가 10초 안. 가장자리 쌍부터 한 획에 긋기, 지우지 않기, 늘 같은 시간에 끝내는 법.`
        : `${P.clears.toLocaleString('en-US')} Color Link clears by the #1 player: median ${s1(P.med, 'en')}, 37% under ten seconds. Edge pairs first in one stroke, no erasing, the same time every board.`,
      keywords: ko ? ['컬러링크 공략', '컬러링크 잘하는 법', '플로우 퍼즐 공략', '선 잇기 퍼즐', '조릴리', '고수들의 비법'] : ['Color Link strategy', 'Flow puzzle tips', 'number link puzzle', 'PUZZLTHINK'],
    },
    title: ko ? '조릴리님의 컬러링크 공략법' : "조릴리's Color Link playbook",
    lead: ko ? '한 쌍은 한 번에, 지우지 않고, 언제나 11초 안팎.' : 'Each pair in one go, no erasing, always around 11 seconds.',
    intro: ko ? [
      `조릴리님은 컬러링크 순위 **1위**예요. 클리어 **${P.clears.toLocaleString('en-US')}판**을 ${P.days}일 동안 풀었어요. 많은 날은 하루에 ${P.maxDay}판이에요. 중앙값은 **${s1(P.med, 'ko')}**로 다른 플레이어(${s1(S.med, 'ko')})보다 8초 넘게 빠르고, 판의 ${P.under10}%를 10초 안에 끝내요. 가장 빠른 판은 ${s1(P.best, 'ko')}예요.`,
      `조릴리님의 기록은 다른 랭커들과 한 가지가 달라요. **처음부터 빨랐어요.** 처음 10판 중앙값이 ${s1(P.first10, 'ko')}, 마지막 10판이 ${s1(P.last10, 'ko')}예요. 그래서 이 글은 "어떻게 빨라졌나"보다 "어떻게 늘 빠른가"를 다뤄요.`,
    ] : [
      `조릴리 is **#1** on the Color Link ranking with **${P.clears.toLocaleString('en-US')} clears** over ${P.days} days, up to ${P.maxDay} in a day. Their median is **${s1(P.med, 'en')}**, over eight seconds faster than others (${s1(S.med, 'en')}), and ${P.under10}% of boards take under ten seconds. Best: ${s1(P.best, 'en')}.`,
      `Their record differs from the other rankers in one way: **they were fast from the start.** ${s1(P.first10, 'en')} median over the first ten clears, ${s1(P.last10, 'en')} over the last ten. So this post is less "how they got fast" and more "how they stay fast".`,
    ],
    summary: ko ? `1위, ${P.clears.toLocaleString('en-US')}판, 중앙값 ${s1(P.med, 'ko')}. 한 판 ${P.strokes}획, 지운 횟수 0번, 판의 절반이 ${P.q1}~${P.q3}초.` : `#1 with ${P.clears.toLocaleString('en-US')} clears, median ${s1(P.med, 'en')}: ${P.strokes} strokes a board, zero erases, half the boards in ${P.q1}–${P.q3} s.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '클리어 시간 (중앙값)' : 'Clear time (median)', me: s1(P.med, loc), all: s1(S.med, loc) },
            { label: ko ? '한 판에 그은 획 수' : 'Strokes per board', me: String(P.strokes), all: String(S.strokes) },
            { label: ko ? '첫 획까지' : 'Time to the first stroke', me: s1(P.firstMove, loc), all: s1(S.firstMove, loc) },
            { label: ko ? '지운 횟수 (한 판)' : 'Erases per board', me: String(P.erase), all: String(S.erase) },
          ], ko ? ['조릴리님', '표본'] : ['this player', 'sample']) },
          { type: 'p', text: ko ? '컬러링크 챌린지는 7×7 판에 같은 색 점 7쌍을 선으로 잇고, 모든 칸을 채우는 퍼즐이에요. "표본"은 기록 미인정 이력이 없는 다른 플레이어들의 클리어 2,500판, "획"은 손가락을 떼지 않고 그은 한 번이에요.' : 'The Color Link challenge joins 7 same-colour pairs on a 7×7 board so that every cell is filled. "Sample" is 2,500 clears by other players with no flagged records; a "stroke" is one drag without lifting your finger.' },
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-stroke', title: '한 쌍은 한 획에', lead: '선을 긋기 시작하면 끝점까지 손을 떼지 않아요.',
        explain: [
          '7쌍을 잇는 데 필요한 획은 이론상 7번이에요. 중간에 손을 떼고 다시 그으면 그만큼 시간이 들고, 어디까지 그었는지 다시 봐야 해요.',
          '조릴리님은 대부분의 쌍을 한 번, 길어도 두 번에 그어요. 긋기 전에 길이 머릿속에 그려져 있다는 뜻이에요(짐작이에요).',
        ],
        evidence: `한 판에 그은 획은 중앙값 **${P.strokes}번**(표본 ${S.strokes}번), 쌍 하나에 ${P.perPair}획(표본 ${S.perPair}획)이에요. 수 사이 간격 중앙값은 ${P.gap}초(표본 ${S.gap}초), 0.4초 안에 이어진 수가 ${P.burst}%(표본 ${S.burst}%)예요.`,
        figure: techs([['linkFill', ko ? '구석을 도는 한 획' : 'One stroke round the corner'], ['linkEdge', ko ? '가장자리를 따라 한 획' : 'One stroke along the edge']]),
        caption: ko ? '컬러링크 공략의 기술 그림' : 'Techniques from the Color Link guide',
        drill: ['다음 판은 긋기 전에 1초만 쓰세요. 첫 쌍의 길을 눈으로 따라가요.', '긋기 시작하면 끝점까지 손을 떼지 않아요.', '중간에 멈추고 싶어지면 그 쌍은 나중으로 미루고 다른 쌍부터 그어요.'],
        mistake: '선을 조금 긋고, 보고, 또 조금 긋는 것. 손을 뗄 때마다 판을 다시 읽어야 해요.',
      } : {
        id: 'key-stroke', title: 'One stroke per pair', lead: 'Once a line starts, the finger stays down until the far end.',
        explain: [
          'Joining 7 pairs takes 7 strokes in theory. Every lift and restart costs time, and a look to see where you stopped.',
          '조릴리 draws most pairs in one stroke, two at most. The route seems to be in their head before they draw (an inference).',
        ],
        evidence: `Median strokes per board: **${P.strokes}** (sample ${S.strokes}); ${P.perPair} per pair (sample ${S.perPair}). Median gap between moves ${P.gap} s (sample ${S.gap} s); ${P.burst}% of moves within 0.4 s (sample ${S.burst}%).`,
        figure: techs([['linkFill', 'One stroke round the corner'], ['linkEdge', 'One stroke along the edge']]),
        caption: 'Techniques from the Color Link guide',
        drill: ['Spend one second before drawing your next board: trace the first pair\'s route with your eyes.', 'Once you start, don\'t lift until the far end.', 'If you want to stop halfway, leave that pair for later and draw another first.'],
        mistake: 'Draw a bit, look, draw a bit more. Every lift means reading the board again.',
      }),
      keySection(loc, 2, ko ? {
        id: 'key-edge', title: '가장자리 쌍부터, 1초 안에', lead: '판 가장자리에 붙은 쌍은 길이 하나뿐인 경우가 많아요.',
        explain: [
          '가장자리에 있는 점은 갈 수 있는 방향이 적어요. 두 점이 모두 가장자리에 있으면 대개 가장자리를 따라가는 길이 정답이에요. 그래서 첫 획으로 가장 안전해요.',
          '첫 획이 들어가면 판이 좁아져서 다음 쌍의 길도 보이기 시작해요.',
        ],
        evidence: `첫 획까지 걸린 시간의 중앙값은 **${s1(P.firstMove, 'ko')}**(표본 ${s1(S.firstMove, 'ko')})예요. 첫 획으로 그은 쌍이 가장자리 점을 가진 경우가 ${P.edgeStart}%(표본 ${S.edgeStart}%)예요. 쌍을 긋는 순서는 길이와 상관없이 표본과 비슷했어요. 짧은 쌍부터 긋지는 않아요.`,
        figure: techs([['linkEdge', ko ? '가장자리 두 점: 가장자리를 따라' : 'Two edge dots: follow the edge'], ['linkCorner', ko ? '구석 칸을 채우는 쌍' : 'The pair that fills a corner']]),
        drill: ['판을 열면 두 점이 모두 가장자리에 있는 쌍을 찾아요.', '그 쌍을 가장자리를 따라 한 획에 그어요.', '그다음 구석 칸을 채울 수 있는 쌍이 하나뿐인 곳을 찾아요.'],
        mistake: '가장 짧아 보이는 쌍부터 긋는 것. 짧은 쌍이 가운데를 가로질러 다른 쌍의 길을 막는 경우가 많아요.',
      } : {
        id: 'key-edge', title: 'Edge pairs first, within a second', lead: 'Pairs on the board\'s edge often have only one route.',
        explain: [
          'An edge dot has fewer directions to go. When both dots of a pair are on the edge, the route along the edge is usually right, which makes it the safest first stroke.',
          'Once it is in, the board narrows and the next pairs\' routes start to show.',
        ],
        evidence: `Median time to the first stroke: **${s1(P.firstMove, 'en')}** (sample ${s1(S.firstMove, 'en')}). The first pair drawn had a dot on the edge ${P.edgeStart}% of the time (sample ${S.edgeStart}%). Their pair order is otherwise like the sample's regardless of length: they don't draw the short pairs first.`,
        figure: techs([['linkEdge', 'Two edge dots: follow the edge'], ['linkCorner', 'The pair that fills a corner']]),
        drill: ['When the board opens, find a pair with both dots on the edge.', 'Draw it along the edge in one stroke.', 'Then look for a corner cell only one pair can fill.'],
        mistake: 'Drawing the shortest-looking pair first. Short pairs often cut across the middle and block other routes.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-noerase', title: '지우지 않고, 늘 같은 시간에', lead: '확실한 길만 긋기 때문에 지울 일이 없어요.',
        explain: [
          '컬러링크에서 선을 지우고 다시 긋는 건 두 배의 시간이에요. 조릴리님의 한 판에는 지운 흔적이 거의 없어요.',
          '그래서 시간이 고르게 나와요. 운 좋은 판과 나쁜 판의 차이가 작아요. 빠른 기록은 가장 좋은 판이 아니라 평소 판에서 나와요.',
        ],
        evidence: `지운 횟수는 한 판 중앙값 **${P.erase}번**(표본 ${S.erase}번)이에요. 판의 절반이 **${P.q1}~${P.q3}초** 사이에 끝나요(간격 5초). ${P.clears.toLocaleString('en-US')}판 동안 처음 10판(${s1(P.first10, 'ko')})과 마지막 10판(${s1(P.last10, 'ko')})의 차이가 1초도 안 돼요.`,
        drill: ['10판을 연달아 풀고 시간을 적어요. 가장 느린 판과 가장 빠른 판의 차이를 봐요.', '느린 판에서 지운 곳이 있었는지 떠올려요.', '지운 쌍이 있다면 다음엔 그 쌍을 마지막에 그어요. 남은 칸이 적으면 길이 하나로 정해져요.'],
        mistake: '빨리 긋다가 막혀서 지우는 것. 한 쌍을 지우면 그 쌍이 지나간 칸을 다시 읽어야 해서, 몇 초가 그냥 사라져요.',
      } : {
        id: 'key-noerase', title: 'No erasing, the same time every board', lead: 'Only certain routes get drawn, so nothing needs erasing.',
        explain: [
          'Erasing and redrawing a line in Color Link doubles its cost. 조릴리\'s boards show almost no erasing.',
          'So their times are even: little gap between lucky and unlucky boards. Their fast record comes from ordinary boards, not one great one.',
        ],
        evidence: `Median erases per board: **${P.erase}** (sample ${S.erase}). Half their boards finish within **${P.q1}–${P.q3} s**, a five-second band. Over ${P.clears.toLocaleString('en-US')} boards, the first ten (${s1(P.first10, 'en')}) and the last ten (${s1(P.last10, 'en')}) differ by under a second.`,
        drill: ['Solve ten boards in a row and write down the times. Look at the gap between slowest and fastest.', 'On the slow ones, recall whether you erased anything.', 'If a pair got erased, draw it last next time: with few cells left, its route is forced.'],
        mistake: 'Drawing fast, getting stuck and erasing. Erase a pair and you must reread every cell it crossed, and seconds vanish.',
      }),
      phaseSection('phases', ko ? '시작·퍼뜨리기·마무리' : 'Start, spread, finish', ko ? '한 판을 셋으로 나누면 이래요.' : 'One board in three parts.', ko ? [
        { name: '시작 — 첫 획', text: ['첫 획까지 1.1초. 가장자리에 붙은 쌍을 가장자리를 따라 한 획에(KEY 2).'] },
        { name: '퍼뜨리기 — 한 쌍씩', text: ['첫 획이 좁혀 준 판에서, 길이 하나로 보이는 쌍을 차례로 한 획씩(KEY 1). 선을 긋는 수 사이 간격이 0.1초대예요.'] },
        { name: '마무리 — 남은 칸 채우기', text: ['남은 칸이 적으면 남은 쌍의 길은 대개 하나로 정해져요. 지울 일이 없는 구간이에요(KEY 3).'] },
      ] : [
        { name: 'Start: the first stroke', text: ['1.1 s to the first stroke: an edge pair along the edge, in one go (KEY 2).'] },
        { name: 'Spread: one pair at a time', text: ['On the board the first stroke narrowed, draw the pairs whose route is clear one stroke at a time (KEY 1), with about a tenth of a second between moves.'] },
        { name: 'Finish: fill what is left', text: ['With few cells left, the last pairs usually have a single route. Nothing to erase (KEY 3).'] },
      ]),
      closing(loc, {
        slug: 'ranker-jorilli',
        key: ko ? '긋기 전에 길을 보고, 긋기 시작하면 끝까지.' : 'See the route before you draw; once you start, go to the end.',
        why: ko ? `조릴리님의 한 판은 ${P.strokes}획이에요. 7쌍에 거의 한 획씩이에요. 손을 떼지 않으니 판을 다시 읽을 일이 없고, 지울 일도 없어요.` : `조릴리 uses ${P.strokes} strokes a board: nearly one per pair for 7 pairs. No lifting means no rereading, and no erasing.`,
        games: [
          { href: '/color-link', label: ko ? '컬러링크 하러 가기' : 'Play Color Link', sub: ko ? '7×7 타임 챌린지' : '7×7 time challenge' },
          { href: '/color-link/guide', label: ko ? '컬러링크 공략' : 'Color Link guide', sub: ko ? '가장자리, 구석, 채우기' : 'Edges, corners, filling' },
        ],
        related: ['ranker-goguma', 'ranker-xogh'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `조릴리님의 컬러링크 7×7 클리어 ${P.clears.toLocaleString('en-US')}판의 선 순서와 시간.`,
      '비교 표본: 기록 미인정 이력이 없는 다른 플레이어들의 7×7 클리어 2,500판(시간 비교는 전체 클리어의 중앙값).',
      '쌍과 가장자리 판정: 각 판의 정답을 다시 만들어 셌어요.',
    ] : [
      `The order and timing of every line in 조릴리's ${P.clears.toLocaleString('en-US')} Color Link 7×7 clears.`,
      'Comparison sample: 2,500 7×7 clears by other players with no flagged records (times: the median of all their clears).',
      'Pairs and edges: each board\'s answer was rebuilt for the count.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-jorilli',
  category: 'players',
  games: ['colorlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
