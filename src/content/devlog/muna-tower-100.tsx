// 고수들의 비법 (헌정): 무나님의 퍼즐의 탑 100층 — the second player to clear all 100 floors. A record of the 613 attempts,
// counted from the player's own tower attempts (2026-12-27) like killer-tower-100, plus aggregate numbers about everyone on
// the tower (no names). No tower board is shown: they come from pools other players still draw from.
import type { DevlogArticle } from './types';
import { Links, type Loc } from './masters-kit';
import { MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { MunaSpeech } from './data/muna-speech';
import { TowerMap } from './data/tower-map';

const TAKEN = '2026-12-27';
const T = { attempts: 613, clears: 100, fails: 235, restarts: 278, firstTry: 40, hours: 32, sittings: 14, players: 287, fifty: 21, ninety: 9, next: 98 };

/** Attempts per floor, floor 1 first. */
const PER_FLOOR = [
  1, 1, 1, 4, 1, 1, 1, 2, 1, 3, 1, 1, 5, 1, 1, 1, 7, 1, 1, 1, 1, 2, 10, 1, 2, 1, 1, 1, 3, 19, 8, 2, 2, 1, 1, 1, 2, 2, 1, 6,
  1, 4, 2, 2, 1, 2, 1, 1, 1, 2, 3, 1, 1, 11, 2, 1, 1, 4, 5, 6, 23, 21, 1, 3, 1, 1, 4, 2, 1, 4, 6, 3, 11, 7, 9, 8, 2, 2, 9, 2,
  10, 5, 23, 2, 54, 7, 15, 1, 3, 10, 5, 57, 17, 65, 1, 9, 3, 1, 43, 7,
];
// [date, attempts started that day, first floor cleared, last floor cleared]
const DAYS: [string, number, number, number][] = [
  ['12/18', 21, 1, 12], ['12/19', 63, 13, 30], ['12/20', 30, 31, 45], ['12/21', 54, 46, 60], ['12/22', 72, 61, 73],
  ['12/23', 142, 74, 86], ['12/24', 87, 87, 92], ['12/25', 81, 93, 95], ['12/26', 63, 96, 100],
];
// [floor, game ko, game en, attempts, first try → clear ko, en]
const WALLS: [number, string, string, number, string, string][] = [
  [94, '3층 오목 · 어려움 AI, 4분 30초 안에', 'Three-Story Omok · hard AI, within 4:30', 65, '12/25 09:43 → 20:46', 'Dec 25, 09:43 → 20:46'],
  [92, '켄켄 9×9', 'KenKen 9×9', 57, '12/24 15:31 → 21:18', 'Dec 24, 15:31 → 21:18'],
  [85, '안개 슬리더 10×10 · 실수 없이', 'Fog Slither 10×10 · no mistakes', 54, '12/23 18:43 → 20:03', 'Dec 23, 18:43 → 20:03'],
  [99, '안개 슬리더 13×13 · 실수 없이', 'Fog Slither 13×13 · no mistakes', 43, '12/26 07:41 → 09:25', 'Dec 26, 07:41 → 09:25'],
  [61, '슬리더링크 10×10 · 12분 안에', 'Slitherlink 10×10 · within 12 min', 23, '12/21 18:59 → 12/22 14:27', 'Dec 21, 18:59 → Dec 22, 14:27'],
  [83, '육각 슬리더링크 한 변 6 · 9분 안에', 'Hex Slitherlink, side 6 · within 9 min', 23, '12/23 18:00 → 18:39', 'Dec 23, 18:00 → 18:39'],
  [62, '무거운 13 · 1등', 'Heavy 13 · finish first', 21, '12/22 14:27 → 16:20', 'Dec 22, 14:27 → 16:20'],
  [30, '슬리더링크 9×9 · 10분 30초 안에', 'Slitherlink 9×9 · within 10:30', 19, '12/19 19:06 → 20:14', 'Dec 19, 19:06 → 20:14'],
  [93, '슬리더링크 14×14 · 실수 없이', 'Slitherlink 14×14 · no mistakes', 17, '12/24 21:19 → 12/25 09:43', 'Dec 24, 21:19 → Dec 25, 09:43'],
  [87, '슬리더링크 14×14 · 24분 안에', 'Slitherlink 14×14 · within 24 min', 15, '12/23 20:18 → 12/24 14:44', 'Dec 23, 20:18 → Dec 24, 14:44'],
];
// [kind ko, kind en, floors, attempts by 무나, attempts by 킬러 (killer-tower-100)]
const KINDS: [string, string, number, number, number][] = [
  ['논리 퍼즐', 'Logic puzzles', 47, 275, 56],
  ['안개 슬리더', 'Fog Slither', 7, 116, 25],
  ['AI 대전·점수 층', 'AI matches and score floors', 40, 213, 180],
  ['히든 워드·확장판', 'Hidden Word and Expansion', 6, 9, 193],
];
// The last thirteen floors: [floor, ko, en, attempts, the clearing attempt ko, en]
const FINAL: [number, string, string, number, string, string][] = [
  [88, '3개의 문 · 10번째 방까지', 'Three Doors · reach room 10', 1, '7분 55초', '7:55'],
  [89, '스타배틀 10×10 · 실수 없이', 'Star Battle 10×10 · no mistakes', 3, '1분 46초', '1:46'],
  [90, '안개 슬리더 11×11', 'Fog Slither 11×11', 10, '5분 22초, 실수 2', '5:22, two mistakes'],
  [91, '벽바둑 · 매우 어려움 AI', 'Wall Go · hardest AI', 5, '5분 20초', '5:20'],
  [92, '켄켄 9×9', 'KenKen 9×9', 57, '32분 18초', '32:18'],
  [93, '슬리더링크 14×14 · 실수 없이', 'Slitherlink 14×14 · no mistakes', 17, '18분 50초', '18:50'],
  [94, '3층 오목 · 어려움 AI, 4분 30초 안에', 'Three-Story Omok · hard AI, within 4:30', 65, '4분', '4:00'],
  [95, '컬러 잇기 7×7 · 3분 안에', 'Color Link 7×7 · within 3 min', 1, '40초', '0:40'],
  [96, '벽바둑 II · 매우 어려움 AI, AI 먼저', 'Wall Go II · hardest AI, AI first', 9, '5분 19초, 22 대 21', '5:19, 22 to 21'],
  [97, '노노그램 15×15 · 10분 30초 안에', 'Nonogram 15×15 · within 10:30', 3, '6분 20초', '6:20'],
  [98, '컬러 링크 · 매우 어려움 AI, 15분 안에', 'Color Link Duel · hardest AI, within 15 min', 1, '1분 22초', '1:22'],
  [99, '안개 슬리더 13×13 · 실수 없이', 'Fog Slither 13×13 · no mistakes', 43, '15분 31초, 등불 그대로', '15:31, every lamp lit'],
  [100, '슬리더링크 15×15 · 27분 안에', 'Slitherlink 15×15 · within 27 min', 7, '18분 52초', '18:52'],
];

const badges = (loc: Loc) => {
  const ko = loc === 'ko';
  const items: [string, string][] = ko
    ? [['퍼즐의 탑', '100층 · 두 번째 정복'], ['도전', `${T.attempts}번`], ['1층에서 100층까지', '7일 18시간 23분'], ['한 번에 넘은 층', `${T.firstTry}개`]]
    : [['Puzzle Tower', 'Floor 100 · second ever'], ['Attempts', `${T.attempts}`], ['Floor 1 to floor 100', '7 days 18 h 23 min'], ['Floors on the first try', `${T.firstTry}`]];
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
  return {
    meta: {
      title: ko ? '무나님의 퍼즐의 탑 100층 — 613번의 도전, 두 번째 정복의 기록 | 고수들의 비법' : "무나's Puzzle Tower floor 100: 613 attempts, the second clear | Masters' secrets",
      description: ko
        ? `퍼즐띵크 퍼즐의 탑 100층을 두 번째로 넘은 무나님께 드리는 헌정 칼럼. 7일 18시간 동안의 도전 ${T.attempts}번을 층별·날짜별로 정리했어요. 3층 오목 65번, 켄켄 9×9 57번, 실수 없는 안개 슬리더 54번과 43번의 벽.`
        : `A tribute to 무나, the second player to clear floor 100 of PUZZLTHINK's Puzzle Tower: all ${T.attempts} attempts over 7 days 18 hours, by floor and by day. The walls: 65 tries at Three-Story Omok, 57 at a 9×9 KenKen, 54 and 43 at flawless Fog Slither.`,
      keywords: ko ? ['퍼즐의 탑', '퍼즐의 탑 100층', '퍼즐의 탑 공략', '퍼즐띵크', '무나', '고수들의 비법'] : ['Puzzle Tower', 'Puzzle Tower floor 100', 'PUZZLTHINK', 'tower challenge'],
    },
    title: ko ? '무나님의 퍼즐의 탑 100층' : "무나's Puzzle Tower, floor 100",
    lead: ko ? '막힌 층 앞에서 쉰 번을 다시 시작한 사람. 두 번째로 꼭대기에 섰어요.' : 'Fifty restarts at a single wall, more than once. The second person at the top.',
    intro: ko ? [
      `12월 26일 오전 10시 50분, 무나님이 **퍼즐의 탑 100층**을 넘었어요. 킬러님에 이어 두 번째예요. 탑에 도전한 ${T.players}명 가운데 50층을 넘은 사람이 ${T.fifty}명, 90층을 넘은 사람이 ${T.ninety}명이에요. 100층에 선 사람은 아직 둘뿐이에요(12월 27일 기준).`,
      `첫 도전은 12월 18일 오후 4시 26분, 1층 슬리더링크 5×5였어요. 46초 만에 풀었죠. 그로부터 7일 18시간 23분, 도전 **${T.attempts}번** 끝에 100층 슬리더링크 15×15를 18분 52초에 풀었어요. 그 ${T.attempts}번을 하나도 빼지 않고 세어 봤어요. 그리고 고생 많으셨다는 인사예요.`,
    ] : [
      `At 10:50 am on 26 December, 무나 cleared **floor 100 of Puzzle Tower**, the second player to do so after 킬러. Of the ${T.players} players who have entered the tower, ${T.fifty} have cleared floor 50 and ${T.ninety} floor 90. Only two have stood on floor 100 (as of 27 December).`,
      `The first attempt was at 4:26 pm on 18 December: floor 1, a 5×5 Slitherlink, solved in 46 seconds. Seven days, 18 hours and 23 minutes and **${T.attempts} attempts** later, they solved floor 100, a 15×15 Slitherlink, in 18 minutes 52 seconds. We counted every one of those ${T.attempts}. And it is our way of saying: well done, and thank you.`,
    ],
    summary: ko ? `퍼즐의 탑 100층 두 번째 정복. 도전 ${T.attempts}번, 7일 18시간. 3층 오목 65번, 켄켄 57번, 안개 슬리더 54번의 벽을 넘은 기록.` : `The second clear of Puzzle Tower floor 100: ${T.attempts} attempts in 7 days 18 hours, through walls of 65, 57 and 54 tries.`,
    sections: [
      {
        id: 'key-speech',
        title: ko ? '100층 두 번째 달성자의 소감문' : 'In their own words: the second to floor 100',
        lead: ko ? '무나님이 이 글에 직접 남겨 주신 소감이에요. 댓글에 쓰신 그대로 옮겼어요.' : '무나 left these words under this post. Here they are as written.',
        blocks: [{ type: 'figure', node: <MunaSpeech loc={loc} />, wide: true }],
      },
      {
        id: 'records',
        title: ko ? '100층까지의 기록' : 'The record to floor 100',
        blocks: [
          { type: 'figure', node: badges(loc), wide: true },
          { type: 'p', text: ko
            ? `${T.attempts}번 가운데 **${T.clears}번이 층을 넘은 도전**이에요. ${T.fails}번은 지거나 조건을 못 맞췄고, ${T.restarts}번은 끝까지 가지 않고 나왔어요. 도전 시간을 모두 더하면 약 ${T.hours}시간이에요. 한 층을 넘으려고 평균 여섯 번을 도전한 셈이에요.`
            : `Of the ${T.attempts} attempts, **${T.clears} cleared a floor**. ${T.fails} were lost or missed the floor's condition, and ${T.restarts} were left before the end. Added up, the attempts took about ${T.hours} hours: six tries per floor on average.` },
          { type: 'p', text: ko
            ? '그런데 고르게 여섯 번이 아니에요. 1층부터 60층까지는 155번, 61층부터 100층까지는 **458번**이에요. 그중 219번은 네 층에 몰려 있어요. 94층, 92층, 85층, 99층이에요.'
            : 'But not six each. Floors 1 to 60 took 155 attempts; floors 61 to 100 took **458**. And 219 of them went into just four floors: 94, 92, 85 and 99.' },
        ],
      },
      {
        id: 'days',
        title: ko ? '아홉 날의 등반' : 'Nine days of climbing',
        lead: ko ? '12월 18일부터 26일까지, 하루도 빠지지 않고 층을 올랐어요.' : 'From 18 to 26 December, not one day without a new floor.',
        blocks: [
          { type: 'table', head: ko ? ['날짜', '도전', '그날 넘은 층', '층 수'] : ['Day', 'Attempts', 'Floors cleared', 'Floors'], rows: DAYS.map(([d, a, f, l]) => [d, ko ? `${a}번` : `${a}`, ko ? `${f}층 → ${l}층` : `${f} → ${l}`, `${l - f + 1}`]), caption: ko ? '도전은 시작한 날짜로 셌어요(한국 시간).' : 'Attempts are counted by the day they started (Korean time).' },
          { type: 'p', text: ko
            ? `한 시간 넘게 쉰 때를 기준으로 나누면 **${T.sittings}번** 앉아서 100층까지 올랐어요. 가장 긴 한 번은 12월 23일 오후 2시 13분부터 저녁 8시 55분까지예요. 142번을 도전해 74층부터 86층까지 열세 층을 넘었어요.`
            : `Split wherever there was a break of more than an hour, the climb took **${T.sittings} sittings**. The longest ran from 2:13 pm to 8:55 pm on 23 December: 142 attempts and thirteen floors, 74 to 86.` },
          { type: 'p', text: ko
            ? '위로 갈수록 하루에 넘는 층은 줄고 도전은 늘었어요. 19일에는 63번 도전해 열여덟 층을 넘었는데, 25일에는 81번 도전해 세 층을 넘었어요. 그래도 멈춘 날은 없었어요.'
            : 'Higher up, each day brought fewer floors for more tries: 63 attempts for eighteen floors on the 19th, 81 attempts for three on the 25th. There was still no day off.' },
        ],
      },
      {
        id: 'map',
        title: ko ? '100층 한눈에' : 'All hundred floors',
        lead: ko ? '칸의 숫자는 그 층을 넘기까지의 도전 횟수예요.' : 'Each number is how many attempts the floor took.',
        blocks: [
          { type: 'figure', node: <TowerMap loc={loc} perFloor={PER_FLOOR} />, wide: true, caption: ko ? `아래 줄이 1~10층, 맨 위 줄이 91~100층이에요. 한 번에 넘은 층이 ${T.firstTry}개예요.` : `The bottom row is floors 1–10, the top row 91–100. ${T.firstTry} floors fell on the first try.` },
        ],
      },
      {
        id: 'walls',
        title: ko ? '가장 높았던 벽' : 'The highest walls',
        blocks: [
          { type: 'table', head: ko ? ['층', '게임', '도전', '처음 → 넘은 때'] : ['Floor', 'Game', 'Attempts', 'First try → cleared'], rows: WALLS.map(([f, k, e, a, tk, te]) => [ko ? `${f}층` : `${f}`, ko ? k : e, `${a}`, ko ? tk : te]) },
          { type: 'h3', text: ko ? '92층, 켄켄 한 층에 네 시간 반' : 'Floor 92: four and a half hours on one KenKen floor' },
          { type: 'p', text: ko
            ? '시간으로는 여기가 가장 높은 벽이었어요. 크리스마스이브 오후 3시 31분에 처음 들어가 밤 9시 18분에 넘었어요. 57번, 도전 시간만 약 4시간 반이에요. 1분도 안 돼 새 판을 받은 도전이 19번이고, 24분을 붙잡다 내려놓은 판도 있었어요. 마지막 57번째 판은 32분 18초. 제한 시간 36분까지 3분 42초가 남아 있었어요.'
            : 'By time, this was the highest wall. First try at 3:31 pm on Christmas Eve, cleared at 9:18 pm: 57 attempts, about four and a half hours of play. Nineteen were swapped for a new board within a minute, and one was let go after 24 minutes. The 57th took 32 minutes 18 seconds, with 3:42 left of the floor\'s 36 minutes.' },
          { type: 'h3', text: ko ? '94층, 크리스마스의 예순다섯 판' : 'Floor 94: sixty-five games on Christmas Day' },
          { type: 'p', text: ko
            ? '3층 오목 어려움 AI를 4분 30초 안에 두 판 먼저 이겨야 하는 층이에요. 오전에 46번을 도전하고 멈췄다가, 저녁 8시 16분에 돌아와 19번을 더 뒀어요. 한 판을 따고도 두 판을 내준 적이 세 번 있었어요. 65번째에 두 판을 내리 이겼고, 걸린 시간은 4분이었어요. 그리고 같은 분에 95층 컬러 잇기를 40초 만에 넘었어요.'
            : 'Win two games of Three-Story Omok against the hard AI within 4 minutes 30 seconds. Forty-six tries in the morning, a break, then back at 8:16 pm for nineteen more. Three times 무나 won a game but lost the other two. On the 65th try they won two in a row in four minutes, and within the same minute cleared floor 95, a Color Link, in 40 seconds.' },
          { type: 'callout', tone: 'note', text: ko
            ? '94층은 12월 25일 새벽에 조건이 바뀌었어요. 킬러님이 넘을 때는 매우 어려움 AI에 50분이었고, 무나님은 바뀐 뒤의 층을 넘었어요.'
            : 'Floor 94 changed early on 25 December. 킬러 cleared it against the hardest AI with 50 minutes; 무나 cleared the floor as it is now.' },
          { type: 'h3', text: ko ? '85층과 99층, 등불을 하나도 끄지 않고' : 'Floors 85 and 99: not one lamp lost' },
          { type: 'p', text: ko
            ? '안개 슬리더를 실수 없이 풀어야 하는 두 층이에요. 선 하나만 틀려도 그 자리에서 끝나요. 85층은 1시간 20분 동안 **54번**, 99층은 1시간 44분 동안 **43번**을 도전했어요. 85층은 실패한 53번 가운데 27번이 1분을 넘기지 못했어요. 99층은 가장 오래 버틴 실패가 9분 30초였는데, 43번째에 15분 31초 동안 한 번도 틀리지 않았어요.'
            : 'Two Fog Slither floors that allow no mistake: one wrong edge and the try is over. Floor 85 took **54 tries** in 1 hour 20 minutes, floor 99 **43 tries** in 1 hour 44 minutes. On floor 85, 27 of the 53 failures ended within a minute. On floor 99 the longest failure had lasted 9 minutes 30 seconds; the 43rd try ran 15 minutes 31 seconds without a single wrong edge.' },
        ],
      },
      {
        id: 'styles',
        title: ko ? '두 사람, 두 가지 길' : 'Two climbers, two roads',
        lead: ko ? '같은 탑인데 막힌 곳이 거의 반대예요.' : 'The same tower, and almost opposite walls.',
        blocks: [
          { type: 'table', head: ko ? ['층의 종류', '층', '무나님', '킬러님'] : ['Kind of floor', 'Floors', '무나', '킬러'], rows: KINDS.map(([k, e, f, a, b]) => [ko ? k : e, `${f}`, ko ? `${a}번` : `${a}`, ko ? `${b}번` : `${b}`]), caption: ko ? `도전 횟수예요. 모두 더하면 무나님 ${T.attempts}번, 킬러님 454번이에요.` : `Attempts: ${T.attempts} for 무나 and 454 for 킬러 in all.` },
          { type: 'p', text: ko
            ? '킬러님이 193번을 도전한 히든 워드 여섯 층을, 무나님은 **9번** 만에 넘었어요. 네 층은 한 번에 이겼어요. 킬러님이 68번을 쓴 24층도 첫 판에 3분 3초였어요. 대신 킬러님이 56번에 지나간 논리 퍼즐 층에서 무나님은 275번을 도전했어요.'
            : 'The six Hidden Word floors that took 킬러 193 attempts took 무나 **nine**. Four fell on the first try, including floor 24, 킬러\'s 68-try wall, in 3 minutes 3 seconds. In return, the logic-puzzle floors 킬러 passed in 56 attempts took 무나 275.' },
          { type: 'p', text: ko
            ? '무나님은 퍼즐을 빨리 놓고 새 판을 받는 쪽이었던 것으로 보여요(짐작이에요). 83층 육각 슬리더링크에서는 실패한 22번 가운데 14번이 1분 안에 끝났어요. 손에 맞는 판이 오면 끝까지 붙잡았고요. 잘하는 게임이 달라도 꼭대기에 닿을 수 있다는 걸 두 기록이 함께 보여 줘요.'
            : 'It looks like 무나 preferred to let a puzzle go early and take a fresh board (an inference): on floor 83, a Hex Slitherlink, 14 of the 22 failures ended within a minute. When a board fit, they held on to the end. Together the two records show that you can reach the top with very different strengths.' },
        ],
      },
      {
        id: 'final',
        title: ko ? '마지막 열세 층' : 'The last thirteen floors',
        lead: ko ? '88층부터 100층까지, 넘은 도전의 기록이에요.' : 'Floors 88 to 100, with the clearing attempt of each.',
        blocks: [
          { type: 'table', head: ko ? ['층', '게임', '도전 · 넘은 판'] : ['Floor', 'Game', 'Tries · the clear'], rows: FINAL.map(([f, k, e, a, tk, te]) => [ko ? `${f}층` : `${f}`, ko ? k : e, ko ? `${a}번 · ${tk}` : `${a} · ${te}`]) },
          { type: 'p', text: ko
            ? '96층 벽바둑 II는 AI가 먼저 두는 매우 어려움이에요. 아홉 번째 판을 **22 대 21**, 딱 한 점 차로 이겼어요.'
            : 'Floor 96 is Wall Go II against the hardest AI, with the AI moving first. The ninth game was won **22 to 21**, by a single point.' },
          { type: 'p', text: ko
            ? '12월 26일은 오전 7시 6분에 시작했어요. 96층부터 99층까지 네 층을 넘고 9시 25분에 100층에 들어섰어요. 슬리더링크 15×15를 27분 안에. 여섯 판은 도중에 내려놓았고, 그중 하나는 거의 22분을 붙잡은 판이었어요. 일곱 번째 판에서 18분 52초 만에 마지막 선을 이었어요. 오전 10시 50분이었어요.'
            : 'December 26 began at 7:06 am. Four floors, 96 to 99, then floor 100 at 9:25: a 15×15 Slitherlink within 27 minutes. Six boards were let go, one of them after almost 22 minutes. On the seventh, the last line went in after 18 minutes 52 seconds. It was 10:50 am.' },
        ],
      },
      {
        id: 'thanks',
        title: ko ? '무나님, 고생 많으셨어요' : '무나, thank you',
        blocks: [
          { type: 'p', text: ko
            ? `${T.attempts}번, 정말 고생 많으셨어요. 한 층에서 쉰 번 넘게 막히고도 다시 시작 버튼을 누른 날이 세 번이나 있었어요. 크리스마스이브의 켄켄과 크리스마스의 3층 오목까지, 탑에서 보내 주신 아홉 날이 탑을 만든 저희에게 큰 선물이었어요. 두 번째 100층, 진심으로 축하드려요.`
            : `${T.attempts} attempts: thank you, and well done. On three different days a single floor held you up more than fifty times, and you pressed start again. From the KenKen on Christmas Eve to the omok on Christmas Day, the nine days you spent on the tower were a gift to us who built it. Congratulations on the second floor 100.` },
          { type: 'callout', tone: 'tip', title: ko ? '무나님, 소감 정말 고마워요' : '무나, thank you for your words', text: ko
            ? '보내 주신 소감은 **이 글 맨 위에 그대로** 실었어요. 슬리더링크가 나올 때마다 바로 다시 시작하셨다는 말씀, 613번의 기록과 그대로 맞아떨어졌어요. 글을 읽으신 분들도 축하 댓글을 남겨 주세요.'
            : 'Your words are now **at the top of this post**, just as you wrote them. Restarting at once whenever Slitherlink came up is exactly what the 613 attempts show. Readers, leave a word of congratulations too.' },
          { type: 'h3', text: ko ? '함께 보기' : 'More' },
          { type: 'figure', node: <Links items={[
            { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower', sub: ko ? '100층짜리 탑, 층마다 다른 게임' : 'A hundred floors, a different game on each' },
            { href: '/devlog/killer-tower-100', label: ko ? '킬러님의 퍼즐의 탑 100층' : "킬러's Puzzle Tower, floor 100", sub: ko ? '첫 정복의 기록과 소감' : 'The first clear, in their own words too' },
            { href: '/devlog/s0-0n-tower-100', label: ko ? 's0_0n님의 퍼즐의 탑 100층' : "s0_0n's Puzzle Tower, floor 100", sub: ko ? '세 번째 정복, 가장 적은 도전' : 'The third clear, in the fewest attempts' },
            { href: '/devlog/daramjwi17-tower-100', label: ko ? '행복한 다람쥐17님의 퍼즐의 탑 100층' : "행복한 다람쥐17's Puzzle Tower, floor 100", sub: ko ? '네 번째 정복, 700번의 도전' : 'The fourth clear, 700 attempts' },
            { href: '/game-theory/puzzle-tower-floors', label: ko ? '퍼즐의 탑 층별 안내' : 'Puzzle Tower, floor by floor', sub: ko ? '100개 층의 게임과 조건' : 'The game and condition of every floor' },
            { href: `/devlog/${MASTERS_HUB_SLUG}`, label: ko ? '고수들의 비법 — 한눈에 보기' : "Masters' secrets at a glance", sub: ko ? '모든 고수 칼럼' : 'Every column' },
          ]} /> },
          CONTACT[loc],
        ],
      },
    ],
    sources: [
      ko
        ? `무나님의 퍼즐의 탑 도전 ${T.attempts}번 전체: 층, 게임, 결과, 시작·끝 시각, 걸린 시간의 집계예요 (${TAKEN}). 도전 시간의 합에서는 창을 켜 둔 채 제한 시간을 넘긴 도전 다섯 번을 뺐어요.`
        : `All ${T.attempts} of 무나's Puzzle Tower attempts: floor, game, result, start and end time and duration, aggregated (${TAKEN}). The total time leaves out five attempts whose tab stayed open past the floor's limit.`,
      ko
        ? `탑 전체: 도전한 사람 수(${T.players}명), 50층 이상(${T.fifty}명), 90층 이상(${T.ninety}명)만 썼어요. 킬러님의 숫자는 「킬러님의 퍼즐의 탑 100층」에 실린 그대로예요.`
        : `The whole tower: only the number of players (${T.players}), those at floor 50 or above (${T.fifty}) and at 90 or above (${T.ninety}). 킬러's numbers are those published in the floor-100 column about them.`,
      ko ? '층의 게임과 조건은 src/lib/puzzleTower/floors.ts 그대로예요. 탑의 판은 다른 플레이어가 계속 받는 판이라 싣지 않았어요.' : 'Floor games and conditions are those of src/lib/puzzleTower/floors.ts. Tower boards are still dealt to other players, so none is shown.',
      ko ? '끝까지 가지 않고 나온 도전은, 왜 그렇게 했는지 기록에 남지 않아요. 짐작인 곳은 그렇게 적었어요.' : 'The records don\'t say why an attempt was left before its end; inferences are marked as such.',
    ],
  };
}

const article: DevlogArticle = {
  slug: 'muna-tower-100',
  category: 'players',
  games: ['kenken', 'fogSlither', 'threeStoryOmok', 'slitherlink', 'hiddenWordPlus'],
  published: '2026-12-27',
  updated: '2026-12-28',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
