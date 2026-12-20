// 고수들의 비법: 박수달님의 벽바둑 II (1:1 vs the AI). Numbers are aggregates of the player's own AI games (2026-12-20):
// every 매우 어려움 win (10 games, replays) and the win rates by difficulty. The replay is one of those wins: a game
// against the AI has no hidden answer, so it is safe to show. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import LazyReplay from '@/components/devlog/LazyReplay';
import { WallgoView } from '@/components/devlog/ColumnReplay';
import type { Moment } from '@/components/devlog/ColumnReplay';
import { BAKSUDAL_WALLGO as G } from './data/replays/baksudal-wallgo';
import { type Loc, REPLAY_NOTE, baseSources, closing, keySection, phaseSection, versus } from './masters-kit';

// Aggregates (all 10 매우 어려움 wins, 2026-12-20)
const HELL = { games: 31, wins: 10, avg: 8.3 };
const HARD = { games: 126, wins: 90, avg: 43.1 };
const ME = [9, 25, 11, 11, 27, 23, 14, 21, 25, 26];
const AI = [6, 12, 7, 10, 14, 19, 14, 10, 15, 20];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const pct = (a: number, b: number) => Math.round((100 * a) / b);

const MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '시작: 내 ○(빨강)는 B2·F6, AI ○(파랑)는 F2·B6에 고정이에요.', en: 'Start: my circles (red) are fixed on B2 and F6, the AI\'s (blue) on F2 and B6.' },
  { at: G.moments.placed, tag: { ko: '배치', en: 'Placement' }, ko: '배치 끝: 박수달님의 □는 C5와 F3. 둘 다 AI ○ 바로 옆이에요. 10판 모두 이 모양으로 시작했어요.', en: 'Placement done: the squares go on C5 and F3, both right beside an AI circle. All ten wins opened this way.' },
  { at: 37, tag: { ko: '위기', en: 'Trouble' }, ko: 'AI가 벽으로 큰 방을 가르려 해요. 땅 추정으로는 이 순간 AI가 앞서요.', en: 'The AI walls into the big room. By the territory estimate the AI is ahead right here.' },
  { at: G.moments.flip, tag: { ko: '역전', en: 'Turn' }, ko: '여기서부터 끝까지 추정 땅이 계속 앞서요.', en: 'From here to the end the estimate stays ahead.' },
  { at: G.moments.firstTrap, tag: { ko: '가두기', en: 'Sealed' }, ko: 'AI 말 하나가 네 면이 모두 막혀 더는 움직이지 못해요.', en: 'One AI piece has all four sides closed and can no longer move.' },
  { at: G.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${ME[4]} 대 ${AI[4]}. 가장 큰 방도 박수달님 쪽이에요.`, en: `End: ${ME[4]}–${AI[4]}. The largest room is on this side too.` },
];

const placed = { frames: [G.frames[G.moments.placed - 1], G.frames[G.moments.placed]] };
const opening = (loc: Loc) => (
  <div className="mx-auto max-w-[300px]">
    <WallgoView data={placed} idx={1} />
    <p className="mt-2 text-center text-[12px] font-bold text-white/50">{loc === 'ko' ? '빨강 = 박수달님, 파랑 = AI · □ 사각 말, ○ 원형 말' : 'Red = the player, blue = the AI · □ square, ○ circle'}</p>
  </div>
);
const replay = (loc: Loc) => (
  <LazyReplay title={loc === 'ko' ? '복기 불러오는 중' : 'Loading the replay'} locale={loc} spec={{ kind: 'wallgo', data: G }} moments={MOMENTS} legend={REPLAY_NOTE[loc]} />
);

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const avgMe = (sum(ME) / ME.length).toFixed(1), avgAi = (sum(AI) / AI.length).toFixed(1);
  const vs = versus([
    { label: ko ? '매우 어려움 AI 승률' : 'Win rate vs the hardest AI', me: `${pct(HELL.wins, HELL.games)}%`, all: `${HELL.avg}%` },
    { label: ko ? '어려움 AI 승률' : 'Win rate vs the hard AI', me: `${pct(HARD.wins, HARD.games)}%`, all: `${HARD.avg}%` },
  ], ko ? ['박수달님', '전체 평균'] : ['this player', 'everyone']);
  return {
    meta: {
      title: ko ? '박수달님의 벽바둑2 공략법 — 매우 어려움 AI를 10번 이긴 배치와 벽 | 고수들의 비법' : "박수달's Wall Go 2 playbook: the opening and walls that beat the hardest AI ten times | Masters' secrets",
      description: ko
        ? `벽바둑 II 매우 어려움 AI 승률 ${pct(HELL.wins, HELL.games)}%(전체 평균 ${HELL.avg}%). 박수달님의 승리 10판을 복기해 똑같은 □ 배치, 짧은 이동, AI 말 쪽으로 세우는 벽, 지고 있어도 버티는 법을 정리했어요.`
        : `A ${pct(HELL.wins, HELL.games)}% win rate against Wall Go II's hardest AI (average ${HELL.avg}%). Ten wins replayed: the same square opening, short moves, walls on the AI's side, and holding on while behind.`,
      keywords: ko ? ['벽바둑2 공략', '벽바둑 II 공략', '벽바둑 매우 어려움', '벽바둑 AI 이기는 법', '데블스플랜 벽바둑', '박수달', '고수들의 비법'] : ['Wall Go 2 strategy', 'Wall Go II guide', 'beat Wall Go AI', 'Devil\'s Plan wall go', 'PUZZLTHINK'],
    },
    title: ko ? '박수달님의 벽바둑2 공략법' : "박수달's Wall Go 2 playbook",
    lead: ko ? '똑같이 시작하고, 짧게 움직이고, 지고 있어도 무너지지 않아요.' : 'Open the same way, move short, and never collapse while behind.',
    intro: ko ? [
      `벽바둑 II 매우 어려움 AI를 상대로 모든 플레이어의 승률은 **${HELL.avg}%**예요. 열두 판에 한 판꼴이에요. 박수달님은 ${HELL.games}판에서 **${HELL.wins}번** 이겼어요(${pct(HELL.wins, HELL.games)}%). 어려움 AI에는 ${HARD.games}판 ${HARD.wins}승(${pct(HARD.wins, HARD.games)}%, 평균 ${HARD.avg}%)이고, 벽바둑 II 순위 3위예요.`,
      `이긴 10판의 평균 점수는 **${avgMe} 대 ${avgAi}**예요. 그런데 판 중간에 땅을 어림해 보면 10판 중 9판은 그때까지 앞서지 못했어요. 이 글은 그 10판을 처음부터 끝까지 다시 둬 보고 찾은 네 가지 KEY예요.`,
    ] : [
      `Against Wall Go II's hardest AI, players win **${HELL.avg}%** of games: about one in twelve. 박수달 won **${HELL.wins} of ${HELL.games}** (${pct(HELL.wins, HELL.games)}%). Against the hard AI it is ${HARD.wins} of ${HARD.games} (${pct(HARD.wins, HARD.games)}%, average ${HARD.avg}%), and they are third on the Wall Go II ranking.`,
      `The ten wins average **${avgMe}–${avgAi}**. Yet by a rough territory estimate at the halfway point, nine of the ten were not ahead yet. This post replays all ten from start to end; here are the four KEYs they share.`,
    ],
    summary: ko ? `매우 어려움 AI 승률 ${pct(HELL.wins, HELL.games)}%(평균 ${HELL.avg}%). 같은 □ 배치, 짧은 이동, AI 쪽 벽, 지고 있어도 버티기.` : `${pct(HELL.wins, HELL.games)}% vs the hardest AI (average ${HELL.avg}%): one square opening, short moves, walls on the AI's side, patience.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: vs },
          { type: 'p', text: ko ? `기록을 보면 어려움 AI로 2주 가까이 연습한 뒤에 매우 어려움에 들어갔어요. 어려움 승률은 처음 며칠 ${'59'}%에서 마지막 며칠 ${'76'}%로 올랐고, 그다음 매우 어려움에서 ${HELL.wins}승을 거뒀어요.` : `The records show nearly two weeks against the hard AI before moving up. The hard win rate rose from 59% in the first days to 76% in the last, and then came the ${HELL.wins} wins against the hardest AI.` },
          { type: 'table', head: ko ? ['판', '박수달님', 'AI', '차이'] : ['Game', 'Player', 'AI', 'Margin'], rows: ME.map((m, i) => [String(i + 1), String(m), String(AI[i]), m - AI[i] === 0 ? (ko ? '동점 → 가장 큰 방으로 승' : 'tie → won on the largest room') : `+${m - AI[i]}`]), caption: ko ? '매우 어려움 AI를 이긴 10판의 최종 점수(이긴 순서대로)' : 'Final scores of the ten wins over the hardest AI (in order)' },
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-opening', title: '□ 두 개는 AI ○ 바로 옆에', lead: '10판 모두 같은 배치로 시작했어요. 고민할 거리를 하나 줄이는 거예요.',
        explain: [
          '1:1 벽바둑 II에서 ○ 네 개는 자리가 정해져 있고, 각자 □ 두 개만 직접 놓아요. 박수달님은 □를 **C5와 F3**에 놓아요. C5는 AI의 B6 ○와 대각선으로 붙고, F3은 AI의 F2 ○ 바로 아래예요.',
          'AI ○ 옆에 붙은 □는 그 ○가 넓은 쪽으로 나오는 길을 먼저 차지해요. 그리고 내 B2·F6 ○와 함께 판을 대각선으로 가르는 모양이 돼요. (이 해석은 기록으로 본 짐작이에요. 기록에는 어디에 놓았는지만 남아요.)',
        ],
        evidence: '매우 어려움 승리 10판 중 7판이 C5·F3, 2판은 C5·E3, 1판은 C4·F4였어요. 먼저 놓든 나중에 놓든 같았어요. 즉 **배치는 매번 거의 같고**, 승부는 그다음에 냈어요.',
        figure: opening(loc), caption: '박수달님의 배치: □ C5·F3 (위 복기 판의 배치 직후)',
        drill: ['어려움 AI와 다섯 판을 둘 때 □는 무조건 C5·F3에 놓아 보세요.', '놓은 다음 AI ○가 어느 쪽으로 나오는지만 보세요. 막힌 쪽이 생기나요?', '다섯 판 뒤에 배치를 바꿀지 정해요. 바꾸지 않아도 괜찮아요.'],
        mistake: '판마다 배치를 바꾸면 매번 처음 보는 판을 두게 돼요. 배치를 고정하면 "이 모양에서 AI가 어떻게 나오는지"가 쌓여요.',
      } : {
        id: 'key-opening', title: 'Both squares right beside the AI\'s circles', lead: 'All ten wins opened the same way: one less thing to think about.',
        explain: [
          'In 1:1 Wall Go II the four circles have fixed cells and each side places only two squares. 박수달 puts them on **C5 and F3**. C5 touches the AI circle on B6 diagonally; F3 sits right under the AI circle on F2.',
          'A square beside an AI circle takes the cells that circle would use to come out into the open first, and with the B2 and F6 circles it splits the board along the diagonal. (That reading is an inference: the records only show where the pieces went.)',
        ],
        evidence: 'Of the ten wins, seven opened C5 + F3, two C5 + E3 and one C4 + F4, whether placing first or second. So **the opening barely changed**; the games were decided after it.',
        figure: opening(loc), caption: 'The opening: squares on C5 and F3 (right after placement in the replayed game)',
        drill: ['Play five games against the hard AI with your squares always on C5 and F3.', 'After placing, watch only which way the AI circles come out. Does one get boxed in?', 'After five games decide whether to change. Not changing is fine.'],
        mistake: 'Changing the opening every game means every game is a new board. A fixed opening lets you learn how the AI answers that one shape.',
      }),
      {
        id: 'replay',
        title: ko ? '한 판 다시 보기 — 27 대 14' : 'One game, replayed: 27–14',
        lead: ko ? '이긴 10판 가운데 점수 차가 가장 컸던 판이에요. 중간에 한 번 뒤집혔다가 다시 앞서요.' : 'The widest of the ten wins. It flips once in the middle and comes back.',
        blocks: [
          { type: 'figure', node: replay(loc), wide: true },
          { type: 'p', text: ko ? '장면 버튼 3번(위기)과 4번(역전)을 차례로 눌러 보세요. 땅 추정은 각 칸에 어느 쪽 말이 먼저 닿는지로 셌어요. 실제 점수는 끝나야 정해지니, 중간 추정은 흐름을 보는 용도예요.' : 'Press chips 3 (Trouble) and 4 (Turn) in turn. The estimate counts which side reaches each cell first; real scores exist only at the end, so mid-game estimates show the flow, nothing more.' },
        ],
      },
      keySection(loc, 2, ko ? {
        id: 'key-short', title: '한 번에 한두 칸, 짧게', lead: '멀리 뛰는 대신 말을 모아 두고 조금씩 밀어요.',
        explain: [
          '사각 말은 2칸, 원형 말은 꺾어서 대각선까지 갈 수 있지만, 박수달님은 대부분 1칸만 움직여요. 말이 서로 가까이 있으면 벽 하나로 두 말이 함께 쓰는 방을 닫을 수 있어요.',
          '짧게 움직이면 내 벽이 내 말 가까이에만 생겨서 AI가 내 방 안으로 들어올 틈이 적어요. (짐작이에요. 기록은 이동 거리만 보여 줘요.)',
        ],
        evidence: '10판에서 박수달님 이동 한 번의 평균 거리는 **1.2~1.6칸**이었어요. □를 움직인 차례는 판마다 14~50%로 달랐어요. 한 가지 말만 쓰지 않고, 그 판에서 필요한 말을 골랐다는 뜻이에요.',
        drill: ['다음 판에서는 2칸 이동을 꼭 필요할 때만 쓰세요. "1칸으로 안 되나?"를 먼저 물어요.', '내 말 둘이 같은 방에 있게 유지해 보세요.', '움직인 뒤에는 그 말 옆에 벽을 세워 방을 한 면씩 닫아요.'],
        mistake: '빈 땅을 보고 멀리 뛰면 뒤에 남은 말과 사이가 벌어져요. AI는 그 틈에 벽을 세워 방을 둘로 갈라요.',
      } : {
        id: 'key-short', title: 'One or two cells at a time', lead: 'Keep the pieces together and push a little at a time instead of leaping.',
        explain: [
          'Squares can go two cells and circles can turn onto a diagonal, but 박수달 mostly moves one cell. Pieces close together can close a shared room with a single wall.',
          'Short moves keep your walls near your pieces, leaving the AI fewer gaps into your room. (An inference: the records show only distances.)',
        ],
        evidence: 'Across the ten wins the average move was **1.2–1.6 cells**. The share of turns moving a square ranged from 14% to 50%: no favourite piece, just the one the position needed.',
        drill: ['Next game, use two-cell moves only when needed. Ask "won\'t one cell do?" first.', 'Keep two of your pieces in the same room.', 'After each move, wall a side next to that piece, closing the room one side at a time.'],
        mistake: 'Leaping into open space opens a gap to the pieces left behind, and the AI walls that gap to split your room in two.',
      }),
      keySection(loc, 3, ko ? {
        id: 'key-walls', title: '벽은 AI 말의 출구에', lead: '내 방을 넓히기보다 AI 말이 나갈 길을 줄여요.',
        explain: [
          '벽바둑의 점수는 내 말만 있는 방의 칸 수예요. 내 방을 키우는 방법은 둘이에요. 내가 넓히거나, 상대가 못 들어오게 막거나. 박수달님 판에서는 끝날 때 AI 말이 **아예 움직이지 못하게 갇힌** 장면이 자주 나와요.',
          '갇힌 말은 더 넓은 방을 만들 수 없어요. AI 말 하나를 작은 방에 묶어 두면, 나머지 판은 3 대 4로 싸우는 셈이에요.',
        ],
        evidence: '이긴 10판이 끝났을 때 AI 말 4개 가운데 평균 **1.6개**가 네 면이 모두 막혀 있었어요. 위 복기 판에서도 49번째 장면부터 AI 말이 하나씩 묶여요.',
        drill: ['AI 말 하나를 골라 그 말이 갈 수 있는 칸을 세어 보세요.', '내 차례마다 그 숫자를 하나라도 줄이는 벽이 있는지 먼저 찾아요.', '그 말의 방이 3칸 이하가 되면 다른 말로 옮겨요.'],
        mistake: '내 방 둘레만 두르다 보면 AI 말이 넓은 빈 곳을 먼저 차지해요. 벽 하나로 "내 방 +1"과 "AI 방 -3"을 고를 수 있으면 뒤쪽이 더 커요.',
      } : {
        id: 'key-walls', title: 'Walls go on the AI pieces\' exits', lead: 'Shrink the AI\'s way out rather than growing your own room.',
        explain: [
          'You score the cells of rooms holding only your pieces. You grow that by expanding, or by keeping the opponent out. In 박수달\'s games, AI pieces are often **sealed in completely** by the end.',
          'A sealed piece can\'t build a bigger room. Tie one AI piece into a small room and the rest of the board is three against four.',
        ],
        evidence: 'At the end of the ten wins, on average **1.6 of the AI\'s 4 pieces** had all four sides closed. In the replay above the AI pieces start getting sealed from moment 49.',
        drill: ['Pick one AI piece and count the cells it can reach.', 'Each turn, look first for a wall that cuts that number by one or more.', 'Once its room is three cells or fewer, move on to another piece.'],
        mistake: 'Walling only around your own room lets the AI take the open space first. If one wall can be "my room +1" or "the AI\'s room −3", the second is bigger.',
      }),
      keySection(loc, 4, ko ? {
        id: 'key-patience', title: '지고 있어도 무너지지 않기', lead: '중간에 뒤져도 끝까지 같은 방식으로 둬요.',
        explain: [
          '매우 어려움 AI는 초반에 땅을 빨리 잡아요. 그래서 중간 추정으로는 대부분 AI가 앞서요. 박수달님은 그때 무리하게 큰 방을 노리지 않고, KEY 2·3을 계속해요.',
          '판 끝에서는 말이 갇히고 방이 닫히면서 추정이 크게 바뀌어요. 끝에 가까울수록 벽 하나의 값이 커지기 때문이에요(짐작이에요).',
        ],
        evidence: '10판 중 **9판이 판의 절반 지점에서 추정 땅이 0 이하**(동점이거나 뒤짐)였어요. 가장 크게 뒤졌던 판은 절반 지점에서 21칸 뒤졌는데 11 대 10으로 이겼어요. 동점(14 대 14)인 판은 가장 큰 방이 10칸 대 6칸이라 이겼어요.',
        drill: ['다음 판에서 중간에 지고 있다고 느끼면, 큰 방을 노리는 한 수 대신 AI 말 하나를 줄이는 벽을 세워 보세요.', '동점 규칙을 기억하세요: 점수가 같으면 **가장 큰 방 하나**가 큰 쪽이 이겨요. 방 하나는 크게 남겨요.', '진 판은 어디서 한 번에 크게 뒤졌는지만 다시 봐요.'],
        mistake: '뒤지고 있다고 멀리 뛰어 큰 방을 노리면 KEY 2의 실수가 그대로 나와요. 매우 어려움 AI는 그 틈을 놓치지 않아요.',
      } : {
        id: 'key-patience', title: 'Behind is not lost', lead: 'Even behind at halftime, keep playing the same way.',
        explain: [
          'The hardest AI grabs ground early, so mid-game estimates usually favour it. 박수달 doesn\'t chase a big room then; KEYs 2 and 3 just continue.',
          'Near the end, pieces get sealed and rooms close, and the estimate swings hard: the closer to the end, the more one wall is worth (an inference).',
        ],
        evidence: '**Nine of the ten wins were level or behind at the halfway point** by the estimate. The worst was 21 cells behind at halfway and still won 11–10. The 14–14 tie was won on the largest room, 10 cells to 6.',
        drill: ['Next time you feel behind mid-game, build a wall that shrinks one AI piece instead of reaching for a big room.', 'Remember the tie rule: on equal scores the side with the **largest single room** wins. Keep one room big.', 'After a loss, look only for the moment you fell far behind at once.'],
        mistake: 'Leaping for a big room when behind is KEY 2\'s mistake again, and the hardest AI never misses the gap.',
      }),
      phaseSection('phases', ko ? '초반·중반·끝내기' : 'Opening, middle, endgame', ko ? '10판을 시간 순서로 나눠 보면 이렇게 흘러가요.' : 'Cut the ten games by time and they flow like this.', ko ? [
        { name: '초반 — 배치와 첫 벽', text: ['□는 C5·F3(KEY 1). 첫 몇 수부터 ○와 □를 거의 1칸씩만 움직여요(KEY 2).', '이 구간에서 추정은 대개 비슷하거나 AI가 조금 앞서요. 여기서 앞서려고 서두르지 않아요.'] },
        { name: '중반 — AI의 가르기를 버티기', text: ['AI는 큰 방 가운데에 벽을 세워 둘로 가르려고 해요(위 복기의 "위기" 장면). 박수달님은 이때도 무리하지 않고 KEY 2·3을 이어 가요.', '이때 추정이 가장 많이 뒤져요. 9판이 이 구간에서 0 이하였어요.'] },
        { name: '끝내기 — 가두고 닫기', text: ['AI 말이 하나씩 갇히고(평균 1.6개), 남은 방이 닫히면서 점수가 정해져요. 1번·4번 판은 마지막 몇 수에서야 추정이 뒤집혔어요.', '벽 하나의 값이 가장 큰 구간이니, 남은 빈 칸을 세고 둬요.'] },
      ] : [
        { name: 'Opening: placement and first walls', text: ['Squares on C5 and F3 (KEY 1). From the first moves, circles and squares mostly step one cell at a time (KEY 2).', 'Estimates here are usually even or slightly in the AI\'s favour. No hurry to lead.'] },
        { name: 'Middle: survive the split', text: ['The AI walls through the middle of a big room to split it (the "Trouble" moment above). 박수달 keeps to KEYs 2 and 3 rather than forcing anything.', 'This is where the estimate is worst: nine games were level or behind here.'] },
        { name: 'Endgame: seal and close', text: ['AI pieces get sealed one by one (1.6 on average) and the last rooms close. Games 1 and 4 only turned in the last few moves.', 'One wall is worth the most here: count the open cells before each move.'] },
      ]),
      closing(loc, {
        slug: 'ranker-baksudal',
        key: ko ? '지고 있어도, AI 말의 출구를 하나 더 막아요.' : 'Even when behind, close one more exit of an AI piece.',
        why: ko ? '이긴 10판 중 9판이 절반 지점에서 앞서지 못했어요. 끝에서 이긴 이유는 AI 말이 평균 1.6개 갇혀 있었기 때문이에요. 큰 방을 노리기보다 AI 말을 하나씩 묶어 두세요.' : 'Nine of the ten wins were not ahead at halfway. What won them was 1.6 AI pieces sealed on average at the end. Tie the AI pieces down one by one instead of chasing a big room.',
        games: [
          { href: '/wallgo-2', label: ko ? '벽바둑 II 하러 가기' : 'Play Wall Go II', sub: ko ? 'AI 대국: 쉬움~매우 어려움' : 'vs the AI, easy to hardest' },
          { href: '/wallgo-2/guide', label: ko ? '벽바둑 II 공략' : 'Wall Go II guide', sub: ko ? '말 움직임, 동률 규칙, 1:1 배치' : 'Moves, the tie rule, 1:1 openings' },
        ],
        related: ['ranker-hamster29', 'ranker-guat'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `벽바둑 II AI 대국 기록: 박수달님의 어려움 ${HARD.games}판, 매우 어려움 ${HELL.games}판과 매우 어려움 승리 10판의 복기(배치, 이동, 벽).`,
      '전체 평균 승률: 같은 난이도의 모든 AI 대국 기록.',
      '땅 추정: 각 빈칸에 어느 쪽 말이 먼저 닿는지로 센 값(src/lib/wallgo.ts의 estimateTerritory). 중간 흐름을 보는 용도이고 실제 점수가 아니에요.',
    ] : [
      `Wall Go II AI games: ${HARD.games} on hard and ${HELL.games} on the hardest level, with replays of the ten hardest-level wins (placement, moves, walls).`,
      'Average win rates: every AI game on the same level.',
      'Territory estimate: which side reaches each empty cell first (estimateTerritory in src/lib/wallgo.ts). It shows the flow, not real scores.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-baksudal',
  category: 'players',
  games: ['wallgo2'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
