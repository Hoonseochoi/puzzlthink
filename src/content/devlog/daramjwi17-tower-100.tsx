// 고수들의 비법 (헌정): 행복한 다람쥐17님의 퍼즐의 탑 100층 — the fourth player to clear all 100 floors, with the most attempts so
// far. Counted from the player's own tower attempts (2026-12-29) like muna-tower-100, plus aggregate numbers about everyone
// on the tower (no names). No tower board is shown: they come from pools other players still draw from.
import type { DevlogArticle } from './types';
import { Links, type Loc } from './masters-kit';
import { MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { TowerMap } from './data/tower-map';
import { TowerBadges, climbersTable, daysTable, finalTable, wallsTable, type Day, type Final, type Wall } from './data/tower-tribute';

const TAKEN = '2026-12-29';
const T = { attempts: 700, clears: 100, fails: 236, restarts: 364, firstTry: 37, hours: 44, players: 302, fifty: 23, ninety: 10 };

/** Attempts per floor, floor 1 first. */
const PER_FLOOR = [
  1, 1, 1, 2, 1, 2, 1, 1, 2, 1, 2, 1, 15, 2, 1, 4, 2, 2, 1, 2, 1, 1, 10, 3, 1, 1, 1, 1, 6, 1, 17, 8, 1, 2, 7, 1, 16, 2, 4, 1,
  15, 4, 1, 2, 2, 2, 6, 3, 1, 1, 4, 2, 1, 3, 6, 1, 1, 2, 1, 7, 5, 14, 1, 7, 1, 5, 3, 1, 1, 11, 3, 18, 20, 1, 9, 7, 1, 1, 2, 2,
  57, 2, 4, 13, 19, 7, 3, 4, 2, 10, 7, 1, 3, 111, 1, 58, 22, 10, 57, 1,
];
const DAYS: Day[] = [
  ['12/18', 154, [1, 45]], ['12/19', 124, [46, 72]], ['12/20', 150, [73, 89]], ['12/21', 67, [90, 93]], ['12/22', 27, null], ['12/23', 13, null],
  ['12/24', 13, null], ['12/25', 51, [94, 95]], ['12/26', 4, null], ['12/27', 59, [96, 98]], ['12/28', 38, [99, 100]],
];
const WALLS: Wall[] = [
  [94, '3층 오목 (도중에 조건이 바뀐 층)', 'Three-Story Omok (changed along the way)', 111, '12/21 14:02 → 12/25 04:06', 'Dec 21, 14:02 → Dec 25, 04:06'],
  [96, '벽바둑 II · 매우 어려움 AI, AI 먼저', 'Wall Go II · hardest AI, AI first', 58, '12/25 04:06 → 12/27 14:46', 'Dec 25, 04:06 → Dec 27, 14:46'],
  [81, '벽바둑 II · 매우 어려움 AI', 'Wall Go II · hardest AI', 57, '12/20 10:12 → 13:04', 'Dec 20, 10:12 → 13:04'],
  [99, '안개 슬리더 13×13 · 실수 없이', 'Fog Slither 13×13 · no mistakes', 57, '12/27 15:23 → 12/28 22:31', 'Dec 27, 15:23 → Dec 28, 22:31'],
  [97, '노노그램 15×15 · 10분 30초 안에', 'Nonogram 15×15 · within 10:30', 22, '12/27 14:47 → 15:10', 'Dec 27, 14:47 → 15:10'],
  [73, '슬리더링크 12×12 · 실수 없이', 'Slitherlink 12×12 · no mistakes', 20, '12/19 18:48 → 12/20 00:30', 'Dec 19, 18:48 → Dec 20, 00:30'],
  [85, '안개 슬리더 10×10 · 실수 없이', 'Fog Slither 10×10 · no mistakes', 19, '12/20 14:05 → 16:50', 'Dec 20, 14:05 → 16:50'],
  [72, '히든 워드 확장판 · 5점 차 이상', 'Hidden Word Expansion · win by 5', 18, '12/19 18:29 → 18:48', 'Dec 19, 18:29 → 18:48'],
  [31, 'Hit,Stay · 1등', 'Hit,Stay · finish first', 17, '12/18 08:27 → 11:51', 'Dec 18, 08:27 → 11:51'],
  [37, '히든 워드 · 5점 차 이상', 'Hidden Word · win by 5', 16, '12/18 17:04 → 17:21', 'Dec 18, 17:04 → 17:21'],
];
const FINAL: Final[] = [
  [88, 4, '42초', '0:42'], [89, 2, '5분 45초', '5:45'], [90, 10, '25분 53초, 실수 2', '25:53, two mistakes'], [91, 7, '2분 51초, 27 대 10', '2:51, 27 to 10'],
  [92, 1, '29분 42초', '29:42'], [93, 3, '7분 6초', '7:06'], [94, 111, '1분 50초, 2 대 0', '1:50, 2 to 0'], [95, 1, '20초', '0:20'],
  [96, 58, '4분 1초, 20 대 5', '4:01, 20 to 5'], [97, 22, '9분 34초', '9:34'], [98, 10, '1분 24초', '1:24'], [99, 57, '31분 41초, 등불 그대로', '31:41, every lamp lit'], [100, 1, '14분 10초', '14:10'],
];

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '행복한 다람쥐17님의 퍼즐의 탑 100층 — 700번의 도전, 네 번째 정복 | 고수들의 비법' : "행복한 다람쥐17's Puzzle Tower floor 100: 700 attempts, the fourth clear | Masters' secrets",
      description: ko
        ? `퍼즐띵크 퍼즐의 탑 100층을 네 번째로 넘은 행복한 다람쥐17님께 드리는 헌정 칼럼. 열하루 동안 하루도 빠지지 않은 도전 ${T.attempts}번을 층별·날짜별로 정리했어요. 94층에서 111번, 그리고 100층은 네 정복자 가운데 가장 빠른 14분 10초.`
        : `A tribute to 행복한 다람쥐17, the fourth player to clear floor 100 of PUZZLTHINK's Puzzle Tower: ${T.attempts} attempts over eleven days without a day off, 111 of them on floor 94, and the fastest floor 100 of the four climbers at 14:10.`,
      keywords: ko ? ['퍼즐의 탑', '퍼즐의 탑 100층', '퍼즐의 탑 94층', '퍼즐의 탑 공략', '퍼즐띵크', '고수들의 비법'] : ['Puzzle Tower', 'Puzzle Tower floor 100', 'PUZZLTHINK', 'tower challenge'],
    },
    title: ko ? '행복한 다람쥐17님의 퍼즐의 탑 100층' : "행복한 다람쥐17's Puzzle Tower, floor 100",
    lead: ko ? '한 층 앞에서 111번. 그래도 열하루 동안 하루도 빠지지 않고 탑에 왔어요.' : 'A hundred and eleven tries at one floor, and not a single day away from the tower.',
    intro: ko ? [
      `12월 28일 밤 10시 46분, 행복한 다람쥐17님이 **퍼즐의 탑 100층**을 넘었어요. 네 번째 정복이에요. 세 번째 주인공 s0_0n님이 오른 지 1시간 43분 만이었어요. 탑에 도전한 ${T.players}명 가운데 50층을 넘은 사람이 ${T.fifty}명, 90층을 넘은 사람이 ${T.ninety}명, 100층에 선 사람은 이제 넷이에요(12월 29일 기준).`,
      `첫 도전은 탑이 열린 첫날인 12월 18일 새벽 1시 24분이었어요. 그로부터 10일 21시간 22분, 도전 **${T.attempts}번**. 네 정복자 가운데 가장 많이 도전하고 가장 오래 오른 기록이에요. 그 ${T.attempts}번을 하나도 빼지 않고 세어 봤어요. 그리고 고생 많으셨다는 인사예요.`,
    ] : [
      `At 10:46 pm on 28 December, 행복한 다람쥐17 cleared **floor 100 of Puzzle Tower**, the fourth player to do so, 1 hour 43 minutes after s0_0n became the third. Of the ${T.players} players who have entered the tower, ${T.fifty} have cleared floor 50, ${T.ninety} floor 90, and now four have stood on floor 100 (as of 29 December).`,
      `The first attempt was at 1:24 am on 18 December, the day the tower opened. What followed was 10 days, 21 hours and 22 minutes and **${T.attempts} attempts**: the most tries and the longest climb of the four. We counted every one of those ${T.attempts}. And it is our way of saying: well done, and thank you.`,
    ],
    summary: ko ? `퍼즐의 탑 100층 네 번째 정복. 열하루 동안 도전 ${T.attempts}번. 94층에서 111번을 버티고, 100층은 한 번에 14분 10초로 넘은 기록.` : `The fourth clear of Puzzle Tower floor 100: ${T.attempts} attempts over eleven days, 111 of them on floor 94, and floor 100 on the first try, in 14:10.`,
    sections: [
      {
        id: 'records',
        title: ko ? '100층까지의 기록' : 'The record to floor 100',
        blocks: [
          { type: 'figure', wide: true, node: <TowerBadges items={ko
            ? [['퍼즐의 탑', '100층 · 네 번째 정복'], ['도전 (정복자 중 최다)', `${T.attempts}번`], ['1층에서 100층까지', '10일 21시간 22분'], ['100층 (한 번에)', '14분 10초']]
            : [['Puzzle Tower', 'Floor 100 · fourth ever'], ['Attempts (most yet)', `${T.attempts}`], ['Floor 1 to floor 100', '10 days 21 h 22 min'], ['Floor 100 (first try)', '14:10']]} /> },
          { type: 'p', text: ko
            ? `${T.attempts}번 가운데 **${T.clears}번이 층을 넘은 도전**이에요. ${T.fails}번은 지거나 조건을 못 맞췄고, ${T.restarts}번은 끝까지 가지 않고 나왔어요. 도전 시간을 모두 더하면 약 ${T.hours}시간이에요.`
            : `Of the ${T.attempts} attempts, **${T.clears} cleared a floor**. ${T.fails} were lost or missed the floor's condition, and ${T.restarts} were left before the end. Added up, the attempts took about ${T.hours} hours.` },
          { type: 'p', text: ko
            ? `그중 **283번이 네 층**에 몰려 있어요. 94층, 96층, 81층, 99층이에요. 그러면서도 한 번에 넘은 층이 ${T.firstTry}개예요. 무나님이 57번을 도전한 92층 켄켄 9×9도 첫 판을 29분 42초 동안 붙잡아 끝냈어요.`
            : `**283 of them went into four floors**: 94, 96, 81 and 99. And yet ${T.firstTry} floors fell on the first try, among them floor 92, the 9×9 KenKen that took 무나 57: one board, held for 29 minutes 42 seconds.` },
        ],
      },
      {
        id: 'days',
        title: ko ? '열하루, 하루도 빠짐없이' : 'Eleven days, not one missed',
        lead: ko ? '새로 넘은 층이 없는 날에도 탑에 왔어요.' : 'Even on the days without a new floor.',
        blocks: [
          daysTable(loc, DAYS),
          { type: 'p', text: ko
            ? '출발은 아주 빨랐어요. 첫날 154번을 도전해 **45층까지** 올랐고, 셋째 날에는 89층이었어요. 킬러님이 처음으로 100층에 선 12월 21일 오후 2시 20분, 다람쥐17님은 이미 93층을 넘고 94층에 막 들어선 참이었어요.'
            : 'The start was very fast: 154 attempts and **45 floors** on day one, floor 89 by day three. When 킬러 became the first on floor 100, at 2:20 pm on 21 December, 다람쥐17 had already cleared floor 93 and just set foot on 94.' },
          { type: 'p', text: ko
            ? '거기서 시간이 멈췄어요. 22일, 23일, 24일. 표의 「그날 넘은 층」이 사흘 내리 비어 있어요. 하지만 「도전」 칸은 하루도 비지 않았어요.'
            : 'There, time stood still. On the 22nd, 23rd and 24th the "floors cleared" column is empty. The "attempts" column never is.' },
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
          wallsTable(loc, WALLS),
          { type: 'h3', text: ko ? '94층, 3일 14시간의 3층 오목' : 'Floor 94: three days and fourteen hours of omok' },
          { type: 'p', text: ko
            ? '3층 오목으로 AI에게 두 판을 먼저 이겨야 하는 층이에요. 12월 21일 오후 2시 2분에 처음 들어갔을 때 상대는 매우 어려움 AI였어요. 새벽에도, 낮에도, 크리스마스이브 밤에도 도전해 **108번**. 그동안 끝까지 둔 대결에서 이긴 적은 없었어요.'
            : 'Win two games of Three-Story Omok against the AI. When 다람쥐17 first entered, at 2:02 pm on 21 December, the opponent was the hardest AI. Before dawn, at noon, on Christmas Eve night: **108 tries**, and not one match played to the end was won.' },
          { type: 'callout', tone: 'note', text: ko
            ? '94층은 너무 어렵다는 걸 저희도 기록에서 보고, 12월 25일 새벽에 조건을 바꿨어요. 매우 어려움 AI에 50분이던 것을 어려움 AI에 4분 30초로요. 무나님과 s0_0n님도 바뀐 뒤의 층을 넘었어요.'
            : 'The records told us too that floor 94 was too hard, and early on 25 December we changed it: from the hardest AI with 50 minutes to the hard AI within 4 minutes 30 seconds. 무나 and s0_0n also cleared the floor as it is now.' },
          { type: 'p', text: ko
            ? '크리스마스 새벽 3시 58분, 다람쥐17님은 바뀐 94층에 다시 들어갔어요. 첫 판은 시간이 모자랐고, 두 번째는 도중에 나왔고, 세 번째는 **2 대 0, 1분 50초**였어요. 통틀어 111번째 도전이었어요. 그리고 같은 분에 95층 컬러 잇기를 20초 만에 넘었어요.'
            : 'At 3:58 am on Christmas Day 다람쥐17 was back on the new floor 94. The first try ran out of time, the second was left, the third was **2 to 0 in 1 minute 50 seconds**: the 111th attempt in all. Within the same minute floor 95, a Color Link, was done in 20 seconds.' },
          { type: 'h3', text: ko ? '96층, 한 점 차로 두 번 지고 20 대 5' : 'Floor 96: twice lost by a point, then 20 to 5' },
          { type: 'p', text: ko
            ? 'AI가 먼저 두는 벽바둑 II, 매우 어려움이에요. **58번** 가운데 23 대 24와 24 대 25, 딱 한 점 차로 진 판이 두 번 있었어요. 20 대 22와 19 대 21도 두 번씩이에요. 사흘째 되는 12월 27일 오후, 58번째 판은 **20 대 5**. 100층에 오른 네 분의 96층 가운데 점수 차가 가장 큰 승리였어요.'
            : 'Wall Go II against the hardest AI, with the AI moving first. Of the **58 tries**, two were lost by a single point, 23 to 24 and 24 to 25, and 20 to 22 and 19 to 21 came up twice each. On the third day, 27 December, the 58th ended **20 to 5**, the widest win any of the four climbers had on this floor.' },
          { type: 'h3', text: ko ? '99층, 27분 5초에 꺼진 등불' : 'Floor 99: the lamp that went out at 27:05' },
          { type: 'p', text: ko
            ? '안개 슬리더 13×13을 실수 없이. 선 하나만 틀려도 끝나요. 실패한 56번 가운데 27번이 1분을 넘기지 못했어요. 12월 28일 저녁에는 27분 5초까지 버틴 판이 깨졌어요. 밤 9시 59분에 돌아와 네 판을 몇 초 만에 잃고, 그다음 판에서 **31분 41초 동안 한 번도 틀리지 않았어요.** 57번째였어요.'
            : 'A 13×13 Fog Slither without a mistake: one wrong edge and it is over. Of the 56 failures, 27 ended within a minute. On the evening of the 28th a board broke after 27 minutes 5 seconds. Back at 9:59 pm, four boards were lost in seconds, and on the next there was **not one wrong edge in 31 minutes 41 seconds**. It was the 57th.' },
        ],
      },
      {
        id: 'styles',
        title: ko ? '네 사람, 네 가지 길' : 'Four climbers, four roads',
        lead: ko ? '같은 탑인데 막힌 곳이 모두 달라요.' : 'The same tower, and a different wall for each.',
        blocks: [
          climbersTable(loc, 3),
          { type: 'p', text: ko
            ? '다람쥐17님은 **슬리더링크가 빠른 분**이에요. 실수 없이 풀어야 하는 93층 14×14를 7분 6초에 넘었어요. 다른 세 분은 12분에서 19분이 걸린 층이에요. 반대로 벽바둑 II 여섯 층에서는 126번, 3층 오목 세 층에서는 114번을 도전했어요.'
            : '다람쥐17 is **fast at Slitherlink**. Floor 93, a flawless 14×14, took 7 minutes 6 seconds; the other three needed between 12 and 19. In return the six Wall Go II floors took 126 attempts and the three Three-Story Omok floors 114.' },
          { type: 'p', text: ko
            ? '마음에 드는 판이 올 때까지 바꾸는 것도 이분의 방법이었던 것으로 보여요(짐작이에요). 97층 노노그램에서는 22번 가운데 19번을 몇 초 만에 다시 시작했고, 마지막 판을 9분 34초에 풀었어요. 네 분의 기록을 나란히 놓으면, 100층에 이르는 정답 같은 길은 없다는 게 보여요.'
            : 'Changing boards until one felt right also seems to have been part of the method (an inference): on floor 97, a Nonogram, 19 of the 22 tries were restarted within seconds, and the last was solved in 9 minutes 34 seconds. Side by side, the four records show there is no single right road to floor 100.' },
        ],
      },
      {
        id: 'final',
        title: ko ? '마지막 열세 층' : 'The last thirteen floors',
        lead: ko ? '88층부터 100층까지, 넘은 도전의 기록이에요.' : 'Floors 88 to 100, with the clearing attempt of each.',
        blocks: [
          finalTable(loc, FINAL),
          { type: 'p', text: ko
            ? '99층을 넘은 시각이 밤 10시 31분. 다람쥐17님은 쉬지 않고 바로 100층에 들어갔어요. 슬리더링크 15×15, 제한 시간 27분. 31분 넘게 한 번도 틀리지 않고 안개를 헤친 직후였는데도 **첫 판을 14분 10초에** 풀었어요. 100층에 오른 네 분 가운데 가장 빠른 기록이에요.'
            : 'Floor 99 fell at 10:31 pm, and 다람쥐17 went straight on to floor 100: a 15×15 Slitherlink within 27 minutes. Right after more than half an hour in the fog without one mistake, **the first board was solved in 14 minutes 10 seconds**, the fastest of the four climbers.' },
          { type: 'p', text: ko
            ? '111번을 막아선 층도, 단 한 번에 끝난 층도 모두 한 사람의 기록이에요. 밤 10시 46분, 네 번째로 꼭대기에 불이 켜졌어요.'
            : 'The floor that took 111 tries and the floor that took one belong to the same person. At 10:46 pm the light at the top came on for the fourth time.' },
        ],
      },
      {
        id: 'thanks',
        title: ko ? '행복한 다람쥐17님, 고생 많으셨어요' : '행복한 다람쥐17, thank you',
        blocks: [
          { type: 'p', text: ko
            ? `${T.attempts}번, 정말 고생 많으셨어요. 탑이 열린 첫날 새벽부터 함께해 주셨어요. 한 층이 사흘 넘게 열리지 않는데도 매일 돌아와 주신 덕분에, 저희도 그 층을 다시 들여다볼 수 있었어요. 네 번째 100층, 진심으로 축하드려요.`
            : `${T.attempts} attempts: thank you, and well done. You were there before dawn on the day the tower opened. One floor stayed shut for more than three days and you still came back every day; tries like yours made us look at that floor again. Congratulations on the fourth floor 100.` },
          { type: 'callout', tone: 'tip', title: ko ? '다람쥐17님, 소감을 들려주세요' : '다람쥐17, tell us how it was', text: ko
            ? '94층 앞에서 어떤 마음이었는지, 다음에 오를 분들께 해 주고 싶은 말, 무엇이든 좋아요. 아래 댓글로 남겨 주시면 이 글에 함께 실을게요. 글을 읽으신 분들도 축하 댓글을 남겨 주세요.'
            : 'What it felt like in front of floor 94, a word for the next climbers: anything you like. Leave it in the comments below and we will add it to this post. Readers, leave a word of congratulations too.' },
          { type: 'h3', text: ko ? '함께 보기' : 'More' },
          { type: 'figure', node: <Links items={[
            { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower', sub: ko ? '100층짜리 탑, 층마다 다른 게임' : 'A hundred floors, a different game on each' },
            { href: '/devlog/s0-0n-tower-100', label: ko ? 's0_0n님의 퍼즐의 탑 100층' : "s0_0n's Puzzle Tower, floor 100", sub: ko ? '같은 밤, 세 번째 정복' : 'The third clear, the same night' },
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
        ? `행복한 다람쥐17님의 퍼즐의 탑 도전 ${T.attempts}번 전체: 층, 게임, 결과, 시작·끝 시각, 걸린 시간의 집계예요 (${TAKEN}). 도전 시간의 합에서는 창을 켜 둔 채 제한 시간을 넘긴 도전 열일곱 번을 뺐어요.`
        : `All ${T.attempts} of 행복한 다람쥐17's Puzzle Tower attempts: floor, game, result, start and end time and duration, aggregated (${TAKEN}). The total time leaves out seventeen attempts whose tab stayed open past the floor's limit.`,
      ko
        ? `탑 전체: 도전한 사람 수(${T.players}명), 50층 이상(${T.fifty}명), 90층 이상(${T.ninety}명), 100층(4명)만 썼어요. 다른 정복자의 숫자는 각자의 헌정 글에 실린 숫자와 같은 기록에서 왔어요.`
        : `The whole tower: only the number of players (${T.players}), those at floor 50 or above (${T.fifty}), at 90 or above (${T.ninety}) and at 100 (4). The other climbers' numbers come from the same records as their own columns.`,
      ko ? '층의 게임과 조건은 src/lib/puzzleTower/floors.ts 그대로예요. 탑의 판은 다른 플레이어가 계속 받는 판이라 싣지 않았어요.' : 'Floor games and conditions are those of src/lib/puzzleTower/floors.ts. Tower boards are still dealt to other players, so none is shown.',
      ko ? '끝까지 가지 않고 나온 도전은, 왜 그렇게 했는지 기록에 남지 않아요. 짐작인 곳은 그렇게 적었어요.' : "The records don't say why an attempt was left before its end; inferences are marked as such.",
    ],
  };
}

const article: DevlogArticle = {
  slug: 'daramjwi17-tower-100',
  category: 'players',
  games: ['threeStoryOmok', 'wallgo2', 'fogSlither', 'slitherlink', 'nonogram'],
  published: '2026-12-29',
  updated: '2026-12-29',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
