// 카쿠로 guide. Rules follow src/lib/kakuro.ts and the shared logic page (src/components/logic/LogicGame.tsx): 맵 뺏기 on
// 8×8 boards from the server's pool, practice at 입문 6×6 · 보통 8×8 · 어려움 10×10 (the top row and left column hold clues), boards drawn in the browser with exactly one answer
// that the run solver reaches with no guessing, notes, the 조합 hint, red for a repeat or a run that cannot make its sum.
// The full 2- and 3-cell combination tables are built from combos() in src/lib/kakuro.ts; the worked example is
// KAKURO_EXAMPLE in src/lib/logicGuideExamples.ts (checked by scripts/guides/check-examples.ts), drawn by KakuroGuideFigure.
import type { GameGuide, GuideCard } from './types';
import { combos } from '@/lib/kakuro';
import KakuroGuideFigure from '@/components/kakuro/KakuroGuideFigure';

/** Every sum of a 2- or 3-cell run: its digit sets (bold when there is only one) and the digits every set shares. */
const comboRows = (len: 2 | 3, sep: string) => {
  const lo = len === 2 ? 3 : 6, hi = len === 2 ? 17 : 24;
  return Array.from({ length: hi - lo + 1 }, (_, k) => {
    const sum = lo + k, sets = combos(len, sum);
    const always = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => sets.every((set) => set.includes(d)));
    const text = sets.map((set) => set.join('+')).join(sep);
    return [String(sum), sets.length === 1 ? `**${text}**` : text, always.length ? always.join(', ') : '—'];
  });
};

/** The worked example: a picture per step (the bare puzzle, step 0, is a figure of its own above them). */
const exampleSteps = (items: { title: string; body: string }[]): GuideCard[] =>
  items.map((item, i) => ({ ...item, figure: <KakuroGuideFigure step={i + 1} /> }));

const guide: GameGuide = {
  game: 'kakuro',
  origin: { kind: 'classic' },
  updated: '2026-12-17',
  related: ['kenken', 'sudoku', 'nonogram', 'hitori'],
  ko: {
    meta: {
      title: '카쿠로 하는 법과 공략 — 합 조합표, 교차 칸 풀이, 막힐 때 요령 | PUZZLTHINK',
      description: '카쿠로(가쿠로, 크로스섬) 하는 법과 공략. 규칙, 2칸·3칸 합 조합표, 조합이 하나뿐인 합, 가로·세로 교차 칸 좁히기, 한 칸 남은 줄 계산, 큰 합과 작은 합 다루기, 막혔을 때 보는 곳까지 정리했어요.',
      keywords: ['카쿠로', '카쿠로 하는 법', '카쿠로 공략', '카쿠로 규칙', '가쿠로', '카쿠로 조합표', '크로스섬', '덧셈 퍼즐'],
    },
    title: '카쿠로 하는 법과 공략',
    lead: '조합이 하나뿐인 합에서 시작해, 가로와 세로가 만나는 칸을 좁혀 가요.',
    intro: [
      '카쿠로는 **크로스워드의 단어 대신 숫자**를 채우는 퍼즐이에요. 흰 칸에 1~9를 넣어, 가로로 이어진 칸과 세로로 이어진 칸의 합이 검은 칸에 적힌 숫자가 되게 해요. 계산은 덧셈뿐이지만, 한 줄에 같은 숫자를 두 번 쓸 수 없다는 규칙 덕분에 "이 합은 어떤 숫자들로만 만들 수 있나"를 따지는 논리 퍼즐이 돼요.',
      '이 공략은 규칙, 꼭 알아 둘 합 조합, 가로·세로 교차 칸을 좁히는 법, 막혔을 때 볼 곳을 차례로 다뤄요. PUZZLTHINK의 모든 판은 정답이 하나뿐이고, 찍지 않고 논리만으로 끝까지 풀리는지 컴퓨터로 확인했어요.',
    ],
    gamePageTitle: '카쿠로 — 합을 맞추는 덧셈 숫자 퍼즐',
    summary: '규칙, 합 조합표, 교차 칸 좁히기, 한 칸 남은 줄, 6×6 예제 풀이, 막힐 때 요령.',
    sections: [
      {
        id: 'background',
        title: '어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '카쿠로는 미국 퍼즐 잡지에 「크로스 섬(Cross Sums)」이라는 이름으로 실리던 퍼즐이 일본에서 **카쿠로(加算クロス, 덧셈 크로스)**라는 이름으로 크게 알려진 거예요. 스도쿠처럼 숫자를 쓰지만, 정해진 자리마다 숫자를 맞추는 대신 **합**을 맞춘다는 점이 달라요.' },
          { type: 'p', text: '외울 공식은 없어요. 대신 "두 칸으로 3을 만들려면 1과 2뿐"처럼 **조합이 하나뿐인 합**을 몇 개 알아 두면 훨씬 빨라져요. 아래 표를 보면서 풀다 보면 자연스럽게 익숙해져요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '판은 **검은 칸**과 **흰 칸**으로 되어 있어요. 흰 칸마다 **1부터 9까지** 숫자 하나를 넣어요(0은 없어요).',
            '검은 칸의 대각선 **위쪽 숫자**는 그 칸 **오른쪽으로 이어진 흰 칸들의 합**이에요. **아래쪽 숫자**는 그 칸 **밑으로 이어진 흰 칸들의 합**이에요.',
            '가로나 세로로 이어진 흰 칸 묶음을 **줄**이라고 해요. 한 줄 안에서는 **같은 숫자를 두 번 쓸 수 없어요.** 다른 줄이라면 같은 숫자가 있어도 괜찮아요.',
            '모든 흰 칸을 채우고 모든 줄이 합을 맞추면 완성이에요.',
          ] },
          { type: 'h3', text: '조작' },
          { type: 'list', items: [
            '흰 칸을 누르고 아래 **숫자판**(또는 키보드 1~9)으로 넣어요. 화살표로 옆 흰 칸으로 옮기고, Backspace나 「지우기」로 지워요.',
            '**메모**(M)를 켜면 칸에 작은 후보 숫자를 적어요. 칸에 숫자를 넣으면 같은 줄 메모에서 그 숫자가 자동으로 빠져요.',
            '**조합**을 켜면 고른 칸의 가로·세로 줄에 맞는 숫자 조합이 보여요. 이미 넣은 숫자와 맞지 않는 조합은 빠져요.',
            '줄에서 숫자가 겹치면 돌이 빨갛게 찡그리고, 줄의 합을 더는 맞출 수 없으면 그 합이 빨개져요. 합을 맞춘 줄은 주황빛으로 웃어요.',
          ] },
          { type: 'table', head: ['난이도', '판 크기', '흰 칸', '느낌'], rows: [
            ['입문', '6×6', '15~20칸', '조합이 하나뿐인 합이 많아 금방 풀려요'],
            ['보통', '8×8', '약 30칸', '교차 칸 좁히기가 필요해요'],
            ['어려움', '10×10', '약 50칸', '여러 줄을 함께 따져야 하는 곳이 나와요'],
          ], caption: '판 크기에는 단서가 들어가는 맨 윗줄과 맨 왼쪽 줄이 포함돼요.' },
          { type: 'callout', tone: 'note', title: '맵 뺏기와 이어 하기', text: '**맵 뺏기**에서는 보통(8×8) 새 맵을 처음 풀어 내 맵으로 만들거나, 다른 사람의 맵을 그 사람 기록보다 빨리 풀어 빼앗아요. 맵을 가장 많이 가진 사람이 랭킹 1위예요. **연습**에서 푸는 중인 판은 이 기기에 저장돼서, 창을 닫았다 와도 이어서 풀 수 있어요. 화면을 떠나 있는 동안은 시계가 멈춰요.' },
        ],
      },
      {
        id: 'unique-sums',
        onGamePage: true,
        level: 'beginner',
        title: '조합이 하나뿐인 합',
        lead: '첫 수는 거의 언제나 여기서 나와요.',
        blocks: [
          { type: 'p', text: '줄의 칸 수와 합이 정해지면 쓸 수 있는 숫자 묶음이 정해져요. 그중 **묶음이 딱 하나뿐인 합**이 있어요. 가장 작은 합과 가장 큰 합이 그래요.' },
          { type: 'table', head: ['칸 수', '작은 쪽', '큰 쪽'], rows: [
            ['2칸', '3 = 1+2 · 4 = 1+3', '16 = 7+9 · 17 = 8+9'],
            ['3칸', '6 = 1+2+3 · 7 = 1+2+4', '23 = 6+8+9 · 24 = 7+8+9'],
            ['4칸', '10 = 1+2+3+4 · 11 = 1+2+3+5', '29 = 5+7+8+9 · 30 = 6+7+8+9'],
            ['5칸', '15 = 1+2+3+4+5 · 16 = 1+2+3+4+6', '34 = 4+6+7+8+9 · 35 = 5+6+7+8+9'],
          ] },
          { type: 'p', text: '예를 들어 2칸 줄의 합이 4라면 두 칸은 1과 3이에요. 어느 칸이 1인지는 아직 몰라도, **2나 4 이상은 절대 들어가지 않는다**는 것만으로도 큰 단서가 돼요. 메모로 「1·3」을 적어 두세요.' },
          { type: 'callout', tone: 'tip', title: '거의 하나뿐인 합', text: '2칸의 5(1+4, 2+3)나 15(6+9, 7+8)처럼 묶음이 두 개뿐인 합도 쓸모가 많아요. 5라면 5 이상은 못 들어가고, 15라면 5 이하는 못 들어가요.' },
        ],
      },
      {
        id: 'combo-table',
        level: 'beginner',
        title: '2칸·3칸 합 조합표',
        lead: '종이 카쿠로를 풀 때 옆에 두는 표예요. 게임의 「조합」 힌트도 같은 목록을 보여 줘요.',
        blocks: [
          { type: 'p', text: '굵은 글씨는 **조합이 하나뿐인 합**이에요. 「꼭 들어가는 수」는 어느 조합을 고르든 그 줄 어딘가에 반드시 있는 숫자예요. 예를 들어 3칸 합 8은 1+2+5나 1+3+4라서, 어느 쪽이든 **1은 꼭 들어가요.**' },
          { type: 'table', head: ['2칸 합', '조합', '꼭 들어가는 수'], rows: comboRows(2, ' · ') },
          { type: 'table', head: ['3칸 합', '조합', '꼭 들어가는 수'], rows: comboRows(3, ' · ') },
          { type: 'callout', tone: 'tip', title: '표를 읽는 요령', text: '합이 가운데(2칸 10, 3칸 15 근처)일수록 조합이 많고, 끝으로 갈수록 적어요. 처음엔 양 끝의 굵은 합만 찾고, 「꼭 들어가는 수」로 교차 칸을 좁혀 보세요. 4칸 이상 줄은 위 「조합이 하나뿐인 합」 표의 가장 작은 합과 가장 큰 합만 알아 두면 충분해요.' },
        ],
      },
      {
        id: 'crossing',
        onGamePage: true,
        level: 'beginner',
        title: '가로와 세로가 만나는 칸',
        lead: '흰 칸 하나는 언제나 가로 줄 하나와 세로 줄 하나에 같이 들어 있어요.',
        blocks: [
          { type: 'p', text: '한 칸에 들어갈 수 있는 숫자는 **가로 줄의 후보와 세로 줄의 후보 둘 다에 있는 숫자**뿐이에요. 두 줄의 후보가 하나만 겹치면 그 칸은 바로 정해져요.' },
          { type: 'steps', items: [
            { title: '가로 줄: 2칸에 17', body: '들어갈 수 있는 숫자는 8과 9뿐이에요.' },
            { title: '세로 줄: 2칸에 16', body: '들어갈 수 있는 숫자는 7과 9뿐이에요.' },
            { title: '만나는 칸', body: '두 묶음에 모두 있는 숫자는 9 하나라서, 두 줄이 만나는 칸은 9예요.' },
            { title: '나머지 칸', body: '가로의 다른 칸은 17 − 9 = 8, 세로의 다른 칸은 16 − 9 = 7이에요.' },
          ] },
          { type: 'p', text: '이 방법이 카쿠로의 기본기예요. 조합이 하나뿐인 합을 찾고, 그 줄이 지나가는 칸마다 교차하는 줄과 비교해 보세요.' },
        ],
      },
      {
        id: 'last-cell',
        level: 'intermediate',
        title: '한 칸 남은 줄과 큰 수·작은 수',
        blocks: [
          { type: 'cards', items: [
            { title: '한 칸만 비면 뺄셈', body: '줄에 한 칸만 남으면 그 칸은 **합에서 나머지 칸을 뺀 값**이에요. 계산한 값이 이미 그 줄에 있거나 1~9를 벗어나면 앞에서 실수한 거예요.' },
            { title: '이미 쓴 숫자는 빠져요', body: '3칸 합 12에 이미 9가 있으면 나머지 두 칸은 합 3, 곧 1과 2예요. 줄에 숫자가 들어올수록 남은 조합이 빠르게 줄어요.' },
            { title: '큰 합에는 작은 수가 못 와요', body: '2칸 합 14에는 5 이상만 와요(5+9, 6+8). 남은 칸들이 아무리 커도 9+8+… 를 넘을 수 없으니, 거꾸로 "이 칸은 최소 얼마"를 계산할 수 있어요.' },
            { title: '작은 합에는 큰 수가 못 와요', body: '3칸 합 9에는 6 이하만 와요(1+2+6, 1+3+5, 2+3+4). 칸이 많을수록 남은 칸이 최소 1+2+…만큼 차지하니, 한 칸이 가질 수 있는 최대값이 줄어요.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'intermediate',
        title: '예제 따라 풀기 — 6×6 처음부터 끝까지',
        lead: '위 기술만으로 입문 판 하나를 끝까지 풀어 봐요.',
        blocks: [
          { type: 'p', text: '게임의 생성기가 만든 6×6 판이에요. 칸은 (줄, 칸)으로 불러요. 단서가 있는 맨 윗줄과 맨 왼쪽 줄도 세어서, (1, 1)이 왼쪽 위 검은 칸이에요. 주황 테두리가 그 단계에서 새로 정한 칸, 작은 숫자가 메모예요. 이 판은 답이 하나뿐이고, 아래 순서대로 찍지 않고 풀리는지 컴퓨터로 확인했어요.' },
          { type: 'figure', node: <KakuroGuideFigure step={0} />, caption: '문제: 흰 칸 16개, 가로 줄 여섯 개와 세로 줄 여섯 개예요. 조합이 하나뿐인 합부터 찾아요.' },
          { type: 'steps', items: exampleSteps([
            { title: '조합이 하나뿐인 합', body: '(2, 4)·(2, 5)의 가로 17은 8+9, (4, 2)·(4, 3)의 가로 3은 1+2뿐이에요. 셋째 칸의 세로 10은 네 칸이라 1+2+3+4뿐이에요. 메모로 적어 둬요.' },
            { title: '네 칸짜리 15', body: '다섯째 칸 세로 15의 맨 위 (2, 5)는 8이나 9라서, 아래 세 칸의 합은 7이나 6(1+2+4나 1+2+3)이에요. 세 칸 모두 1~4예요. 그러면 (4, 5)·(4, 6)의 가로 13에서 (4, 6)은 9 이상, 곧 **(4, 6) = 9, (4, 5) = 4**예요.' },
            { title: '4가 정한 묶음', body: '세로 15의 아래 세 칸에 4가 들어갔으니 묶음은 1+2+4(합 7), 맨 위 (2, 5)는 15 − 7 = **8**이에요. 가로 17에서 (2, 4) = **9**, 그 아래 세로 10에서 (3, 4) = 10 − 9 = **1**이에요. (3, 5)와 (5, 5)에는 1·2가 남아요.' },
            { title: '줄 안에서 겹치지 않게', body: '여섯째 칸 세로 14에서 (5, 6) = 14 − 9 = **5**예요. 셋째 줄 가로 16에는 (3, 4)에 1이 이미 있으니, 1·2 후보인 (3, 5)는 **2**, 같은 세로 줄의 (5, 5)는 **1**이에요.' },
            { title: '한 줄에 두 칸 남으면', body: '셋째 줄 가로 16에서 (3, 2) + (3, 3) = 16 − 1 − 2 = 13이에요. (3, 3)은 1~4라서 **4**, (3, 2)는 **9**예요. 둘째 칸 세로 10에서 (4, 2) = 10 − 9 = **1**, 가로 3에서 (4, 3) = **2**예요.' },
            { title: '마지막 계산', body: '다섯째 줄 가로 18에서 (5, 3) + (5, 4) = 18 − 1 − 5 = 12예요. 셋째 칸 세로 줄에 4와 2가 이미 있어서 (5, 3)은 1이나 3인데, 1이면 (5, 4)가 11이 돼요. 그래서 **(5, 3) = 3, (5, 4) = 9**. 세로 10의 마지막 (6, 3) = 10 − 4 − 2 − 3 = **1**, 가로 5에서 (6, 4) = **4**. 세로 13 = 9 + 4도 맞아요. 완성!' },
          ]) },
        ],
      },
      {
        id: 'stuck',
        level: 'advanced',
        title: '막혔을 때 보는 곳',
        blocks: [
          { type: 'list', items: [
            '**메모를 모든 칸에 적어 보세요.** 머릿속으로만 하면 놓치는 교차가 메모에서는 한눈에 보여요.',
            '**한 줄에서 어느 칸에만 들어갈 수 있는 숫자**를 찾아요. 예를 들어 3칸 합 7(1·2·4)에서 4가 들어갈 수 있는 칸이 하나뿐이면, 그 칸이 4예요.',
            '**두 칸이 같은 두 숫자를 나눠 가지면**(예: 둘 다 1·3), 같은 줄의 다른 칸에서는 1과 3을 지울 수 있어요.',
            '**막다른 조합 지우기**: 조합 후보 하나를 골라 그 숫자를 넣으면 교차 줄이 합을 못 맞추는 경우, 그 조합은 지워요. 「조합」 힌트가 이미 넣은 숫자와 맞지 않는 조합을 빼 주니 같이 보세요.',
            '그래도 막히면 다른 구석에서 시작해 보세요. 판의 모든 구석에 조합이 하나뿐인 합이 하나씩은 숨어 있는 경우가 많아요.',
          ] },
          { type: 'callout', tone: 'warn', title: '찍기는 금물', text: '모든 판은 논리만으로 풀리게 만들었어요. 찍어서 넣은 숫자가 맞아 보여도 나중에 다른 곳이 어긋나 처음부터 다시 봐야 하는 일이 많아요.' },
        ],
      },
    ],
    faq: [
      { q: '카쿠로와 가쿠로는 같은 퍼즐인가요?', a: '네. 일본어 「カックロ」를 옮긴 이름이라 카쿠로, 가쿠로 둘 다 써요. 영어로는 Kakuro 또는 Cross Sums라고 해요.' },
      { q: '한 줄에 같은 숫자를 쓰면 안 되나요?', a: '안 돼요. 가로나 세로로 이어진 한 줄 안에서는 숫자가 모두 달라야 해요. 다른 줄이라면 같은 숫자가 있어도 괜찮아요.' },
      { q: '0이나 10 이상도 넣을 수 있나요?', a: '아니요. 흰 칸에는 1부터 9까지만 들어가요. 그래서 2칸 줄의 합은 3~17, 3칸 줄의 합은 6~24 사이예요.' },
      { q: '정답이 여러 개인 판도 있나요?', a: '없어요. PUZZLTHINK의 카쿠로 판은 정답이 딱 하나뿐이고, 찍지 않고 논리만으로 끝까지 풀리는지 만들 때 컴퓨터로 확인해요.' },
      { q: '조합 힌트를 켜면 너무 쉬워지지 않나요?', a: '조합 힌트는 종이 카쿠로를 풀 때 옆에 두는 조합표와 같아요. 어느 칸이 어떤 숫자인지는 알려 주지 않아요. 익숙해지면 꺼 두고 풀어 보세요.' },
      { q: '랭킹이나 기록은 있나요?', a: '있어요. 맵 뺏기에서 새 맵을 풀면 그 맵이 내 것이 되고, 더 빨리 푼 사람이 빼앗아 가요. 맵을 가장 많이 가진 사람이 랭킹 1위이고 1위 왕관을 받아요. 연습 모드의 시간은 기록으로 남지 않아요.' },
      { q: '풀던 판은 어떻게 이어서 하나요?', a: '푸는 중인 판은 이 기기에 저장돼요. 카쿠로 페이지를 다시 열면 같은 판, 같은 시간에서 이어져요. 다른 난이도를 고르면 새 판이 시작돼요.' },
    ],
    cta: { title: '입문 6×6부터 풀어 볼까요?', body: '조합표를 옆에 두고 첫 판을 끝내 보세요. 로그인 없이 바로.', button: '카쿠로 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play Kakuro — combination tables, crossing cells, what to do when stuck | PUZZLTHINK',
      description: 'How to play Kakuro (cross sums) and how to solve it: the rules, full combination tables for 2- and 3-cell runs, narrowing the cell where an across run meets a down run, the last empty cell of a run, big and small sums, and where to look when you are stuck.',
      keywords: ['Kakuro', 'how to play Kakuro', 'Kakuro rules', 'Kakuro strategy', 'Kakuro combinations', 'cross sums', 'Kakuro tips'],
    },
    title: 'How to play Kakuro',
    lead: 'Start from the sums that have only one set of digits, then narrow the cells where runs cross.',
    intro: [
      'Kakuro is a **crossword with numbers instead of words**. You put 1–9 in the white cells so that every run across and every run down adds up to the number in its black cell. The only arithmetic is addition, but because no digit may repeat within a run, the puzzle becomes a question of logic: which digits can make this sum at all?',
      'This guide covers the rules, the sums worth knowing by heart, how to narrow a cell where two runs cross, and where to look when you are stuck. Every PUZZLTHINK board has exactly one answer and is computer-checked to be solvable by logic alone.',
    ],
    gamePageTitle: 'Kakuro — the cross-sum number puzzle',
    summary: 'Rules, combination tables, crossing cells, the last cell of a run, a 6×6 worked example, getting unstuck.',
    sections: [
      {
        id: 'background',
        title: 'What kind of puzzle is it',
        blocks: [
          { type: 'p', text: 'Kakuro began in American puzzle magazines as **Cross Sums** and became famous in Japan under the name **Kakuro** (from "addition cross"). Like sudoku it uses digits, but instead of placing each digit once per row you make **sums**.' },
          { type: 'p', text: 'There is no formula to learn. Knowing a handful of **sums with only one set of digits**, such as "3 in two cells is always 1 and 2", makes you much faster. Keep the table below at hand and it soon comes naturally.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            'The board has **black cells** and **white cells**. Put one digit from **1 to 9** in every white cell (there is no 0).',
            'In a black cell, the number **above the diagonal** is the sum of the white cells **running to its right**. The number **below** is the sum of the white cells **running down** from it.',
            'Each unbroken line of white cells across or down is a **run**. **No digit may appear twice in the same run.** The same digit in different runs is fine.',
            'Fill every white cell so that every run makes its sum, and the board is solved.',
          ] },
          { type: 'h3', text: 'Controls' },
          { type: 'list', items: [
            'Tap a white cell, then a digit on the **pad** (or type 1–9). Arrows move to the next white cell; Backspace or Erase clears.',
            'Turn on **Notes** (M) to write small candidates in a cell. Placing a digit removes it from the notes of that cell\'s runs.',
            'Turn on **Combos** to see the digit sets that fit the selected cell\'s across and down runs. Sets that clash with digits already placed are left out.',
            'A repeated digit makes its stone frown in red, and a run that can no longer make its sum turns its clue red. A finished run smiles in apricot.',
          ] },
          { type: 'table', head: ['Level', 'Board', 'White cells', 'Feel'], rows: [
            ['Easy', '6×6', '15–20', 'Lots of one-set sums; quick'],
            ['Normal', '8×8', 'about 30', 'Needs crossing-cell work'],
            ['Hard', '10×10', 'about 50', 'Some spots need several runs at once'],
          ], caption: 'The board size counts the top row and left column, which hold clues.' },
          { type: 'callout', tone: 'note', title: 'Map challenge and carrying on', text: 'In the **map challenge** you claim a new 8×8 map by solving it first, or take someone else’s map by solving it faster than their time. Whoever holds the most maps leads the ranking. In **practice**, the board you are solving is saved on this device, so you can close the page and pick it up later. The clock stops while you are away.' },
        ],
      },
      {
        id: 'unique-sums',
        onGamePage: true,
        level: 'beginner',
        title: 'Sums with one set of digits',
        lead: 'Your first move almost always comes from here.',
        blocks: [
          { type: 'p', text: 'Once a run\'s length and sum are known, so are the sets of digits that can make it. Some sums have **exactly one set**: the smallest and the largest.' },
          { type: 'table', head: ['Cells', 'Small', 'Large'], rows: [
            ['2', '3 = 1+2 · 4 = 1+3', '16 = 7+9 · 17 = 8+9'],
            ['3', '6 = 1+2+3 · 7 = 1+2+4', '23 = 6+8+9 · 24 = 7+8+9'],
            ['4', '10 = 1+2+3+4 · 11 = 1+2+3+5', '29 = 5+7+8+9 · 30 = 6+7+8+9'],
            ['5', '15 = 1+2+3+4+5 · 16 = 1+2+3+4+6', '34 = 4+6+7+8+9 · 35 = 5+6+7+8+9'],
          ] },
          { type: 'p', text: 'For a two-cell run adding to 4, the cells are 1 and 3. You may not yet know which is which, but knowing that **2 and anything above 3 can never go there** is already a strong clue. Write "1 3" in the notes.' },
          { type: 'callout', tone: 'tip', title: 'Nearly one set', text: 'Sums with only two sets help too: 5 in two cells (1+4, 2+3) rules out 5 and up; 15 in two cells (6+9, 7+8) rules out 5 and below.' },
        ],
      },
      {
        id: 'combo-table',
        level: 'beginner',
        title: 'Combination tables for 2- and 3-cell runs',
        lead: 'The table you keep beside a paper Kakuro. The game\'s Combos hint shows the same lists.',
        blocks: [
          { type: 'p', text: 'Bold sums have **only one set of digits**. "Always in" lists the digits every set shares, so they are somewhere in the run whichever set it turns out to be. A three-cell 8 is 1+2+5 or 1+3+4, so **a 1 is always in it.**' },
          { type: 'table', head: ['2-cell sum', 'Sets', 'Always in'], rows: comboRows(2, ' · ') },
          { type: 'table', head: ['3-cell sum', 'Sets', 'Always in'], rows: comboRows(3, ' · ') },
          { type: 'callout', tone: 'tip', title: 'Reading the table', text: 'Sums near the middle (about 10 for two cells, 15 for three) have the most sets, the ends the fewest. Look for the bold sums at either end first, then use "Always in" to narrow crossing cells. For runs of four or more cells, the smallest and largest sums in the one-set table above are the ones worth knowing.' },
        ],
      },
      {
        id: 'crossing',
        onGamePage: true,
        level: 'beginner',
        title: 'Where an across run meets a down run',
        lead: 'Every white cell belongs to one across run and one down run.',
        blocks: [
          { type: 'p', text: 'A cell can only hold a digit that is a **candidate of both its runs**. When the two runs share just one candidate, the cell is settled.' },
          { type: 'steps', items: [
            { title: 'Across: 17 in two cells', body: 'Only 8 and 9 fit.' },
            { title: 'Down: 16 in two cells', body: 'Only 7 and 9 fit.' },
            { title: 'The crossing cell', body: 'The only digit in both sets is 9, so the cell where they meet is 9.' },
            { title: 'Then the rest of each run', body: 'The other across cell is 17 − 9 = 8, and the other down cell is 16 − 9 = 7.' },
          ] },
          { type: 'p', text: 'This is the core of Kakuro: find the one-set sums, then compare every cell they pass through with the run crossing it.' },
        ],
      },
      {
        id: 'last-cell',
        level: 'intermediate',
        title: 'The last cell of a run, big and small digits',
        blocks: [
          { type: 'cards', items: [
            { title: 'One cell left: subtract', body: 'When only one cell of a run is empty, it is **the sum minus the others**. If that value is already in the run or is not 1–9, something earlier is wrong.' },
            { title: 'Used digits drop out', body: 'If a three-cell run of 12 already holds a 9, the other two cells add to 3: they are 1 and 2. Every digit placed shrinks the sets left.' },
            { title: 'Big sums keep small digits out', body: 'A two-cell 14 takes only 5 and up (5+9, 6+8). The other cells can be at most 9, 8, …, so you can work out the least a cell must hold.' },
            { title: 'Small sums keep big digits out', body: 'A three-cell 9 takes only 6 and below (1+2+6, 1+3+5, 2+3+4). The other cells take at least 1, 2, …, which caps the largest digit.' },
          ] },
        ],
      },
      {
        id: 'example',
        level: 'intermediate',
        title: 'Worked example — a 6×6 from start to finish',
        lead: 'One Easy board solved with only the techniques above.',
        blocks: [
          { type: 'p', text: 'A 6×6 board from the game\'s generator. Cells are named (row, column), counting the clue row and column too, so (1, 1) is the black cell at the top left. An apricot frame marks what each step decides; small digits are notes. The board has one answer and was checked by computer to solve in this order without guessing.' },
          { type: 'figure', node: <KakuroGuideFigure step={0} />, caption: 'The puzzle: sixteen white cells in six across runs and six down runs. Start with the one-set sums.' },
          { type: 'steps', items: exampleSteps([
            { title: 'One-set sums', body: 'The across 17 at (2, 4)·(2, 5) can only be 8+9, and the across 3 at (4, 2)·(4, 3) only 1+2. The down 10 in column 3 has four cells, so it is 1+2+3+4. Note them down.' },
            { title: 'A four-cell 15', body: 'The top of the down 15 in column 5, (2, 5), is 8 or 9, so the three cells below add to 7 or 6 (1+2+4 or 1+2+3): all of them are 1–4. In the across 13 at (4, 5)·(4, 6), that makes (4, 6) at least 9, so **(4, 6) = 9 and (4, 5) = 4**.' },
            { title: 'The 4 picks the set', body: 'With a 4 in the lower three cells of the down 15, they are 1+2+4 (7), so (2, 5) = 15 − 7 = **8**. The across 17 gives (2, 4) = **9**, and the down 10 below it gives (3, 4) = 10 − 9 = **1**. (3, 5) and (5, 5) keep 1 and 2.' },
            { title: 'No repeats in a run', body: 'The down 14 in column 6 gives (5, 6) = 14 − 9 = **5**. Row 3\'s across 16 already has a 1 at (3, 4), so (3, 5), which could be 1 or 2, is **2**, and (5, 5) below it is **1**.' },
            { title: 'Two cells left in a run', body: 'Row 3\'s across 16 leaves (3, 2) + (3, 3) = 16 − 1 − 2 = 13. (3, 3) is 1–4, so it is **4** and (3, 2) is **9**. The down 10 in column 2 gives (4, 2) = 10 − 9 = **1**, and the across 3 gives (4, 3) = **2**.' },
            { title: 'The last sums', body: 'Row 5\'s across 18 leaves (5, 3) + (5, 4) = 18 − 1 − 5 = 12. Column 3 already has 4 and 2, so (5, 3) is 1 or 3, and 1 would need an 11. So **(5, 3) = 3 and (5, 4) = 9**. The last cell of the down 10 is (6, 3) = 10 − 4 − 2 − 3 = **1**, and the across 5 gives (6, 4) = **4**. The down 13 checks out: 9 + 4. Solved!' },
          ]) },
        ],
      },
      {
        id: 'stuck',
        level: 'advanced',
        title: 'When you are stuck',
        blocks: [
          { type: 'list', items: [
            '**Write notes in every cell.** Crossings you miss in your head stand out on paper.',
            'Look for **a digit that fits only one cell of a run**. In a three-cell 7 (1, 2, 4), if only one cell can take the 4, that cell is 4.',
            '**Two cells sharing the same two digits** (both "1 3") mean no other cell of that run can hold 1 or 3.',
            '**Rule out dead sets**: if putting one set in a run would leave a crossing run unable to make its sum, that set is out. The Combos hint already drops sets that clash with placed digits.',
            'Still stuck? Start from another corner. Most corners hide at least one one-set sum.',
          ] },
          { type: 'callout', tone: 'warn', title: 'No guessing', text: 'Every board is made to be solved by logic alone. A guessed digit that looks right often breaks something far away later, and you end up starting over.' },
        ],
      },
    ],
    faq: [
      { q: 'Can a digit repeat in a run?', a: 'No. All digits in one unbroken run across or down must be different. The same digit in different runs is fine.' },
      { q: 'Can I use 0 or numbers above 9?', a: 'No. White cells take 1 to 9 only, so a two-cell run adds to 3–17 and a three-cell run to 6–24.' },
      { q: 'Can a board have more than one answer?', a: 'No. Every PUZZLTHINK Kakuro board has exactly one answer, and the generator checks that it can be reached by logic with no guessing.' },
      { q: 'Does the Combos hint make it too easy?', a: 'It is the combination table you keep beside a paper Kakuro. It never says which digit goes in which cell. Once you are used to it, try solving with it off.' },
      { q: 'Are there rankings or records?', a: 'Yes. In the map challenge a new map you solve becomes yours, and anyone faster takes it. Whoever holds the most maps is #1 and wears the crown. Practice times are not saved as records.' },
      { q: 'How do I carry on with a board?', a: 'The board you are solving is saved on this device. Open the Kakuro page again and it comes back at the same time. Picking another level starts a new board.' },
    ],
    cta: { title: 'Start with an Easy 6×6?', body: 'Keep the combination table at hand and finish your first board. No sign-in needed.', button: 'Play Kakuro' },
  },
};

export default guide;
