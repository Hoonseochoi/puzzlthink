// 개발 이야기: 노노그램 — how often a random picture can be solved one line at a time, what the other pictures are,
// how many rounds of line logic our 15×15 challenge boards need, and how that matches real solving times. Every number
// comes from scripts/nonogram-lines/lines.ts via the generated ./data/nonogram-lines.ts (generator replay and pool:
// no player data; times: aggregate clear times of challenge runs, taken 2026-12-06).
import type { ReactNode } from 'react';
import type { DevlogArticle } from './types';
import { Link } from '@/i18n/routing';
import { Bars, Formula } from '@/components/devlog/figures';
import { LineOverlap, NonoFigure } from '@/components/devlog/LogicFigures';
import { NONOGRAM_LINES } from './data/nonogram-lines';

type Loc = 'ko' | 'en';
const D = NONOGRAM_LINES;
const P = D.pool;
const T = D.times!;
const X = D.example;
const G = (size: number) => D.generator.find((g) => g.size === size)!;
const G5 = G(5), G10 = G(10), G15 = G(15);

const n = (v: number) => v.toLocaleString('en-US');
const pc = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
const known = (s: readonly number[]) => s.filter((v) => v !== -1).length;
const snap = (k: number) => X.rounds[k - 1];
const fresh = (k: number) => snap(k).map((v, i) => v !== -1 && (k === 1 || snap(k - 1)[i] === -1));
const roundFig = (k: number, label: string) => <NonoFigure size={X.size} clues={X.clues} state={snap(k)} fresh={fresh(k)} label={label} />;
const LAST = X.rounds.length;

const genRows = () => [G5, G10, G15].map((g) => [`${g.size}×${g.size}`, n(g.drawn), n(g.kept), pc(g.keptRate)]);
const rejectRows = () => [G5, G10, G15].map((g) => [`${g.size}×${g.size}`, n(g.sample), `${g.several} (${pc(g.several / g.sample, 0)})`, `${g.uniqueDeep} (${pc(g.uniqueDeep / g.sample, 0)})`]);
const ROUND_GROUPS: [string, number, number][] = [['2–3', 2, 3], ['4', 4, 4], ['5', 5, 5], ['6', 6, 6], ['7', 7, 7], ['8', 8, 8], ['9–10', 9, 10], ['11–15', 11, 15], ['16+', 16, 99]];
const roundBars = (loc: Loc) => (
  <Bars
    title={loc === 'ko' ? `줄 논리 라운드 수 (15×15 챌린지 문제 ${n(P.boards)}개)` : `Rounds of line logic (${n(P.boards)} 15×15 challenge boards)`}
    color="#3fcf6a"
    items={ROUND_GROUPS.map(([label, lo, hi]) => ({
      label: loc === 'ko' ? `${label}라운드` : `${label} rounds`,
      value: Number(((100 * P.rounds.hist.filter((h) => h.v >= lo && h.v <= hi).reduce((s, h) => s + h.n, 0)) / P.boards).toFixed(1)),
    }))}
  />
);
type TimeGroup = { label: string; runs: number; medianMin: number | null; p25Min: number | null; p75Min: number | null };
const timeRows = (rows: readonly TimeGroup[], loc: Loc, unit: 'round' | 'pct') => rows.map((g) => [
  unit === 'round' ? (loc === 'ko' ? `${g.label}라운드` : g.label) : g.label,
  n(g.runs), `${g.medianMin!.toFixed(1)} (${g.p25Min!.toFixed(1)}–${g.p75Min!.toFixed(1)})`,
]);

const SLACK = <>여유 = 15 − (7 + 5 + 1) = 2 &nbsp;→&nbsp; 확정 칸 = (7 − 2) + (5 − 2) = <b>8</b></>;
const SLACK_EN = <>slack = 15 − (7 + 5 + 1) = 2 &nbsp;→&nbsp; certain cells = (7 − 2) + (5 − 2) = <b>8</b></>;

const playLink = (loc: Loc): ReactNode => (
  <Link href="/nonogram" className="block rounded-2xl border border-[#3fcf6a]/40 bg-[#3fcf6a]/10 px-5 py-4 text-center text-[15px] font-black text-[#9ff0b6] hover:bg-[#3fcf6a]/20">
    {loc === 'ko' ? '노노그램 하러 가기 →' : 'Play Nonogram →'}
  </Link>
);

const article: DevlogArticle = {
  slug: 'line-logic-nonograms',
  category: 'making',
  games: ['nonogram'],
  published: '2026-12-06',
  updated: '2026-12-06',
  ko: {
    meta: {
      title: '노노그램, 줄 하나씩만 보고 풀 수 있는 그림 — 무작위 그림의 61%만 통과해요 | 개발 이야기',
      description: '노노그램(네모로직) 문제를 만들 때 무작위 그림이 "한 줄씩 보는 논리"만으로 풀리는 비율을 크기별로 재고, 떨어진 그림이 답이 여럿인지 추측이 필요한지 나눠 봤어요. 15×15 챌린지 문제 10,000개의 풀이 라운드 수와 실제 푼 시간의 관계까지 정리했어요.',
      keywords: ['노노그램', '노노그램 공략', '네모로직', '노노그램 푸는 법', 'Nonogram', '피크로스', '논리 퍼즐 생성', '줄 논리', '개발 이야기'],
    },
    title: '노노그램, 줄 하나씩만 보고 풀 수 있는 그림',
    lead: '무작위로 그린 15×15 그림 가운데 줄 논리만으로 끝까지 풀리는 건 61%. 나머지는 거의 다 답이 여러 개였어요.',
    intro: [
      'PUZZLTHINK의 노노그램은 모두 **추측 없이** 풀려요. 한 번에 한 줄만 보고 "이 줄의 숫자대로 칠하는 모든 방법이 동의하는 칸"을 채우는 일을 반복하면 그림이 끝까지 나와요. 우리가 그렇게 만들었거든요. 생성기는 그림을 무작위로 그려 보고, 줄 논리로 끝까지 풀리지 않으면 버리고 다시 그려요.',
      '그렇다면 얼마나 자주 버릴까요? 버린 그림은 무엇이 문제였을까요? 그리고 "줄 논리로 몇 라운드 만에 풀리는가"가 실제 사람이 푸는 시간과 관계있을까요? 생성기를 한 장 한 장 그대로 다시 돌려 세고, 챌린지 문제 10,000개를 다시 풀고, 실제 기록의 집계와 맞춰 봤어요.',
    ],
    summary: '무작위 그림이 줄 논리만으로 풀리는 비율(5×5 92%, 10×10 78%, 15×15 61%), 떨어진 그림의 정체, 챌린지 문제 10,000개의 풀이 라운드 수와 실제 푼 시간의 관계.',
    sections: [
      {
        id: 'one-line',
        title: '줄 하나의 논리: 겹치는 칸',
        blocks: [
          { type: 'p', text: '규칙은 간단해요. 줄 옆의 숫자는 그 줄에 칠해진 칸 덩어리의 길이를 순서대로 적은 거예요. 덩어리 사이에는 빈칸이 적어도 하나 있어요. 15칸 줄에 숫자가 "7 5"라면, 7칸 덩어리 하나와 5칸 덩어리 하나가 이 순서로 들어가요.' },
          { type: 'p', text: '빈 판에서 첫 수를 두는 방법은 **겹치기**예요. 덩어리를 모두 왼쪽으로 붙인 배치와 오른쪽으로 붙인 배치를 그려 보면, 같은 덩어리가 두 배치에서 모두 덮는 칸은 어떻게 놓아도 칠해져요.' },
          { type: 'figure', wide: true, node: <LineOverlap n={15} clue={[7, 5]} labels={['왼쪽', '오른쪽', '확정']} label="15칸 줄, 숫자 7 5: 왼쪽으로 붙인 배치, 오른쪽으로 붙인 배치, 두 배치가 겹치는 확정 칸" /> },
          { type: 'figure', wide: true, node: <Formula note="여유는 덩어리가 움직일 수 있는 칸 수예요. 덩어리마다 (길이 − 여유)칸이 확정돼요(음수면 0).">{SLACK}</Formula> },
          { type: 'p', text: `여유가 0인 줄(숫자와 빈칸 합이 정확히 15)은 첫눈에 끝나요. 빈 줄(숫자 0)도 마찬가지예요. 챌린지 15×15 문제는 가로·세로 30줄 가운데 이런 줄이 중앙값 ${P.zeroSlackLinesMedian}줄이에요. 한 줄의 숫자는 평균 ${P.blocksPerLine.toFixed(1)}개이고, 그림은 칸의 ${P.filledPct.toFixed(0)}% 정도가 칠해져 있어요.` },
          { type: 'p', text: '겹치기는 빈 줄에서만 쓰는 요령이고, 판이 채워지기 시작하면 줄마다 "이미 아는 칸과 맞는 모든 배치"를 따져야 해요. 게임의 풀이기는 이걸 정확히 해요. 한 줄에서 가능한 배치를 모두 세는 동적 계획법으로, 모든 배치에서 칠해지는 칸은 칠하고, 모든 배치에서 비는 칸은 ✕로 정해요. 이 글에서 "줄 논리"는 이 한 줄짜리 완벽한 추론을 가리켜요.' },
        ],
      },
      {
        id: 'rounds',
        title: '라운드: 줄 논리를 판 전체에 돌리기',
        blocks: [
          { type: 'p', text: '줄 논리를 판에 적용하는 방법을 하나로 정해 두면 문제끼리 비교할 수 있어요. 이 글에서는 **라운드**로 셌어요. 한 라운드는 가로 15줄과 세로 15줄을 각각 한 번씩, **그 라운드가 시작될 때의 판만 보고** 풀어요. 그 라운드에서 새로 정해진 칸은 다음 라운드부터 쓰여요. 1라운드는 빈 판의 겹치기와 같아요.' },
          { type: 'p', text: `아래는 챌린지에 쓰지 않는 10×10 그림(시드 ${X.seed})이에요. 1라운드에 100칸 중 ${known(snap(1))}칸, 2라운드까지 ${known(snap(2))}칸이 정해지고, ${LAST}라운드째에 그림이 완성돼요. 초록색이 그 라운드에서 새로 정해진 칸이에요.` },
          { type: 'cards', columns: 2, items: [
            { title: `1라운드: ${known(snap(1))}칸`, body: '빈 판에서 줄마다 겹치기. 빈 줄은 바로 끝나고, 숫자 8인 줄은 가운데 6칸이 정해져요.', figure: roundFig(1, '1라운드가 끝난 판') },
            { title: `2라운드: ${known(snap(2))}칸`, body: '1라운드에 정해진 칸이 세로줄의 여유를 줄여 줘요.', figure: roundFig(2, '2라운드가 끝난 판') },
            { title: `${LAST - 1}라운드: ${known(snap(LAST - 1))}칸`, body: '뒤로 갈수록 한 라운드에 몇 칸씩만 늘어요. 한 칸이 정해져야 다른 줄이 풀리는 사슬이에요.', figure: roundFig(LAST - 1, `${LAST - 1}라운드가 끝난 판`) },
            { title: `${LAST}라운드: 완성`, body: '마지막 라운드에 남은 칸이 정해지면 그림이 나와요.', figure: roundFig(LAST, '완성된 판') },
          ] },
        ],
      },
      {
        id: 'generator',
        title: '무작위 그림은 얼마나 자주 통과할까',
        blocks: [
          { type: 'p', text: '생성기는 이렇게 그려요. 판의 왼쪽 절반을 무작위로 칠하고(크기마다 정한 비율 ±4%) 오른쪽에 거울처럼 복사해 그림 같은 모양을 만든 뒤, 칸의 4%를 무작위로 뒤집어 완전한 대칭을 깨요. 그 그림의 숫자로 줄 논리를 돌려 그림이 끝까지 다시 나오면 채택, 아니면 버리고 다음 그림을 그려요.' },
          { type: 'p', text: '스크립트는 이 과정을 같은 난수 순서로 한 장 한 장 재현했어요(재현한 마지막 그림이 게임의 결과와 모두 같은지 확인했어요). 5×5와 10×10은 시드 1~3,000번, 15×15는 실제 챌린지 시드 10,000개예요.' },
          { type: 'table', caption: '크기별 생성기 통과율', head: ['크기', '그린 그림', '채택', '통과율'], rows: genRows() },
          { type: 'p', text: `판이 커질수록 통과율이 떨어져요. 5×5는 ${pc(G5.keptRate)}, 10×10은 ${pc(G10.keptRate)}, 15×15는 **${pc(G15.keptRate)}**예요. 15×15 문제 하나를 만들려면 평균 ${G15.picturesPerBoard.toFixed(2)}장을 그려야 하는 셈이에요.` },
          { type: 'h3', text: '버린 그림은 무엇이 문제였나' },
          { type: 'p', text: `버린 그림을 크기마다 최대 ${G15.sample}장씩 골라, 줄 논리에 "한 칸을 두 가지로 다 해 보기"를 더한 완전 탐색으로 답의 개수를 셌어요. 15×15에서는 ${G15.sample}장 중 **${G15.several}장(${pc(G15.several / G15.sample, 0)})이 답이 둘 이상**이었어요. 같은 숫자로 다른 그림도 만들 수 있으니, 애초에 문제가 될 수 없는 그림이에요. 답이 하나인데 줄 논리만으로는 못 푸는 그림은 ${G15.uniqueDeep}장(${pc(G15.uniqueDeep / G15.sample, 0)})뿐이었어요. 탐색 한도에 걸려 판정을 못 한 그림은 없었어요.` },
          { type: 'table', caption: '버린 그림 표본을 끝까지 탐색한 결과', head: ['크기', '표본', '답이 여럿', '답은 하나, 줄 논리로 막힘'], rows: rejectRows() },
          { type: 'p', text: `작은 판에서는 그 비율이 달라요. 5×5는 버린 ${G5.sample}장 중 ${G5.uniqueDeep}장(${pc(G5.uniqueDeep / G5.sample, 0)}), 10×10은 ${G10.sample}장 중 ${G10.uniqueDeep}장(${pc(G10.uniqueDeep / G10.sample, 0)})이 "답은 하나인데 줄 논리로는 막히는" 그림이었어요. 판이 커질수록 그림이 실패하는 이유는 거의 전부 "답이 여럿"이 돼요. 칠한 칸과 빈칸을 맞바꿔도 모든 숫자가 그대로인 모양(2×2 안에서 대각선으로 엇갈린 네 칸이 대표적이에요)이 들어설 자리가 판이 클수록 많아지는 것이 한 가지 이유로 보여요. 이 부분은 계산으로 확인한 게 아니라 해석이에요.` },
          { type: 'callout', tone: 'note', title: '줄 논리로 안 풀리는 좋은 문제는 버려지나요?', text: `네. 답이 하나인 그림 중에도 줄 논리가 막히는 그림(15×15 표본의 ${pc(G15.uniqueDeep / G15.sample, 0)})은 버려요. 그런 문제는 두 줄 이상을 함께 보거나 가정을 세워 모순을 찾아야 하는데, 챌린지에서는 "추측 없이 풀린다"는 약속을 지키는 쪽을 골랐어요.` },
        ],
      },
      {
        id: 'pool',
        title: '챌린지 문제는 몇 라운드에 풀리나',
        blocks: [
          { type: 'p', text: `통과한 15×15 챌린지 문제 ${n(P.boards)}개를 모두 라운드 방식으로 다시 풀었어요. 라운드 수는 ${P.rounds.min}~${P.rounds.max}, 중앙값 **${P.rounds.median}라운드**예요. 같은 "줄 논리로 풀리는 문제"라도 사슬의 길이가 열 배 넘게 차이 나요.` },
          { type: 'figure', wide: true, node: roundBars('ko') },
          { type: 'p', text: `1라운드(빈 판의 겹치기)만으로 정해지는 칸은 중앙값 ${P.firstRoundPct.median.toFixed(0)}%예요. 하위 10% 문제는 ${P.firstRoundPct.p10.toFixed(0)}% 이하, 상위 10%는 ${P.firstRoundPct.p90.toFixed(0)}% 이상이에요. 첫 라운드에 판의 절반이 열리는 문제와 다섯 칸에 한 칸만 열리는 문제가 같은 챌린지 풀에 섞여 있다는 뜻이에요.` },
        ],
      },
      {
        id: 'times',
        title: '라운드 수는 실제 난이도와 맞을까',
        blocks: [
          { type: 'p', text: `${T.range.from}부터 ${T.range.to}까지의 15×15 챌린지 성공 기록 ${n(T.runs)}건(문제 ${n(T.boards)}개, 부정 표시 제외)을 문제의 라운드 수별로 나눴어요. 시드와 걸린 시간만 읽었고, 사람별 기록은 보지 않았어요. 전체 중앙값은 ${T.medianMin.toFixed(1)}분이에요.` },
          { type: 'table', caption: '라운드 수별 푼 시간 (분)', head: ['라운드', '기록 수', '중앙값 (25–75%)'], rows: timeRows(T.byRounds, 'ko', 'round') },
          { type: 'p', text: `라운드가 늘수록 시간이 꾸준히 늘어요. 5라운드 이하 문제의 중앙값은 ${T.byRounds[0].medianMin!.toFixed(1)}분, 11라운드 이상은 ${T.byRounds[5].medianMin!.toFixed(1)}분이에요. 순위 상관계수는 ${T.spearmanRounds.toFixed(2)}이에요.` },
          { type: 'table', caption: '1라운드에 정해지는 칸의 비율별 푼 시간 (분)', head: ['1라운드 확정', '기록 수', '중앙값 (25–75%)'], rows: timeRows(T.byFirst, 'ko', 'pct') },
          { type: 'p', text: `첫 라운드가 얼마나 열어 주는지도 비슷하게 말해 줘요(상관계수 ${T.spearmanFirst.toFixed(2)}, 많이 열릴수록 빠름). 35% 이상 열리는 문제의 중앙값은 ${T.byFirst[3].medianMin!.toFixed(1)}분, 15% 미만인 문제는 ${T.byFirst[0].medianMin!.toFixed(1)}분이에요(이 묶음은 기록이 ${T.byFirst[0].runs}건뿐이라 흔들림이 커요).` },
          { type: 'p', text: '상관계수 0.2대는 "이것만으로 다 설명된다"와는 거리가 멀어요. 같은 문제도 사람마다 몇 배씩 시간이 다르니까요. 그래도 방향은 분명해요. 사람은 라운드 순서대로 풀지 않고 눈에 띄는 줄부터 채우지만, 줄 논리의 사슬이 긴 문제는 사람에게도 길어요. 같은 방식으로 비나이로를 재 봤을 때 단서 수는 시간과 거의 무관했던 것과 대조적이에요.' },
          { type: 'callout', tone: 'tip', title: '그래서 풀 때는', text: '처음에는 여유가 작은 줄(숫자 합 + 빈칸이 판 크기에 가까운 줄)부터 겹치기를 하세요. 첫 라운드에 열리는 칸이 많을수록 나머지가 빨리 풀린다는 게 기록으로도 보여요. 막히면 칸이 많이 정해진 줄로 돌아가 "남은 배치가 모두 동의하는 칸"을 다시 찾아보세요. 그게 다음 라운드예요.' },
          { type: 'figure', wide: true, node: playLink('ko') },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**생성기 재현**: 게임 코드(src/lib/nonogram.ts)의 generate와 같은 난수 순서로 그림을 한 장씩 다시 그리고, 같은 줄 논리(solveByLines)로 채택 여부를 판정했어요. 시드마다 마지막 그림이 generate의 결과와 같은지 확인했어요.',
            '**버린 그림의 정체**: 크기마다 앞에서부터 최대 400장(5×5는 버린 그림이 253장이라 전부)을 줄 논리 + 한 칸 두 갈래 탐색으로 끝까지 풀어 답이 둘 이상인지 확인했어요(탐색 한도 2만 노드, 한도에 걸린 그림 0장).',
            '**라운드**: 게임의 한 줄 풀이(solveLine)를, 라운드마다 그 시작 판만 보고 30줄 전체에 적용했어요. 챌린지 시드 10,000개 모두 막힘 없이 완성됐어요.',
            '**시간**: logic_runs에서 15×15 노노그램 챌린지 중 성공했고 부정 표시가 없는 기록의 시드(logic_boards)와 걸린 시간만 읽었어요(읽기 전용). 사용자 정보는 읽지 않았어요.',
            '**다시 돌리기**: node scripts/nonogram-lines/lines.ts (기록 없이: --no-db). 표 데이터는 --ts src/content/devlog/data/nonogram-lines.ts로 만든 파일을 그대로 읽어요.',
          ] },
        ],
      },
    ],
    sources: [
      '계산 스크립트 scripts/nonogram-lines/lines.ts: 생성기 재현과 통과율, 버린 그림의 답 개수, 챌린지 문제 10,000개의 라운드 수, 푼 시간 집계(읽기 전용). 표 데이터는 이 스크립트가 만든 src/content/devlog/data/nonogram-lines.ts예요.',
      '게임 코드: src/lib/nonogram.ts (solveLine, solveByLines, generate).',
      `푼 시간: logic_runs의 15×15 노노그램 챌린지 성공 기록 ${n(T.runs)}건(${T.range.from}~${T.range.to}, 부정 표시 제외), 2026-12-06 집계. 시드와 시간만 읽었어요.`,
    ],
  },
  en: {
    meta: {
      title: 'Nonograms you can solve one line at a time — only 61% of random pictures pass | Making of',
      description: 'We measured, per size, how often a random picture can be solved by pure one-line-at-a-time logic when building nonogram puzzles, and what the rejected pictures are: several answers, or one answer that needs guessing. Plus the rounds of line logic in 10,000 15×15 challenge boards against real solving times.',
      keywords: ['nonogram', 'nonogram strategy', 'picross', 'griddlers', 'how to solve nonograms', 'nonogram generator', 'line solving', 'logic puzzle', 'making of'],
    },
    title: 'Nonograms you can solve one line at a time',
    lead: 'Of random 15×15 pictures, 61% come out by line logic alone. Nearly all the rest have more than one answer.',
    intro: [
      'Every PUZZLTHINK nonogram solves **without guessing**. Look at one line at a time, fill the cells that every way of drawing that line’s numbers agrees on, repeat — and the picture comes out to the end. We made sure of that: the generator draws a random picture and, if line logic can’t finish it, throws it away and draws again.',
      'So how often does it throw one away? What was wrong with the rejects? And does “how many rounds of line logic a board needs” match how long people actually take? We replayed the generator picture by picture, re-solved all 10,000 challenge boards, and lined that up with aggregate records.',
    ],
    summary: 'How often random pictures pass line logic (5×5 92%, 10×10 78%, 15×15 61%), what the rejects are, and how the rounds of line logic in 10,000 challenge boards match real solving times.',
    sections: [
      {
        id: 'one-line',
        title: 'One line’s logic: the overlap',
        blocks: [
          { type: 'p', text: 'The rule is simple. The numbers beside a line list the lengths of its filled blocks, in order, with at least one empty cell between blocks. A 15-cell line marked “7 5” holds a block of 7 and then a block of 5.' },
          { type: 'p', text: 'On an empty board the first move is the **overlap**. Push every block to the left, then to the right: any cell the same block covers in both placements is filled however the blocks sit.' },
          { type: 'figure', wide: true, node: <LineOverlap n={15} clue={[7, 5]} labels={['Left', 'Right', 'Certain']} label="A 15-cell line marked 7 5: blocks pushed left, pushed right, and the overlap that is certain" /> },
          { type: 'figure', wide: true, node: <Formula note="Slack is how far the blocks can move. Each block fixes (length − slack) cells, or none if that is negative.">{SLACK_EN}</Formula> },
          { type: 'p', text: `A line with zero slack (numbers plus gaps exactly 15) is done at a glance, and so is an empty line (0). Our 15×15 challenge boards have a median of ${P.zeroSlackLinesMedian} such lines out of 30. A line carries ${P.blocksPerLine.toFixed(1)} numbers on average, and about ${P.filledPct.toFixed(0)}% of cells are filled.` },
          { type: 'p', text: 'The overlap is the empty-line trick. Once cells are known, each line needs “every placement consistent with what is known”. The game’s solver does exactly that: a dynamic program over all placements of one line fills cells that are filled in every placement and crosses cells that are empty in every placement. In this post “line logic” means this complete one-line reasoning.' },
        ],
      },
      {
        id: 'rounds',
        title: 'Rounds: line logic over the whole board',
        blocks: [
          { type: 'p', text: 'To compare boards we fix one way of applying line logic and count in **rounds**. A round solves each of the 15 rows and 15 columns once, **looking only at the board as it was when the round began**. Cells settled in a round are used from the next round on. Round 1 is the overlap on an empty board.' },
          { type: 'p', text: `Below is a 10×10 picture that is not a challenge board (seed ${X.seed}). Round 1 settles ${known(snap(1))} of 100 cells, round 2 brings it to ${known(snap(2))}, and the picture is complete after round ${LAST}. Green marks the cells settled in that round.` },
          { type: 'cards', columns: 2, items: [
            { title: `Round 1: ${known(snap(1))} cells`, body: 'The overlap on each line of an empty board. The empty row is done at once; each row marked 8 gets its middle 6 cells.', figure: roundFig(1, 'The board after round 1') },
            { title: `Round 2: ${known(snap(2))} cells`, body: 'Cells settled in round 1 cut the slack of the columns.', figure: roundFig(2, 'The board after round 2') },
            { title: `Round ${LAST - 1}: ${known(snap(LAST - 1))} cells`, body: 'Later rounds add only a few cells each: a chain where one cell must fall before another line opens.', figure: roundFig(LAST - 1, `The board after round ${LAST - 1}`) },
            { title: `Round ${LAST}: done`, body: 'The last round settles what is left and the picture appears.', figure: roundFig(LAST, 'The finished board') },
          ] },
        ],
      },
      {
        id: 'generator',
        title: 'How often does a random picture pass?',
        blocks: [
          { type: 'p', text: 'The generator paints the left half of the board at random (a set density per size, ±4%) and mirrors it to the right so it looks like a picture, then flips 4% of cells at random to break perfect symmetry. It runs line logic on that picture’s numbers; if the whole picture comes back, it is kept, otherwise it draws another.' },
          { type: 'p', text: 'The script replays this with the same random sequence, picture by picture (and checks that the last picture it replays matches the game’s result). 5×5 and 10×10 use seeds 1 to 3,000; 15×15 uses the 10,000 real challenge seeds.' },
          { type: 'table', caption: 'Generator pass rate by size', head: ['Size', 'Drawn', 'Kept', 'Pass rate'], rows: genRows() },
          { type: 'p', text: `The pass rate falls with size: ${pc(G5.keptRate)} at 5×5, ${pc(G10.keptRate)} at 10×10 and **${pc(G15.keptRate)}** at 15×15. One 15×15 board takes ${G15.picturesPerBoard.toFixed(2)} pictures on average.` },
          { type: 'h3', text: 'What was wrong with the rejects?' },
          { type: 'p', text: `We took up to ${G15.sample} rejected pictures per size and counted their answers with a full search (line logic plus trying a cell both ways). At 15×15, **${G15.several} of ${G15.sample} (${pc(G15.several / G15.sample, 0)}) had two or more answers**: the same numbers draw another picture too, so they could never be puzzles. Only ${G15.uniqueDeep} (${pc(G15.uniqueDeep / G15.sample, 0)}) had one answer that line logic alone could not reach. No picture hit the search limit.` },
          { type: 'table', caption: 'A full search over a sample of rejected pictures', head: ['Size', 'Sample', 'Several answers', 'One answer, line logic stalls'], rows: rejectRows() },
          { type: 'p', text: `Small boards differ. At 5×5, ${G5.uniqueDeep} of ${G5.sample} rejects (${pc(G5.uniqueDeep / G5.sample, 0)}) had a single answer that line logic gets stuck on; at 10×10, ${G10.uniqueDeep} of ${G10.sample} (${pc(G10.uniqueDeep / G10.sample, 0)}). As boards grow, failure is almost always “several answers”. One likely reason is that a bigger board has more room for shapes whose filled and empty cells can be swapped without changing any number (the classic is four cells crossing diagonally inside a 2×2). That part is our reading, not something the script measured.` },
          { type: 'callout', tone: 'note', title: 'Are good puzzles that line logic can’t solve thrown away?', text: `Yes. Pictures with one answer that still stall line logic (${pc(G15.uniqueDeep / G15.sample, 0)} of the 15×15 sample) are dropped too. They need two lines at once or a guess followed by a contradiction, and for challenges we chose to keep the promise that every board solves without guessing.` },
        ],
      },
      {
        id: 'pool',
        title: 'How many rounds do challenge boards need?',
        blocks: [
          { type: 'p', text: `We re-solved all ${n(P.boards)} 15×15 challenge boards in rounds. They take ${P.rounds.min} to ${P.rounds.max} rounds, median **${P.rounds.median}**. Boards that all “solve by line logic” still differ more than tenfold in chain length.` },
          { type: 'figure', wide: true, node: roundBars('en') },
          { type: 'p', text: `Round 1 alone (the overlap on an empty board) settles a median ${P.firstRoundPct.median.toFixed(0)}% of cells: ${P.firstRoundPct.p10.toFixed(0)}% or less for the bottom tenth and ${P.firstRoundPct.p90.toFixed(0)}% or more for the top tenth. Boards that open half their cells at once share the challenge pool with boards that open one cell in five.` },
        ],
      },
      {
        id: 'times',
        title: 'Do rounds match real difficulty?',
        blocks: [
          { type: 'p', text: `We split ${n(T.runs)} successful 15×15 challenge runs from ${T.range.from} to ${T.range.to} (${n(T.boards)} boards, flagged runs excluded) by the board’s rounds. Only seeds and times were read, no per-person records. The overall median is ${T.medianMin.toFixed(1)} minutes.` },
          { type: 'table', caption: 'Solving time by rounds (minutes)', head: ['Rounds', 'Runs', 'Median (25–75%)'], rows: timeRows(T.byRounds, 'en', 'round') },
          { type: 'p', text: `Time rises steadily with rounds: a median ${T.byRounds[0].medianMin!.toFixed(1)} minutes at 5 rounds or fewer, ${T.byRounds[5].medianMin!.toFixed(1)} at 11 or more. The rank correlation is ${T.spearmanRounds.toFixed(2)}.` },
          { type: 'table', caption: 'Solving time by share of cells settled in round 1 (minutes)', head: ['Round 1 settles', 'Runs', 'Median (25–75%)'], rows: timeRows(T.byFirst, 'en', 'pct') },
          { type: 'p', text: `How much the first round opens tells a similar story (correlation ${T.spearmanFirst.toFixed(2)}: the more it opens, the faster). Boards opening 35% or more take a median ${T.byFirst[3].medianMin!.toFixed(1)} minutes, boards opening under 15% take ${T.byFirst[0].medianMin!.toFixed(1)} (only ${T.byFirst[0].runs} runs there, so that group is noisy).` },
          { type: 'p', text: 'A correlation around 0.2 is far from “this explains everything” — the same board takes some people several times longer than others. But the direction is clear. People don’t solve in rounds; they fill whatever line catches the eye. Still, a long chain of line logic is long for people too. That contrasts with Binairo, where measured the same way the clue count had almost nothing to do with time.' },
          { type: 'callout', tone: 'tip', title: 'So when you play', text: 'Start with the overlap on lines with little slack (numbers plus gaps close to the board size). The records show that the more round 1 opens, the faster the rest goes. When stuck, go back to the lines with the most known cells and look again for cells every remaining placement agrees on — that is your next round.' },
          { type: 'figure', wide: true, node: playLink('en') },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Generator replay**: pictures redrawn one by one with the same random sequence as generate in the game code (src/lib/nonogram.ts) and judged with the same line logic (solveByLines). For every seed the last picture matches generate’s result.',
            '**What the rejects were**: per size, up to the first 400 rejects (all 253 at 5×5) solved to the end with line logic plus a two-way try on one cell, to see whether there were two or more answers (limit 20,000 nodes; no picture hit it).',
            '**Rounds**: the game’s one-line solver (solveLine) applied to all 30 lines per round, each round looking only at the board it started from. All 10,000 challenge seeds finish without stalling.',
            '**Times**: from logic_runs, successful unflagged 15×15 nonogram challenge runs — only the board seed (logic_boards) and the time were read (read-only). No user data was read.',
            '**Run it again**: node scripts/nonogram-lines/lines.ts (without records: --no-db). The tables read the file written by --ts src/content/devlog/data/nonogram-lines.ts.',
          ] },
        ],
      },
    ],
    sources: [
      'Script scripts/nonogram-lines/lines.ts: generator replay and pass rates, answer counts for rejected pictures, rounds for the 10,000 challenge boards, and solving-time aggregates (read-only). The tables read src/content/devlog/data/nonogram-lines.ts, written by that script.',
      'Game code: src/lib/nonogram.ts (solveLine, solveByLines, generate).',
      `Solving times: ${n(T.runs)} successful 15×15 nonogram challenge runs in logic_runs (${T.range.from} to ${T.range.to}, flagged runs excluded), taken 2026-12-06. Only seeds and times were read.`,
    ],
  },
};

export default article;
