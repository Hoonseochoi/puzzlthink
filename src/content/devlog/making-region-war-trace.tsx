// 개발 이야기 #1: the 123 traced clears of the first 슬리더링크 대항전 season. No player names, ids or regions, and on
// purpose no detection thresholds or how the signals are combined (only that several must agree). The appeal path is named.
import type { DevlogArticle } from './types';
import SlitherReplay from '@/components/devlog/SlitherReplay';
import { Formula, PairedBars } from '@/components/devlog/figures';
import { REGION_WAR_BOARD, REGION_WAR_HONEST, REGION_WAR_TRACED } from './data/region-war-replay';

// Distributions from the 12/02 export: 179 clears kept, 123 voided (share of each group, %).
const DIR_BINS = ['0.0–0.1', '0.1–0.2', '0.2–0.3', '0.3–0.4', '0.4–0.5', '0.5–0.6', '0.6–0.7', '0.7–0.8', '0.8–0.9', '0.9–1.0'];
const DIR_H = [0, 7.8, 54.2, 22.9, 8.4, 3.9, 1.7, 0.6, 0.6, 0];
const DIR_T = [0, 0, 0, 8.1, 4.1, 8.1, 9.8, 18.7, 35.0, 16.3];
const FIRST_BINS_KO = ['0–2초', '2–4초', '4–6초', '6–8초', '8–10초', '10–15초', '15–20초', '20–30초', '30초+'];
const FIRST_BINS_EN = ['0–2 s', '2–4 s', '4–6 s', '6–8 s', '8–10 s', '10–15 s', '15–20 s', '20–30 s', '30 s+'];
const FIRST_H = [47.5, 36.3, 3.4, 3.4, 1.1, 1.7, 1.7, 1.7, 3.4];
const FIRST_T = [0.8, 1.6, 16.3, 24.4, 14.6, 18.7, 5.7, 7.3, 10.6];

const D_KO = <>D = max(F, B) / (n − 1)</>;
const D_NOTE_KO = <>F = 바로 앞 선의 <b>다음 변</b>을 그은 횟수, B = <b>이전 변</b>을 그은 횟수(반대 방향). n = 그은 정답 선의 수, L = 고리의 길이.</>;
const D_NOTE_EN = <>F = times the next line was the <b>next edge</b> of the loop after the previous one, B = the same in the other direction. n = correct lines drawn, L = loop length.</>;

const article: DevlogArticle = {
  slug: 'making-region-war-trace',
  category: 'making',
  games: ['slitherlink'],
  playExtras: [{ game: 'slitherlink', sub: '/region', ko: '슬리더링크 지역대항전', en: 'Slitherlink Region War' }],
  published: '2026-12-02',
  updated: '2026-12-02',
  ko: {
    meta: {
      title: '답을 ‘따라 그린’ 123판 — 슬리더링크 지역대항전에서 생긴 일 | 개발 이야기',
      description: '슬리더링크 지역대항전 첫 시즌, 정답을 보고 따라 그린 클리어 123판을 입력 순서만으로 가려낸 과정. 방향 연속도라는 숫자 하나, 같은 판을 푼 두 기록의 복기, 그리고 정답을 서버에만 두고 5초 이탈 규칙을 넣은 이유.',
      keywords: ['슬리더링크', '슬리더링크 지역대항전', '퍼즐 부정행위 탐지', '슬리더링크 풀이 기록', '개발 이야기', 'PUZZLTHINK 개발 노트'],
    },
    title: '답을 ‘따라 그린’ 123판',
    lead: '슬리더링크 지역대항전 첫 시즌에서 생긴 일을 숫자로 따라가 봤어요.',
    intro: [
      '지역대항전 첫 시즌 사흘째, 지도의 절반 가까이가 한 지역 색으로 물들었어요. 11×11 판을 1분 남짓에 푸는 기록이 줄줄이 올라왔고요. 정말 그렇게 빠른 고수가 나타난 걸까요, 아니면 다른 일이 벌어진 걸까요?',
      '이 글은 그 질문에 **입력 기록만으로** 답해 본 개발 이야기예요. 플레이어 이름, 아이디, 지역은 넣지 않았어요. 탐지 기준의 정확한 값과 조합도 일부러 빼 두었어요.',
    ],
    summary: '정답을 보고 따라 그린 클리어 123판을 "선을 그은 순서"만으로 가려낸 과정과, 그 뒤에 바꾼 것들.',
    sections: [
      {
        id: 'solve-vs-know',
        title: '푸는 사람과 아는 사람',
        blocks: [
          { type: 'p', text: '슬리더링크는 숫자 칸 둘레에 선을 그어 하나의 고리를 만드는 퍼즐이에요. 사람은 이 퍼즐을 **국소적으로** 풀어요. 0 주변이나 3이 붙어 있는 곳처럼 확실한 곳부터 선을 긋고, 안 되는 변에는 ✕를 치고, 그렇게 생긴 조각들을 나중에 이어 붙여요. 그래서 보통의 풀이 기록은 판 여기저기에서 조각이 자라나는 모양이 돼요.' },
          { type: 'p', text: '반대로 **답을 이미 아는 사람**은 풀 필요가 없어요. 고리의 한 지점에서 출발해 한 방향으로 쭉 따라 그리면 끝이죠. 이 차이는 "어떤 선을 어떤 순서로 그었는가"에 고스란히 남아요. 서버는 검증을 위해 모든 입력의 순서와 시각을 기록하고 있었고, 그 기록으로 이 차이를 재 보기로 했어요.' },
        ],
      },
      {
        id: 'direction',
        title: '순서를 숫자로 바꾸기',
        blocks: [
          { type: 'p', text: '정답 고리의 변에 한 바퀴 도는 순서대로 0, 1, …, L−1 번호를 붙여요(L은 고리의 길이). 플레이어가 그은 정답 선을 순서대로 e₁, e₂, …, eₙ이라 하면, 바로 다음에 그은 선이 고리에서 **바로 다음 변**인 비율을 잴 수 있어요.' },
          { type: 'figure', wide: true, node: <Formula note={D_NOTE_KO}>방향 연속도 &nbsp;{D_KO}</Formula> },
          { type: 'p', text: '선을 아무렇게나 고르면 D는 거의 0이에요. 다음 선이 하필 바로 옆 변일 확률은 약 2/L이니까요. 고리를 처음부터 끝까지 따라 그리면 D는 1에 가까워져요. 사람의 풀이는 그 사이 어딘가, 조각이 자라는 만큼만 연속적이겠죠.' },
        ],
      },
      {
        id: 'two-hills',
        title: '결과: 두 개의 산',
        blocks: [
          { type: 'p', text: '대항전 첫 시즌의 클리어 기록 가운데 정상으로 남은 **179판**과, 나중에 무효 처리된 **123판**의 D 분포예요.' },
          { type: 'figure', wide: true, node: <PairedBars title="방향 연속도 D의 분포 (각 그룹 안의 비율)" bins={DIR_BINS} a={DIR_H} b={DIR_T} labels={['정상 클리어 179판', '무효 처리된 클리어 123판']} note="정상 기록은 0.2~0.3에 몰려 있고(중앙값 0.27), 무효 기록은 0.8 근처에 몰려 있어요(중앙값 0.80). 두 산이 거의 겹치지 않아요." /> },
          { type: 'p', text: '방향만이 아니에요. 다른 습관들도 같은 이야기를 해요.' },
          { type: 'table', caption: '두 그룹의 중앙값', head: ['지표', '정상', '무효'], rows: [
            ['첫 입력까지 걸린 시간', '2초', '9초'],
            ['✕ 표시 개수', '42개', '0개'],
            ['✕를 하나도 안 쓴 판의 비율', '9%', '87%'],
            ['3초 넘게 멈춘 횟수', '34번', '1번'],
            ['1초에 긋는 정답 선', '0.38개', '1.69개'],
            ['틀린 선', '38개', '6개'],
            ['첫 정답 선의 위치 (0 = 맨 위, 1 = 맨 아래)', '0.70', '0.09'],
          ] },
          { type: 'figure', wide: true, node: <PairedBars title="첫 입력까지 걸린 시간" bins={FIRST_BINS_KO} a={FIRST_H} b={FIRST_T} labels={['정상 클리어', '무효 처리된 클리어']} note="정상 플레이어의 84%는 판이 열리고 4초 안에 첫 입력을 해요. 무효 기록은 대부분 4~15초를 기다린 뒤에 시작해요. 답을 받아 오는 시간으로 보여요." /> },
        ],
      },
      {
        id: 'replay',
        title: '복기: 같은 판, 두 개의 손',
        blocks: [
          { type: 'p', text: '아래는 **같은 11×11 판**을 푼 실제 기록 두 개를, 서버에 남은 입력 그대로 다시 그린 거예요. 왼쪽은 정상 고수의 기록, 오른쪽은 무효 처리된 기록이에요. 선의 색은 **그은 순서**예요. 먼저 그은 선일수록 밝고, 나중일수록 진해요. 회색 ✕는 ✕ 표시예요.' },
          { type: 'figure', wide: true, node: <SlitherReplay locale="ko" board={REGION_WAR_BOARD} runs={[{ label: '정상 고수 · 1:51', tone: 'honest', ...REGION_WAR_HONEST }, { label: '무효 처리된 기록 · 0:52', tone: 'traced', ...REGION_WAR_TRACED }]} /> },
          { type: 'p', text: '왼쪽은 여기저기에서 조각이 생기고, ✕로 안 되는 변을 지워 가며 조각들이 이어져요. 오른쪽은 시작한 곳에서부터 색이 한 방향으로 고르게 짙어져요. 고리를 따라 한 바퀴 돈 거예요.' },
        ],
      },
      {
        id: 'robot',
        title: '로봇이었을까?',
        blocks: [
          { type: 'p', text: '아니었어요. 자동 입력 프로그램이라면 선 사이 간격이 거의 일정하고 실수가 없어야 해요. 무효 기록의 간격은 들쭉날쭉했고(간격의 변동계수 1.28), 잘못 그은 선을 1초쯤 뒤에 지우는 사람다운 실수도 있었어요. 도전 중에 다른 화면에 다녀온 기록이 63%(정상은 23%)였다는 점까지 합치면, 가장 그럴듯한 설명은 이거예요. **다른 화면에 띄운 정답(AI나 풀이 도구가 준)을 보고 손으로 옮겨 그렸다.**' },
        ],
      },
      {
        id: 'what-we-did',
        title: '그래서 무엇을 했나',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: '기록 정리', title: '123판 무효, 지도 다시 계산', body: '다섯 계정의 클리어 123판을 무효 처리했어요. 기록은 지우지 않고 "실패"로 표시해서, 잘못된 판정이 있으면 되돌릴 수 있게 했어요. 그다음 남은 정상 기록만 끝난 순서대로 처음부터 다시 적용해 지도를 새로 계산했어요. 이 계산이 맞는지 보려고 먼저 아무것도 무효로 하지 않은 채 다시 계산해 봤고, 지도 121칸이 한 칸도 다르지 않게 나왔어요.' },
            { tag: '구멍 막기', title: '정답은 서버에만, 5초 이탈 규칙', body: '전에는 브라우저가 판을 직접 만들었기 때문에 정답이 브라우저 메모리 안에 있었어요. 지금은 서버가 숫자만 보내고 정답은 서버에만 있어요. 대항전 도중 탭이나 창을 5초 넘게 떠나면 그 판은 인정되지 않고, 떠나 있는 동안은 판이 가려져요. 그리고 위에서 본 순서의 흔적을 서버가 매 판 확인해요.' },
            { tag: '공개하지 않는 것', title: '기준의 정확한 값', body: '어떤 값을 넘으면 걸리는지는 밝히지 않아요. 기준을 알면 피해 가기 쉬워지니까요. 대신 걸린 판의 결과 화면에는 언제나 **「오류 제보하기」** 버튼이 있고, 제보가 들어오면 사람이 직접 기록을 확인해요. 일종의 이의 신청이에요.' },
          ] },
        ],
      },
      {
        id: 'fair',
        title: '고수는 억울하지 않을까',
        blocks: [
          { type: 'p', text: '정상 고수도 가끔은 한 판을 거의 한 방향으로 그려요. 실제로 정상 기록 가운데에도 정답 선을 거의 끊김 없이 이어서 그린 판이 한 판 있었어요. 판이 우연히 그렇게 풀리는 모양일 수도 있으니까요. 그래서 판정은 **한 가지 신호로 하지 않아요.** 여러 습관이 함께 맞아떨어질 때만 보류하고, 지금까지 쌓인 정상 기록 4,000여 판에 시험해서 걸리는 판이 없도록 기준을 맞췄어요.' },
          { type: 'callout', tone: 'note', title: '내 기록이 걸렸다면', text: '결과 화면의 **「오류 제보하기」** 버튼을 눌러 주세요. 사람이 기록을 다시 보고, 판정이 틀렸으면 기록과 지도를 되돌려요.' },
        ],
      },
      {
        id: 'closing',
        title: '맺으며',
        blocks: [
          { type: 'p', text: '퍼즐을 푸는 과정에는 사람마다 지문 같은 습관이 남아요. 이번 일은 그 습관이 얼마나 뚜렷한지 보여 줬어요. 다음 시즌 지도는 다시 비어 있어요. 이번에는 진짜 실력으로 칠해 주세요.' },
          { type: 'p', text: '그 "실력"이 정확히 무엇인지는 다음 글에서 다뤄요. 실제 클리어 2,500여 판의 모든 수를 규칙별로 나눠, 잘 푸는 사람들이 어떤 순서로 판을 공략하는지 살펴봤어요.' },
        ],
      },
    ],
    sources: [
      '대항전 1시즌(2026-11-30~12-02) 클리어 기록의 입력 순서·시각 집계, 2026-12-02 기준. 정상 179판, 무효 123판. 개인을 알아볼 수 있는 정보는 쓰지 않았어요.',
      '복기 데이터: 같은 판을 푼 두 기록의 입력(변 번호, 선/✕, 시각)만 남긴 것.',
      '커밋 98f3efb (#425, 시즌 다시 계산), 8226f60 (#426, 무효 계정 보류), ddc5afb (#427, 정답을 서버에만, 5초 이탈 규칙, 순서 확인)',
      '탐지 기준의 값과 신호를 묶는 방식은 일부러 적지 않았어요.',
    ],
  },
  en: {
    meta: {
      title: 'The 123 clears that traced the answer — what happened in the Slitherlink Region War | Making of',
      description: 'How 123 Slitherlink Region War clears that copied the answer were told apart from real solves using nothing but the order of the moves: one number (direction continuity), a side-by-side replay of two runs on the same board, and why the answer now lives only on the server.',
      keywords: ['Slitherlink', 'Slitherlink Region War', 'puzzle cheat detection', 'Slitherlink replay', 'making of', 'PUZZLTHINK dev notes'],
    },
    title: 'The 123 clears that traced the answer',
    lead: 'What happened in the first Slitherlink Region War season, followed through the numbers.',
    intro: [
      'Three days into the first Region War season, nearly half the map had turned one region’s colour. Clears of an 11×11 board in barely a minute kept coming in. Had a new expert really shown up, or was something else going on?',
      'This note answers that question **from the move logs alone**. No player names, ids or regions are in it, and the exact detection thresholds and how they combine are left out on purpose.',
    ],
    summary: 'How 123 clears that traced a copied answer were told apart by the order of their lines alone, and what changed afterwards.',
    sections: [
      {
        id: 'solve-vs-know',
        title: 'Solving versus knowing',
        blocks: [
          { type: 'p', text: 'Slitherlink asks for one closed loop drawn around the numbered cells. People solve it **locally**: they draw the sure lines first, around a 0 or a pair of 3s, cross out sides that cannot be used, and join the pieces later. A normal solve therefore grows fragments all over the board.' },
          { type: 'p', text: 'Someone who **already knows the answer** does not need to solve anything. They start at one point of the loop and follow it round in one direction. That difference is written into "which line was drawn when". The server logs the order and time of every input for verification, so we measured it.' },
        ],
      },
      {
        id: 'direction',
        title: 'Turning order into a number',
        blocks: [
          { type: 'p', text: 'Number the answer loop’s edges 0, 1, …, L−1 in the order you meet them going round (L is the loop length). If a player’s correct lines were drawn in the order e₁, e₂, …, eₙ, we can count how often the next line drawn was **the very next edge** of the loop.' },
          { type: 'figure', wide: true, node: <Formula note={D_NOTE_EN}>Direction continuity &nbsp;{D_KO}</Formula> },
          { type: 'p', text: 'Pick lines at random and D is close to 0: the chance that the next line happens to be the neighbouring edge is about 2/L. Follow the loop from start to end and D approaches 1. A human solve lands somewhere in between, as continuous as its fragments are long.' },
        ],
      },
      {
        id: 'two-hills',
        title: 'The result: two hills',
        blocks: [
          { type: 'p', text: 'D across the first season’s clears: the **179** that stood, and the **123** that were later voided.' },
          { type: 'figure', wide: true, node: <PairedBars title="Direction continuity D (share within each group)" bins={DIR_BINS} a={DIR_H} b={DIR_T} labels={['Clears kept (179)', 'Clears voided (123)']} note="Kept clears bunch around 0.2–0.3 (median 0.27); voided ones around 0.8 (median 0.80). The two hills barely overlap." /> },
          { type: 'p', text: 'Direction is not the only tell. Other habits say the same thing.' },
          { type: 'table', caption: 'Medians of the two groups', head: ['Measure', 'Kept', 'Voided'], rows: [
            ['Time to the first input', '2 s', '9 s'],
            ['✕ marks', '42', '0'],
            ['Share of clears with no ✕ at all', '9%', '87%'],
            ['Pauses longer than 3 s', '34', '1'],
            ['Correct lines per second', '0.38', '1.69'],
            ['Wrong lines', '38', '6'],
            ['Row of the first correct line (0 = top, 1 = bottom)', '0.70', '0.09'],
          ] },
          { type: 'figure', wide: true, node: <PairedBars title="Time to the first input" bins={FIRST_BINS_EN} a={FIRST_H} b={FIRST_T} labels={['Clears kept', 'Clears voided']} note="84% of honest players make their first input within 4 s of the board opening. Most voided runs waited 4–15 s before starting — about the time it takes to fetch an answer." /> },
        ],
      },
      {
        id: 'replay',
        title: 'Replay: one board, two hands',
        blocks: [
          { type: 'p', text: 'Below are two real runs on **the same 11×11 board**, redrawn from the inputs the server kept. Left: an honest expert. Right: a voided run. Line colour shows **drawing order** — lighter is earlier, darker is later. Grey ✕ are ✕ marks.' },
          { type: 'figure', wide: true, node: <SlitherReplay locale="en" board={REGION_WAR_BOARD} runs={[{ label: 'Honest expert · 1:51', tone: 'honest', ...REGION_WAR_HONEST }, { label: 'Voided run · 0:52', tone: 'traced', ...REGION_WAR_TRACED }]} /> },
          { type: 'p', text: 'On the left, fragments appear all over the board and join up as ✕ rule sides out. On the right, the colour deepens evenly in one direction from where it began: a walk once round the loop.' },
        ],
      },
      {
        id: 'robot',
        title: 'Was it a bot?',
        blocks: [
          { type: 'p', text: 'No. An auto-input program would draw at an almost even pace and make no mistakes. The voided runs’ gaps were uneven (coefficient of variation 1.28), and they had human slips such as a wrong line erased a second later. Add that 63% of them left the screen during the challenge (23% of honest runs) and the likeliest story is this: **an answer shown on another screen (from an AI or a solver tool), copied by hand.**' },
        ],
      },
      {
        id: 'what-we-did',
        title: 'What we did',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: 'Records', title: '123 clears voided, the map recomputed', body: 'The 123 clears of five accounts were voided. They were marked "failed" rather than deleted, so a wrong call can be undone. Then the remaining clears were replayed from scratch in the order they finished to rebuild the map. To check the rebuild itself, we first ran it with nothing voided: all 121 map cells came out exactly as before.' },
            { tag: 'The hole', title: 'Answer on the server only; a 5-second leave rule', body: 'The browser used to build the board itself, so the answer sat in browser memory. Now the server sends only the numbers and keeps the answer. Leaving the tab or window for more than 5 seconds during a Region War board voids that board, and the board is hidden while you are away. And the server checks every run for the ordering trail shown above.' },
            { tag: 'Kept private', title: 'The exact thresholds', body: 'We do not publish which values trip the check — knowing them makes it easy to dodge. Instead, the result screen of every held run has a **Report an error** button — an appeal — and a person reviews the record when it is used.' },
          ] },
        ],
      },
      {
        id: 'fair',
        title: 'Is this unfair to experts?',
        blocks: [
          { type: 'p', text: 'Honest experts sometimes draw a board almost in one direction too. One honest clear in this set did exactly that — some boards simply unravel that way. So the call is **never made on one signal**. A run is held only when several habits line up, and the rule was tuned so that none of the 4,000-odd honest clears on record trips it.' },
          { type: 'callout', tone: 'note', title: 'If your run was held', text: 'Press **Report an error** on the result screen. A person looks at the record again, and if the call was wrong, the record and the map are restored.' },
        ],
      },
      {
        id: 'closing',
        title: 'Closing',
        blocks: [
          { type: 'p', text: 'Solving leaves habits as personal as fingerprints, and this episode showed how distinct they are. Next season’s map starts empty again. Colour it in with the real thing.' },
          { type: 'p', text: 'What "the real thing" looks like is the next note: every move of 2,500-odd real clears, sorted by the rule that forced it, and the order strong players attack a board in.' },
        ],
      },
    ],
    sources: [
      'Input order and timing of Region War season 1 clears (2026-11-30 to 12-02), taken 2026-12-02: 179 kept, 123 voided. Nothing that identifies a person is used.',
      'Replay data: the inputs (edge number, line/✕, time) of two runs on the same board, and nothing else.',
      'Commits 98f3efb (#425, season rebuild), 8226f60 (#426, holding voided accounts), ddc5afb (#427, answer on the server only, 5-second leave rule, ordering check)',
      'The threshold values and how the signals are combined are deliberately left out.',
    ],
  },
};

export default article;
