// 왜 질까: 육각 슬리더링크. A game with few records yet, said so in the text; the order by number is the solid part.
import type { DevlogArticle } from './types';
import type { ReactNode } from 'react';
import LogicDiagram, { type HexFigure } from '@/components/logic/LogicDiagram';
import { PairedBars } from '@/components/devlog/figures';
import { type Loc, checklist, losingSources, waySection } from './losing-kit';

/** Small hex diagrams side by side, each with its caption. */
function hexes(items: [string, HexFigure, string][]): ReactNode {
  return (
    <div className="not-prose grid gap-3 sm:grid-cols-3">
      {items.map(([id, fig, cap]) => (
        <figure key={id} className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
          <div className="mx-auto max-w-[190px]"><LogicDiagram fig={fig} label={cap} id={`lose-hex-${id}`} /></div>
          <figcaption className="mt-2 break-keep text-center text-[12.5px] font-bold leading-5 text-white/70">{cap}</figcaption>
        </figure>
      ))}
    </div>
  );
}
const TRIO: HexFigure['cells'] = [[0, 0, 1], [0, -1], [1, -1]];
const starts = (loc: Loc) => hexes([
  ['one', { kind: 'hex', cells: [[0, 0, 1]], bad: [[0, 0]] }, loc === 'ko' ? '흔한 실수: 1 옆에 첫 선. 여섯 변 중 맞는 변은 하나뿐이에요.' : 'The mistake: a first line on a 1. Only one of its six sides is right.'],
  ['zero', { kind: 'hex', cells: [[0, 0, 5], [1, 0, 0]], freshCrosses: [[0, 1]] }, loc === 'ko' ? '먼저 볼 곳: 5 옆의 0. 둘이 맞댄 변은 ✕예요.' : 'Look here first: a 0 beside a 5. The side they share is a ✕.'],
  ['five', { kind: 'hex', cells: [[0, 0, 5], [1, 0, 0]], crosses: [[0, 1]], fresh: [[0, 0], [0, 2], [0, 3], [0, 4], [0, 5]] }, loc === 'ko' ? '그러면 5의 나머지 다섯 변은 모두 선. 찍은 게 하나도 없어요.' : 'So the other five sides of the 5 are all lines, without a single guess.'],
]);
const fork = (loc: Loc) => hexes([
  ['fork', { kind: 'hex', cells: TRIO, lines: [[0, 5]] }, loc === 'ko' ? '상황: 1의 왼쪽 위 변을 지난 선이 점에 닿았어요. 오른쪽 아래와 위, 길이 둘이에요.' : 'Position: a line on the 1 reaches a dot. It can go down along the 1, or up.'],
  ['wrong', { kind: 'hex', cells: TRIO, lines: [[0, 5]], bad: [[0, 0]] }, loc === 'ko' ? '흔한 실수: 칸을 따라 도는 느낌으로 그었어요. 1에 선이 둘이 돼요.' : 'The mistake: following the cell round. Now the 1 has two lines.'],
  ['cross', { kind: 'hex', cells: TRIO, lines: [[0, 5]], freshCrosses: [[0, 0]], fresh: [[1, 1]] }, loc === 'ko' ? '이렇게: 1은 이미 찼으니 남은 변에 ✕. 그러면 길은 위쪽 하나예요.' : 'Better: the 1 is full, so cross its other side. Only the way up is left.'],
]);
const chart = (loc: Loc) => {
  const ko = loc === 'ko';
  return <PairedBars title={ko ? '아무 선과도 안 닿은 새 선이 맞은 비율' : 'Right first lines (touching no other line)'} bins={ko ? ['5 옆', '4 옆', '3 옆', '2 옆', '1 옆'] : ['By a 5', 'By a 4', 'By a 3', 'By a 2', 'By a 1']}
    a={[97, 91, 81, 70, 55]} b={[83, 67, 50, 33, 17]} labels={ko ? ['실제 기록', '눈 감고 골랐다면'] : ['In the records', 'Picked blindly']}
    note={ko ? '옆에 숫자가 여럿이면 가장 큰 숫자로 나눴어요. "눈 감고"는 그 칸의 여섯 변 중 아무거나 골랐을 때의 계산값이에요.' : 'Sorted by the largest number beside the line. "Picked blindly" is simple arithmetic: any one of the six sides.'} />;
};

const article: DevlogArticle = {
  slug: 'lose-hex-slitherlink', category: 'losing', games: ['hexslither'], published: '2026-12-26', updated: '2026-12-26',
  ko: {
    meta: {
      title: '육각 슬리더링크 막히는 이유 — 1 옆의 첫 선은 절반만 맞아요 | PUZZLTHINK',
      description: '육각 슬리더링크에서 첫 선을 어디에 그어야 할까요? 플레이 기록을 숫자별로 나눠 보니 5 옆은 97%, 1 옆은 55%만 맞았어요. 시작하는 자리와 ✕로 갈림길을 푸는 법을 그림으로 설명해요.',
      keywords: ['육각 슬리더링크', '육각 슬리더링크 푸는 법', '헥사 슬리더링크', '육각 슬리더링크 공략', 'Hex Slitherlink', '슬리더링크 육각형', '육각 슬리더링크 막힐 때'],
    },
    title: '육각 슬리더링크, 1 옆의 첫 선은 절반만 맞아요',
    lead: '어디서 시작하느냐가 어떻게 푸느냐보다 먼저예요.',
    intro: [
      '육각 슬리더링크는 칸마다 변이 여섯 개예요. 네모판에 익숙한 사람도 첫 선을 어디에 그을지부터 망설여요. 그래서 "아무 선과도 안 닿은 새 선", 그러니까 **새로 시작한 자리**만 모아 숫자별로 나눠 봤어요.',
      '미리 말해 둘게요. 이 게임은 **아직 기록이 적어요.** 그래서 이 글은 뚜렷하게 보이는 것만 다루고, 흐릿한 건 흐릿하다고 적었어요.',
    ],
    summary: '새로 시작한 선은 5 옆이면 97%, 1 옆이면 55%만 맞아요. 작은 숫자는 선보다 ✕로 쓰는 게 좋아요.',
    sections: [
      waySection('ko', 1, {
        id: 'small-number', title: '작은 숫자 옆에서 시작해요', lead: '숫자가 작을수록 첫 선은 도박에 가까워요.',
        text: ['숫자는 다 힌트니까 어디서 시작해도 비슷할 것 같죠. 하지만 1은 "여섯 변 중 다섯은 아니다"라는 말이고, 5는 "여섯 변 중 다섯은 맞다"라는 말이에요.'],
        basis: [['rec', '새로 시작한 선이 맞은 비율은 5 옆 97%, 4 옆 91%, 3 옆 81%, 2 옆 70%, 1 옆 55%였어요. 푼 판과 그만둔 판 모두 이 순서가 그대로였어요.']],
        chart: chart('ko'),
        figure: starts('ko'),
        why: ['1이나 2도 숫자라서 "단서가 있는 곳"으로 보여요. 그런데 그 단서는 선보다 **✕를 그으라는 단서**에 가까워요.'],
        instead: ['판을 열면 0과 5부터 찾아요. 둘이 붙어 있으면 그 자리가 시작점이에요.', '작은 숫자에는 이미 선이 있는지 봐요. 1에 선이 하나 있으면 나머지 다섯 변은 모두 ✕예요.', '1 옆에 선부터 긋고 싶어지면, 옆 칸의 큰 숫자로 눈을 옮겨요.'],
      }),
      waySection('ko', 2, {
        id: 'no-cross', title: '✕를 안 긋고 갈림길을 만나요', lead: '육각판의 갈림길은 ✕ 하나면 끝나요.',
        text: ['육각판에서는 한 점에 변이 셋만 모여요. 선 끝이 점에 닿으면 남은 길은 많아야 둘이에요. 그중 하나에 ✕가 있으면 답은 저절로 정해져요.'],
        basis: [
          ['rec', '길이 하나인 선 끝은 99% 넘게 맞고, 둘이면 87~90%예요. 표시 중 ✕의 비중은 푼 판이 38%, 그만둔 판이 23%였어요. 다만 푼 사람이 아직 적어서, ✕를 많이 그어서 풀렸다고까지는 말할 수 없어요.'],
          ['read', '세 변이 모인 점에서는 ✕ 하나가 선 하나만큼의 정보예요. 네모판의 네 변짜리 점보다 ✕의 값이 커요.'],
        ],
        figure: fork('ko'),
        why: ['✕는 고리의 일부가 아니라서 그어도 나아간 느낌이 안 들어요. 그래서 "나중에"로 밀리는데, 정작 갈림길에 서면 그 ✕가 없어서 찍게 돼요.'],
        instead: ['숫자가 꽉 찬 칸은 그 자리에서 남은 변을 모두 ✕로 닫아요.', '0은 보자마자 여섯 변에 ✕.', '선 끝이 갈림길이면, 두 길에 닿은 칸의 숫자가 이미 찼는지부터 봐요.'],
      }),
      checklist('ko', {
        items: ['0과 5를 먼저 다 찾았나?', '지금 긋는 첫 선, 옆 숫자가 1이나 2는 아닌가?', '꽉 찬 숫자의 남은 변에 ✕를 다 그었나?', '이 점의 세 변 중 ✕가 있는 변은 없나?'],
        limits: '아직 기록이 적은 게임이라 푼 판과 그만둔 판의 차이는 참고만 해 주세요. 숫자별 순서는 뚜렷하지만 정확한 퍼센트는 기록이 쌓이면 조금 달라질 수 있어요.',
        links: [{ href: '/hex-slitherlink', label: '육각 슬리더링크 풀기' }, { href: '/hex-slitherlink/guide', label: '육각 슬리더링크 공략', sub: '안팎 칠하기까지' }, { href: '/devlog/lose-slitherlink', label: '슬리더링크, 조용한 판이 이미 틀렸을 수 있어요', sub: '네모판에서 막히는 이유' }],
      }),
    ],
    sources: losingSources('ko', [
      '새 선은 "그 순간 다른 선과 닿지 않은 선" 중에서, 판에 아직 틀린 선이 없을 때 그은 것만 셌어요.',
      '그림은 육각판의 규칙(점에 모이는 변은 셋, 숫자는 둘레의 선 개수)만으로 그린 설명용 모양이에요.',
    ]),
  },
  en: {
    meta: {
      title: 'Why you get stuck in Hex Slitherlink: a first line on a 1 is a coin flip | PUZZLTHINK',
      description: 'Where should the first line go in Hex Slitherlink? Sorted by number, first lines beside a 5 were right 97% of the time, beside a 1 only 55%. Good starting spots and how one cross settles a fork, with diagrams.',
      keywords: ['Hex Slitherlink', 'hexagonal Slitherlink', 'Hex Slitherlink tips', 'how to solve Hex Slitherlink', 'Hex Slitherlink strategy'],
    },
    title: 'Hex Slitherlink: a first line on a 1 is a coin flip',
    lead: 'Where you start comes before how you solve.',
    intro: [
      'Every cell in Hex Slitherlink has six sides, and even square-grid regulars hesitate over the first line. So we took only the lines that touched no other line, the **fresh starts**, and sorted them by number.',
      'One warning first: this game **has few records so far**. This column sticks to what shows clearly, and says so where the picture is faint.',
    ],
    summary: 'A fresh line beside a 5 is right 97% of the time, beside a 1 only 55%. Use small numbers for crosses, not lines.',
    sections: [
      waySection('en', 1, {
        id: 'small-number', title: 'Starting beside a small number', lead: 'The smaller the number, the closer a first line is to gambling.',
        text: ['All numbers are clues, so any start might seem as good as another. But a 1 says "five of these six sides are wrong", and a 5 says "five of these six are right".'],
        basis: [['rec', 'Fresh lines were right 97% of the time beside a 5, 91% beside a 4, 81% beside a 3, 70% beside a 2 and 55% beside a 1. Solved and abandoned boards show the same order.']],
        chart: chart('en'),
        figure: starts('en'),
        why: ['A 1 or a 2 is a number too, so it looks like a place with a clue. That clue mostly tells you **where to put a ✕**.'],
        instead: ['On opening the board, find the 0s and 5s. Where they touch is your start.', 'Check whether a small number already has its line. A 1 with one line makes its other five sides ✕.', 'Tempted to draw beside a 1? Look at the bigger number next door.'],
      }),
      waySection('en', 2, {
        id: 'no-cross', title: 'Meeting a fork without crosses', lead: 'On a hex board one ✕ ends a fork.',
        text: ['Only three sides meet at each dot. When a line reaches a dot, at most two ways are left. If one has a ✕, the answer is given.'],
        basis: [
          ['rec', 'Line ends with one way on were over 99% right; with two, 87–90%. Crosses made up 38% of the marks on solved boards and 23% on abandoned ones. Few people have solved these boards so far, though, so we can\'t say the crosses are why.'],
          ['read', 'At a dot of three sides, one ✕ tells you as much as one line. It is worth more than on a square grid, where four sides meet.'],
        ],
        figure: fork('en'),
        why: ['A ✕ is not part of the loop, so drawing it doesn\'t feel like progress. It gets put off, and then at the fork it is missing and you guess.'],
        instead: ['When a number is full, cross its other sides there and then.', 'Six crosses round every 0, on sight.', 'At a fork, first check whether the numbers beside the two ways are already full.'],
      }),
      checklist('en', {
        items: ['Have I found all the 0s and 5s?', 'Is this first line beside a 1 or a 2?', 'Are the spare sides of every full number crossed?', 'Does one of the three sides at this dot have a ✕?'],
        limits: 'This game has few records yet, so treat the gap between solved and abandoned boards as a hint only. The order by number is clear; the exact percentages may shift as records grow.',
        links: [{ href: '/hex-slitherlink', label: 'Play Hex Slitherlink' }, { href: '/hex-slitherlink/guide', label: 'Hex Slitherlink guide', sub: 'Up to shading inside and outside' }, { href: '/devlog/lose-slitherlink', label: 'Slitherlink: a quiet board can already be wrong', sub: 'Getting stuck on the square grid' }],
      }),
    ],
    sources: losingSources('en', [
      'A fresh line is one that touched no other line when drawn; only those drawn while the board had no wrong line were counted.',
      'The diagrams use nothing but the rules of the hex board: three sides meet at a dot, and a number counts the lines around it.',
    ]),
  },
};
export default article;
