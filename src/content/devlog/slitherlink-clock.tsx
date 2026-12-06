// 개발 이야기: 슬리더링크는 몇 시에 제일 잘 풀릴까 — when the 「새로운 맵」 challenge is played, how long a solve takes,
// and why dawn looks faster than it is. Every number comes from scripts/slitherlink-clock/clock.ts via the generated
// ./data/slitherlink-clock.ts (aggregates of slither_runs, taken 2026-12-06). Scheduled: goes live 2026-12-08 KST.
import type { DevlogArticle } from './types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { SLITHER_CLOCK as D } from './data/slitherlink-clock';

type Loc = 'ko' | 'en';
const n = (v: number) => v.toLocaleString('en-US');
const S = D.solve;
const band = (b: string) => D.byBand.find((x) => x.band === b)!;
const slot = (id: string) => D.samePlayer.find((x) => x.slot === id)!;
const heavy = (b: string) => D.heavyByBand.find((x) => x.band === b)!.heavyPct;
const day = (d: number) => D.byDay.find((x) => x.d === d)!;
const peak = [...D.byHour].sort((a, b) => b.attempts - a.attempts)[0];
const quiet = [...D.byHour].sort((a, b) => a.attempts - b.attempts)[0];
const E = D.erase;
const DAYS: Record<Loc, string[]> = { ko: ['월', '화', '수', '목', '금', '토', '일'], en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
const histLabel = (b: (typeof D.hist)[number]) => (b.hi === null ? `${b.lo}+` : `${b.lo}–${b.hi}`);

const histChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '푼 시간의 분포 (분)' : 'Solve times (minutes)'}
    categories={D.hist.map(histLabel)}
    series={[
      { name: loc === 'ko' ? '실제 기록' : 'real solves', values: D.hist.map((b) => b.pct) },
      { name: loc === 'ko' ? '로그정규 분포 (같은 평균·퍼짐)' : 'log-normal (same log-mean and spread)', values: D.hist.map((b) => b.fitPct) },
    ]}
    xLabel={loc === 'ko' ? '걸린 시간 (분)' : 'minutes'}
  />
);
const bandChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '시간대별 도전 비율과 성공률' : 'Share of attempts and clear rate by hour band'}
    categories={D.byBand.map((b) => b.band.replace('–', '–\n'))}
    series={[
      { name: loc === 'ko' ? '도전 비율' : 'share of attempts', values: D.byBand.map((b) => b.share) },
      { name: loc === 'ko' ? '성공률 (95% 구간)' : 'clear rate (95% interval)', values: D.byBand.map((b) => b.clearPct), ci: D.byBand.map((b) => b.clearCI) },
    ]}
    xLabel={loc === 'ko' ? '시작 시각 (한국 시간, 시)' : 'start time (KST, hour)'}
  />
);
const eraseChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '지우기 횟수별 푼 시간의 중앙값' : 'Median solve time by number of erasures'}
    categories={E.map((e) => e.label)}
    series={[{ name: loc === 'ko' ? '중앙값' : 'median', values: E.map((e) => e.medianMin) }]}
    unit={loc === 'ko' ? '분' : 'm'}
    xLabel={loc === 'ko' ? '선·✕를 지운 횟수 (사분위로 나눔)' : 'erasures (split into quarters)'}
  />
);

const article: DevlogArticle = {
  slug: 'slitherlink-clock',
  category: 'making',
  games: ['slitherlink'],
  published: '2026-12-08',
  publishAt: '2026-12-08',
  updated: '2026-12-08',
  ko: {
    meta: {
      title: '슬리더링크는 몇 시에 제일 잘 풀릴까 — 새로운 맵 기록 2만 건으로 본 시간대·요일·풀이 시간 | 개발 이야기',
      description: `슬리더링크 「새로운 맵」 도전 ${n(D.attempts)}번과 완주 ${n(D.clears)}번을 세어, 한 판에 걸리는 시간의 분포, 시간대·요일별 성공률, 새벽이 빨라 보이는 진짜 이유(같은 사람끼리 비교), 지우개와 힌트가 말해 주는 것까지 정리했어요.`,
      keywords: ['슬리더링크', '슬리더링크 시간', '슬리더링크 기록', '퍼즐 풀이 시간', '로그정규 분포', '심슨의 역설', '논리 퍼즐 통계'],
    },
    title: '슬리더링크는 몇 시에 제일 잘 풀릴까',
    lead: '새벽에 푼 판이 더 빨랐어요. 그런데 같은 사람끼리 비교하면 이야기가 달라져요.',
    intro: [
      `PUZZLTHINK의 [슬리더링크](/slitherlink) 「새로운 맵」은 아직 아무도 풀지 않은 10×10 판을 처음으로 푸는 도전이에요. 푼 사람의 기록이 그 맵의 첫 기록이 되죠. ${D.period.from}부터 ${D.period.to}까지 이 도전이 끝난 기록을 모두 세었더니, 1분 넘게 붙잡은 도전이 ${n(D.attempts)}번, 그중 끝까지 푼 판이 ${n(D.clears)}번이었어요.`,
      '숫자를 늘어놓다 보면 "새벽 4시에 푼 판이 제일 빠르다" 같은 문장이 금방 나와요. 이 글은 그 문장이 왜 반만 맞는지를 따라가요. 같은 데이터라도 누가 그 시간에 푸는지를 빼고 보면 시계가 실력처럼 보이거든요. 한 판에 걸리는 시간이 어떤 모양으로 퍼져 있는지, 그리고 지우개와 힌트가 무엇을 말해 주는지도 함께 봐요.',
    ],
    summary: `중앙값 ${S.medianMin}분, 상위 10%는 ${S.p10Min}분 안. 새벽이 빨라 보이는 건 시계가 아니라 그 시간에 푸는 사람 때문이었어요.`,
    sections: [
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'p', text: `대상은 「새로운 맵」 도전이에요. 맵 뺏기(이미 있는 기록을 깨는 도전)는 제한 시간과 "더 빨라야 성공"이라는 조건이 붙어서, 걸린 시간의 의미가 달라 빼었어요. 판은 거의 모두 점 11×11, 칸 10×10 크기예요.` },
          { type: 'list', items: [
            `**도전**: 끝난 기록 ${n(D.runsAll)}번 가운데 **1분 이상 붙잡은 ${n(D.attempts)}번**. 1분이 안 된 ${n(D.runsShort)}번은 대부분 맵을 열어 보고 바로 닫은 경우라 빼었어요.`,
            `**완주**: 끝까지 풀어 기록이 남은 ${n(D.clears)}번. 걸린 시간은 랭킹에 쓰는 바로 그 기록이에요.`,
            '**시각**: 도전을 시작한 시각, 한국 시간 기준이에요.',
            '**사람**: 데이터베이스 안에서 번호로만 바꿔 셌어요. 닉네임이나 한 사람의 한 판은 글에 나오지 않고, 모든 숫자는 묶어서 센 값이에요.',
          ] },
          { type: 'callout', tone: 'note', title: '성공률이 낮아 보이는 이유', text: `1분 넘게 붙잡은 도전 가운데 완주는 ${D.clearPct}%예요. 낮아 보이지만 "포기"가 실패로 남는 구조라서 그래요. 판이 마음에 안 들어 새 맵을 다시 받거나, 잠깐 다른 일을 하다 창을 닫아도 실패로 남아요. 그래서 이 글에서 성공률은 시간대끼리 견주는 상대적인 숫자로만 읽어 주세요.` },
        ],
      },
      {
        id: 'distribution',
        title: '한 판은 8분, 하지만 꼬리가 길다',
        blocks: [
          { type: 'figure', node: histChart('ko'), caption: `완주 ${n(D.clears)}번의 걸린 시간. 노란 막대가 실제 기록, 파란 막대는 같은 로그 평균과 로그 표준편차(${S.logSd})를 가진 로그정규 분포예요.` },
          { type: 'p', text: `완주한 판의 **중앙값은 ${S.medianMin}분**이에요. 절반은 ${S.p25Min}분에서 ${S.p75Min}분 사이에 끝났고, 가장 빠른 10%는 ${S.p10Min}분 안에, 가장 느린 10%는 ${S.p90Min}분이 넘게 걸렸어요. 평균은 ${S.meanMin}분으로 중앙값보다 한참 길어요. 오래 걸린 소수의 판이 평균을 끌어올렸다는 뜻이에요.` },
          { type: 'p', text: '이렇게 오른쪽으로 꼬리가 긴 모양은 퍼즐 풀이 시간에서 흔해요. 풀이가 "막힌 곳을 하나 뚫으면 다음이 풀리는" 연쇄라서, 막힘이 하나 더 생기면 시간이 더해지는 게 아니라 곱해지는 쪽에 가깝거든요. 시간이 여러 요인의 곱이면 그 로그는 여러 요인의 합이 되고, 합은 정규분포를 닮아 가요. 그래서 로그정규 분포가 자연스러운 첫 모형이에요.' },
          { type: 'p', text: `실제로 그려 보면 3~10분 구간은 모형과 잘 맞아요. 다른 점은 두 곳이에요. **3분 안에 끝난 판은 모형(${D.hist[0].fitPct}%)보다 훨씬 적은 ${D.hist[0].pct}%**예요. 10×10 판의 선을 다 긋는 데는 손이 움직이는 최소 시간이 있어서, 아무리 잘 풀어도 그 밑으로는 잘 안 내려가요. 반대로 **1시간이 넘은 판은 모형(${D.hist[D.hist.length - 1].fitPct}%)보다 많은 ${D.hist[D.hist.length - 1].pct}%**예요. 화면을 켜 둔 채 자리를 비운 시간까지 기록에 들어간 판이 섞여 있을 거예요. 그래서 이 글은 평균 대신 중앙값과 사분위수로 비교해요.` },
        ],
      },
      {
        id: 'hours',
        title: '언제 푸나: 밤 9시부터 새벽 3시',
        blocks: [
          { type: 'figure', node: bandChart('ko'), caption: '시작 시각 3시간 단위. 세로줄은 성공률의 95% 구간이에요.' },
          { type: 'p', text: `도전이 가장 많은 시각은 **${peak.h}시**(전체의 ${peak.share}%), 가장 적은 시각은 **${quiet.h}시**(${quiet.share}%)예요. 3시간 단위로 묶으면 밤 9시~자정이 ${band('21–24').share}%, 자정~새벽 3시가 ${band('0–3').share}%로 둘을 합치면 셋 중 하나가 넘어요. 오후 3~6시(${band('15–18').share}%)도 많고, 아침 6~9시는 ${band('6–9').share}%로 가장 조용해요.` },
          { type: 'table', caption: '시간대별 도전, 성공률, 완주 시간 (분)', head: ['시작 시각', '도전', '성공률', '중앙값', '사분위 범위'], rows: D.byBand.map((b) => [`${b.band}시`, n(b.attempts), `${b.clearPct}%`, String(b.medianMin), `${b.p25Min}–${b.p75Min}`]) },
          { type: 'p', text: `표에서 눈에 띄는 건 **새벽 3시~아침 9시**예요. 성공률이 ${band('3–6').clearPct}%, ${band('6–9').clearPct}%로 다른 시간대(${band('15–18').clearPct}~${band('0–3').clearPct}%)보다 높고, 완주 시간의 중앙값도 ${band('3–6').medianMin}분, ${band('6–9').medianMin}분으로 가장 짧아요. 구간도 다른 시간대와 겹치지 않아요. 우연이라고 하기엔 차이가 커요. 그럼 새벽에 머리가 더 잘 돌아가는 걸까요?` },
        ],
      },
      {
        id: 'same-player',
        title: '같은 사람끼리 비교하면 차이가 사라진다',
        blocks: [
          { type: 'p', text: '시간대마다 푸는 사람이 같다면 위 표를 그대로 믿어도 돼요. 하지만 새벽에 슬리더링크를 여는 사람은 아무나가 아니에요. 그래서 질문을 바꿨어요. **같은 사람**이 새벽에 푼 판과 저녁에 푼 판을 견주면 어떨까요?' },
          { type: 'p', text: `방법은 이래요. 한 사람이 어떤 시간대에 3판 이상, 저녁(18~24시)에도 3판 이상 풀었다면, 그 사람의 두 중앙값의 비율을 구해요. 1보다 작으면 그 시간대에 더 빨랐다는 뜻이에요. 그런 사람들의 비율을 다시 중앙값으로 모았어요.` },
          { type: 'table', caption: '같은 사람의 저녁(18~24시) 기록 대비 다른 시간대 기록', head: ['시간대', '비교한 사람', '비율의 중앙값', '저녁보다 빨랐던 사람'], rows: [
            ['새벽 0~6시', String(slot('dawn').players), String(slot('dawn').medianRatio), `${slot('dawn').faster}명`],
            ['아침 6~12시', String(slot('morning').players), String(slot('morning').medianRatio), `${slot('morning').faster}명`],
            ['낮 12~18시', String(slot('afternoon').players), String(slot('afternoon').medianRatio), `${slot('afternoon').faster}명`],
          ] },
          { type: 'p', text: `비율이 모두 **1 근처**예요. 새벽은 ${slot('dawn').medianRatio}로 3% 남짓 빨랐고 ${slot('dawn').players}명 중 ${slot('dawn').faster}명이 더 빨랐어요. 조금 기운 정도예요. 아침은 오히려 ${slot('morning').medianRatio}로 조금 느렸어요. 같은 사람에게 시계는 거의 상관이 없다는 뜻이에요. 표 하나에서 보인 새벽의 2분 차이는 어디서 왔을까요?` },
          { type: 'p', text: `답은 **누가 그 시간에 푸느냐**예요. 완주를 가장 많이 한 상위 10%(${D.concentration.top10pctPlayers}명)가 전체 완주의 ${D.concentration.top10pctShare}%를 만들었어요. 이 사람들의 몫을 시간대별로 보면, 낮 12~3시에는 완주의 ${heavy('12–15')}%인데 **새벽 3~6시에는 ${heavy('3–6')}%, 아침 6~9시에는 ${heavy('6–9')}%**까지 올라가요. 조용한 시간에는 많이 풀어 본, 그래서 빠른 사람들의 비중이 커지는 거예요.` },
          { type: 'callout', tone: 'tip', title: '심슨의 역설과 같은 모양', text: '전체를 묶어 보면 보이는 경향이 집단을 나눠 보면 사라지거나 뒤집히는 일을 통계에서는 심슨의 역설이라고 불러요. 여기서는 "시간대"와 "실력"이 엉켜 있어서, 실력의 차이가 시간대의 차이로 보였어요. 관찰 데이터에서 원인을 말하려면 이렇게 같은 대상끼리 견주는 방법(고정 효과)을 먼저 써 봐야 해요.' },
        ],
      },
      {
        id: 'weekday',
        title: '요일: 금요일만 조금 다르다',
        blocks: [
          { type: 'table', caption: '요일별 도전, 성공률, 완주 시간의 중앙값', head: ['요일', '도전', '비율', '성공률 (95% 구간)', '중앙값'], rows: D.byDay.map((d) => [DAYS.ko[d.d - 1], n(d.attempts), `${d.share}%`, `${d.clearPct}% (${d.clearCI[0]}–${d.clearCI[1]})`, `${d.medianMin}분`]) },
          { type: 'p', text: `도전은 주말(토 ${day(6).share}%, 일 ${day(7).share}%)과 금요일(${day(5).share}%)에 많고, 수요일(${day(3).share}%)이 가장 적어요. 눈에 띄는 건 **금요일**이에요. 도전은 많은데 성공률이 ${day(5).clearPct}%로 가장 낮고 중앙값도 ${day(5).medianMin}분으로 가장 길어요. 주말을 앞두고 가볍게 여러 맵을 열어 보는 사람이 늘어난 모양이에요.` },
          { type: 'p', text: `주말에 더 잘 풀까요? 같은 사람의 주말 기록과 평일 기록을 견주면(양쪽 다 3판 이상인 ${D.weekend.players}명) 비율의 중앙값이 ${D.weekend.medianRatio}, 주말이 더 빨랐던 사람이 ${D.weekend.faster}명이에요. 4% 정도 빠르지만, 절반을 겨우 넘는 사람만 그랬으니 "주말 효과"라고 부르기엔 약해요.` },
        ],
      },
      {
        id: 'erase',
        title: '지우개는 막힘의 기록이다',
        blocks: [
          { type: 'figure', node: eraseChart('ko'), caption: '완주한 판을 지우기 횟수의 사분위로 네 묶음으로 나눴어요.' },
          { type: 'p', text: `시간대보다 훨씬 강한 신호는 **지우기 횟수**예요. 선이나 ✕를 지운 횟수로 완주한 판을 네 묶음으로 나누면, 가장 적게 지운 묶음(${E[0].label}번)의 중앙값은 ${E[0].medianMin}분, 가장 많이 지운 묶음(${E[3].label}번)은 **${E[3].medianMin}분**으로 세 배가 넘어요. 지운다는 건 가정을 세웠다가 틀린 걸 확인했다는 뜻이라, 지우개 사용량은 그 판에서 막힌 정도를 거의 그대로 보여 줘요.` },
          { type: 'p', text: `힌트는 완주의 ${D.hints.hintedPct}%(${n(D.hints.hinted)}판)에서 쓰였어요. 힌트를 쓴 판의 중앙값은 ${D.hints.hintedMedianMin}분, 안 쓴 판은 ${D.hints.plainMedianMin}분으로 거의 같아요. 그렇다고 "힌트는 시간을 줄이지 못한다"고 읽으면 안 돼요. 힌트는 이미 막힌 판에서 쓰니까, 힌트를 쓴 판은 원래 더 오래 걸렸을 판이에요. 그런 판을 다른 판과 비슷한 시간에 끝냈다는 쪽이 더 정확한 해석이에요. 이것도 "누가, 언제"가 섞이는 같은 문제예요.` },
        ],
      },
      {
        id: 'lessons',
        title: '정리하면',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**기준은 8분.** 새로운 맵의 중앙값은 ${S.medianMin}분, ${S.p25Min}분 안이면 상위 25%예요. 평균(${S.meanMin}분)은 긴 꼬리 때문에 부풀려져 있어요.`,
            `**시계보다 사람.** 새벽 판이 빨라 보이는 건 그 시간에 많이 풀어 본 사람의 비중(${heavy('3–6')}%)이 커서예요. 같은 사람에게 시간대의 차이는 몇 % 안쪽이에요.`,
            `**막히면 판을 바꾸기보다 가정을 줄이기.** 지우기가 많은 판은 세 배 넘게 오래 걸렸어요. 확실한 칸부터 채우는 순서가 지우개를 아껴요.`,
            '**새벽 랭킹이 치열한 이유.** 조용한 시간대일수록 빠른 사람의 비중이 높아요. 첫 기록을 노린다면 사람이 많은 저녁 시간대의 새 맵이 오히려 기회예요.',
          ] },
          { type: 'p', text: '[슬리더링크 새로운 맵](/slitherlink)에서 내 기록이 8분 선의 어디쯤인지 직접 확인해 보세요.' },
        ],
      },
    ],
    sources: [
      '계산 스크립트 scripts/slitherlink-clock/clock.ts: slither_runs의 「새로운 맵」 기록을 읽기 전용으로 집계해 src/content/devlog/data/slitherlink-clock.ts를 만들어요. 사람은 쿼리 안에서 번호로만 바꾸고, 밖으로는 묶은 숫자만 나와요.',
      `집계 기간 ${D.period.from}~${D.period.to}, ${D.taken} 집계. 1분 미만 기록 제외, 시각은 한국 시간.`,
      '로그정규 분포 비교: 완주 시간의 로그 평균과 로그 표준편차를 그대로 쓴 분포의 구간 확률이에요.',
      '같은 사람 비교: 두 시간대에 각각 3판 이상 완주한 사람만, 그 사람의 두 중앙값의 비율을 셌어요.',
    ],
  },
  en: {
    meta: {
      title: 'When is Slitherlink solved fastest? Hours, weekdays and solve times from 20,000 new-map attempts | Making of',
      description: `We counted ${n(D.attempts)} Slitherlink "new map" attempts and ${n(D.clears)} clears: how solve times spread, clear rates by hour and weekday, the real reason dawn looks faster (comparing each player with themselves), and what erasing and hints tell us.`,
      keywords: ['Slitherlink', 'Slitherlink solve time', 'puzzle solve time', 'log-normal distribution', "Simpson's paradox", 'logic puzzle statistics'],
    },
    title: 'When is Slitherlink solved fastest?',
    lead: 'Boards solved at dawn were faster. Compare each player with themselves, and the story changes.',
    intro: [
      `On PUZZLTHINK, a [Slitherlink](/slitherlink) "new map" is a 10×10 board nobody has solved yet; whoever solves it sets its first record. We counted every finished new-map run from ${D.period.from} to ${D.period.to}: ${n(D.attempts)} attempts that lasted more than a minute, and ${n(D.clears)} of them solved.`,
      'Lay those numbers out and a sentence like "boards started at 4 a.m. are the fastest" appears at once. This note follows why that sentence is only half true: leave out who plays at a given hour and the clock starts to look like skill. Along the way we look at how solve times spread out, and at what erasing and hints reveal.',
    ],
    summary: `Median ${S.medianMin} minutes; the fastest tenth finish within ${S.p10Min}. Dawn looks faster because of who plays then, not because of the clock.`,
    sections: [
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'p', text: 'Only "new map" runs count. Takeover runs (beating an existing record) come with a time limit and a "faster or it fails" rule, so their times mean something else. Almost every board is 11×11 dots, 10×10 cells.' },
          { type: 'list', items: [
            `**Attempt**: of ${n(D.runsAll)} finished runs, the **${n(D.attempts)} that lasted a minute or more**. The ${n(D.runsShort)} shorter ones are mostly a map opened and closed again.`,
            `**Clear**: the ${n(D.clears)} runs solved to the end. The time is the very record the ranking uses.`,
            '**Time of day**: when the run started, in Korean time (KST).',
            '**Players**: replaced by numbers inside the database. No nickname and no single game appears here; every number is an aggregate.',
          ] },
          { type: 'callout', tone: 'note', title: 'Why the clear rate looks low', text: `Of attempts over a minute, ${D.clearPct}% end in a clear. That looks low because giving up is stored as a fail: asking for another map, or closing the tab after a break, both count. Read the clear rate only as a way to compare hours with one another.` },
        ],
      },
      {
        id: 'distribution',
        title: 'Eight minutes a board, with a long tail',
        blocks: [
          { type: 'figure', node: histChart('en'), caption: `Solve times of ${n(D.clears)} clears. Yellow: real records; blue: a log-normal with the same log-mean and log-standard deviation (${S.logSd}).` },
          { type: 'p', text: `The **median solve takes ${S.medianMin} minutes**. Half of all clears land between ${S.p25Min} and ${S.p75Min} minutes; the fastest tenth finish within ${S.p10Min} and the slowest tenth take more than ${S.p90Min}. The mean, ${S.meanMin} minutes, sits well above the median: a few very long boards pull it up.` },
          { type: 'p', text: 'A long right tail is typical of puzzle times. Solving is a chain of "break one blockage and the next part falls", so one more blockage tends to multiply the time rather than add to it. If a time is a product of many factors, its logarithm is a sum of them, and sums drift towards the normal curve. That makes the log-normal the natural first model.' },
          { type: 'p', text: `It fits well between 3 and 10 minutes. It misses in two places. **Clears under 3 minutes are ${D.hist[0].pct}%, far below the model's ${D.hist[0].fitPct}%**: drawing every line of a 10×10 board takes a minimum amount of hand time however well you read it. And **clears over an hour are ${D.hist[D.hist.length - 1].pct}%, above the model's ${D.hist[D.hist.length - 1].fitPct}%**, probably boards left open while the player stepped away. So this note compares medians and quartiles, not means.` },
        ],
      },
      {
        id: 'hours',
        title: 'When people play: 9 p.m. to 3 a.m.',
        blocks: [
          { type: 'figure', node: bandChart('en'), caption: 'Start time in three-hour bands. Whiskers: 95% interval of the clear rate.' },
          { type: 'p', text: `The busiest hour is **${peak.h}:00** (${peak.share}% of attempts) and the quietest is **${quiet.h}:00** (${quiet.share}%). In three-hour bands, 9 p.m. to midnight holds ${band('21–24').share}% and midnight to 3 a.m. ${band('0–3').share}%, together over a third. Mid-afternoon (3–6 p.m., ${band('15–18').share}%) is busy too; 6–9 a.m. is the quietest at ${band('6–9').share}%.` },
          { type: 'table', caption: 'Attempts, clear rate and solve time (minutes) by start time (KST)', head: ['Start', 'Attempts', 'Clear rate', 'Median', 'Quartiles'], rows: D.byBand.map((b) => [`${b.band}h`, n(b.attempts), `${b.clearPct}%`, String(b.medianMin), `${b.p25Min}–${b.p75Min}`]) },
          { type: 'p', text: `The stand-out is **3–9 a.m.** The clear rate is ${band('3–6').clearPct}% and ${band('6–9').clearPct}%, above every other band (${band('15–18').clearPct}–${band('0–3').clearPct}%), and the median solve is the shortest at ${band('3–6').medianMin} and ${band('6–9').medianMin} minutes. The intervals do not overlap the other bands. That is too big to be luck. So does the brain work better at dawn?` },
        ],
      },
      {
        id: 'same-player',
        title: 'Compare each player with themselves and the gap disappears',
        blocks: [
          { type: 'p', text: 'If the same people played at every hour, the table above could be taken at face value. But the people who open Slitherlink at dawn are not a random crowd. So we changed the question: what happens if we compare the **same person** at dawn and in the evening?' },
          { type: 'p', text: 'The method: for a player with at least 3 clears in a band and at least 3 in the evening (6 p.m.–midnight), take the ratio of their two medians. Below 1 means they were faster in that band. Then take the median of those ratios across players.' },
          { type: 'table', caption: "A band against the same player's evening (6 p.m.–midnight) solves", head: ['Band', 'Players compared', 'Median ratio', 'Faster than their evening'], rows: [
            ['Dawn, 0–6', String(slot('dawn').players), String(slot('dawn').medianRatio), String(slot('dawn').faster)],
            ['Morning, 6–12', String(slot('morning').players), String(slot('morning').medianRatio), String(slot('morning').faster)],
            ['Afternoon, 12–18', String(slot('afternoon').players), String(slot('afternoon').medianRatio), String(slot('afternoon').faster)],
          ] },
          { type: 'p', text: `Every ratio is **close to 1**. Dawn is ${slot('dawn').medianRatio}, about 3% faster, with ${slot('dawn').faster} of ${slot('dawn').players} players faster at dawn: a slight lean, no more. The morning is ${slot('morning').medianRatio}, slightly slower. For a given person the clock barely matters. Then where did the two-minute dawn gap in the first table come from?` },
          { type: 'p', text: `From **who plays at that hour**. The busiest tenth of players (${D.concentration.top10pctPlayers} people) made ${D.concentration.top10pctShare}% of all clears. Their share depends on the hour: ${heavy('12–15')}% of clears between noon and 3 p.m., but **${heavy('3–6')}% between 3 and 6 a.m. and ${heavy('6–9')}% between 6 and 9 a.m.** In the quiet hours the board belongs to people who have solved a lot, and therefore solve fast.` },
          { type: 'callout', tone: 'tip', title: "The shape of Simpson's paradox", text: "When a trend in the pooled data vanishes or reverses once the data is split into groups, statisticians call it Simpson's paradox. Here hour and skill are tangled, so a difference in skill showed up as a difference in hour. Before claiming a cause from observational data, compare like with like first (a fixed-effects comparison)." },
        ],
      },
      {
        id: 'weekday',
        title: 'Weekdays: only Friday stands out',
        blocks: [
          { type: 'table', caption: 'Attempts, clear rate and median solve time by weekday (KST)', head: ['Day', 'Attempts', 'Share', 'Clear rate (95% interval)', 'Median'], rows: D.byDay.map((d) => [DAYS.en[d.d - 1], n(d.attempts), `${d.share}%`, `${d.clearPct}% (${d.clearCI[0]}–${d.clearCI[1]})`, `${d.medianMin} min`]) },
          { type: 'p', text: `Attempts peak at the weekend (Sat ${day(6).share}%, Sun ${day(7).share}%) and on Friday (${day(5).share}%); Wednesday is the quietest (${day(3).share}%). **Friday** stands out: many attempts, the lowest clear rate (${day(5).clearPct}%) and the longest median (${day(5).medianMin} minutes). It looks like more people casually open maps before the weekend.` },
          { type: 'p', text: `Do people solve better at the weekend? Comparing each player's weekend and weekday solves (${D.weekend.players} players with at least 3 of each), the median ratio is ${D.weekend.medianRatio} and ${D.weekend.faster} were faster at the weekend. About 4% faster, but for barely more than half the players: too weak to call a weekend effect.` },
        ],
      },
      {
        id: 'erase',
        title: 'The eraser records where you got stuck',
        blocks: [
          { type: 'figure', node: eraseChart('en'), caption: 'Clears split into quarters by the number of lines and ✕ marks erased.' },
          { type: 'p', text: `A far stronger signal than the hour is **how much was erased**. Split the clears into quarters by the number of erasures: the quarter that erased least (${E[0].label}) has a median of ${E[0].medianMin} minutes; the quarter that erased most (${E[3].label}) takes **${E[3].medianMin} minutes**, over three times as long. Erasing means a guess was made and found wrong, so the eraser count tracks how stuck the solver was almost directly.` },
          { type: 'p', text: `The hint was used in ${D.hints.hintedPct}% of clears (${n(D.hints.hinted)} boards). Boards with a hint have a median of ${D.hints.hintedMedianMin} minutes, boards without ${D.hints.plainMedianMin}: almost the same. Do not read that as "hints do not save time". Hints are used on boards that are already stuck, boards that would have taken longer anyway; finishing them in about the usual time is the better reading. It is the same "who and when" mix-up again.` },
        ],
      },
      {
        id: 'lessons',
        title: 'In short',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**Eight minutes is the mark.** The median new map takes ${S.medianMin} minutes; under ${S.p25Min} puts you in the top quarter. The mean (${S.meanMin}) is inflated by the long tail.`,
            `**People, not the clock.** Dawn boards look fast because experienced players make up more of them (${heavy('3–6')}%). For one person the hour changes only a few percent.`,
            '**When stuck, guess less rather than switch boards.** Boards with many erasures took over three times as long. Filling the certain cells first saves the eraser.',
            '**Why the dawn ranking is tough.** The quieter the hour, the larger the share of fast players. If you want first records, the new maps of the busy evening are the better chance.',
          ] },
          { type: 'p', text: 'See where your own time sits against the eight-minute mark on a [Slitherlink new map](/slitherlink).' },
        ],
      },
    ],
    sources: [
      'Script scripts/slitherlink-clock/clock.ts: read-only aggregation of "new map" runs in slither_runs, written to src/content/devlog/data/slitherlink-clock.ts. Players are numbered inside the query; only aggregates leave it.',
      `Period ${D.period.from} to ${D.period.to}, taken ${D.taken}. Runs under a minute excluded; times in KST.`,
      'Log-normal comparison: interval probabilities of a log-normal with the log-mean and log-standard deviation of the solve times.',
      'Same-player comparison: only players with at least 3 clears in each of the two bands; the ratio of their two medians.',
    ],
  },
};

export default article;
