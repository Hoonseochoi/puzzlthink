// 개발 이야기: 비나이로 — how many answer grids the rules allow (exact counts), what our 8×8 challenge boards keep as
// clues, which rule fills each cell, and whether clue count predicts solve time. Every number comes from
// scripts/binairo-count/count.ts via the generated ./data/binairo-count.ts (counts: no player data; times: aggregate
// clear times of challenge runs, taken 2026-12-06).
import type { ReactNode } from 'react';
import type { DevlogArticle } from './types';
import { Link } from '@/i18n/routing';
import { Bars, Formula, Legend } from '@/components/devlog/figures';
import { BINAIRO_RULE_COLORS, BinairoFigure, BinairoStrip } from '@/components/devlog/LogicFigures';
import { BINAIRO_COUNT } from './data/binairo-count';

type Loc = 'ko' | 'en';
const D = BINAIRO_COUNT;
const P = D.pool!;
const T = D.times!;
const X = D.example!;
const G8 = D.counting.find((c) => c.n === 8)!;

const n = (v: number) => v.toLocaleString('en-US');
const pc = (part: number, whole: number, d = 1) => `${((100 * part) / whole).toFixed(d)}%`;
const FILLED = P.rules.filled;
const FIRST = P.firstSweep.pair + P.firstSweep.gap + P.firstSweep.count + P.firstSweep.sign;
const exGivens = X.givens.filter(Boolean).length;
const SG = P.signsByGivens;
const oneIn = Math.round(2 ** 64 / G8.gridsApprox / 1e9) * 1e9; // 1 grid in about this many colourings

const RULE_NAME: Record<Loc, Record<'pair' | 'gap' | 'count' | 'sign', string>> = {
  ko: { pair: '붙은 두 알', gap: '사이 칸', count: '반 채움', sign: '= / × 표시' },
  en: { pair: 'Pair', gap: 'Gap', count: 'Half full', sign: '= / × signs' },
};
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => String(k).split('').map((d) => SUP[Number(d)]).join('');
/** 2^k written out: exact below a million, else m × 10^e. */
const pow2 = (k: number) => {
  if (k < 20) return `2${sup(k)} = ${n(2 ** k)}`;
  const e = Math.floor(k * Math.log10(2));
  return `2${sup(k)} ≈ ${(2 ** k / 10 ** e).toFixed(1)} × 10${sup(e)}`;
};
const RULES = ['count', 'pair', 'sign', 'gap'] as const;
const ruleBars = (loc: Loc) => (
  <Bars
    title={loc === 'ko' ? `빈칸 ${n(FILLED)}개를 처음 채운 규칙 (문제 ${n(P.boards)}개)` : `Rule that first filled each of ${n(FILLED)} empty cells (${n(P.boards)} boards)`}
    color="#3f8cff"
    items={RULES.map((r) => ({ label: RULE_NAME[loc][r], value: Number(((100 * P.rules[r]) / FILLED).toFixed(1)) }))}
    note={loc === 'ko' ? '한 칸을 두 규칙이 동시에 정할 수 있을 때는 게임의 순서(반 채움 → 붙은 두 알 → 사이 칸 → 표시)에서 먼저 닿은 규칙으로 셌어요.' : 'When two rules could set the same cell, it is credited to the first in the game’s order (half full → pair → gap → signs).'}
  />
);
const givensBars = (loc: Loc) => (
  <Bars
    title={loc === 'ko' ? `처음 놓인 돌의 수 (8×8 챌린지 문제 ${n(P.boards)}개)` : `Given stones per board (${n(P.boards)} 8×8 challenge boards)`}
    color="#3f8cff"
    items={P.givens.hist.map((h) => ({ label: loc === 'ko' ? `${h.v}개` : `${h.v}`, value: Number(((100 * h.n) / P.boards).toFixed(1)) }))}
  />
);
const lineRows = () => D.lineCounts.map((l) => [String(l.n), n(l.anyLines), n(l.noTripleLines), n(l.lines)]);
const gridRows = (loc: Loc) => D.counting.map((c) => [`${c.n}×${c.n}`, pow2(c.n * c.n), n(Number(c.grids)), loc === 'ko' ? `${Math.ceil(c.bits)}번` : `${Math.ceil(c.bits)}`]);
const timeRows = (loc: Loc) => T.byGivens.map((g) => [loc === 'ko' ? `${g.label}개` : g.label, n(g.runs), `${g.medianSec!.toFixed(0)} (${g.p25Sec!.toFixed(0)}–${g.p75Sec!.toFixed(0)})`]);
const sweepRows = () => T.bySweeps.map((g) => [g.label, n(g.runs), `${g.medianSec.toFixed(0)} (${g.p25Sec.toFixed(0)}–${g.p75Sec.toFixed(0)})`]);

const ruleLegend = (loc: Loc) => <Legend items={[...RULES.filter((r) => X.by[r] > 0).map((r) => [RULE_NAME[loc][r], BINAIRO_RULE_COLORS[r]] as [string, string]), [loc === 'ko' ? '처음 놓인 돌' : 'given stone', '#c3d2e8']]} />;
const strip = (cells: number[], mark: number[], label: string, caption: string) => ({ title: caption, body: '', figure: <BinairoStrip cells={cells} mark={mark} label={label} /> });

const INFO = <>2<sup>23</sup> = 8,388,608 &lt; {n(Number(G8.grids))} &lt; 2<sup>24</sup> = 16,777,216</>;

const playLink = (loc: Loc): ReactNode => (
  <Link href="/binairo" className="block rounded-2xl border border-[#3f8cff]/40 bg-[#3f8cff]/10 px-5 py-4 text-center text-[15px] font-black text-[#a9c8ff] hover:bg-[#3f8cff]/20">
    {loc === 'ko' ? '비나이로 하러 가기 →' : 'Play Binairo →'}
  </Link>
);

const article: DevlogArticle = {
  slug: 'counting-binairo-grids',
  category: 'making',
  games: ['binairo'],
  published: '2026-12-06',
  updated: '2026-12-06',
  ko: {
    meta: {
      title: '비나이로 정답판은 몇 가지일까 — 8×8은 12,413,918가지, 단서는 19개면 충분한 이유 | 개발 이야기',
      description: '비나이로(타쿠주) 규칙을 지키는 8×8 판을 동적 계획법으로 정확히 세면 12,413,918가지예요. 챌린지 문제 4,000개를 다시 만들어 처음 놓인 돌과 =·× 표시가 몇 개인지, 어떤 규칙이 빈칸을 채우는지, 단서 수가 푸는 시간과 관계있는지 실제 기록으로 확인했어요.',
      keywords: ['비나이로', '비나이로 공략', '비나이로 규칙', '타쿠주', 'Takuzu', 'Binairo', '바이너리 퍼즐', '논리 퍼즐 경우의 수', '개발 이야기'],
    },
    title: '비나이로 정답판은 몇 가지일까',
    lead: '8×8에서 규칙을 지키는 판은 정확히 12,413,918가지. 그중 하나를 돌 몇 개로 가리킬 수 있을까요?',
    intro: [
      '비나이로는 규칙이 두 줄이에요. 같은 색이 셋 연속으로 놓이면 안 되고, 모든 줄은 흑과 백이 반반이에요. 이렇게 단순한 규칙이 64칸을 얼마나 묶어 둘까요? 이번 글은 그 질문을 정확한 숫자로 답해 보고, 우리 챌린지 문제가 실제로 단서를 얼마나 적게 쓰는지, 그 단서의 수가 난이도와 관계있는지를 기록으로 확인한 이야기예요.',
      '세는 부분에는 플레이어 데이터가 전혀 들어가지 않아요. 판을 줄 단위로 쌓아 가며 세는 동적 계획법으로 정확한 수를 구했고, 작은 판은 무식하게 모두 나열하는 방법으로 한 번 더 맞춰 봤어요. 마지막 절의 푸는 시간만 챌린지 기록의 집계예요.',
    ],
    summary: '규칙을 지키는 8×8 판은 정확히 12,413,918가지. 챌린지 문제 4,000개의 단서 수, 빈칸을 채우는 규칙의 몫, 단서 수와 푸는 시간의 관계까지 계산과 기록으로 정리했어요.',
    sections: [
      {
        id: 'rules',
        title: '규칙 두 줄과, 거기서 나오는 강제 규칙',
        blocks: [
          { type: 'p', text: 'PUZZLTHINK의 비나이로는 짝수 크기 판에 흑돌과 백돌을 채워요. 규칙은 **같은 색 셋 연속 금지**(가로·세로)와 **모든 줄의 흑백 반반**, 그리고 이웃한 두 칸 사이의 표시(**=** 같은 색, **×** 다른 색)예요. 다른 사이트에서 흔한 "같은 줄이 두 번 나오면 안 된다" 규칙은 없어요. 아래 계산도 이 사이트의 규칙 그대로 셌어요.' },
          { type: 'p', text: '이 규칙에서 곧바로 나오는 강제 규칙이 넷 있어요. 게임이 문제를 만들 때 "논리만으로 풀리는가"를 판정하는 것도 바로 이 넷이에요.' },
          { type: 'cards', columns: 2, items: [
            strip([1, 1, 2], [2], '흑 두 개 옆 칸은 백', '붙은 두 알: 같은 색 두 알 옆은 반대 색'),
            strip([1, 2, 1], [1], '흑 사이 칸은 백', '사이 칸: 같은 색 두 알 사이도 반대 색'),
            strip([1, 1, 2, 1, 2, 2, 1, 2], [4, 5, 7], '흑이 넷이면 나머지는 백', '반 채움: 한 색이 절반이면 나머지는 반대 색'),
            { title: '표시: 한쪽이 정해지면 다른 쪽도', body: '= 표시 한쪽에 흑이 놓이면 다른 쪽도 흑, × 표시면 백이에요. 표시는 돌이 하나 정해지는 순간 바로 옆 칸까지 정해 줘요.' },
          ] },
        ],
      },
      {
        id: 'lines',
        title: '한 줄은 몇 가지일까',
        blocks: [
          { type: 'p', text: '먼저 판이 아니라 한 줄만 봐요. 칸이 8개인 줄을 흑백으로 칠하는 방법은 2⁸ = 256가지예요. 이 중 셋 연속이 없는 줄은 68가지, 거기에 반반까지 지키는 줄은 **34가지**예요. 8칸 줄에서 규칙을 지키는 건 256가지 중 34가지, 7.5개 중 1개 꼴이에요.' },
          { type: 'table', caption: '길이별 줄의 수 (전수 계산)', head: ['길이', '전체', '셋 연속 없음', '+ 반반'], rows: lineRows() },
          { type: 'p', text: '줄이 길어질수록 규칙을 지키는 비율은 빠르게 줄어요. 6칸은 64가지 중 14가지(22%)인데, 12칸은 4,096가지 중 208가지(5%)예요. 규칙 두 줄이 줄마다 걸리고, 판 전체에는 가로 8줄과 세로 8줄이 동시에 걸리니, 판 단위에서는 훨씬 더 강하게 묶여요.' },
        ],
      },
      {
        id: 'grids',
        title: '판 전체는 몇 가지일까',
        blocks: [
          { type: 'p', text: '판 전체를 세는 방법은 이래요. 가로줄은 위의 34가지 중에서만 고를 수 있으니, 위에서부터 한 줄씩 쌓아요. 줄을 하나 쌓을 때마다 세로 방향 검사에 필요한 것만 기억해 두면 돼요. 바로 위 두 줄(셋 연속 검사용)과 칸마다 지금까지 놓인 흑의 수(반반 검사용)예요. 같은 기억을 가진 상태끼리 경우의 수를 합쳐 가면(동적 계획법) 8줄을 쌓은 뒤의 합이 답이에요.' },
          { type: 'table', caption: '규칙을 지키는 판의 수 (정확한 값). 마지막 칸은 정해진 자리의 흑/백 질문으로 정답 하나를 가려내는 데 필요한 최소 횟수', head: ['판', '전체 칠하기', '규칙을 지키는 판', '질문'], rows: gridRows('ko') },
          { type: 'p', text: `4×4는 90가지, 6×6은 11,222가지, 8×8은 **12,413,918가지**예요. 6×6과 8×8은 규칙을 지키는 가로줄만 모든 순서로 쌓아 세로줄을 하나하나 확인하는 무식한 방법으로도 같은 수가 나왔어요. 8×8을 아무렇게나 칠하는 2⁶⁴가지(약 1.8 × 10¹⁹) 가운데 규칙을 지키는 판은 약 ${(oneIn / 1e12).toFixed(1)}조 가지에 하나예요.` },
          { type: 'callout', tone: 'note', title: '10×10은 왜 없나요', text: '같은 방법으로 10×10을 세려니, 줄을 쌓는 도중 기억해야 할 상태가 1,600만 가지(스크립트가 쓰는 표의 한도)를 넘어 멈췄어요. 이 글의 챌린지 문제는 모두 8×8이라, 10×10은 줄 수(84가지)까지만 실었어요.' },
          { type: 'h3', text: '정답 하나를 가리키려면' },
          { type: 'p', text: '1,241만 가지 중 하나를 가려내려면 단서가 얼마나 필요할까요? 단서를 놓을 자리를 미리 정해 두고 "이 칸은 흑인가?"만 묻는다면, 질문 c번으로 구별할 수 있는 판은 많아야 2ᶜ가지예요.' },
          { type: 'figure', wide: true, node: <Formula note="그래서 자리를 미리 정한 흑/백 질문이라면 최소 24번이 필요해요.">{INFO}</Formula> },
          { type: 'p', text: `그런데 다음 절에서 보듯 우리 문제는 처음 놓인 돌과 표시를 합쳐 단서가 중앙값 ${P.clues.median}개, 적게는 ${P.clues.min}개뿐이에요. 24보다 적은데도 답이 하나로 정해지는 건, 단서를 **어디에 둘지를 정답을 보고 고르기** 때문이에요. 단서의 자리 자체가 정보인 셈이에요. 문제를 만드는 쪽이 가장 많은 것을 알려 주는 자리만 남기는 거죠.` },
        ],
      },
      {
        id: 'pool',
        title: '우리 챌린지 문제의 단서',
        blocks: [
          { type: 'p', text: `챌린지에 쓰는 8×8 문제 ${n(P.boards)}개를 게임과 같은 생성기로 시드에서 다시 만들어 봤어요. 생성기는 정답판에서 출발해 돌을 하나씩 지워 보고, 강제 규칙 넷만으로 여전히 끝까지 풀리면 지운 채로 둬요. 돌을 다 본 뒤에는 표시(처음에 이웃 쌍의 22%)도 같은 방법으로 지워요. 그래서 남는 단서는 "하나라도 더 빼면 논리만으로는 안 풀리는" 최소한의 묶음이에요.` },
          { type: 'figure', wide: true, node: givensBars('ko') },
          { type: 'list', items: [
            `**처음 놓인 돌**: ${P.givens.min}~${P.givens.max}개, 중앙값 ${P.givens.median}개(평균 ${P.givens.mean.toFixed(2)}개). 64칸 중 열 칸도 안 돼요.`,
            `**= / × 표시**: ${P.signs.min}~${P.signs.max}개, 중앙값 ${P.signs.median}개. 표시가 하나도 없는 문제는 ${P.signs.noSigns}개예요. 이 사이트의 8×8은 늘 표시가 함께 있어요.`,
            `**단서 합계**: ${P.clues.min}~${P.clues.max}개, 중앙값 ${P.clues.median}개.`,
          ] },
          { type: 'p', text: `돌이 단 ${exGivens}개뿐인 문제도 있어요. 아래는 챌린지에 쓰지 않는 시드 ${X.seed}번으로 만든 같은 생성기의 문제예요(챌린지 문제의 답을 공개하지 않으려고 풀 밖의 시드를 골랐어요). 가운데 돌 하나와 표시 ${X.signs.length}개만으로 64칸이 모두 정해져요.` },
          { type: 'figure', node: <BinairoFigure n={8} givens={X.givens} signs={X.signs} label={`돌 ${exGivens}개와 표시 ${X.signs.length}개뿐인 8×8 비나이로 문제`} />, caption: `시드 ${X.seed}: 처음 놓인 돌 ${exGivens}개, 표시 ${X.signs.length}개` },
        ],
      },
      {
        id: 'which-rule',
        title: '어떤 규칙이 빈칸을 채우나',
        blocks: [
          { type: 'p', text: `${n(P.boards)}개 문제를 게임의 풀이 순서 그대로 풀면서, 빈칸 하나하나를 **처음 채운 규칙**에 표시를 해 봤어요. 한 바퀴는 모든 가로·세로줄을 한 번씩 보고(반 채움, 붙은 두 알, 사이 칸 순서) 마지막에 표시를 모두 보는 거예요. 같은 바퀴 안에서 채운 칸은 다음 줄을 볼 때 바로 쓰여요.` },
          { type: 'figure', wide: true, node: ruleBars('ko') },
          { type: 'p', text: `가장 많이 일한 건 **반 채움**(${pc(P.rules.count, FILLED)})과 **붙은 두 알**(${pc(P.rules.pair, FILLED)})이에요. 표시는 ${pc(P.rules.sign, FILLED)}, 사이 칸은 ${pc(P.rules.gap, FILLED)}예요. 그런데 시작은 다르게 생겼어요. 첫 바퀴에 채워진 칸 ${n(FIRST)}개 가운데 ${pc(P.firstSweep.sign, FIRST)}가 표시 덕분이었고, 반 채움은 ${n(P.firstSweep.count)}칸뿐이었어요. 돌이 몇 개 없는 초반에는 표시가 길을 열고, 판이 차 갈수록 셋 연속 금지와 반반 규칙이 나머지를 메우는 구조예요.` },
          { type: 'p', text: `풀이에 걸리는 바퀴 수는 ${P.sweeps.min}~${P.sweeps.max}바퀴, 중앙값 ${P.sweeps.median}바퀴예요. 바퀴 수가 많을수록 "이 칸이 정해져야 저 칸이 정해지는" 사슬이 길다는 뜻이에요.` },
          { type: 'figure', node: <BinairoFigure n={8} givens={X.givens} signs={X.signs} cells={X.answer} rules={X.cellRule} label={`시드 ${X.seed} 문제의 정답. 칸 색은 그 칸을 처음 채운 규칙`} />, caption: `시드 ${X.seed}의 정답. ${X.sweeps}바퀴에 걸쳐 붙은 두 알 ${X.by.pair}칸, 반 채움 ${X.by.count}칸, 표시 ${X.by.sign}칸이 채워졌어요.` },
          { type: 'figure', wide: true, node: ruleLegend('ko') },
        ],
      },
      {
        id: 'times',
        title: '단서가 적으면 더 어려울까',
        blocks: [
          { type: 'p', text: `직관적으로는 처음 놓인 돌이 적을수록 어려울 것 같아요. 그래서 ${T.range.from}부터 ${T.range.to}까지의 8×8 챌린지 성공 기록 ${n(T.runs)}건(문제 ${n(T.boards)}개, 부정 표시가 붙은 기록 제외)의 푼 시간을 문제의 돌 수별로 나눠 봤어요. 개별 기록이나 닉네임은 보지 않았고, 시드와 시간만 읽어 묶음별 중앙값을 냈어요.` },
          { type: 'table', caption: '처음 놓인 돌의 수별 푼 시간 (초)', head: ['돌 수', '기록 수', '중앙값 (25–75%)'], rows: timeRows('ko') },
          { type: 'p', text: `차이가 거의 없어요. 돌이 1~4개인 문제의 중앙값은 ${T.byGivens[0].medianSec!.toFixed(0)}초, 9~12개인 문제는 ${T.byGivens[3].medianSec!.toFixed(0)}초예요. 순위 상관계수(스피어만)로도 ${T.spearmanGivens.toFixed(2)}, 사실상 0이에요. 돌이 적은 문제는 표시가 조금 더 남는 편이고(돌 1~4개 문제는 표시 평균 ${SG[0].meanSigns.toFixed(1)}개, 9~12개 문제는 ${SG[3].meanSigns.toFixed(1)}개), 생성기가 늘 "논리로 풀리는 최소한"까지만 지우니, 돌의 수는 난이도를 거의 말해 주지 않아요.` },
          { type: 'table', caption: '풀이 바퀴 수별 푼 시간 (초)', head: ['바퀴 수', '기록 수', '중앙값 (25–75%)'], rows: sweepRows() },
          { type: 'p', text: `바퀴 수는 조금 더 말해 줘요. 5~8바퀴 문제의 중앙값은 ${T.bySweeps[0].medianSec.toFixed(0)}초, 15바퀴 이상은 ${T.bySweeps[4].medianSec.toFixed(0)}초예요. 상관계수는 ${T.spearmanSweeps.toFixed(2)}로 약하지만 방향은 분명해요. 어려운 비나이로는 단서가 적은 문제가 아니라 **추론의 사슬이 긴 문제**예요. 사람은 바퀴마다 판 전체를 훑지 않고 눈에 띄는 곳부터 채우니 바퀴 수와 똑같이 움직이지는 않지만, 사슬이 길면 그만큼 다음 한 칸을 찾는 시간이 늘어나요.` },
          { type: 'callout', tone: 'tip', title: '그래서 풀 때는', text: '초반에는 돌보다 **표시**를 먼저 보세요. 첫 바퀴에 채워지는 칸의 4분의 3이 표시에서 나와요. 판이 반쯤 찬 뒤에는 줄마다 흑과 백을 세어 **반 채움**을 찾는 게 가장 많이 먹혀요.' },
          { type: 'figure', wide: true, node: playLink('ko') },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**줄 세기**: 길이 n의 모든 흑백 배치(2ⁿ가지)에서 셋 연속과 반반을 검사했어요.',
            '**판 세기**: 규칙을 지키는 가로줄만 위에서부터 쌓는 동적 계획법. 상태는 바로 위 두 줄과 칸별 흑의 수예요. 6×6과 8×8은 가로줄을 모든 순서로 쌓고 세로줄을 검사하는 전수 나열로 같은 수를 확인했어요.',
            '**문제 다시 만들기**: logic_pool의 8×8 비나이로 시드 4,000개를 게임 코드(src/lib/binairo.ts)의 generate로 다시 만들고, 게임의 풀이(countSolutions의 논리 전용 단계)를 규칙별로 기록하도록 옮겨 적어 돌렸어요. 4,000개 모두 논리만으로 끝까지 풀렸어요.',
            '**시간**: logic_runs에서 8×8 비나이로 챌린지 중 성공했고 부정 표시가 없는 기록의 시드(logic_boards)와 걸린 시간만 읽었어요(읽기 전용). 사용자 정보는 읽지 않았어요.',
            '**다시 돌리기**: node scripts/binairo-count/count.ts (세기만: --no-db). 표 데이터는 --ts src/content/devlog/data/binairo-count.ts로 만든 파일을 그대로 읽어요.',
          ] },
        ],
      },
    ],
    sources: [
      '계산 스크립트 scripts/binairo-count/count.ts: 줄과 판의 정확한 수(동적 계획법 + 6×6·8×8 전수 확인), 챌린지 문제 4,000개의 단서와 규칙별 몫, 푼 시간 집계(읽기 전용). 표 데이터는 이 스크립트가 만든 src/content/devlog/data/binairo-count.ts예요.',
      '게임 규칙과 생성기: src/lib/binairo.ts (conflicts, countSolutions, generate).',
      `푼 시간: logic_runs의 8×8 비나이로 챌린지 성공 기록 ${n(T.runs)}건(${T.range.from}~${T.range.to}, 부정 표시 제외), 2026-12-06 집계. 시드와 시간만 읽었어요.`,
    ],
  },
  en: {
    meta: {
      title: 'How many Binairo answers are there? 12,413,918 on 8×8, and why 19 clues are enough | Making of',
      description: 'Counted exactly by dynamic programming, the rules of Binairo (Takuzu) allow 12,413,918 filled 8×8 grids. We rebuilt our 4,000 challenge boards to see how many stones and =/× signs they keep, which rule fills each cell, and whether clue count predicts solve time in real records.',
      keywords: ['Binairo', 'Takuzu', 'binary puzzle', 'Binairo strategy', 'Binairo rules', 'how many Takuzu grids', 'logic puzzle combinatorics', 'making of'],
    },
    title: 'How many Binairo answers are there?',
    lead: 'Exactly 12,413,918 grids keep the rules on 8×8. How few stones can point at one of them?',
    intro: [
      'Binairo has two rules: no three of a colour in a row, and every line half black, half white. How tightly do two short rules bind 64 cells? This post answers that with exact numbers, then checks how few clues our challenge boards actually keep and whether that number has anything to do with difficulty.',
      'The counting uses no player data at all. A dynamic program stacks the board row by row to get exact totals, and brute-force listing confirms the smaller sizes. Only the last section, on solving times, uses challenge records — as aggregates.',
    ],
    summary: 'Exactly 12,413,918 grids keep the rules on 8×8. The clue counts of 4,000 challenge boards, each rule’s share of the work, and whether clue count predicts solving time — by computation and records.',
    sections: [
      {
        id: 'rules',
        title: 'Two rules, and the moves they force',
        blocks: [
          { type: 'p', text: 'PUZZLTHINK’s Binairo fills an even-sized board with black and white stones. The rules: **no three of one colour in a row** (across or down), **every line half black and half white**, plus marks between neighbours (**=** same colour, **×** different). The “no two identical lines” rule common elsewhere is not used here, and the counts below follow this site’s rules exactly.' },
          { type: 'p', text: 'Four forcing rules follow directly. They are also exactly what the game uses to decide whether a new board “solves by logic alone”.' },
          { type: 'cards', columns: 2, items: [
            strip([1, 1, 2], [2], 'next to two blacks is white', 'Pair: next to two equal stones, the other colour'),
            strip([1, 2, 1], [1], 'between two blacks is white', 'Gap: between two equal stones, the other colour'),
            strip([1, 1, 2, 1, 2, 2, 1, 2], [4, 5, 7], 'four blacks, so the rest are white', 'Half full: one colour at half, the rest are the other'),
            { title: 'Signs: one side settles the other', body: 'If one side of an = holds black, so does the other; across an ×, white. A sign settles its neighbour the moment one stone is known.' },
          ] },
        ],
      },
      {
        id: 'lines',
        title: 'How many single lines?',
        blocks: [
          { type: 'p', text: 'Start with one line rather than the board. An 8-cell line can be coloured 2⁸ = 256 ways. Of those, 68 have no three in a row, and **34** are also half and half. Only 34 of 256 lines — about 1 in 7.5 — keep the rules.' },
          { type: 'table', caption: 'Lines by length (full listing)', head: ['Length', 'All', 'No three', '+ balanced'], rows: lineRows() },
          { type: 'p', text: 'The share falls quickly with length: 14 of 64 (22%) at six cells, 208 of 4,096 (5%) at twelve. And on a board both rules bind 8 rows and 8 columns at once, so the board as a whole is bound much more tightly.' },
        ],
      },
      {
        id: 'grids',
        title: 'How many whole boards?',
        blocks: [
          { type: 'p', text: 'To count whole boards, build them top-down from the 34 legal rows. After each row you only need to remember what the column checks will need: the two rows just above (for three in a row) and each column’s black count so far (for half and half). Merge the counts of states that remember the same thing (dynamic programming), and the total after eight rows is the answer.' },
          { type: 'table', caption: 'Grids that keep the rules (exact). The last column is the fewest yes/no questions about fixed cells that can single out one answer', head: ['Board', 'All colourings', 'Legal grids', 'Questions'], rows: gridRows('en') },
          { type: 'p', text: `4×4 has 90, 6×6 has 11,222 and 8×8 has **12,413,918**. For 6×6 and 8×8 a brute-force listing — every ordering of legal rows, columns checked one by one — gave the same numbers. Of the 2⁶⁴ (about 1.8 × 10¹⁹) ways to colour an 8×8 board, roughly one in ${(oneIn / 1e12).toFixed(1)} trillion keeps the rules.` },
          { type: 'callout', tone: 'note', title: 'Why no 10×10?', text: 'Counting 10×10 the same way, the states to remember passed 16 million (the limit of the table the script uses) partway down the board and it stopped. Every challenge board in this post is 8×8, so for 10×10 we give only the line count (84).' },
          { type: 'h3', text: 'Pointing at one answer' },
          { type: 'p', text: 'How many clues does it take to single out one board among 12.4 million? If the clue positions were fixed in advance and each clue only answered “is this cell black?”, c clues could tell apart at most 2ᶜ boards.' },
          { type: 'figure', wide: true, node: <Formula note="So yes/no questions about fixed cells would need at least 24.">{INFO}</Formula> },
          { type: 'p', text: `Yet, as the next section shows, our boards keep a median of ${P.clues.median} clues (stones plus signs), and as few as ${P.clues.min}. Fewer than 24 is enough because **where the clues go is chosen by looking at the answer**. The positions themselves carry information: the setter keeps only the spots that say the most.` },
        ],
      },
      {
        id: 'pool',
        title: 'The clues on our challenge boards',
        blocks: [
          { type: 'p', text: `We rebuilt all ${n(P.boards)} 8×8 challenge boards from their seeds with the game’s own generator. It starts from the full answer and tries removing stones one at a time, keeping a removal whenever the four forcing rules still solve the board to the end. Then it does the same with the signs (which start on 22% of neighbouring pairs). What remains is a minimal set: take away any one clue and logic alone no longer finishes.` },
          { type: 'figure', wide: true, node: givensBars('en') },
          { type: 'list', items: [
            `**Given stones**: ${P.givens.min} to ${P.givens.max}, median ${P.givens.median} (mean ${P.givens.mean.toFixed(2)}). Fewer than ten of 64 cells.`,
            `**= / × signs**: ${P.signs.min} to ${P.signs.max}, median ${P.signs.median}. Boards with no sign: ${P.signs.noSigns}. On this site an 8×8 board always comes with signs.`,
            `**All clues**: ${P.clues.min} to ${P.clues.max}, median ${P.clues.median}.`,
          ] },
          { type: 'p', text: `Some boards keep just ${exGivens} stone. Below is a board from the same generator with seed ${X.seed}, which is not in the challenge pool (so no challenge answer is shown). One stone in the middle and ${X.signs.length} signs settle all 64 cells.` },
          { type: 'figure', node: <BinairoFigure n={8} givens={X.givens} signs={X.signs} label={`An 8×8 Binairo board with ${exGivens} stone and ${X.signs.length} signs`} />, caption: `Seed ${X.seed}: ${exGivens} given stone, ${X.signs.length} signs` },
        ],
      },
      {
        id: 'which-rule',
        title: 'Which rule fills the cells?',
        blocks: [
          { type: 'p', text: `We solved all ${n(P.boards)} boards in the game’s own order and tagged every empty cell with **the rule that filled it first**. One sweep looks at every row and column once (half full, then pair, then gap) and finally at every sign. A cell filled during a sweep is used straight away by the lines after it.` },
          { type: 'figure', wide: true, node: ruleBars('en') },
          { type: 'p', text: `The workhorses are **half full** (${pc(P.rules.count, FILLED)}) and **pair** (${pc(P.rules.pair, FILLED)}); signs fill ${pc(P.rules.sign, FILLED)} and gaps ${pc(P.rules.gap, FILLED)}. The start looks different, though. Of the ${n(FIRST)} cells filled in the first sweep, ${pc(P.firstSweep.sign, FIRST)} came from signs, and half full filled only ${n(P.firstSweep.count)}. Early on, with few stones down, the signs open the way; as the board fills, the no-three and half-and-half rules do the rest.` },
          { type: 'p', text: `Solving takes ${P.sweeps.min} to ${P.sweeps.max} sweeps, median ${P.sweeps.median}. More sweeps mean a longer chain of “this cell settles that one”.` },
          { type: 'figure', node: <BinairoFigure n={8} givens={X.givens} signs={X.signs} cells={X.answer} rules={X.cellRule} label={`The answer to seed ${X.seed}; each cell is tinted by the rule that filled it`} />, caption: `The answer to seed ${X.seed}. Over ${X.sweeps} sweeps: pair ${X.by.pair} cells, half full ${X.by.count}, signs ${X.by.sign}.` },
          { type: 'figure', wide: true, node: ruleLegend('en') },
        ],
      },
      {
        id: 'times',
        title: 'Are fewer clues harder?',
        blocks: [
          { type: 'p', text: `Intuition says fewer given stones should mean a harder board. So we split ${n(T.runs)} successful 8×8 challenge runs from ${T.range.from} to ${T.range.to} (${n(T.boards)} boards, flagged runs excluded) by the board’s stone count. No single run or nickname was read: only seeds and times, as medians per group.` },
          { type: 'table', caption: 'Solving time by given stones (seconds)', head: ['Stones', 'Runs', 'Median (25–75%)'], rows: timeRows('en') },
          { type: 'p', text: `There is almost no difference. Boards with 1–4 stones take a median ${T.byGivens[0].medianSec!.toFixed(0)} s, boards with 9–12 take ${T.byGivens[3].medianSec!.toFixed(0)} s. The rank correlation (Spearman) is ${T.spearmanGivens.toFixed(2)}: essentially zero. Boards with fewer stones keep somewhat more signs (a mean of ${SG[0].meanSigns.toFixed(1)} at 1–4 stones against ${SG[3].meanSigns.toFixed(1)} at 9–12), and the generator always strips down to the logical minimum, so the stone count says almost nothing about difficulty.` },
          { type: 'table', caption: 'Solving time by sweeps needed (seconds)', head: ['Sweeps', 'Runs', 'Median (25–75%)'], rows: sweepRows() },
          { type: 'p', text: `Sweeps say a little more: a median ${T.bySweeps[0].medianSec.toFixed(0)} s at 5–8 sweeps against ${T.bySweeps[4].medianSec.toFixed(0)} s at 15 or more. The correlation, ${T.spearmanSweeps.toFixed(2)}, is weak but points one way. A hard Binairo is not one with few clues but one with **a long chain of deductions**. People don’t sweep the whole board in order — they fill whatever catches the eye — so time doesn’t track sweeps exactly, but a longer chain means a longer hunt for the next cell.` },
          { type: 'callout', tone: 'tip', title: 'So when you play', text: 'Early on, look at the **signs** before the stones: three quarters of the first sweep’s cells come from them. Once the board is about half full, counting blacks and whites line by line for **half full** pays off most.' },
          { type: 'figure', wide: true, node: playLink('en') },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Lines**: every colouring of length n (2ⁿ) checked for three in a row and balance.',
            '**Boards**: dynamic programming over legal rows, top-down; the state is the two rows above and each column’s black count. For 6×6 and 8×8 a full listing (all orderings of legal rows, columns checked) gives the same numbers.',
            '**Rebuilding the boards**: the 4,000 8×8 Binairo seeds in logic_pool, rebuilt with generate from the game code (src/lib/binairo.ts), then solved with a copy of the game’s logic-only propagation (countSolutions) that records which rule set each cell. All 4,000 solve to the end by logic alone.',
            '**Times**: from logic_runs, successful unflagged 8×8 Binairo challenge runs — only the board seed (logic_boards) and the time were read (read-only). No user data was read.',
            '**Run it again**: node scripts/binairo-count/count.ts (counting only: --no-db). The tables read the file written by --ts src/content/devlog/data/binairo-count.ts.',
          ] },
        ],
      },
    ],
    sources: [
      'Script scripts/binairo-count/count.ts: exact line and grid counts (dynamic programming, plus full listings for 6×6 and 8×8), clues and rule shares for the 4,000 challenge boards, and solving-time aggregates (read-only). The tables read src/content/devlog/data/binairo-count.ts, written by that script.',
      'Rules and generator: src/lib/binairo.ts (conflicts, countSolutions, generate).',
      `Solving times: ${n(T.runs)} successful 8×8 Binairo challenge runs in logic_runs (${T.range.from} to ${T.range.to}, flagged runs excluded), taken 2026-12-06. Only seeds and times were read.`,
    ],
  },
};

export default article;
