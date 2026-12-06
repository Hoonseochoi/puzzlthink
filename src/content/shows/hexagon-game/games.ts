// 육각형 게임 (Geekble, 2023): the five games with enough written rules for a page of their own — 육각형 체스,
// 숫자 퍼즐, 레드 앤 블랙 카드, 평균의 2/3 맞히기 and 경찰과 도둑. The physical team missions are summarised on the show page.
import type { Bi, MatchKind, ShowGame, ShowGameCopy, Source } from '../types';
import type { GameId } from '@/lib/gameCatalog';

const S = '육각형 게임';
export const namuMain: Source = {
  label: { ko: `나무위키 「${S}」 (공개일·회차·전체 규칙)`, en: 'Namuwiki, "Hexagon Game" (release dates, episodes, overall rules)' },
  url: `https://namu.wiki/w/${encodeURIComponent(S)}`,
};
export const namuResults: Source = {
  label: { ko: `나무위키 「${S}/진행 결과」 (라운드별 규칙 확인용)`, en: 'Namuwiki, "Hexagon Game/results" (Korean fan wiki; checked for each round’s rules)' },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/진행 결과`)}`,
};
export const broadcast: Source = {
  label: { ko: '유튜브 긱블 「육각형 게임」 본편 (2023년 11월, 0–7화)', en: 'Geekble YouTube channel, Hexagon Game, the episodes (November 2023, episodes 0–7)' },
};
export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 육각형 게임 및 긱블과 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with Hexagon Game or Geekble. Show names are used only to describe the games; no broadcast images, logos or cast photos are used.',
};
const ONE: Bi = {
  ko: '이 게임의 규칙은 방송의 규칙 설명을 옮긴 정리(나무위키 「육각형 게임/진행 결과」) 한 곳에서만 자세히 확인할 수 있었어요. 확인되지 않는 세부 사항은 빼고, 그런 곳은 예외 규칙에 밝혔어요.',
  en: 'The detailed rules of this game could be found in only one written source (the fan wiki’s results page, which transcribes the on-screen rules). Details that could not be checked were left out and are flagged under Edge cases.',
};

type Copy = Omit<ShowGameCopy, 'sourceNote'> & { note?: string };
function hxGame(slug: string, kind: MatchKind, when: Bi, related: GameId[], ko: Copy, en: Copy): ShowGame {
  const { note: koNote, ...koRest } = ko;
  const { note: enNote, ...enRest } = en;
  return {
    slug, kind, when, related,
    updated: '2026-12-07',
    sources: [namuResults, broadcast],
    ko: { ...koRest, sourceNote: ONE.ko + (koNote ? ` ${koNote}` : '') },
    en: { ...enRest, sourceNote: ONE.en + (enNote ? ` ${enNote}` : '') },
  };
}

export const hexChess = hxGame('hexagon-chess', 'opening', { ko: '베네핏 라운드', en: 'Benefit round' }, ['laserJanggi', 'janggi', 'cardJanggi'], {
  meta: {
    title: '육각형 체스 규칙 — 육각형 게임 베네핏 라운드, 턱걸이로 기물을 사는 3팀 체스',
    description: '긱블 웹예능 육각형 게임의 베네핏 라운드 육각형 체스의 규칙을 정리했어요. 턱걸이 1회 = 1포인트, 39포인트로 기물 한 벌, 모자란 만큼 기물 빼기, 폰 1·나이트 3·비숍 3·룩 5·퀸 9, 팀마다 6분의 시간, 좌표로 하는 착수, 탈락 팀 기물은 중립 장애물, 비밀 베네핏까지.',
    keywords: ['육각형 게임', '육각형 체스', '긱블 육각형 게임', '3인 체스', '긱블 서바이벌'],
  },
  title: '육각형 체스 — 육각형 게임 베네핏 라운드',
  name: '육각형 체스',
  lead: '세 팀이 하는 변형 체스인데, 기물을 공짜로 주지 않아요. 먼저 턱걸이로 포인트를 벌어 기물을 사야 해요. 한 벌을 다 사려면 39번이 필요해요.',
  summary: '턱걸이 횟수로 기물을 사서 세 팀이 두는 변형 체스. 이긴 팀은 정체를 모르는 베네핏을 받아요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 6명씩 세 팀(A·B·C).',
      '**기물 사기**: 준비 단계에서 팀이 턱걸이를 하고, 성공 1회당 1포인트를 얻어요.',
      '**기물 값**: 폰 1, 나이트 3, 비숍 3, 룩 5, 퀸 9. 한 벌(폰 8, 나이트·비숍·룩 각 2, 퀸 1)이 정확히 39포인트예요.',
      '**39포인트 미만**: 모자란 포인트만큼 기물을 빼고 시작해요.',
      '**시간**: 팀마다 전체 6분.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '착수', body: 'A → B → C 순서로 둬요. 팀이 말이 움직일 좌표를 말하면, 심판이 확인하고 옮겨 줘요.' },
      { title: '체스 규칙', body: '캐슬링, 프로모션 같은 일반 체스 규칙이 그대로 적용돼요.' },
      { title: '탈락 팀', body: '한 팀이 탈락하면 그 팀의 기물은 판 위에 중립 기물로 고정되어 남아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '다른 팀들이 시간을 모두 쓰거나, 모든 상대 팀이 체크메이트되면 이겨요. 시간을 다 쓴 팀은 바로 져요.',
      '이긴 팀은 **베네핏**을 받아요. 베네핏의 정체는 게임 전에 공개되지 않고, 이긴 팀만 확인할 수 있어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '판의 모양과 세 팀 체스의 세부 규칙 설명은 방송에서 편집되어 나오지 않았어요. 참가자들이 캐슬링과 프로모션을 묻는 장면으로 미루어 현장에서는 자세히 설명된 것으로 보여요.',
      '착수 순서를 A–B–C로 정한 기준은 확인되지 않았어요.',
      '베네핏의 내용은 팀전 결과에 영향을 주는 권한이었고, 3라운드가 끝난 뒤 공개됐어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '육각형 체스는 **체력이 군사력이 되는 체스**예요. 턱걸이 39번은 6명이 나눠 해도 쉽지 않은 숫자라, 대부분의 팀은 기물이 빠진 채 시작해요. 어떤 기물을 빼느냐가 첫 번째 전략이에요.' },
    { type: 'cards', items: [
      { title: '무엇을 버릴까', body: '포인트가 모자라면 값에 맞춰 기물을 빼야 해요. 9포인트짜리 퀸 하나를 빼는 것과 폰 아홉 개 중 여럿을 빼는 것은 완전히 다른 군대를 만들어요. 6분이라는 짧은 시간을 생각하면, 수가 복잡해지는 퀸보다 단단한 폰 벽을 지키는 쪽이 오히려 실용적일 수 있어요.' },
      { title: '6분짜리 체스', body: '팀 전체에 6분뿐이고, 좌표를 말로 선언해 심판이 옮기는 방식이라 한 수에 드는 시간이 길어요. 그래서 체크메이트보다 **상대 팀의 시간 소진**으로 끝날 가능성이 크고, 빠르게 둘 수 있는 단순한 수가 강해요.' },
      { title: '셋이 두는 체스의 정치', body: '세 팀이 두면 두 팀이 싸우는 사이 세 번째 팀이 이득을 봐요. 먼저 탈락한 팀의 기물이 중립 장애물로 남아 판이 막히는 것도 세 팀 체스만의 변수예요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '3인 체스 (Three-player chess)', players: '3명', alike: '세 명이 한 판에서 두는 변형 체스예요.', differs: '기물을 사는 단계나 팀 전체 시간 제한이 없어요.' },
    { name: '포인트로 기물을 사는 변형 체스', players: '2명', alike: '정해진 포인트로 기물 구성을 직접 고르는 변형 체스예요.', differs: '포인트를 체력으로 버는 단계가 없어요.' },
  ],
}, {
  meta: {
    title: 'Hexagon Chess rules — Hexagon Game benefit round: three-team chess bought with pull-ups',
    description: 'The rules of Hexagon Chess, the benefit round of Geekble’s web show Hexagon Game: one pull-up = one point, 39 points for a full army, pieces removed for any shortfall, pawn 1, knight 3, bishop 3, rook 5, queen 9, six minutes per team, moves declared by coordinates, eliminated armies left as neutral blockers, and a secret benefit.',
    keywords: ['Hexagon Game', 'Hexagon Chess', 'Geekble', 'three-player chess'],
  },
  title: 'Hexagon Chess — Hexagon Game benefit round',
  name: 'Hexagon Chess (육각형 체스)',
  lead: 'A three-team chess variant where pieces are not free: teams first earn points with pull-ups and buy their army. A full set costs 39.',
  summary: 'Three-team chess with armies bought by pull-ups; the winning team takes a secret benefit.',
  setup: [
    { type: 'list', items: [
      '**Players**: three teams (A, B, C) of six.',
      '**Buying**: in the preparation phase each successful pull-up earns a point.',
      '**Prices**: pawn 1, knight 3, bishop 3, rook 5, queen 9 — a full set (8 pawns, 2 each of knights, bishops, rooks, 1 queen) is exactly 39.',
      '**Under 39**: remove pieces worth the shortfall.',
      '**Clock**: six minutes per team for the whole game.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Moves', body: 'Teams move in the order A → B → C by calling coordinates; a referee checks and moves the piece.' },
      { title: 'Chess rules', body: 'Castling, promotion and the other normal rules apply.' },
      { title: 'Eliminated teams', body: 'A knocked-out team’s pieces stay on the board as fixed neutral pieces.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Win when the other teams run out of time or are all checkmated; running out of time loses on the spot.',
      'The winners receive a **benefit** whose nature is hidden beforehand and seen only by them.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'The board and the three-team rules were cut from the broadcast; players asking about castling and promotion suggest they were explained on set.',
      'Why the order was A–B–C is unknown.',
      'The benefit turned out to affect the team standings and was revealed after round 3.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Hexagon Chess turns **strength into military power**. Thirty-nine pull-ups is a lot even shared by six, so most teams start short — and choosing what to leave out is the first strategy.' },
    { type: 'cards', items: [
      { title: 'What to drop', body: 'Dropping a 9-point queen and dropping several pawns build very different armies. With only six minutes, a solid pawn wall may be more practical than a queen that complicates every decision.' },
      { title: 'Six-minute chess', body: 'Six minutes for the whole team, with spoken coordinates and a referee moving pieces, makes each move slow. Running an opponent out of time is likelier than mate, and simple quick moves are strong.' },
      { title: 'Three-way politics', body: 'With three teams, the one not fighting gains while the other two trade. A knocked-out army left as neutral blockers is a twist unique to three-team chess.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Three-player chess', players: '3', alike: 'Three armies on one board.', differs: 'No buying phase or team-wide clock.' },
    { name: 'Point-buy chess variants', players: '2', alike: 'Choose your own army within a points budget.', differs: 'No physical challenge to earn the points.' },
  ],
});

export const numberPuzzle = hxGame('number-puzzle', 'main', { ko: '2라운드 (팀전)', en: 'Round 2 (teams)' }, ['magicswap', 'merge2048', 'nemoCount'], {
  meta: {
    title: '숫자 퍼즐 규칙 — 육각형 게임 2라운드, 상식 문제가 적힌 15퍼즐',
    description: '긱블 웹예능 육각형 게임 2라운드 숫자 퍼즐의 규칙을 정리했어요. 앞면에는 상식 문제, 뒷면에는 답인 1–15가 적힌 블록, 뒷면을 1부터 15까지 순서대로 맞추는 슬라이딩 퍼즐, 3분 준비, 40분 제한과 30분 힌트, 블록을 빼거나 부수면 안 되는 규칙까지.',
    keywords: ['육각형 게임', '숫자 퍼즐', '15퍼즐', '슬라이딩 퍼즐', '긱블 서바이벌'],
  },
  title: '숫자 퍼즐 — 육각형 게임 2라운드',
  name: '숫자 퍼즐',
  lead: '커다란 15퍼즐인데, 블록 앞면에는 숫자 대신 상식 문제가 적혀 있어요. 각 문제의 답이 뒷면의 숫자예요. 문제를 다 풀어야 어떤 블록이 몇 번인지 알 수 있고, 그다음에야 밀어 맞출 수 있어요.',
  summary: '앞면의 상식 문제를 풀어 블록 번호를 알아낸 뒤 1–15 순서로 밀어 맞추는 팀 슬라이딩 퍼즐.',
  setup: [
    { type: 'list', items: [
      '**인원**: 팀(6명)별로 따로 도전해요.',
      '**퍼즐**: 4×4 틀에 블록 15개와 빈칸 하나. 블록 앞면에는 문제, 뒷면에는 그 문제의 답인 1–15 중 하나가 적혀 있어요.',
      '**목표**: 뒷면 숫자가 1부터 15까지 차례로(윗줄 왼쪽부터) 놓이게 맞추기.',
      '**시간**: 준비 3분, 제한 40분. 30분이 지나면 힌트가 나와요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '준비 (3분)', body: '퍼즐을 가린 천은 건드릴 수 없어요. 역할 분담을 정하는 시간이에요.' },
      { title: '문제 풀기', body: '천이 걷히면 블록 앞면의 상식 문제를 풀어, 각 블록의 번호를 알아내요.' },
      { title: '밀어 맞추기', body: '빈칸으로 블록을 밀어 옮기며 1–15 순서를 만들어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '더 빨리 완성한 팀이 높은 점수를 받아요. 1–3라운드의 팀 점수를 합쳐 최하위 팀 6명이 모두 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '블록의 모양을 바꾸거나 부수는 것, 블록을 틀 밖으로 빼내는 것은 금지예요.',
      '제한 시간 안에 완성하지 못하면 점수를 받지 못하는 것으로 보여요.',
      '문제 내용과 처음 배치는 이 페이지에 옮기지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '숫자 퍼즐은 **지식 퍼즐과 이동 퍼즐을 이어 붙인 게임**이에요. 한 문제라도 답을 틀리게 알면, 그 블록을 엉뚱한 자리에 맞추게 되고, 끝에 가서 두 블록이 맞바뀐 상태로 막힐 수 있어요.' },
    { type: 'cards', items: [
      { title: '15퍼즐의 패리티', body: '15퍼즐은 블록 두 개만 맞바뀐 상태로는 절대 완성할 수 없어요. 가능한 배치의 정확히 절반만 풀 수 있기 때문이에요. 그래서 "거의 다 됐는데 두 개가 바뀌었다"면, 퍼즐이 잘못된 것이 아니라 어딘가 답 하나를 잘못 알고 있을 가능성이 커요.' },
      { title: '분업이 시간을 줄여요', body: '6명이 함께하니, 문제를 푸는 사람과 블록을 미는 사람을 나누는 것이 자연스러워요. 다만 블록이 크고 무거워 미는 데 체력이 들고, 답이 확정되지 않은 채 밀기 시작하면 다시 되돌리는 데 시간을 크게 잃어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '15퍼즐 (Fifteen Puzzle)', players: '1명', alike: '빈칸 하나로 블록 15개를 밀어 1–15 순서로 맞춰요.', differs: '숫자가 처음부터 보이고, 문제를 풀 필요가 없어요.' },
  ],
}, {
  meta: {
    title: 'Number Puzzle rules — Hexagon Game round 2: a 15-puzzle of trivia questions',
    description: 'The rules of Number Puzzle, round 2 of Geekble’s Hexagon Game: blocks with a trivia question on the front and its answer, 1–15, on the back; slide them so the backs read 1 to 15; three minutes of preparation, a 40-minute limit with a hint at 30, and no removing or breaking blocks.',
    keywords: ['Hexagon Game', 'Number Puzzle', '15 puzzle', 'sliding puzzle', 'Geekble'],
  },
  title: 'Number Puzzle — Hexagon Game round 2',
  name: 'Number Puzzle (숫자 퍼즐)',
  lead: 'A giant 15-puzzle whose blocks show trivia questions instead of numbers; each answer is the number on the back. You must solve the questions to know which block is which before you can slide them home.',
  summary: 'A team sliding puzzle: answer trivia to learn each block’s number, then slide them into order 1–15.',
  setup: [
    { type: 'list', items: [
      '**Players**: each six-person team plays separately.',
      '**Puzzle**: a 4×4 frame with fifteen blocks and one gap; questions on the front, answers 1–15 on the back.',
      '**Goal**: backs reading 1 to 15 in order from the top left.',
      '**Time**: three minutes’ preparation, a 40-minute limit, a hint after 30.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Preparation (3 minutes)', body: 'The cover may not be touched; plan who does what.' },
      { title: 'Answer', body: 'Once uncovered, solve the questions to identify each block.' },
      { title: 'Slide', body: 'Move blocks through the gap until they run 1–15.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['Faster teams score higher; after three rounds the lowest-scoring team of six is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Reshaping or breaking blocks, or taking them out of the frame, is forbidden.',
      'Failing to finish appears to score nothing.',
      'The questions and starting layout are not reproduced here.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Number Puzzle **chains a knowledge puzzle to a sliding puzzle**. One wrong answer sends a block to the wrong place, and you can end up stuck with two blocks swapped.' },
    { type: 'cards', items: [
      { title: 'The 15-puzzle’s parity', body: 'A 15-puzzle with just two blocks swapped can never be finished — exactly half of all arrangements are unsolvable. So “almost done but two are swapped” most likely means one answer is wrong, not that the puzzle is broken.' },
      { title: 'Divide the work', body: 'Six players naturally split into solvers and sliders. But the blocks are big and heavy, and sliding before the answers are settled wastes a lot of time undoing moves.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Fifteen puzzle', players: '1', alike: 'Slide fifteen blocks through one gap into order.', differs: 'The numbers are visible from the start.' },
  ],
});

export const redAndBlack = hxGame('red-and-black-cards', 'revival', { ko: '히든 라운드 (패자부활전)', en: 'Hidden round (revival)' }, ['blackWhite', 'piggyBank', 'twoSidedPoker'], {
  meta: {
    title: '레드 앤 블랙 카드 규칙 — 육각형 게임 히든 라운드, 여섯 명의 죄수의 딜레마',
    description: '긱블 웹예능 육각형 게임 히든 라운드(패자부활전) 레드 앤 블랙 카드의 규칙을 정리했어요. 탈락자 6명의 1:1 풀리그 15경기, 1분 대화 뒤 카드 한 장 제출, 레드는 나만 2점·블랙은 나 1점과 상대 3점, 상위 2명 부활과 동점 처리까지. 죄수의 딜레마로 본 분석.',
    keywords: ['육각형 게임', '레드 앤 블랙', '죄수의 딜레마', '패자부활전', '긱블 서바이벌'],
  },
  title: '레드 앤 블랙 카드 — 육각형 게임 히든 라운드',
  name: '레드 앤 블랙 카드',
  lead: '탈락한 여섯 명이 모두와 한 번씩 1:1로 붙어요. 1분 대화 뒤 빨강과 검정 중 한 장을 내요. 빨강은 나만 2점, 검정은 나 1점에 상대 3점. 다섯 경기 뒤 점수가 높은 두 명만 돌아와요.',
  summary: '빨강은 나만 2점, 검정은 나 1점·상대 3점. 탈락자 6명이 풀리그로 겨루는 죄수의 딜레마 패자부활전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 4라운드에서 진 팀 6명.',
      '**대진**: 무작위 순서로 모두와 한 번씩, 1:1 풀리그 15경기. 한 사람이 5경기를 해요.',
      '**카드**: 경기마다 각자 빨강 카드와 검정 카드 한 장씩.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '대화 (1분)', body: '두 사람이 1분 동안 이야기해요.' },
      { title: '제출', body: '각자 한 장을 몰래 내요.' },
      { title: '점수', body: '**빨강**을 내면 나만 2점을 얻어요. **검정**을 내면 나는 1점, 상대는 3점을 얻어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '15경기가 끝나면 점수가 가장 높은 2명이 부활해 5라운드에 나가요.',
      '1위가 한 명뿐이고 2위가 여럿이면, 2위 동점자들 가운데 투표로 마지막 한 자리를 정해요. 투표도 동점이면 그들은 모두 탈락이에요. 전원 동점일 때의 처리는 확인되지 않았어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['한 경기의 결과가 나머지 사람들에게 공개되는지는 정리에 적혀 있지 않아요.'] },
  ],
  analysis: [
    { type: 'p', text: '레드 앤 블랙 카드는 **죄수의 딜레마** 그 자체예요. 한 경기의 결과를 표로 보면 이렇게 돼요.' },
    { type: 'table', head: ['나 \\ 상대', '상대 빨강', '상대 검정'], rows: [
      ['나 빨강', '나 2 · 상대 2', '나 5 · 상대 1'],
      ['나 검정', '나 1 · 상대 5', '나 4 · 상대 4'],
    ] },
    { type: 'cards', items: [
      { title: '빨강은 언제나 1점 더 많아요', body: '상대가 무엇을 내든 내가 빨강을 내면 검정보다 1점 많아요(2 대 1, 5 대 4). 그래서 한 판만 보면 빨강이 늘 이득이에요. 그런데 둘 다 빨강이면 2점씩, 둘 다 검정이면 4점씩이라, 함께 검정을 내는 것이 두 사람 모두에게 더 좋아요.' },
      { title: '부활은 상대 평가예요', body: '이 게임의 목표는 점수의 크기가 아니라 **여섯 명 중 2위 안**이에요. 내가 검정으로 상대에게 3점을 주면 경쟁자를 키우는 셈이에요. 그래서 일반적인 반복 죄수의 딜레마보다 배신의 유혹이 훨씬 커요.' },
      { title: '평판이 곧 점수', body: '한 사람이 다섯 번 붙으니, 앞 경기에서 약속을 어긴 사람과는 다음 상대들도 검정을 내지 않으려 해요. 결과가 어떻게 퍼지느냐에 따라, 초반의 배신이 이득인지 손해인지가 갈려요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '골든볼 (Split or Steal) 류의 게임', players: '2명', alike: '대화 뒤 협력과 배신 중 하나를 동시에 고르는 죄수의 딜레마예요.', differs: '한 번에 끝나고, 상금을 나누거나 독차지해요.' },
    { name: '콩의 딜레마 (더 지니어스)', players: '6명', alike: '팀이나 상대를 돕는 선택과 나만 챙기는 선택이 엇갈려요.', differs: '팀전이고, 콩을 얼마나 내느냐로 겨뤄요.' },
  ],
}, {
  meta: {
    title: 'Red and Black Cards rules — Hexagon Game hidden round: a six-player prisoner’s dilemma',
    description: 'The rules of Red and Black Cards, the hidden revival round of Geekble’s Hexagon Game: six eliminated players in a fifteen-match round robin, a minute of talk then one card, red scores 2 for you alone, black 1 for you and 3 for your opponent, the top two return, and the tie rules — analysed as a prisoner’s dilemma.',
    keywords: ['Hexagon Game', 'Red and Black', 'prisoner’s dilemma', 'Geekble'],
  },
  title: 'Red and Black Cards — Hexagon Game hidden round',
  name: 'Red and Black Cards (레드 앤 블랙 카드)',
  lead: 'Six eliminated players each meet every other once. After a minute of talk each plays red or black: red scores 2 for you alone; black scores 1 for you and 3 for your opponent. After five matches each, only the top two return.',
  summary: 'Red: 2 for you. Black: 1 for you, 3 for them. A round-robin prisoner’s dilemma among six eliminated players.',
  setup: [
    { type: 'list', items: [
      '**Players**: the six from the team that lost round 4.',
      '**Schedule**: a random-order round robin — 15 matches, five per player.',
      '**Cards**: a red and a black for each player in each match.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Talk (1 minute)', body: 'The two players talk for a minute.' },
      { title: 'Play', body: 'Each secretly plays one card.' },
      { title: 'Score', body: '**Red** scores 2 for you only. **Black** scores 1 for you and 3 for your opponent.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After 15 matches the top two scorers return for round 5.',
      'With a single leader and a tie for second, the tied players vote for the last place; a tied vote eliminates them all. A tie among everyone is not covered.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Whether each match’s result is shown to the others is not written down.'] },
  ],
  analysis: [
    { type: 'p', text: 'Red and Black Cards is **the prisoner’s dilemma itself**:' },
    { type: 'table', head: ['Me \\ Opponent', 'Opponent red', 'Opponent black'], rows: [
      ['Me red', '2 · 2', '5 · 1'],
      ['Me black', '1 · 5', '4 · 4'],
    ] },
    { type: 'cards', items: [
      { title: 'Red always wins by one', body: 'Whatever the opponent plays, red gives you one more than black (2 vs 1, 5 vs 4), so in a single match red is always better. Yet both red gives 2 each and both black 4 each — mutual black is better for both.' },
      { title: 'Revival is relative', body: 'The goal is not a big score but **a top-two finish among six**. Playing black hands a rival 3 points, so the pull towards betrayal is much stronger than in an ordinary repeated dilemma.' },
      { title: 'Reputation is points', body: 'With five matches each, someone who broke a promise early finds later opponents unwilling to play black. How results spread decides whether early betrayal pays.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Split or Steal (Golden Balls)', players: '2', alike: 'Talk, then choose cooperation or betrayal simultaneously.', differs: 'One shot, splitting or taking a prize.' },
    { name: 'Bean Dilemma (The Genius)', players: '6', alike: 'Helping others and helping yourself pull in opposite directions.', differs: 'A team game of how many beans to commit.' },
  ],
});

export const twoThirds = hxGame('two-thirds-of-average', 'semi', { ko: '5라운드 (준결승)', en: 'Round 5 (semifinal)' }, ['blackWhite', 'hitStay', 'nemoCount'], {
  meta: {
    title: '평균의 2/3 맞히기 규칙 — 육각형 게임 5라운드 준결승, 케인스의 미인 대회',
    description: '긱블 웹예능 육각형 게임 5라운드(준결승) 평균의 2/3 맞히기의 규칙을 정리했어요. 8명이 0–100 정수를 내고, 전체 평균의 2/3에서 가장 먼 한 명이 탈락, 6라운드 뒤 2명이 결승 진출. 게임이론의 "평균의 2/3 게임"과 무엇이 다른지 분석했어요.',
    keywords: ['육각형 게임', '평균의 2/3', '평균의 3분의 2 게임', '케인스 미인 대회', '게임이론'],
  },
  title: '평균의 2/3 맞히기 — 육각형 게임 5라운드 (준결승)',
  name: '평균의 2/3 맞히기',
  lead: '여덟 명이 0부터 100까지 숫자 하나를 몰래 내요. 모두의 평균에 2/3를 곱한 값이 기준이고, 그 기준에서 가장 먼 사람이 떨어져요. 여섯 번 반복해 두 명만 남아요.',
  summary: '0–100 중 평균의 2/3에서 가장 먼 숫자를 낸 사람이 매 라운드 탈락하는 8인 준결승. 게임이론의 고전이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 4라운드 승리 팀 6명과 히든 라운드 부활자 2명, 모두 8명.',
      '**숫자**: 라운드마다 각자 0–100 사이 정수 하나.',
      '**라운드**: 6라운드.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '제출', body: '각자 숫자 하나를 몰래 내요.' },
      { title: '기준 계산', body: '낸 숫자 모두의 평균을 구하고, 그 2/3가 이번 라운드의 기준이에요.' },
      { title: '탈락', body: '기준과 차이가 가장 큰 숫자를 낸 한 명이 탈락해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['6라운드 뒤 남은 2명이 결승에 올라가요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['가장 먼 사람이 둘 이상일 때의 처리는 정리에 적혀 있지 않아요.'] },
  ],
  analysis: [
    { type: 'p', text: '「평균의 2/3 맞히기」는 경제학자 케인스의 "미인 대회" 비유로 유명한 게임이론의 고전이에요. 모두가 합리적이면 기준은 계속 낮아져, 이론적인 균형은 **모두 0을 내는 것**이에요. 평균의 2/3는 많아야 66.67이니 67 이상은 의미가 없고, 모두가 그걸 안다면 44.4 이상도 의미가 없고… 이렇게 끝없이 내려가요.' },
    { type: 'cards', items: [
      { title: '"가장 가까운 사람이 이긴다"와의 차이', body: '보통의 이 게임은 기준에 **가장 가까운** 사람이 이겨요. 육각형 게임은 기준에서 **가장 먼** 사람 한 명만 떨어뜨려요. 그래서 이기려고 정확히 맞힐 필요가 없고, 무리에서 튀지 않기만 하면 살아남아요. 가장 안전한 숫자는 "이론의 답"이 아니라 "남들이 낼 숫자 근처"예요.' },
      { title: '라운드가 거듭되면', body: '앞 라운드의 평균과 탈락자를 보고 나면, 다음 라운드의 숫자들은 점점 한곳으로 모여요. 모두가 0 근처로 모이면 차이가 아주 작아져, 이번엔 한 사람만 조금 높게 내도 그 사람이 가장 먼 사람이 돼요.' },
      { title: '사람 수가 줄면', body: '8명에서 3명까지 줄어드는 동안, 한 사람이 평균에 주는 영향은 점점 커져요. 마지막 라운드에는 일부러 큰 숫자를 내 평균을 끌어올려 다른 사람을 "가장 먼 사람"으로 만드는 수도 생각할 수 있어요. 다만 그 큰 숫자가 자신을 가장 멀게 만들 위험도 함께 커져요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '평균의 2/3 게임 (게임이론 실험)', players: '여러 명', alike: '0–100 숫자를 내고 평균의 2/3를 기준으로 삼는 같은 게임이에요.', differs: '보통은 기준에 가장 가까운 사람이 이기고, 한 번으로 끝나요.' },
    { name: '저스트 원 (Just One)', players: '3–7명', alike: '남들이 무엇을 낼지 짐작해 겹치거나 피하는 것이 핵심이에요.', differs: '단어 힌트를 내는 협력 게임이에요.' },
  ],
}, {
  meta: {
    title: 'Two-Thirds of the Average rules — Hexagon Game round 5 semifinal: Keynes’s beauty contest',
    description: 'The rules of Two-Thirds of the Average, round 5 (semifinal) of Geekble’s Hexagon Game: eight players pick integers 0–100, the one farthest from two-thirds of the average is eliminated, and after six rounds two reach the final — with an analysis of how it differs from the classic game-theory experiment.',
    keywords: ['Hexagon Game', 'two-thirds of the average', 'Keynesian beauty contest', 'game theory'],
  },
  title: 'Two-Thirds of the Average — Hexagon Game round 5 (semifinal)',
  name: 'Two-Thirds of the Average (평균의 2/3 맞히기)',
  lead: 'Eight players secretly choose a number from 0 to 100. Two-thirds of the average is the target, and whoever is farthest from it is eliminated. Six rounds leave two.',
  summary: 'An eight-player semifinal: each round the number farthest from two-thirds of the average is knocked out. A game-theory classic.',
  setup: [
    { type: 'list', items: [
      '**Players**: eight — the six from the winning round 4 team and the two revived players.',
      '**Numbers**: one integer from 0 to 100 per round.',
      '**Rounds**: six.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Submit', body: 'Everyone secretly picks a number.' },
      { title: 'Target', body: 'Take the average of all numbers; two-thirds of it is the target.' },
      { title: 'Eliminate', body: 'The player whose number is farthest from the target is out.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['After six rounds the two remaining players reach the final.'] },
  ],
  exceptions: [
    { type: 'list', items: ['A tie for farthest is not covered in the written rules.'] },
  ],
  analysis: [
    { type: 'p', text: 'Two-thirds of the average is the game-theory classic tied to Keynes’s “beauty contest”. If everyone is rational the target keeps falling, and the theoretical equilibrium is **everyone choosing 0**: the target can be at most 66.67, so nobody should go above 67; knowing that, nobody should go above 44.4; and so on down.' },
    { type: 'cards', items: [
      { title: 'Farthest loses, not closest wins', body: 'The usual game rewards whoever is **closest**. Here only the single **farthest** player goes out, so precision is unnecessary — just do not stand out. The safest number is not the theory’s answer but near what others will pick.' },
      { title: 'As rounds pass', body: 'After seeing each average and elimination, numbers bunch together. Once everyone is near zero the gaps are tiny, and one player going slightly high becomes the farthest.' },
      { title: 'Fewer players', body: 'As the field shrinks from eight to three, each number moves the average more. In the last rounds a big number might pull the target up to make someone else farthest — at the risk of making yourself farthest instead.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Guess 2/3 of the average (experiment)', players: 'Many', alike: 'The same 0–100 picks and two-thirds target.', differs: 'Usually the closest wins, in a single round.' },
    { name: 'Just One', players: '3–7', alike: 'Everything hinges on predicting what others will write.', differs: 'A cooperative word-clue game.' },
  ],
});

export const copsAndRobbers = hxGame('cops-and-robbers', 'final', { ko: '6라운드 (결승)', en: 'Round 6 (final)' }, ['wallgo', 'nineMensMorris', 'hexagon'], {
  meta: {
    title: '경찰과 도둑 규칙 — 육각형 게임 결승, 기둥 위의 추격전',
    description: '긱블 웹예능 육각형 게임 결승 경찰과 도둑의 규칙을 정리했어요. 양 끝 X·Y와 3×3 기둥 11개로 된 무대, 한 칸씩 이동, 도둑이 먼저 움직이고 10턴을 버티면 승리, 떨어지면 패배, 마커와 점프로 하는 체포, 3세트와 동전 던지기까지. 그래프 위의 추격 문제로 본 분석.',
    keywords: ['육각형 게임', '경찰과 도둑', '육각형 게임 결승', '추격 게임', '긱블 서바이벌'],
  },
  title: '경찰과 도둑 — 육각형 게임 6라운드 (결승)',
  name: '경찰과 도둑',
  lead: '무대 위 기둥 열한 개를 한 칸씩 건너뛰는 1:1 추격전이에요. 도둑은 열 턴을 버티면 이기고, 경찰은 그 전에 도둑이 서 있던 기둥을 차지해야 해요. 기둥에서 떨어지면 그 자리에서 져요.',
  summary: '기둥 11개 위에서 한 칸씩 움직이며 10턴을 버티는 도둑과 잡으려는 경찰의 결승. 3세트로 겨뤄요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 진출자 2명.',
      '**무대**: 양 끝의 X와 Y, 그 사이 3×3으로 놓인 기둥 아홉 개(A1–A3, B1–B3, C1–C3). 같은 줄은 가로로, 같은 열은 세로로 이어져요. X는 A1·B1·C1과, Y는 A3·B3·C3와 이어져요.',
      '**시작**: 두 사람이 양 끝 X와 Y에 서요.',
      '**세트**: 3세트. 선후공과 경찰·도둑 역할은 동전 던지기로 정해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '이동', body: '턴마다 각자 이어진 기둥으로 한 칸씩 움직여요. 도둑이 먼저 움직여요.' },
      { title: '체포', body: '경찰이 도둑과 이웃하면, 도둑은 자리를 마커로 바꾸고, 경찰은 그 기둥으로 점프해요. 경찰이 마커를 떨어뜨리고 그 자리를 차지하면 경찰이 이겨요.' },
      { title: '도주 성공', body: '열 턴(도둑과 경찰이 한 칸씩 움직이는 것을 한 턴으로) 동안 잡히지 않으면 도둑이 이겨요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '도둑은 10턴 생존, 경찰은 체포가 목표예요.',
      '쫓거나 도망치다가 기둥에서 떨어져 바닥을 밟으면 그 사람이 져요.',
      '체포하려고 점프했다가 도둑과 경찰이 함께 떨어지면 도둑이 이겨요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '세트 승패를 어떻게 합산했는지(2세트 선승인지)는 정리에 따로 적혀 있지 않아요.',
      '이 게임은 긱블 채널의 「문과 vs 이과」 영상에서도 쓰인 적이 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '경찰과 도둑은 수학에서 말하는 **그래프 위의 추격 문제**를 몸으로 하는 게임이에요. 기둥이 점, 이어진 길이 선이에요. 한 칸씩 번갈아 움직이는 추격에서는 "누가 언제 한 박자를 버는가"가 전부예요.' },
    { type: 'cards', items: [
      { title: '삼각형이 만드는 한 박자', body: '가운데 3×3 격자만 있다면 칸을 체스판처럼 두 색으로 칠할 수 있고, 한 칸 움직일 때마다 색이 바뀌어요. 이런 판에서는 두 사람 사이의 거리가 짝수인지 홀수인지가 바뀌지 않아요. 그런데 양 끝 X·Y는 A1·B1(또는 A3·B3)과 함께 **삼각형**을 이뤄요. 삼각형을 한 바퀴 돌면 세 번 움직여 제자리로 오니, 여기서만 거리의 짝·홀을 바꿀 수 있어요.' },
      { title: '10턴이라는 짧은 시간', body: '판이 작아 경찰이 금방 다가오지만, 10턴은 도둑에게도 짧아요. 도둑은 가운데 B줄처럼 길이 많은 기둥에 머물며 선택지를 남기고, 경찰은 도둑을 이웃 기둥이 세 개뿐인 A·C줄로 몰아넣는 것이 기본 방향이에요(B줄의 기둥은 네 개와 이어져 있어요).' },
      { title: '균형도 실력', body: '좁은 기둥 위에서 움직이니, 떨어지면 즉시 패배예요. 체포 점프는 마커를 떨어뜨리면서 나는 남아야 해서 가장 위험한 순간이고, 함께 떨어지면 도둑의 승리라 경찰에게는 확실할 때만 점프할 이유가 생겨요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '스코틀랜드 야드 (Scotland Yard)', players: '3–6명', alike: '연결된 지점들 위에서 추격자가 도망자를 잡으려 해요.', differs: '도망자의 위치가 대부분 숨겨져 있고, 교통수단 표로 움직여요.' },
    { name: '여우와 거위 (Fox and Geese)', players: '2명', alike: '정해진 길 위에서 한 칸씩 움직이며 잡거나 가두는 비대칭 추격 게임이에요.', differs: '거위 여러 마리가 여우 한 마리를 가두고, 뛰어넘어 잡는 규칙이 있어요.' },
  ],
}, {
  meta: {
    title: 'Cops and Robbers rules — Hexagon Game final: a chase on pillars',
    description: 'The rules of Cops and Robbers, the final of Geekble’s Hexagon Game: a stage of eleven pillars (two ends, X and Y, and a 3×3 grid), one step per turn, the robber moving first and winning after ten turns, falling off losing, arrests by marker and jump, three sets and a coin toss — analysed as a pursuit problem on a graph.',
    keywords: ['Hexagon Game', 'Cops and Robbers', 'pursuit game', 'Geekble'],
  },
  title: 'Cops and Robbers — Hexagon Game round 6 (final)',
  name: 'Cops and Robbers (경찰과 도둑)',
  lead: 'A one-on-one chase across eleven pillars, one step at a time. The robber wins by surviving ten turns; the cop must take the robber’s pillar first. Falling off loses on the spot.',
  summary: 'A final on eleven pillars: the robber survives ten turns or the cop catches them. Three sets.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists.',
      '**Stage**: ends X and Y with a 3×3 grid of pillars between (A1–A3, B1–B3, C1–C3), linked along rows and columns; X links to A1, B1, C1 and Y to A3, B3, C3.',
      '**Start**: one player on X, one on Y.',
      '**Sets**: three; order and roles by coin toss.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Move', body: 'Each turn both step to a linked pillar, robber first.' },
      { title: 'Arrest', body: 'When the cop is next to the robber, the robber leaves a marker in their place and the cop jumps there; knocking the marker off and holding the pillar wins for the cop.' },
      { title: 'Escape', body: 'If the robber survives ten turns (one step each per turn), the robber wins.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Robber: survive ten turns. Cop: make the arrest.',
      'Touching the floor after falling off a pillar loses.',
      'If both fall during the arrest jump, the robber wins.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'How the three sets were totalled (best of three?) is not stated.',
      'The game had appeared before in Geekble’s “arts vs science” videos.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Cops and Robbers is **a pursuit problem on a graph**, played on foot: pillars are vertices and links are edges. In a chase of alternating single steps, everything comes down to who gains a tempo.' },
    { type: 'cards', items: [
      { title: 'Triangles make a tempo', body: 'The 3×3 grid alone could be coloured like a chessboard, with every step changing colour — so the parity of the distance between players never changes. But X forms a **triangle** with A1 and B1 (and Y with A3 and B3). Going round a triangle takes three steps to return, the only way to flip that parity.' },
      { title: 'Ten short turns', body: 'The board is small, so the cop closes fast, but ten turns is short for the robber too. The robber wants well-connected pillars like the middle B row; the cop wants to herd the robber into the A and C rows, where every pillar has only three links (B-row pillars have four).' },
      { title: 'Balance is skill', body: 'One slip loses. The arrest jump — knocking off the marker while staying up — is the riskiest moment, and since a double fall goes to the robber, the cop should jump only when sure.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Scotland Yard', players: '3–6', alike: 'Hunters chase a fugitive across connected points.', differs: 'The fugitive is mostly hidden and moves by transport tickets.' },
    { name: 'Fox and Geese', players: '2', alike: 'An asymmetric chase of single steps along fixed paths.', differs: 'Many geese trap one fox, which can capture by jumping.' },
  ],
});
