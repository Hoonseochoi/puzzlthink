// 개발 이야기 #4: how the 매우 어려움 (hell) AIs were built and measured. Numbers: PR #421 (컬러 링크 arena, proxy, think
// time), commits 230c126 / eb8f15e / 44f49a9 (hell vs hard self-play), game_results aggregates (people's win rates,
// read-only, 2026-12-03), random-play branching counts (src/lib/janggi.ts, russianJanggi.ts). No exploitable detail:
// no weakness, tell or winning line of any AI beyond what each game already shows.
import type { DevlogArticle } from './types';
import { EloCalculator, TreeCalculator } from '@/components/devlog/AiMathToys';
import { Bars, Formula } from '@/components/devlog/figures';

const AB = <>N<sub>minimax</sub> = b<sup>d</sup> &nbsp;·&nbsp; N<sub>αβ, best</sub> ≈ b<sup>⌈d/2⌉</sup> + b<sup>⌊d/2⌋</sup> − 1</>;
const ELO = <>P(A가 이김) = 1 / (1 + 10<sup>−ΔElo/400</sup>)</>;
const ELO_EN = <>P(A wins) = 1 / (1 + 10<sup>−ΔElo/400</sup>)</>;
const WILSON = <>p̂ ± 1.96 √(p̂(1−p̂)/n) &nbsp;(Wilson 보정)</>;
const WILSON_EN = <>p̂ ± 1.96 √(p̂(1−p̂)/n) &nbsp;(Wilson-adjusted)</>;
const EXPECTI = <>V(우연) = Σ<sub>i</sub> p<sub>i</sub> · V(결과<sub>i</sub>) &nbsp;·&nbsp; V(내 차례) = max V &nbsp;·&nbsp; V(상대 차례) = min V</>;
const EXPECTI_EN = <>V(chance) = Σ<sub>i</sub> p<sub>i</sub> · V(outcome<sub>i</sub>) &nbsp;·&nbsp; V(my turn) = max V &nbsp;·&nbsp; V(their turn) = min V</>;

// People's win rate against each 매우 어려움 AI (game_results, mode ai, level hell; 1:1 for 벽바둑), 11/24–12/02.
const HELL_HUMAN: [string, string, number][] = [
  ['십이장기', '12 Janggi', 1.0],
  ['벽바둑 II', 'Wall Go II', 7.4],
  ['벽바둑', 'Wall Go', 9.9],
  ['컬러 링크', 'Color Link', 10.7],
  ['러시아장기 (지금은 헬모드에서 빠짐)', 'Russian Janggi (since retired)', 17.4],
  ['블라인드 오목', 'Blind Gomoku', 24.4],
];
const hellBars = (loc: 0 | 1) => HELL_HUMAN.map((r) => ({ label: r[loc], value: r[2] }));

const article: DevlogArticle = {
  slug: 'making-hell-ai',
  category: 'making',
  games: ['colorLinkDuel', 'janggi', 'wallgo', 'blindGomoku', 'indianPoker', 'hitStay'],
  play: ['janggi', 'russianJanggi', 'wallgo', 'wallgo2', 'colorLinkDuel', 'blindGomoku', 'indianPoker', 'twoSidedPoker', 'pointOmok', 'hitStay', 'cardJanggi', 'sniperHoldem', 'hiddenWordLiar'],
  published: '2026-12-03',
  updated: '2026-12-03',
  ko: {
    meta: {
      title: '강력한 AI 상대를 만드는 법 — 매우 어려움 AI의 탐색, 승률, Elo | 개발 이야기',
      description: '십이장기·벽바둑·컬러 링크의 매우 어려움(헬모드) AI는 어떻게 만들고, 얼마나 센지 어떻게 쟀을까요? 알파베타 탐색과 가지 수, 시간 제한, 평가 함수, AI끼리의 대결과 신뢰구간, 승률을 Elo로 바꾸는 법, 그리고 블러핑과 숨은 정보 게임에서 AI가 아직 약한 이유를 실제 숫자로 정리했어요.',
      keywords: ['게임 AI', '헬모드', '알파베타 탐색', '미니맥스', '몬테카를로', 'Elo 레이팅', '승률 신뢰구간', '보드게임 AI 만들기', '개발 이야기'],
    },
    title: '강력한 AI 상대를 만드는 법',
    lead: '어디까지 읽을 수 있느냐가 강함을 정하고, 몇 판을 두느냐가 그 강함을 믿을 수 있게 해요.',
    intro: [
      'PUZZLTHINK에는 "매우 어려움"(헬모드) AI가 있는 게임이 여섯 개 있었어요. 십이장기 헬모드에서 사람은 2,924판 중 1%를 이겼고, 블라인드 오목에서는 24%를 이겼어요. 같은 "매우 어려움"인데 왜 이렇게 다를까요? 그리고 인디언 포커나 Hit,Stay처럼 블러핑이 있는 게임에는 왜 헬모드가 없을까요?',
      '이 글은 그 AI들을 만든 방법과 잰 방법을 정리한 개발 이야기예요. 탐색의 수학, 승률을 숫자로 믿을 수 있게 만드는 통계, 그리고 AI가 아직 약한 곳까지요. 특정 AI를 이기는 요령이나 약점은 적지 않았어요.',
    ],
    summary: '알파베타 탐색과 가지 수, 시간 제한, AI끼리의 대결과 신뢰구간, 승률과 Elo, 그리고 블러핑 게임에서 AI가 약한 이유. 매우 어려움 AI를 만들고 잰 기록.',
    sections: [
      {
        id: 'search',
        title: '수 읽기: 가지 수와 깊이',
        blocks: [
          { type: 'p', text: '장기나 벽바둑처럼 **모든 정보가 보이고 운이 없는 게임**에서 AI가 하는 일은 하나예요. 내가 둘 수 있는 수를 모두 두어 보고, 상대가 가장 아프게 받는 수를 가정하고, 그다음 내 최선을… 이렇게 나무를 내려가며 읽는 거예요(미니맥스). 문제는 나무의 크기예요. 한 수에 b가지 선택이 있고 d수 앞까지 읽으면 국면이 b^d개예요.' },
          { type: 'figure', wide: true, node: <Formula note="알파베타 가지치기는 '이미 더 나쁜 것이 확실한 가지'를 끝까지 보지 않아요. 좋은 수를 먼저 볼수록 효과가 커지고, 가장 잘 될 때 같은 시간에 거의 두 배 깊이까지 읽어요.">{AB}</Formula> },
          { type: 'p', text: '우리 게임으로 재 보면 이래요. 무작위로 둔 대국에서 한 국면의 합법 수는 **십이장기 평균 7.8개**, **러시아장기 25.2개**였어요. 십이장기 헬 엔진은 1초에 약 250만 국면을 보고, 한 수에 1.5초를 써요. 약 375만 국면이에요. 모든 수를 다 보면 8^7 ≈ 210만이라 7수가 한계지만, 알파베타가 잘 되면 8^(d/2)라 14수 근처까지 가요. 실제로 엔진 기록에 남은 깊이가 **13~19수**였어요. 수학이 예측한 그대로예요(나머지는 같은 국면을 다시 계산하지 않는 표와 수 순서 정렬 덕분이에요).' },
          { type: 'figure', wide: true, node: <TreeCalculator locale="ko" /> },
          { type: 'p', text: '그래서 같은 "매우 어려움"이어도 게임마다 할 수 있는 일이 달라요.' },
          { type: 'list', items: [
            '**십이장기·러시아장기**: 가지가 적어서 정석적인 엔진이 잘 통해요. 반복 심화 PVS(알파베타의 한 형태), 같은 국면 표(Zobrist 해시), 좋은 수 먼저 보기, 잡고 잡히는 수만 더 읽는 정적 탐색까지 넣었어요.',
            '**벽바둑**: 한 턴이 "말 이동 + 벽 세우기"라 가지가 훨씬 많아요. 그래서 깊이마다 평가가 좋은 후보 몇 개만 남기고 읽다가, 다툴 칸이 몇 개 안 남으면 가지치기를 끄고 끝까지 읽어요.',
            '**블라인드 오목**: 15×15 판의 빈칸이 전부 후보라 가지가 200개 가까이 돼요. 이런 판에서는 모든 수를 읽는 대신 "막지 않으면 지는 수"만 따라가는 위협 공간 탐색(VCF·VCT)을 먼저 하고, 그다음 알파베타를 해요.',
            '**컬러 링크**: 한 수가 "돌 여러 개 놓기"이고, 놓은 뒤에도 판이 풀리는지 퍼즐 풀이기로 확인해야 해요. 그래서 풀이기와 탐색을 섞은 구조가 됐어요.',
          ] },
        ],
      },
      {
        id: 'time',
        title: '시간 제한이 실력의 절반이에요',
        blocks: [
          { type: 'p', text: '탐색은 시간을 줄수록 깊어져요. 그래서 엔진은 1수 깊이부터 2수, 3수… 차례로 늘려 가다가(반복 심화) 시간이 끝나면 **마지막으로 다 읽은 깊이의 답**을 둬요. 언제 멈춰도 답이 있는 구조예요. 사람이 기다리는 시간은 1~2.5초 정도로 정했고, 계산은 Web Worker에서 돌려 화면이 멈추지 않게 했어요.' },
          { type: 'p', text: '문제는 **같은 1.5초가 기기마다 다르다**는 거예요. 컬러 링크 헬을 새로 만들 때, 순수 탐색 버전은 빠른 컴퓨터에서 예전 AI를 **37 대 23**으로 이겼는데, 느린 코어에서는 **1 대 5**로 졌어요. 탐색이 시간 안에 충분히 깊이 내려가지 못한 거예요. 그래서 최종 버전은 예전 AI의 빠른 판단을 뼈대로 두고 그 위에 수 읽기를 얹었어요. 느린 휴대폰에서도 적어도 예전만큼은 세도록요.' },
          { type: 'p', text: '시간이 얼마나 중요한지 보여 주는 대조 실험도 있어요. **예전 AI에 시간만 2.5초로 늘려서** 0.9초짜리 자신과 붙였더니 11 대 9(55%)였어요. 새 AI가 예전 AI를 이긴 63% 중 일부는 시간 덕분이라는 뜻이에요. 새 AI의 한 수 생각 시간은 Mac mini에서 p50 0.7~1.6초, p95 2.43~2.49초였어요.' },
        ],
      },
      {
        id: 'evaluation',
        title: '끝까지 못 읽으면: 평가 함수',
        blocks: [
          { type: 'p', text: '대부분의 국면에서는 게임 끝까지 읽을 수 없어요. 그래서 읽기를 멈춘 곳에서 "이 판이 누구에게 얼마나 좋은가"를 점수로 매겨요. 이게 평가 함수예요. 벽바둑은 각자 차지할 영역의 추정치, 러시아장기는 한 줄에 둘이 모인 위협·가운데 칸·손에 남은 큰 말 같은 특징에 가중치를 줘서 더해요.' },
          { type: 'p', text: '평가 함수는 AI의 "감각"이에요. 탐색이 깊으면 감각이 조금 틀려도 괜찮지만, 얕으면 감각이 곧 실력이에요. 그리고 감각에 구멍이 있으면, 사람은 그 구멍을 찾아내요. 그 이야기는 조금 뒤에 할게요.' },
        ],
      },
      {
        id: 'measure',
        title: '얼마나 센지 재기',
        blocks: [
          { type: 'p', text: '새 AI가 정말 더 센지는 붙여 봐야 알아요. 우리가 쓴 방법은 세 가지예요.' },
          { type: 'steps', items: [
            { title: 'AI 대 AI (아레나)', body: '새 AI와 기존 AI를 수백 판 붙여요. 먼저 두는 쪽을 번갈아 바꾸고, 판의 종류도 돌려 가며 공정하게요.' },
            { title: '사람 흉내 상대 (프록시)', body: 'AI끼리는 서로의 약점을 모를 수 있어서, "판을 깨지 않고, 끝내는 수가 보이면 두는" 정도의 사람 같은 상대를 코드로 만들어 붙여 봐요.' },
            { title: '실제 사람', body: '공개한 뒤 사람의 승률을 계속 봐요. 결국 이게 진짜 시험이에요.' },
          ] },
          { type: 'table', caption: '매우 어려움 대 어려움, AI끼리의 대결 (매우 어려움의 승률)', head: ['게임', '판 수', '승률', '95% 신뢰구간'], rows: [
            ['십이장기 (1.5초)', '400', '100%', '99.0~100%'],
            ['블라인드 오목 (1.5초)', '240', '98.8%', '96.4~99.6%'],
            ['러시아장기 (1.5초)', '400', '98.3%', '—'],
            ['벽바둑 (1.5초)', '208', '95.7%', '92.0~97.7%'],
            ['컬러 링크 새 헬 대 예전 헬', '60', '63.3% (38–22)', '50.7~74.4%'],
          ] },
          { type: 'p', text: '마지막 줄을 보세요. 38승 22패면 꽤 이긴 것 같지만, 60판으로는 신뢰구간이 50.7~74.4%예요. **겨우 50%를 넘는다고 말할 수 있는 정도**예요. 승률 60%짜리 AI가 50%와 다르다고 95%로 말하려면 대략 93판이 필요해요. 그래서 아레나 결과는 판 수와 함께 적고, 사람 흉내 상대와 실제 사람 숫자로 다시 확인했어요. 사람 흉내 상대의 승률은 예전 헬에서 23%(60판 중 14판), 새 헬에서 12%(60판 중 7판)로 내려갔어요.' },
          { type: 'figure', wide: true, node: <Formula note="p̂는 관측한 승률, n은 판 수. 판 수가 4배가 되어야 구간이 절반으로 좁아져요.">{WILSON}</Formula> },
          { type: 'h3', text: '승률을 Elo로 바꾸면' },
          { type: 'p', text: '체스에서 쓰는 Elo는 두 선수의 실력 차를 이길 확률로 바꾸는 공식이에요. 거꾸로 쓰면 승률을 실력 차로 바꿀 수 있어요.' },
          { type: 'figure', wide: true, node: <Formula note="Elo 차이가 400점이면 약 91%, 200점이면 76%를 이겨요.">{ELO}</Formula> },
          { type: 'figure', wide: true, node: <EloCalculator locale="ko" /> },
          { type: 'p', text: '컬러 링크의 63%는 약 **+95 Elo**, 사람 흉내 상대가 12%만 이긴다는 건 AI가 그 상대보다 약 **+350 Elo** 세다는 뜻이에요. 십이장기 헬모드에서 사람이 1%를 이긴다는 건 평균적인 도전자보다 약 **+800 Elo**예요. 체스로 치면 동네 고수와 국가대표 정도의 차이예요(다만 도전하는 사람들의 실력이 섞여 있어서 대략적인 비유예요).' },
          { type: 'figure', wide: true, node: <Bars title="매우 어려움 AI 상대 사람의 승률 (11/24~12/02, 로그인 플레이어)" color="#eb6834" items={hellBars(0)} note="십이장기 2,924판, 벽바둑 II 713판, 벽바둑 517판(1:1), 컬러 링크 1,979판, 러시아장기 2,554판, 블라인드 오목 610판." /> },
        ],
      },
      {
        id: 'humans',
        title: 'AI끼리 98%여도 사람은 길을 찾아요',
        blocks: [
          { type: 'p', text: '러시아장기 헬 엔진은 어려움 AI를 상대로 98.3%를 이겼어요. 그런데 사람을 상대로는 17.4%를 졌고, 공개 첫 주에 **늘 이기는 수순**이 플레이어들 사이에서 발견됐어요. 그 주에만 60명이 432번 이겼어요. 그래서 러시아장기는 둘째 주부터 헬모드에서 내렸어요.' },
          { type: 'p', text: '이유는 단순해요. 이 엔진은 **결정적**이에요. 같은 국면이면 늘 같은 수를 둬요. 그러니 한 번 이긴 수순은 몇 번이고 다시 이길 수 있어요. 그리고 AI끼리의 대결에서는 상대 AI도 그 수순을 찾지 못하니 아레나 숫자에는 드러나지 않아요. 사람은 다르죠. 수천 명이 각자 다른 길로 찔러 보고, 통한 길을 서로 알려 줘요. **아레나 승률은 상한이 아니라 하한 쪽 안심일 뿐**이라는 걸 배웠어요.' },
          { type: 'callout', tone: 'note', title: '그 수순은 적지 않아요', text: '특정 AI를 이기는 수순이나 약점은 이 글에 적지 않았어요. 찾아내는 것도 게임의 일부니까요.' },
        ],
      },
      {
        id: 'hidden',
        title: '숨은 정보와 운이 있는 게임',
        blocks: [
          { type: 'p', text: '인디언 포커, Hit,Stay, 홀덤처럼 **상대 패가 안 보이거나 운이 섞인 게임**에서는 나무를 그대로 읽을 수 없어요. 상대 패가 무엇이냐에 따라 가지가 갈라지고, 그중 어느 것인지는 끝까지 모르니까요. 고전적인 방법은 우연 마디에서 평균을 내는 거예요.' },
          { type: 'figure', wide: true, node: <Formula note="기대값 미니맥스(expectiminimax). 주사위나 카드처럼 우연이 정하는 곳에서는 최대·최소 대신 확률 가중 평균을 써요.">{EXPECTI}</Formula> },
          { type: 'p', text: '우리 AI들은 이걸 표본으로 해요. Hit,Stay의 AI는 결정할 때마다 남은 카드로 **판을 360번 다시 나눠 보고**(몬테카를로) 이길 확률을 어림해요. 스나이퍼 홀덤의 어려움 AI는 상대의 베팅을 보고 상대 패를 가중치가 붙은 추측(믿음 상태)으로 바꾼 뒤, 그 추측 위에서 표본을 뽑아요.' },
          { type: 'p', text: '그런데 여기서 숫자가 달라져요. 같은 기간 사람의 승률을 보면, 이런 게임의 어려움 AI는 헬모드 AI만큼 압도적이지 않아요.' },
          { type: 'table', caption: '어려움 AI 상대 사람의 성적 (11/16~12/02)', head: ['게임', '판 수', '사람의 성적'], rows: [
            ['인디언 포커', '809', '승률 45.5%'],
            ['포인트 오목', '903', '승률 43.0%'],
            ['양면 포커', '289', '승률 56.1%'],
            ['Hit,Stay (5인)', '1,520', '1등 42.0% (운만이면 20%)'],
            ['카드 장기', '1,535', '승률 23.8%'],
          ] },
          { type: 'list', items: [
            '**블러핑은 계산만으로 안 돼요.** 게임 이론으로 보면 블러핑은 일정한 확률로 섞어야 하는 "혼합 전략"이에요. 너무 자주 하면 읽히고, 안 하면 강한 패가 드러나요. AI가 정해진 비율로 섞으면 사람은 그 비율을 느끼고 맞춰 가요.',
            '**사람을 읽는 게 실력이에요.** 포커의 고수는 카드보다 상대를 봐요. 상대가 언제 무리하는지, 어떤 버릇이 있는지. 이건 "그 사람"을 모델링하는 문제라, 평균적인 상대를 가정한 계산과는 다른 일이에요.',
            '**반례도 있어요.** 카드 장기는 숨은 정보가 있지만 승부의 대부분이 계산이라 어려움 AI 상대로 사람이 24%만 이겨요. 숨은 정보 자체보다 **읽기 싸움의 비중**이 중요해요.',
          ] },
        ],
      },
      {
        id: 'strong-weak',
        title: 'AI가 센 곳, 아직 약한 곳',
        blocks: [
          { type: 'cards', items: [
            { tag: '센 곳', title: '작은 완전 정보 게임', body: '십이장기, 벽바둑, 컬러 링크처럼 판이 작고 모든 게 보이는 게임은 깊이 읽거나 아예 풀 수 있어요. 사람 승률 1~11%. 컬러 링크처럼 퍼즐 풀이기를 붙일 수 있으면 더 세져요.' },
            { tag: '중간', title: '가지가 많거나 길게 가는 게임', body: '블라인드 오목처럼 후보가 200개 가까운 판은 모든 수를 못 읽어서, 위협만 따라가는 요령으로 버텨요. 사람 승률 24%로 헬모드 중 가장 높아요.' },
            { tag: '약한 곳', title: '블러핑과 사람 읽기', body: '인디언 포커, 양면 포커, Hit,Stay, 홀덤류. 사람 승률이 40~56%이거나, 운만으로 기대할 수 있는 것보다 두 배 높아요. 아직 헬모드를 만들지 않은 이유예요.' },
            { tag: '약한 곳', title: '말과 연상, 정체 숨기기', body: '히든 워드의 AI 상대는 단어 벡터의 감각으로 추리하는데, 기본판에서 11월 26일 하루 2,248경기 중 사람이 39%를 이겼어요. 히든 워드: 라이어처럼 거짓말과 의심이 핵심인 게임에는 아직 AI 자리가 없어요. 사람끼리만 해요.' },
          ] },
        ],
      },
      {
        id: 'limits',
        title: '아직 못 푼 것',
        blocks: [
          { type: 'list', items: [
            '**사람 흉내는 흉내일 뿐이에요.** 프록시 상대는 우리가 상상한 사람이라, 실제 사람이 찾는 길(러시아장기처럼)을 대신 찾아 주지 못해요.',
            '**기기마다 실력이 달라요.** 같은 1.5초여도 느린 휴대폰에서는 덜 깊이 읽어요. 컬러 링크는 느린 코어에서도 따로 쟀지만, 모든 게임을 모든 기기에서 재지는 못했어요.',
            '**승률은 움직여요.** 사람은 배우니까, 공개 첫 주의 승률과 몇 주 뒤의 승률이 달라요. 위 숫자는 모두 적어 둔 기간의 값이에요.',
            '**"적당히 센" AI가 더 어려워요.** 가장 센 수를 두는 것보다, 사람이 이길 만하게 지는 AI를 만드는 게 오히려 어려운 문제예요. 지금의 쉬움·보통은 탐색 깊이와 실수 확률로 조절하는데, 그게 사람이 느끼는 난이도와 늘 맞지는 않아요.',
            '**블러핑 AI의 헬모드**는 아직 숙제예요. 상대를 읽고 자기 버릇을 숨기는 AI는 지금의 계산 방식만으로는 안 되고, 상대의 기록에서 배우는 쪽이 필요해 보여요.',
          ] },
        ],
      },
    ],
    sources: [
      '엔진: `src/lib/janggiHell.ts`, `russianJanggiHell.ts`, `wallgoHell.ts`, `blindGomokuHell.ts`, `colorLinkDuelAi.ts`(hellPlace), `hitStay.ts`, `sniperHoldemAi.ts` 머리말',
      'AI 대 AI: 커밋 230c126(벽바둑, 208판), eb8f15e(십이장기·러시아장기, 400판씩, 초당 약 250만 국면, 깊이 13~19), 44f49a9(블라인드 오목, 240판), PR #421(컬러 링크 60판, 시간 대조 실험, 사람 흉내 상대, 생각 시간)',
      '사람 승률: game_results 집계(AI 대전, 로그인 플레이어, 2026-12-03 기준 읽기 전용). 벽바둑은 1:1만.',
      '가지 수: `src/lib/janggi.ts` playableActions, `src/lib/russianJanggi.ts` legalActions로 무작위 대국 300판씩 측정.',
      '러시아장기 헬모드 종료: `src/lib/hell.ts`의 HELL_LAST_WEEK 주석. 수순 자체는 적지 않았어요.',
      '히든 워드 AI 상대 성적: `scripts/hidden-word/README.md` (11/26 기본판 2,248경기).',
    ],
  },
  en: {
    meta: {
      title: 'How to build a strong AI opponent — search, win rates and Elo behind the Very Hard AIs | Making of',
      description: 'How were the Very Hard (hell mode) AIs of 12 Janggi, Wall Go and Color Link built, and how do we know how strong they are? Alpha-beta search and branching factors, time limits, evaluation functions, AI-vs-AI arenas with confidence intervals, turning win rates into Elo, and why AIs are still weak at bluffing and hidden-information games — with real numbers.',
      keywords: ['game AI', 'hell mode', 'alpha-beta search', 'minimax', 'Monte Carlo', 'Elo rating', 'win rate confidence interval', 'board game AI', 'making of'],
    },
    title: 'How to build a strong AI opponent',
    lead: 'How far it can read sets its strength; how many games you play decides whether you can believe it.',
    intro: [
      'PUZZLTHINK has had six games with a Very Hard (hell mode) AI. People beat the 12 Janggi one in 1% of 2,924 games, and the Blind Gomoku one in 24%. Why so different under the same label? And why is there no hell mode for bluffing games like Indian Poker or Hit,Stay?',
      'This note covers how those AIs were built and measured: the maths of search, the statistics that make a win rate believable, and where AI is still weak. It does not give any tips or weaknesses for beating a specific AI.',
    ],
    summary: 'Alpha-beta search and branching, time limits, AI-vs-AI arenas with confidence intervals, win rates as Elo, and why AI is weak at bluffing — how the Very Hard AIs were built and measured.',
    sections: [
      {
        id: 'search',
        title: 'Reading ahead: branching and depth',
        blocks: [
          { type: 'p', text: 'In games where **everything is visible and nothing is luck**, such as Janggi or Wall Go, the AI does one thing: try every move, assume the reply that hurts most, then its own best answer, and so on down a tree (minimax). The trouble is the size of the tree. With b choices per move, reading d moves ahead means b^d positions.' },
          { type: 'figure', wide: true, node: <Formula note="Alpha-beta pruning skips branches already known to be worse. The better the move ordering, the bigger the saving; at best it reads nearly twice as deep in the same time.">{AB}</Formula> },
          { type: 'p', text: 'Measured on our games: in randomly played games a position has **7.8 legal moves on average in 12 Janggi** and **25.2 in Russian Janggi**. The 12 Janggi hell engine looks at about 2.5 million positions a second and spends 1.5 s a move, about 3.75 million positions. Looking at everything, 8^7 ≈ 2.1 million caps it at 7 plies; alpha-beta at its best costs about 8^(d/2), which reaches around 14. The depth the engine actually logged was **13–19 plies** — just what the maths predicts (the rest comes from a table of positions already seen and good move ordering).' },
          { type: 'figure', wide: true, node: <TreeCalculator locale="en" /> },
          { type: 'p', text: 'So the same “Very Hard” means different things in different games.' },
          { type: 'list', items: [
            '**12 Janggi and Russian Janggi**: few branches, so a textbook engine works: iterative-deepening PVS (a form of alpha-beta), a table of seen positions (Zobrist hashing), good moves first, and a quiescence search that reads captures a little further.',
            '**Wall Go**: one turn is “move a piece + build a wall”, so it branches far more. It keeps only the best few candidates by evaluation at each depth, then switches pruning off and reads to the end once only a few squares are contested.',
            '**Blind Gomoku**: every empty point of a 15×15 board is a candidate, close to 200 branches. Instead of reading everything it first follows only “answer this or lose” moves (threat-space search, VCF and VCT), then runs alpha-beta.',
            '**Color Link**: one move places several stones, and after each the board must still be solvable, checked by a puzzle solver. So the AI became a mix of solver and search.',
          ] },
        ],
      },
      {
        id: 'time',
        title: 'The time limit is half the strength',
        blocks: [
          { type: 'p', text: 'Search gets deeper with time, so the engine deepens one ply at a time (iterative deepening) and when time runs out plays **the answer from the last depth it finished** — it always has a move ready. We settled on 1–2.5 s of waiting, and run the search in a Web Worker so the page never freezes.' },
          { type: 'p', text: 'The catch: **1.5 seconds is not the same on every device**. A pure-search build of the new Color Link hell beat the old AI **37–23** on a fast machine but lost **1–5** on slow cores, where it could not get deep enough in time. The final version keeps the old AI’s quick judgement as its backbone and adds reading on top, so slow phones are at least as strong as before.' },
          { type: 'p', text: 'A control shows how much time alone buys: **the old AI given 2.5 s** against itself at 0.9 s scored 11–9 (55%). Part of the new AI’s 63% against the old one is just time. The new AI’s think time per move on a Mac mini was p50 0.7–1.6 s and p95 2.43–2.49 s.' },
        ],
      },
      {
        id: 'evaluation',
        title: 'When you can’t read to the end: evaluation',
        blocks: [
          { type: 'p', text: 'Most positions cannot be read to the end of the game, so where reading stops the AI scores how good the position is and for whom: the evaluation function. Wall Go estimates each side’s territory; Russian Janggi adds up weighted features such as two-in-a-row threats, the centre and big pieces still in hand.' },
          { type: 'p', text: 'The evaluation is the AI’s “feel”. With deep search a slightly wrong feel matters little; with shallow search the feel *is* the strength. And if the feel has a hole, people find it — more on that shortly.' },
        ],
      },
      {
        id: 'measure',
        title: 'Measuring strength',
        blocks: [
          { type: 'p', text: 'You only know a new AI is stronger by making it play. We used three ways.' },
          { type: 'steps', items: [
            { title: 'AI vs AI (an arena)', body: 'Hundreds of games between the new AI and the old, alternating who moves first and rotating boards, to keep it fair.' },
            { title: 'A human-like stand-in (a proxy)', body: 'AIs may not know each other’s blind spots, so we also coded a person-like opponent — one that never breaks the board and takes a finishing move when it sees one.' },
            { title: 'Real people', body: 'After release we keep watching people’s win rate. That is the real test.' },
          ] },
          { type: 'table', caption: 'Very Hard vs Hard, AI against AI (Very Hard’s win rate)', head: ['Game', 'Games', 'Win rate', '95% interval'], rows: [
            ['12 Janggi (1.5 s)', '400', '100%', '99.0–100%'],
            ['Blind Gomoku (1.5 s)', '240', '98.8%', '96.4–99.6%'],
            ['Russian Janggi (1.5 s)', '400', '98.3%', '—'],
            ['Wall Go (1.5 s)', '208', '95.7%', '92.0–97.7%'],
            ['Color Link new hell vs old hell', '60', '63.3% (38–22)', '50.7–74.4%'],
          ] },
          { type: 'p', text: 'Look at the last row. 38–22 feels convincing, but over 60 games the interval is 50.7–74.4%: **only just above 50%**. To say a 60% AI differs from 50% with 95% confidence takes about 93 games. So arena results are reported with their game counts and checked again against the proxy and real people. The proxy’s win rate fell from 23% against the old hell (14 of 60) to 12% against the new one (7 of 60).' },
          { type: 'figure', wide: true, node: <Formula note="p̂ is the observed win rate, n the number of games. Halving the interval takes four times the games.">{WILSON_EN}</Formula> },
          { type: 'h3', text: 'Win rate as Elo' },
          { type: 'p', text: 'Elo, from chess, turns a rating gap into a chance of winning. Run backwards, it turns a win rate into a strength gap.' },
          { type: 'figure', wide: true, node: <Formula note="A 400-point gap wins about 91%; 200 points, 76%.">{ELO_EN}</Formula> },
          { type: 'figure', wide: true, node: <EloCalculator locale="en" /> },
          { type: 'p', text: 'Color Link’s 63% is about **+95 Elo**; a proxy that wins only 12% means the AI is about **+350 Elo** above it. People winning 1% against the 12 Janggi hell AI puts it about **+800 Elo** above the average challenger — in chess terms, a club player against a national-team player (a rough comparison, since challengers vary).' },
          { type: 'figure', wide: true, node: <Bars title="People’s win rate against each Very Hard AI (11/24–12/02, signed-in players)" color="#eb6834" items={hellBars(1)} note="12 Janggi 2,924 games, Wall Go II 713, Wall Go 517 (1:1), Color Link 1,979, Russian Janggi 2,554, Blind Gomoku 610." /> },
        ],
      },
      {
        id: 'humans',
        title: '98% against AIs, and people still find a way',
        blocks: [
          { type: 'p', text: 'The Russian Janggi hell engine beat the Hard AI 98.3% of the time. Against people it lost 17.4%, and in its first week players found **a line that always won**: 60 players won 432 times that week alone. So Russian Janggi left hell mode from the second week.' },
          { type: 'p', text: 'The reason is simple. The engine is **deterministic**: the same position always gets the same move, so a line that wins once wins every time. In an arena the opposing AI never finds that line either, so it never shows up in the numbers. People are different: thousands of them probe in different directions and share what works. We learned that **an arena win rate is reassurance, not a ceiling**.' },
          { type: 'callout', tone: 'note', title: 'We don’t print the line', text: 'No winning line or weakness of any specific AI is written here. Finding them is part of the game.' },
        ],
      },
      {
        id: 'hidden',
        title: 'Hidden information and luck',
        blocks: [
          { type: 'p', text: 'In games where **the opponent’s cards are hidden or luck is involved** — Indian Poker, Hit,Stay, hold’em — the tree cannot be read as it stands: it splits on what the opponent holds, and you never learn which branch you are in. The classic answer averages at chance nodes.' },
          { type: 'figure', wide: true, node: <Formula note="Expectiminimax: where dice or cards decide, use the probability-weighted average instead of max or min.">{EXPECTI_EN}</Formula> },
          { type: 'p', text: 'Our AIs do it by sampling. The Hit,Stay AI **re-deals the remaining cards 360 times** at every decision (Monte Carlo) to estimate its chance of winning. The Hard Sniper Hold’em AI turns opponents’ bets into a weighted guess at their cards (a belief state) and samples from that guess.' },
          { type: 'p', text: 'And here the numbers change. Over the same period, people did far better against these games’ Hard AIs than against any hell AI.' },
          { type: 'table', caption: 'People against the Hard AI (11/16–12/02)', head: ['Game', 'Games', 'People’s result'], rows: [
            ['Indian Poker', '809', '45.5% wins'],
            ['Point Gomoku', '903', '43.0% wins'],
            ['Two-Sided Poker', '289', '56.1% wins'],
            ['Hit,Stay (5 players)', '1,520', '1st 42.0% (20% by luck alone)'],
            ['Card Janggi', '1,535', '23.8% wins'],
          ] },
          { type: 'list', items: [
            '**Bluffing isn’t just calculation.** In game theory a bluff is a “mixed strategy”, played at some rate: too often and you are read, never and your strong hands show. An AI that mixes at fixed rates lets people sense the rate and adjust.',
            '**Reading people is the skill.** Strong poker players watch the opponent more than the cards: when they over-reach, what habits they have. That is modelling *that* person, a different job from calculating against an average opponent.',
            '**A counter-example:** Card Janggi has hidden information, but most of the game is calculation, and people win only 24% against its Hard AI. What matters is less the hidden information itself than **how much of the game is reading people**.',
          ] },
        ],
      },
      {
        id: 'strong-weak',
        title: 'Where AI is strong, and where it is still weak',
        blocks: [
          { type: 'cards', items: [
            { tag: 'Strong', title: 'Small perfect-information games', body: '12 Janggi, Wall Go and Color Link have small boards with everything visible: they can be read deeply or solved outright. People win 1–11%. Being able to plug in a puzzle solver, as in Color Link, makes it stronger still.' },
            { tag: 'Middle', title: 'Wide or long games', body: 'Blind Gomoku, with close to 200 candidates a move, cannot be read fully; it survives by following threats only. People win 24%, the most of any hell AI.' },
            { tag: 'Weak', title: 'Bluffing and reading people', body: 'Indian Poker, Two-Sided Poker, Hit,Stay and hold’em-style games: people win 40–56%, or twice what luck alone would give. That is why none of them has a hell mode yet.' },
            { tag: 'Weak', title: 'Words, association and hidden roles', body: 'Hidden Word’s AI reasons from word vectors; on 26 November people won 39% of 2,248 basic-edition matches against it. Hidden Word: Liar, built on lies and suspicion, has no AI seat at all yet — people only.' },
          ] },
        ],
      },
      {
        id: 'limits',
        title: 'What we haven’t solved',
        blocks: [
          { type: 'list', items: [
            '**A stand-in is only a stand-in.** The proxy is the person we imagined, so it cannot find the lines real people find (as in Russian Janggi).',
            '**Strength varies by device.** 1.5 s on a slow phone reads less deeply. Color Link was measured on slow cores too, but not every game on every device.',
            '**Win rates drift.** People learn, so the first week’s numbers differ from a few weeks later. Every number above is for the period given.',
            '**“Strong but beatable” is harder.** Losing believably is a harder problem than playing the best move. Easy and Normal are tuned today by search depth and error rates, which do not always match how hard people feel they are.',
            '**A hell mode for bluffing games** is still homework. An AI that reads opponents and hides its own habits seems to need learning from opponents’ records, not just calculation.',
          ] },
        ],
      },
    ],
    sources: [
      'Engines: head comments of `src/lib/janggiHell.ts`, `russianJanggiHell.ts`, `wallgoHell.ts`, `blindGomokuHell.ts`, `colorLinkDuelAi.ts` (hellPlace), `hitStay.ts`, `sniperHoldemAi.ts`',
      'AI vs AI: commits 230c126 (Wallgo, 208 games), eb8f15e (12 Janggi and Russian Janggi, 400 games each, ~2.5M positions/s, depth 13–19), 44f49a9 (Blind Gomoku, 240 games), PR #421 (Color Link, 60 games, time control, proxy, think time)',
      'People’s win rates: game_results aggregates (AI matches, signed-in players), read-only, taken 2026-12-03. Wall Go 1:1 only.',
      'Branching: `playableActions` in `src/lib/janggi.ts` and `legalActions` in `src/lib/russianJanggi.ts`, over 300 random games each.',
      'Russian Janggi leaving hell mode: the HELL_LAST_WEEK comment in `src/lib/hell.ts`. The line itself is not given.',
      'Hidden Word AI results: `scripts/hidden-word/README.md` (basic edition, 2,248 matches on 11/26).',
    ],
  },
};

export default article;
