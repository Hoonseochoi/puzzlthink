import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { HW_SEARCH as D } from '../data/hidden-word-search';

// Every number in the text comes from the generated data file (scripts/game-theory/hidden-word-search.ts).
const pc = (a: number, b: number) => Math.round((1000 * a) / b) / 10;
const n = (x: number) => x.toLocaleString('en-US');
const S = D.setter, G = D.guesser;
const byH = (k: number) => S.byHints.find((h) => h.n === k)!;
const hintRate = (k: number) => pc(byH(k).moraRight, byH(k).stages);
const one = pc(S.oneShot.moraRight, S.oneShot.n), multi = pc(S.multi95.moraRight, S.multi95.n), never = pc(S.never95.moraRight, S.never95.n);
const oneShare = pc(S.oneShot.n, S.stages), fiveShare = pc(byH(5).stages, S.stages);
const bucket = (b: number) => S.firstBuckets.find((x) => x.b === b)!;
const bRate = (b: number) => pc(bucket(b).moraRight, bucket(b).stages);
const solve = (st: number) => G.solveAt.find((x) => x.stage === st)!.pct;
const ft = G.firstType;
const offShare = pc(ft.offList.n, ft.inList.n + ft.offList.n);
const cal = (band: string) => G.calibration.find((c) => c.band === band)!;
const nm = G.nextMove;
const nearStay = pc(nm['near-stay'].n, nm['near-stay'].n + nm['near-jump'].n);
const climb = (k: number) => S.climb.find((c) => c.k === k)!.mean;
const mclimb = (k: number) => D.moraClimb.find((c) => c.k === k)!.mean;
const days = 10; // 2026-11-26 00:00 – 2026-12-06 00:00 KST

const hintsChart = (loc: 'ko' | 'en') => (
  <GTBarChart
    label={loc === 'ko' ? '출제 힌트 개수별 모라의 정답률' : "Mora's hit rate by the number of hints given"}
    categories={[1, 2, 3, 4, 5].map((k) => (loc === 'ko' ? `${k}개` : `${k}`))}
    series={[{ name: loc === 'ko' ? '모라 정답률' : 'Mora right', values: [1, 2, 3, 4, 5].map(hintRate) }]}
    max={100}
    xLabel={loc === 'ko' ? '그 차에 낸 힌트 개수' : 'hints given in the stage'}
  />
);
const calChart = (loc: 'ko' | 'en') => (
  <GTBarChart
    label={loc === 'ko' ? '오답의 유사도별: 실제로 정답 무리였던 비율과 그 무리에 머문 비율' : 'By the closeness of a miss: how often it was in the right group, and how often players stayed there'}
    categories={G.calibration.map((c) => c.band)}
    series={[
      { name: loc === 'ko' ? '오답이 정답 무리였던 비율' : 'miss was in the right group', values: G.calibration.map((c) => c.sameGroupPct) },
      { name: loc === 'ko' ? '다음 차에 그 무리에 머문 비율' : 'stayed in that group next', values: G.calibration.map((c) => c.stayPct) },
    ]}
    max={50}
    xLabel={loc === 'ko' ? '틀린 답의 유사도' : 'closeness of the wrong answer'}
  />
);

const article: GTArticle = {
  slug: 'hidden-word-search',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['hiddenWord', 'hiddenWordPlus'],
  related: ['signaling-cheap-talk', 'minimax-mixed-strategy', 'zero-sum', 'hidden-word-liar-survival'],
  ko: {
    meta: {
      title: '히든 워드, 사람들은 어떻게 단어를 좁혀 가나 — 실제 판 데이터로 본 정보와 탐색 | PUZZLTHINK 게임 이론',
      description: `히든 워드 AI 대전 ${n(S.stages)}개 출제 차와 ${n(G.turns)}번의 추리를 셌어요. 95% 힌트 한 방이 왜 강한지, 첫 답으로 목록 밖 단어를 내면 얼마를 잃는지, 오답의 숫자가 높을 때 머물러야 하는 이유를 정보 이론과 탐색·활용 문제로 풀었어요.`,
      keywords: ['히든 워드 공략', '히든 워드 데이터', '데블스 플랜 히든 워드', '탐색과 활용', '정보 이론 게임', '유사도 게임 전략'],
    },
    title: '히든 워드 — 사람들은 어떻게 단어를 좁혀 가나',
    lead: '출제자는 정보를 아끼고, 맞히는 쪽은 정보를 산다. 열흘 치 실제 판으로 본 그 거래.',
    intro: [
      `히든 워드는 겉으로는 단어 맞히기지만, 속을 들여다보면 **정보를 주고받는 게임**이에요. 출제자는 힌트를 낼 때마다 숫자(유사도)를 하나씩 공개하고, 그 숫자는 상대에게 단서가 돼요. 맞히는 쪽은 답 한 번을 걸 때마다 "맞히면 점수, 틀리면 그 답의 숫자"라는 정보를 사요. 게임 이론으로 말하면 출제자는 [신호](/game-theory/signaling-cheap-talk)를 어떻게 흐리게 낼지 고르고, 맞히는 쪽은 **탐색(explore)과 활용(exploit)** 사이에서 고르는 거예요.`,
      `이 글은 ${days}일 동안 PUZZLTHINK의 히든 워드·확장판 AI 대전에서 기록된 힌트 ${n(D.range.hints)}개와 답 ${n(D.range.answers)}개를 세어서, 사람들이 실제로 어떻게 단어를 좁혀 가는지, 그리고 어떤 습관이 점수를 벌고 어떤 습관이 잃는지를 정리했어요. 숨긴 단어는 하나도 적지 않았어요.`,
    ],
    summary: `95% 힌트 한 방이면 모라 정답률 ${one}%, 힌트 5개면 ${hintRate(5)}%. 목록 밖 단어로 시작하면 한 턴에 3점을 잃어요.`,
    sections: [
      {
        id: 'rules',
        title: '게임을 정보의 단위로 다시 보기',
        blocks: [
          { type: 'p', text: `규칙을 짧게 정리하면 이래요. 한 턴은 최대 3차까지 가요. 한 차에서 출제자는 힌트를 최대 5개 내고, 힌트마다 숨긴 단어와의 유사도(0~100)가 공개돼요. **95 이상이 나오는 순간 그 차의 힌트가 끝나고**, 5개를 다 써도 95를 못 넘기면 숨긴 단어와 가장 가까운 목록 단어가 대신 공개돼요. 그다음 맞히는 쪽이 답을 하나 내요. 맞히는 쪽은 1차에 맞히면 6점, 2차 3점, 3차 1점이고, 출제자는 버틴 차마다 1·2·3점을 받아요(2라운드는 두 배).` },
          { type: 'p', text: `숨긴 단어는 늘 정해진 목록에서 나와요. 기본은 ${D.lists.basic.words}개 단어가 ${D.lists.basic.groups}개 무리로, 확장판은 ${D.lists.plus.words}개가 ${D.lists.plus.groups}개 무리로 묶여 있어요. 그래서 이 게임의 정보량은 셀 수 있어요. 후보가 60개면 정답을 특정하는 데 필요한 정보는 log₂60 ≈ **5.9비트**예요. 힌트가 "무리"까지 알려 주면 11개 중 하나를 고른 셈이라 약 3.5비트, 무리 안의 대여섯 단어 중 하나를 고르는 데 남은 2.5비트쯤이 필요해요.` },
          { type: 'p', text: '이 관점에서 보면 출제자의 목표는 "숫자를 높게 내되 비트는 적게 주기"이고, 맞히는 쪽의 목표는 "답 한 번으로 점수와 비트를 함께 얻기"예요. 아래 데이터는 두 쪽이 실제로 이 거래를 어떻게 하는지 보여 줘요.' },
        ],
      },
      {
        id: 'setter',
        title: '출제자: 한 방에 끝낼까, 조금씩 흘릴까',
        lead: '사람이 출제하고 AI 모라가 맞히는 차를 세었어요.',
        blocks: [
          { type: 'p', text: `사람이 출제한 차는 ${n(S.stages)}개예요. 그중 **${oneShare}%는 첫 힌트로 바로 95를 넘겼고**, ${fiveShare}%는 힌트 5개를 다 썼어요. 힌트를 몇 개 냈는지에 따라 모라의 정답률이 어떻게 달라지는지가 이 게임의 핵심을 그대로 보여 줘요.` },
          { type: 'figure', node: hintsChart('ko'), caption: `힌트 1개(곧 첫 힌트가 95 이상)면 모라 정답률 ${hintRate(1)}%, 5개면 ${hintRate(5)}%. 힌트가 하나 늘 때마다 정답률이 올라가요.` },
          { type: 'table', caption: '95를 넘긴 방식별 모라의 정답률', head: ['그 차가 끝난 방식', '차 수', '모라 정답률'], rows: [
            ['첫 힌트로 95 이상', n(S.oneShot.n), `${one}%`],
            ['힌트 2~5개 끝에 95 이상', n(S.multi95.n), `${multi}%`],
            ['95를 못 넘겨 가장 가까운 단어 공개', n(S.never95.n), `${never}%`],
          ] },
          { type: 'p', text: `차이는 커요. 첫 힌트로 끝낸 차는 모라가 ${one}%만 맞혔는데, 95를 못 넘긴 차는 ${never}%를 맞혔어요. 출제자 입장에서 버틴 차의 승점은 같으니, **힌트를 덜 낼수록 확실히 이득**이에요. 정보 이론으로 보면 당연한 결과예요. 힌트 하나하나가 "숨긴 단어는 이 단어와 이만큼 가깝다"는 제약이고, 제약이 쌓일수록 후보가 줄어요. 특히 95를 못 넘기면 공개되는 "가장 가까운 단어"는 사실상 정답을 알려 주는 셈이라 정답률이 가장 높아요.` },
          { type: 'h3', text: '사람의 힌트는 올라가지 않는다' },
          { type: 'p', text: `흥미로운 건 숫자가 차 안에서 어떻게 움직이느냐예요. 사람 출제자의 첫 힌트는 평균 ${climb(1)}, 둘째는 ${climb(2)}, 다섯째는 ${climb(5)}로 **오히려 내려가요**. 첫 힌트로 95를 넘긴 사람은 거기서 멈추니, 둘째 힌트까지 간 사람들은 "95가 나올 단어를 못 찾은" 사람들이고, 그들은 점점 덜 확실한 단어를 내요. 반대로 모라는 일부러 낮은 힌트(평균 ${mclimb(1)})로 시작해 ${mclimb(2)}, 그리고 마무리 ${mclimb(3)}으로 **계단을 오르게 설계**돼 있어요. 사람은 출제를 탐색처럼 하고, 모라는 정해진 각본대로 해요.` },
          { type: 'p', text: `첫 힌트 숫자별로 보면 또 하나가 보여요. 첫 힌트가 95 이상이면 모라 정답률 ${bRate(5)}%, 85~94면 ${bRate(4)}%, 70~84면 ${bRate(3)}%, 50~69면 ${bRate(2)}%, 50 미만이면 ${bRate(1)}%예요. **50 미만의 첫 힌트가 70~84보다 덜 위험**해요. 숫자가 낮은 힌트는 "정답은 이 단어와 멀다"는 약한 정보만 주는데, 70~84의 힌트는 정답 근처를 꽤 정확히 가리키거든요. 높지만 95에 못 미치는 힌트가 가장 많은 정보를 흘려요.` },
        ],
      },
      {
        id: 'pooling',
        title: '여러 단어에 두루 맞는 힌트: 묶는 신호',
        blocks: [
          { type: 'p', text: `[신호 게임](/game-theory/signaling-cheap-talk)에는 **분리 균형**과 **공동(pooling) 균형**이 있어요. 분리 균형에서는 유형마다 다른 신호를 보내서 받는 쪽이 유형을 알아내고, 공동 균형에서는 모든 유형이 같은 신호를 보내서 신호가 아무것도 알려 주지 않아요. 히든 워드의 출제자가 원하는 건 공동 균형이에요. "과일"은 사과에도 포도에도 95 안팎이 나오니, 과일 무리 중 무엇을 숨겼든 같은 신호가 돼요.` },
          { type: 'p', text: '실제로 사람들이 첫 힌트로 가장 많이 쓴 단어 가운데, 서로 다른 숨긴 단어 10개 이상에 쓰인 것을 모았어요. 숨긴 단어가 무엇이었는지는 셀 때만 쓰고 적지 않았어요.' },
          { type: 'table', caption: '첫 힌트로 가장 많이 쓰인 "묶는" 단어 (서로 다른 숨긴 단어 10개 이상에 쓰인 것)', head: ['첫 힌트', '쓰인 횟수', '숨긴 단어 수', '평균 유사도'], rows: S.pooling.map((p) => [p.word, n(p.uses), String(p.targets), String(p.score)]) },
          { type: 'p', text: '목록의 단어들은 대부분 무리 이름이거나("과일", "동물"), 여러 무리에 걸치는 짧은 다의어예요("물", "공", "열", "산"). 짧은 다의어는 뜻이 여럿이라 서로 다른 무리의 단어들과 동시에 가까울 수 있어요. 받는 쪽이 이 힌트로 알 수 있는 건 "후보가 여럿"이라는 것뿐이에요. 공략에서 말하는 "다의어는 방패가 된다"는 조언을 데이터가 그대로 뒷받침해요.' },
          { type: 'callout', tone: 'note', title: '왜 이게 균형인가', text: '출제자가 정답에만 딱 맞는 힌트(분리 신호)를 내면 높은 숫자는 받지만 정답을 알려 줘요. 묶는 힌트를 내면 정답은 숨지만 95를 못 넘길 위험이 있어요. 그래서 "모든 후보에 95 근처가 나오는 단어"를 찾는 것이 출제자의 최선이고, 맞히는 쪽은 그 힌트에서 아무것도 배울 수 없어요. 이론의 공동 균형이 게임판에서 실제로 쓰이는 모습이에요.' },
        ],
      },
      {
        id: 'guesser',
        title: '맞히는 쪽: 몇 번 만에 맞히나',
        lead: '모라가 출제하고 사람이 맞히는 턴을 세었어요.',
        blocks: [
          { type: 'p', text: `사람이 맞힌 턴은 ${n(G.turns)}번이에요(기본 ${n(G.byLevel.basic)}, 확장판 ${n(G.byLevel.plus)}). 맞힌 차를 보면 1차 ${solve(1)}%, 2차 ${solve(2)}%, 3차 ${solve(3)}%, 끝내 못 맞힌 턴이 ${solve(0)}%예요. 1라운드 점수(6·3·1점)로 환산하면 한 턴에 평균 **${G.meanPoints}점**이에요.` },
          { type: 'table', caption: '차별 정답률과 "목록 단어"로 답한 비율', head: ['차', '답한 턴', '정답률', '목록 단어로 답한 비율', '목록 단어로 답했을 때 정답률'], rows: G.stageAcc.map((a) => [`${a.stage}차`, n(a.n), `${a.okPct}%`, `${a.inListPct}%`, `${a.okWhenInListPct}%`]) },
          { type: 'p', text: `여기서 눈에 띄는 건 넷째 칸이에요. 답은 어떤 명사든 낼 수 있지만, 숨긴 단어는 늘 목록에서 나와요. 그런데 **1차 답의 ${offShare}%가 목록에 없는 단어**였어요. 목록 밖 단어는 정의상 정답일 수 없으니, 그 답은 처음부터 6점을 포기하고 "그 단어의 숫자"만 사는 셈이에요. 반대로 목록 단어로 답한 사람은 1차에서 ${G.stageAcc[0].okWhenInListPct}%를 맞혔어요.` },
        ],
      },
      {
        id: 'explore',
        title: '탐색이냐 활용이냐',
        blocks: [
          { type: 'p', text: '탐색과 활용(explore–exploit)은 강화 학습과 의사 결정 이론의 오래된 문제예요. 슬롯머신 여러 대 앞에 섰을 때, 지금까지 가장 잘 나온 기계를 계속 당길지(활용), 정보를 얻으려고 다른 기계를 당겨 볼지(탐색)를 고르는 거예요. 정답은 "남은 기회가 많고, 탐색으로 얻는 정보가 클 때만 탐색하라"예요. 히든 워드에서 목록 밖 단어로 답하는 건 순수한 탐색이고, 목록 단어로 답하는 건 활용이면서 동시에 탐색이에요. 틀려도 숫자는 나오니까요.' },
          { type: 'table', caption: '1차 답의 종류별 결과', head: ['1차 답', '턴 수', '한 턴 평균 점수', '결국 맞힌 비율', '1차에 틀린 뒤 2·3차에 맞힌 비율'], rows: [
            ['목록 단어', n(ft.inList.n), `${ft.inList.meanPoints}점`, `${ft.inList.solvedPct}%`, `${ft.inList.laterOkPct}%`],
            ['목록 밖 단어', n(ft.offList.n), `${ft.offList.meanPoints}점`, `${ft.offList.solvedPct}%`, `${ft.offList.laterOkPct}%`],
          ] },
          { type: 'p', text: `결과는 분명해요. 1차를 목록 밖 단어로 시작한 턴은 평균 ${ft.offList.meanPoints}점, 목록 단어로 시작한 턴은 ${ft.inList.meanPoints}점이에요. 더 중요한 건 마지막 칸이에요. 탐색을 위해 버린 1차가 그 뒤 추리를 더 쉽게 만들었다면, 목록 밖 단어로 시작한 사람의 2·3차 정답률이 더 높아야 해요. 그런데 오히려 **${ft.offList.laterOkPct}% 대 ${ft.inList.laterOkPct}%로 더 낮아요**. 목록 단어로 틀려도 그 숫자가 똑같이 정보를 주기 때문에, 순수 탐색은 얻는 것 없이 6점짜리 기회만 버린 셈이에요. (목록을 모르고 아무 단어나 낸 경우도 섞여 있을 거예요. 그래도 결론은 같아요. 목록을 알고 그 안에서 고르는 것이 이득이에요.)` },
          { type: 'h3', text: '오답의 숫자가 높으면 머물러라' },
          { type: 'p', text: `목록 단어로 틀렸을 때, 그 오답이 정답과 같은 무리였는지 다른 무리였는지는 숫자로 꽤 잘 드러나요. 같은 무리의 오답은 평균 유사도 ${G.misses.sameGroup.meanScore}, 다른 무리의 오답은 ${G.misses.otherGroup.meanScore}이었어요. 그러니 다음 차의 최선은 "숫자가 높으면 그 무리 안에서 다른 단어를, 낮으면 다른 무리로"예요. 사람들은 이 규칙을 얼마나 따를까요?` },
          { type: 'figure', node: calChart('ko'), caption: `노랑 = 오답이 실제로 정답 무리였던 비율, 파랑 = 다음 차에 같은 무리 안에서 답한 비율. 90 이상의 오답은 ${cal('90+').sameGroupPct}%가 정답 무리였지만, 그 무리에 머문 사람은 ${cal('90+').stayPct}%였어요.` },
          { type: 'p', text: `낮은 숫자 쪽에서는 사람들의 행동이 진실과 거의 같아요. 70 미만의 오답은 정답 무리였던 경우가 ${cal('<70').sameGroupPct}%뿐이고, 머문 사람도 ${cal('<70').stayPct}%뿐이에요. 하지만 90 이상에서는 차이가 벌어져요. **정답 무리였을 확률이 ${cal('90+').sameGroupPct}%인데 머문 사람은 ${cal('90+').stayPct}%**예요. 정답 무리의 오답(가까운 실수) 뒤에 실제로 머문 비율도 ${nearStay}%로, 넷 중 하나는 정답이 있는 무리를 떠났어요. 그렇게 떠난 경우 다음 차 정답률은 ${nm['near-jump'].okPct}%, 머문 경우는 ${nm['near-stay'].okPct}%였어요.` },
          { type: 'p', text: '심리학 실험에서도 비슷한 모습이 반복돼요. 사람은 "가까웠는데 틀렸다"는 결과를 실패로 느끼고 방향을 크게 트는 경향이 있어요. 하지만 히든 워드에서 90대의 오답은 실패가 아니라 가장 값진 정보예요. 무리를 맞혔다는 뜻이니까요.' },
        ],
      },
      {
        id: 'lessons',
        title: '게임에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**출제할 때는 한 방에.** 첫 힌트로 95를 넘긴 차는 모라 정답률이 ${one}%, 힌트 5개를 다 쓴 차는 ${hintRate(5)}%예요. 확실하지 않다면 차라리 숫자가 낮은 힌트가 70~84짜리보다 덜 위험해요.`,
            '**묶는 힌트를 준비하기.** 무리 이름이나 여러 무리에 걸치는 짧은 다의어처럼, 후보 여럿에 똑같이 95 근처가 나오는 단어가 가장 좋은 방패예요.',
            `**맞힐 때는 목록 안에서.** 1차 답을 목록 밖 단어로 내면 한 턴 평균 ${ft.offList.meanPoints}점, 목록 단어면 ${ft.inList.meanPoints}점이에요. 틀려도 숫자는 똑같이 나와요.`,
            '**90대 오답 뒤에는 그 무리에 머물기.** 무리를 맞힌 신호예요. 다른 무리로 뛰는 순간 그 차는 거의 확실히 틀려요.',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'list', items: [
            `**기간**: 2026년 11월 26일 0시 ~ 12월 6일 0시(한국 시간). 히든 워드 기본과 확장판의 **AI(모라) 대전**만 셌고, 친구 대전은 뺐어요.`,
            `**행 수**: 힌트 ${n(D.range.hints)}개, 답 ${n(D.range.answers)}개. 사람이 출제한 차 ${n(S.stages)}개(대전 ${n(S.matches)}판), 사람이 맞힌 턴 ${n(G.turns)}번.`,
            '**출처**: 플레이 기록 테이블(hw_log_hints, hw_log_answers). 이 기록에는 회원 아이디·닉네임·IP가 없고, 대전 번호도 열쇠로 섞은 값이라 누구의 판인지 알 수 없어요. 무리는 단어 목록(hw_targets)의 묶음을 썼어요.',
            '**정의**: "목록 단어"는 그 단계에서 숨길 수 있는 단어 목록(기본 60개, 확장판 186개)에 있는 단어예요. "머물기"는 틀린 목록 단어 다음 차의 답이 같은 무리의 단어인 경우예요. 점수는 1라운드 기준(6·3·1점)으로 셌어요.',
            '**숨긴 단어는 하나도 적지 않았어요.** 표의 힌트 단어는 서로 다른 숨긴 단어 10개 이상에 쓰인 것만, 그리고 그 자체가 목록 단어가 아닌 것만 골랐어요.',
            '**다시 세기**: `node scripts/game-theory/hidden-word-search.ts --ts src/content/game-theory/data/hidden-word-search.ts` (읽기 전용 DB 연결, 집계만 출력).',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Claude E. Shannon, "A Mathematical Theory of Communication", Bell System Technical Journal 27, 1948' },
      { title: 'Michael Spence, "Job Market Signaling", Quarterly Journal of Economics 87(3), 1973 (분리·공동 균형)' },
      { title: 'J. C. Gittins, "Bandit Processes and Dynamic Allocation Indices", Journal of the Royal Statistical Society B 41(2), 1979' },
      { title: 'Richard S. Sutton, Andrew G. Barto, Reinforcement Learning: An Introduction (2nd ed.), MIT Press, 2018 — 2장 다중 슬롯머신 문제', url: 'http://incompleteideas.net/book/the-book-2nd.html' },
      { title: 'Robert C. Wilson et al., "Humans use directed and random exploration to solve the explore–exploit dilemma", Journal of Experimental Psychology: General 143(6), 2014' },
      { title: 'PUZZLTHINK 히든 워드 공략 (규칙·승점·모라의 힌트 패턴)', url: 'https://puzzlthink.com/ko/hidden-word/guide' },
    ],
  },
  en: {
    meta: {
      title: 'Hidden Word: how people narrow down a word — information and search in real games | PUZZLTHINK game theory',
      description: `We counted ${n(S.stages)} hint stages and ${n(G.turns)} guessing turns from Hidden Word AI matches: why a single 95% hint is so strong, what opening with a word off the list costs, and why you should stay put after a high-scoring miss — information theory and the explore–exploit problem.`,
      keywords: ['Hidden Word strategy', 'Hidden Word data', "Devil's Plan Hidden Word", 'explore exploit', 'information theory games', 'word similarity game strategy'],
    },
    title: 'Hidden Word — how people narrow down a word',
    lead: 'The setter rations information; the guesser buys it. Ten days of real games show the trade.',
    intro: [
      `On the surface Hidden Word is a word-guessing game, but underneath it is **a game of trading information**. Every hint the setter gives reveals one number (its closeness to the hidden word), and that number is a clue for the other side. Every answer the guesser gives buys a piece of information: points if right, the answer's number if wrong. In game-theory terms the setter chooses how to blur a [signal](/game-theory/signaling-cheap-talk), and the guesser chooses between **exploring and exploiting**.`,
      `We counted ${n(D.range.hints)} hints and ${n(D.range.answers)} answers logged over ${days} days of Hidden Word and Hidden Word Plus AI matches on PUZZLTHINK, to see how people really narrow a word down and which habits win or lose points. No hidden word is printed here.`,
    ],
    summary: `One 95% hint holds Mora to ${one}%; five hints let it hit ${hintRate(5)}%. Opening with a word off the list costs three points a turn.`,
    sections: [
      {
        id: 'rules',
        title: 'The game in units of information',
        blocks: [
          { type: 'p', text: `In short: a turn has up to three stages. In a stage the setter gives up to five hints, each shown with its closeness (0–100) to the hidden word. **The moment a hint scores 95 or more, the hints stop**; five hints without one reveal the listed word closest to the hidden one instead. Then the guesser gives one answer. The guesser scores 6 for a right answer at stage 1, 3 at stage 2 and 1 at stage 3; the setter scores 1, 2 and 3 for each stage survived (doubled in round 2).` },
          { type: 'p', text: `The hidden word always comes from a fixed list: ${D.lists.basic.words} words in ${D.lists.basic.groups} groups for the basic game, ${D.lists.plus.words} in ${D.lists.plus.groups} for Plus. So the information in play can be counted. With 60 candidates, pinning one down takes log₂60 ≈ **5.9 bits**. A hint that gives away the group is a choice among 11, about 3.5 bits, leaving roughly 2.5 bits to pick one of the five or six words inside it.` },
          { type: 'p', text: 'Seen this way, the setter wants high numbers that carry few bits, and the guesser wants each answer to earn points and bits at once. The data below shows how both sides actually make that trade.' },
        ],
      },
      {
        id: 'setter',
        title: 'Setting: one shot, or a trickle?',
        lead: 'Stages where a person set the word and the AI Mora guessed.',
        blocks: [
          { type: 'p', text: `People set ${n(S.stages)} stages. **${oneShare}% of them cleared 95 with the very first hint**, and ${fiveShare}% used all five hints. How Mora's hit rate moves with the number of hints shows the core of the game.` },
          { type: 'figure', node: hintsChart('en'), caption: `One hint (so the first hint scored 95+): Mora right ${hintRate(1)}% of the time; five hints: ${hintRate(5)}%. Every extra hint raises the rate.` },
          { type: 'table', caption: "Mora's hit rate by how the stage ended", head: ['How the stage ended', 'Stages', 'Mora right'], rows: [
            ['First hint 95+', n(S.oneShot.n), `${one}%`],
            ['95+ after 2–5 hints', n(S.multi95.n), `${multi}%`],
            ['No 95: closest word revealed', n(S.never95.n), `${never}%`],
          ] },
          { type: 'p', text: `The gap is large: Mora found only ${one}% of the words guarded by a single hint, but ${never}% of those that never reached 95. The setter's points per stage survived are the same either way, so **fewer hints is simply better**. Information theory says as much: each hint is a constraint ("the word is this close to that one"), and constraints pile up until few candidates are left. The closest word revealed after a failed stage all but names the answer, hence the highest rate.` },
          { type: 'h3', text: "People's hints do not climb" },
          { type: 'p', text: `How the numbers move inside a stage is telling. A person's first hint averages ${climb(1)}, the second ${climb(2)}, the fifth ${climb(5)}: **they go down**. Whoever cleared 95 at once stopped there, so the people who reached a second hint are the ones who could not find a 95 word, and they keep reaching for less certain words. Mora, by contrast, is **built to climb a staircase**: a low warm-up hint (average ${mclimb(1)}), then ${mclimb(2)}, then a finisher at ${mclimb(3)}. People set like a search; Mora follows a script.` },
          { type: 'p', text: `Split by the first hint's number, another pattern appears. First hint 95+: Mora right ${bRate(5)}%; 85–94: ${bRate(4)}%; 70–84: ${bRate(3)}%; 50–69: ${bRate(2)}%; under 50: ${bRate(1)}%. **A first hint under 50 is safer than one at 70–84.** A low number only says "the word is far from this", a weak clue, while a 70–84 hint points close to the answer. High-but-not-95 hints leak the most.` },
        ],
      },
      {
        id: 'pooling',
        title: 'Hints that fit many words: pooling signals',
        blocks: [
          { type: 'p', text: `[Signalling games](/game-theory/signaling-cheap-talk) have **separating** and **pooling** equilibria. In a separating one each type sends its own signal and the receiver learns the type; in a pooling one every type sends the same signal and it says nothing. A Hidden Word setter wants to pool. "Fruit" scores about 95 for apple and grape alike, so whichever fruit is hidden, the signal is the same.` },
          { type: 'p', text: 'Below are the words people opened with most often, among those used for at least ten different hidden words. The hidden words were only used for counting and are not shown.' },
          { type: 'table', caption: 'The most used "pooling" first hints (used for 10+ different hidden words)', head: ['First hint', 'Uses', 'Hidden words', 'Mean closeness'], rows: S.pooling.map((p) => [p.word, n(p.uses), String(p.targets), String(p.score)]) },
          { type: 'p', text: 'They are mostly group names (과일 "fruit", 동물 "animal") or short words with several meanings that span groups (물 "water", 공 "ball / zero / merit", 열 "heat / ten / row", 산 "mountain / acid"). A word with several senses can be close to words from different groups at once, so all the receiver learns is that several candidates remain. The data backs the guide’s advice that polysemous words make good shields.' },
          { type: 'callout', tone: 'note', title: 'Why this is an equilibrium', text: 'A hint that fits only the answer (a separating signal) earns a high number but names the word. A pooling hint hides the word but risks missing 95. So the setter’s best move is a word that scores near 95 for every candidate, and the guesser learns nothing from it: the pooling equilibrium of theory, used on the board.' },
        ],
      },
      {
        id: 'guesser',
        title: 'Guessing: how many tries?',
        lead: 'Turns where Mora set the word and a person guessed.',
        blocks: [
          { type: 'p', text: `People guessed in ${n(G.turns)} turns (${n(G.byLevel.basic)} basic, ${n(G.byLevel.plus)} Plus). They got it at stage 1 in ${solve(1)}%, stage 2 in ${solve(2)}%, stage 3 in ${solve(3)}%, and never in ${solve(0)}%. In round-1 points (6, 3, 1) that is **${G.meanPoints} points** a turn on average.` },
          { type: 'table', caption: 'Hit rate by stage, and how often the answer was a listed word', head: ['Stage', 'Turns', 'Right', 'Listed word answered', 'Right when listed'], rows: G.stageAcc.map((a) => [`${a.stage}`, n(a.n), `${a.okPct}%`, `${a.inListPct}%`, `${a.okWhenInListPct}%`]) },
          { type: 'p', text: `Look at the fourth column. Any noun may be answered, but the hidden word always comes from the list, and yet **${offShare}% of first answers were words not on the list**. Such an answer cannot be right, so it gives up the 6 points from the start and only buys that word's number. People who answered with a listed word were right ${G.stageAcc[0].okWhenInListPct}% of the time at stage 1.` },
        ],
      },
      {
        id: 'explore',
        title: 'Explore or exploit?',
        blocks: [
          { type: 'p', text: 'Explore–exploit is an old problem in reinforcement learning and decision theory. In front of several slot machines, do you keep pulling the one that has paid best so far (exploit) or try another to learn about it (explore)? The answer: explore only when many chances remain and the information is worth a lot. In Hidden Word an off-list answer is pure exploration, while a listed answer exploits and explores at once, because a miss still shows its number.' },
          { type: 'table', caption: 'Outcomes by the kind of first answer', head: ['First answer', 'Turns', 'Mean points', 'Solved in the end', 'Solved at stage 2–3 after missing stage 1'], rows: [
            ['Listed word', n(ft.inList.n), `${ft.inList.meanPoints}`, `${ft.inList.solvedPct}%`, `${ft.inList.laterOkPct}%`],
            ['Word off the list', n(ft.offList.n), `${ft.offList.meanPoints}`, `${ft.offList.solvedPct}%`, `${ft.offList.laterOkPct}%`],
          ] },
          { type: 'p', text: `Turns opened off the list averaged ${ft.offList.meanPoints} points; turns opened with a listed word, ${ft.inList.meanPoints}. The last column matters more. If giving up stage 1 to explore made the rest easier, the off-list openers would do better at stages 2–3. They do **worse: ${ft.offList.laterOkPct}% against ${ft.inList.laterOkPct}%**. A listed miss shows its number just the same, so pure exploration threw away a 6-point chance for nothing. (Some of these players surely did not know the list. The lesson holds either way: know the list and answer from it.)` },
          { type: 'h3', text: 'After a high miss, stay' },
          { type: 'p', text: `When a listed answer misses, its number says fairly well whether it was in the right group: misses inside the hidden word's group averaged ${G.misses.sameGroup.meanScore}, misses in other groups ${G.misses.otherGroup.meanScore}. So the best next move is "high number: another word in that group; low number: another group". How closely do people follow it?` },
          { type: 'figure', node: calChart('en'), caption: `Yellow = the miss really was in the right group; blue = the next answer stayed in that group. Misses at 90+ were in the right group ${cal('90+').sameGroupPct}% of the time, but only ${cal('90+').stayPct}% of players stayed.` },
          { type: 'p', text: `At low numbers behaviour matches the truth: misses under 70 were in the right group only ${cal('<70').sameGroupPct}% of the time, and ${cal('<70').stayPct}% stayed. At 90+ the two part ways: **${cal('90+').sameGroupPct}% were in the right group, yet ${cal('90+').stayPct}% stayed**. After a true near miss only ${nearStay}% stayed, so one in four walked away from the group holding the answer. Those who left were right ${nm['near-jump'].okPct}% of the time at the next stage; those who stayed, ${nm['near-stay'].okPct}%.` },
          { type: 'p', text: 'Psychology experiments show the same thing again and again: people treat "close but wrong" as failure and change course sharply. In Hidden Word, a miss in the 90s is not a failure but the most valuable clue on the board. It means you found the group.' },
        ],
      },
      {
        id: 'lessons',
        title: 'Using it in a game',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**Set in one shot.** One 95+ hint held Mora to ${one}%; five hints let it reach ${hintRate(5)}%. If you are unsure, a low-numbered hint is safer than a 70–84 one.`,
            '**Have pooling hints ready.** Group names and short words with several meanings, which score near 95 for many candidates, are the best shields.',
            `**Guess from the list.** Opening off the list averaged ${ft.offList.meanPoints} points a turn, opening with a listed word ${ft.inList.meanPoints}. A miss shows its number either way.`,
            '**After a miss in the 90s, stay in that group.** It means you found the group; jumping out all but guarantees a miss.',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'list', items: [
            '**Period**: 26 November 2026 00:00 to 6 December 2026 00:00 (KST). Hidden Word basic and Plus **AI (Mora) matches** only; friend rooms left out.',
            `**Rows**: ${n(D.range.hints)} hints and ${n(D.range.answers)} answers; ${n(S.stages)} stages set by people (${n(S.matches)} matches), ${n(G.turns)} guessing turns by people.`,
            '**Source**: the play-log tables (hw_log_hints, hw_log_answers). They hold no account id, nickname or IP, and the match id is a keyed hash, so no game can be tied to a player. Groups come from the word list (hw_targets).',
            '**Definitions**: a "listed word" is one on the list hidden words are drawn from (60 basic, 186 Plus). "Staying" means the answer after a listed miss is in the same group as that miss. Points are counted at round-1 values (6, 3, 1).',
            '**No hidden word is printed.** The hint words in the table were used for at least ten different hidden words and are not themselves listed words.',
            '**Rerun**: `node scripts/game-theory/hidden-word-search.ts --ts src/content/game-theory/data/hidden-word-search.ts` (read-only database connection, aggregates only).',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Claude E. Shannon, "A Mathematical Theory of Communication", Bell System Technical Journal 27, 1948' },
      { title: 'Michael Spence, "Job Market Signaling", Quarterly Journal of Economics 87(3), 1973 (separating and pooling equilibria)' },
      { title: 'J. C. Gittins, "Bandit Processes and Dynamic Allocation Indices", Journal of the Royal Statistical Society B 41(2), 1979' },
      { title: 'Richard S. Sutton, Andrew G. Barto, Reinforcement Learning: An Introduction (2nd ed.), MIT Press, 2018 — ch. 2, multi-armed bandits', url: 'http://incompleteideas.net/book/the-book-2nd.html' },
      { title: 'Robert C. Wilson et al., "Humans use directed and random exploration to solve the explore–exploit dilemma", Journal of Experimental Psychology: General 143(6), 2014' },
      { title: 'PUZZLTHINK Hidden Word guide (rules, points, Mora’s hint pattern)', url: 'https://puzzlthink.com/en/hidden-word/guide' },
    ],
  },
};

export default article;
