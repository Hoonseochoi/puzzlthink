// 고수들의 비법 (헌정): s0_0n님의 퍼즐의 탑 100층 — the third player to clear all 100 floors, with the fewest attempts so far.
// Counted from the player's own tower attempts (2026-12-29) like muna-tower-100, plus aggregate numbers about everyone on
// the tower (no names). No tower board is shown: they come from pools other players still draw from.
import type { DevlogArticle } from './types';
import { Links, type Loc } from './masters-kit';
import { MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { TowerMap } from './data/tower-map';
import { TowerBadges, climbersTable, daysTable, finalTable, wallsTable, type Day, type Final, type Wall } from './data/tower-tribute';

const TAKEN = '2026-12-29';
const T = { attempts: 450, clears: 100, fails: 179, restarts: 171, firstTry: 34, hours: 36, sittings: 12, players: 302, fifty: 23, ninety: 10 };

/** Attempts per floor, floor 1 first. */
const PER_FLOOR = [
  1, 2, 1, 1, 1, 1, 1, 3, 1, 1, 5, 1, 3, 2, 1, 6, 1, 2, 1, 5, 1, 1, 4, 6, 2, 1, 1, 1, 4, 3, 5, 2, 4, 1, 5, 1, 3, 1, 2, 5,
  9, 1, 3, 3, 1, 3, 1, 2, 19, 2, 2, 4, 2, 2, 4, 2, 3, 2, 5, 2, 8, 29, 1, 1, 2, 1, 1, 3, 1, 15, 3, 2, 11, 14, 2, 1, 2, 2, 7, 1,
  25, 4, 6, 8, 6, 6, 9, 1, 1, 2, 20, 10, 14, 4, 1, 38, 5, 10, 7, 1,
];
const DAYS: Day[] = [
  ['12/19', 104, [1, 42]], ['12/22', 31, [43, 49]], ['12/23', 182, [50, 84]], ['12/24', 10, [85, 86]],
  ['12/25', 27, [87, 90]], ['12/26', 15, [91, 91]], ['12/27', 36, [92, 95]], ['12/28', 45, [96, 100]],
];
const WALLS: Wall[] = [
  [96, '벽바둑 II · 매우 어려움 AI, AI 먼저', 'Wall Go II · hardest AI, AI first', 38, '12/27 02:33 → 12/28 18:50', 'Dec 27, 02:33 → Dec 28, 18:50'],
  [62, '무거운 13 · 1등', 'Heavy 13 · finish first', 29, '12/23 11:54 → 14:41', 'Dec 23, 11:54 → 14:41'],
  [81, '벽바둑 II · 매우 어려움 AI', 'Wall Go II · hardest AI', 25, '12/23 21:05 → 22:05', 'Dec 23, 21:05 → 22:05'],
  [91, '벽바둑 · 매우 어려움 AI', 'Wall Go · hardest AI', 20, '12/25 23:15 → 12/26 02:54', 'Dec 25, 23:15 → Dec 26, 02:54'],
  [49, '결합 · 33점 이상', 'Gyul Hap · 33 points or more', 19, '12/22 19:20 → 21:05', 'Dec 22, 19:20 → 21:05'],
  [70, '컬러 링크 · 매우 어려움 AI', 'Color Link Duel · hardest AI', 15, '12/23 15:35 → 15:56', 'Dec 23, 15:35 → 15:56'],
  [74, '3층 오목 · 어려움 AI', 'Three-Story Omok · hard AI', 14, '12/23 17:55 → 18:33', 'Dec 23, 17:55 → 18:33'],
  [93, '슬리더링크 14×14 · 실수 없이', 'Slitherlink 14×14 · no mistakes', 14, '12/27 00:45 → 02:19', 'Dec 27, 00:45 → 02:19'],
  [73, '슬리더링크 12×12 · 실수 없이', 'Slitherlink 12×12 · no mistakes', 11, '12/23 16:26 → 17:55', 'Dec 23, 16:26 → 17:55'],
  [92, '켄켄 9×9', 'KenKen 9×9', 10, '12/26 02:54 → 12/27 00:44', 'Dec 26, 02:54 → Dec 27, 00:44'],
];
const FINAL: Final[] = [
  [88, 1, '3분 48초', '3:48'], [89, 1, '1분 29초', '1:29'], [90, 2, '27분 43초, 실수 없이', '27:43, no mistakes'], [91, 20, '3분 59초, 24 대 12', '3:59, 24 to 12'],
  [92, 10, '19분 1초', '19:01'], [93, 14, '19분 22초', '19:22'], [94, 4, '2분 32초, 2 대 1', '2:32, 2 to 1'], [95, 1, '30초', '0:30'],
  [96, 38, '4분 18초, 20 대 12', '4:18, 20 to 12'], [97, 5, '9분 51초', '9:51'], [98, 10, '43초', '0:43'], [99, 7, '16분 11초, 등불 그대로', '16:11, every lamp lit'], [100, 1, '24분 16초', '24:16'],
];

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? 's0_0n님의 퍼즐의 탑 100층 — 450번, 가장 적은 도전으로 세 번째 정복 | 고수들의 비법' : "s0_0n's Puzzle Tower floor 100: the third clear, in the fewest attempts | Masters' secrets",
      description: ko
        ? `퍼즐띵크 퍼즐의 탑 100층을 세 번째로 넘은 s0_0n님께 드리는 헌정 칼럼. 네 정복자 가운데 가장 적은 ${T.attempts}번의 도전을 층별·날짜별로 정리했어요. 벽바둑 세 층에서 83번을 다시 앉고, 100층은 한 번에 풀었어요.`
        : `A tribute to s0_0n, the third player to clear floor 100 of PUZZLTHINK's Puzzle Tower, in ${T.attempts} attempts, the fewest of the four climbers so far: 83 tries at three Wall Go floors, and floor 100 solved on the first.`,
      keywords: ko ? ['퍼즐의 탑', '퍼즐의 탑 100층', '퍼즐의 탑 공략', '퍼즐띵크', 's0_0n', '고수들의 비법'] : ['Puzzle Tower', 'Puzzle Tower floor 100', 'PUZZLTHINK', 'tower challenge', 's0_0n'],
    },
    title: ko ? 's0_0n님의 퍼즐의 탑 100층' : "s0_0n's Puzzle Tower, floor 100",
    lead: ko ? '네 정복자 가운데 가장 적은 450번. 마지막 100층은 단 한 번에 풀었어요.' : 'The fewest attempts of the four climbers: 450. And floor 100 fell on the first try.',
    intro: ko ? [
      `12월 28일 밤 9시 3분, s0_0n님이 **퍼즐의 탑 100층**을 넘었어요. 킬러님, 무나님에 이어 세 번째예요. 탑에 도전한 ${T.players}명 가운데 50층을 넘은 사람이 ${T.fifty}명, 90층을 넘은 사람이 ${T.ninety}명, 100층에 선 사람은 넷이에요(12월 29일 기준). 네 번째 주인공은 같은 밤, 1시간 43분 뒤에 올라왔어요.`,
      `첫 도전은 12월 19일 오후 3시 39분, 1층 슬리더링크 5×5였어요. 59초 만에 풀었죠. 그로부터 9일 5시간 24분, 도전 **${T.attempts}번** 끝에 100층 슬리더링크 15×15를 24분 16초에 풀었어요. 그 ${T.attempts}번을 하나도 빼지 않고 세어 봤어요. 그리고 고생 많으셨다는 인사예요.`,
    ] : [
      `At 9:03 pm on 28 December, s0_0n cleared **floor 100 of Puzzle Tower**, the third player to do so after 킬러 and 무나. Of the ${T.players} players who have entered the tower, ${T.fifty} have cleared floor 50, ${T.ninety} floor 90, and four have stood on floor 100 (as of 29 December). The fourth arrived the same night, 1 hour 43 minutes later.`,
      `The first attempt was at 3:39 pm on 19 December: floor 1, a 5×5 Slitherlink, solved in 59 seconds. Nine days, 5 hours and 24 minutes and **${T.attempts} attempts** later, they solved floor 100, a 15×15 Slitherlink, in 24 minutes 16 seconds. We counted every one of those ${T.attempts}. And it is our way of saying: well done, and thank you.`,
    ],
    summary: ko ? `퍼즐의 탑 100층 세 번째 정복. 네 정복자 가운데 가장 적은 ${T.attempts}번의 도전으로 9일 5시간. 벽바둑의 벽을 83번 만에 넘은 기록.` : `The third clear of Puzzle Tower floor 100, in the fewest attempts of the four climbers: ${T.attempts}, over 9 days 5 hours.`,
    sections: [
      {
        id: 'records',
        title: ko ? '100층까지의 기록' : 'The record to floor 100',
        blocks: [
          { type: 'figure', wide: true, node: <TowerBadges items={ko
            ? [['퍼즐의 탑', '100층 · 세 번째 정복'], ['도전 (정복자 중 최소)', `${T.attempts}번`], ['1층에서 100층까지', '9일 5시간 24분'], ['한 번에 넘은 층', `${T.firstTry}개`]]
            : [['Puzzle Tower', 'Floor 100 · third ever'], ['Attempts (fewest yet)', `${T.attempts}`], ['Floor 1 to floor 100', '9 days 5 h 24 min'], ['Floors on the first try', `${T.firstTry}`]]} /> },
          { type: 'p', text: ko
            ? `${T.attempts}번 가운데 **${T.clears}번이 층을 넘은 도전**이에요. ${T.fails}번은 지거나 조건을 못 맞췄고, ${T.restarts}번은 끝까지 가지 않고 나왔어요. 도전 시간을 모두 더하면 약 ${T.hours}시간이에요. 한 층에 평균 네 번 반을 도전했어요.`
            : `Of the ${T.attempts} attempts, **${T.clears} cleared a floor**. ${T.fails} were lost or missed the floor's condition, and ${T.restarts} were left before the end. Added up, the attempts took about ${T.hours} hours: four and a half tries per floor.` },
          { type: 'p', text: ko
            ? '눈에 띄는 건 한쪽으로 크게 쏠리지 않았다는 점이에요. 서른여덟 번을 넘긴 층이 하나도 없어요. 다른 세 분에게는 모두 쉰 번 넘게 막힌 층이 있었어요.'
            : 'What stands out is how even it is: no floor took more than 38 tries. Each of the other three climbers had at least one floor above fifty.' },
        ],
      },
      {
        id: 'days',
        title: ko ? '첫날 일곱 시간에 마흔두 층' : 'Forty-two floors in the first seven hours',
        lead: ko ? '열흘 가운데 여드레를 탑에서 보냈어요.' : 'Eight days on the tower out of ten.',
        blocks: [
          daysTable(loc, DAYS),
          { type: 'p', text: ko
            ? '첫날부터 빨랐어요. 12월 19일 오후 3시 39분에 1층을 시작해 밤 10시 37분에는 42층을 넘어 있었어요. 일곱 시간이 채 안 됐죠. 처음 한 시간에만 열두 층을 올랐어요.'
            : 'It was fast from the start. Floor 1 began at 3:39 pm on 19 December; by 10:37 pm floor 42 was done, in just under seven hours. Twelve floors fell in the first hour alone.' },
          { type: 'p', text: ko
            ? `이틀을 쉬고 돌아온 뒤, 12월 23일이 가장 긴 하루였어요. **182번을 도전해 50층부터 84층까지** 서른다섯 층을 넘었어요. 한 시간 넘게 쉰 때를 기준으로 나누면 100층까지 **${T.sittings}번** 앉았는데, 그중 가장 긴 한 번이 이날 오전 10시 22분부터 다음 날 새벽 1시 10분까지예요.`
            : `After two days off came the longest day, 23 December: **182 attempts and thirty-five floors, 50 to 84**. Split wherever there was a break of more than an hour, the climb took **${T.sittings} sittings**; the longest ran from 10:22 that morning to 1:10 the next.` },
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
          { type: 'h3', text: ko ? '벽바둑 세 층, 여든세 번' : 'Three Wall Go floors, eighty-three tries' },
          { type: 'p', text: ko
            ? '81층, 91층, 96층. 매우 어려움 AI와 벽바둑을 두는 층마다 막혔어요. 81층은 한 시간 동안 25번을 내리 도전해 넘었고, 91층은 크리스마스 밤 11시 15분에 시작해 새벽 2시 54분, 20번째에 24 대 12로 이겼어요.'
            : 'Floors 81, 91 and 96: every floor of Wall Go against the hardest AI was a wall. Floor 81 took 25 tries in a single hour. Floor 91 began at 11:15 pm on Christmas Day and fell at 2:54 am, on the 20th try, 24 to 12.' },
          { type: 'p', text: ko
            ? '96층은 AI가 먼저 두는 벽바둑 II예요. **38번**, 이틀에 걸친 가장 높은 벽이었어요. 23 대 25로 진 판이 두 번, 22 대 25와 21 대 23이 한 번씩. 손에 닿을 듯한 판을 네 번이나 놓쳤어요. 그런데 38번째 판은 **20 대 12**였어요. 가까스로가 아니라, 크게 이기고 올라갔어요.'
            : 'Floor 96 is Wall Go II with the AI moving first: **38 tries** over two days, the highest wall of all. Two games were lost 23 to 25, one 22 to 25 and one 21 to 23, four that were nearly there. The 38th ended **20 to 12**. Not a narrow escape, but a clear win.' },
          { type: 'h3', text: ko ? '49층, 33점을 채울 때까지' : 'Floor 49: until the 33rd point' },
          { type: 'p', text: ko
            ? '결합에서 33점 이상을 얻어야 하는 층이에요. 16점, 19점, 21점, 22점, 23점, 28점. 끝까지 채운 여섯 판이 모두 모자랐어요. 19번째 판의 점수는 **꼭 33점**이었어요.'
            : 'This floor asks for 33 points in Gyul Hap. Six full games ended short: 16, 19, 21, 22, 23 and 28. The nineteenth scored **exactly 33**.' },
          { type: 'h3', text: ko ? '92층, 36분을 두 번 다 쓰고' : 'Floor 92: the full 36 minutes, twice' },
          { type: 'p', text: ko
            ? '켄켄 9×9의 제한 시간은 36분이에요. s0_0n님은 이 시간을 끝까지 쓰고도 못 푼 적이 두 번 있어요. 25분 넘게 붙잡다 내려놓은 판도 세 번이에요. 도전 시간만 두 시간 반. 열 번째 판은 19분 1초 만에 풀었어요.'
            : 'The 9×9 KenKen allows 36 minutes. Twice s0_0n used all of them without a solution, and three more boards were let go after more than 25. Two and a half hours of play in all; the tenth board took 19 minutes 1 second.' },
        ],
      },
      {
        id: 'styles',
        title: ko ? '네 사람, 네 가지 길' : 'Four climbers, four roads',
        lead: ko ? '같은 탑인데 막힌 곳이 모두 달라요.' : 'The same tower, and a different wall for each.',
        blocks: [
          climbersTable(loc, 2),
          { type: 'p', text: ko
            ? 's0_0n님의 강점은 **안개 슬리더**예요. 일곱 층을 모두 합쳐 23번, 네 분 가운데 가장 적어요. 선 하나만 틀려도 끝나는 99층은 무나님이 43번, 다람쥐17님이 57번을 도전한 층인데, s0_0n님은 7번 만에 넘었어요.'
            : 's0_0n\'s strength is **Fog Slither**: 23 tries for all seven floors, the fewest of the four. Floor 99, where a single wrong edge ends the try, took 무나 43 attempts and 다람쥐17 57. It took s0_0n seven.' },
          { type: 'p', text: ko
            ? '다른 세 분을 34번에서 111번까지 붙잡은 94층 3층 오목도 네 번 만이에요. 대신 AI와 겨루거나 점수를 얻는 층에서 270번, 열 번 가운데 여섯 번을 도전했어요. 혼자 푸는 퍼즐은 침착하게 지나가고, 상대가 있는 판은 이길 때까지 다시 앉은 기록이에요.'
            : 'Floor 94, the Three-Story Omok that held the other three for 34 to 111 tries, took only four. In return the AI-match and score floors took 270 attempts, six in every ten. Puzzles were passed calmly; matches were sat down to again until they were won.' },
        ],
      },
      {
        id: 'final',
        title: ko ? '마지막 열세 층' : 'The last thirteen floors',
        lead: ko ? '88층부터 100층까지, 넘은 도전의 기록이에요.' : 'Floors 88 to 100, with the clearing attempt of each.',
        blocks: [
          finalTable(loc, FINAL),
          { type: 'p', text: ko
            ? '12월 28일 낮에는 96층을 15번 더 도전하고도 넘지 못했어요. 저녁 6시 21분에 돌아와 일곱 번째 판을 이긴 게 6시 50분. 막혔던 벽이 열리자 그 뒤는 빨랐어요. 7시 32분에 97층, 7시 46분에 98층, 8시 38분에 99층.'
            : 'On the afternoon of 28 December, fifteen more tries at floor 96 came to nothing. Back at 6:21 pm, the seventh game of the evening was won at 6:50. With that wall open the rest went quickly: floor 97 at 7:32, floor 98 at 7:46, floor 99 at 8:38.' },
          { type: 'p', text: ko
            ? '그리고 100층. 슬리더링크 15×15를 27분 안에 풀어야 해요. **첫 판을 끝까지 붙잡아** 24분 16초에 마지막 선을 이었어요. 남은 시간은 2분 44초였어요. 밤 9시 3분, 96층의 벽을 넘은 지 2시간 13분 만이에요.'
            : 'Then floor 100: a 15×15 Slitherlink within 27 minutes. s0_0n **held on to the very first board** and drew the last line after 24 minutes 16 seconds, with 2:44 to spare. It was 9:03 pm, 2 hours 13 minutes after the wall at floor 96 came down.' },
        ],
      },
      {
        id: 'thanks',
        title: ko ? 's0_0n님, 고생 많으셨어요' : 's0_0n, thank you',
        blocks: [
          { type: 'p', text: ko
            ? `${T.attempts}번, 정말 고생 많으셨어요. 한 점, 두 점 차로 진 판 앞에서 다시 시작을 누르기가 얼마나 어려운지 저희도 알아요. 그 판들이 쌓여 20 대 12가 되고, 첫 판에 끝낸 100층이 되었어요. 세 번째 100층, 진심으로 축하드려요.`
            : `${T.attempts} attempts: thank you, and well done. We know how hard it is to press start again after losing by a point or two. Those games added up to a 20 to 12, and to a floor 100 that fell on the first board. Congratulations on the third floor 100.` },
          { type: 'callout', tone: 'tip', title: ko ? 's0_0n님, 소감을 들려주세요' : 's0_0n, tell us how it was', text: ko
            ? '가장 힘들었던 층, 포기하고 싶었던 순간, 다음에 오를 분들께 해 주고 싶은 말, 무엇이든 좋아요. 아래 댓글로 남겨 주시면 주인공 표시와 함께 맨 위에 보여요. 글을 읽으신 분들도 축하 댓글을 남겨 주세요.'
            : 'The hardest floor, the moment you nearly gave up, a word for the next climbers: anything you like. Leave it in the comments below; it shows first, marked as the featured player. Readers, leave a word of congratulations too.' },
          { type: 'h3', text: ko ? '함께 보기' : 'More' },
          { type: 'figure', node: <Links items={[
            { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower', sub: ko ? '100층짜리 탑, 층마다 다른 게임' : 'A hundred floors, a different game on each' },
            { href: '/devlog/daramjwi17-tower-100', label: ko ? '행복한 다람쥐17님의 퍼즐의 탑 100층' : "행복한 다람쥐17's Puzzle Tower, floor 100", sub: ko ? '같은 밤, 네 번째 정복' : 'The fourth clear, the same night' },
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
        ? `s0_0n님의 퍼즐의 탑 도전 ${T.attempts}번 전체: 층, 게임, 결과, 시작·끝 시각, 걸린 시간의 집계예요 (${TAKEN}). 도전 시간의 합에서는 창을 켜 둔 채 제한 시간을 넘긴 도전 세 번을 뺐어요.`
        : `All ${T.attempts} of s0_0n's Puzzle Tower attempts: floor, game, result, start and end time and duration, aggregated (${TAKEN}). The total time leaves out three attempts whose tab stayed open past the floor's limit.`,
      ko
        ? `탑 전체: 도전한 사람 수(${T.players}명), 50층 이상(${T.fifty}명), 90층 이상(${T.ninety}명), 100층(4명)만 썼어요. 다른 정복자의 숫자는 각자의 헌정 글에 실린 그대로예요.`
        : `The whole tower: only the number of players (${T.players}), those at floor 50 or above (${T.fifty}), at 90 or above (${T.ninety}) and at 100 (4). The other climbers' numbers are those published in their own columns.`,
      ko ? '층의 게임과 조건은 src/lib/puzzleTower/floors.ts 그대로예요. 탑의 판은 다른 플레이어가 계속 받는 판이라 싣지 않았어요.' : 'Floor games and conditions are those of src/lib/puzzleTower/floors.ts. Tower boards are still dealt to other players, so none is shown.',
      ko ? '끝까지 가지 않고 나온 도전은, 왜 그렇게 했는지 기록에 남지 않아요.' : "The records don't say why an attempt was left before its end.",
    ],
  };
}

const article: DevlogArticle = {
  slug: 's0-0n-tower-100',
  category: 'players',
  games: ['wallgo2', 'wallgo', 'fogSlither', 'slitherlink', 'kenken'],
  published: '2026-12-29',
  updated: '2026-12-29',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
