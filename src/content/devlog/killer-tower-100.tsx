// 고수들의 비법 (헌정): 킬러님의 퍼즐의 탑 100층 — the first player to clear all 100 floors. A record of the 454
// attempts, counted floor by floor and day by day from the player's own tower attempts (2026-12-21), plus three aggregate
// numbers about everyone on the tower (players, players at 50+, the next highest floor; no names). No tower board is
// shown: tower boards come from pools other players still draw from. Floor names follow src/lib/puzzleTower/floors.ts.
import type { DevlogArticle } from './types';
import { Links, type Loc } from './masters-kit';
import { PLAYER_COLUMNS, MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { KillerSpeech } from './data/killer-speech';

const TAKEN = '2026-12-21';
const T = { attempts: 454, clears: 100, fails: 20, restarts: 334, firstTry: 54, hours: 19, sittings: 13, players: 181, fifty: 15, next: 93 };

/** Attempts per floor, floor 1 first. */
const PER_FLOOR = [
  1, 4, 1, 3, 1, 1, 2, 3, 2, 1, 52, 2, 5, 1, 2, 1, 1, 2, 1, 4, 1, 1, 2, 68, 1, 1, 1, 2, 1, 1, 4, 1, 15, 1, 2, 1, 6, 2, 2, 4,
  1, 3, 1, 2, 1, 1, 41, 1, 1, 1, 1, 11, 12, 1, 1, 1, 3, 1, 1, 5, 1, 5, 1, 11, 1, 1, 1, 1, 1, 6, 1, 22, 1, 4, 1, 2, 1, 1, 13, 1,
  4, 2, 1, 3, 2, 1, 1, 1, 1, 2, 5, 1, 3, 34, 1, 13, 1, 1, 2, 2,
];
// [date, attempts started that day, first floor cleared, last floor cleared]
const DAYS: [string, number, number, number][] = [['12/18', 177, 1, 32], ['12/19', 214, 33, 90], ['12/20', 37, 91, 93], ['12/21', 26, 94, 100]];
// [floor, cleared at (KST)]
const MILESTONES: [number, string, string][] = [
  [10, '12/18 07:04', 'Dec 18, 07:04'], [20, '12/18 13:59', 'Dec 18, 13:59'], [30, '12/18 22:38', 'Dec 18, 22:38'], [40, '12/19 02:52', 'Dec 19, 02:52'],
  [50, '12/19 13:08', 'Dec 19, 13:08'], [60, '12/19 15:44', 'Dec 19, 15:44'], [70, '12/19 18:07', 'Dec 19, 18:07'], [80, '12/19 22:08', 'Dec 19, 22:08'],
  [90, '12/20 00:08', 'Dec 20, 00:08'], [100, '12/21 14:20', 'Dec 21, 14:20'],
];
// [floor, game ko, game en, attempts, first try → clear ko, en]
const WALLS: [number, string, string, number, string, string][] = [
  [24, '히든 워드 확장판', 'Hidden Word: Expansion', 68, '12/18 21:28 → 22:16', 'Dec 18, 21:28 → 22:16'],
  [11, '히든 워드', 'Hidden Word', 52, '12/18 07:04 → 07:50', 'Dec 18, 07:04 → 07:50'],
  [47, '히든 워드 확장판', 'Hidden Word: Expansion', 41, '12/19 09:19 → 12:52', 'Dec 19, 09:19 → 12:52'],
  [94, '3층 오목 · 매우 어려움 AI', 'Three-Story Omok · hardest AI', 34, '12/20 02:27 → 12/21 02:30', 'Dec 20, 02:27 → Dec 21, 02:30'],
  [72, '히든 워드 확장판 · 5점 차 이상', 'Hidden Word: Expansion · win by 5+', 22, '12/19 18:38 → 18:56', 'Dec 19, 18:38 → 18:56'],
  [33, '무거운 13 · 1등', 'Heavy 13 · finish first', 15, '12/18 23:11 → 12/19 00:38', 'Dec 18, 23:11 → Dec 19, 00:38'],
  [79, '수식의 탑 · 어려움', 'Tower of Equations · hard', 13, '12/19 21:10 → 22:00', 'Dec 19, 21:10 → 22:00'],
  [96, '벽바둑 II · 매우 어려움 AI, AI 먼저', 'Wall Go II · hardest AI, AI first', 13, '12/21 02:42 → 11:55', 'Dec 21, 02:42 → 11:55'],
  [53, '벽바둑 · 어려움 AI', 'Wall Go · hard AI', 12, '12/19 13:36 → 13:58', 'Dec 19, 13:36 → 13:58'],
  [52, '안개 슬리더 7×7 · 실수 없이', 'Fog Slither 7×7 · no mistakes', 11, '12/19 13:13 → 13:35', 'Dec 19, 13:13 → 13:35'],
  [64, '벽바둑 II · 어려움 AI, AI 먼저', 'Wall Go II · hard AI, AI first', 11, '12/19 17:21 → 17:40', 'Dec 19, 17:21 → 17:40'],
];
// [kind ko, kind en, floors, attempts]
const KINDS: [string, string, number, number][] = [
  ['논리 퍼즐', 'Logic puzzles', 47, 56],
  ['안개 슬리더', 'Fog Slither', 7, 25],
  ['AI 대전·점수 층', 'AI matches and score floors', 40, 180],
  ['히든 워드·확장판', 'Hidden Word and Expansion', 6, 193],
];
// The last thirteen floors: [floor, ko, en, attempts, time of the clearing attempt ko, en]
const FINAL: [number, string, string, number, string, string][] = [
  [88, '3개의 문 · 10번째 방까지', 'Three Doors · reach room 10', 1, '5분 32초', '5:32'],
  [89, '스타배틀 10×10 · 실수 없이', 'Star Battle 10×10 · no mistakes', 1, '5분 2초', '5:02'],
  [90, '안개 슬리더 11×11', 'Fog Slither 11×11', 2, '25분 47초, 실수 0', '25:47, no mistakes'],
  [91, '벽바둑 · 매우 어려움 AI', 'Wall Go · hardest AI', 5, '8분 19초', '8:19'],
  [92, '켄켄 9×9', 'KenKen 9×9', 1, '12분 44초', '12:44'],
  [93, '슬리더링크 14×14 · 실수 없이', 'Slitherlink 14×14 · no mistakes', 3, '12분 38초', '12:38'],
  [94, '3층 오목 · 매우 어려움 AI', 'Three-Story Omok · hardest AI', 34, '41분', '41 min'],
  [95, '컬러 잇기 7×7 · 3분 안에', 'Color Link 7×7 · within 3 min', 1, '1분 12초', '1:12'],
  [96, '벽바둑 II · 매우 어려움 AI, AI 먼저', 'Wall Go II · hardest AI, AI first', 13, '9분 12초', '9:12'],
  [97, '노노그램 15×15 · 10분 30초 안에', 'Nonogram 15×15 · within 10:30', 1, '8분 37초', '8:37'],
  [98, '컬러 링크 · 매우 어려움 AI, 15분 안에', 'Color Link Duel · hardest AI, within 15 min', 1, '51초', '0:51'],
  [99, '안개 슬리더 13×13 · 실수 없이', 'Fog Slither 13×13 · no mistakes', 2, '36분 14초, 등불 그대로', '36:14, every lamp lit'],
  [100, '슬리더링크 15×15 · 27분 안에', 'Slitherlink 15×15 · within 27 min', 2, '14분 24초', '14:24'],
];

const heat = (n: number) => (n === 1 ? 'rgba(70,211,180,.16)' : n <= 4 ? 'rgba(255,207,63,.28)' : n <= 14 ? 'rgba(255,140,60,.42)' : 'rgba(255,77,94,.62)');

/** The tower: ten rows of ten floors, floor 100 at the top right; each cell shows how many attempts the floor took. */
function TowerMap({ loc }: { loc: Loc }) {
  const ko = loc === 'ko';
  const rows = Array.from({ length: 10 }, (_, k) => 9 - k); // top row = floors 91–100
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
      <div className="grid grid-cols-10 gap-1">
        {rows.flatMap((r) => Array.from({ length: 10 }, (_, c) => {
          const floor = r * 10 + c + 1, n = PER_FLOOR[floor - 1];
          return (
            <div key={floor} title={ko ? `${floor}층 · ${n}번` : `Floor ${floor} · ${n}`} className={`relative flex aspect-square flex-col items-center justify-center rounded-md ${floor % 10 === 0 ? 'ring-1 ring-white/30' : ''}`} style={{ background: heat(n) }}>
              <span className="absolute left-1 top-0.5 font-mono text-[8px] font-bold text-white/45 sm:text-[9px]">{floor}</span>
              <span className={`mt-1.5 font-mono font-black tabular-nums ${n === 1 ? 'text-[11px] text-white/45 sm:text-[12px]' : 'text-[12px] text-white sm:text-[14px]'}`}>{n}</span>
            </div>
          );
        }))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-bold text-white/55">
        {([[1, ko ? '한 번에' : 'first try'], [3, ko ? '2–4번' : '2–4'], [9, ko ? '5–14번' : '5–14'], [30, ko ? '15번 이상' : '15+']] as [number, string][]).map(([n, label]) => (
          <span key={label} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: heat(n) }} />{label}</span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm ring-1 ring-white/30" />{ko ? '10층마다 보스 층' : 'boss floor every 10'}</span>
      </div>
    </div>
  );
}

const badges = (loc: Loc) => {
  const ko = loc === 'ko';
  const items: [string, string][] = ko
    ? [['퍼즐의 탑', '100층 · 첫 정복'], ['도전', `${T.attempts}번`], ['1층에서 100층까지', '3일 8시간 46분'], ['한 번에 넘은 층', `${T.firstTry}개`]]
    : [['Puzzle Tower', 'Floor 100 · first ever'], ['Attempts', `${T.attempts}`], ['Floor 1 to floor 100', '3 days 8 h 46 min'], ['Floors on the first try', `${T.firstTry}`]];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3">
          <p className="break-keep text-[12px] font-bold text-white/50">{label}</p>
          <p className="mt-1 break-keep text-xl font-black text-(--accent)">{value}</p>
        </div>
      ))}
    </div>
  );
};

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const killerCol = PLAYER_COLUMNS.find((c) => c.slug === 'ranker-killer')!;
  return {
    meta: {
      title: ko ? '킬러님의 퍼즐의 탑 100층 — 454번의 도전, 첫 정복의 기록 | 고수들의 비법' : "킬러's Puzzle Tower floor 100: 454 attempts, the first clear | Masters' secrets",
      description: ko
        ? `퍼즐띵크 퍼즐의 탑 100층을 처음으로 넘은 킬러님께 드리는 헌정 칼럼. 3일 8시간 46분 동안의 도전 ${T.attempts}번을 층별·날짜별로 정리했어요. 히든 워드 확장판 68번, 3층 오목 매우 어려움 34번의 벽, 하루 58개 층, 마지막 열세 층.`
        : `A tribute to 킬러, the first to clear floor 100 of PUZZLTHINK's Puzzle Tower: all ${T.attempts} attempts over 3 days 8 hours, by floor and by day. The walls (68 tries at Hidden Word: Expansion, 34 at Three-Story Omok on the hardest AI), 58 floors in one day, and the last thirteen.`,
      keywords: ko ? ['퍼즐의 탑', '퍼즐의 탑 100층', '퍼즐의 탑 공략', '퍼즐띵크', '킬러', '고수들의 비법'] : ['Puzzle Tower', 'Puzzle Tower floor 100', 'PUZZLTHINK', 'tower challenge'],
    },
    title: ko ? '킬러님의 퍼즐의 탑 100층' : "킬러's Puzzle Tower, floor 100",
    lead: ko ? `탑 꼭대기에 처음 선 사람. ${T.attempts}번의 도전을 하나도 빼지 않고 세어 봤어요.` : `The first person at the top of the tower. We counted every one of the ${T.attempts} attempts.`,
    intro: ko ? [
      `12월 21일 오후 2시 20분, 킬러님이 **퍼즐의 탑 100층**을 넘었어요. 100층까지 오른 사람은 지금 킬러님 한 명이에요. 탑에 도전한 ${T.players}명 가운데 50층을 넘은 사람이 ${T.fifty}명이고, 그다음으로 높은 기록은 ${T.next}층이에요.`,
      `첫 도전은 12월 18일 새벽 5시 34분, 1층 슬리더링크 5×5였어요. 그로부터 3일 8시간 46분, 도전 **${T.attempts}번** 끝에 100층 슬리더링크 15×15를 14분 24초에 풀었어요. 이 글은 그 ${T.attempts}번을 층별로, 날짜별로 정리한 기록이에요. 그리고 고생 많으셨다는 인사예요.`,
    ] : [
      `At 2:20 pm on 21 December, 킬러 cleared **floor 100 of Puzzle Tower**. They are the only player to have reached it. Of the ${T.players} players who have entered the tower, ${T.fifty} are past floor 50, and the next highest record is floor ${T.next}.`,
      `The first attempt was at 5:34 am on 18 December: floor 1, a 5×5 Slitherlink. Three days, eight hours and 46 minutes and **${T.attempts} attempts** later, they solved floor 100, a 15×15 Slitherlink, in 14 minutes 24 seconds. This post lays out those ${T.attempts} attempts floor by floor and day by day. And it is our way of saying: well done, and thank you.`,
    ],
    summary: ko ? `퍼즐의 탑 100층 첫 정복. 도전 ${T.attempts}번, 3일 8시간 46분. 히든 워드 확장판 68번, 3층 오목 34번의 벽과 하루 58개 층의 기록.` : `The first clear of Puzzle Tower floor 100: ${T.attempts} attempts in 3 days 8 hours. The walls, 58 floors in a day, and the last thirteen.`,
    sections: [
      {
        id: 'key-speech',
        title: ko ? '100층 첫 번째 달성자의 소감문' : 'In their own words: the first to floor 100',
        lead: ko ? '킬러님이 이 글에 직접 남겨 주신 소감이에요. 댓글 일곱 개로 나눠 쓰신 것을 한 편으로 이어 그대로 옮겼어요.' : '킬러 left these words under this post, across seven comments. Here they are as one piece.',
        blocks: [{ type: 'figure', node: <KillerSpeech loc={loc} />, wide: true }],
      },
      {
        id: 'records',
        title: ko ? '100층까지의 기록' : 'The record to floor 100',
        blocks: [
          { type: 'figure', node: badges(loc), wide: true },
          { type: 'p', text: ko
            ? `${T.attempts}번 가운데 **${T.clears}번이 층을 넘은 도전**이에요. ${T.fails}번은 지거나 시간·조건을 못 맞췄고, ${T.restarts}번은 끝까지 가지 않고 다시 시작했어요. 도전 시간을 모두 더하면 약 ${T.hours}시간이에요. 탑은 층을 건너뛸 수 없으니, 100번의 성공이 하나도 빠짐없이 필요했어요.`
            : `Of the ${T.attempts} attempts, **${T.clears} cleared a floor**. ${T.fails} were lost or missed the clock or the floor's condition, and ${T.restarts} were stopped and restarted before the end. Added up, the attempts took about ${T.hours} hours. No floor can be skipped, so every one of the hundred clears was needed.` },
        ],
      },
      {
        id: 'days',
        title: ko ? '사흘 반의 등반' : 'Three and a half days',
        lead: ko ? '하루에 58개 층을 오른 날이 있었고, 한 층에 하루를 다 쓴 날이 있었어요.' : 'One day took 58 floors; another went almost entirely into one floor.',
        blocks: [
          { type: 'table', head: ko ? ['날짜', '도전', '그날 넘은 층', '층 수'] : ['Day', 'Attempts', 'Floors cleared', 'Floors'], rows: DAYS.map(([d, a, f, l]) => [d, ko ? `${a}번` : `${a}`, ko ? `${f}층 → ${l}층` : `${f} → ${l}`, `${l - f + 1}`]), caption: ko ? '도전은 시작한 날짜로 셌어요(한국 시간).' : 'Attempts are counted by the day they started (Korean time).' },
          { type: 'p', text: ko
            ? '**12/18** 1층부터 32층. 11층 히든 워드에서 52번을 다시 도전한 날이에요. **12/19** 하루에 33층부터 90층까지, **58개 층**을 올랐어요. 60층(오후 3시 44분)에서 90층(자정 8분 뒤)까지 8시간 24분이 걸렸어요. **12/20** 91~93층을 넘은 뒤 94층에서 하루를 다 썼어요. **12/21** 새벽 2시 30분에 94층을 넘고, 그날 오후 2시 20분에 100층에 섰어요.'
            : '**Dec 18**: floors 1 to 32, the day of 52 tries at Hidden Word on floor 11. **Dec 19**: floors 33 to 90, **58 floors** in one day; from floor 60 (3:44 pm) to floor 90 (8 minutes past midnight) took 8 hours 24 minutes. **Dec 20**: floors 91–93, then the rest of the day on floor 94. **Dec 21**: floor 94 at 2:30 am, floor 100 at 2:20 pm.' },
          { type: 'table', head: ko ? ['층', '넘은 때'] : ['Floor', 'Cleared'], rows: MILESTONES.map(([f, k, e]) => [ko ? `${f}층` : `${f}`, ko ? k : e]), caption: ko ? `한 시간 넘게 쉰 때를 기준으로 나누면, ${T.sittings}번 앉아서 100층까지 올랐어요. 가장 긴 한 번은 12/19 밤 8시 57분부터 새벽 2시 44분까지예요. 77층부터 93층까지 17개 층을 넘고, 94층에 처음 들어간 데까지였어요.` : `Split wherever there was a break of more than an hour, the climb took ${T.sittings} sittings. The longest ran from 8:57 pm on Dec 19 to 2:44 am: 17 floors, 77 to 93, and the first tries at floor 94.` },
        ],
      },
      {
        id: 'map',
        title: ko ? '100층 한눈에' : 'All hundred floors',
        lead: ko ? '칸의 숫자는 그 층을 넘기까지의 도전 횟수예요.' : 'Each number is how many attempts the floor took.',
        blocks: [
          { type: 'figure', node: <TowerMap loc={loc} />, wide: true, caption: ko ? `아래 줄이 1~10층, 맨 위 줄이 91~100층이에요. 한 번에 넘은 층이 ${T.firstTry}개예요.` : `The bottom row is floors 1–10, the top row 91–100. ${T.firstTry} floors fell on the first try.` },
          { type: 'table', head: ko ? ['층의 종류', '층', '도전'] : ['Kind of floor', 'Floors', 'Attempts'], rows: KINDS.map(([k, e, f, a]) => [ko ? k : e, `${f}`, `${a}`]), caption: ko ? '논리 퍼즐: 슬리더링크·노노그램·스타배틀 같은 혼자 푸는 퍼즐 층.' : 'Logic puzzles: the solo puzzle floors, such as Slitherlink, Nonogram and Star Battle.' },
          { type: 'p', text: ko
            ? `논리 퍼즐 층 47개는 **모두 합쳐 56번** 만에 넘었어요. 슬리더링크 13개 층이 17번, 노노그램 8개 층이 9번이에요. 퍼즐은 거의 한 번에 풀고, 도전 횟수는 AI와 겨루는 층과 히든 워드에 몰려 있어요. 454번 가운데 193번(43%)이 히든 워드 여섯 층이에요.`
            : `The 47 logic-puzzle floors took **56 attempts in all**: 13 Slitherlink floors in 17, 8 Nonogram floors in 9. Puzzles went down almost at once; the attempts piled up on the AI floors and Hidden Word. 193 of the 454 (43%) were the six Hidden Word floors.` },
        ],
      },
      {
        id: 'walls',
        title: ko ? '가장 높았던 벽' : 'The highest walls',
        blocks: [
          { type: 'table', head: ko ? ['층', '게임', '도전', '처음 → 넘은 때'] : ['Floor', 'Game', 'Attempts', 'First try → cleared'], rows: WALLS.map(([f, k, e, a, tk, te]) => [ko ? `${f}층` : `${f}`, ko ? k : e, `${a}`, ko ? tk : te]) },
          { type: 'h3', text: ko ? '히든 워드: 여섯 층에 193번' : 'Hidden Word: 193 attempts on six floors' },
          { type: 'p', text: ko
            ? '도전이 가장 많았던 세 층이 모두 히든 워드예요. 24층 확장판은 68번 만에 넘었는데, 68번의 도전 시간을 다 더해도 40분이에요. 판마다 숨은 단어가 달라지니, 한 판을 오래 붙잡기보다 새 판을 받는 쪽을 택한 것으로 보여요(짐작이에요). 72층은 5점 차 이상으로 이겨야 하는 층이라 22번이 걸렸어요.'
            : 'The three most-tried floors are all Hidden Word. Floor 24 (Expansion) fell on the 68th try, yet the 68 attempts add up to just 40 minutes. Every game hides a different word, so it looks like 킬러 chose a fresh game over hanging on to a hard one (an inference). Floor 72 needs a win by five or more, and took 22.' },
          { type: 'h3', text: ko ? '94층, 꼬박 하루' : 'Floor 94: one whole day' },
          { type: 'p', text: ko
            ? '3층 오목 매우 어려움 AI. 12월 20일 새벽 2시 27분에 처음 들어가 21일 새벽 2시 30분에 넘었어요. 34번, 도전 시간만 181분이에요. 20일 밤에는 40분 가까이 이어 간 판, 21일 새벽에는 31분 이어 간 판도 끝을 보지 못했어요. 그리고 34번째 판을 41분 동안 둬서 이겼어요.'
            : 'Three-Story Omok against the hardest AI. First try at 2:27 am on Dec 20, cleared at 2:30 am on Dec 21: 34 attempts, 181 minutes of play. A game held for almost 40 minutes on the night of the 20th, and one of 31 minutes early on the 21st, didn\'t reach the end. The 34th game, 41 minutes long, was the win.' },
          { type: 'p', text: ko
            ? `20일 하루 동안 넘은 층은 91~93층 셋뿐이었어요. 「${killerCol.ko.title}」을 처음 쓸 때 "24번 도전했지만 아직 아무도 넘지 못했다"고 적은 층이 바로 여기예요.`
            : `Only floors 91–93 fell on the 20th. This is the floor that "${killerCol.en.title}" first described as "24 attempts, nobody has passed it yet".` },
          { type: 'h3', text: ko ? '96층, 밤을 넘긴 벽바둑 II' : 'Floor 96: Wall Go II through the night' },
          { type: 'p', text: ko
            ? 'AI가 먼저 두는 벽바둑 II 매우 어려움. 94층을 넘은 직후인 새벽 2시 42분부터 아홉 번, 잠깐 쉬고 오전 11시 30분부터 네 번 더 뒀어요. 13번째 판을 9분 12초에 이겼어요.'
            : 'Wall Go II against the hardest AI, with the AI moving first. Nine tries from 2:42 am, right after floor 94, then four more after a break from 11:30 am. The 13th game, 9 minutes 12 seconds, was the win.' },
          { type: 'h3', text: ko ? '52층, 등불 하나도 끄지 않고' : 'Floor 52: not one lamp lost' },
          { type: 'p', text: ko
            ? '안개 슬리더 7×7을 실수 없이 풀어야 하는 층이에요. 15분 동안 아홉 번 실패한 뒤, 열한 번째에 6분 20초 동안 한 번도 틀리지 않고 넘었어요.'
            : 'Fog Slither 7×7 without a single mistake. Nine failures in 15 minutes, then on the 11th try, 6 minutes 20 seconds without one wrong edge.' },
        ],
      },
      {
        id: 'final',
        title: ko ? '마지막 열세 층' : 'The last thirteen floors',
        lead: ko ? '80층부터가 지옥 구간이에요. 88층부터 100층까지, 넘은 도전의 기록이에요.' : 'Floor 80 on is the hell band. Floors 88 to 100, with the clearing attempt of each.',
        blocks: [
          { type: 'table', head: ko ? ['층', '게임', '도전 · 넘은 판'] : ['Floor', 'Game', 'Tries · the clear'], rows: FINAL.map(([f, k, e, a, tk, te]) => [ko ? `${f}층` : `${f}`, ko ? k : e, ko ? `${a}번 · ${tk}` : `${a} · ${te}`]) },
          { type: 'p', text: ko
            ? '98층은 컬러 링크 매우 어려움 AI를 51초 만에 이겼어요. 99층 안개 슬리더 13×13은 실수가 하나도 허용되지 않는 층이에요. 첫 도전은 38분을 붙잡다 그만뒀고, 두 번째 도전에서 36분 14초 동안 등불 하나 꺼뜨리지 않고 풀었어요.'
            : 'Floor 98: the hardest Color Link Duel AI, beaten in 51 seconds. Floor 99, Fog Slither 13×13, allows no mistake at all; the first try was held for 38 minutes and stopped, the second solved in 36 minutes 14 seconds without a lamp going out.' },
          { type: 'p', text: ko
            ? '그리고 100층, 슬리더링크 15×15를 27분 안에. 첫 도전은 11분 만에 다시 시작했고, 두 번째 도전에서 14분 24초 만에 마지막 선을 이었어요. 12월 21일 오후 2시 20분이었어요.'
            : 'Then floor 100: a 15×15 Slitherlink within 27 minutes. The first try was restarted after 11 minutes; on the second, the last line went in after 14 minutes 24 seconds. It was 2:20 pm on 21 December.' },
        ],
      },
      {
        id: 'thanks',
        title: ko ? '킬러님, 고생 많으셨어요' : '킬러, thank you',
        blocks: [
          { type: 'p', text: ko
            ? `${T.attempts}번, 정말 고생 많으셨어요. 퍼즐의 탑을 끝까지 오른 첫 분이 나와서 저희도 정말 기뻐요. 1층 슬리더링크부터 100층 슬리더링크까지, 퍼즐과 AI 대전과 단어 게임을 가리지 않고 넘어 준 기록이 이 탑을 만든 저희에게도 큰 선물이에요.`
            : `${T.attempts} attempts: thank you, and well done. We are truly happy that someone has climbed Puzzle Tower all the way. From the Slitherlink on floor 1 to the Slitherlink on floor 100, through puzzles, AI matches and word games alike, this record is a gift to us who built the tower, too.` },
          { type: 'callout', tone: 'tip', title: ko ? '킬러님, 소감 정말 고마워요' : '킬러, thank you for your words', text: ko
            ? '보내 주신 소감은 **이 글 맨 위에 그대로** 실었어요. 일곱 개로 나눠 쓰신 댓글도 아래에 하나로 모아 두었어요. 글을 읽으신 분들도 축하 댓글을 남겨 주세요.'
            : 'Your words are now **at the top of this post**, just as you wrote them, and your seven comments below are joined into one. Readers, leave a word of congratulations too.' },
          { type: 'h3', text: ko ? '함께 보기' : 'More' },
          { type: 'figure', node: <Links items={[
            { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower', sub: ko ? '100층짜리 탑, 층마다 다른 게임' : 'A hundred floors, a different game on each' },
            { href: '/devlog/ranker-killer', label: killerCol[loc].title, sub: killerCol[loc].game },
            { href: '/devlog/making-puzzle-tower', label: ko ? '퍼즐의 탑 개발기' : 'Making Puzzle Tower', sub: ko ? '100개 층을 고르고 시간을 정한 과정' : 'How the hundred floors and their clocks were chosen' },
            { href: `/devlog/${MASTERS_HUB_SLUG}`, label: ko ? '고수들의 비법 — 한눈에 보기' : "Masters' secrets at a glance", sub: ko ? '모든 고수 칼럼' : 'Every column' },
          ]} /> },
          CONTACT[loc],
        ],
      },
    ],
    sources: [
      ko
        ? `킬러님의 퍼즐의 탑 도전 ${T.attempts}번 전체: 층, 게임, 결과, 시작·끝 시각, 걸린 시간의 집계예요 (${TAKEN}).`
        : `All ${T.attempts} of 킬러's Puzzle Tower attempts: floor, game, result, start and end time and duration, aggregated (${TAKEN}).`,
      ko
        ? `탑 전체: 도전한 사람 수(${T.players}명), 50층 이상(${T.fifty}명), 두 번째로 높은 층(${T.next}층)만 썼어요. 이름은 쓰지 않았어요.`
        : `The whole tower: only the number of players (${T.players}), those at floor 50 or above (${T.fifty}) and the second-highest floor (${T.next}). No names.`,
      ko ? '층의 게임과 조건은 src/lib/puzzleTower/floors.ts 그대로예요. 탑의 판은 다른 플레이어가 계속 받는 판이라 싣지 않았어요.' : 'Floor games and conditions are those of src/lib/puzzleTower/floors.ts. Tower boards are still dealt to other players, so none is shown.',
      ko ? '"다시 시작"은 끝까지 가지 않고 나온 도전이에요. 왜 그렇게 했는지는 기록에 남지 않아서, 짐작인 곳은 그렇게 적었어요.' : '"Restarted" means an attempt left before its end. The records don\'t say why; inferences are marked as such.',
    ],
  };
}

const article: DevlogArticle = {
  slug: 'killer-tower-100',
  category: 'players',
  games: ['slitherlink', 'threeStoryOmok', 'hiddenWordPlus', 'fogSlither', 'wallgo2'],
  published: '2026-12-21',
  updated: '2026-12-22',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
