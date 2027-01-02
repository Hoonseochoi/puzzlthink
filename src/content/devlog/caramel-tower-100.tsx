// 고수들의 비법 (헌정): 카라멜님의 퍼즐의 탑 100층 — the seventh player to clear all 100 floors, and the first of 2027. Counted from the
// player's own tower attempts (2027-01-02) like candinable-tower-100, plus aggregate numbers about everyone on the tower (no names). No
// tower board is shown: they come from pools other players still draw from.
import type { DevlogArticle } from './types';
import { Links, type Loc } from './masters-kit';
import { MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { TowerMap } from './data/tower-map';
import { TowerBadges, climbersTable, daysTable, finalTable, wallsTable, type Day, type Final, type Wall } from './data/tower-tribute';

const TAKEN = '2027-01-02';
const T = { attempts: 590, clears: 100, fails: 249, restarts: 241, firstTry: 30, players: 339, fifty: 30, ninety: 14 };

/** Attempts per floor, floor 1 first. */
const PER_FLOOR = [
  1, 1, 1, 1, 2, 1, 1, 4, 1, 2, 5, 3, 3, 2, 2, 3, 2, 2, 1, 1, 1, 1, 9, 8, 2, 1, 1, 1, 4, 3, 1, 5, 8, 2, 1, 1, 12, 2, 4, 11,
  3, 3, 3, 1, 6, 5, 2, 2, 5, 7, 2, 1, 2, 1, 10, 4, 1, 2, 3, 2, 6, 21, 2, 6, 1, 1, 3, 3, 1, 38, 4, 9, 2, 6, 4, 6, 3, 1, 4, 3,
  56, 2, 3, 3, 3, 18, 3, 2, 2, 1, 31, 15, 26, 11, 1, 15, 1, 1, 89, 1,
];
const DAYS: Day[] = [
  ['12/24', 36, [1, 17]], ['12/29', 184, [18, 66]], ['12/30', 157, [67, 85]],
  ['12/31', 50, [86, 90]], ['1/1', 72, [91, 97]], ['1/2', 91, [98, 100]],
];
const WALLS: Wall[] = [
  [99, '안개 슬리더 13×13 · 실수 없이', 'Fog Slither 13×13 · no mistakes', 89, '01/02 00:04 → 03:54', 'Jan 2, 00:04 → 03:54'],
  [81, '벽바둑 II · 매우 어려움 AI', 'Wall Go II · hardest AI', 56, '12/30 10:46 → 17:55', 'Dec 30, 10:46 → 17:55'],
  [70, '컬러 링크 · 매우 어려움 AI', 'Color Link Duel · hardest AI', 38, '12/30 02:39 → 03:31', 'Dec 30, 02:39 → 03:31'],
  [91, '벽바둑 · 매우 어려움 AI', 'Wall Go · hardest AI', 31, '12/31 10:51 → 01/01 02:21', 'Dec 31, 10:51 → Jan 1, 02:21'],
  [93, '슬리더링크 14×14 · 실수 없이', 'Slitherlink 14×14 · no mistakes', 26, '01/01 12:02 → 16:54', 'Jan 1, 12:02 → 16:54'],
  [62, '무거운 13 · 1등', 'Heavy 13 · finish first', 21, '12/29 22:32 → 23:31', 'Dec 29, 22:32 → 23:31'],
  [86, '무거운 13 · 1등', 'Heavy 13 · finish first', 18, '12/30 22:08 → 12/31 04:29', 'Dec 30, 22:08 → Dec 31, 04:29'],
  [92, '켄켄 9×9', 'KenKen 9×9', 15, '01/01 02:24 → 12:02', 'Jan 1, 02:24 → 12:02'],
  [96, '벽바둑 II · 매우 어려움 AI, AI 먼저', 'Wall Go II · hardest AI, AI first', 15, '01/01 20:49 → 23:56', 'Jan 1, 20:49 → 23:56'],
];
const FINAL: Final[] = [
  [88, 2, '4분 25초', '4:25'], [89, 2, '1분 44초', '1:44'], [90, 1, '6분 6초, 실수 1', '6:06, one mistake'], [91, 31, '12분 13초, 22 대 20', '12:13, 22 to 20'],
  [92, 15, '16분 4초', '16:04'], [93, 26, '9분 17초', '9:17'], [94, 11, '55초, 2 대 0', '0:55, 2 to 0'], [95, 1, '12초', '0:12'],
  [96, 15, '9분 29초, 24 대 19', '9:29, 24 to 19'], [97, 1, '5분 45초', '5:45'], [98, 1, '1분 16초', '1:16'], [99, 89, '9분 41초, 등불 그대로', '9:41, every lamp lit'], [100, 1, '10분 5초', '10:05'],
];

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '카라멜님의 퍼즐의 탑 100층 — 99층에서 89번, 새해 첫 정복 | 고수들의 비법' : "카라멜's Puzzle Tower floor 100: 89 tries at floor 99, the first clear of 2027 | Masters' secrets",
      description: ko
        ? `퍼즐띵크 퍼즐의 탑 100층을 일곱 번째로 넘은 카라멜님께 드리는 헌정 칼럼. 도전 ${T.attempts}번을 층별·날짜별로 정리했어요. 99층 안개 슬리더를 89번 만에, 100층은 한 번에 10분 5초. 일곱 정복자 가운데 가장 빠른 100층이에요.`
        : `A tribute to 카라멜, the seventh player to clear floor 100 of PUZZLTHINK's Puzzle Tower: ${T.attempts} attempts, 89 of them at the Fog Slither on floor 99, then floor 100 on the first try in 10:05, the fastest of the seven.`,
      keywords: ko ? ['퍼즐의 탑', '퍼즐의 탑 100층', '퍼즐의 탑 99층', '퍼즐의 탑 공략', '퍼즐띵크', '카라멜', '안개 슬리더', '고수들의 비법'] : ['Puzzle Tower', 'Puzzle Tower floor 100', 'PUZZLTHINK', 'tower challenge', 'Fog Slither'],
    },
    title: ko ? '카라멜님의 퍼즐의 탑 100층' : "카라멜's Puzzle Tower, floor 100",
    lead: ko ? '안개 앞에서 여든아홉 번. 그리고 4초 뒤에 시작한 100층은 단 한 번에, 가장 빠르게.' : 'Eighty-nine tries in the fog. Then floor 100, begun four seconds later: one try, and the fastest yet.',
    intro: ko ? [
      `1월 2일 새벽 4시 5분, 카라멜님이 **퍼즐의 탑 100층**을 넘었어요. 킬러님, 무나님, s0_0n님, 행복한 다람쥐17님, 현경렬클론님, 캔디너블님에 이어 일곱 번째, 그리고 2027년의 첫 정복이에요. 탑에 도전한 ${T.players}명 가운데 50층을 넘은 사람이 ${T.fifty}명, 90층을 넘은 사람이 ${T.ninety}명, 100층에 선 사람은 이제 일곱이에요(1월 2일 기준).`,
      `첫 도전은 크리스마스이브 낮 12시 37분, 1층 슬리더링크 5×5였어요. 그로부터 8일 15시간 27분, 도전 **${T.attempts}번**. 그 ${T.attempts}번을 하나도 빼지 않고 세어 봤어요. 그리고 고생 많으셨다는 인사예요.`,
    ] : [
      `At 4:05 am on 2 January, 카라멜 cleared **floor 100 of Puzzle Tower**: the seventh player to do so, after 킬러, 무나, s0_0n, 행복한 다람쥐17, 현경렬클론 and 캔디너블, and the first of 2027. Of the ${T.players} players who have entered the tower, ${T.fifty} have cleared floor 50, ${T.ninety} floor 90, and now seven have stood on floor 100 (as of 2 January).`,
      `The first attempt was at 12:37 pm on Christmas Eve: floor 1, a 5×5 Slitherlink. Eight days, 15 hours and 27 minutes and **${T.attempts} attempts** later came the last. We counted every one of those ${T.attempts}. And it is our way of saying: well done, and thank you.`,
    ],
    summary: ko ? `퍼즐의 탑 100층 일곱 번째 정복, 2027년 첫 정복. 도전 ${T.attempts}번. 99층 안개 슬리더를 89번 만에 풀고, 100층은 단 한 번에 10분 5초로 넘은 기록.` : `The seventh clear of Puzzle Tower floor 100 and the first of 2027, in ${T.attempts} attempts: 89 tries at the Fog Slither on floor 99, then floor 100 on the first try in 10:05.`,
    sections: [
      {
        id: 'records',
        title: ko ? '100층까지의 기록' : 'The record to floor 100',
        blocks: [
          { type: 'figure', wide: true, node: <TowerBadges items={ko
            ? [['퍼즐의 탑', '100층 · 일곱 번째 정복'], ['도전', `${T.attempts}번`], ['1층에서 100층까지', '8일 15시간 27분'], ['100층 (일곱 분 중 최단)', '10분 5초']]
            : [['Puzzle Tower', 'Floor 100 · seventh ever'], ['Attempts', `${T.attempts}`], ['Floor 1 to floor 100', '8 days 15 h 27 min'], ['Floor 100 (fastest of the seven)', '10:05']]} /> },
          { type: 'p', text: ko
            ? `${T.attempts}번 가운데 **${T.clears}번이 층을 넘은 도전**이에요. ${T.fails}번은 지거나 조건을 못 맞췄고, ${T.restarts}번은 끝까지 가지 않고 나왔어요. 도전 시간을 모두 더하면 약 25시간 반이에요.`
            : `Of the ${T.attempts} attempts, **${T.clears} cleared a floor**. ${T.fails} were lost or missed the floor's condition, and ${T.restarts} were left before the end. Added up, the attempts took about 25 and a half hours.` },
          { type: 'p', text: ko
            ? `한 번에 넘은 층은 ${T.firstTry}개예요. 나머지 **일흔 층은 다시 도전해서** 넘었어요. 그리고 183번이 세 층에 몰려 있어요. 99층, 81층, 70층이에요.`
            : `${T.firstTry} floors fell on the first try. The other **seventy were cleared by coming back**, and 183 of the attempts went into just three floors: 99, 81 and 70.` },
        ],
      },
      {
        id: 'days',
        title: ko ? '나흘을 쉬고, 하루에 49층' : 'Four days away, then 49 floors in a day',
        lead: ko ? '도전한 날은 엿새뿐이에요.' : 'There were only six days of climbing.',
        blocks: [
          daysTable(loc, DAYS),
          { type: 'p', text: ko
            ? '크리스마스이브에 17층까지 오르고, 18층에서 멈췄어요. 다음 도전은 나흘이 지난 12월 29일 새벽 2시 8분. 등식 신호 18층을 그 자리에서 넘고, 그날 하루에 **18층부터 66층까지 마흔아홉 층**을 올랐어요.'
            : 'Christmas Eve ended at floor 17, with floor 18 still closed. The next attempt came after four days without one, at 2:08 am on 29 December. Floor 18, Equation Signal, was cleared right there, and by the end of that day so were **forty-nine floors, 18 to 66**.' },
          { type: 'p', text: ko
            ? '돌아온 날부터 100층까지는 나흘 하고 두 시간쯤 걸렸어요. 554번의 도전이 그 안에 있어요. 네 번에 한 번은 새벽 2시에서 4시 사이에 시작했어요.'
            : 'From that return to floor 100 took about four days and two hours, with 554 attempts inside them. One attempt in four began between 2 and 4 in the morning.' },
        ],
      },
      {
        id: 'map',
        title: ko ? '100층 한눈에' : 'All hundred floors',
        lead: ko ? '칸의 숫자는 그 층을 넘기까지의 도전 횟수예요.' : 'Each number is how many attempts the floor took.',
        blocks: [
          { type: 'figure', node: <TowerMap loc={loc} perFloor={PER_FLOOR} />, wide: true, caption: ko ? `아래 줄이 1~10층, 맨 위 줄이 91~100층이에요. 맨 위 줄의 89와 1이 나란히 있는 곳이 99층과 100층이에요.` : `The bottom row is floors 1–10, the top row 91–100. The 89 and the 1 side by side at the top right are floors 99 and 100.` },
        ],
      },
      {
        id: 'fog',
        title: ko ? '99층, 안개 속의 여든아홉 번' : 'Floor 99: eighty-nine tries in the fog',
        lead: ko ? '일곱 정복자가 이 층에서 남긴 도전 가운데 가장 많고, 가장 빠르게 끝났어요.' : 'The most tries any of the seven has needed here, and the fastest clear.',
        blocks: [
          { type: 'p', text: ko
            ? '99층은 안개 슬리더 13×13이에요. 안개가 걷힌 만큼만 보면서 선을 잇는데, 이 층에서는 **한 번만 틀려도 끝**이에요. 카라멜님은 1월 2일 0시 4분에 첫 판을 시작했어요.'
            : 'Floor 99 is a 13×13 Fog Slither. You draw the loop seeing only what the fog has given up, and on this floor **one wrong edge ends the try.** 카라멜 began the first board at 12:04 am on 2 January.' },
          { type: 'p', text: ko
            ? '**여든네 번을 단 한 번의 실수로 돌아섰어요.** 네 번은 도중에 나왔어요. 틀린 판은 대개 2분이 안 되어 끝났고, 다음 판을 시작하기까지는 대개 2초가 안 걸렸어요. 새벽 1시 17분에 시작한 판은 10분 21초를 버텼지만, 그 판도 마지막에 한 번 틀렸어요.'
            : '**Eighty-four tries ended on a single wrong edge**, and four were left halfway. A failed board usually lasted under two minutes, and the next one usually began less than two seconds later. One board, begun at 1:17 am, held for 10 minutes 21 seconds, and then it too ended on one mistake.' },
          { type: 'p', text: ko
            ? '새벽 3시 45분에 시작한 여든아홉 번째 판. 등불을 하나도 잃지 않고 **9분 41초**에 길을 닫았어요. 앞선 여섯 정복자 가운데 가장 빨랐던 무나님의 15분 31초보다 6분 가까이 짧아요. 첫 판부터 3시간 50분이 지난 뒤였어요.'
            : 'Then the eighty-ninth, begun at 3:45 am: the loop closed in **9 minutes 41 seconds**, every lamp still lit. That is almost six minutes under the 15:31 of 무나, until then the fastest of the climbers. Three hours and fifty minutes had passed since the first board.' },
          { type: 'callout', tone: 'tip', title: ko ? '4초 뒤, 100층' : 'Four seconds later, floor 100', text: ko
            ? '99층을 넘은 시각이 3시 54분 56초, 100층에 들어선 시각이 55분 0초예요. 슬리더링크 15×15, 제한 시간 27분. 카라멜님은 쉬지 않고 들어간 첫 판을 10분 5초에 풀었어요. 캔디너블님의 11분 58초를 넘어, 일곱 분 가운데 가장 빠른 100층이에요.'
            : 'Floor 99 fell at 3:54:56, and floor 100 began at 3:55:00: a 15×15 Slitherlink within 27 minutes. 카라멜 solved the first board in 10 minutes 5 seconds, past the 11:58 of 캔디너블 and the fastest floor 100 of the seven.' },
        ],
      },
      {
        id: 'walls',
        title: ko ? '가장 높았던 벽' : 'The highest walls',
        lead: ko ? '도전이 많았던 아홉 층이에요.' : 'The nine floors that took the most tries.',
        blocks: [
          wallsTable(loc, WALLS),
          { type: 'h3', text: ko ? '81층, 22 대 23에서 21 대 15까지' : 'Floor 81: from 22–23 to 21–15' },
          { type: 'p', text: ko
            ? '벽바둑 II 매우 어려움 AI. 오전에 스물세 판, 점심 뒤에 열여섯 판을 두고도 넘지 못했어요. 오후 5시 14분에 다시 앉은 뒤로는 점수가 바짝 붙었어요. 22 대 23, 21 대 22, 23 대 24. **한 점 차로 진 판만 세 번**이에요. 그리고 쉰여섯 번째 판, **21 대 15.**'
            : 'Wall Go II against the hardest AI. Twenty-three games in the morning and sixteen after lunch were not enough. Back again at 5:14 pm, the scores closed in: 22 to 23, 21 to 22, 23 to 24, **three games lost by a single point.** The fifty-sixth game ended **21 to 15.**' },
          { type: 'h3', text: ko ? '70층, 새벽 52분 동안 서른여덟 판' : 'Floor 70: thirty-eight games in 52 minutes' },
          { type: 'p', text: ko
            ? '컬러 링크 매우 어려움 AI에게 **서른다섯 번을 졌어요.** 한 판은 대개 1분 남짓. 새벽 3시 30분에 시작한 서른여덟 번째 판을 56초 만에 이겼어요. 같은 상대를 다시 만난 98층에서는 **첫 판에** 이겼어요. 캔디너블님이 마흔한 번을 도전한 층이에요.'
            : 'The hardest AI at Color Link Duel won **thirty-five times**, mostly in a little over a minute each. The thirty-eighth game, begun at 3:30 am, was won in 56 seconds. When the same opponent returned on floor 98, **the first game was enough.** That floor took 캔디너블 forty-one.' },
          { type: 'h3', text: ko ? '91층, 해를 넘긴 벽바둑' : 'Floor 91: a Wall Go game across the year' },
          { type: 'p', text: ko
            ? '12월 31일 오전 10시 51분에 시작했어요. 밤 11시 47분에 스물여덟 번째 판을 두고 나서 새해를 맞았고, 새벽 2시 7분에 돌아왔어요. 서른한 번째 판, **22 대 20.** 두 점 차로 넘은, 카라멜님의 2027년 첫 층이에요.'
            : 'It began at 10:51 am on 31 December. The twenty-eighth game started at 11:47 pm; the new year came; and at 2:07 am 카라멜 was back. The thirty-first ended **22 to 20**: a floor won by two points, and the first of 2027 for 카라멜.' },
        ],
      },
      {
        id: 'pace',
        title: ko ? '퍼즐은 빠르게, 벽바둑은 천천히' : 'Fast on the puzzles, slow at Wall Go',
        lead: ko ? '넘은 판만 모아 보면 두 가지 속도가 보여요.' : 'The winning boards show two different speeds.',
        blocks: [
          { type: 'list', items: ko ? [
            '**안개 슬리더.** 탑에 나오는 일곱 층 가운데 다섯 층을 일곱 분 중 가장 짧은 시간에 풀었어요. 15층, 52층, 60층, 85층, 99층이에요.',
            '**컬러 잇기 7×7.** 36층은 18초, 69층은 17초, 95층은 **12초.** 세 층 모두 일곱 분 중 가장 빨라요.',
            '**노노그램 15×15.** 67층은 8분 6초, 97층은 5분 45초. 97층은 한 번에 넘었어요.',
            '**카쿠로 8×8.** 71층을 5분 23초에 풀었어요. 다음으로 빠른 기록은 무나님의 6분 25초예요.',
          ] : [
            '**Fog Slither.** On five of its seven floors 카라멜 has the shortest clear of the seven climbers: 15, 52, 60, 85 and 99.',
            '**Color Link 7×7.** Floor 36 in 18 seconds, floor 69 in 17, floor 95 in **12**. All three are the fastest of the seven.',
            '**Nonogram 15×15.** Floor 67 in 8:06 and floor 97 in 5:45, the latter on the first try.',
            '**Kakuro 8×8.** Floor 71 in 5:23. The next fastest is 무나, in 6:25.',
          ] },
          { type: 'p', text: ko
            ? '시간이 정해진 점수 게임 여덟 층을 빼면 아흔두 층이 남아요. 그 가운데 **스물아홉 층**에서 카라멜님의 기록이 일곱 분 중 가장 빨라요.'
            : 'Leave out the eight score floors, which run on a fixed clock, and ninety-two remain. On **twenty-nine** of them the clear by 카라멜 is the fastest of the seven.' },
          { type: 'p', text: ko
            ? '벽바둑은 반대예요. 91층에서 진 판은 길어야 5분 1초였는데, 이긴 판은 **12분 13초**였어요. 96층도 진 판은 4분을 넘지 않았고, 이긴 판은 **9분 29초**였어요. 두 층 모두 일곱 분의 이긴 판 가운데 가장 길어요. 막힌 대국이 있다면, 한 수에 시간을 더 써 보는 것도 방법이에요.'
            : 'Wall Go is the other way round. On floor 91 no lost game lasted longer than 5:01; the one that won took **12 minutes 13 seconds**. On floor 96 no loss reached four minutes, and the win took **9:29**. Both are the longest winning games of the seven. If a match has you stuck, giving each move more time is one thing to try.' },
        ],
      },
      {
        id: 'styles',
        title: ko ? '일곱 사람, 일곱 가지 길' : 'Seven climbers, seven roads',
        lead: ko ? '같은 탑인데 막힌 곳도, 가볍게 지나간 곳도 모두 달라요.' : 'The same tower, with different walls and different easy stretches for each.',
        blocks: [
          climbersTable(loc, 6, 7),
          { type: 'p', text: ko
            ? '카라멜님의 안개 슬리더 100번 가운데 **89번이 99층 한 층**이에요. 나머지 여섯 층은 모두 합쳐 열한 번, 캔디너블님과 함께 가장 적어요. 여섯 번의 안개를 가볍게 지나온 분을 마지막 안개가 세 시간 넘게 붙잡은 거예요.'
            : 'Of the 100 tries 카라멜 spent on Fog Slither, **89 were on floor 99 alone.** The other six fog floors took eleven between them, level with 캔디너블 for the fewest. The player who had walked lightly through six fogs was held by the last one for more than three hours.' },
        ],
      },
      {
        id: 'final',
        title: ko ? '마지막 열세 층' : 'The last thirteen floors',
        lead: ko ? '88층부터 100층까지, 넘은 도전의 기록이에요.' : 'Floors 88 to 100, with the clearing attempt of each.',
        blocks: [
          finalTable(loc, FINAL),
          { type: 'p', text: ko
            ? '마지막 다섯 층은 한 번에 이어졌어요. 1월 1일 밤 11시 10분에 앉아 96층을 넘고, 97층과 98층을 첫 판에 지나, 99층에서 여든아홉 번, 100층에서 한 번. 일어난 건 새벽 4시 5분이에요. **4시간 54분, 106번의 도전**이었어요.'
            : 'The last five floors came in one sitting. It began at 11:10 pm on 1 January: floor 96 cleared, floors 97 and 98 on the first try, eighty-nine tries at 99, and one at 100. It ended at 4:05 am, after **4 hours 54 minutes and 106 attempts.**' },
        ],
      },
      {
        id: 'thanks',
        title: ko ? '카라멜님, 고생 많으셨어요' : '카라멜, thank you',
        blocks: [
          { type: 'p', text: ko
            ? `${T.attempts}번, 정말 고생 많으셨어요. 같은 층에서 여든여덟 번을 돌아서고도 여든아홉 번째 판을 여는 일은 아무나 할 수 있는 게 아니에요. 그 판이 일곱 정복자 가운데 가장 빠른 판이었다는 게 더 멋져요. 새해 첫 불빛을 켜 주셔서 고맙고, 진심으로 축하드려요.`
            : `${T.attempts} attempts: thank you, and well done. Not everyone opens an eighty-ninth board after eighty-eight have turned them away, and it is all the better that the eighty-ninth was the fastest of the seven climbers'. Congratulations on the first light of the new year at the top.` },
          { type: 'callout', tone: 'tip', title: ko ? '카라멜님, 소감을 들려주세요' : '카라멜, tell us how it was', text: ko
            ? '99층을 넘던 새벽은 어땠는지, 안개 슬리더를 빠르게 푸는 비결, 다음에 오를 분들께 해 주고 싶은 말, 무엇이든 좋아요. 아래 댓글로 남겨 주시면 이 글에 함께 실을게요. 글을 읽으신 분들도 축하 댓글을 남겨 주세요.'
            : 'What that night on floor 99 was like, the secret to solving Fog Slither so fast, a word for the next climbers: anything you like. Leave it in the comments below and we will add it to this post. Readers, leave a word of congratulations too.' },
          { type: 'h3', text: ko ? '함께 보기' : 'More' },
          { type: 'figure', node: <Links items={[
            { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower', sub: ko ? '100층짜리 탑, 층마다 다른 게임' : 'A hundred floors, a different game on each' },
            { href: '/devlog/candinable-tower-100', label: ko ? '캔디너블님의 퍼즐의 탑 100층' : "캔디너블's Puzzle Tower, floor 100", sub: ko ? '여섯 번째 정복, 가장 적은 417번' : 'The sixth clear, in the fewest attempts' },
            { href: '/devlog/hkr-clone-tower-100', label: ko ? '현경렬클론님의 퍼즐의 탑 100층' : "현경렬클론's Puzzle Tower, floor 100", sub: ko ? '다섯 번째 정복, 켄켄 앞에서 58번' : 'The fifth clear, 58 tries at one KenKen' },
            { href: '/devlog/daramjwi17-tower-100', label: ko ? '행복한 다람쥐17님의 퍼즐의 탑 100층' : "행복한 다람쥐17's Puzzle Tower, floor 100", sub: ko ? '네 번째 정복, 700번의 도전' : 'The fourth clear, in 700 attempts' },
            { href: '/devlog/s0-0n-tower-100', label: ko ? 's0_0n님의 퍼즐의 탑 100층' : "s0_0n's Puzzle Tower, floor 100", sub: ko ? '세 번째 정복, 450번의 도전' : 'The third clear, in 450 attempts' },
            { href: '/devlog/muna-tower-100', label: ko ? '무나님의 퍼즐의 탑 100층' : "무나's Puzzle Tower, floor 100", sub: ko ? '두 번째 정복의 기록과 소감' : 'The second clear' },
            { href: '/devlog/killer-tower-100', label: ko ? '킬러님의 퍼즐의 탑 100층' : "킬러's Puzzle Tower, floor 100", sub: ko ? '첫 정복의 기록과 소감' : 'The first clear' },
            { href: '/game-theory/puzzle-tower-floors', label: ko ? '퍼즐의 탑 층별 안내' : 'Puzzle Tower, floor by floor', sub: ko ? '100개 층의 게임과 조건' : 'The game and condition of every floor' },
            { href: `/devlog/${MASTERS_HUB_SLUG}`, label: ko ? '고수들의 비법 — 한눈에 보기' : "Masters' secrets at a glance", sub: ko ? '모든 고수 칼럼' : 'Every column' },
          ]} /> },
          CONTACT[loc],
        ],
      },
    ],
    sources: [
      ko
        ? `카라멜님의 퍼즐의 탑 도전 ${T.attempts}번 전체: 층, 게임, 결과, 시작·끝 시각, 걸린 시간의 집계예요 (${TAKEN}). 도전 시간의 합에서는 창을 켜 둔 채 제한 시간을 넘긴 도전 일곱 번을 뺐어요.`
        : `All ${T.attempts} of 카라멜's Puzzle Tower attempts: floor, game, result, start and end time and duration, aggregated (${TAKEN}). The total time leaves out seven attempts whose tab stayed open past the floor's limit.`,
      ko
        ? `탑 전체: 도전한 사람 수(${T.players}명), 50층 이상(${T.fifty}명), 90층 이상(${T.ninety}명), 100층(7명)만 썼어요. 다른 정복자의 숫자는 각자의 헌정 글과 같은 기록에서 왔어요.`
        : `The whole tower: only the number of players (${T.players}), those at floor 50 or above (${T.fifty}), at 90 or above (${T.ninety}) and at 100 (7). The other climbers' numbers come from the same records as their own columns.`,
      ko ? '층의 게임과 조건은 src/lib/puzzleTower/floors.ts 그대로예요. 탑의 판은 다른 플레이어가 계속 받는 판이라 싣지 않았어요.' : 'Floor games and conditions are those of src/lib/puzzleTower/floors.ts. Tower boards are still dealt to other players, so none is shown.',
      ko ? '끝까지 가지 않고 나온 도전은, 왜 그렇게 했는지 기록에 남지 않아요.' : "The records don't say why an attempt was left before its end.",
    ],
  };
}

const article: DevlogArticle = {
  slug: 'caramel-tower-100',
  category: 'players',
  games: ['fogSlither', 'wallgo', 'colorLinkDuel', 'slitherlink'],
  published: '2027-01-02',
  updated: '2027-01-02',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
