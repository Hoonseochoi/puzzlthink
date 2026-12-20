// 랭커 플레이 분석: 구앗님의 슬리더링크와 안개 슬리더. Every number comes from ./data/ranker-columns.ts (aggregates of the
// player's own clears, taken 2026-12-20). Inferences are marked as such in the text.
import type { DevlogArticle } from './types';
import { PairedBars } from '@/components/devlog/figures';
import { CONTACT, D, FB, FIG, HOW_READ, SB, TAKEN, boards, drop, mmss, phaseChart, r0, sources, vsTable, weekChart } from './ranker-shared';

const P = D.slither.guat;
const F = D.fog.guat;
const w = P.weeks;

const fogBars = (loc: 'ko' | 'en') => (
  <PairedBars
    title={loc === 'ko' ? '안개 슬리더: 구앗님과 표본 (8×8 맵 클리어)' : 'Fog Slither: 구앗 and the sample (8×8 map clears)'}
    bins={loc === 'ko' ? ['실수 없이 끝낸 판', '숫자가 보이는 칸 옆의 수', '안개 속 변(숫자 없이)', '수 가운데 ✕'] : ['Clears with no mistake', 'Moves beside a visible number', 'Moves on fogged edges', 'Moves that are ✕']}
    a={[F.flawlessPct, F.byNumberPct, F.blindPct, F.xSharePct]}
    b={[FB.flawlessPct, FB.byNumberPct, FB.blindPct, FB.xSharePct]}
    labels={loc === 'ko' ? ['구앗님', '표본'] : ['구앗', 'Sample']}
  />
);

const article: DevlogArticle = {
  slug: 'ranker-guat',
  category: 'players',
  games: ['slitherlink', 'fogSlither'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: '구앗님의 슬리더링크·안개 슬리더 플레이 분석 — 틀리지 않는 수만 둬요 | 랭커 플레이 분석',
      description: `슬리더링크와 안개 슬리더 두 순위표에 모두 오른 랭커 구앗님의 기록 분석. 슬리더링크 4주 만에 ${drop(w[0][1], w[w.length - 1][1])}% 빨라진 성장, 한 수 만에 고치는 실수, 안개 슬리더에서 실수 없이 끝낸 판 ${r0(F.flawlessPct)}%와 새벽바람을 쓰는 법까지 정리했어요.`,
      keywords: ['슬리더링크 공략', '안개 슬리더 공략', '안개 슬리더 잘하는 법', '슬리더링크 랭커', '구앗', '새벽바람', 'PUZZLTHINK 랭킹'],
    },
    title: '구앗님의 슬리더링크·안개 슬리더 플레이 분석',
    lead: '두 게임 모두, 틀리지 않는 수만 골라서 둬요. 안개 속에서도요.',
    intro: [
      `구앗님은 ${TAKEN} 기준 슬리더링크 순위 6위(맵 151개), 안개 슬리더 순위 4위(맵 57개)예요. 이번에 분석한 랭커 가운데 **두 순위표 상위권에 모두 이름이 있는** 사람은 구앗님뿐이에요.`,
      `슬리더링크 클리어 ${P.clears}판과 안개 슬리더 클리어 ${F.clears}판을 따라가 보면, 두 게임에서 같은 습관이 보여요. 확실한 수만 두고, 틀렸으면 바로 고친다는 거예요.`,
    ],
    summary: `슬리더링크 4주 만에 ${mmss(w[0][1], 'ko')} → ${mmss(w[w.length - 1][1], 'ko')}. 안개 슬리더 8×8 중앙값 ${mmss(F.med8 ?? 0, 'ko')}, 실수 없이 끝낸 판 ${r0(F.flawlessPct)}%.`,
    sections: [
      {
        id: 'glance',
        title: '슬리더링크 기록 한눈에',
        blocks: [
          vsTable(P, 'ko'),
          { type: 'p', text: `11×11 점 판 중앙값은 **${mmss(P.med11, 'ko')}**, 가장 빠른 판은 ${mmss(P.best11, 'ko')}이에요. 그런데 구앗님의 진짜 이야기는 평균보다 **변화**에 있어요.` },
          HOW_READ.ko,
        ],
      },
      {
        id: 'growth',
        title: '4주 동안 가장 크게 빨라졌어요',
        blocks: [
          { type: 'figure', node: weekChart(P, 'ko') },
          { type: 'p', text: `주별 중앙값이 ${w.map((x) => mmss(x[1], 'ko')).join(' → ')}로 줄었어요. 4주째의 ${mmss(w[w.length - 1][1], 'ko')}은 이번에 본 랭커들의 모든 주 가운데 가장 빠른 주별 중앙값이에요. 처음 20판(${mmss(P.first20, 'ko')})과 마지막 20판(${mmss(P.last20, 'ko')})의 차이는 ${drop(P.first20, P.last20)}%예요.` },
          { type: 'p', text: '거의 모든 클리어가 「맵 뺏기」였어요. 남의 기록을 넘어야 하는 판을 많을 때는 한 주에 70판 넘게 풀면서, 주마다 1분 안팎씩 줄였어요.' },
        ],
      },
      {
        id: 'slither-style',
        title: '슬리더링크: 0과 ✕로 열고, 실수는 한 수 만에',
        blocks: [
          { type: 'figure', wide: true, node: phaseChart(P, 'ko', `첫 토막의 ${r0(P.slices[0][0])}%가 공짜 패턴이에요 (표본 ${r0(SB.slices[0][0])}%).`) },
          { type: 'p', text: `처음 열 수의 ${r0(P.openTouch0)}%가 0에 닿은 변이고 ${r0(P.openX)}%가 ✕예요. ✕는 판 내내 넉넉히 써서 전체 수의 ${P.xSharePct}%가 ✕고, 두 선이 만난 점의 ✕(${P.rules.dot2}%)와 다 찬 숫자 둘레의 ✕(${P.rules.full}%)가 표본보다 많아요.` },
          { type: 'figure', node: boards([[FIG.dot2('두 선이 만난 점'), '두 선이 만난 점의 나머지 변은 ✕'], [FIG.full('다 찬 숫자'), '다 찬 숫자의 나머지 변은 ✕'], [FIG.cont('선 끝'), '그러면 선 끝이 갈 곳이 보여요']]), caption: '✕로 막아 두면 다음 선이 바로 보여요.' },
          { type: 'p', text: `정답에 없는 선은 한 판에 평균 ${P.wrongLinesPerRun}개로 표본(${SB.wrongLinesPerRun}개)의 3분의 1이에요. 눈에 띄는 건 고치는 속도예요. 틀린 선을 지울 때까지 중앙값 **${P.wrongLifeS}초**, 그 사이에 둔 수는 **${P.wrongLifeMoves}개**예요. 기록으로 보면 잘못 누른 변을 다음 수로 바로 고치는 경우가 대부분이에요. 틀린 선이 판에 남아 다른 추론을 흐리게 하는 일이 거의 없어요.` },
        ],
      },
      {
        id: 'fog',
        title: '안개 슬리더: 보이는 숫자 옆에서만',
        lead: '안개 슬리더는 12월 15일에 열려서 기록이 일주일 치예요.',
        blocks: [
          { type: 'p', text: `안개 슬리더 8×8 맵 클리어 ${F.n8}판의 중앙값은 **${mmss(F.med8 ?? 0, 'ko')}**, 가장 빠른 판은 ${mmss(F.best8 ?? 0, 'ko')}이에요. 표본의 8×8 중앙값(${mmss(FB.med8 ?? 0, 'ko')})보다 1분 넘게 빨라요.` },
          { type: 'figure', wide: true, node: fogBars('ko') },
          { type: 'p', text: `클리어의 **${r0(F.flawlessPct)}%**를 실수 없이(등불 하나 안 꺼뜨리고) 끝냈어요. 표본은 ${r0(FB.flawlessPct)}%예요. 한 판의 실수도 평균 ${F.mistakesPerClear}번으로 표본(${FB.mistakesPerClear}번)의 절반이 안 돼요.` },
          { type: 'p', text: `비결은 어디에 두느냐에 있어요. 닿은 칸이 모두 아직 안개인 변, 그러니까 숫자를 하나도 못 보고 확정한 변이 전체 수의 ${F.blindPct}%뿐이에요(표본 ${FB.blindPct}%). 그나마 그런 수의 ${r0(F.blindForcedPct)}%는 이미 놓인 선이 정해 준 수(대부분 선 끝 잇기)였어요. 수의 ${r0(F.byNumberPct)}%가 숫자가 보이는 칸 옆에서 나왔어요. 안개 속을 더듬지 않고, 보이는 숫자를 따라 걸어가는 거예요.` },
          { type: 'p', text: `그래서 멈출 일도 거의 없어요. 5초 넘게 멈춘 일은 한 판에 평균 ${F.pausesPerRun}번(표본 ${FB.pausesPerRun}번), 수와 수 사이는 중앙값 ${F.gapMedS}초(표본 ${FB.gapMedS}초)예요. 확정한 변의 ${r0(F.xSharePct)}%가 ✕로 표본(${r0(FB.xSharePct)}%)보다 많은데, 안개 슬리더에서는 ✕도 선과 똑같이 안개를 걷어 주니 ✕로 길을 넓혀 가는 셈이에요.` },
        ],
      },
      {
        id: 'wind',
        title: '막히면 찍지 말고 새벽바람',
        blocks: [
          { type: 'p', text: `구앗님은 클리어의 ${r0(F.hintUsePct)}%에서 새벽바람(안개를 3×3 칸 걷어 주는 힌트)을 썼어요. 표본은 ${r0(FB.hintUsePct)}%예요. 새벽바람을 쓴 판에서는 대개 판의 중간쯤에 썼어요.` },
          { type: 'p', text: '안개 슬리더의 기록은 걸린 시간에 **실수 1번당 30초**, **새벽바람 20초**를 더해요. 실수는 등불도 하나 꺼뜨리고요. 보이는 것만으로 확실한 수가 없을 때 찍으면 맞아도 운이고, 틀리면 30초와 등불을 잃어요. 기록으로 보면 구앗님은 그럴 때 찍는 대신 20초를 내고 안개를 걷는 쪽을 고르는 것으로 보여요. 그러고도 중앙값이 표본보다 1분 넘게 빨라요.' },
        ],
      },
      {
        id: 'lessons',
        title: '따라 해 볼 것',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**틀린 선은 바로 지우세요.** 틀린 선이 판에 남아 있으면 그 위에 쌓은 추론도 틀려요. 이상하다 싶으면 그 자리에서 고치세요.',
            '**안개 슬리더에서는 보이는 숫자 옆에서만.** 숫자가 보이는 칸 옆의 변, 또는 이미 놓인 선이 정해 주는 변(선 끝 잇기)만 확정하세요.',
            '**✕도 안개를 걷어요.** 선을 그을 곳이 안 보이면, 확실한 ✕로 이웃 칸을 열어 보세요.',
            '**막히면 새벽바람.** 찍어서 틀리면 30초와 등불, 새벽바람은 20초예요. 확실한 수가 없을 때는 새벽바람이 더 싸요.',
          ] },
          { type: 'callout', tone: 'tip', title: '연습법', text: '안개 슬리더 연습 판에서 "숫자가 보이는 칸 옆이 아니면 두지 않기"를 지켜 보세요. 처음엔 느려도, 실수 없이 끝내는 판이 늘면 기록은 저절로 줄어요.' },
          CONTACT.ko,
        ],
      },
    ],
    sources: sources('ko', 'both'),
  },
  en: {
    meta: {
      title: "Guat's Slitherlink and Fog Slither, analysed — only moves that cannot be wrong | Ranker play analysis",
      description: `Records of 구앗 (Guat), the one ranker here on both the Slitherlink and Fog Slither rankings: ${drop(w[0][1], w[w.length - 1][1])}% faster at Slitherlink in four weeks, mistakes fixed the very next move, ${r0(F.flawlessPct)}% of Fog Slither clears without a mistake, and how they use the dawn wind.`,
      keywords: ['slitherlink strategy', 'fog slither strategy', 'fog slither tips', 'slitherlink ranker', 'dawn wind hint', 'PUZZLTHINK ranking'],
    },
    title: "구앗's Slitherlink and Fog Slither, analysed",
    lead: 'In both games, only the moves that cannot be wrong. Even in the fog.',
    intro: [
      `구앗 (Guat) is 6th on the Slitherlink rankings (151 maps) and 4th on Fog Slither (57 maps) as of ${TAKEN}. Of the rankers in this series, **only 구앗 is near the top of both**.`,
      `Their ${P.clears} Slitherlink clears and ${F.clears} Fog Slither clears show the same habit in both games: play only sure moves, and fix a mistake at once.`,
    ],
    summary: `Slitherlink: ${mmss(w[0][1], 'en')} → ${mmss(w[w.length - 1][1], 'en')} in four weeks. Fog Slither 8×8 median ${mmss(F.med8 ?? 0, 'en')}, ${r0(F.flawlessPct)}% of clears without a mistake.`,
    sections: [
      {
        id: 'glance',
        title: 'Slitherlink at a glance',
        blocks: [
          vsTable(P, 'en'),
          { type: 'p', text: `Their median on 11×11-dot boards is **${mmss(P.med11, 'en')}** and their best ${mmss(P.best11, 'en')}. But 구앗's real story is less the average than the **change**.` },
          HOW_READ.en,
        ],
      },
      {
        id: 'growth',
        title: 'The biggest four-week gain',
        blocks: [
          { type: 'figure', node: weekChart(P, 'en') },
          { type: 'p', text: `Weekly medians fell ${w.map((x) => mmss(x[1], 'en')).join(' → ')}. The fourth week's ${mmss(w[w.length - 1][1], 'en')} is the fastest weekly median of any ranker here in any week. First 20 clears against last 20: ${mmss(P.first20, 'en')} → ${mmss(P.last20, 'en')}, ${drop(P.first20, P.last20)}%.` },
          { type: 'p', text: 'Almost every clear was a map challenge. Solving up to 70-odd boards a week, each one against someone else\'s time, they took about a minute off every week.' },
        ],
      },
      {
        id: 'slither-style',
        title: 'Slitherlink: open with 0s and ✕, fix mistakes in one move',
        blocks: [
          { type: 'figure', wide: true, node: phaseChart(P, 'en', `${r0(P.slices[0][0])}% of the first fifth is free patterns (sample: ${r0(SB.slices[0][0])}%).`) },
          { type: 'p', text: `${r0(P.openTouch0)}% of the first ten moves touch a 0 and ${r0(P.openX)}% are ✕. They use ✕ generously all the way — ${P.xSharePct}% of all moves — with more ✕ at dots where two lines meet (${P.rules.dot2}%) and around full numbers (${P.rules.full}%) than the sample.` },
          { type: 'figure', node: boards([[FIG.dot2('Two lines at a dot'), "A dot's other edges are ✕"], [FIG.full('A satisfied number'), "A full number's other sides are ✕"], [FIG.cont('A line end'), 'Then the line end has one way out']]), caption: 'Block with ✕ and the next line shows itself.' },
          { type: 'p', text: `They draw ${P.wrongLinesPerRun} lines not in the answer per board, a third of the sample (${SB.wrongLinesPerRun}). What stands out is how fast they are fixed: a median of **${P.wrongLifeS} s** and **${P.wrongLifeMoves}** move. From the record, most are a mistapped edge put right on the very next move, so a wrong line almost never stays on the board to cloud later reasoning.` },
        ],
      },
      {
        id: 'fog',
        title: 'Fog Slither: only beside a number you can see',
        lead: 'Fog Slither opened on 15 December, so this is a week of records.',
        blocks: [
          { type: 'p', text: `Their ${F.n8} clears of 8×8 maps have a median of **${mmss(F.med8 ?? 0, 'en')}** and a best of ${mmss(F.best8 ?? 0, 'en')} — over a minute faster than the sample's 8×8 median (${mmss(FB.med8 ?? 0, 'en')}).` },
          { type: 'figure', wide: true, node: fogBars('en') },
          { type: 'p', text: `**${r0(F.flawlessPct)}%** of their clears end without a single mistake (no lamp lost), against ${r0(FB.flawlessPct)}% in the sample. Their mistakes per clear, ${F.mistakesPerClear}, are under half the sample's ${FB.mistakesPerClear}.` },
          { type: 'p', text: `The secret is where they play. Edges whose cells were all still in fog — settled without seeing a single number — are only ${F.blindPct}% of their moves (sample: ${FB.blindPct}%), and ${r0(F.blindForcedPct)}% of even those were already forced by lines on the board (mostly a line end with one way out). ${r0(F.byNumberPct)}% of their moves are beside a visible number. They do not feel around in the fog; they walk along the numbers they can see.` },
          { type: 'p', text: `So they hardly ever stop: ${F.pausesPerRun} pauses over 5 s a board (sample: ${FB.pausesPerRun}), ${F.gapMedS} s between moves (sample: ${FB.gapMedS} s). ${r0(F.xSharePct)}% of their settled edges are ✕ (sample: ${r0(FB.xSharePct)}%) — and in Fog Slither an ✕ clears fog just like a line does, so ✕ widen the path.` },
        ],
      },
      {
        id: 'wind',
        title: 'Stuck? Dawn wind, not a guess',
        blocks: [
          { type: 'p', text: `구앗 used the dawn wind (the hint that clears a 3×3 patch of fog) in ${r0(F.hintUsePct)}% of their clears, against ${r0(FB.hintUsePct)}% in the sample, usually around the middle of the board.` },
          { type: 'p', text: 'A Fog Slither score is the time plus **30 s per mistake** and **20 s for the dawn wind** — and a mistake also costs a lamp. When nothing is certain from what you can see, a guess that lands is luck and a guess that misses costs 30 s and a lamp. From the record it looks like 구앗 pays the 20 s to clear the fog instead of guessing — and is still over a minute faster than the sample.' },
        ],
      },
      {
        id: 'lessons',
        title: 'What to copy',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Erase a wrong line at once.** Reasoning built on a wrong line is wrong too. If something looks off, fix it on the spot.',
            '**In Fog Slither, play beside visible numbers.** Settle only edges next to a number you can see, or edges the lines already force (a line end with one way out).',
            '**✕ clears fog too.** If you cannot see where a line goes, open a neighbouring cell with a sure ✕.',
            '**Stuck? Use the dawn wind.** A wrong guess costs 30 s and a lamp; the wind costs 20 s. With no sure move, the wind is cheaper.',
          ] },
          { type: 'callout', tone: 'tip', title: 'A drill', text: 'On a Fog Slither practice board, never play an edge that is not beside a visible number. Slow at first — but as more boards end without a mistake, your times drop by themselves.' },
          CONTACT.en,
        ],
      },
    ],
    sources: sources('en', 'both'),
  },
};

export default article;
