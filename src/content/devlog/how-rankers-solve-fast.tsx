// 랭커 플레이 분석 hub: 「랭커들은 어떻게 빨리 풀까」 — the six player posts compared, with the lessons they share.
// Every number comes from ./data/ranker-columns.ts (aggregates taken 2026-12-20). Inferences are marked in the text.
import type { DevlogArticle } from './types';
import { Link } from '@/i18n/routing';
import { Bars, PairedBars } from '@/components/devlog/figures';
import { D, FB, SB, TAKEN, drop, mmss, r0, sources } from './ranker-shared';

type Loc = 'ko' | 'en';
const S = D.slither;
const SL = [S['simsimhan-panda95'], S['jamong-sherbet'], S.amel, S.dasgwh, S.guat];
const F = D.fog;
const best = (key: 'pausesPerRun' | 'wrongLinesPerRun' | 'firstMoveS') => SL.map((p) => p[key]);
const range = (xs: readonly number[]) => [Math.min(...xs), Math.max(...xs)];
const [pMin, pMax] = range(best('pausesPerRun'));
const [wMin, wMax] = range(best('wrongLinesPerRun'));
const [fMin, fMax] = range(best('firstMoveS'));
const gains = SL.map((p) => drop(p.first20, p.last20));
const [gMin, gMax] = range(gains);

const COLUMNS: { slug: string; nick: string; game: { ko: string; en: string }; ko: string; en: string }[] = [
  { slug: 'ranker-simsimhan-panda95', nick: '심심한 판다95', game: { ko: '슬리더링크', en: 'Slitherlink' }, ko: '0부터 지우고, 같은 박자로. 멈추는 일이 거의 없어요.', en: 'Clear the 0s, then one steady rhythm. Almost never stops.' },
  { slug: 'ranker-jamong-sherbet', nick: '자몽샤베트즈', game: { ko: '슬리더링크', en: 'Slitherlink' }, ko: '쉬운 수는 손이 먼저, 생각은 판 끝에서.', en: 'Easy moves by hand, the thinking at the end.' },
  { slug: 'ranker-amel', nick: '아멜', game: { ko: '슬리더링크', en: 'Slitherlink' }, ko: '✕ 없이, 3에서 시작해 선으로만.', en: 'No ✕: open on the 3s, lines only.' },
  { slug: 'ranker-dasgwh', nick: 'dasgwh', game: { ko: '슬리더링크', en: 'Slitherlink' }, ko: '✕로 길을 막아 두면 선은 틀리지 않아요.', en: 'Block the paths with ✕ and the lines cannot go wrong.' },
  { slug: 'ranker-guat', nick: '구앗', game: { ko: '슬리더링크 · 안개 슬리더', en: 'Slitherlink · Fog Slither' }, ko: '두 게임 모두 틀리지 않는 수만. 안개 속에서도요.', en: 'Only sure moves in both games — fog included.' },
  { slug: 'ranker-moru', nick: '모루', game: { ko: '안개 슬리더', en: 'Fog Slither' }, ko: '선을 안개 속으로 밀고 들어가요.', en: 'Pushing lines into the fog.' },
];

function Cards({ loc }: { loc: Loc }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {COLUMNS.map((c) => (
        <li key={c.slug}>
          <Link href={`/devlog/${c.slug}`} className="block h-full rounded-2xl border border-white/10 bg-white/[0.035] p-4 transition hover:border-(--accent)/60">
            <p className="text-[11px] font-black tracking-[0.12em] text-(--accent)">{c.game[loc]}</p>
            <p className="mt-1 text-base font-black text-white/90">{loc === 'ko' ? `${c.nick}님의 플레이 분석` : `${c.nick}, analysed`}</p>
            <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/55">{c[loc]}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const pauseBars = (loc: Loc) => (
  <Bars
    title={loc === 'ko' ? '한 판에 5초 넘게 멈춘 횟수 (슬리더링크, 평균)' : 'Pauses over 5 s per board (Slitherlink, mean)'}
    items={[...SL.map((p) => ({ label: p.nick, value: p.pausesPerRun })), { label: loc === 'ko' ? '표본' : 'Sample', value: SB.pausesPerRun }]}
    color="#8f7cff"
    unit={loc === 'ko' ? '번' : ''}
  />
);
const wrongBars = (loc: Loc) => (
  <PairedBars
    title={loc === 'ko' ? '한 판 평균: 정답에 없는 선과 지운 횟수' : 'Per board: lines not in the answer, and erases'}
    bins={[...SL.map((p) => p.nick), loc === 'ko' ? '표본' : 'Sample']}
    a={[...SL.map((p) => p.wrongLinesPerRun), SB.wrongLinesPerRun]}
    b={[...SL.map((p) => p.erasesPerRun), SB.erasesPerRun]}
    labels={loc === 'ko' ? ['정답에 없는 선', '지운 횟수'] : ['Lines not in the answer', 'Erases']}
    unit=""
  />
);
const xBars = (loc: Loc) => (
  <Bars
    title={loc === 'ko' ? '놓은 수 가운데 ✕의 비율 (슬리더링크)' : 'Share of moves that are ✕ (Slitherlink)'}
    items={[...SL.map((p) => ({ label: p.nick, value: p.xSharePct })), { label: loc === 'ko' ? '표본' : 'Sample', value: SB.xSharePct }].sort((a, b) => b.value - a.value)}
    color="#e0533f"
  />
);

const table = (loc: Loc) => {
  const ko = loc === 'ko';
  return {
    type: 'table' as const,
    caption: ko ? `${TAKEN} 기준. 슬리더링크는 11×11 점 판, 안개 슬리더는 8×8 맵의 중앙값이에요.` : `As of ${TAKEN}. Slitherlink: 11×11-dot boards; Fog Slither: 8×8 maps (medians).`,
    head: ko ? ['플레이어', '게임', '중앙값', '한마디로'] : ['Player', 'Game', 'Median', 'In a word'],
    rows: [
      ['심심한 판다95', ko ? '슬리더링크' : 'Slitherlink', mmss(S['simsimhan-panda95'].med11, loc), ko ? '0부터, 같은 박자' : '0s first, steady beat'],
      ['자몽샤베트즈', ko ? '슬리더링크' : 'Slitherlink', mmss(S['jamong-sherbet'].med11, loc), ko ? '빠른 손, 늦은 생각' : 'quick hands, late thinking'],
      ['아멜', ko ? '슬리더링크' : 'Slitherlink', mmss(S.amel.med11, loc), ko ? '✕ 없이 선으로만' : 'no ✕, lines only'],
      ['dasgwh', ko ? '슬리더링크' : 'Slitherlink', mmss(S.dasgwh.med11, loc), ko ? '✕로 막고 틀리지 않기' : 'block with ✕, no wrong lines'],
      ['구앗', ko ? '슬리더링크' : 'Slitherlink', mmss(S.guat.med11, loc), ko ? '실수는 한 수 만에' : 'fix in one move'],
      ['구앗', ko ? '안개 슬리더' : 'Fog Slither', mmss(F.guat.med8 ?? 0, loc), ko ? '보이는 숫자 옆에서만' : 'only beside visible numbers'],
      ['모루', ko ? '안개 슬리더' : 'Fog Slither', mmss(F.moru.med8 ?? 0, loc), ko ? '선을 안개 속으로' : 'lines into the fog'],
    ],
  };
};

const article: DevlogArticle = {
  slug: 'how-rankers-solve-fast',
  category: 'players',
  games: ['slitherlink', 'fogSlither'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: '랭커들은 어떻게 빨리 풀까 — 슬리더링크·안개 슬리더 랭커 여섯 명의 플레이 비교 | 랭커 플레이 분석',
      description: `슬리더링크와 안개 슬리더 랭커 여섯 명의 실제 수 순서와 시간을 비교했어요. 모두가 같은 것(멈추지 않기, 쉬운 수는 빨리, 틀린 선은 바로 지우기)과 사람마다 다른 것(✕를 쓰는 양, 생각하는 시점, 안개를 대하는 법), 그리고 중급자가 따라 할 연습법까지.`,
      keywords: ['슬리더링크 공략', '슬리더링크 빨리 푸는 법', '안개 슬리더 공략', '슬리더링크 랭커', '퍼즐 잘하는 법', '슬리더링크 연습법', 'PUZZLTHINK 랭킹'],
    },
    title: '랭커들은 어떻게 빨리 풀까',
    lead: '여섯 명의 랭커, 여섯 가지 스타일. 그래도 모두가 지키는 것이 있어요.',
    intro: [
      `순위표 위쪽의 플레이어들은 같은 판을 어떻게 몇 분 만에 풀까요? 슬리더링크와 안개 슬리더 랭커 여섯 명의 클리어 기록을 수 하나하나까지 따라가 봤어요. 어디서 시작하는지, ✕를 언제 쓰는지, 어디서 멈추는지, 틀린 선은 어떻게 고치는지요.`,
      `플레이어는 순위표 위쪽에 있으면서 클리어가 충분히 많고, 기록 미인정 이력이 없고, 기록에서 저마다 다른 이야기가 보이는 사람으로 골랐어요. 비교 표본은 다른 플레이어들의 슬리더링크 11×11 점 클리어 ${SB.clears.toLocaleString('en-US')}판과 안개 슬리더 클리어 ${FB.clears}판이에요. 숫자는 모두 ${TAKEN} 기준이에요.`,
    ],
    summary: `여섯 랭커의 공통점: 한 판에 ${pMin}~${pMax}번만 멈추고(표본 ${SB.pausesPerRun}번), 틀린 선은 표본보다 적고 금방 지워요. ✕를 쓰는 양은 0.5%부터 42%까지 제각각이에요.`,
    sections: [
      {
        id: 'players',
        title: '여섯 명의 랭커',
        blocks: [
          table('ko'),
          { type: 'figure', wide: true, node: <Cards loc="ko" />, caption: '카드를 누르면 플레이어마다 자세한 분석으로 가요.' },
        ],
      },
      {
        id: 'no-stops',
        title: '공통점 1. 멈추지 않아요',
        lead: '손이 빠른 게 아니라, 멈추는 일이 적어요.',
        blocks: [
          { type: 'figure', wide: true, node: pauseBars('ko') },
          { type: 'p', text: `다섯 명의 슬리더링크 랭커가 5초 넘게 멈춘 횟수는 한 판에 ${pMin}~${pMax}번이에요. 표본은 ${SB.pausesPerRun}번이에요. 반면 수와 수 사이의 간격(중앙값)은 ${Math.min(...SL.map((p) => p.medGapS))}~${Math.max(...SL.map((p) => p.medGapS))}초로, 표본(${SB.medGapS}초)과 아주 크게 다르지 않아요. 랭커와 표본의 시간 차이는 대부분 **멈춘 시간**에서 나와요.` },
          { type: 'p', text: `안개 슬리더도 같아요. 구앗님은 한 판에 ${F.guat.pausesPerRun}번, 모루님은 ${F.moru.pausesPerRun}번 멈췄어요. 표본은 ${FB.pausesPerRun}번이에요.` },
        ],
      },
      {
        id: 'easy-fast',
        title: '공통점 2. 쉬운 수는 빨리, 생각은 어려운 수 앞에서',
        blocks: [
          { type: 'table', caption: '그 수를 두기 전의 간격(중앙값, 초)과, 5초 넘게 멈춘 바로 다음에 "그 이상"의 수가 나오는 정도(평소 대비 배)', head: ['', '점 규칙 앞', '공짜 패턴 앞', '멈춘 뒤 그 이상'], rows: [
            ...SL.map((p) => [p.nick, `${p.gapDot}초`, `${p.gapStatic}초`, `${p.liftDeep}배`]),
            ['표본', `${SB.gapDot}초`, `${SB.gapStatic}초`, `${SB.liftDeep}배`],
          ] },
          { type: 'p', text: `판에서 가장 흔한 수인 점 규칙(선 끝 잇기, 두 선이 만난 점) 앞의 간격이 다섯 명 모두 표본(${SB.gapDot}초)보다 짧아요. 공짜 패턴도 ${Math.max(...SL.map((p) => p.gapStatic))}초 안에 둬요. 쉬운 수에는 생각을 거의 쓰지 않는 거예요.` },
          { type: 'p', text: `오래 멈춘 다음에 "그 이상"의 수가 나오는 건 표본도 마찬가지(${SB.liftDeep}배)예요. 그런데 dasgwh님(${S.dasgwh.liftDeep}배)과 자몽샤베트즈님(${S['jamong-sherbet'].liftDeep}배)은 그 차이가 훨씬 커요. 멈출 때는 정말 어려운 수 앞에서만 멈춘다는 뜻이에요.` },
        ],
      },
      {
        id: 'erase-fast',
        title: '공통점 3. 틀린 선은 적게, 그리고 금방 지워요',
        blocks: [
          { type: 'figure', wide: true, node: wrongBars('ko') },
          { type: 'p', text: `정답에 없는 선은 한 판에 ${wMin}~${wMax}개로, 표본(${SB.wrongLinesPerRun}개)보다 모두 적어요. 그리고 오래 두지 않아요. 틀린 선을 지울 때까지 걸린 시간의 중앙값이 ${Math.min(...SL.map((p) => p.wrongLifeS))}~${Math.max(...SL.map((p) => p.wrongLifeS))}초예요. 틀린 선이 판에 남아 있으면 그 위에 쌓은 추론도 틀리니까, 이상하면 바로 고치는 게 결국 빨라요.` },
        ],
      },
      {
        id: 'free-first',
        title: '공통점 4. 첫 수는 빠르고, 공짜 패턴부터',
        blocks: [
          { type: 'p', text: `첫 수까지 걸린 시간이 ${fMin}~${fMax}초로 표본(${SB.firstMoveS}초)보다 짧아요. 판 전체를 오래 훑어보지 않고, 0이나 3처럼 바로 둘 수 있는 곳에서 곧장 시작해요.` },
          { type: 'p', text: `한 판을 다섯 토막으로 나누면, 첫 토막에서 공짜 패턴이 차지하는 비율이 ${SL.filter((p) => p.slices[0][0] > 50).map((p) => `${p.nick}님 ${r0(p.slices[0][0])}%`).join(', ')}로 표본(${r0(SB.slices[0][0])}%)보다 높아요. 예외는 ✕를 쓰지 않는 아멜님(${r0(S.amel.slices[0][0])}%)인데, 0 둘레에 ✕를 두지 않으니 당연한 결과예요. 아멜님도 3의 패턴으로 시작하는 건 같아요.` },
        ],
      },
      {
        id: 'differences',
        title: '다른 점: ✕와 생각하는 시점',
        lead: '빠르게 푸는 방법이 하나만 있는 건 아니에요.',
        blocks: [
          { type: 'figure', wide: true, node: xBars('ko') },
          { type: 'p', text: `✕의 비율은 아멜님 ${S.amel.xSharePct}%부터 dasgwh님 ${S.dasgwh.xSharePct}%까지 크게 달라요. 아멜님은 ✕를 그리지 않는 대신 머릿속으로 이어 가는 연쇄 추론이 많고, dasgwh님은 ✕로 판을 좁혀 두는 대신 틀린 선이 가장 적어요. 둘 다 11×11 점 판을 3분대에 풀어요. ✕는 실력의 조건이 아니라 **스타일**이에요.` },
          { type: 'p', text: '생각하는 시점도 달라요. 심심한 판다95님과 아멜님은 긴 생각이 판의 앞쪽 두 토막에 몰려 있어서, 초반에 판의 줄기를 잡고 뒤는 막힘없이 채우는 것으로 보여요. 자몽샤베트즈님과 dasgwh님은 반대로 판의 뒤쪽에서 멈춰요. 쉬운 수로 판을 채운 뒤, 좁아진 남은 곳에서 한 번 깊게 생각하는 것으로 보여요.' },
        ],
      },
      {
        id: 'fog',
        title: '안개 슬리더: 조심스럽게, 또는 대담하게',
        blocks: [
          { type: 'p', text: `안개 슬리더의 두 랭커는 정반대예요. 구앗님은 숫자가 보이는 칸 옆에서만 두고(안개 속 변 ${F.guat.blindPct}%), 막히면 새벽바람을 써서 클리어의 ${r0(F.guat.flawlessPct)}%를 실수 없이 끝내요. 모루님은 안개 속 변을 ${F.moru.blindPct}% 두면서 선을 밀고 들어가요. 그래도 그 수의 ${r0(F.moru.blindForcedPct)}%는 점 규칙 같은 확실한 수였어요.` },
          { type: 'p', text: `두 사람 모두 8×8 맵을 표본(${mmss(FB.med8 ?? 0, 'ko')})보다 1분 가까이 또는 그보다 더 빨리 풀어요. 공통점은 **찍지 않는다**는 거예요. 숫자가 보이든 안 보이든, 확실한 수만 둬요.` },
        ],
      },
      {
        id: 'practice',
        title: '그리고, 많이 풀었어요',
        blocks: [
          { type: 'p', text: `슬리더링크 랭커 다섯 명 모두 처음 20판보다 마지막 20판이 ${gMin}~${gMax}% 빨라요. 아멜님은 3주 만에 주별 중앙값이 ${mmss(S.amel.weeks[0][1], 'ko')}에서 ${mmss(S.amel.weeks[S.amel.weeks.length - 1][1], 'ko')}으로, 구앗님은 4주 만에 ${mmss(S.guat.weeks[0][1], 'ko')}에서 ${mmss(S.guat.weeks[S.guat.weeks.length - 1][1], 'ko')}으로 줄었어요. 처음부터 빠른 사람도 있지만, 대부분은 한 주에 수십 판씩 풀면서 빨라졌어요.` },
        ],
      },
      {
        id: 'lessons',
        title: '중급자를 위한 일곱 가지',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**판을 받으면 0과 3부터.** 생각 없이 둘 수 있는 수를 먼저 다 두세요.',
            '**쉬운 수는 반사로.** 선 끝 잇기, 남은 변이 딱 맞는 숫자는 1초 안에 둘 수 있을 때까지 연습하세요.',
            '**막힌 곳에서 버티지 말고 다른 곳으로.** 판이 채워질수록 막힌 곳의 경우의 수가 줄어요.',
            '**틀린 선은 그 자리에서 지우세요.** 틀린 선 위에 쌓은 추론은 다 틀려요.',
            '**✕는 내 스타일대로.** 틀린 선이 많다면 ✕를 늘리고(dasgwh님), 당연한 ✕가 그림 없이 보인다면 줄여도 돼요(아멜님).',
            '**멈추는 횟수를 세어 보세요.** 손을 빠르게 하는 것보다 멈추는 횟수를 줄이는 게 시간을 더 많이 아껴요.',
            '**안개 슬리더에서는 찍지 마세요.** 보이는 숫자 옆이나 점 규칙으로 확실한 곳만. 확실한 곳이 없으면 새벽바람이 실수보다 싸요.',
          ] },
          { type: 'callout', tone: 'note', title: '이 글에 나온 랭커들께', text: '이 글과 플레이어별 글은 순위표에 보이는 닉네임과 플레이 기록의 집계만으로 썼어요. 내용을 고치거나 내리고 싶으시면 **contact@puzzlthink.com**으로 알려 주세요. 바로 반영할게요.' },
        ],
      },
    ],
    sources: sources('ko', 'both'),
  },
  en: {
    meta: {
      title: 'How do the rankers solve so fast? Six Slitherlink and Fog Slither rankers compared | Ranker play analysis',
      description: 'The real move order and timing of six Slitherlink and Fog Slither rankers, compared: what they all do (no stopping, easy moves fast, wrong lines erased at once), where they differ (how many ✕, when they think, how they treat the fog), and drills a mid-level player can copy.',
      keywords: ['slitherlink strategy', 'how to solve slitherlink fast', 'fog slither strategy', 'slitherlink ranker', 'get better at logic puzzles', 'slitherlink practice', 'PUZZLTHINK ranking'],
    },
    title: 'How do the rankers solve so fast?',
    lead: 'Six rankers, six styles. A few things they all do anyway.',
    intro: [
      'How do the players at the top of the rankings solve the same boards in a few minutes? We followed the clears of six Slitherlink and Fog Slither rankers move by move: where they start, when they use ✕, where they stop and how they fix wrong lines.',
      `The players are near the top of the rankings, have plenty of clears, no flagged records, and each tells a different story in their records. The comparison sample is ${SB.clears.toLocaleString('en-US')} 11×11-dot Slitherlink clears and ${FB.clears} Fog Slither clears by other players. All numbers are as of ${TAKEN}.`,
    ],
    summary: `What the six share: only ${pMin}–${pMax} pauses a board (sample: ${SB.pausesPerRun}), fewer wrong lines than the sample, erased fast. How many ✕ they use ranges from 0.5% to 42%.`,
    sections: [
      {
        id: 'players',
        title: 'The six rankers',
        blocks: [
          table('en'),
          { type: 'figure', wide: true, node: <Cards loc="en" />, caption: 'Each card leads to that player\'s full analysis.' },
        ],
      },
      {
        id: 'no-stops',
        title: 'Shared habit 1: they do not stop',
        lead: 'Not faster hands — fewer stops.',
        blocks: [
          { type: 'figure', wide: true, node: pauseBars('en') },
          { type: 'p', text: `The five Slitherlink rankers stop for over 5 s only ${pMin}–${pMax} times a board; the sample stops ${SB.pausesPerRun} times. Yet their median time between moves, ${Math.min(...SL.map((p) => p.medGapS))}–${Math.max(...SL.map((p) => p.medGapS))} s, is not far from the sample's ${SB.medGapS} s. Most of the gap between rankers and the sample is **time spent stopped**.` },
          { type: 'p', text: `Fog Slither is the same: 구앗 pauses ${F.guat.pausesPerRun} times a board and 모루 ${F.moru.pausesPerRun}; the sample, ${FB.pausesPerRun}.` },
        ],
      },
      {
        id: 'easy-fast',
        title: 'Shared habit 2: easy moves fast, thinking before hard ones',
        blocks: [
          { type: 'table', caption: 'Median time before a move (s), and how much more often a beyond-these move comes right after a pause over 5 s (× usual)', head: ['', 'Before dot rules', 'Before free patterns', 'Beyond-these after a pause'], rows: [
            ...SL.map((p) => [p.nick, `${p.gapDot} s`, `${p.gapStatic} s`, `${p.liftDeep}×`]),
            ['Sample', `${SB.gapDot} s`, `${SB.gapStatic} s`, `${SB.liftDeep}×`],
          ] },
          { type: 'p', text: `Before dot rules — the most common move on a board (continuing a line end, two lines at a dot) — all five wait less than the sample (${SB.gapDot} s). Free patterns take them at most ${Math.max(...SL.map((p) => p.gapStatic))} s. Easy moves get almost no thought.` },
          { type: 'p', text: `A beyond-these move after a long stop is common in the sample too (${SB.liftDeep}×). But for dasgwh (${S.dasgwh.liftDeep}×) and 자몽샤베트즈 (${S['jamong-sherbet'].liftDeep}×) the effect is far stronger: when they stop, it is in front of a truly hard move.` },
        ],
      },
      {
        id: 'erase-fast',
        title: 'Shared habit 3: few wrong lines, erased fast',
        blocks: [
          { type: 'figure', wide: true, node: wrongBars('en') },
          { type: 'p', text: `They draw ${wMin}–${wMax} lines not in the answer per board, all below the sample's ${SB.wrongLinesPerRun} — and do not leave them: the median time until a wrong line is erased is ${Math.min(...SL.map((p) => p.wrongLifeS))}–${Math.max(...SL.map((p) => p.wrongLifeS))} s. Reasoning built on a wrong line is wrong too, so fixing it at once is faster in the end.` },
        ],
      },
      {
        id: 'free-first',
        title: 'Shared habit 4: a quick first move, free patterns first',
        blocks: [
          { type: 'p', text: `Their first move comes after ${fMin}–${fMax} s, sooner than the sample's ${SB.firstMoveS} s. No long survey of the board: they start right away where a move is immediate, at a 0 or a 3.` },
          { type: 'p', text: `Cut a board into five, and free patterns make up ${SL.filter((p) => p.slices[0][0] > 50).map((p) => `${r0(p.slices[0][0])}% (${p.nick})`).join(', ')} of the first fifth, against ${r0(SB.slices[0][0])}% in the sample. The exception is 아멜 (${r0(S.amel.slices[0][0])}%), who draws no ✕ around the 0s — but also starts from the 3 patterns.` },
        ],
      },
      {
        id: 'differences',
        title: 'Where they differ: ✕, and when they think',
        lead: 'There is more than one way to be fast.',
        blocks: [
          { type: 'figure', wide: true, node: xBars('en') },
          { type: 'p', text: `The share of ✕ runs from ${S.amel.xSharePct}% (아멜) to ${S.dasgwh.xSharePct}% (dasgwh). 아멜 draws none but carries more chains in the head; dasgwh narrows the board with ✕ and draws the fewest wrong lines. Both solve 11×11-dot boards in about three minutes. ✕ is not a requirement — it is a **style**.` },
          { type: 'p', text: 'When they think differs too. 심심한 판다95 and 아멜 do their long thinks in the first two fifths — it looks like they settle the board\'s shape early and fill the rest without getting stuck. 자몽샤베트즈 and dasgwh stop at the back of the board instead — filling it with easy moves first, then thinking hard once about the narrowed remainder.' },
        ],
      },
      {
        id: 'fog',
        title: 'Fog Slither: careful, or bold',
        blocks: [
          { type: 'p', text: `The two Fog Slither rankers are opposites. 구앗 plays only beside visible numbers (${F.guat.blindPct}% of moves on fogged edges) and uses the dawn wind when stuck, ending ${r0(F.guat.flawlessPct)}% of clears without a mistake. 모루 plays ${F.moru.blindPct}% of moves on fogged edges, pushing lines in — yet ${r0(F.moru.blindForcedPct)}% of those were certain moves such as dot rules.` },
          { type: 'p', text: `Both beat the sample's 8×8 median (${mmss(FB.med8 ?? 0, 'en')}) by nearly a minute or more. What they share is that **they do not guess**: visible number or not, only sure moves.` },
        ],
      },
      {
        id: 'practice',
        title: 'And they played a lot',
        blocks: [
          { type: 'p', text: `All five Slitherlink rankers are ${gMin}–${gMax}% faster over their last 20 clears than their first 20. 아멜's weekly median went from ${mmss(S.amel.weeks[0][1], 'en')} to ${mmss(S.amel.weeks[S.amel.weeks.length - 1][1], 'en')} in three weeks, 구앗's from ${mmss(S.guat.weeks[0][1], 'en')} to ${mmss(S.guat.weeks[S.guat.weeks.length - 1][1], 'en')} in four. Some were fast from the start, but most got there by solving dozens of boards a week.` },
        ],
      },
      {
        id: 'lessons',
        title: 'Seven things for mid-level players',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Start with the 0s and 3s.** Make every thoughtless move first.',
            '**Make easy moves reflexes.** Continuing a line end, a number with just enough sides: practise until they take under a second.',
            '**Do not fight a stuck spot — go elsewhere.** The fuller the board, the fewer ways the stuck spot can go.',
            '**Erase a wrong line on the spot.** Everything built on it is wrong.',
            '**✕ your way.** Too many wrong lines? Draw more ✕ (dasgwh). If you see the obvious ✕ without drawing, you can draw fewer (아멜).',
            '**Count your stops.** Fewer stops save more time than faster hands.',
            '**In Fog Slither, do not guess.** Only beside visible numbers or where a dot rule makes it sure. If nothing is sure, the dawn wind costs less than a mistake.',
          ] },
          { type: 'callout', tone: 'note', title: 'To the rankers in this post', text: 'This post and the player posts use only the nicknames shown on the rankings and aggregate numbers from the play records. If you would like anything changed or taken down, write to **contact@puzzlthink.com** and we will do it right away.' },
        ],
      },
    ],
    sources: sources('en', 'both'),
  },
};

export default article;
