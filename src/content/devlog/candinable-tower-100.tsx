// 고수들의 비법 (헌정): 캔디너블님의 퍼즐의 탑 100층 — the sixth player to clear all 100 floors. Counted from the player's own tower
// attempts (2026-12-31) like hkr-clone-tower-100, plus aggregate numbers about everyone on the tower (no names). No tower board is
// shown: they come from pools other players still draw from.
import type { DevlogArticle } from './types';
import { Links, type Loc } from './masters-kit';
import { MASTERS_HUB_SLUG } from './playerColumns';
import { CONTACT } from './ranker-shared';
import { TowerMap } from './data/tower-map';
import { TowerBadges, climbersTable, daysTable, finalTable, wallsTable, type Day, type Final, type Wall } from './data/tower-tribute';

const TAKEN = '2026-12-31';
const T = { attempts: 417, clears: 100, fails: 220, restarts: 97, firstTry: 50, hours: 21, players: 316, fifty: 27, ninety: 13 };

/** Attempts per floor, floor 1 first. */
const PER_FLOOR = [
  1, 6, 2, 1, 1, 1, 2, 1, 1, 1, 3, 1, 5, 1, 1, 1, 1, 3, 1, 8, 1, 1, 5, 3, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 3, 1, 2, 1, 1, 5,
  1, 2, 2, 2, 2, 11, 2, 1, 5, 1, 1, 4, 7, 1, 5, 1, 3, 1, 4, 1, 1, 22, 1, 9, 2, 1, 1, 12, 1, 3, 1, 9, 1, 36, 4, 7, 1, 1, 5, 1,
  16, 1, 3, 17, 3, 3, 1, 1, 2, 1, 39, 6, 7, 11, 1, 3, 1, 41, 4, 2,
];
const DAYS: Day[] = [
  ['12/22', 123, [1, 54]], ['12/23', 80, [55, 73]], ['12/24', 51, [74, 80]], ['12/27', 19, [81, 82]],
  ['12/28', 17, [83, 83]], ['12/29', 18, [84, 90]], ['12/30', 108, [91, 99]], ['12/31', 1, [100, 100]],
];
const WALLS: Wall[] = [
  [98, '컬러 링크 · 매우 어려움 AI, 15분 안에', 'Color Link Duel · hardest AI, within 15 min', 41, '12/30 22:14 → 23:08', 'Dec 30, 22:14 → 23:08'],
  [91, '벽바둑 · 매우 어려움 AI', 'Wall Go · hardest AI', 39, '12/29 13:27 → 12/30 10:55', 'Dec 29, 13:27 → Dec 30, 10:55'],
  [74, '3층 오목 · 어려움 AI', 'Three-Story Omok · hard AI', 36, '12/23 23:11 → 12/24 13:40', 'Dec 23, 23:11 → Dec 24, 13:40'],
  [62, '무거운 13 · 1등', 'Heavy 13 · finish first', 22, '12/23 02:13 → 21:30', 'Dec 23, 02:13 → 21:30'],
  [84, '컬러 링크 · 매우 어려움 AI', 'Color Link Duel · hardest AI', 17, '12/28 13:28 → 12/29 10:49', 'Dec 28, 13:28 → Dec 29, 10:49'],
  [81, '벽바둑 II · 매우 어려움 AI', 'Wall Go II · hardest AI', 16, '12/27 14:49 → 15:34', 'Dec 27, 14:49 → 15:34'],
  [68, '십이장기 · 어려움 AI', '12 Janggi · hard AI', 12, '12/23 22:03 → 22:16', 'Dec 23, 22:03 → 22:16'],
  [46, '3층 오목 · 보통 AI', 'Three-Story Omok · normal AI', 11, '12/22 21:58 → 22:23', 'Dec 22, 21:58 → 22:23'],
  [94, '3층 오목 · 어려움 AI, 4분 30초 안에', 'Three-Story Omok · hard AI, within 4:30', 11, '12/30 21:33 → 22:03', 'Dec 30, 21:33 → 22:03'],
];
const FINAL: Final[] = [
  [88, 1, '1분 5초', '1:05'], [89, 2, '2분 24초', '2:24'], [90, 1, '7분 18초, 실수 1', '7:18, one mistake'], [91, 39, '1분 35초, 28 대 16', '1:35, 28 to 16'],
  [92, 6, '29분 15초', '29:15'], [93, 7, '17분 32초', '17:32'], [94, 11, '1분 36초, 2 대 0', '1:36, 2 to 0'], [95, 1, '50초', '0:50'],
  [96, 3, '1분 17초, 34 대 11', '1:17, 34 to 11'], [97, 1, '5분 58초', '5:58'], [98, 41, '1분 7초', '1:07'], [99, 4, '17분, 등불 그대로', '17:00, every lamp lit'], [100, 2, '11분 58초', '11:58'],
];

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? '캔디너블님의 퍼즐의 탑 100층 — 가장 적은 417번, 여섯 번째 정복 | 고수들의 비법' : "캔디너블's Puzzle Tower floor 100: the sixth clear, in the fewest attempts | Masters' secrets",
      description: ko
        ? `퍼즐띵크 퍼즐의 탑 100층을 여섯 번째로 넘은 캔디너블님께 드리는 헌정 칼럼. 여섯 정복자 가운데 가장 적은 ${T.attempts}번의 도전을 층별·날짜별로 정리했어요. 첫날 한자리에서 61층, 마지막 100층은 가장 빠른 11분 58초.`
        : `A tribute to 캔디너블, the sixth player to clear floor 100 of PUZZLTHINK's Puzzle Tower, in ${T.attempts} attempts, the fewest of the six: 61 floors in the first sitting, and the fastest floor 100 at 11:58.`,
      keywords: ko ? ['퍼즐의 탑', '퍼즐의 탑 100층', '퍼즐의 탑 98층', '퍼즐의 탑 공략', '퍼즐띵크', '캔디너블', '고수들의 비법'] : ['Puzzle Tower', 'Puzzle Tower floor 100', 'PUZZLTHINK', 'tower challenge', 'Wall Go'],
    },
    title: ko ? '캔디너블님의 퍼즐의 탑 100층' : "캔디너블's Puzzle Tower, floor 100",
    lead: ko ? '첫날 한자리에서 61층. 그리고 여섯 정복자 가운데 가장 적은 417번으로 100층.' : 'Sixty-one floors in the first sitting, and floor 100 in the fewest attempts of the six: 417.',
    intro: ko ? [
      `12월 31일 오전 10시 13분, 한 해의 마지막 날 아침에 캔디너블님이 **퍼즐의 탑 100층**을 넘었어요. 킬러님, 무나님, s0_0n님, 행복한 다람쥐17님, 현경렬클론님에 이어 여섯 번째예요. 탑에 도전한 ${T.players}명 가운데 50층을 넘은 사람이 ${T.fifty}명, 90층을 넘은 사람이 ${T.ninety}명, 100층에 선 사람은 이제 여섯이에요(12월 31일 기준).`,
      `첫 도전은 12월 22일 오후 4시 21분, 1층 슬리더링크 5×5였어요. 여섯 분 가운데 가장 늦은 출발이에요. 그로부터 8일 17시간 52분, 도전 **${T.attempts}번**. 여섯 분 가운데 가장 적은 도전으로 꼭대기에 닿았어요. 그 ${T.attempts}번을 하나도 빼지 않고 세어 봤어요. 그리고 고생 많으셨다는 인사예요.`,
    ] : [
      `At 10:13 am on 31 December, the last morning of the year, 캔디너블 cleared **floor 100 of Puzzle Tower**, the sixth player to do so after 킬러, 무나, s0_0n, 행복한 다람쥐17 and 현경렬클론. Of the ${T.players} players who have entered the tower, ${T.fifty} have cleared floor 50, ${T.ninety} floor 90, and now six have stood on floor 100 (as of 31 December).`,
      `The first attempt was at 4:21 pm on 22 December: floor 1, a 5×5 Slitherlink. None of the other five set out so late. Eight days, 17 hours and 52 minutes and **${T.attempts} attempts** later came the last, the fewest any of the six has needed. We counted every one of those ${T.attempts}. And it is our way of saying: well done, and thank you.`,
    ],
    summary: ko ? `퍼즐의 탑 100층 여섯 번째 정복. 여섯 정복자 가운데 가장 적은 ${T.attempts}번의 도전. 첫날 한자리에서 61층을 오르고, 100층은 11분 58초에 넘은 기록.` : `The sixth clear of Puzzle Tower floor 100, in the fewest attempts of the six climbers: ${T.attempts}. Sixty-one floors in the first sitting, and floor 100 in 11:58.`,
    sections: [
      {
        id: 'records',
        title: ko ? '100층까지의 기록' : 'The record to floor 100',
        blocks: [
          { type: 'figure', wide: true, node: <TowerBadges items={ko
            ? [['퍼즐의 탑', '100층 · 여섯 번째 정복'], ['도전 (정복자 중 최소)', `${T.attempts}번`], ['1층에서 100층까지', '8일 17시간 52분'], ['100층 (정복자 중 최단)', '11분 58초']]
            : [['Puzzle Tower', 'Floor 100 · sixth ever'], ['Attempts (fewest yet)', `${T.attempts}`], ['Floor 1 to floor 100', '8 days 17 h 52 min'], ['Floor 100 (fastest yet)', '11:58']]} /> },
          { type: 'p', text: ko
            ? `${T.attempts}번 가운데 **${T.clears}번이 층을 넘은 도전**이에요. ${T.fails}번은 지거나 조건을 못 맞췄고, ${T.restarts}번은 끝까지 가지 않고 나왔어요. 도전 시간을 모두 더하면 약 ${T.hours}시간이에요.`
            : `Of the ${T.attempts} attempts, **${T.clears} cleared a floor**. ${T.fails} were lost or missed the floor's condition, and ${T.restarts} were left before the end. Added up, the attempts took about ${T.hours} hours.` },
          { type: 'p', text: ko
            ? `눈에 띄는 건 ${T.restarts}번이에요. 도중에 나온 도전이 열에 두 번 남짓(23%)인데, 다른 다섯 분은 38%에서 74% 사이였어요. 캔디너블님은 **밀리는 판도 끝까지 두고, 바로 다음 판을 시작했어요.**`
            : `The number to notice is ${T.restarts}. Only 23% of the attempts were left halfway; for the other five it was between 38% and 74%. 캔디너블 **played even the losing games to the end, then simply began the next one.**` },
          { type: 'p', text: ko
            ? `${T.firstTry}개 층은 한 번에 넘었어요. 반대로 **116번은 세 층**에 몰려 있어요. 98층, 91층, 74층이에요. 나머지 아흔일곱 층은 한 층에 평균 세 번이었어요.`
            : `${T.firstTry} floors fell on the first try. At the other end, **116 attempts went into three floors**: 98, 91 and 74. The remaining ninety-seven took three tries each on average.` },
        ],
      },
      {
        id: 'days',
        title: ko ? '첫날, 한자리에서 61층' : 'Day one: 61 floors in one sitting',
        lead: ko ? '가장 늦게 출발해서, 가장 빠르게 치고 올라갔어요.' : 'The last to set out, and the quickest up the first half.',
        blocks: [
          daysTable(loc, DAYS),
          { type: 'p', text: ko
            ? '12월 22일 오후 4시 21분에 앉아서 다음 날 새벽 2시 18분까지, 한 시간 넘게 쉰 적 없이 137번을 도전했어요. 자정 전에 54층, 일어날 때는 **61층**을 넘은 뒤였어요. 다른 다섯 분이 한자리에서 가장 많이 오른 건 s0_0n님의 42층이에요.'
            : 'From 4:21 pm on 22 December to 2:18 am, without a break of more than an hour, came 137 attempts. Fifty-four floors were cleared before midnight, and **sixty-one** by the end of the sitting. The most any of the other five climbed in one sitting is 42 floors, by s0_0n.' },
          { type: 'p', text: ko
            ? '이틀째 밤 11시 11분에는 벌써 73층을 넘었어요. 여기까지 31시간이 안 걸렸어요. 그리고 바로 다음 층, 74층에서 서른여섯 번을 붙잡혔어요.'
            : 'By 11:11 pm on day two floor 73 was behind too, less than 31 hours after the start. Then the very next floor, 74, held out for thirty-six tries.' },
        ],
      },
      {
        id: 'map',
        title: ko ? '100층 한눈에' : 'All hundred floors',
        lead: ko ? '칸의 숫자는 그 층을 넘기까지의 도전 횟수예요.' : 'Each number is how many attempts the floor took.',
        blocks: [
          { type: 'figure', node: <TowerMap loc={loc} perFloor={PER_FLOOR} />, wide: true, caption: ko ? `아래 줄이 1~10층, 맨 위 줄이 91~100층이에요. 한 번에 넘은 층이 ${T.firstTry}개, 꼭 절반이에요.` : `The bottom row is floors 1–10, the top row 91–100. ${T.firstTry} floors, exactly half, fell on the first try.` },
        ],
      },
      {
        id: 'walls',
        title: ko ? '가장 높았던 벽' : 'The highest walls',
        lead: ko ? '도전이 많았던 아홉 층은 모두 AI와 겨루는 층이에요.' : 'All nine of the floors that took the most tries are matches against the AI.',
        blocks: [
          wallsTable(loc, WALLS),
          { type: 'h3', text: ko ? '98층, 54분 동안 마흔한 판' : 'Floor 98: forty-one games in 54 minutes' },
          { type: 'p', text: ko
            ? '컬러 링크에서 매우 어려움 AI를 이겨야 하는 층이에요. 12월 30일 밤 10시 14분에 시작해 **서른여덟 번을 졌어요.** 한 판은 대개 1분 남짓. 그리고 판이 끝나고 다음 판을 시작하기까지는 대개 2초였어요.'
            : 'Beat the hardest AI at Color Link Duel. Starting at 10:14 pm on 30 December, 캔디너블 **lost thirty-eight times.** A game usually took a little over a minute, and the next one usually began two seconds after the last had ended.' },
          { type: 'p', text: ko
            ? '밤 11시 7분에 시작한 마흔한 번째 판, **1분 7초** 만에 이겼어요. 자리를 뜨지 않고 54분 만에 넘은 벽이에요.'
            : 'The forty-first game, begun at 11:07 pm, was won in **1 minute 7 seconds**. The wall came down after 54 minutes, without leaving the seat.' },
          { type: 'h3', text: ko ? '91층, 23 대 24에서 28 대 16까지' : 'Floor 91: from 23–24 to 28–16' },
          { type: 'p', text: ko
            ? '벽바둑 매우 어려움 AI. 두 번째 판이 벌써 **23 대 24**, 한 점 차이였어요. 그 한 점을 뒤집는 데 서른일곱 판이 더 들었어요. 새벽 1시 53분에 돌아와 2시 21분까지 열여덟 판을 두고, 아침 10시 19분에 다시 앉았어요. **21 대 21**로 비긴 판도 있었어요. 비겨도 층은 넘지 못해요.'
            : 'Wall Go against the hardest AI. The second game was already **23 to 24**, a single point short. That one point would cost thirty-seven more games. 캔디너블 came back at 1:53 am for eighteen of them, until 2:21, and sat down again at 10:19 the same morning. One game ended **21 to 21**, and a draw does not clear the floor.' },
          { type: 'p', text: ko
            ? '서른아홉 번째 판은 **28 대 16**, 열두 점 차 승리였어요. 걸린 시간은 1분 35초. 여섯 분 가운데 이 층을 가장 짧게 끝낸 판이에요.'
            : 'The thirty-ninth game was won **28 to 16**, by twelve points, in 1 minute 35 seconds: the shortest winning game any of the six has played on this floor.' },
          { type: 'h3', text: ko ? '3층 오목, 11번 36번 11번' : 'Three-Story Omok: 11, 36, and 11' },
          { type: 'p', text: ko
            ? '3층 오목은 탑에 세 번 나와요. 46층, 74층, 94층. 캔디너블님은 여기서 모두 쉰여덟 번을 도전했어요. 74층에서는 두 판을 먼저 이겨야 하는데, **아홉 번이나 1 대 2로** 아깝게 돌아섰어요. 새벽 1시 12분에 멈추고, 그날 오후 네 번째 도전에서 2 대 1로 넘었어요.'
            : 'Three-Story Omok appears three times in the tower, on floors 46, 74 and 94, and took fifty-eight attempts in all. Floor 74 is the first to two wins, and **nine times it ended 1 to 2.** 캔디너블 stopped at 1:12 am and cleared it that afternoon on the fourth try, 2 to 1.' },
          { type: 'p', text: ko
            ? '94층은 같은 상대를 4분 30초 안에 이겨야 해요. 열한 번째 도전에서 **2 대 0, 1분 36초.** 서른여섯 번 만에 겨우 넘었던 그 상대였어요.'
            : 'Floor 94 is the same opponent, against a clock of 4:30. The eleventh attempt went **2 to 0 in 1 minute 36 seconds**, against the AI that had taken thirty-six tries twenty floors below.' },
        ],
      },
      {
        id: 'rest',
        title: ko ? '쉬고 돌아온 첫 판' : 'The first board after a rest',
        lead: ko ? '캔디너블님의 기록에는 되풀이되는 장면이 하나 있어요.' : 'One scene keeps returning in this record.',
        blocks: [
          { type: 'list', items: ko ? [
            '**83층 육각 슬리더링크, 9분 안에.** 12월 27일에 멈췄다가, 다음 날 오후 첫 판을 **8분 30초**에 풀었어요. 30초를 남겼어요.',
            '**84층 컬러 링크.** 12월 28일에 열다섯 번을 내리 졌어요. 다음 날 아침 10시 48분, 첫 판을 **58초** 만에 이겼어요.',
            '**100층 슬리더링크 15×15, 27분 안에.** 12월 30일 밤에 13분을 풀다가 내려놓았어요. 다음 날 아침 10시 1분, 첫 판을 **11분 58초**에 풀었어요.',
          ] : [
            '**Floor 83, Hex Slitherlink within 9 minutes.** Put down on 27 December; the first board the next afternoon was solved in **8:30**, with thirty seconds to spare.',
            '**Floor 84, Color Link Duel.** Fifteen losses in a row on 28 December. At 10:48 the next morning the first game was won in **58 seconds**.',
            '**Floor 100, a 15×15 Slitherlink within 27 minutes.** Let go after 13 minutes on the night of 30 December. At 10:01 the next morning the first board was solved in **11:58**.',
          ] },
          { type: 'p', text: ko
            ? '우연일 수도 있어요. 하지만 막힌 층 앞에 계신 분이라면 따라 해 볼 만해요. 탑은 어디로 가지 않으니까요.'
            : 'It may be chance. Still, it is worth trying if a floor has you stuck. The tower is not going anywhere.' },
        ],
      },
      {
        id: 'styles',
        title: ko ? '여섯 사람, 여섯 가지 길' : 'Six climbers, six roads',
        lead: ko ? '같은 탑인데 막힌 곳도, 가볍게 지나간 곳도 모두 달라요.' : 'The same tower, with different walls and different easy stretches for each.',
        blocks: [
          climbersTable(loc, 5, 6),
          { type: 'p', text: ko
            ? '캔디너블님은 **혼자 푸는 퍼즐**에서 거의 막히지 않았어요. 논리 퍼즐 마흔일곱 층을 76번에 넘었고, 그 가운데 서른네 층은 한 번에 풀었어요. 안개 슬리더 일곱 층은 **15번**, 여섯 분 가운데 가장 적어요. 다른 분들이 마흔 번 넘게 도전하기도 한 99층을 네 번 만에 넘었어요.'
            : '캔디너블 was hardly ever stopped by **the puzzles you solve alone**: 76 tries for the forty-seven logic floors, thirty-four of them on the first. The seven Fog Slither floors took **15 tries**, the fewest of the six. Floor 99, where three of the others needed more than forty, fell on the fourth.' },
          { type: 'p', text: ko
            ? '대신 AI와 겨루는 층에는 301번을 앉았어요. 벽바둑과 벽바둑 II 여덟 층에 82번. 하지만 이길 때는 빨랐어요. 여덟 층 가운데 여섯 층에서 여섯 분 중 **가장 짧은 시간에** 이겼어요.'
            : 'The AI floors, on the other hand, took 301, with 82 of them on the eight Wall Go and Wall Go II floors. But the wins came fast: on six of those eight floors 캔디너블 has **the shortest winning game** of the six climbers.' },
          { type: 'p', text: ko
            ? 'AI가 먼저 두는 96층 벽바둑 II가 그랬어요. 23 대 25로 지고, 24 대 24로 비기고, 세 번째 판에서 **34 대 11.** s0_0n님이 38번, 다람쥐17님이 58번을 도전한 층을 1분 17초짜리 한 판으로 끝냈어요. 여섯 분의 96층 가운데 점수 차가 가장 큰 승리예요.'
            : 'Floor 96, Wall Go II with the AI moving first, is the best example: lost 23 to 25, drawn 24 to 24, then won **34 to 11** on the third try. A floor that took s0_0n 38 attempts and 다람쥐17 58 ended with a game of 1 minute 17 seconds, the widest win any of the six has had on it.' },
        ],
      },
      {
        id: 'final',
        title: ko ? '마지막 열세 층' : 'The last thirteen floors',
        lead: ko ? '88층부터 100층까지, 넘은 도전의 기록이에요.' : 'Floors 88 to 100, with the clearing attempt of each.',
        blocks: [
          finalTable(loc, FINAL),
          { type: 'p', text: ko
            ? '12월 30일이 이 등반의 하이라이트예요. 하루에 108번을 도전해 91층부터 99층까지 아홉 층을 넘었어요. 밤 9시 33분에 93층을 넘은 뒤로는 **여섯 층을 두 시간 만에** 올랐어요. 그 두 시간에 98층의 마흔한 판이 들어 있어요.'
            : 'The highlight of the climb is 30 December: 108 attempts in one day, and nine floors, 91 to 99. After floor 93 fell at 9:33 pm, the next **six floors took two hours**, and those two hours include all forty-one games of floor 98.' },
          { type: 'p', text: ko
            ? '99층을 넘은 시각이 밤 11시 34분 19초, 100층에 들어선 시각이 34분 27초. 8초 만이에요. 그 판은 13분 만에 내려놓았어요. 그리고 하룻밤이 지나고 돌아온 아침, 슬리더링크 15×15를 **11분 58초**에 풀었어요. 다람쥐17님의 14분 10초를 넘어, 여섯 분 가운데 가장 빠른 100층이에요.'
            : 'Floor 99 fell at 11:34:19 pm, and floor 100 began at 11:34:27, eight seconds later. That board was let go after 13 minutes. The next morning, the 15×15 Slitherlink was solved in **11 minutes 58 seconds**: past the 14:10 of 다람쥐17, and the fastest floor 100 of the six.' },
        ],
      },
      {
        id: 'thanks',
        title: ko ? '캔디너블님, 고생 많으셨어요' : '캔디너블, thank you',
        blocks: [
          { type: 'p', text: ko
            ? `${T.attempts}번, 정말 고생 많으셨어요. 가장 적은 도전이었다고 해서 쉬운 길이었다는 뜻은 아니에요. 서른여덟 번을 지고도 2초 뒤에 다음 판을 시작하는 마음이 그 안에 있으니까요. 한 해의 마지막 날에 켜진 여섯 번째 불빛, 진심으로 축하드려요.`
            : `${T.attempts} attempts: thank you, and well done. The fewest does not mean the easiest. Somewhere in there is a player who lost thirty-eight games and began the next one two seconds later. Congratulations on the sixth light at the top, lit on the last day of the year.` },
          { type: 'callout', tone: 'tip', title: ko ? '캔디너블님, 소감을 들려주세요' : '캔디너블, tell us how it was', text: ko
            ? '첫날 61층까지 오르던 밤은 어땠는지, 안개 슬리더를 적은 도전으로 넘는 비결, 다음에 오를 분들께 해 주고 싶은 말, 무엇이든 좋아요. 아래 댓글로 남겨 주시면 이 글에 함께 실을게요. 글을 읽으신 분들도 축하 댓글을 남겨 주세요.'
            : 'What that first night up to floor 61 was like, the secret to clearing Fog Slither in so few tries, a word for the next climbers: anything you like. Leave it in the comments below and we will add it to this post. Readers, leave a word of congratulations too.' },
          { type: 'h3', text: ko ? '함께 보기' : 'More' },
          { type: 'figure', node: <Links items={[
            { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower', sub: ko ? '100층짜리 탑, 층마다 다른 게임' : 'A hundred floors, a different game on each' },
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
        ? `캔디너블님의 퍼즐의 탑 도전 ${T.attempts}번 전체: 층, 게임, 결과, 시작·끝 시각, 걸린 시간의 집계예요 (${TAKEN}). 도전 시간의 합에서는 창을 켜 둔 채 제한 시간을 넘긴 도전 일곱 번을 뺐어요.`
        : `All ${T.attempts} of 캔디너블's Puzzle Tower attempts: floor, game, result, start and end time and duration, aggregated (${TAKEN}). The total time leaves out seven attempts whose tab stayed open past the floor's limit.`,
      ko
        ? `탑 전체: 도전한 사람 수(${T.players}명), 50층 이상(${T.fifty}명), 90층 이상(${T.ninety}명), 100층(6명)만 썼어요. 다른 정복자의 숫자는 각자의 헌정 글과 같은 기록에서 왔어요.`
        : `The whole tower: only the number of players (${T.players}), those at floor 50 or above (${T.fifty}), at 90 or above (${T.ninety}) and at 100 (6). The other climbers' numbers come from the same records as their own columns.`,
      ko ? '층의 게임과 조건은 src/lib/puzzleTower/floors.ts 그대로예요. 탑의 판은 다른 플레이어가 계속 받는 판이라 싣지 않았어요.' : 'Floor games and conditions are those of src/lib/puzzleTower/floors.ts. Tower boards are still dealt to other players, so none is shown.',
      ko ? '끝까지 가지 않고 나온 도전은, 왜 그렇게 했는지 기록에 남지 않아요.' : "The records don't say why an attempt was left before its end.",
    ],
  };
}

const article: DevlogArticle = {
  slug: 'candinable-tower-100',
  category: 'players',
  games: ['colorLinkDuel', 'wallgo', 'threeStoryOmok', 'fogSlither', 'slitherlink'],
  published: '2026-12-31',
  updated: '2026-12-31',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
