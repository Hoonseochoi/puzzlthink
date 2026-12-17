// 개발 이야기: 누리카베, 히토리 and 켄켄 went in on the same night (12/11) on the shared map-challenge pipeline: a
// self-contained engine, a check script that replays a move log on the server's terms, a pool of seeds, a migration that
// patches the shared game lists, and the shared page code (challenge, rooms, replay, guide).
// Numbers: scripts/{nurikabe,hitori,kenken}/check.ts 50, run 2026-12-17 KST (times on the build machine).
// Challenge time floors and the cheat checks are deliberately left out. Scheduled: goes live 2026-12-19 KST.
import type { DevlogArticle } from './types';
import { CodeFigure, TryLinks } from '@/components/devlog/NewGameFigures';

type Loc = 'ko' | 'en';

const POOL_CODE = `nurikabe: { size: nurikabe.NURI_CHALLENGE_SIZE, answer: (seed) => nurikabe.encodeCells(nurikabe.generate(nurikabe.NURI_CHALLENGE_SIZE, seed).answer) },
hitori: { size: hitori.HITORI_CHALLENGE_SIZE, answer: (seed) => hitori.encodeCells(hitori.generate(hitori.HITORI_CHALLENGE_SIZE, seed).answer) },
kenken: { size: kenken.KENKEN_CHALLENGE_SIZE, answer: (seed) => kenken.encodeCells(kenken.generate(kenken.KENKEN_CHALLENGE_SIZE, seed).answer) },`;

// check.ts 50 (2026-12-17): game|size, ko|en what is counted, mean, what-ifs (mean), ms per board (median)
const CHECK = [
  ['누리카베|Nurikabe', '6×6', '숫자|numbers', '6.4', '0.0', '1.3'],
  ['누리카베|Nurikabe', '8×8', '숫자|numbers', '11.1', '0.4', '6.8'],
  ['누리카베|Nurikabe', '10×10', '숫자|numbers', '16.6', '4.5', '77.7'],
  ['히토리|Hitori', '6×6', '돌|stones', '10.1', '0.0', '0.2'],
  ['히토리|Hitori', '8×8', '돌|stones', '18.2', '0.1', '0.4'],
  ['히토리|Hitori', '10×10', '돌|stones', '28.6', '0.2', '5.6'],
  ['켄켄|KenKen', '4×4', '케이지|cages', '6.9', '0.0', '0.3'],
  ['켄켄|KenKen', '5×5', '케이지|cages', '9.5', '0.0', '0.5'],
  ['켄켄|KenKen', '6×6', '케이지|cages', '13.6', '1.8', '15.2'],
];
/** Puzzle and size in one column, so the table fits a phone. */
const checkRows = (loc: 0 | 1) => CHECK.map(([game, size, what, mean, probes, ms]) => [`${game.split('|')[loc]} ${size}`, `${mean} ${what.split('|')[loc]}`, probes, ms]);

const tryIt = (loc: Loc) => (
  <TryLinks links={[
    { href: '/kenken', label: loc === 'ko' ? '켄켄' : 'KenKen', color: '#f2e14a' },
    { href: '/hitori', label: loc === 'ko' ? '히토리' : 'Hitori', color: '#d977ff' },
    { href: '/nurikabe', label: loc === 'ko' ? '누리카베' : 'Nurikabe', color: '#8fe05a' },
  ]} />
);

const article: DevlogArticle = {
  slug: 'making-three-map-puzzles',
  category: 'making',
  games: ['kenken', 'hitori', 'nurikabe'],
  published: '2026-12-19',
  publishAt: '2026-12-19',
  updated: '2026-12-19',
  ko: {
    meta: {
      title: '켄켄·히토리·누리카베 개발기 — 맵 뺏기 퍼즐 세 개를 하룻밤에 추가한 방법 | 개발 노트',
      description: '12월 11일 새벽, 맵 뺏기 챌린지가 있는 논리 퍼즐 켄켄·히토리·누리카베가 한꺼번에 들어왔어요. 엔진 하나, 검산 스크립트, 퍼즐 풀, 공용 표를 고치는 마이그레이션, 공용 화면으로 이어지는 논리 퍼즐 파이프라인을 정리했어요.',
      keywords: ['켄켄', '히토리', '누리카베', '맵 뺏기', '논리 퍼즐 생성기', '퍼즐 풀', '개발 노트'],
    },
    title: '켄켄·히토리·누리카베 — 맵 뺏기 퍼즐 세 개를 한 번에',
    lead: '퍼즐 하나를 더하는 데 필요한 건 엔진 하나와 검산 하나예요. 나머지는 이미 있어요.',
    intro: [
      '12월 11일 새벽, 논리 퍼즐 세 개가 30분 사이에 들어왔어요. 2시 13분에 **누리카베**(섬 만들기), 2시 39분에 **히토리**와 **켄켄**이요. 셋 다 처음부터 연습 판, 새로운 맵·맵 뺏기 챌린지, 랭킹과 왕관, 친구 대결과 오픈 대결, 플레이 영상으로 배우기, 그림 공략까지 갖추고 열렸어요.',
      '이게 가능했던 건 슬리더링크 맵 챌린지에서 시작해 마슈·노노그램·스타배틀·비나이로로 넓혀 온 **공용 파이프라인**이 있어서예요. 이 글은 새 퍼즐 하나가 그 파이프라인에 올라타는 과정을, 세 퍼즐이 각자 다르게 풀어야 했던 부분과 함께 정리한 개발 노트예요.',
    ],
    summary: '하룻밤에 세 퍼즐: 엔진 → 검산 스크립트 → 퍼즐 풀 → 공용 표 마이그레이션 → 공용 화면. 퍼즐마다 달랐던 규칙과 "만약에"의 사다리.',
    sections: [
      {
        id: 'pipeline',
        title: '퍼즐 하나가 올라타는 길',
        lead: '공용 파이프라인은 다섯 단계예요. 새로 짜는 건 앞의 두 단계가 거의 전부예요.',
        blocks: [
          { type: 'steps', items: [
            { title: '엔진', body: '`src/lib/nurikabe.ts`처럼 퍼즐 하나에 파일 하나예요. 규칙 검사, 사람처럼 푸는 풀이기, 답을 세는 탐색, 시드로 판을 만드는 생성기가 들어 있어요. **다른 파일을 하나도 불러오지 않아서** 브라우저와 서버용 스크립트가 같은 코드를 그대로 돌려요. 그래서 같은 시드면 어디서나 같은 판이 나와요.' },
            { title: '검산 스크립트', body: '`scripts/<퍼즐>/check.ts`. 작은 판에서는 가능한 모든 답을 다 세어 풀이기와 맞춰 보고, 생성기가 만든 판은 답이 정확히 하나인지, 사람처럼 넣은 수 기록을 서버 방식으로 다시 재생하면 정답에 닿는지까지 확인해요(아래에서 자세히).' },
            { title: '퍼즐 풀', body: '`scripts/logic-pool.ts`가 시드 수천 개로 판을 만들어 (게임, 시드, 크기, 정답 문자열) 줄로 내보내요. 이걸 서버의 퍼즐 풀 표에 넣어 두면, 새로운 맵을 펼칠 때 아직 아무도 쓰지 않은 판이 하나 나와요.' },
            { title: '마이그레이션', body: '챌린지 표들은 모든 논리 퍼즐이 같이 써요. 새 퍼즐은 게임 이름 목록에 이름 하나를 더하는 일이에요. 퍼즐 풀·맵·기록·하루 판수 표의 검사 조건, 챌린지 시작, 랭킹, 왕관 갱신 같은 함수들이요.' },
            { title: '공용 화면', body: '챌린지 화면, 맵 뺏기 목록, 친구·오픈 대결 방, 플레이 영상 재생기, 그림 공략 페이지가 이미 있어요. 새 퍼즐은 판 그리는 컴포넌트 하나와 각 화면에 이름 한 줄을 보태요.' },
          ] },
          { type: 'figure', node: <CodeFigure file="scripts/logic-pool.ts" code={POOL_CODE} />, wide: true, caption: '퍼즐 풀에 들어가는 세 퍼즐. 브라우저가 쓰는 생성기를 그대로 불러서 정답 문자열을 만들어요.' },
          { type: 'p', text: '마이그레이션에는 작은 장치가 하나 있어요. 같은 함수를 다른 작업이 동시에 고치고 있을 수 있어서, 함수를 통째로 다시 쓰지 않고 **지금 서버에 있는 정의에서 게임 목록 부분만** 찾아 바꿔요. 바꿀 글자를 못 찾으면 마이그레이션이 멈추고, 이미 이름이 들어 있으면 건너뛰어요. 그래서 두 번 돌려도 결과가 같아요. 켄켄 마이그레이션은 히토리가 더한 자리를 기준으로 붙어서, 히토리 다음에 적용하도록 순서가 정해져 있어요.' },
        ],
      },
      {
        id: 'replay',
        title: '서버는 수 기록을 다시 재생해요',
        blocks: [
          { type: 'p', text: '챌린지에서 판을 다 풀면, 화면은 "다 풀었어요" 한마디가 아니라 **수 기록 전체**(어느 칸을, 무엇으로, 몇 밀리초에)를 보내요. 서버는 빈 판에서 그 기록을 처음부터 다시 두어 보고, 마지막 모습이 저장된 정답과 같을 때만 성공으로 쳐요. 시계도 서버가 재요.' },
          { type: 'p', text: '누리카베와 히토리는 이 재생에 손댈 게 없었어요. 칸마다 0(빈칸)·1(돌)·2(점이나 동그라미)이고, 정답과 비교할 때는 돌만 보면 되니까요. **켄켄은 달랐어요.** 칸에 1부터 6까지 숫자가 들어가니, 수 기록 검사가 퍼즐 크기만큼의 숫자를 받아들이고 정답과는 숫자 그대로 비교하도록 켄켄 갈래를 따로 넣었어요.' },
          { type: 'p', text: '그래서 검산 스크립트에는 **사람처럼 둔 수 기록**을 만들어 서버와 같은 규칙으로 재생하는 검사가 있어요. 누리카베는 탭·점·끌기와 잘못 놓았다가 거둔 돌, 히토리는 돌과 동그라미와 거둔 돌, 켄켄은 숫자 입력과 고쳐 쓴 숫자와 지운 칸을 섞어요. 그 기록이 정답에 닿아야 하고, **마지막 수 하나 전에는 정답이 아니어야** 해요. 마지막 한 수가 판을 끝낸다는 걸 확인하는 거예요.' },
        ],
      },
      {
        id: 'rules',
        title: '세 퍼즐이 각자 풀어야 했던 것',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: '누리카베', title: '섬과 바다', body: '숫자마다 그 크기의 섬이 하나, 돌(바다)은 모두 이어져야 하고, 돌로 꽉 찬 2×2는 안 돼요. 생성기는 바다를 한 칸에서 키워 가며 2×2가 생기지 않게 하고, 섬 크기의 상한과 **한 칸짜리 섬의 개수**에 상한을 둬요. 1은 공짜 단서라서, 많으면 판이 싱거워져요.' },
            { tag: '히토리', title: '겹친 숫자만 덮어요', body: '줄마다 같은 숫자가 두 번 남지 않게 덮고, 돌끼리 붙으면 안 되고, 남은 칸은 한 덩어리여야 해요. 여기에 규칙 하나를 더 썼어요. **겹친 숫자만 덮을 수 있어요.** 앱들이 흔히 쓰는 규칙인데, 이게 없으면 괜히 덮어도 되는 칸이 생겨서 답이 여러 개가 되기 쉬워요. 덕분에 "가로세로에 짝이 없는 숫자는 남긴다"는 첫 수도 생겨요.' },
            { tag: '켄켄', title: '라틴 방진과 케이지', body: '줄마다 1–N이 한 번씩, 케이지는 덧셈·뺄셈·곱셈·나눗셈 목표를 맞춰요. 생성기는 무작위 라틴 방진을 만들고(순환 방진을 섞은 뒤 2×2 교환을 여러 번), 판을 1–4칸 케이지로 나눠 연산을 붙여요. 뺄셈과 나눗셈은 두 칸 케이지에만 붙어요.' },
          ] },
          { type: 'p', text: '세 생성기 모두 라이트업과 같은 틀이에요. 정답을 먼저 심고, 사람처럼 푸는 풀이기가 그 크기에 허용된 "만약에" 횟수 안에서 끝까지 풀 때만 판으로 내보내요. 모든 수가 강제이니, 끝까지 풀린 판은 답이 하나뿐이에요. 크기마다 이 "만약에"의 사다리가 달라요.' },
          { type: 'list', items: [
            '**누리카베** 6×6은 기본 규칙만, 8×8은 두 번까지, 10×10(챌린지)은 **적어도 두 번** 필요해요.',
            '**히토리** 6×6은 기본 규칙만, 8×8은 두 번까지, 10×10(챌린지)은 "덮으면 남은 칸이 갈라진다"는 수나 "만약에" 같은 **어려운 수가 꼭 하나** 들어가야 해요.',
            '**켄켄** 4×4와 5×5는 기본 규칙만, 6×6(챌린지)은 **"만약에"가 적어도 한 번** 필요해요.',
          ] },
          { type: 'table', head: ['판', '평균', '만약에', 'ms'], rows: checkRows(0), caption: '검산 스크립트로 크기마다 50판, 2026-12-17. 평균은 숫자·돌·케이지 수, 만약에도 평균, ms는 판 하나 만드는 시간의 중앙값. 히토리의 "어려운 수"는 6×6에서 33판, 8×8에서 45판, 10×10에서 50판 모두에 들어 있었어요.' },
          { type: 'p', text: '작은 판의 완전 검사도 퍼즐마다 달라요. 누리카베는 4×4 판의 돌 무늬 2¹⁶가지를 모두, 히토리는 4×4·5×5 판의 모든 돌 무늬를, 켄켄은 3×3·4×4의 **모든 라틴 방진**을 무작위 케이지 판에 대 봐요. 세 퍼즐 모두 답이 없는 판, 여러 개인 판까지 개수가 풀이기와 정확히 맞았어요.' },
        ],
      },
      {
        id: 'shared',
        title: '같이 쓰는 것, 새로 만든 것',
        blocks: [
          { type: 'p', text: '세 퍼즐이 각자 만든 건 판 그리는 컴포넌트와 공략 그림 정도예요. 숫자를 흰 바둑알 위에 적은 **숫자 돌**은 누리카베 때 처음 만들었고, 히토리와 켄켄이 그대로 이어 썼어요. 사이트 아이콘이 바둑알이라 퍼즐들도 같은 재료로 맞췄어요.' },
          { type: 'list', items: [
            '**입력은 퍼즐마다.** 누리카베는 탭할 때마다 돌 → 점(땅) → 빈칸, 히토리는 돌 → 동그라미(남김) → 빈칸, 둘 다 끌면 같은 표시를 칠해요. 켄켄은 칸을 고르고 숫자판으로 넣고, 메모 모드에서는 작은 후보 숫자를 적어요.',
            '**틀린 곳 표시도 퍼즐마다.** 누리카베는 꽉 찬 2×2, 히토리는 붙은 돌이나 남은 칸을 가르는 돌, 켄켄은 줄에 겹친 숫자와 목표를 못 맞춘 케이지가 찡그려요.',
            '**플레이 영상으로 배우기**는 풀이기가 둔 수를 순서대로 재생하고, 수마다 이유를 말풍선으로 달아요. 히토리라면 "같은 숫자 둘 사이에 낀 칸이에요. 여기를 덮으면 양쪽이 다 남아 겹치니 남겨요" 같은 식이에요.',
            '**왕관.** 랭킹 1위는 그 퍼즐의 판을 새긴 바둑알 왕관 아이콘을 받아요.',
          ] },
          { type: 'callout', tone: 'note', title: '같은 코드라서 같이 고쳐져요', text: '세 퍼즐이 화면 코드를 같이 쓰니, 하나에서 찾은 문제는 셋 모두에서 고쳐져요. 12월 17일에 켄켄 맵 뺏기에서 고친 시간 계산 문제가 히토리와 누리카베, 다른 논리 퍼즐에도 함께 적용된 것도 그래서예요.' },
        ],
      },
      {
        id: 'try',
        title: '직접 해 보기',
        blocks: [
          { type: 'p', text: '처음이라면 연습의 가장 작은 판(켄켄 4×4, 히토리·누리카베 6×6)부터 풀어 보세요. 기본 규칙만으로 풀리는 크기예요. 익숙해지면 챌린지에서 새 맵을 차지하거나, 남의 맵을 더 빨리 풀어 빼앗아 보세요.' },
          { type: 'figure', node: tryIt('ko'), wide: true },
        ],
      },
    ],
    sources: [
      '`src/lib/nurikabe.ts`, `src/lib/hitori.ts`, `src/lib/kenken.ts` — 엔진(풀이기, 탐색, 생성기와 LADDER)',
      '`scripts/nurikabe/check.ts`, `scripts/hitori/check.ts`, `scripts/kenken/check.ts` — 크기마다 50판, 2026-12-17 실행',
      '`scripts/logic-pool.ts` — 퍼즐 풀, `src/lib/logicPuzzles.ts` — 퍼즐 공용 인터페이스, `src/lib/logicReplay.ts` — 플레이 영상의 설명',
      '`supabase/migrations/20271221200000_nurikabe.sql`, `20271221210000_hitori.sql`, `20271221220000_kenken.sql` — 공용 표와 함수에 게임 더하기',
      '커밋 a99c4a51 (12/11 02:13 누리카베), 4e9dc762 (02:39 히토리), 3e1fefda (02:39 켄켄)',
      '챌린지 기록의 최소 시간과 부정행위 판정 방법은 일부러 적지 않았어요.',
    ],
  },
  en: {
    meta: {
      title: 'Making KenKen, Hitori and Nurikabe — three map-challenge puzzles in one night | Devlog',
      description: 'In the early hours of 11 December three logic puzzles with map challenges went in at once: KenKen, Hitori and Nurikabe. These notes walk through the shared pipeline: one engine, a checking script, a puzzle pool, a migration that patches the shared tables, and the shared pages.',
      keywords: ['KenKen', 'Hitori', 'Nurikabe', 'map challenge', 'logic puzzle generator', 'puzzle pool', 'devlog'],
    },
    title: 'KenKen, Hitori and Nurikabe — three map puzzles at once',
    lead: 'Adding a puzzle takes one engine and one checking script. The rest is already there.',
    intro: [
      'In the early hours of 11 December three logic puzzles went in within half an hour: **Nurikabe** at 02:13, **Hitori** and **KenKen** at 02:39. All three opened with practice boards, new-map and map-steal challenges, rankings and crowns, friend and open matches, the "learn from a replay" player and an illustrated guide.',
      'That was possible because of a **shared pipeline**, which began with the Slitherlink map challenge and grew through Masyu, Nonogram, Star Battle and Binairo. These notes follow a new puzzle onto that pipeline, and what each of the three had to solve its own way.',
    ],
    summary: 'Three puzzles in one night: engine → checking script → puzzle pool → shared-table migration → shared pages. The rules that differed, and each size\'s "what if" ladder.',
    sections: [
      {
        id: 'pipeline',
        title: 'How a puzzle gets on board',
        lead: 'The shared pipeline has five stages. Almost all the new code is in the first two.',
        blocks: [
          { type: 'steps', items: [
            { title: 'The engine', body: 'One file per puzzle, like `src/lib/nurikabe.ts`: the rule check, a human-style solver, a search that counts answers, and a generator that builds a board from a seed. It **imports nothing**, so the browser and the server-side scripts run the very same code, and a seed gives the same board everywhere.' },
            { title: 'The checking script', body: '`scripts/<puzzle>/check.ts`. On small boards it counts every possible answer and compares with the solver; on generated boards it checks there is exactly one answer, and that a human-like move log replayed the server\'s way reaches the answer (more below).' },
            { title: 'The puzzle pool', body: '`scripts/logic-pool.ts` builds boards for thousands of seeds and writes them as (game, seed, size, answer string) rows. Loaded into the server\'s pool table, they are what a new map draws from: each new map takes a board nobody has used yet.' },
            { title: 'The migration', body: 'Every logic puzzle shares the challenge tables. A new puzzle means adding its name to the game lists: the checks on the pool, map, record and daily-play tables, and functions such as starting a challenge, the ranking and the crown update.' },
            { title: 'The shared pages', body: 'The challenge screen, the map-steal list, friend and open rooms, the replay player and the illustrated guide page already exist. A new puzzle adds one board component and one line to each of them.' },
          ] },
          { type: 'figure', node: <CodeFigure file="scripts/logic-pool.ts" code={POOL_CODE} />, wide: true, caption: 'The three puzzles in the pool script. It calls the same generators the browser uses to make each answer string.' },
          { type: 'p', text: 'The migrations have one small trick. Another piece of work may be changing the same functions at the same time, so instead of rewriting a function they **find the game list in the definition live on the server and change only that**. If the text is not found the migration stops; if the name is already there it is skipped, so running it twice changes nothing. The KenKen migration anchors on the entries Hitori added, so it has to run after Hitori\'s.' },
        ],
      },
      {
        id: 'replay',
        title: 'The server replays the move log',
        blocks: [
          { type: 'p', text: 'When you finish a challenge board, the page does not just say "solved". It sends **the whole move log** (which cell, set to what, at how many milliseconds). The server plays it back from an empty board and counts the clear only if the final board matches the stored answer. The server keeps the clock as well.' },
          { type: 'p', text: 'Nurikabe and Hitori needed no change here: each cell is 0 (empty), 1 (stone) or 2 (a dot or a ring), and only stones are compared with the answer. **KenKen was different.** Its cells hold 1 to 6, so the move check gained a KenKen branch that accepts numbers up to the board size and compares them with the answer digit for digit.' },
          { type: 'p', text: 'So each checking script builds **a move log the way a person makes one** and replays it on the server\'s terms. For Nurikabe that mixes taps, dots, drags and a stone taken back; for Hitori stones, rings and a stone taken back; for KenKen typed numbers, an overwritten number and a cleared cell. The log must reach the answer, and the board **one move before the end must not be solved**: the last move is what finishes it.' },
        ],
      },
      {
        id: 'rules',
        title: 'What each puzzle had to solve',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: 'Nurikabe', title: 'Islands and sea', body: 'Each number sits in an island of that size, all the stones (the sea) are connected, and no 2×2 block is all stone. The generator grows the sea from one cell without ever making a 2×2, and caps both the island size and **the number of one-cell islands**: a 1 is a free clue, and too many make a board flat.' },
            { tag: 'Hitori', title: 'Only repeats are covered', body: 'Cover cells so no number repeats in a line, stones never touch, and the uncovered cells stay in one piece. We added one more rule: **only a repeated number may be covered**. Apps commonly use it; without it some cells can be covered "for free" and a board easily has several answers. It also gives the classic first move: a number with no twin in its row or column stays.' },
            { tag: 'KenKen', title: 'Latin squares and cages', body: 'Each line holds 1–N once, and each cage makes its target with +, −, × or ÷. The generator makes a random Latin square (a shuffled cyclic square, then many 2×2 swaps), splits the board into cages of 1–4 cells and gives each an operation; − and ÷ go only on two-cell cages.' },
          ] },
          { type: 'p', text: 'All three generators follow the same frame as Light Up: plant the answer, and hand out a board only if a human-style solver finishes it within the size\'s allowance of "what if" steps. Every move is forced, so a finished board has one answer. Each size has its own ladder of what-ifs.' },
          { type: 'list', items: [
            '**Nurikabe**: 6×6 plain rules only, 8×8 up to two, 10×10 (the challenge) needs **at least two**.',
            '**Hitori**: 6×6 plain rules only, 8×8 up to two, 10×10 (the challenge) must include **a hard move**: "covering this would cut the board in two" or a what-if.',
            '**KenKen**: 4×4 and 5×5 plain rules only, 6×6 (the challenge) needs **at least one what-if**.',
          ] },
          { type: 'table', head: ['Board', 'Mean', 'What-ifs', 'ms'], rows: checkRows(1), caption: 'The checking scripts, 50 boards per size, 2026-12-17. Mean: numbers, stones or cages; what-ifs: mean; ms: median time to make one board. Hitori\'s hard move appeared in 33 boards at 6×6, 45 at 8×8 and all 50 at 10×10.' },
          { type: 'p', text: 'The exhaustive checks on small boards differ too. Nurikabe tries all 2¹⁶ stone patterns of 4×4 boards, Hitori every stone pattern on 4×4 and 5×5, and KenKen **every Latin square** of size 3 and 4 against random cage boards. In all three the counts matched the solver exactly, boards with no answer and with several included.' },
        ],
      },
      {
        id: 'shared',
        title: 'Shared, and new',
        blocks: [
          { type: 'p', text: 'What each puzzle built for itself was mostly its board component and its guide pictures. The **number stone**, a digit on a white go stone, was made for Nurikabe and carried over to Hitori and KenKen. The site\'s icons are go stones, so the puzzles use the same material.' },
          { type: 'list', items: [
            '**Input per puzzle.** In Nurikabe a tap goes stone → dot (land) → empty; in Hitori stone → ring (kept) → empty; in both a drag paints the same mark. In KenKen you select a cell and use the number pad, and Notes mode writes small candidates.',
            '**Mistakes per puzzle.** Nurikabe frowns at a full 2×2, Hitori at touching stones or a stone that cuts the board, KenKen at repeated numbers and cages that miss their target.',
            '**Learn from a replay** plays the solver\'s moves in order with a speech bubble for each reason. For Hitori: "This cell sits between two equal numbers. Covering it would leave both of them, so it stays."',
            '**Crowns.** The ranking\'s number one gets a crown icon: a go stone carved with that puzzle\'s board.',
          ] },
          { type: 'callout', tone: 'note', title: 'Shared code, shared fixes', text: 'Because the three share their page code, a problem found in one is fixed in all. The clock fix made for KenKen map steals on 17 December reached Hitori, Nurikabe and the other logic puzzles at the same time.' },
        ],
      },
      {
        id: 'try',
        title: 'Try it',
        blocks: [
          { type: 'p', text: 'New to them? Start with the smallest practice boards (KenKen 4×4, Hitori and Nurikabe 6×6); they solve on the plain rules. Then claim a new map in the challenge, or take someone\'s map by solving it faster.' },
          { type: 'figure', node: tryIt('en'), wide: true },
        ],
      },
    ],
    sources: [
      '`src/lib/nurikabe.ts`, `src/lib/hitori.ts`, `src/lib/kenken.ts` — engines (solver, search, generator and LADDER)',
      '`scripts/nurikabe/check.ts`, `scripts/hitori/check.ts`, `scripts/kenken/check.ts` — 50 boards per size, run 2026-12-17',
      '`scripts/logic-pool.ts` — the puzzle pool; `src/lib/logicPuzzles.ts` — the shared puzzle interface; `src/lib/logicReplay.ts` — the replay\'s notes',
      '`supabase/migrations/20271221200000_nurikabe.sql`, `20271221210000_hitori.sql`, `20271221220000_kenken.sql` — adding a game to the shared tables and functions',
      'Commits a99c4a51 (12/11 02:13 Nurikabe), 4e9dc762 (02:39 Hitori), 3e1fefda (02:39 KenKen)',
      'The challenge minimum times and the cheat checks are deliberately left out.',
    ],
  },
};

export default article;
