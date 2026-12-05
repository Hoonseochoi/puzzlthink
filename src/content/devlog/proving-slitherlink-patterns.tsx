// 개발 이야기: 슬리더링크 number patterns where 2, 3 or 4 numbers sit together, each one proved by listing every case.
// Every count and every certain line/✕ in the figures comes from scripts/slitherlink-patterns/verify.py (exhaustive
// enumeration) via the generated ./data/slither-pattern-proofs.ts, cross-checked on random loops by crosscheck.py.
// The practice puzzle's single answer is checked by practice.py. Nothing here comes from player data.
import type { ReactNode } from 'react';
import type { DevlogArticle } from './types';
import type { GuideCard } from '@/content/guides/types';
import { Link } from '@/i18n/routing';
import { Formula, Legend } from '@/components/devlog/figures';
import { PROOF_KEY, ProofBoard } from '@/components/devlog/ProofBoard';
import type { PatternSeg } from '@/components/devlog/figures';
import { PROOFS } from './data/slither-pattern-proofs';

type Loc = 'ko' | 'en';

const fig = (id: string, label: string) => {
  const p = PROOFS[id];
  return <ProofBoard rows={p.rows} cols={p.cols} clues={p.clues} edge={p.edge} local={p.local} loop={p.loop} label={label} />;
};
const tag = (id: string, loc: Loc) => {
  const p = PROOFS[id];
  if (loc === 'ko') return `변 ${p.edges}개 · 경우 ${p.cases.toLocaleString('en-US')}가지${p.loops ? ` (작은 고리 ${p.loops})` : ''}`;
  return `${p.edges} edges · ${p.cases.toLocaleString('en-US')} case${p.cases === 1 ? '' : 's'}${p.loops ? ` (${p.loops} small loop${p.loops === 1 ? '' : 's'})` : ''}`;
};
/** A pattern card: the tag carries the counts straight from the enumeration. */
const card = (id: string, loc: Loc, title: string, body: string): GuideCard => ({ tag: tag(id, loc), title, body, figure: fig(id, title) });

// ── Every pattern, for the table at the end ──────────────────────────────────────────────────────────────────────────
// [id, ko name, en name, ko result, en result]
const ALL: [string, string, string, string, string][] = [
  ['zero', '0', '0', '네 변 ✕', 'all four sides ✕'],
  ['one', '1', '1', '없음', 'nothing'],
  ['two', '2', '2', '없음', 'nothing'],
  ['three', '3', '3', '없음', 'nothing'],
  ['corner-1', '귀퉁이 1', '1 in a corner', '바깥 두 변 ✕', 'two outer sides ✕'],
  ['corner-2', '귀퉁이 2', '2 in a corner', '옆 칸의 가장자리 변 둘이 선', 'the two border edges next to it are lines'],
  ['corner-3', '귀퉁이 3', '3 in a corner', '바깥 두 변 선', 'two outer sides are lines'],
  ['edge-3', '가장자리 3', '3 on the edge', '없음', 'nothing'],
  ['3-3', '나란한 3-3', '3-3 side by side', '바깥 두 변 선, 가운데 연장선 ✕ (+가운데 선: 고리 규칙)', 'outer sides lines, middle extensions ✕ (+middle line: loop rule)'],
  ['3-3-diag', '대각선 3-3', 'diagonal 3-3', '바깥 모서리 네 변 선, 꼬리 네 개 ✕', 'four outer-corner sides lines, four stubs ✕'],
  ['0-3', '나란한 0-3', '0-3 side by side', '변 17개 중 13개 확정', '13 of 17 edges certain'],
  ['0-3-diag', '대각선 0-3', 'diagonal 0-3', '0 쪽 꼭짓점의 3 두 변 선', 'the 3’s two sides at the 0’s corner are lines'],
  ['1-1', '나란한 1-1', '1-1 side by side', '없음', 'nothing'],
  ['2-2', '나란한 2-2', '2-2 side by side', '없음', 'nothing'],
  ['1-3', '나란한 1-3', '1-3 side by side', '없음', 'nothing'],
  ['3-1-diag', '대각선 3-1', 'diagonal 3-1', '없음', 'nothing'],
  ['0-1-diag', '대각선 0-1', 'diagonal 0-1', '0 쪽 꼭짓점의 1 두 변 ✕', 'the 1’s two sides at the 0’s corner ✕'],
  ['0-2-diag', '대각선 0-2', 'diagonal 0-2', '0의 ✕뿐', 'only the 0’s own ✕'],
  ['edge-3-3', '가장자리 3-3', '3-3 along the edge', '바깥 두 변 선, 아래 연장선 ✕ (+가운데 선: 고리 규칙)', 'outer sides lines, extension ✕ (+middle line: loop rule)'],
  ['edge-1-1', '가장자리 1-1', '1-1 along the edge', '가운데 변 ✕', 'shared side ✕'],
  ['corner-1-1', '귀퉁이 1-1', '1-1 in a corner', '6개 확정', '6 edges certain'],
  ['corner-3-3', '귀퉁이 3-3', '3-3 in a corner', '7개 확정 (+5개: 고리 규칙)', '7 certain (+5 with the loop rule)'],
  ['corner-2-3', '귀퉁이 2-3', '2-3 in a corner', '4개 확정', '4 edges certain'],
  ['corner-1-diag-1', '귀퉁이 1 + 대각선 1', 'corner 1 + diagonal 1', '대각선 1의 바깥 두 변 ✕', 'the diagonal 1’s outer sides ✕'],
  ['3-3-3', '3-3-3 한 줄', '3-3-3 in a row', '세로 변 네 개 선, 연장선 네 개 ✕', 'four sides lines, four extensions ✕'],
  ['3-2-3-diag', '대각선 3-2-3', 'diagonal 3-2-3', '대각선 3-3과 같음', 'same as diagonal 3-3'],
  ['3-0-3-diag', '대각선 3-0-3', 'diagonal 3-0-3', '양쪽 3의 0 쪽 두 변씩 선', 'each 3’s two sides at the 0 are lines'],
  ['3-2-3', '3-2-3 한 줄', '3-2-3 in a row', '없음', 'nothing'],
  ['3-1-3', '3-1-3 한 줄', '3-1-3 in a row', '없음', 'nothing'],
  ['1-1-1', '1-1-1 한 줄', '1-1-1 in a row', '없음', 'nothing'],
  ['2-2-2', '2-2-2 한 줄', '2-2-2 in a row', '없음', 'nothing'],
  ['3-3-L', '3 세 개 ㄱ자', 'three 3s in an L', '불가능 (0가지)', 'impossible (0 cases)'],
  ['0-3-0', '0-3-0 한 줄', '0-3-0 in a row', '불가능 (0가지)', 'impossible (0 cases)'],
  ['3-3-3-3', '3-3-3-3 한 줄', '3-3-3-3 in a row', '세로 변 다섯 개 선, 연장선 여섯 개 ✕', 'five sides lines, six extensions ✕'],
  ['3113-block', '3·1 / 1·3 네모', '3·1 / 1·3 block', '12개 확정', '12 edges certain'],
  ['3-2-2-3-diag', '대각선 3-2-2-3', 'diagonal 3-2-2-3', '대각선 3-3과 같음', 'same as diagonal 3-3'],
  ['corner-3-2-2-3', '귀퉁이에서 대각선 3-2-2-3', 'diagonal 3-2-2-3 from a corner', '양 끝 3의 바깥 두 변씩 선', 'both end 3s: two outer sides lines'],
  ['2222-block', '2 네 개 네모', '2×2 block of 2s', '없음', 'nothing'],
  ['1111-block', '1 네 개 네모', '2×2 block of 1s', '없음', 'nothing'],
  ['3333-block', '3 네 개 네모', '2×2 block of 3s', '불가능 (0가지)', 'impossible (0 cases)'],
  ['33-00-block', '3·3 / 0·0 네모', '3·3 / 0·0 block', '불가능 (0가지)', 'impossible (0 cases)'],
  ['3003-block', '3·0 / 0·3 네모', '3·0 / 0·3 block', '불가능 (0가지)', 'impossible (0 cases)'],
];
const allRows = (loc: Loc) => ALL.map(([id, ko, en, rko, ren]) => {
  const p = PROOFS[id];
  return [loc === 'ko' ? ko : en, `${p.edges} · ${p.cases.toLocaleString('en-US')}`, loc === 'ko' ? rko : ren];
});

// ── Practice puzzle (scripts/slitherlink-patterns/practice.py: exactly one answer) ────────────────────────────────────
const PRACTICE = ['..31..', '..3..2', '.3..03', '..3...', '..11.0', '0....0'];
const PRACTICE_CLUES = PRACTICE.flatMap((row) => [...row].map((ch) => (ch === '.' ? null : Number(ch))));
// The answer as printed by practice.py (ANSWER_SEGS line).
const PRACTICE_ANSWER: PatternSeg[] = [
  { h: [0, 2], s: 'given' }, { h: [0, 3], s: 'given' }, { h: [0, 4], s: 'given' }, { h: [1, 2], s: 'given' }, { h: [2, 1], s: 'given' }, { h: [2, 2], s: 'given' }, { h: [2, 5], s: 'given' }, { h: [3, 1], s: 'given' }, { h: [3, 2], s: 'given' }, { h: [3, 5], s: 'given' }, { h: [4, 1], s: 'given' }, { h: [4, 2], s: 'given' }, { h: [4, 4], s: 'given' }, { h: [5, 1], s: 'given' }, { h: [6, 2], s: 'given' }, { h: [6, 3], s: 'given' }, { v: [0, 2], s: 'given' }, { v: [0, 5], s: 'given' }, { v: [1, 3], s: 'given' }, { v: [1, 5], s: 'given' }, { v: [2, 1], s: 'given' }, { v: [2, 6], s: 'given' }, { v: [3, 3], s: 'given' }, { v: [3, 5], s: 'given' }, { v: [4, 1], s: 'given' }, { v: [4, 4], s: 'given' }, { v: [5, 2], s: 'given' }, { v: [5, 4], s: 'given' }
];
const practice = (label: string) => <ProofBoard rows={6} cols={6} clues={PRACTICE_CLUES} tint={false} label={label} />;
const practiceAnswer = (label: string) => <ProofBoard rows={6} cols={6} clues={PRACTICE_CLUES} tint={false} local={PRACTICE_ANSWER} label={label} />;

const COUNT = <>2<sup>17</sup> = 131,072가지 &nbsp;→&nbsp; 숫자·점 조건 &nbsp;→&nbsp; 9가지</>;
const COUNT_EN = <>2<sup>17</sup> = 131,072 assignments &nbsp;→&nbsp; number and dot rules &nbsp;→&nbsp; 9 cases</>;

const playLink = (loc: Loc): ReactNode => (
  <Link href="/slitherlink" className="block rounded-2xl border border-[#8f7cff]/40 bg-[#8f7cff]/10 px-5 py-4 text-center text-[15px] font-black text-[#cfc6ff] hover:bg-[#8f7cff]/20">
    {loc === 'ko' ? '슬리더링크 하러 가기 →' : 'Play Slitherlink →'}
  </Link>
);

const article: DevlogArticle = {
  slug: 'proving-slitherlink-patterns',
  category: 'making',
  games: ['slitherlink'],
  published: '2026-12-05',
  updated: '2026-12-05',
  ko: {
    meta: {
      title: '슬리더링크 숫자 패턴 42가지, 경우의 수로 증명하기 — 3-3, 대각선 3, 0-3, 귀퉁이 숫자 | 개발 이야기',
      description: '숫자 2개, 3개, 4개가 모인 슬리더링크 구간 42가지를 골라, 그 주변의 선 배치를 모두 나열해 봤어요. 모든 경우에 공통인 선과 ✕만 패턴으로 남겼고, "고리는 하나" 규칙이 있어야 성립하는 것은 따로 표시했어요. 나란한 3, 대각선 3, 0-3, 귀퉁이 1·2·3, 3-3-3, 불가능한 모양까지 그림과 경우의 수로 정리했어요.',
      keywords: ['슬리더링크 패턴', '슬리더링크 공략', '슬리더링크 푸는 법', '슬리더링크 3 3', '슬리더링크 대각선 3', '슬리더링크 귀퉁이', '데블스플랜 슬리더링크', '논리 퍼즐 경우의 수', '개발 이야기'],
    },
    title: '슬리더링크 숫자 패턴, 경우의 수로 증명하기',
    lead: '숫자가 2개, 3개, 4개 모인 구간 42가지에서, 모든 경우에 반드시 그어지는 선과 ✕만 골랐어요.',
    intro: [
      '슬리더링크 공략에는 "3 두 개가 붙어 있으면 이렇게 그어라" 같은 패턴이 많아요. 그런데 그 패턴이 왜 맞는지, 비슷해 보이는 다른 모양에도 통하는지는 잘 적혀 있지 않아요. 그래서 이번에는 직접 세어 봤어요.',
      '방법은 한 가지예요. 숫자가 모인 구간 주변의 선을 **켜거나 끄는 모든 경우**를 컴퓨터로 나열하고, 숫자 조건과 점 조건을 통과한 경우만 남겨요. 남은 경우 **모두에서** 같은 변만 "확정"이라고 불렀어요. 그래서 이 글의 패턴은 짐작이 아니라 증명이에요. 몇 개는 "고리는 하나"라는 전체 규칙까지 써야 성립해서, 그림에서 점선으로 구분했어요.',
    ],
    summary: '숫자 2·3·4개가 모인 슬리더링크 구간 42가지를 경우의 수로 모두 나열해, 반드시 그어지는 선과 ✕를 그림으로 정리했어요. 불가능한 모양과 "아무것도 안 정해지는" 모양도 함께.',
    sections: [
      {
        id: 'rules',
        title: '규칙 한 줄과 세는 방법',
        blocks: [
          { type: 'p', text: '**규칙**: 점과 점 사이에 선을 그어 고리 하나를 만들어요. 숫자는 그 칸 네 변 중 선이 몇 개인지예요. 고리는 갈라지지도 끊기지도 않으니 **점마다 선은 0개 아니면 2개**예요.' },
          { type: 'p', text: '패턴 하나를 확인할 때 보는 변은 두 종류예요. 숫자 칸의 네 변, 그리고 숫자 칸의 꼭짓점에 닿는 바깥 변(이 글에서는 **꼬리**라고 불러요). 예를 들어 3 두 개가 나란히 붙은 구간은 변이 17개라 켜고 끄는 방법이 2¹⁷가지예요. 여기에 두 조건을 걸어요.' },
          { type: 'list', ordered: true, items: [
            '**숫자 조건**: 숫자 칸은 정확히 그 숫자만큼 선이 있어요.',
            '**점 조건**: 숫자 칸의 꼭짓점은 네 변이 모두 그림 안에 있으니 선이 정확히 0개 또는 2개예요. 꼬리의 바깥쪽 끝은 그림 밖에 변이 더 있으니 "2개 이하"만 확인해요.',
          ] },
          { type: 'figure', wide: true, node: <Formula note="나란한 3-3의 경우. 남은 9가지 모두에서 같은 상태인 변이 확정이에요.">{COUNT}</Formula> },
          { type: 'p', text: '두 조건은 어떤 판의 정답이든 반드시 지키는 조건이에요. 그러니 남은 경우 모두에서 선인 변은 그 숫자들이 놓인 **어떤 판에서든** 선이고, 모두에서 비어 있는 변은 ✕예요. 판의 가장자리에 붙은 패턴은 가장자리 밖에 변이 없다는 것까지 넣고 셌어요.' },
          { type: 'callout', tone: 'note', title: '"고리는 하나" 규칙이 필요한 경우', text: '남은 경우 중에는 그림 안에서 작은 고리가 닫혀 버리는 경우가 있어요. 그런 고리는 **그게 정답 전체일 때만** 가능해요. 판에 이 고리와 닿지 않는 1·2·3이 하나라도 있거나 고리 밖에 선이 하나라도 있으면 빠지는 경우죠. 이 경우까지 빼야 확정되는 변은 그림에 **점선**으로 그리고, 본문에 "고리 규칙"이라고 적었어요.' },
          { type: 'p', text: '계산이 맞는지는 다른 방법으로 한 번 더 봤어요. 4×4부터 7×7까지의 판에 무작위로 고리를 6,000개 그리고, 8방향으로 돌리고 뒤집어서 숫자를 매겼어요. 그 판들에서 각 패턴의 숫자가 나타난 모든 자리(패턴마다 수십에서 수십만 곳)에서 확정이라고 한 변을 대조했는데, **어긋난 곳은 하나도 없었어요**. 불가능하다고 나온 모양은 한 번도 나타나지 않았어요.' },
          { type: 'figure', wide: true, node: <Legend items={PROOF_KEY.ko} /> },
          { type: 'p', text: '그림의 연보라 칸이 패턴의 숫자 칸이고, 바깥의 빈 칸은 꼬리가 놓일 자리예요. 카드 위의 작은 글씨는 확인한 변의 수와, 조건을 통과한 경우의 수예요.' },
        ],
      },
      {
        id: 'one',
        title: '숫자 하나: 0과 귀퉁이',
        blocks: [
          { type: 'p', text: '숫자 하나만으로 무언가 정해지는 건 0과, 판의 **귀퉁이**에 놓인 숫자뿐이에요. 귀퉁이의 점에는 변이 두 개뿐이라 "둘 다 선이거나 둘 다 ✕"가 되거든요.' },
          { type: 'cards', items: [
            card('zero', 'ko', '0', '0은 네 변 모두 ✕예요. 꼬리 8개는 16가지로 갈려서 정해지지 않아요.'),
            card('corner-1', 'ko', '귀퉁이 1', '귀퉁이 점의 두 변은 함께 켜지거나 함께 꺼져요. 둘 다 켜면 2가 되니, 1은 바깥 두 변이 모두 ✕예요.'),
            card('corner-3', 'ko', '귀퉁이 3', '반대로 3은 네 변 중 하나만 비울 수 있으니, 귀퉁이 두 변을 함께 끌 수 없어요. 그래서 바깥 두 변이 모두 선이에요.'),
            card('corner-2', 'ko', '귀퉁이 2', '2는 귀퉁이 두 변을 쓰거나, 안쪽 두 변을 써요. 어느 쪽이든 선이 가장자리에 닿은 점에서 갈 곳이 가장자리를 따라가는 길 하나뿐이라, **옆 칸의 가장자리 변 두 개**가 선이에요(경우 3가지 모두).'),
          ] },
          { type: 'table', caption: '하나만으로는 아무것도 안 정해지는 숫자', head: ['숫자', '확인한 변', '경우', '확정'], rows: [
            ['1 (판 안쪽)', '12', String(PROOFS.one.cases), '없음'],
            ['2 (판 안쪽)', '12', String(PROOFS.two.cases), '없음'],
            ['3 (판 안쪽)', '12', String(PROOFS.three.cases), '없음'],
            ['3 (가장자리, 귀퉁이 아님)', String(PROOFS['edge-3'].edges), String(PROOFS['edge-3'].cases), '없음'],
          ] },
          { type: 'p', text: '3 하나만 있으면 어느 변이 빌지 네 가지가 다 가능해서, 확정되는 변이 없어요. 3이 힘을 쓰는 건 **다른 숫자나 가장자리와 붙었을 때**예요.' },
        ],
      },
      {
        id: 'two',
        title: '숫자 둘이 모였을 때',
        blocks: [
          { type: 'h3', text: '3과 3' },
          { type: 'cards', items: [
            card('3-3', 'ko', '나란한 3-3', '바깥쪽 두 변이 선이고, 가운데 변을 위아래로 이은 꼬리 두 개가 ✕예요. 바깥 변이 비면 그 3이 위·가운데·아래를 다 써서 가운데 변의 두 끝 점이 꽉 차고, 옆 3은 위아래를 못 써서 두 변밖에 안 돼요. **가운데 변**은 9가지 중 8가지에서 선이고, 나머지 1가지는 두 칸을 감싸는 작은 고리예요. 그래서 가운데 선은 **고리 규칙**이 있어야 확정이에요.'),
            card('3-3-diag', 'ko', '대각선 3-3', '맞닿은 점에는 두 3의 변이 두 개씩, 네 변이 모이는데 선은 2개까지예요. 한 3이 거기서 두 변을 다 쓰면 다른 3은 두 변을 잃어서 3이 안 돼요. 그래서 둘 다 그 점에서 **한 변씩만** 쓰고, **바깥쪽 모서리 두 변**은 반드시 선이에요. 그 모서리 점은 선이 둘 다 찼으니 꼬리는 ✕. 고리 규칙 없이 16가지 모두에서 성립해요.'),
            card('edge-3-3', 'ko', '가장자리 3-3', '판 가장자리에 3-3이 나란히 붙으면 경우가 5가지로 줄어요. 바깥쪽 두 변은 선, 가운데 변에서 안쪽으로 뻗는 꼬리는 ✕. 가운데 변은 판 안쪽처럼 **고리 규칙**이 있어야 선이에요.'),
            card('corner-3-3', 'ko', '귀퉁이 3-3', '경우가 단 2가지예요. 하나는 두 칸을 감싸는 작은 고리라서, 고리 규칙을 쓰면 **12개 변이 모두** 정해져요. 첫 3은 위·왼쪽·가운데, 둘째 3은 가운데·오른쪽·아래를 쓰는 S자 모양이에요. 고리 규칙 없이도 7개는 확정이에요.'),
          ] },
          { type: 'h3', text: '0이 끼면' },
          { type: 'cards', items: [
            card('0-3', 'ko', '나란한 0-3', '0 쪽 변이 ✕이니 3은 나머지 세 변을 다 써요. 0과 맞닿은 두 꼭짓점에서는 선이 0 쪽으로 못 가니 위아래로 꺾여 나가고(꼬리 두 개가 선), 3의 바깥 꼭짓점은 이미 선 두 개가 만났으니 나머지는 ✕예요. 변 17개 중 **13개**가 확정, 경우는 4가지뿐이에요.'),
            card('0-3-diag', 'ko', '대각선 0-3', '0과 맞닿은 점에는 0의 두 변(✕)과 3의 두 변만 남아요. 3은 둘 중 적어도 하나는 써야 하고, 점에는 0개나 2개만 되니 **둘 다 선**이에요. 64가지 모두에서.'),
            card('0-1-diag', 'ko', '대각선 0-1', '같은 점에서 1은 반대예요. 두 변을 다 쓰면 2가 되니 **둘 다 ✕**예요. 128가지 모두에서. 0과 대각선인 2는 두 변을 다 쓰거나 다 안 써도 돼서 아무것도 안 정해져요.'),
          ] },
          { type: 'h3', text: '1과 판 가장자리' },
          { type: 'cards', items: [
            card('edge-1-1', 'ko', '가장자리 1-1', '가장자리에 1 두 개가 나란히 있으면 **둘 사이의 변은 ✕**예요. 그 변에 선을 그으면 두 1이 다 차서 윗변이 둘 다 꺼지고, 가장자리 위의 점에 선이 하나만 남거든요. 20가지 모두에서.'),
            card('corner-1-1', 'ko', '귀퉁이 1-1', '귀퉁이 1 옆에 1이 또 있으면 4가지로 줄어요. 첫 1은 바깥 두 변과 옆 1 쪽 변이 모두 ✕라 **아랫변**을 쓰고, 그 선은 가장자리를 따라 아래로 이어져요. 옆 1의 윗변도 ✕예요.'),
            card('corner-1-diag-1', 'ko', '귀퉁이 1과 대각선 1', '귀퉁이 1의 선은 오른쪽이든 아래든 대각선 1과 맞닿은 점을 지나요. 거기서 이어질 곳은 대각선 1의 위나 왼쪽 변뿐이라, 대각선 1은 거기서 다 차고 **바깥쪽 두 변은 ✕**예요. 32가지 모두에서.'),
            card('corner-2-3', 'ko', '귀퉁이 2-3', '귀퉁이 2 옆의 3은 윗변(가장자리)과 오른쪽 변이 선이고, 그 옆의 가장자리 변은 ✕예요. 귀퉁이 2 아래의 가장자리 변도 선이에요. 경우 3가지 모두에서.'),
          ] },
          { type: 'table', caption: '둘이 모여도 그것만으로는 아무것도 안 정해지는 모양', head: ['모양', '확인한 변', '경우', '확정'], rows: [
            ['나란한 1-1', String(PROOFS['1-1'].edges), String(PROOFS['1-1'].cases), '없음'],
            ['나란한 2-2', String(PROOFS['2-2'].edges), String(PROOFS['2-2'].cases), '없음'],
            ['나란한 1-3', String(PROOFS['1-3'].edges), String(PROOFS['1-3'].cases), '없음'],
            ['대각선 3-1', String(PROOFS['3-1-diag'].edges), String(PROOFS['3-1-diag'].cases), '없음'],
            ['대각선 0-2', String(PROOFS['0-2-diag'].edges), String(PROOFS['0-2-diag'].cases), '0의 ✕ 말고는 없음'],
          ] },
          { type: 'p', text: '1-1, 2-2, 1-3은 눈에 잘 띄는 모양이지만, **숫자만으로는** 한 변도 정해지지 않아요. 이 모양들은 근처에 선이나 ✕가 하나 생긴 뒤에야 움직여요. 판을 처음 볼 때는 건너뛰어도 돼요.' },
        ],
      },
      {
        id: 'three',
        title: '숫자 셋이 모였을 때',
        blocks: [
          { type: 'cards', items: [
            card('3-3-3', 'ko', '3-3-3 한 줄', '세 개가 되면 **고리 규칙 없이도** 세로 변 네 개가 모두 선이에요. 가운데 3과 옆 3 사이가 비었다고 해 보면, 두 3이 위아래 변을 다 쓰고, 그 선이 반대쪽 3의 위아래를 막아서 그 3이 변을 두 개밖에 못 써요. 8가지 모두에서.'),
            card('3-2-3-diag', 'ko', '대각선 3-2-3', '대각선 3-3 사이에 2가 끼어도 결과가 같아요. 양 끝 3의 **바깥쪽 모서리 두 변**이 선이고, 그 모서리의 꼬리는 ✕예요. 2는 한쪽 꼭짓점에서 받은 "한 변만" 조건을 반대쪽 꼭짓점으로 그대로 넘겨줘요. 192가지 모두에서.'),
            card('3-0-3-diag', 'ko', '대각선 3-0-3', '0을 가운데 두고 3 두 개가 대각선으로 있으면, 대각선 0-3이 두 번이에요. 두 3 모두 0과 맞닿은 꼭짓점의 두 변이 선이에요. 256가지 모두에서.'),
          ] },
          { type: 'callout', tone: 'warn', title: '이런 모양은 나오지 않아요: 3 세 개의 ㄱ자', text: '3 세 개가 2×2 안에서 ㄱ자로 모이는 배치는 **경우가 0가지**예요. 나란한 3-3 두 쌍이 겹친 모양인데, 각 쌍의 규칙으로 가운데 점의 꼬리 두 개가 ✕가 되면 그 점에는 모서리 3의 두 변만 남아요. 그런데 그 3은 이미 바깥 두 변을 써서 둘 중 하나만 쓸 수 있으니, 점에 선이 하나만 남아요. 그래서 슬리더링크 판에는 이 모양이 없어요. 0-3-0 한 줄(3이 두 변을 잃음)도 0가지예요.' },
          { type: 'table', caption: '셋이 모여도 그것만으로는 아무것도 안 정해지는 모양', head: ['모양', '확인한 변', '경우', '확정'], rows: [
            ['3-2-3 한 줄', String(PROOFS['3-2-3'].edges), String(PROOFS['3-2-3'].cases), '없음'],
            ['3-1-3 한 줄', String(PROOFS['3-1-3'].edges), String(PROOFS['3-1-3'].cases), '없음'],
            ['1-1-1 한 줄', String(PROOFS['1-1-1'].edges), String(PROOFS['1-1-1'].cases), '없음'],
            ['2-2-2 한 줄', String(PROOFS['2-2-2'].edges), String(PROOFS['2-2-2'].cases), '없음'],
          ] },
          { type: 'p', text: '3-2-3 한 줄은 많이들 "뭔가 있을 것 같은" 모양인데, 73가지 경우가 서로 달라서 숫자만으로는 정해지는 변이 없어요. 대각선 3-2-3과 헷갈리지 마세요.' },
        ],
      },
      {
        id: 'four',
        title: '숫자 넷이 모였을 때',
        blocks: [
          { type: 'cards', items: [
            card('3-3-3-3', 'ko', '3-3-3-3 한 줄', '한 줄로 늘어선 3은 몇 개든 같은 그림이에요. 세로 변 다섯 개가 모두 선이고, 안쪽 세로 변의 위아래 연장선 여섯 개는 ✕. 8가지 모두에서. 위아래 변은 지그재그로 번갈아 비지만 어느 쪽부터인지는 정해지지 않아요.'),
            card('3113-block', 'ko', '3·1 / 1·3 네모', '대각선 3 사이에 1 두 개가 끼면 경우가 8가지로 줄고 **12개 변**이 정해져요. 두 3은 바깥 모서리 두 변이 선, 두 1은 바깥 두 변이 ✕라서 1은 3과 맞닿은 변 중 하나를 써요.'),
            card('3-2-2-3-diag', 'ko', '대각선 3-2-2-3', '2가 두 개 끼어도 대각선 3-3과 똑같아요. 양 끝 3의 바깥 모서리가 선이에요. 2,304가지 모두에서. 2가 몇 개 끼든 성립한다고들 하는데, 이 글에서 직접 센 건 2가 두 개까지예요.'),
            card('corner-3-2-2-3', 'ko', '귀퉁이에서 시작하는 대각선', '귀퉁이 3에서 2, 2를 지나 3으로 끝나는 대각선이에요. 귀퉁이 3의 바깥 두 변과 반대쪽 3의 바깥 두 변이 선이에요. 1,152가지 모두에서.'),
          ] },
          { type: 'callout', tone: 'warn', title: '0가지: 판에 나올 수 없는 네모', text: '2×2에 3이 네 개(ㄱ자가 들어 있어요), 3·3 위에 0·0(두 3이 가운데 점에 선 세 개를 모아요), 대각선으로 3·0 / 0·3(각 3이 두 변을 잃어요)은 모두 **경우가 0가지**예요. 이런 판을 만났다면 숫자를 잘못 본 거예요.' },
          { type: 'table', caption: '넷이 모여도 그것만으로는 아무것도 안 정해지는 네모', head: ['모양', '확인한 변', '경우', '확정'], rows: [
            ['2 네 개 네모', String(PROOFS['2222-block'].edges), String(PROOFS['2222-block'].cases), '없음'],
            ['1 네 개 네모', String(PROOFS['1111-block'].edges), String(PROOFS['1111-block'].cases), '없음'],
          ] },
        ],
      },
      {
        id: 'loop-rule',
        title: '경우만 세서는 안 되는 것',
        blocks: [
          { type: 'p', text: '42가지 가운데 **고리 규칙이 있어야만** 확정되는 변이 있는 건 세 가지예요.' },
          { type: 'list', items: [
            '**나란한 3-3의 가운데 선**: 9가지 중 1가지가 두 칸짜리 작은 고리예요.',
            '**가장자리 3-3의 가운데 선**: 5가지 중 1가지가 작은 고리예요.',
            '**귀퉁이 3-3의 나머지 5개 변**: 2가지 중 1가지가 작은 고리예요.',
          ] },
          { type: 'p', text: '실제 판에서는 이 작은 고리가 정답일 수 없어요. 판의 모든 숫자가 이 작은 고리 하나로 맞아떨어져야 하는데, 고리에 닿지 않는 1·2·3이 하나만 있어도 불가능하거든요. 그래서 실전에서는 그냥 선을 그어도 되지만, "국소 조건만으로 증명된" 패턴은 아니라는 점을 구분해 뒀어요. 반대로 대각선 3-3, 3-3-3처럼 작은 고리 경우가 있어도 확정 변에는 영향이 없는 패턴도 있어요.' },
          { type: 'p', text: '또 하나, 이 확인은 **그림 안의 변만** 봐요. 판 전체를 보면 더 많은 게 정해질 수 있어요. 여기 적은 건 그 구간의 숫자만으로 확정되는 최소한이에요.' },
        ],
      },
      {
        id: 'order',
        title: '실제 풀이에서 쓰는 순서',
        blocks: [
          { type: 'steps', items: [
            { title: '0부터', body: '모든 0의 둘레에 ✕. 대각선에 3이 있으면 그 꼭짓점의 두 변을 선으로, 1이 있으면 ✕로.' },
            { title: '3이 붙은 곳', body: '나란한 3, 대각선 3(사이에 2가 끼어도), 0 옆의 3. 판 전체를 한 번 훑으며 다 처리해요. 3은 혼자서는 아무것도 못 하지만 붙으면 가장 많이 정해져요.' },
            { title: '판의 귀퉁이와 가장자리', body: '귀퉁이 1은 ✕ 둘, 귀퉁이 3은 선 둘, 귀퉁이 2는 옆 가장자리 변 둘이 선. 가장자리에 1-1이 나란하면 사이가 ✕.' },
            { title: '1-1, 2-2는 나중에', body: '숫자만으로는 정해지는 게 없는 모양이에요. 근처에 선이나 ✕가 생긴 뒤에 돌아와요. 그다음부터는 숫자 세기와 선 끝 잇기로 조각을 키워요.' },
          ] },
          { type: 'p', text: '실제 플레이 기록으로 본 공략 순서는 「플레이 기록으로 본 슬리더링크 쉽게 푸는 법」에 따로 정리했어요. 빨리 푸는 사람들도 판을 열자마자 0 둘레, 붙은 3, 귀퉁이 숫자부터 처리했어요.' },
        ],
      },
      {
        id: 'practice',
        title: '연습 문제',
        blocks: [
          { type: 'p', text: '6×6 판이에요. 답은 하나뿐이에요(전체 탐색으로 확인). 이 글의 패턴으로 시작해 보세요.' },
          { type: 'figure', node: practice('연습 문제: 6×6 슬리더링크') },
          { type: 'list', ordered: true, items: [
            '0 네 개의 둘레에 ✕부터.',
            '셋째 줄 오른쪽 끝의 **0-3**: 3은 위·아래·오른쪽 변이 선이고, 0과 맞닿은 꼭짓점에서 선이 위아래로 꺾여 나가요.',
            '위쪽 가운데에 세로로 붙은 **3-3**: 위 3의 윗변과 아래 3의 아랫변이 선, 가운데 변은 고리 규칙으로 선. 가운데 변을 좌우로 이은 꼬리는 ✕.',
            '둘째 줄의 3, 셋째 줄 둘째 칸의 3, 넷째 줄의 3은 **대각선 3-3이 두 번** 겹친 < 모양이에요. 가운데 3(셋째 줄 둘째 칸)은 위·왼쪽·아래가 모두 선이 되고, 그래서 오른쪽 변은 ✕예요.',
            '아래쪽 1-1은 숫자만으로는 안 정해져요. 위에서 내려오는 선을 따라가며 숫자 세기로 마무리해요.',
          ] },
          { type: 'h3', text: '정답' },
          { type: 'figure', node: practiceAnswer('연습 문제의 정답 고리') },
          { type: 'figure', wide: true, node: playLink('ko') },
        ],
      },
      {
        id: 'table',
        title: '42가지 전체 표',
        blocks: [
          { type: 'table', caption: '변·경우: 확인한 변의 수 · 조건을 통과한 경우의 수', head: ['패턴', '변·경우', '모든 경우에 공통'], rows: allRows('ko') },
        ],
      },
    ],
    sources: [
      '검증 스크립트 `scripts/slitherlink-patterns/verify.py`: 패턴마다 숫자 칸의 변과 꼬리를 모두 켜고 꺼 보며 숫자·점 조건을 통과한 경우를 셌어요. 그림 데이터 `src/content/devlog/data/slither-pattern-proofs.ts`는 이 스크립트가 만들어요(`--check`로 최신인지 확인).',
      '교차 확인 `scripts/slitherlink-patterns/crosscheck.py 6000 7`: 4×4~7×7 판의 무작위 고리 6,000개 × 8방향에서 모든 주장을 대조, 어긋남 0건.',
      '연습 문제 `scripts/slitherlink-patterns/practice.py`: 전체 탐색으로 답이 정확히 하나인지 확인했어요.',
      '플레이어 데이터는 쓰지 않았어요. 모든 숫자는 위 스크립트를 다시 돌리면 그대로 나와요.',
    ],
  },
  en: {
    meta: {
      title: '42 Slitherlink number patterns, proved by counting every case — 3-3, diagonal 3s, 0-3, corner numbers | Making of',
      description: 'We took 42 Slitherlink spots where 2, 3 or 4 numbers sit together and listed every possible way to draw the lines around them. Only lines and ✕ common to every case count as a pattern, and the ones that need the one-loop rule are marked. Adjacent 3s, diagonal 3s, 0-3, corner 1/2/3, 3-3-3 and impossible shapes, in pictures and case counts.',
      keywords: ['Slitherlink patterns', 'Slitherlink strategy', 'how to solve Slitherlink', 'Slitherlink adjacent 3s', 'Slitherlink diagonal 3s', 'Slitherlink corner rules', "Devil's Plan Slitherlink", 'logic puzzle case analysis', 'making of'],
    },
    title: 'Slitherlink number patterns, proved by counting every case',
    lead: 'In 42 spots where 2, 3 or 4 numbers meet, we kept only the lines and ✕ that are there in every case.',
    intro: [
      'Slitherlink guides are full of patterns like "two 3s side by side: draw this". Why a pattern holds, and whether it still holds for a shape that looks similar, is rarely written down. So we counted.',
      'The method is always the same. A computer lists **every way to switch the lines on or off** around a group of numbers and keeps only the cases that pass the number rule and the dot rule. An edge is "certain" only if it is the same in **every** remaining case. So the patterns here are proofs, not hunches. A few also need the whole-board rule "there is one loop"; those are drawn dashed.',
    ],
    summary: '42 Slitherlink spots where 2, 3 or 4 numbers meet, each solved by listing every case: the lines and ✕ that are always there, plus the shapes that are impossible and the ones that decide nothing.',
    sections: [
      {
        id: 'rules',
        title: 'The rule, and how we count',
        blocks: [
          { type: 'p', text: '**Rule**: draw lines between dots to make one loop. A number says how many of its cell’s four sides are on the loop. The loop never branches or ends, so **every dot has 0 or 2 lines**.' },
          { type: 'p', text: 'For each pattern we look at two kinds of edges: the four sides of each numbered cell, and the outside edges that touch a corner of a numbered cell (we call them **stubs**). Two 3s side by side, for example, involve 17 edges, so there are 2¹⁷ ways to switch them. Then two rules apply.' },
          { type: 'list', ordered: true, items: [
            '**Number rule**: a numbered cell has exactly that many lines.',
            '**Dot rule**: a corner of a numbered cell has all four of its edges in the picture, so it has exactly 0 or 2 lines. The far end of a stub has more edges outside the picture, so we only check "at most 2".',
          ] },
          { type: 'figure', wide: true, node: <Formula note="Two 3s side by side. An edge in the same state in all 9 cases is certain.">{COUNT_EN}</Formula> },
          { type: 'p', text: 'Every solved board obeys both rules. So an edge that is a line in every remaining case is a line on **any board** with those numbers, and an edge that is empty in every case is a ✕. Patterns against the edge of the board are counted with no edges beyond that edge.' },
          { type: 'callout', tone: 'note', title: 'When the one-loop rule is needed', text: 'Some remaining cases close a small loop inside the picture. Such a loop is only possible **if it is the whole answer**, which it cannot be once the board has a 1, 2 or 3 that does not touch it, or any line outside it. Edges that are only certain once those cases go are drawn **dashed** and called "loop rule" in the text.' },
          { type: 'p', text: 'We checked the counting a second way. We drew 6,000 random loops on boards from 4×4 to 7×7, turned and flipped each one 8 ways, and wrote in the numbers. At every place a pattern’s numbers appeared (tens to hundreds of thousands of places per pattern) we compared each certain edge with the loop. **Not one disagreed**, and the shapes found impossible never appeared.' },
          { type: 'figure', wide: true, node: <Legend items={PROOF_KEY.en} /> },
          { type: 'p', text: 'Lavender cells are the pattern’s numbers; the empty ring around them is where stubs live. The small line on each card gives the number of edges checked and how many cases passed the rules.' },
        ],
      },
      {
        id: 'one',
        title: 'One number: 0 and corners',
        blocks: [
          { type: 'p', text: 'On its own, a number decides something only if it is a 0 or sits in a **corner** of the board. A corner dot has just two edges, so they are both lines or both ✕.' },
          { type: 'cards', items: [
            card('zero', 'en', '0', 'All four sides of a 0 are ✕. Its 8 stubs split 16 ways, so they stay open.'),
            card('corner-1', 'en', '1 in a corner', 'The two edges at the corner dot go on or off together. Both on would make 2, so a 1 has both outer sides ✕.'),
            card('corner-3', 'en', '3 in a corner', 'A 3 can leave only one side empty, so it cannot switch off both corner edges. Both outer sides are lines.'),
            card('corner-2', 'en', '2 in a corner', 'A 2 takes either the two corner sides or the two inner ones. Either way the line reaches the border at a dot whose only way on is along the border, so **the two border edges next to it** are lines (all 3 cases).'),
          ] },
          { type: 'table', caption: 'Numbers that decide nothing on their own', head: ['Number', 'Edges', 'Cases', 'Certain'], rows: [
            ['1 (inside)', '12', String(PROOFS.one.cases), 'nothing'],
            ['2 (inside)', '12', String(PROOFS.two.cases), 'nothing'],
            ['3 (inside)', '12', String(PROOFS.three.cases), 'nothing'],
            ['3 (on the edge, not a corner)', String(PROOFS['edge-3'].edges), String(PROOFS['edge-3'].cases), 'nothing'],
          ] },
          { type: 'p', text: 'A lone 3 can leave any of its four sides empty, so nothing is certain. A 3 gets strong **when it touches another number or the border**.' },
        ],
      },
      {
        id: 'two',
        title: 'Two numbers together',
        blocks: [
          { type: 'h3', text: '3 and 3' },
          { type: 'cards', items: [
            card('3-3', 'en', '3-3 side by side', 'Both outer sides are lines, and the two stubs extending the middle edge up and down are ✕. If an outer side were empty, that 3 would take top, middle and bottom, filling both ends of the middle edge, and the other 3 could use neither its top nor its bottom: only two sides. **The middle edge** is a line in 8 of the 9 cases; the ninth is a small loop around both cells. So the middle line needs the **loop rule**.'),
            card('3-3-diag', 'en', 'Diagonal 3-3', 'The shared dot gathers two sides from each 3, but can take only 2 lines. If one 3 used both there, the other would lose two sides and could not reach 3. So each uses **one** side there, and the **two outer-corner sides** of each are lines. Those corner dots are full, so their stubs are ✕. Holds in all 16 cases, no loop rule needed.'),
            card('edge-3-3', 'en', '3-3 along the edge', 'Against the border, two 3s side by side leave 5 cases. Outer sides are lines, the stub running inward from the middle edge is ✕. The middle edge, as inside the board, needs the **loop rule**.'),
            card('corner-3-3', 'en', '3-3 in a corner', 'Only 2 cases, and one is a small loop around both cells. With the loop rule **all 12 edges** are certain: an S-shape where the first 3 takes top, left and middle, the second middle, right and bottom. Without it, 7 are certain.'),
          ] },
          { type: 'h3', text: 'With a 0' },
          { type: 'cards', items: [
            card('0-3', 'en', '0-3 side by side', 'The 0’s side is ✕, so the 3 takes its other three. At the two dots shared with the 0 the line cannot go toward the 0, so it turns up and down (two stubs are lines). The 3’s outer corners already have two lines, so the rest there is ✕. **13 of 17** edges certain, in only 4 cases.'),
            card('0-3-diag', 'en', 'Diagonal 0-3', 'At the dot shared with the 0, only the 3’s two sides are left. The 3 must use at least one, and a dot takes 0 or 2, so **both** are lines. In all 64 cases.'),
            card('0-1-diag', 'en', 'Diagonal 0-1', 'At the same dot a 1 is the opposite: using both would make 2, so **both are ✕**. In all 128 cases. A 2 diagonal to a 0 can take both or neither, so nothing is decided.'),
          ] },
          { type: 'h3', text: '1s and the border' },
          { type: 'cards', items: [
            card('edge-1-1', 'en', '1-1 along the edge', 'Two 1s side by side on the border: **the edge between them is ✕**. A line there would fill both 1s, switch off both top sides, and leave the border dot above with a single line. In all 20 cases.'),
            card('corner-1-1', 'en', '1-1 in a corner', 'A corner 1 with another 1 beside it leaves 4 cases. The first 1 has its outer sides and the shared side ✕, so it takes its **bottom side**, and that line carries on down the border. The second 1’s top side is ✕ too.'),
            card('corner-1-diag-1', 'en', 'Corner 1 and a diagonal 1', 'Whether the corner 1 takes its right or bottom side, its line passes the dot it shares with the diagonal 1. From there it can only go along the diagonal 1’s top or left side, which fills that 1, so its **two outer sides are ✕**. In all 32 cases.'),
            card('corner-2-3', 'en', '2-3 in a corner', 'The 3 beside a corner 2 has its top (border) and right sides as lines, and the border edge after it is ✕. The border edge under the corner 2 is a line. In all 3 cases.'),
          ] },
          { type: 'table', caption: 'Pairs that decide nothing on their own', head: ['Shape', 'Edges', 'Cases', 'Certain'], rows: [
            ['1-1 side by side', String(PROOFS['1-1'].edges), String(PROOFS['1-1'].cases), 'nothing'],
            ['2-2 side by side', String(PROOFS['2-2'].edges), String(PROOFS['2-2'].cases), 'nothing'],
            ['1-3 side by side', String(PROOFS['1-3'].edges), String(PROOFS['1-3'].cases), 'nothing'],
            ['diagonal 3-1', String(PROOFS['3-1-diag'].edges), String(PROOFS['3-1-diag'].cases), 'nothing'],
            ['diagonal 0-2', String(PROOFS['0-2-diag'].edges), String(PROOFS['0-2-diag'].cases), 'only the 0’s own ✕'],
          ] },
          { type: 'p', text: '1-1, 2-2 and 1-3 catch the eye, but **the numbers alone** fix not a single edge. They only start to move once a line or ✕ appears nearby, so skip them on your first look at a board.' },
        ],
      },
      {
        id: 'three',
        title: 'Three numbers together',
        blocks: [
          { type: 'cards', items: [
            card('3-3-3', 'en', '3-3-3 in a row', 'With three, all four upright sides are lines **without the loop rule**. Suppose the edge between the middle 3 and a neighbour were empty: both would take their top and bottom sides, those lines would block the top and bottom of the far 3, and that 3 would get only two. In all 8 cases.'),
            card('3-2-3-diag', 'en', 'Diagonal 3-2-3', 'A 2 between diagonal 3s changes nothing: each end 3 has its **two outer-corner sides** as lines and the stubs at those corners are ✕. The 2 passes the "one side only" condition from one corner to the opposite one. In all 192 cases.'),
            card('3-0-3-diag', 'en', 'Diagonal 3-0-3', 'Two 3s diagonal through a 0 are diagonal 0-3 twice: each 3 has both sides at the 0’s corner as lines. In all 256 cases.'),
          ] },
          { type: 'callout', tone: 'warn', title: 'A shape that never appears: three 3s in an L', text: 'Three 3s in an L inside a 2×2 square has **0 cases**. It is two adjacent 3-3 pairs overlapping. Each pair’s rule makes a stub at the centre dot ✕, leaving only the corner 3’s two sides there, and that 3 already uses its outer sides, so it can take just one of them: the centre dot is left with a single line. No Slitherlink board has this shape. A 0-3-0 row (the 3 loses two sides) is 0 cases too.' },
          { type: 'table', caption: 'Triples that decide nothing on their own', head: ['Shape', 'Edges', 'Cases', 'Certain'], rows: [
            ['3-2-3 in a row', String(PROOFS['3-2-3'].edges), String(PROOFS['3-2-3'].cases), 'nothing'],
            ['3-1-3 in a row', String(PROOFS['3-1-3'].edges), String(PROOFS['3-1-3'].cases), 'nothing'],
            ['1-1-1 in a row', String(PROOFS['1-1-1'].edges), String(PROOFS['1-1-1'].cases), 'nothing'],
            ['2-2-2 in a row', String(PROOFS['2-2-2'].edges), String(PROOFS['2-2-2'].cases), 'nothing'],
          ] },
          { type: 'p', text: 'A 3-2-3 row looks like it should mean something, but its 73 cases disagree everywhere, so the numbers alone fix nothing. Do not confuse it with diagonal 3-2-3.' },
        ],
      },
      {
        id: 'four',
        title: 'Four numbers together',
        blocks: [
          { type: 'cards', items: [
            card('3-3-3-3', 'en', '3-3-3-3 in a row', 'A row of 3s looks the same at any length: all five upright sides are lines, and the six extensions above and below the inner ones are ✕. In all 8 cases. The top and bottom sides alternate in a zigzag, but which way round is not decided.'),
            card('3113-block', 'en', '3·1 / 1·3 block', 'Two 1s between diagonal 3s cut it to 8 cases and fix **12 edges**. Both 3s have their outer-corner sides as lines; both 1s have their outer sides ✕, so each 1 uses a side shared with a 3.'),
            card('3-2-2-3-diag', 'en', 'Diagonal 3-2-2-3', 'Two 2s in between: exactly like diagonal 3-3. Both end 3s have their outer corners as lines. In all 2,304 cases. It is said to hold for any number of 2s; we counted up to two.'),
            card('corner-3-2-2-3', 'en', 'A diagonal from a corner', 'A corner 3, then 2, 2, ending on a 3. The corner 3’s two outer sides and the far 3’s two outer sides are lines. In all 1,152 cases.'),
          ] },
          { type: 'callout', tone: 'warn', title: '0 cases: blocks no board can have', text: 'Four 3s in a 2×2 (it contains the L), 3·3 above 0·0 (the two 3s pile three lines on the middle dot), and 3·0 / 0·3 diagonally (each 3 loses two sides) all have **0 cases**. If you see one, you misread a number.' },
          { type: 'table', caption: 'Blocks of four that decide nothing on their own', head: ['Shape', 'Edges', 'Cases', 'Certain'], rows: [
            ['2×2 block of 2s', String(PROOFS['2222-block'].edges), String(PROOFS['2222-block'].cases), 'nothing'],
            ['2×2 block of 1s', String(PROOFS['1111-block'].edges), String(PROOFS['1111-block'].cases), 'nothing'],
          ] },
        ],
      },
      {
        id: 'loop-rule',
        title: 'What counting alone cannot prove',
        blocks: [
          { type: 'p', text: 'Of the 42 shapes, three have edges that are certain **only with the loop rule**.' },
          { type: 'list', items: [
            '**The middle line of 3-3 side by side**: 1 of 9 cases is a two-cell loop.',
            '**The middle line of 3-3 along the edge**: 1 of 5 cases is a small loop.',
            '**The other 5 edges of 3-3 in a corner**: 1 of 2 cases is a small loop.',
          ] },
          { type: 'p', text: 'On a real board that small loop cannot be the answer: every number on the board would have to be met by that one small loop, and a single 1, 2 or 3 not touching it rules that out. So in play you can just draw the line, but we keep these apart from the patterns proved by local rules alone. Other shapes, such as diagonal 3-3 and 3-3-3, have small-loop cases that change none of their certain edges.' },
          { type: 'p', text: 'One more limit: the check sees **only the edges in the picture**. Looking at the whole board can decide more. What is listed here is the minimum the numbers of that spot decide by themselves.' },
        ],
      },
      {
        id: 'order',
        title: 'The order to use them in',
        blocks: [
          { type: 'steps', items: [
            { title: 'Start with the 0s', body: '✕ around every 0. A diagonal 3 gets both sides at that corner as lines; a diagonal 1 gets them as ✕.' },
            { title: 'Wherever 3s touch', body: '3s side by side, diagonal 3s (even with 2s between), a 3 beside a 0. Sweep the whole board once. A 3 alone does nothing, but touching 3s decide the most.' },
            { title: 'Corners and the border', body: 'Corner 1: two ✕. Corner 3: two lines. Corner 2: the two border edges next to it are lines. 1-1 side by side on the border: ✕ between them.' },
            { title: 'Leave 1-1 and 2-2 for later', body: 'Their numbers alone decide nothing. Come back once a line or ✕ is nearby, then grow the pieces by counting and extending line ends.' },
          ] },
          { type: 'p', text: 'How real players order their moves is in our other note, "How to solve Slitherlink faster, from real play data". Fast solvers, too, clear the 0s, touching 3s and corner numbers the moment a board opens.' },
        ],
      },
      {
        id: 'practice',
        title: 'Practice puzzle',
        blocks: [
          { type: 'p', text: 'A 6×6 board with exactly one answer (checked by a full search). Start with the patterns from this note.' },
          { type: 'figure', node: practice('Practice puzzle: 6×6 Slitherlink') },
          { type: 'list', ordered: true, items: [
            '✕ around the four 0s.',
            'The **0-3** at the right end of the third row: the 3 takes its top, bottom and right sides, and at the dots shared with the 0 the line turns up and down.',
            'The **3-3** stacked at the top middle: the top side of the upper 3 and the bottom side of the lower 3 are lines; the middle edge is a line by the loop rule; the stubs extending it left and right are ✕.',
            'The 3 in the second row, the 3 in the third row’s second cell and the 3 in the fourth row are **two diagonal 3-3s** making a < shape. The middle one (third row, second cell) gets its top, left and bottom sides, so its right side is ✕.',
            'The 1-1 near the bottom is not decided by its numbers. Follow the lines coming down from above and finish by counting.',
          ] },
          { type: 'h3', text: 'Answer' },
          { type: 'figure', node: practiceAnswer('The answer loop of the practice puzzle') },
          { type: 'figure', wide: true, node: playLink('en') },
        ],
      },
      {
        id: 'table',
        title: 'All 42 at a glance',
        blocks: [
          { type: 'table', caption: 'Edges · cases: edges checked · cases that pass the rules', head: ['Pattern', 'Edges · cases', 'Common to every case'], rows: allRows('en') },
        ],
      },
    ],
    sources: [
      'Verification script `scripts/slitherlink-patterns/verify.py`: for each pattern it switches every side and stub on and off and counts the cases that pass the number and dot rules. The figure data `src/content/devlog/data/slither-pattern-proofs.ts` is written by this script (`--check` confirms it is current).',
      'Cross-check `scripts/slitherlink-patterns/crosscheck.py 6000 7`: every claim compared on 6,000 random loops × 8 orientations on 4×4 to 7×7 boards, 0 disagreements.',
      'Practice puzzle `scripts/slitherlink-patterns/practice.py`: a full search confirms exactly one answer.',
      'No player data is used. Every number reappears when the scripts above are run again.',
    ],
  },
};

export default article;
