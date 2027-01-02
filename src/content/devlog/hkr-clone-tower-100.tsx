// 고수들의 비법 (헌정): 현경렬클론님의 퍼즐의 탑 100층 — the fifth player to clear all 100 floors. Counted from the player's own tower
// attempts (2026-12-31) like s0-0n-tower-100, plus aggregate numbers about everyone on the tower (no names). No tower board is
// shown: they come from pools other players still draw from.
import type { DevlogArticle } from './types';
import { Links, type Loc } from './masters-kit';
import { MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { TowerMap } from './data/tower-map';
import { TowerBadges, climbersTable, daysTable, finalTable, wallsTable, type Day, type Final, type Wall } from './data/tower-tribute';

const TAKEN = '2026-12-31';
const T = { attempts: 535, clears: 100, fails: 190, restarts: 245, firstTry: 34, hours: 41, sittings: 36, players: 316, fifty: 27, ninety: 13 };

/** Attempts per floor, floor 1 first. */
const PER_FLOOR = [
  1, 1, 1, 4, 1, 1, 4, 1, 1, 10, 1, 4, 12, 1, 1, 1, 5, 2, 1, 1, 1, 1, 7, 4, 2, 1, 1, 1, 3, 2, 3, 2, 1, 1, 1, 2, 3, 6, 3, 1,
  15, 3, 2, 7, 1, 3, 3, 2, 39, 7, 2, 4, 3, 6, 8, 4, 4, 1, 2, 4, 15, 4, 1, 1, 3, 1, 1, 5, 1, 8, 5, 10, 6, 2, 12, 1, 2, 2, 7, 8,
  3, 3, 10, 13, 10, 22, 3, 1, 1, 4, 8, 58, 5, 4, 1, 9, 1, 10, 49, 5,
];
const DAYS: Day[] = [
  ['12/18', 41, [1, 12]], ['12/19', 74, [13, 41]], ['12/20', 79, [42, 53]], ['12/21', 17, [54, 56]], ['12/22', 14, [57, 60]], ['12/23', 13, [61, 61]],
  ['12/24', 51, [62, 74]], ['12/25', 12, [75, 78]], ['12/26', 27, [79, 82]], ['12/27', 92, [83, 91]], ['12/28', 11, null], ['12/29', 43, [92, 97]], ['12/30', 61, [98, 100]],
];
const WALLS: Wall[] = [
  [92, '켄켄 9×9', 'KenKen 9×9', 58, '12/27 17:02 → 12/29 22:26', 'Dec 27, 17:02 → Dec 29, 22:26'],
  [99, '안개 슬리더 13×13 · 실수 없이', 'Fog Slither 13×13 · no mistakes', 49, '12/30 00:12 → 17:06', 'Dec 30, 00:12 → 17:06'],
  [49, '결합 · 33점 이상', 'Gyul Hap · 33 points or more', 39, '12/20 02:12 → 04:14', 'Dec 20, 02:12 → 04:14'],
  [86, '무거운 13 · 1등', 'Heavy 13 · finish first', 22, '12/27 13:09 → 14:29', 'Dec 27, 13:09 → 14:29'],
  [41, '슬리더링크 9×9 · 실수 없이', 'Slitherlink 9×9 · no mistakes', 15, '12/19 22:46 → 12/20 00:01', 'Dec 19, 22:46 → Dec 20, 00:01'],
  [61, '슬리더링크 10×10 · 12분 안에', 'Slitherlink 10×10 · within 12 min', 15, '12/22 20:08 → 12/23 22:32', 'Dec 22, 20:08 → Dec 23, 22:32'],
  [84, '컬러 링크 · 매우 어려움 AI', 'Color Link Duel · hardest AI', 13, '12/27 12:11 → 12:30', 'Dec 27, 12:11 → 12:30'],
  [13, 'Hit,Stay · 1등', 'Hit,Stay · finish first', 12, '12/18 17:33 → 12/19 10:59', 'Dec 18, 17:33 → Dec 19, 10:59'],
  [75, '마슈 10×10', 'Masyu 10×10', 12, '12/24 22:43 → 12/25 23:13', 'Dec 24, 22:43 → Dec 25, 23:13'],
];
const FINAL: Final[] = [
  [88, 1, '5분 57초', '5:57'], [89, 1, '2분 20초', '2:20'], [90, 4, '9분 27초, 실수 2', '9:27, two mistakes'], [91, 8, '4분 10초, 28 대 17', '4:10, 28 to 17'],
  [92, 58, '11분 34초', '11:34'], [93, 5, '31분 45초', '31:45'], [94, 4, '3분 18초, 2 대 1', '3:18, 2 to 1'], [95, 1, '45초', '0:45'],
  [96, 9, '5분 6초, 32 대 15', '5:06, 32 to 15'], [97, 1, '6분 55초', '6:55'], [98, 10, '2분 30초', '2:30'], [99, 49, '15분 32초, 등불 그대로', '15:32, every lamp lit'], [100, 5, '14분 34초', '14:34'],
];

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '현경렬클론님의 퍼즐의 탑 100층 — 켄켄 앞에서 58번, 다섯 번째 정복 | 고수들의 비법' : "현경렬클론's Puzzle Tower floor 100: 58 tries at one KenKen, the fifth clear | Masters' secrets",
      description: ko
        ? `퍼즐띵크 퍼즐의 탑 100층을 다섯 번째로 넘은 현경렬클론님께 드리는 헌정 칼럼. 열사흘 동안 하루도 빠지지 않은 도전 ${T.attempts}번을 층별·날짜별로 정리했어요. 92층 켄켄은 58번 만에, 다섯 정복자 가운데 가장 빠르게 풀었어요.`
        : `A tribute to 현경렬클론, the fifth player to clear floor 100 of PUZZLTHINK's Puzzle Tower: ${T.attempts} attempts over thirteen days without a day off, 58 of them at the KenKen on floor 92, which ended as the fastest clear of the five.`,
      keywords: ko ? ['퍼즐의 탑', '퍼즐의 탑 100층', '퍼즐의 탑 92층', '퍼즐의 탑 공략', '퍼즐띵크', '현경렬클론', '고수들의 비법'] : ['Puzzle Tower', 'Puzzle Tower floor 100', 'PUZZLTHINK', 'tower challenge', 'KenKen 9x9'],
    },
    title: ko ? '현경렬클론님의 퍼즐의 탑 100층' : "현경렬클론's Puzzle Tower, floor 100",
    lead: ko ? '켄켄 한 판 앞에서 쉰여덟 번. 마지막엔 다섯 정복자 가운데 가장 빨리 풀었어요.' : 'Fifty-eight tries at one KenKen floor. The last was the fastest of all five climbers.',
    intro: ko ? [
      `12월 30일 저녁 6시 29분, 현경렬클론님이 **퍼즐의 탑 100층**을 넘었어요. 킬러님, 무나님, s0_0n님, 행복한 다람쥐17님에 이어 다섯 번째예요. 탑에 도전한 ${T.players}명 가운데 50층을 넘은 사람이 ${T.fifty}명, 90층을 넘은 사람이 ${T.ninety}명, 100층에 선 사람은 이제 다섯이에요(12월 31일 기준).`,
      `첫 도전은 탑이 열린 첫날인 12월 18일 오후 2시 19분, 1층 슬리더링크 5×5였어요. 그로부터 12일 4시간 10분, 도전 **${T.attempts}번**. 그 ${T.attempts}번을 하나도 빼지 않고 세어 봤어요. 그리고 고생 많으셨다는 인사예요.`,
    ] : [
      `At 6:29 pm on 30 December, 현경렬클론 cleared **floor 100 of Puzzle Tower**, the fifth player to do so after 킬러, 무나, s0_0n and 행복한 다람쥐17. Of the ${T.players} players who have entered the tower, ${T.fifty} have cleared floor 50, ${T.ninety} floor 90, and now five have stood on floor 100 (as of 31 December).`,
      `The first attempt was at 2:19 pm on 18 December, the day the tower opened: floor 1, a 5×5 Slitherlink. Twelve days, 4 hours and 10 minutes and **${T.attempts} attempts** later came the last. We counted every one of those ${T.attempts}. And it is our way of saying: well done, and thank you.`,
    ],
    summary: ko ? `퍼즐의 탑 100층 다섯 번째 정복. 열사흘 동안 도전 ${T.attempts}번. 켄켄 9×9에서 58번을 버티고, 벽바둑 여덟 층은 가장 적은 27번에 넘은 기록.` : `The fifth clear of Puzzle Tower floor 100: ${T.attempts} attempts over thirteen days, 58 of them at one KenKen, and all eight Wall Go floors in the fewest tries yet, 27.`,
    sections: [
      {
        id: 'records',
        title: ko ? '100층까지의 기록' : 'The record to floor 100',
        blocks: [
          { type: 'figure', wide: true, node: <TowerBadges items={ko
            ? [['퍼즐의 탑', '100층 · 다섯 번째 정복'], ['도전', `${T.attempts}번`], ['1층에서 100층까지', '12일 4시간 10분'], ['92층 켄켄 (정복자 중 최단)', '11분 34초']]
            : [['Puzzle Tower', 'Floor 100 · fifth ever'], ['Attempts', `${T.attempts}`], ['Floor 1 to floor 100', '12 days 4 h 10 min'], ['Floor 92 KenKen (fastest yet)', '11:34']]} /> },
          { type: 'p', text: ko
            ? `${T.attempts}번 가운데 **${T.clears}번이 층을 넘은 도전**이에요. ${T.fails}번은 지거나 조건을 못 맞췄고, ${T.restarts}번은 끝까지 가지 않고 나왔어요. 도전 시간을 모두 더하면 약 ${T.hours}시간이에요.`
            : `Of the ${T.attempts} attempts, **${T.clears} cleared a floor**. ${T.fails} were lost or missed the floor's condition, and ${T.restarts} were left before the end. Added up, the attempts took about ${T.hours} hours.` },
          { type: 'p', text: ko
            ? `그중 **146번이 세 층**에 몰려 있어요. 92층, 99층, 49층이에요. 나머지 아흔일곱 층은 한 층에 평균 네 번이었고, ${T.firstTry}개 층은 한 번에 넘었어요.`
            : `**146 of them went into three floors**: 92, 99 and 49. The other ninety-seven took four tries each on average, and ${T.firstTry} floors fell on the first.` },
        ],
      },
      {
        id: 'days',
        title: ko ? '열사흘, 하루도 빠짐없이' : 'Thirteen days, not one missed',
        lead: ko ? '한 번에 몰아서가 아니라, 틈이 날 때마다 올랐어요.' : 'Not in one long push, but whenever there was a moment.',
        blocks: [
          daysTable(loc, DAYS),
          { type: 'p', text: ko
            ? `한 시간 넘게 쉰 때를 기준으로 나누면 100층까지 **${T.sittings}번** 앉았어요. 가장 길게 앉은 건 둘째 날 밤이에요. 12월 19일 저녁 8시 53분부터 다음 날 새벽 4시 19분까지, 95번을 도전해 32층에서 49층까지 넘었어요.`
            : `Split wherever there was a break of more than an hour, the climb took **${T.sittings} sittings**. The longest was the night of day two: from 8:53 pm on 19 December to 4:19 am, 95 attempts and floors 32 to 49.` },
          { type: 'p', text: ko
            ? '12월 28일은 새로 넘은 층이 없는 하루예요. 하지만 그날도 세 번 돌아와 같은 켄켄 앞에 열한 번 앉았어요. 그 이야기가 이 등반의 한가운데에 있어요.'
            : 'On 28 December no new floor was cleared. Yet 현경렬클론 came back three times that day and sat down eleven times in front of the same KenKen. That story is at the heart of this climb.' },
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
          { type: 'h3', text: ko ? '92층, 켄켄 앞에서 쉰여덟 번' : 'Floor 92: fifty-eight times before a KenKen' },
          { type: 'p', text: ko
            ? '켄켄 9×9, 제한 시간 36분. 12월 27일 오후 5시 2분에 처음 들어가 그날만 **27번**, 다음 날 11번, 그다음 날 20번을 도전했어요. 28일 밤 9시 4분에 시작한 판은 36분을 끝까지 다 쓰고도 풀리지 않았고, 29일 저녁에는 33분 가까이 붙잡던 판을 내려놓았어요. 이 층에 쓴 시간만 **열 시간**이에요.'
            : 'A 9×9 KenKen within 36 minutes. From 5:02 pm on 27 December there were **27 tries** that day, 11 the next and 20 on the third. One board, begun at 9:04 pm on the 28th, used up all 36 minutes; another was let go on the evening of the 29th after almost 33. This one floor took **ten hours**.' },
          { type: 'p', text: ko
            ? '그리고 12월 29일 밤 10시 15분에 받은 쉰여덟 번째 판. **11분 34초**였어요. 가장 많이 도전한 분이, 100층에 오른 다섯 분 가운데 가장 빨리 풀었어요. 켄켄을 한 번에 넘은 킬러님의 12분 44초보다도 빨라요.'
            : 'Then came the fifty-eighth board, at 10:15 pm on 29 December: **11 minutes 34 seconds**. The climber who tried this floor most often also solved it fastest of the five, ahead even of the 12:44 by 킬러, who needed only one try.' },
          { type: 'h3', text: ko ? '99층, 새벽 5시 18분에 돌아와서' : 'Floor 99: back at 5:18 in the morning' },
          { type: 'p', text: ko
            ? '안개 슬리더 13×13을 실수 없이. 선 하나만 틀려도 끝나요. 12월 30일 새벽 0시 20분에 두 판을 잃고 물러났다가, **새벽 5시 18분에 다시 돌아왔어요.** 아침 9시 50분까지 서른다섯 판. 21분 26초까지 버틴 판도 있었어요.'
            : 'A 13×13 Fog Slither without a mistake: one wrong edge and it is over. After losing two boards by 12:20 am on 30 December, 현경렬클론 **was back at 5:18 am** and played thirty-five more by 9:50. One of them held out for 21 minutes 26 seconds.' },
          { type: 'p', text: ko
            ? '오후 4시 51분에 시작한 49번째 판에서 **15분 32초 동안 한 번도 틀리지 않았어요.** 그때까지 정복자 가운데 이 층을 가장 빨리 넘은 무나님과 딱 1초 차이예요.'
            : 'On the 49th board, begun at 4:51 pm, there was **not one wrong edge in 15 minutes 32 seconds**, a single second behind 무나, until then the fastest of the climbers.' },
          { type: 'h3', text: ko ? '49층, 32점과 33점 사이' : 'Floor 49: between 32 points and 33' },
          { type: 'p', text: ko
            ? '결합에서 33점 이상을 얻어야 해요. 세 번째 도전에서 벌써 **32점**이 나왔어요. 딱 한 점이 모자랐죠. 그 뒤로 끝까지 채운 판은 16, 21, 29, 26, 15, 30, 29, 29점. 그 한 점을 채우는 데 새벽 두 시간이 걸렸어요. 39번째 판, 새벽 4시 14분, **35점**이었어요.'
            : 'Gyul Hap, 33 points or more. The third try already scored **32**, one point short. The full games after it: 16, 21, 29, 26, 15, 30, 29, 29. That one point took two hours of the night. On the 39th try, at 4:14 am, it was **35**.' },
          { type: 'h3', text: ko ? '86층, 4등 5등 5등 6등 2등, 그리고 1등' : 'Floor 86: 4th, 5th, 5th, 6th, 2nd, and first' },
          { type: 'p', text: ko
            ? '무거운 13에서 1등을 해야 하는 층이에요. 끝까지 둔 판의 등수가 4등, 5등, 5등, 6등, 2등이었어요. 22번째 판에서 벌점 4점으로 1등을 했어요.'
            : 'Finish first at Heavy 13. The games played to the end came in 4th, 5th, 5th, 6th and 2nd. The 22nd try finished first with only 4 penalty points.' },
        ],
      },
      {
        id: 'styles',
        title: ko ? '다섯 사람, 다섯 가지 길' : 'Five climbers, five roads',
        lead: ko ? '같은 탑인데 막힌 곳도, 가볍게 지나간 곳도 모두 달라요.' : 'The same tower, with different walls and different easy stretches for each.',
        blocks: [
          climbersTable(loc, 4, 5),
          { type: 'p', text: ko
            ? '현경렬클론님의 강점은 **벽바둑**이에요. 벽바둑과 벽바둑 II 여덟 층을 모두 합쳐 **27번**, 다섯 분 가운데 가장 적어요. s0_0n님이 25번, 다람쥐17님이 57번을 도전한 81층도 세 번 만에 넘었어요.'
            : 'The strength of 현경렬클론 is **Wall Go**: all eight Wall Go and Wall Go II floors in **27 tries**, the fewest of the five. Floor 81, which took s0_0n 25 tries and 다람쥐17 57, fell on the third.' },
          { type: 'p', text: ko
            ? 'AI가 먼저 두는 96층 벽바둑 II에서는 24 대 25, 한 점 차로 진 판이 있었어요. 두 판 뒤에 **32 대 15**로 이겼어요. 100층에 오른 다섯 분의 96층 가운데 점수 차가 가장 큰 승리예요. 첫 판부터 이 승리까지 32분이 걸렸어요.'
            : 'On floor 96, Wall Go II with the AI moving first, one game was lost by a single point, 24 to 25. Two games later it was **32 to 15**, the widest win any of the five has had on this floor. From the first game to that win took 32 minutes.' },
          { type: 'p', text: ko
            ? '반대로 논리 퍼즐 층에는 236번을 도전했어요. 그 가운데 58번이 92층 켄켄이에요. AI와의 판은 짧게 끝내고, 혼자 푸는 퍼즐 앞에서는 오래 버틴 기록이에요.'
            : 'The logic puzzle floors, on the other hand, took 236 attempts, 58 of them at the KenKen. Matches against the AI were settled quickly; it was in front of the solitary puzzles that 현경렬클론 held on.' },
        ],
      },
      {
        id: 'final',
        title: ko ? '마지막 열세 층' : 'The last thirteen floors',
        lead: ko ? '88층부터 100층까지, 넘은 도전의 기록이에요.' : 'Floors 88 to 100, with the clearing attempt of each.',
        blocks: [
          finalTable(loc, FINAL),
          { type: 'p', text: ko
            ? '켄켄의 벽이 열리자 그 뒤는 놀랄 만큼 빨랐어요. 12월 29일 밤 10시 26분에 92층을 넘고, 93층부터 98층까지 **여섯 층을 1시간 45분 만에** 올랐어요. 그날 밤 자정을 12분 넘긴 시각, 남은 건 두 층이었어요.'
            : 'Once the KenKen gave way, the rest came astonishingly fast. Floor 92 fell at 10:26 pm on 29 December, and floors 93 to 98, **six of them, in the next 1 hour 45 minutes**. At twelve minutes past midnight only two floors were left.' },
          { type: 'p', text: ko
            ? '100층은 슬리더링크 15×15, 제한 시간 27분이에요. 25분 35초까지 간 판을 1분 25초 남기고 놓쳤어요. 25분쯤 쉬고 저녁 6시 15분에 돌아와 받은 다섯 번째 판을 **14분 34초**에 풀었어요. 저녁 6시 29분, 다섯 번째로 꼭대기에 불이 켜졌어요.'
            : 'Floor 100 is a 15×15 Slitherlink within 27 minutes. One board slipped away at 25 minutes 35 seconds, with 1:25 to go. After a rest of about 25 minutes came the fifth board, at 6:15 pm, solved in **14 minutes 34 seconds**. At 6:29 pm the light at the top came on for the fifth time.' },
        ],
      },
      {
        id: 'thanks',
        title: ko ? '현경렬클론님, 고생 많으셨어요' : '현경렬클론, thank you',
        blocks: [
          { type: 'p', text: ko
            ? `${T.attempts}번, 정말 고생 많으셨어요. 쉰일곱 번을 돌아선 켄켄 앞에 쉰여덟 번째로 앉는 마음은 숫자로 다 적을 수 없어요. 그 판이 가장 빠른 기록이 되었다는 것만 여기 남겨 둘게요. 다섯 번째 100층, 진심으로 축하드려요.`
            : `${T.attempts} attempts: thank you, and well done. No number can say what it takes to sit down a fifty-eighth time before a KenKen that has turned you away fifty-seven. We will only note here that it became the fastest of all. Congratulations on the fifth floor 100.` },
          { type: 'callout', tone: 'tip', title: ko ? '현경렬클론님, 소감을 들려주세요' : '현경렬클론, tell us how it was', text: ko
            ? '켄켄 앞에서 어떤 마음이었는지, 벽바둑을 빨리 넘는 비결, 다음에 오를 분들께 해 주고 싶은 말, 무엇이든 좋아요. 아래 댓글로 남겨 주시면 이 글에 함께 실을게요. 글을 읽으신 분들도 축하 댓글을 남겨 주세요.'
            : 'What it felt like in front of the KenKen, the secret to quick Wall Go wins, a word for the next climbers: anything you like. Leave it in the comments below and we will add it to this post. Readers, leave a word of congratulations too.' },
          { type: 'h3', text: ko ? '함께 보기' : 'More' },
          { type: 'figure', node: <Links items={[
            { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower', sub: ko ? '100층짜리 탑, 층마다 다른 게임' : 'A hundred floors, a different game on each' },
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
        ? `현경렬클론님의 퍼즐의 탑 도전 ${T.attempts}번 전체: 층, 게임, 결과, 시작·끝 시각, 걸린 시간의 집계예요 (${TAKEN}). 도전 시간의 합에서는 창을 켜 둔 채 제한 시간을 넘긴 도전 여섯 번을 뺐어요.`
        : `All ${T.attempts} of 현경렬클론's Puzzle Tower attempts: floor, game, result, start and end time and duration, aggregated (${TAKEN}). The total time leaves out six attempts whose tab stayed open past the floor's limit.`,
      ko
        ? `탑 전체: 도전한 사람 수(${T.players}명), 50층 이상(${T.fifty}명), 90층 이상(${T.ninety}명), 100층(5명)만 썼어요. 다른 정복자의 숫자는 각자의 헌정 글과 같은 기록에서 왔어요.`
        : `The whole tower: only the number of players (${T.players}), those at floor 50 or above (${T.fifty}), at 90 or above (${T.ninety}) and at 100 (5). The other climbers' numbers come from the same records as their own columns.`,
      ko ? '층의 게임과 조건은 src/lib/puzzleTower/floors.ts 그대로예요. 탑의 판은 다른 플레이어가 계속 받는 판이라 싣지 않았어요.' : 'Floor games and conditions are those of src/lib/puzzleTower/floors.ts. Tower boards are still dealt to other players, so none is shown.',
      ko ? '끝까지 가지 않고 나온 도전은, 왜 그렇게 했는지 기록에 남지 않아요.' : "The records don't say why an attempt was left before its end.",
    ],
  };
}

const article: DevlogArticle = {
  slug: 'hkr-clone-tower-100',
  category: 'players',
  games: ['kenken', 'fogSlither', 'wallgo2', 'wallgo', 'slitherlink'],
  published: '2026-12-31',
  updated: '2026-12-31',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
