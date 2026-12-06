import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { HWL_SURVIVAL as D } from '../data/hidden-word-liar-survival';

// Every number in the text comes from the generated data file (scripts/game-theory/hidden-word-liar-survival.ts).
const n = (x: number) => x.toLocaleString('en-US');
const A = D.all, R = A.reasons;
const pc = (a: number, b: number) => Math.round((1000 * a) / b) / 10;
const P = (k: string) => D.byPlayers.find((p) => p.players === k)!;
const lift = (k: string) => Math.round((P(k).caughtPct / P(k).randomCatchPct) * 10) / 10;
const E = D.experience;
const label = (k: string, loc: 'ko' | 'en') => (loc === 'ko' ? (k === '7+' ? '7~10명' : `${k}명`) : (k === '7+' ? '7–10' : k));
const ORDER = ['4', '5', '6', '7+'];

const catchChart = (loc: 'ko' | 'en') => (
  <GTBarChart
    label={loc === 'ko' ? '인원별 라이어 검거율과 무작위로 지목했을 때의 검거율' : 'Liar caught, by table size, against picking at random'}
    categories={ORDER.map((k) => label(k, loc))}
    series={[
      { name: loc === 'ko' ? '실제 검거율' : 'caught', values: ORDER.map((k) => P(k).caughtPct) },
      { name: loc === 'ko' ? '무작위 지목' : 'random pick', values: ORDER.map((k) => P(k).randomCatchPct) },
    ]}
    max={100}
    xLabel={loc === 'ko' ? '참가 인원' : 'players'}
  />
);
const winChart = (loc: 'ko' | 'en') => (
  <GTBarChart
    label={loc === 'ko' ? '인원별 라이어 승률 (95% 구간)' : 'Liar win rate by table size (95% interval)'}
    categories={ORDER.map((k) => label(k, loc))}
    series={[{ name: loc === 'ko' ? '라이어 승률' : 'liar wins', values: ORDER.map((k) => P(k).liarWinPct), ci: ORDER.map((k) => P(k).liarWinCI ) }]}
    max={80}
    xLabel={loc === 'ko' ? '참가 인원' : 'players'}
  />
);

const article: GTArticle = {
  slug: 'hidden-word-liar-survival',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['hiddenWordLiar', 'hiddenWord'],
  related: ['signaling-cheap-talk', 'voting-coalitions', 'bluffing', 'hidden-word-search'],
  ko: {
    meta: {
      title: '히든 워드: 라이어, 라이어는 얼마나 살아남나 — 실제 판 820개로 본 신호와 투표 | PUZZLTHINK 게임 이론',
      description: `히든 워드: 라이어의 실제 판 ${n(A.n)}개를 셌어요. 라이어 승률 ${A.liarWinPct}%, 무작위로 지목할 때보다 3~4배 잘 잡히는 이유, 인원이 늘수록 라이어가 유리해지는 구조, 승점표로 본 역할의 공정성까지 값싼 말·신호·투표 이론으로 풀었어요.`,
      keywords: ['라이어 게임 승률', '히든 워드 라이어', '라이어 게임 전략', '라이어 게임 공략', '값싼 말 게임이론', '배심원 정리'],
    },
    title: '히든 워드: 라이어 — 라이어는 얼마나 살아남나',
    lead: `${n(A.n)}판 중 라이어가 이긴 판은 ${A.liarWinPct}%. 그 숫자가 인원, 말, 투표와 어떻게 얽히는지.`,
    intro: [
      '라이어 게임은 모두가 같은 단어를 알고, 한 사람만 모르는 상태에서 시작해요. 시민은 "나는 단어를 안다"는 걸 보여 주고 싶지만, 너무 분명하게 보여 주면 라이어도 단어를 알게 돼요. 라이어는 단어를 모르면서 아는 척해야 해요. 게임 이론으로 보면 이건 **[신호와 값싼 말](/game-theory/signaling-cheap-talk)**의 게임이고, 마지막에는 여럿이 한 사람을 고르는 **[투표](/game-theory/voting-coalitions)**의 게임이 돼요.',
      `PUZZLTHINK의 「히든 워드: 라이어」는 여기에 숫자를 하나 더했어요. 모든 단서 옆에 시민 제시어와의 유사도가 떠요. 이 글은 실제로 끝까지 진행된 ${n(A.n)}판의 결과를 세어서, 라이어가 얼마나, 어떻게 살아남는지를 정리했어요.`,
    ],
    summary: `라이어 승률 ${A.liarWinPct}%. 4명 판 ${P('4').liarWinPct}%에서 7명 이상 ${P('7+').liarWinPct}%로, 인원이 늘수록 라이어가 유리해요.`,
    sections: [
      {
        id: 'rules',
        title: '규칙과 다섯 가지 결말',
        blocks: [
          { type: 'p', text: '4~10명이 하고, 라이어 한 명은 제시어를 받지 못해요(자기가 라이어인 건 알아요). 정해진 순서대로 한 명씩 명사 하나를 말하고, 단어마다 시민 제시어와의 유사도(0~100)가 공개돼요. 85 이상인 단서는 숫자가 가려져요(🔥). 한 바퀴가 끝날 때마다 "지목하자 / 한 바퀴 더"를 다수결로 정하고, 마지막 바퀴 뒤에는 반드시 투표해요. 가장 많이 뽑힌 사람이 변론한 뒤 나머지가 검거할지, 다시 투표할지 정해요.' },
          { type: 'p', text: '한 판은 다섯 가지 중 하나로 끝나요. 이 다섯 칸이 이 글의 기본 표예요.' },
          { type: 'table', caption: `보상이 나간 판 ${n(A.n)}개의 결말`, head: ['결말', '판 수', '비율', '승자'], rows: [
            ['라이어 검거, 정답 맞히기 실패', n(R.missed), `${pc(R.missed, A.n)}%`, '시민'],
            ['라이어 검거, 정답 맞힘(역전)', n(R.guessed), `${pc(R.guessed, A.n)}%`, '라이어'],
            ['시민을 잘못 검거', n(R.wrong), `${pc(R.wrong, A.n)}%`, '라이어'],
            ['결선 동점 두 번', n(R.tie), `${pc(R.tie, A.n)}%`, '라이어'],
            ['지목한 사람을 풀어 줌', n(R.released), `${pc(R.released, A.n)}%`, '라이어'],
          ] },
          { type: 'p', text: `라이어가 이긴 판은 ${n(A.liarWins)}개, **${A.liarWinPct}%**(95% 구간 ${A.liarWinCI[0]}~${A.liarWinCI[1]}%)예요. 라이어가 지목돼 검거된 판은 ${A.caughtPct}%이고, 검거된 라이어가 마지막 한 번의 기회로 시민 제시어를 맞힌 비율은 ${A.guessWhenCaughtPct}%예요. 라이어가 이기는 길은 크게 둘이에요. 아예 안 잡히거나(${pc(R.wrong + R.tie + R.released, A.n)}%), 잡혀도 단어를 맞히거나(${pc(R.guessed, A.n)}%).` },
        ],
      },
      {
        id: 'information',
        title: '테이블은 얼마나 잘 아는가: 무작위와 비교',
        blocks: [
          { type: 'p', text: `라이어를 잡는 능력을 재는 가장 단순한 기준은 "아무 정보 없이 한 명을 고르면 얼마나 맞을까"예요. n명 중 한 명을 무작위로 고르면 라이어일 확률은 1/n이에요. 실제 검거율을 이 기준과 나란히 놓으면 단서와 숫자가 얼마나 많은 정보를 주는지 보여요.` },
          { type: 'figure', node: catchChart('ko'), caption: `4명 판은 무작위 ${P('4').randomCatchPct}% 대비 실제 ${P('4').caughtPct}%, 7~10명 판은 ${P('7+').randomCatchPct}% 대비 ${P('7+').caughtPct}%. 인원이 늘면 검거율은 떨어지지만, 무작위보다 몇 배 잘 잡는지는 오히려 커져요.` },
          { type: 'table', caption: '인원별 결과', head: ['인원', '판 수', '라이어 승률', '검거율', '무작위 지목', '무작위 대비', '검거 후 정답률'], rows: ORDER.map((k) => [label(k, 'ko'), n(P(k).n), `${P(k).liarWinPct}%`, `${P(k).caughtPct}%`, `${P(k).randomCatchPct}%`, `${lift(k)}배`, `${P(k).guessWhenCaughtPct}%`]) },
          { type: 'p', text: `숫자를 읽는 방법은 두 가지예요. 절대 검거율은 4명 ${P('4').caughtPct}%에서 7명 이상 ${P('7+').caughtPct}%로 떨어져요. 용의자가 늘었으니 당연해요. 그런데 무작위 대비로 보면 ${lift('4')}배에서 ${lift('7+')}배로 **올라가요**. 사람이 많을수록 단서도 많아지고, 라이어 한 명의 어색한 단어가 더 많은 시민 단어와 비교되기 때문이에요.` },
          { type: 'p', text: '이건 정치학의 **콩도르세 배심원 정리**와 닮았어요. 각자 조금씩만 옳은 판단을 하더라도, 판단이 서로 독립이면 다수결은 사람이 늘수록 정답에 가까워진다는 정리예요. 다만 라이어 게임에서는 사람이 늘수록 용의자도 함께 늘어서, 두 효과가 맞서요. 데이터로 보면 용의자가 느는 효과가 조금 더 커서, 인원이 많을수록 라이어 승률이 올라가요.' },
          { type: 'figure', node: winChart('ko'), caption: `세로줄은 95% 구간이에요. 4명 판(${P('4').liarWinCI[0]}~${P('4').liarWinCI[1]}%)과 7~10명 판(${P('7+').liarWinCI[0]}~${P('7+').liarWinCI[1]}%)의 구간은 조금 겹쳐요. 6명 이상은 판 수가 적어 구간이 넓으니, "인원이 늘수록 라이어가 유리할 가능성이 높다" 정도로 읽어 주세요.` },
        ],
      },
      {
        id: 'cheap-talk',
        title: '단서는 값싼 말인가',
        blocks: [
          { type: 'p', text: '경제학에서 **값싼 말(cheap talk)**은 비용이 들지 않고, 사실인지 확인할 수도 없는 말이에요. 크로퍼드와 소벨은 1982년, 말하는 쪽과 듣는 쪽의 이해가 많이 다를수록 값싼 말이 전할 수 있는 정보가 줄어든다는 걸 보였어요. 이해가 완전히 반대면 아무 정보도 못 전해요.' },
          { type: 'p', text: '라이어 게임의 단서는 특이한 값싼 말이에요. 시민끼리는 이해가 같아서 정보를 주고 싶지만, 같은 단서를 라이어도 들어요. 그래서 시민의 단서는 **"시민에게는 충분히, 라이어에게는 모자라게"**라는 줄타기가 돼요. 히든 워드: 라이어는 여기에 확인 가능한 숫자를 붙였어요. 유사도가 뜨니 단서가 완전히 공짜는 아니에요. 엉뚱한 단어를 말하면 낮은 숫자가 거짓을 드러내니까요. 이 숫자 덕분에 무작위보다 3~4배 잘 잡혀요.' },
          { type: 'p', text: `반대로 시민이 정답을 너무 잘 가리키면, 검거된 라이어가 그 단서들을 모아 단어를 맞혀요. 검거된 라이어의 정답률 ${A.guessWhenCaughtPct}%는 시민들이 흘린 정보의 크기라고 볼 수 있어요. 85 이상 단서의 숫자를 가리는 🔥 규칙은 바로 이 누출을 줄이려는 장치예요. 숫자가 높을수록 신호로서 쓸모가 크지만, 동시에 라이어에게 가장 큰 선물이 되거든요.` },
          { type: 'callout', tone: 'note', title: '라이어가 모를 때와 알 때', text: `초기 버전에서는 라이어가 비슷한 다른 단어를 받고 자기가 라이어인 줄 몰랐어요. 그 방식으로 한 판은 ${D.decoy.n}개뿐인데, 검거된 라이어의 정답률이 ${D.decoy.guessWhenCaughtPct}%로 지금(${D.noDecoy.guessWhenCaughtPct}%)보다 높았어요. 비슷한 단어를 들고 있으면 같은 무리 안에서 고르기 쉬운 셈이에요. 다만 판 수가 적어 확실한 차이라고 말하긴 어려워요.` },
        ],
      },
      {
        id: 'vote',
        title: '투표: 미인 대회의 추론',
        blocks: [
          { type: 'p', text: '케인스는 주식 시장을 "가장 예쁜 얼굴이 아니라, 남들이 가장 예쁘다고 고를 얼굴을 고르는 미인 대회"에 비유했어요. 라이어 게임의 투표도 비슷한 면이 있어요. 다수결이라서 내 한 표는 다른 사람들의 표와 모일 때만 의미가 있어요. 그래서 "누가 라이어일까" 못지않게 "다들 누구를 찍을까"를 생각하게 되고, 먼저 의심을 받은 사람에게 표가 몰리는 쏠림이 생기기 쉬워요.' },
          { type: 'p', text: `잘못된 검거로 끝난 판이 ${pc(R.wrong, A.n)}%라는 건, 네 판에 한 판 꼴로 테이블이 함께 틀린다는 뜻이에요. 쏠림이 정답 쪽으로 일어나면 빨리 잡고, 엉뚱한 쪽으로 일어나면 함께 틀려요. 인원별로 보면 잘못된 검거의 비율이 4명 ${pc(P('4').reasons.wrong, P('4').n)}%, 6명 ${pc(P('6').reasons.wrong, P('6').n)}%, 7명 이상 ${pc(P('7+').reasons.wrong, P('7+').n)}%로 커져요.` },
          { type: 'callout', tone: 'warn', title: '이 글에서 세지 못한 것', text: '말한 순서가 지목에 영향을 주는지, 표가 실제로 어떻게 쏠리는지, 라이어의 단서 숫자가 시민보다 얼마나 낮은지는 셀 수 없었어요. 단서와 투표 기록은 방이 닫히고 6시간 뒤 방과 함께 지워지기 때문이에요. 이 글은 판마다 남는 결과(결말, 인원, 방 종류)만 썼어요. 채팅은 처음부터 보지 않았어요.' },
        ],
      },
      {
        id: 'fairness',
        title: '역할은 공정한가: 승점표로 계산하기',
        blocks: [
          { type: 'p', text: '공개방 랭킹은 라이어로 이기면 +3, 라이어로 지면 −1, 시민으로 이기면 +1, 시민으로 지면 0점이에요. 라이어 승률을 w라고 하면 라이어 한 판의 기대 승점은 3w − (1 − w) = 4w − 1, 시민은 1 − w예요. 둘이 같아지는 건 **w = 0.4**일 때예요. 라이어 승률이 40%면 어느 역할을 받아도 기대 승점이 같아요.' },
          { type: 'p', text: `실제 승률 ${A.liarWinPct}%를 넣으면 라이어 ${D.points.liarEV}점, 시민 ${D.points.citizenEV}점이에요. 라이어 자리가 조금 유리해요. 인원별로 보면 4명 판(${P('4').liarWinPct}%)은 거의 정확히 공정하고, 인원이 많을수록 라이어 쪽으로 기울어요. 다만 시민은 판마다 여러 명이고 라이어는 한 명이라, 한 사람이 라이어를 맡는 판은 n판에 한 번꼴이에요. 오래 하면 둘의 차이는 많이 희석돼요.` },
          { type: 'table', caption: '라이어 경험별 결과 (그 계정이 라이어였던 몇 번째 판인지, 로그인한 라이어만)', head: ['라이어로서', '판 수', '라이어 승률', '95% 구간', '검거 후 정답률'], rows: E.map((e) => [e.to === null ? `${e.from}번째 이후` : e.from === e.to ? `${e.from}번째` : `${e.from}~${e.to}번째`, n(e.n), `${e.liarWinPct}%`, `${e.liarWinCI[0]}~${e.liarWinCI[1]}%`, `${e.guessWhenCaughtPct}%`]) },
          { type: 'p', text: `라이어 경험이 쌓이면 잘하게 될까요? 데이터로는 그렇지 않아요. 첫 라이어 판 ${E[0].liarWinPct}%, 10번째 이후 ${E[3].liarWinPct}%로 구간이 모두 겹쳐요. 같은 사람들이 시민으로도 경험을 쌓으니, 라이어가 배우는 만큼 시민도 배운다고 볼 수 있어요. 게임 이론에서 말하는 "서로의 전략에 대한 최선의 대응"이 모두에게 동시에 일어나는 모습이에요.` },
        ],
      },
      {
        id: 'lessons',
        title: '게임에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**시민: 숫자로 증명하되, 단어는 흐리게.** 테이블은 무작위보다 3~4배 잘 잡아요. 시민이 할 일은 "내가 안다"는 걸 숫자로 보여 주는 것이지, 정답을 가리키는 게 아니에요.',
            `**시민: 🔥를 아끼기.** 검거된 라이어의 ${A.guessWhenCaughtPct}%가 정답을 맞혀요. 그 정보는 대부분 시민이 준 거예요.`,
            '**라이어: 큰 테이블이 기회.** 인원이 많을수록 승률이 올라가요. 투표의 쏠림이 엉뚱한 쪽으로 가도록, 섣부른 의심에 조용히 한 표를 보태는 것도 방법이에요.',
            '**라이어: 잡혀도 끝이 아니에요.** 라이어 승리의 약 3분의 1은 검거된 뒤 정답을 맞힌 역전이에요. 판 내내 높은 숫자 단서를 모아 두세요.',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'list', items: [
            '**기간**: 2026년 11월 28일(게임 공개) ~ 12월 6일 0시(한국 시간).',
            `**행 수**: 끝난 판 기록 ${n(D.allRows)}개 중 무효(void) ${D.voids}개를 빼면 ${n(D.finished)}개, 그중 **보상이 나간 판 ${n(D.valid)}개**를 썼어요. 보상 조건은 로그인 회원 4명 이상, 절반 이상이 단서를 말한 판이에요. 보상이 안 나간 ${n(D.invalid.n)}판은 연습 판이 많아 따로 뒀어요(라이어 승률 ${D.invalid.liarWinPct}%).`,
            '**출처**: 판마다 하나씩 남는 결과 기록(hwl_results)만 썼어요. 단서·투표 기록은 방과 함께 지워져 남아 있지 않고, 채팅은 읽지 않았어요.',
            '**라이어 경험**: 같은 계정이 라이어였던 판을 시간 순서로 센 번호예요. 계정은 쿼리 안에서 순서를 세는 데만 쓰였고 밖으로 나오지 않았어요.',
            '**구간**: 비율의 95% 구간은 윌슨 방법으로 계산했어요. 판 수가 적은 칸(6명 이상, 초기 버전)은 구간이 넓으니 조심해서 읽어 주세요.',
            '**다시 세기**: `node scripts/game-theory/hidden-word-liar-survival.ts --ts src/content/game-theory/data/hidden-word-liar-survival.ts` (읽기 전용, 집계만 출력).',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Vincent P. Crawford, Joel Sobel, "Strategic Information Transmission", Econometrica 50(6), 1982' },
      { title: 'David Austen-Smith, Jeffrey S. Banks, "Information Aggregation, Rationality, and the Condorcet Jury Theorem", American Political Science Review 90(1), 1996' },
      { title: 'John Maynard Keynes, The General Theory of Employment, Interest and Money, 1936 — 12장 (미인 대회 비유)' },
      { title: 'Rosemarie Nagel, "Unraveling in Guessing Games: An Experimental Study", American Economic Review 85(5), 1995' },
      { title: 'Abhijit V. Banerjee, "A Simple Model of Herd Behavior", Quarterly Journal of Economics 107(3), 1992' },
      { title: 'PUZZLTHINK 히든 워드: 라이어 공략 (규칙·보상·랭킹 승점)', url: 'https://puzzlthink.com/ko/hidden-word-liar/guide' },
    ],
  },
  en: {
    meta: {
      title: 'Hidden Word: Liar — how long does the liar survive? 820 real games of signals and votes | PUZZLTHINK game theory',
      description: `We counted ${n(A.n)} real games of Hidden Word: Liar. The liar wins ${A.liarWinPct}%; tables catch the liar three to four times more often than chance; bigger tables favour the liar; and the ranking points make the roles almost fair — through cheap talk, signalling and voting theory.`,
      keywords: ['liar game win rate', 'Hidden Word Liar', 'liar game strategy', 'cheap talk game theory', 'Condorcet jury theorem', 'social deduction game data'],
    },
    title: 'Hidden Word: Liar — how long does the liar survive?',
    lead: `Out of ${n(A.n)} games the liar won ${A.liarWinPct}%. How that number ties in with table size, words and votes.`,
    intro: [
      'The liar game starts with everyone knowing a word except one person. Citizens want to show they know it, but showing it too clearly hands it to the liar; the liar has to pass for someone who knows. In game-theory terms it is a game of **[signals and cheap talk](/game-theory/signaling-cheap-talk)**, and in the end a game of **[voting](/game-theory/voting-coalitions)**, where many people pick one.',
      `PUZZLTHINK’s Hidden Word: Liar adds a number: every clue shows its closeness to the citizens’ word. We counted the results of ${n(A.n)} games played to the end to see how often, and how, the liar survives.`,
    ],
    summary: `The liar wins ${A.liarWinPct}%: ${P('4').liarWinPct}% at four players, ${P('7+').liarWinPct}% at seven or more. Bigger tables favour the liar.`,
    sections: [
      {
        id: 'rules',
        title: 'The rules and five endings',
        blocks: [
          { type: 'p', text: 'Four to ten play; one liar gets no word (and knows it). In a set order each says one noun, shown with its closeness (0–100) to the citizens’ word; clues at 85+ have their number hidden (🔥). After each lap the table votes "accuse now / one more lap", and after the last lap it must vote. The most-voted player defends, then the rest choose to arrest or to vote again.' },
          { type: 'p', text: 'A game ends in one of five ways. These five rows are the basic table of this article.' },
          { type: 'table', caption: `How ${n(A.n)} rewarded games ended`, head: ['Ending', 'Games', 'Share', 'Winner'], rows: [
            ['Liar arrested, wrong guess', n(R.missed), `${pc(R.missed, A.n)}%`, 'Citizens'],
            ['Liar arrested, guessed the word', n(R.guessed), `${pc(R.guessed, A.n)}%`, 'Liar'],
            ['A citizen arrested', n(R.wrong), `${pc(R.wrong, A.n)}%`, 'Liar'],
            ['Run-off tied twice', n(R.tie), `${pc(R.tie, A.n)}%`, 'Liar'],
            ['Accused player released', n(R.released), `${pc(R.released, A.n)}%`, 'Liar'],
          ] },
          { type: 'p', text: `The liar won ${n(A.liarWins)} games, **${A.liarWinPct}%** (95% interval ${A.liarWinCI[0]}–${A.liarWinCI[1]}%). The liar was arrested in ${A.caughtPct}% of games, and an arrested liar named the citizens’ word with the last chance ${A.guessWhenCaughtPct}% of the time. So the liar wins in two ways: by never being caught (${pc(R.wrong + R.tie + R.released, A.n)}%), or by being caught and naming the word anyway (${pc(R.guessed, A.n)}%).` },
        ],
      },
      {
        id: 'information',
        title: 'How much does the table know? Against chance',
        blocks: [
          { type: 'p', text: 'The simplest yardstick for catching the liar is "how often would you be right picking one person with no information?" With n players a random pick finds the liar 1/n of the time. Setting the real catch rate beside it shows how much the clues and numbers tell.' },
          { type: 'figure', node: catchChart('en'), caption: `At four players: ${P('4').randomCatchPct}% by chance against ${P('4').caughtPct}% for real; at seven to ten, ${P('7+').randomCatchPct}% against ${P('7+').caughtPct}%. The catch rate falls with size, but how many times better than chance it is grows.` },
          { type: 'table', caption: 'Results by table size', head: ['Players', 'Games', 'Liar wins', 'Caught', 'Random pick', 'vs chance', 'Guess right after arrest'], rows: ORDER.map((k) => [label(k, 'en'), n(P(k).n), `${P(k).liarWinPct}%`, `${P(k).caughtPct}%`, `${P(k).randomCatchPct}%`, `×${lift(k)}`, `${P(k).guessWhenCaughtPct}%`]) },
          { type: 'p', text: `There are two ways to read this. The plain catch rate falls from ${P('4').caughtPct}% at four players to ${P('7+').caughtPct}% at seven or more, naturally, with more suspects. Measured against chance, though, it **rises** from ×${lift('4')} to ×${lift('7+')}: more players means more clues, and the liar’s one awkward word is compared with more citizens’ words.` },
          { type: 'p', text: 'This echoes the **Condorcet jury theorem** from political science: if each voter is only somewhat more likely to be right than wrong, and their judgements are independent, majority voting gets closer to the truth as voters are added. In the liar game the suspects grow with the voters, so the two effects pull against each other. In the data the growth in suspects wins slightly, and the liar’s win rate rises with table size.' },
          { type: 'figure', node: winChart('en'), caption: `The whiskers are 95% intervals. Four players (${P('4').liarWinCI[0]}–${P('4').liarWinCI[1]}%) and seven to ten (${P('7+').liarWinCI[0]}–${P('7+').liarWinCI[1]}%) overlap a little. Tables of six or more are few and their intervals wide, so read it as "bigger tables probably favour the liar".` },
        ],
      },
      {
        id: 'cheap-talk',
        title: 'Are clues cheap talk?',
        blocks: [
          { type: 'p', text: 'In economics **cheap talk** is speech that costs nothing and cannot be verified. Crawford and Sobel showed in 1982 that the further apart the speaker’s and listener’s interests, the less information cheap talk can carry; with opposed interests it carries none.' },
          { type: 'p', text: 'Liar-game clues are an odd kind of cheap talk. Citizens share an interest and want to inform one another, but the liar hears every clue too. So a citizen’s clue walks a line: **enough for citizens, not enough for the liar**. Hidden Word: Liar attaches a verifiable number. Because the closeness is shown, a clue is not quite free: a wild word gets a low number that gives the lie away. That number is why tables catch the liar three to four times more often than chance.' },
          { type: 'p', text: `On the other hand, when citizens point at the word too clearly, an arrested liar pieces it together. The ${A.guessWhenCaughtPct}% of arrested liars who name the word measures how much the citizens leaked. The 🔥 rule, hiding numbers of 85 and above, exists to cut that leak: the higher the number, the more useful it is as a signal and the bigger the gift to the liar.` },
          { type: 'callout', tone: 'note', title: 'When the liar did not know', text: `In an early version the liar got a similar word and did not know they were the liar. Only ${D.decoy.n} games were played that way, and arrested liars named the word ${D.decoy.guessWhenCaughtPct}% of the time, more than now (${D.noDecoy.guessWhenCaughtPct}%). Holding a look-alike word makes it easier to pick within the group. With so few games, though, the difference is not firm.` },
        ],
      },
      {
        id: 'vote',
        title: 'The vote: beauty-contest reasoning',
        blocks: [
          { type: 'p', text: 'Keynes compared the stock market to a beauty contest where you pick not the prettiest face but the one others will pick. Voting in the liar game has the same flavour. It is a majority vote, so your vote counts only together with others’. You end up thinking about "whom will everyone pick" as much as "who is the liar", and votes tend to pile onto whoever drew suspicion first.' },
          { type: 'p', text: `Games ending with a citizen arrested make up ${pc(R.wrong, A.n)}%: about one game in four, the table is wrong together. A pile-up toward the truth catches the liar fast; a pile-up the other way makes everyone wrong at once. By table size, wrong arrests grow from ${pc(P('4').reasons.wrong, P('4').n)}% at four players to ${pc(P('6').reasons.wrong, P('6').n)}% at six and ${pc(P('7+').reasons.wrong, P('7+').n)}% at seven or more.` },
          { type: 'callout', tone: 'warn', title: 'What we could not count', text: 'Whether speaking order affects who is accused, how votes actually pile up, and how much lower the liar’s clue numbers are than citizens’ could not be measured: clue and vote records are deleted with the room six hours after it closes. This article uses only what each game leaves behind (ending, table size, room kind). The chat was never read.' },
        ],
      },
      {
        id: 'fairness',
        title: 'Are the roles fair? Doing the sums',
        blocks: [
          { type: 'p', text: 'The open-room ranking gives +3 for a liar win, −1 for a liar loss, +1 for a citizen win and 0 for a citizen loss. With liar win rate w, a liar expects 3w − (1 − w) = 4w − 1 points a game and a citizen 1 − w. They are equal at **w = 0.4**: at a 40% liar win rate either role is worth the same.' },
          { type: 'p', text: `At the real ${A.liarWinPct}%, a liar expects ${D.points.liarEV} and a citizen ${D.points.citizenEV}: the liar’s seat is slightly better. Four-player games (${P('4').liarWinPct}%) are almost exactly fair, and larger tables tilt toward the liar. Still, each game has one liar and several citizens, so a given person is the liar only about one game in n; over many games the gap mostly washes out.` },
          { type: 'table', caption: 'By the liar’s experience (the how-many-th game this account played as liar; signed-in liars only)', head: ['As liar', 'Games', 'Liar wins', '95% interval', 'Guess right after arrest'], rows: E.map((e) => [e.to === null ? `${e.from}th on` : e.from === e.to ? `${e.from}st` : `${e.from}–${e.to}`, n(e.n), `${e.liarWinPct}%`, `${e.liarWinCI[0]}–${e.liarWinCI[1]}%`, `${e.guessWhenCaughtPct}%`]) },
          { type: 'p', text: `Do liars improve with practice? Not in this data: ${E[0].liarWinPct}% in a first liar game, ${E[3].liarWinPct}% from the tenth on, all intervals overlapping. The same people gain experience as citizens too, so as liars learn, citizens learn — each side’s best response to the other moving at the same time.` },
        ],
      },
      {
        id: 'lessons',
        title: 'Using it in a game',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Citizens: prove it with the number, blur the word.** Tables catch the liar three to four times better than chance. Your job is to show with the number that you know, not to point at the answer.',
            `**Citizens: save the 🔥.** ${A.guessWhenCaughtPct}% of arrested liars name the word, mostly from what citizens gave away.`,
            '**Liar: big tables are your chance.** The win rate rises with table size. Quietly adding a vote to an early, wrong suspicion is one way to steer the pile-up.',
            '**Liar: arrest is not the end.** About a third of liar wins are comebacks after arrest. Collect the high-number clues all game.',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'list', items: [
            '**Period**: 28 November 2026 (launch) to 6 December 2026 00:00 (KST).',
            `**Rows**: of ${n(D.allRows)} finished-game records, ${D.voids} void ones leave ${n(D.finished)}, of which we used the **${n(D.valid)} rewarded games** (four or more signed-in members, clues from at least half the seats). The ${n(D.invalid.n)} unrewarded games, many of them practice, are kept apart (liar wins ${D.invalid.liarWinPct}%).`,
            '**Source**: only the one-row-per-game result table (hwl_results). Clue and vote records are deleted with their room; the chat was not read.',
            '**Liar experience**: games in which the same account was the liar, numbered in time order. The account was used only inside the query to count; it never left it.',
            '**Intervals**: 95% intervals for rates are Wilson intervals. Cells with few games (six or more players, the early version) have wide intervals; read them with care.',
            '**Rerun**: `node scripts/game-theory/hidden-word-liar-survival.ts --ts src/content/game-theory/data/hidden-word-liar-survival.ts` (read-only, aggregates only).',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Vincent P. Crawford, Joel Sobel, "Strategic Information Transmission", Econometrica 50(6), 1982' },
      { title: 'David Austen-Smith, Jeffrey S. Banks, "Information Aggregation, Rationality, and the Condorcet Jury Theorem", American Political Science Review 90(1), 1996' },
      { title: 'John Maynard Keynes, The General Theory of Employment, Interest and Money, 1936 — ch. 12 (the beauty contest)' },
      { title: 'Rosemarie Nagel, "Unraveling in Guessing Games: An Experimental Study", American Economic Review 85(5), 1995' },
      { title: 'Abhijit V. Banerjee, "A Simple Model of Herd Behavior", Quarterly Journal of Economics 107(3), 1992' },
      { title: 'PUZZLTHINK Hidden Word: Liar guide (rules, rewards, ranking points)', url: 'https://puzzlthink.com/en/hidden-word-liar/guide' },
    ],
  },
};

export default article;
