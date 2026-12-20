// 고수들의 비법: 킬러님의 공략법 — 퍼즐의 탑 1위와 매우 어려움 AI 여섯 게임. Numbers are aggregates of the player's own
// records (2026-12-20): every 매우 어려움 game result, the saved records of the wins (벽바둑 I·II, 십이장기, 블라인드 오목,
// 러시아장기) and the 퍼즐의 탑 attempts. The four replays are games against the AI (no hidden answer on the board);
// no tower board is shown. Comparisons with other players are aggregates only. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import LazyReplay from '@/components/devlog/LazyReplay';
import { WallgoView, type Moment } from '@/components/devlog/ColumnReplay';
import { KILLER_WALLGO2 as W2 } from './data/replays/killer-wallgo2';
import { KILLER_WALLGO as W1 } from './data/replays/killer-wallgo';
import { KILLER_JANGGI as J } from './data/replays/killer-janggi';
import { KILLER_GOMOKU as B } from './data/replays/killer-gomoku';
import { type Loc, REPLAY_NOTE, baseSources, closing, keySection, phaseSection } from './masters-kit';

// ── Records (2026-12-20)
const TOWER = { rank: 1, floor: 93, attempts: 424 };
// [game ko, game en, games, wins, draws, everyone's 매우 어려움 win rate %]
const HELL: [string, string, number, number, number, number][] = [
  ['벽바둑', 'Wall Go', 17, 12, 1, 9.2],
  ['벽바둑 II', 'Wall Go II', 18, 14, 0, 8.3],
  ['십이장기', '12 Janggi', 11, 10, 0, 1.1],
  ['컬러 링크', 'Color Link Duel', 49, 42, 0, 10.8],
  ['블라인드 오목', 'Blind Gomoku', 61, 58, 0, 31.9],
  ['러시아장기', 'Russian Janggi', 12, 12, 0, 17.4],
];
const pct = (a: number, b: number) => Math.round((100 * a) / b);
const friendly = (v: number, loc: Loc) => (v < 2 ? (loc === 'ko' ? '약 1%' : 'about 1%') : `${loc === 'ko' ? '약 ' : 'about '}${Math.round(v)}%`);

// ── 벽바둑 I·II: all 24 매우 어려움 wins with a saved record (11 + 13) against the other winners' 222
const WG = {
  wins: 24, besideMe: 24, besideOthers: 60,
  earlyWall: { w1: 56, w2: 59 }, lateWall: { w1: 26, w2: 6 },
  aiScore: { me: 11, others: 14 }, aiRoom: { me: 5, others: 7 },
  notAheadHalf: 13, move: '1.4–1.6',
};
// ── 십이장기: 10 매우 어려움 wins with a record (3 moving first, 7 with the AI first)
const JG = { firstGames: 3, sameLine: 41, aiFirst: 7, aiFirstSame: 6 };
// ── 블라인드 오목: 56 wins with a record against the other winners' 321
const BG = { games: 61, wins: 58, streak: 33, peeks: 0, distinct: 55, knight: 68, knightOthers: 53, touch: 4, touchOthers: 23, moves: 27 };
// ── 러시아장기: 11 wins with a record
const RJ = { rec: 11, centre: 10, offer: 10, lift: 7 };
// ── 컬러 링크 by board: [ko, en, games, wins, everyone's win rate %]
const CL: [string, string, number, number, number][] = [['모래시계', 'Hourglass', 31, 28, 10], ['십자', 'Cross', 15, 14, 12]];
// ── 퍼즐의 탑: floors retried most (floor, game ko, game en, attempts)
const HARD_FLOORS: [number, string, string, number][] = [
  [24, '히든 워드 확장판', 'Hidden Word: Expansion', 68], [11, '히든 워드', 'Hidden Word', 52], [47, '히든 워드 확장판', 'Hidden Word: Expansion', 41],
  [72, '히든 워드 확장판', 'Hidden Word: Expansion', 22], [33, '무거운 13', 'Heavy 13', 15], [79, '수식의 탑 (어려움)', 'Tower of Equations (hard)', 13],
  [53, '벽바둑 (어려움 AI)', 'Wall Go (hard AI)', 12], [52, '안개 슬리더', 'Fog Slither', 11], [64, '벽바둑 II (어려움 AI)', 'Wall Go II (hard AI)', 11],
];
const DAYS: [string, number, number][] = [['12/18', 177, 32], ['12/19', 214, 90], ['12/20', 33, 93]];

// ── Replays
const WG2_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '시작: 킬러님의 ○(빨강)는 B2·F6, AI의 ○(파랑)는 F2·B6에 고정이에요.', en: 'Start: 킬러\'s circles (red) sit on B2 and F6, the AI\'s (blue) on F2 and B6.' },
  { at: W2.moments.placed, tag: { ko: '배치', en: 'Placement' }, ko: '배치 끝: □는 C5와 E2. C5는 AI ○ B6 바로 옆, E2는 AI ○ F2 바로 옆이에요.', en: 'Placement done: the squares go on C5 and E2, right beside the AI circles on B6 and F2.' },
  { at: W2.moments.firstAiWall, tag: { ko: '첫 벽', en: 'First wall' }, ko: '첫 벽부터 AI 말이 선 칸의 한 면을 막아요.', en: 'The very first wall closes a side of a cell an AI piece stands on.' },
  { at: W2.moments.flip, tag: { ko: '역전', en: 'Ahead' }, ko: '땅을 어림해 보면 여기서부터 끝까지 킬러님이 계속 앞서요.', en: 'By the territory estimate, 킬러 stays ahead from here to the end.' },
  { at: W2.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${W2.score[0]} 대 ${W2.score[1]}. AI의 가장 큰 방은 ${W2.largest[1]}칸뿐이에요.`, en: `End: ${W2.score[0]}–${W2.score[1]}. The AI's largest room is only ${W2.largest[1]} cells.` },
];
const WG1_MOMENTS: Moment[] = [
  { at: 0, tag: { ko: '시작', en: 'Start' }, ko: '벽바둑(I)은 모든 말이 ○예요. 이번에는 AI가 먼저 놓아요.', en: 'In Wall Go (I) every piece is a circle. This time the AI places first.' },
  { at: W1.moments.placed, tag: { ko: '배치', en: 'Placement' }, ko: '배치 끝: C6(AI ○ B6 옆)과 E2(AI ○ F2 옆). 벽바둑 II와 같은 생각이에요.', en: 'Placement done: C6 (beside the AI on B6) and E2 (beside F2). The same idea as in Wall Go II.' },
  { at: W1.moments.firstAiWall, tag: { ko: 'AI 옆 벽', en: 'Wall on the AI' }, ko: 'AI 말 바로 옆에 벽. AI가 넓게 퍼지기 전에 길을 줄여요.', en: 'A wall right beside an AI piece, cutting its paths before it spreads.' },
  { at: W1.moments.flip, tag: { ko: '굳히기', en: 'Locked in' }, ko: '이 판은 땅 어림으로 한 번도 뒤진 적이 없어요. 여기서부터는 계속 앞서요.', en: 'This game never fell behind on the estimate; from here it stays ahead.' },
  { at: W1.moments.end, tag: { ko: '끝', en: 'End' }, ko: `끝: ${W1.score[0]} 대 ${W1.score[1]}. 킬러님의 땅 ${W1.score[0]}칸이 모두 한 방이에요.`, en: `End: ${W1.score[0]}–${W1.score[1]}. All ${W1.score[0]} of 킬러's cells are one single room.` },
];
const JG_MOMENTS: Moment[] = [
  { at: -1, tag: { ko: '시작', en: 'Start' }, ko: '시작: 아래(초록)가 킬러님, 위(빨강)가 AI예요. 킬러님이 먼저 둬요.', en: 'Start: 킬러 is at the bottom (green), the AI at the top (red). 킬러 moves first.' },
  { at: 0, tag: { ko: '1수 자 교환', en: '1 · pawn trade' }, ko: '1수: 자로 마주 선 AI 자를 바로 잡아요. AI 상이 다시 잡아서 서로 자를 하나씩 손에 들어요.', en: 'Move 1: the pawn takes the facing AI pawn at once. The AI bishop takes back; each side now holds a pawn.' },
  { at: 4, tag: { ko: '3수 상×장', en: '3 · bishop takes rook' }, ko: '3수: 가운데로 올린 상으로, A3에 내려온 AI 장을 잡아요.', en: 'Move 3: the bishop, brought to the centre, takes the AI rook that came down to A3.' },
  { at: 8, tag: { ko: '5수 장 놓고 잡기', en: '5 · drop and take' }, ko: '5수: 손에 든 장을 B2에 놓았다가 B3의 상을 잡아요. 처음 열 수 남짓은 이렇게 계속 맞바꿔요.', en: 'Move 5: the rook from hand, dropped on B2, takes the bishop on B3. The first ten or so moves keep trading like this.' },
  { at: 18, tag: { ko: '10수 자 벽', en: '10 · pawn wall' }, ko: '10수: 손에 든 자 두 개를 A2·B2에 놓아 앞줄을 막아요.', en: 'Move 10: two pawns from hand go on A2 and B2 and close the front row.' },
  { at: 20, tag: { ko: '기다리기', en: 'Waiting' }, ko: '11–17수: 장과 왕이 제자리 가까이를 오가며 기다려요. AI가 먼저 들어오게 해요.', en: 'Moves 11–17: rook and king step back and forth near home and wait for the AI to come in first.' },
  { at: 34, tag: { ko: '18수 잡기', en: '18 · capture' }, ko: '18수: AI 장이 C3로 들어오자 바로 잡아요.', en: 'Move 18: the AI rook steps onto C3 and is taken at once.' },
  { at: 40, tag: { ko: '41수째', en: 'Ply 41' }, ko: `21수(전체 ${JG.sameLine}수째): 킬러님이 먼저 둔 두 판은 여기까지 똑같아요. 이 뒤는 판마다 달라요.`, en: `Move 21 (ply ${JG.sameLine}): 킬러's two games as first player are identical up to here. After this, every game is different.` },
  { at: J.moves.length - 1, tag: { ko: '끝', en: 'End' }, ko: '끝: 왕으로 AI 왕을 잡아요.', en: 'End: the king takes the AI king.' },
];
const BG_MOMENTS: Moment[] = [
  { at: -1, tag: { ko: '시작', en: 'Start' }, ko: '흑(킬러님)이 먼저, 가운데에서 시작해요. 실제 판에서는 모든 돌이 같은 색이에요. 아래 버튼으로 그렇게 볼 수 있어요.', en: 'Black (킬러) starts in the centre. In the real game every stone looks the same; the button below shows it that way.' },
  { at: 2, tag: { ko: '날일자', en: 'Knight\'s move' }, ko: '두 번째 돌은 첫 돌에서 날일자(두 칸 아래, 한 칸 옆)예요.', en: 'The second stone is a knight\'s move from the first (two down, one across).' },
  { at: 10, tag: { ko: 'AI 넷 막기', en: 'Block the four' }, ko: 'AI의 대각선 넷, 그 끝을 막는 수예요. 상대 돌 자리도 기억하고 있어야 둘 수 있어요.', en: 'This blocks the end of the AI\'s diagonal four: you need to remember the opponent\'s stones too.' },
  { at: 22, tag: { ko: '대각선 넷', en: 'Diagonal four' }, ko: '대각선 넷이 완성됐어요. AI는 한쪽 끝만 막을 수 있어요.', en: 'The diagonal four is done. The AI can block only one end.' },
  { at: B.moves.length - 1, tag: { ko: '끝', en: 'End' }, ko: `끝: 다른 쪽 끝을 채워 다섯. ${B.moves.length}수, 엿보기 0번.`, en: `End: the other end makes five. ${B.moves.length} moves, no peeks.` },
];

const loading = (loc: Loc) => (loc === 'ko' ? '복기 불러오는 중' : 'Loading the replay');
const replay = (loc: Loc, spec: Parameters<typeof LazyReplay>[0]['spec'], moments: Moment[]) => (
  <LazyReplay title={loading(loc)} locale={loc} spec={spec} moments={moments} legend={REPLAY_NOTE[loc]} />
);
const placement = (loc: Loc) => (
  <div className="mx-auto grid max-w-[560px] gap-3 sm:grid-cols-2">
    {[W2, W1].map((g, k) => (
      <div key={k}>
        <WallgoView data={{ frames: [g.frames[g.moments.placed - 1], g.frames[g.moments.placed]] }} idx={1} />
        <p className="mt-1.5 text-center text-[12px] font-bold text-white/50">{k === 0 ? (loc === 'ko' ? '벽바둑 II: C5·E2' : 'Wall Go II: C5 + E2') : (loc === 'ko' ? '벽바둑: C6·E2' : 'Wall Go: C6 + E2')}</p>
      </div>
    ))}
    <p className="text-center text-[12px] font-bold text-white/45 sm:col-span-2">{loc === 'ko' ? '빨강 = 킬러님, 파랑 = AI · □ = 새로 놓은 말(벽바둑 II)' : 'Red = 킬러, blue = the AI · squares = the placed pieces (Wall Go II)'}</p>
  </div>
);

const recordTable = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 text-[13px]">
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 bg-white/[0.06] px-3.5 py-2 text-[11px] font-black text-(--accent)">
        <span>{ko ? '매우 어려움' : 'Hardest AI'}</span><span className="text-right">{ko ? '킬러님' : '킬러'}</span><span className="w-[64px] text-right">{ko ? '전체 평균' : 'Everyone'}</span>
      </div>
      {HELL.map(([k, e, g, w, d, all]) => (
        <div key={k} className="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-3 border-t border-white/[0.06] px-3.5 py-2.5">
          <span className="break-keep font-bold text-white/85">{ko ? k : e}</span>
          <span className="text-right text-white/70"><b className="font-black text-white">{pct(w, g)}%</b> <span className="text-[12px] text-white/45">{ko ? `${g}판 ${w}승${d ? ` ${d}무` : ''}` : `${w}/${g}${d ? `, ${d} draw` : ''}`}</span></span>
          <span className="w-[64px] text-right text-white/50">{friendly(all, loc)}</span>
        </div>
      ))}
    </div>
  );
};

const badges = (loc: Loc) => {
  const ko = loc === 'ko';
  const wins = HELL.reduce((a, h) => a + h[3], 0);
  const items: [string, string][] = ko
    ? [['퍼즐의 탑', `1위 · ${TOWER.floor}층`], ['탑 도전', `${TOWER.attempts}번`], ['매우 어려움 AI', `6종 · ${wins}승`], ['첫 정복', '블라인드 오목']]
    : [['Puzzle Tower', `#1 · F${TOWER.floor}`], ['Tower attempts', `${TOWER.attempts}`], ['Hardest AIs', `6 games · ${wins} wins`], ['First ever', 'Blind Gomoku']];
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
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
      title: ko ? '킬러님의 공략법 — 퍼즐의 탑 1위, 매우 어려움 AI 여섯 게임을 이기는 첫 수 | 고수들의 비법' : "킬러's playbook: #1 in Puzzle Tower and the openings that beat six hardest AIs | Masters' secrets",
      description: ko
        ? `퍼즐의 탑 1위(${TOWER.floor}층)이자 벽바둑·벽바둑 II·십이장기·블라인드 오목·러시아장기·컬러 링크 매우 어려움을 이긴 킬러님의 실제 승리 기록으로 본 공략. AI 말 옆에 두는 배치, 외운 십이장기 첫 수순, 날일자로 기억하는 블라인드 오목.`
        : `How 킬러 plays, from their real winning records: #1 in Puzzle Tower (floor ${TOWER.floor}) and wins against the hardest AI in Wall Go I and II, 12 Janggi, Blind Gomoku, Russian Janggi and Color Link Duel.`,
      keywords: ko ? ['벽바둑 매우 어려움 공략', '벽바둑 AI 이기는 법', '십이장기 공략', '십이장기 첫 수', '블라인드 오목 공략', '러시아장기 공략', '퍼즐의 탑 공략', '킬러', '고수들의 비법'] : ['Wall Go strategy', 'beat Wall Go AI', '12 Janggi opening', 'Blind Gomoku strategy', 'Puzzle Tower', 'PUZZLTHINK'],
    },
    title: ko ? '킬러님의 공략법' : "킬러's playbook",
    lead: ko ? '첫 수는 외워 두고, 생각은 중반에 써요.' : 'Know your first moves by heart; save the thinking for the middle game.',
    intro: ko ? [
      `킬러님은 **퍼즐의 탑 1위**(${TOWER.floor}층)이고, 매우 어려움 AI를 상대로 여섯 게임에서 이겼어요. 십이장기 매우 어려움의 전체 평균 승률은 약 1%인데 킬러님은 ${HELL[2][2]}판 중 **${HELL[2][3]}판**을 이겼어요.`,
      '이 글은 킬러님이 이긴 판의 기록을 처음부터 다시 둬 보고, **어디에 어떤 순서로 뒀는지**를 정리한 거예요. 따라 할 수 있게 KEY 네 개와 실제 승리 복기 네 판을 넣었어요.',
    ] : [
      `킬러 is **#1 in Puzzle Tower** (floor ${TOWER.floor}) and has beaten the hardest AI in six games. In 12 Janggi everyone wins about 1% of games on the hardest level; 킬러 won **${HELL[2][3]} of ${HELL[2][2]}**.`,
      'We replayed 킬러\'s winning records from the first move and wrote down **where they play and in what order**: four KEYs you can copy, and four real wins to replay.',
    ],
    summary: ko ? `퍼즐의 탑 1위 ${TOWER.floor}층, 매우 어려움 AI 여섯 게임 승리. AI 말 옆 배치, 외운 십이장기 수순, 날일자 오목. 복기 4판.` : `#1 Puzzle Tower (floor ${TOWER.floor}), wins over six hardest AIs. Placement beside the AI, a memorised 12 Janggi line, knight's-move gomoku. Four replays.`,
    sections: [
      {
        id: 'records',
        title: ko ? '클리어 기록 한눈에' : 'The records at a glance',
        blocks: [
          { type: 'figure', node: badges(loc) },
          { type: 'figure', node: recordTable(loc), wide: true, caption: ko ? '전체 평균은 그 게임 매우 어려움의 모든 판을 합친 승률이에요.' : 'Everyone = all games ever played on that hardest level.' },
          { type: 'h3', text: ko ? '처음으로 이긴 기록' : 'Firsts' },
          { type: 'list', items: ko ? [
            '**블라인드 오목** 매우 어려움을 처음으로 이긴 사람이에요. 첫 판을 진 뒤 내리 33번 이겼어요.',
            '**벽바둑 II** 매우 어려움을 두 번째로, **십이장기** 매우 어려움을 두 번째로 이겼어요.',
            '**벽바둑**은 네 번째, **컬러 링크**는 다섯 번째, **러시아장기**는 여섯 번째예요.',
            '**모노레일** 어려움도 처음으로 이겼어요.',
          ] : [
            'The first person ever to beat **Blind Gomoku** on the hardest level, then won 33 in a row after losing the first game.',
            'The second to beat **Wall Go II** and the second to beat **12 Janggi** on the hardest level.',
            'Fourth in **Wall Go**, fifth in **Color Link Duel**, sixth in **Russian Janggi**.',
            'Also the first to beat **Monorail** on hard.',
          ] },
        ],
      },
      keySection(loc, 1, ko ? {
        id: 'key-wallgo', title: '벽바둑: AI 원 바로 옆에 놓고, AI 쪽부터 벽', lead: '두 말을 AI ○ 옆에 붙이고, 첫 벽들은 AI 말이 선 칸에 세워요.',
        explain: [
          '벽바둑 I·II는 고정된 ○ 두 개씩으로 시작해요. 킬러님 ○는 B2·F6, AI ○는 F2·B6. 킬러님은 새로 놓는 두 말을 **늘 AI ○ 하나씩의 바로 옆**에 둬요. 벽바둑 II는 C5·E3, 벽바둑은 C6·E2가 가장 많아요.',
          '움직임은 한 번에 1~2칸으로 짧고, 판 앞부분에 세우는 벽은 절반 넘게 **AI 말이 선 칸의 한 면**이에요. 끝으로 갈수록 벽은 AI에게서 멀어지고 내 방을 닫는 데 쓰여요. 처음엔 AI의 길을 줄이고, 나중에 내 땅을 닫는 순서예요.',
          '그래서 판 중간까지 지고 있어도 무너지지 않아요. 이긴 24판 중 13판은 절반쯤에서 땅 어림으로 앞서지 못했어요. AI의 방을 작게 묶어 둔 덕분에 끝에 가서 뒤집혀요(짐작이에요).',
        ],
        evidence: `매우 어려움 승리 기록 ${WG.wins}판 모두에서 두 말이 AI ○ 바로 옆(대각선 포함)이에요. 다른 매우 어려움 승자들은 약 ${WG.besideOthers}%예요. 판 앞 3분의 1의 벽은 벽바둑 ${WG.earlyWall.w1}%·벽바둑 II ${WG.earlyWall.w2}%가 AI 말이 선 칸에 붙어 있고, 마지막 3분의 1은 ${WG.lateWall.w1}%·${WG.lateWall.w2}%로 줄어요. 벽바둑 II에서 이긴 판의 AI 점수는 중앙값 ${WG.aiScore.me}점(다른 승자 ${WG.aiScore.others}점), AI의 가장 큰 방은 ${WG.aiRoom.me}칸(${WG.aiRoom.others}칸)이에요.`,
        figure: placement('ko'),
        caption: '두 게임의 배치: 둘 다 AI ○ 바로 옆',
        drill: ['배치 차례가 오면 AI ○(F2·B6)를 찾아요.', '내 두 말을 그 옆 칸(벽바둑 II는 C5·E3, 벽바둑은 C6·E2)에 하나씩 둬요.', '처음 몇 번의 벽은 AI 말이 선 칸의 한 면에 세우고, 내 큰 방은 마지막에 닫아요.'],
        mistake: '내 ○ 옆에 말을 모아 두는 것. 내 땅은 커 보이지만, AI ○ 둘레가 열려 있어서 AI가 판 반대쪽을 넓게 가져가요.',
      } : {
        id: 'key-wallgo', title: 'Wall Go: sit beside the AI circles, wall the AI first', lead: 'Put both pieces right beside the AI circles; early walls go on the cells AI pieces stand on.',
        explain: [
          'Wall Go I and II start with two fixed circles each: 킬러\'s on B2 and F6, the AI\'s on F2 and B6. 킬러 **always puts the two new pieces right beside an AI circle each**: C5 + E3 most often in Wall Go II, C6 + E2 in Wall Go.',
          'Moves are short, one or two cells, and more than half of the early walls close **a side of a cell an AI piece stands on**. Later the walls move away from the AI and close 킬러\'s own rooms: first shrink the AI\'s paths, then close your land.',
          'That is why falling behind mid-game doesn\'t break them: in 13 of the 24 wins they were not ahead on the territory estimate around halfway, and the small AI rooms turned it at the end (an inference).',
        ],
        evidence: `In all ${WG.wins} recorded hardest-level wins both pieces sit right beside an AI circle (diagonals included); other hardest-level winners do so about ${WG.besideOthers}% of the time. In the first third of a game ${WG.earlyWall.w1}% (Wall Go) and ${WG.earlyWall.w2}% (Wall Go II) of walls touch a cell with an AI piece; in the last third ${WG.lateWall.w1}% and ${WG.lateWall.w2}%. In Wall Go II wins the AI scores a median ${WG.aiScore.me} (other winners ${WG.aiScore.others}) and its largest room is ${WG.aiRoom.me} cells (${WG.aiRoom.others}).`,
        figure: placement('en'),
        caption: 'The placements in both games: right beside the AI circles',
        drill: ['When it is time to place, find the AI circles (F2, B6).', 'Put one piece beside each (C5 + E3 in Wall Go II, C6 + E2 in Wall Go).', 'Use the first few walls on the sides of AI pieces\' cells; close your big room last.'],
        mistake: 'Gathering your pieces around your own circles. Your land looks big, but the AI circles stay open and the AI takes the far side of the board.',
      }),
      {
        id: 'replay-wallgo',
        title: ko ? '복기 1 — 벽바둑 II와 벽바둑' : 'Replay 1: Wall Go II and Wall Go',
        lead: ko ? `매우 어려움 AI를 이긴 두 판이에요. 벽바둑 II ${W2.score[0]} 대 ${W2.score[1]}, 벽바둑 ${W1.score[0]} 대 ${W1.score[1]}.` : `Two wins over the hardest AI: Wall Go II ${W2.score[0]}–${W2.score[1]} and Wall Go ${W1.score[0]}–${W1.score[1]}.`,
        blocks: [
          { type: 'figure', node: replay(loc, { kind: 'wallgo', data: W2 }, WG2_MOMENTS), wide: true },
          { type: 'p', text: ko ? '방 색은 그 방을 가진 사람, 노란 선은 방금 세운 벽이에요. 장면 2(배치)와 3(첫 벽)이 KEY 1이에요.' : 'Room colour shows its owner; the yellow line is the wall just placed. Moments 2 (placement) and 3 (first wall) are KEY 1.' },
          { type: 'figure', node: replay(loc, { kind: 'wallgo', data: W1 }, WG1_MOMENTS), wide: true },
          { type: 'p', text: ko ? `벽바둑(I)에서는 끝에 킬러님의 땅 ${W1.score[0]}칸이 한 방으로 이어져요. AI 말을 먼저 좁혀 두면 내 쪽은 큰 방 하나로 닫을 수 있어요.` : `In Wall Go (I), all ${W1.score[0]} of 킬러's cells end up as one room: squeeze the AI first and your side closes as one big room.` },
        ],
      },
      keySection(loc, 2, ko ? {
        id: 'key-janggi', title: '십이장기: 먼저 바꾸고, 자로 막고, 기다려요', lead: '외워 둔 수순이 있어요. 처음엔 맞바꾸고, 자 두 개로 앞줄을 막고, AI가 들어오길 기다려요.',
        explain: [
          '십이장기는 3×4칸 판에서 잡은 말을 내 말로 다시 놓을 수 있는 장기예요. 킬러님이 먼저 둔 판은 늘 같은 수순으로 시작해요. **자로 AI 자를 바로 잡고(1수), 상을 가운데 B2로 올리고(2수), 내려온 AI 장을 상으로 잡아요(3수).** 그다음엔 손에 든 장을 B2에 놓아 B3의 상을 잡는 식으로 처음 열 수 남짓을 계속 맞바꿔요.',
          '맞바꾸기가 끝나면 손에 든 **자 두 개를 A2·B2에 놓아 앞줄을 막고**, 장과 왕은 제자리 가까이를 오가며 기다려요. AI가 먼저 다가와 C3로 들어오면 그때 잡아요. 먼저 공격하지 않고 상대가 들어오는 칸을 기다리는 거예요.',
          'AI가 먼저 둬도 뼈대는 같아요. 7판 중 6판에서 킬러님의 처음 세 수는 자로 AI 자 잡기 → 상 B2 → 장 C2였어요.',
        ],
        evidence: `킬러님이 먼저 둔 매우 어려움 승리 ${JG.firstGames}판 중 두 판은 **${JG.sameLine}수째까지 한 수도 다르지 않아요.** 외운 수순을 그대로 둔 거예요. AI가 먼저 둔 ${JG.aiFirst}판 중 ${JG.aiFirstSame}판은 처음 세 수가 같아요. 그 뒤는 판마다 달라서, 중반부터는 매번 새로 풀었어요.`,
        drill: ['먼저 둘 때: 1수 자 B2→B3(AI 자 잡기), 2수 상 A1→B2, AI 장이 A3로 오면 3수 상으로 잡기.', '손에 장이 생기면 B2에 놓아 B3를 노려요. 맞바꾸기가 끝나면 자 두 개를 A2·B2에.', '그다음엔 서두르지 말고 장(C1↔C2)과 왕(A1↔B1)을 오가며 AI가 들어오는 칸을 잡아요.'],
        mistake: '맞바꾼 뒤 손에 든 말을 바로 상대 진영 깊이 놓는 것. 혼자 들어간 말은 AI 왕에게 잡혀 다시 AI 손으로 가요.',
      } : {
        id: 'key-janggi', title: '12 Janggi: trade first, wall with pawns, wait', lead: 'A memorised line: trade early, close the front row with two pawns, and let the AI come to you.',
        explain: [
          '12 Janggi is played on a 3×4 board, and captured pieces can be dropped back as your own. When 킬러 moves first the game always opens the same way: **the pawn takes the AI pawn (move 1), the bishop goes to the centre B2 (move 2), and takes the AI rook that comes down to A3 (move 3).** For the next ten or so moves they keep trading, for example dropping the captured rook on B2 to take the bishop on B3.',
          'Once the trades are done they **drop two pawns on A2 and B2 to close the front row**, and the rook and king step back and forth near home. When the AI comes forward onto C3, it is taken. Don\'t attack: wait for the square the AI walks into.',
          'With the AI moving first the skeleton is the same: in 6 of 7 games 킬러\'s first three moves were pawn takes pawn → bishop to B2 → rook to C2.',
        ],
        evidence: `Of the ${JG.firstGames} hardest-level wins where 킬러 moved first, two are **identical for ${JG.sameLine} plies**: a line played from memory. In ${JG.aiFirstSame} of the ${JG.aiFirst} games with the AI first, the first three moves are the same. After that every game differs, so the middle game was solved fresh each time.`,
        drill: ['Moving first: 1. pawn B2→B3 (takes the AI pawn), 2. bishop A1→B2, and if the AI rook comes to A3, 3. take it with the bishop.', 'With a rook in hand, drop it on B2 aiming at B3. When the trading stops, put two pawns on A2 and B2.', 'Then don\'t hurry: step the rook (C1↔C2) and king (A1↔B1) and take whatever comes in.'],
        mistake: 'Dropping a piece from hand deep in the AI\'s camp right after the trades. A lone piece is taken by the AI king and goes back into the AI\'s hand.',
      }),
      {
        id: 'replay-janggi',
        title: ko ? '복기 2 — 십이장기, 외운 수순 그대로' : 'Replay 2: 12 Janggi, the memorised line',
        lead: ko ? `킬러님이 먼저 둔 매우 어려움 승리 한 판(${J.moves.length}수)이에요. 장면 버튼을 차례로 누르면 수순이 한 단계씩 보여요.` : `A hardest-level win with 킬러 moving first (${J.moves.length} plies). Step through the moment chips to see the line stage by stage.`,
        blocks: [
          { type: 'figure', node: replay(loc, { kind: 'janggi', data: J }, JG_MOMENTS), wide: true },
          { type: 'p', text: ko ? '將 장(앞뒤 옆 한 칸), 相 상(대각선 한 칸), 王 왕(여덟 방향), 子 자(앞으로 한 칸), 侯 후(자가 끝줄에 닿으면). 판 위아래의 작은 말은 손에 든 말이에요. 노란 테두리는 방금 둔 칸이에요.' : '將 rook (one step orthogonally), 相 bishop (one step diagonally), 王 king (any direction), 子 pawn (one step forward), 侯 promoted pawn. Small pieces above and below the board are in hand; the yellow outline marks the last move.' },
        ],
      },
      keySection(loc, 3, ko ? {
        id: 'key-gomoku', title: '블라인드 오목: 기억하기 쉬운 모양으로 둬요', lead: '두 번째 돌은 날일자. 내 돌은 한 덩어리로, 상대의 넷은 끝을 기억해 막아요.',
        explain: [
          '블라인드 오목은 판 위의 돌이 모두 같은 겉색이라, 어느 돌이 내 것인지 기억해야 해요. 매우 어려움 AI는 판 전체를 기억해요. 킬러님은 **엿보기(판 뒤집어 보기)를 한 번도 쓰지 않고** 이겼어요.',
          '두 번째 돌은 대부분 첫 돌에서 **날일자**(두 칸, 한 칸 옆) 자리예요. 첫 돌 바로 옆에 붙이는 일은 거의 없어요. 날일자는 바로 붙인 돌보다 상대 돌과 섞여도 "내 모양"으로 기억하기 쉬운 것 같아요(짐작이에요).',
          '그 뒤에도 내 돌은 열에 일곱은 앞서 둔 내 돌 바로 옆(대각선 포함)에 놓여 한 덩어리를 이뤄요. 덩어리 하나만 기억하면 되고, 나머지 자리는 상대 돌이에요. 상대가 셋이나 넷을 만들면 그 끝을 막는데, 이것도 상대 돌 자리를 기억해야 할 수 있어요.',
        ],
        evidence: `매우 어려움 ${BG.games}판 ${BG.wins}승, 엿보기 ${BG.peeks}번. 이긴 판의 기록 ${BG.distinct + 1}판 가운데 ${BG.distinct}판이 서로 다른 판이었어요. 두 번째 돌이 날일자인 판이 **${BG.knight}%**(다른 매우 어려움 승자 ${BG.knightOthers}%), 첫 돌 바로 옆(상하좌우)은 ${BG.touch}%(${BG.touchOthers}%)예요. 이긴 판은 평균 ${BG.moves}수에 끝났어요.`,
        drill: ['첫 돌은 가운데. 두 번째 돌은 첫 돌에서 날일자(두 칸 + 한 칸 옆)에.', '세 번째부터는 내 돌 바로 옆에만 둬서 한 덩어리를 만들어요. "내 돌 = 이 덩어리"로 기억해요.', '상대 돌이 세 개 이어지면 그 끝 두 곳을 머릿속에 적어 두고, 넷이 되기 전에 막아요.'],
        mistake: '판 여기저기에 흩어 두는 것. 흩어진 돌은 몇 수만 지나도 내 것인지 헷갈리고, 결국 엿보기를 써야 해요.',
      } : {
        id: 'key-gomoku', title: 'Blind Gomoku: play shapes you can remember', lead: 'Second stone a knight\'s move away; keep your stones in one group; remember the ends of the opponent\'s lines.',
        explain: [
          'In Blind Gomoku every stone on the board looks the same, so you must remember which are yours; the hardest AI remembers the whole board. 킬러 won **without ever using a peek** (flipping the board to look).',
          'The second stone is usually **a knight\'s move** from the first (two cells, one across), almost never right next to it. A knight\'s-move shape seems easier to remember as "mine" when the opponent\'s stones mix in (an inference).',
          'After that, seven in ten of their stones go right next to their earlier ones (diagonals included), forming one group: remember the group and the rest is the opponent. When the AI makes three or four, they block the ends, which also takes remembering the AI\'s stones.',
        ],
        evidence: `${BG.wins} wins in ${BG.games} hardest-level games, ${BG.peeks} peeks. Of ${BG.distinct + 1} recorded wins, ${BG.distinct} are different games. The second stone is a knight's move in **${BG.knight}%** of wins (other hardest-level winners ${BG.knightOthers}%) and directly beside the first in ${BG.touch}% (${BG.touchOthers}%). Wins took ${BG.moves} moves on average.`,
        drill: ['First stone in the centre; second a knight\'s move away (two cells plus one across).', 'From the third on, play only right next to your own stones so they form one group: "mine = this group".', 'When the AI gets three in a row, note both ends in your head and block before it becomes four.'],
        mistake: 'Scattering stones around the board. A few moves later you can\'t tell which are yours, and you end up spending peeks.',
      }),
      {
        id: 'replay-gomoku',
        title: ko ? '복기 3 — 블라인드 오목' : 'Replay 3: Blind Gomoku',
        lead: ko ? `매우 어려움 AI를 이긴 한 판(${B.moves.length}수)이에요. 흑백으로 보여 드리지만, 버튼을 누르면 킬러님이 본 그대로 모든 돌이 같은 색이 돼요.` : `A win over the hardest AI (${B.moves.length} moves), shown in black and white; press the button to see it as 킬러 did, every stone the same colour.`,
        blocks: [
          { type: 'figure', node: replay(loc, { kind: 'gomoku', data: B }, BG_MOMENTS), wide: true },
          { type: 'p', text: ko ? '"플레이할 때처럼 보기"를 누른 채로 재생해 보세요. 마지막까지 어느 돌이 내 것인지 따라갈 수 있다면 KEY 3을 이미 하고 있는 거예요.' : 'Play it back with "See it as played" on. If you can follow which stones are yours to the end, you are already doing KEY 3.' },
        ],
      },
      {
        id: 'more-ai',
        title: ko ? '러시아장기와 컬러 링크, 짧게' : 'Russian Janggi and Color Link Duel, briefly',
        blocks: [
          { type: 'h3', text: ko ? `러시아장기 — ${HELL[5][2]}판 ${HELL[5][3]}승` : `Russian Janggi: ${HELL[5][3]} of ${HELL[5][2]}` },
          { type: 'p', text: ko
            ? `3×3 판에서 큰 컵이 작은 컵을 덮는 틱택토예요. 기록이 남은 ${RJ.rec}판 중 **${RJ.centre}판이 첫 수로 가장 큰 컵을 가운데에** 놓았어요. 그다음엔 작은 컵을 하나 내주고(${RJ.offer}판에서 AI가 중간 컵으로 덮었어요) 덮기 싸움을 하다가, ${RJ.lift}판에서는 가운데 큰 컵을 들어 줄이 되는 칸으로 옮겨요. 가운데 컵 밑은 처음부터 비어 있어서, 들어도 상대 줄이 드러날 걱정이 없어요.`
            : `Tic-tac-toe on 3×3 where bigger cups cover smaller ones. In **${RJ.centre} of ${RJ.rec}** recorded wins the first move puts the largest cup in the centre. Then they offer a small cup (in ${RJ.offer} games the AI covered it with a medium one), trade covers, and in ${RJ.lift} games lift the centre cup onto the square that completes a line. Nothing was ever under the centre cup, so lifting it can't reveal an opponent's line.` },
          { type: 'callout', tone: 'tip', title: ko ? '따라 해 보기' : 'Try it', text: ko ? '첫 수는 가장 큰 컵을 가운데. 줄이 거의 될 때까지 가운데 컵은 그대로 두었다가, 마지막에 들어서 옮겨 줄을 완성해요.' : 'Open with the largest cup in the centre. Leave it there until a line is nearly ready, then lift it to finish.' },
          { type: 'h3', text: ko ? `컬러 링크 — ${HELL[3][2]}판 ${HELL[3][3]}승` : `Color Link Duel: ${HELL[3][3]} of ${HELL[3][2]}` },
          { type: 'p', text: ko
            ? `처음 네 판은 졌어요. 그 뒤로는 거의 지지 않았어요. 판 모양별로 보면 ${CL.map(([k, , g, w, all]) => `${k} ${g}판 ${w}승(전체 평균 약 ${all}%)`).join(', ')}이에요. 이 게임은 판마다 수를 남기지 않아서 어떻게 뒀는지는 알 수 없어요. 일반적인 요령은 하나예요. 돌을 놓기 전에 **모든 색이 아직 이어질 길이 있는지** 확인하세요. 한 수 실수로 끝나는 좁은 판일수록 더 그래요(이 부분은 기록이 아니라 규칙에서 나온 조언이에요).`
            : `The first four games were losses; after that almost none. By board: ${CL.map(([, e, g, w, all]) => `${e} ${w} of ${g} (everyone about ${all}%)`).join(', ')}. This game doesn't save moves, so we can't see how they played. The general tip: before placing a stone, check that **every colour still has a path**, all the more on the narrow boards where one slip ends the game (advice from the rules, not from the records).` },
        ],
      },
      keySection(loc, 4, ko ? {
        id: 'key-tower', title: '퍼즐의 탑: 빨리보다, 다시', lead: '1위는 속도가 아니라 다시 도전하는 횟수에서 나왔어요.',
        explain: [
          `퍼즐의 탑은 층마다 다른 게임이 나오는 100층짜리 탑이에요. 킬러님은 사흘(12월 18~20일) 동안 **${TOWER.attempts}번 도전**해서 ${TOWER.floor}층에 올랐어요. 퍼즐 층에서 걸린 시간은 다른 통과자들의 딱 중간쯤이에요. 빨리 푼 게 아니라, 막힌 층을 될 때까지 다시 했어요.`,
          '가장 오래 걸린 층은 히든 워드 층이에요. 24층(확장판) 68번, 11층 52번, 47층 41번. 대전 층은 KEY 1과 같은 생각으로 넘었어요. 벽바둑 어려움 53층 12번, 벽바둑 II 어려움 64층 11번.',
          '94층(3층 오목 매우 어려움)은 24번 도전했지만 아직 넘지 못했어요. 이 층은 아직 아무도 넘지 못했어요.',
        ],
        evidence: `날짜별: ${DAYS.map(([d, a, f]) => `${d} 도전 ${a}번 → ${f}층`).join(', ')}. 퍼즐의 탑 2·3위도 400번 넘게 도전했어요. 높이 오르는 사람은 모두 많이 다시 해요.`,
        figure: (
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <table className="w-full text-[13px]">
              <thead><tr className="bg-white/[0.06] text-white/60"><th className="px-3 py-2 text-left">{ko ? '층' : 'Floor'}</th><th className="px-3 py-2 text-left">{ko ? '게임' : 'Game'}</th><th className="px-3 py-2 text-right">{ko ? '도전' : 'Attempts'}</th></tr></thead>
              <tbody>
                {HARD_FLOORS.map(([f, k, e, a]) => (
                  <tr key={f} className="border-t border-white/10 text-white/80"><td className="px-3 py-1.5 font-mono">{f}F</td><td className="px-3 py-1.5">{ko ? k : e}</td><td className="px-3 py-1.5 text-right font-mono tabular-nums">{a}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
        caption: '킬러님이 가장 많이 다시 도전한 층',
        drill: ['막힌 층의 게임을 탑 밖에서 같은 난이도로 몇 판 해 봐요. 대전 층이면 KEY 1·2의 첫 수를 그대로.', '히든 워드 층은 한 번에 넘기 어려워요. 실패해도 바로 다시 도전해요.', '하루에 몰아서 오르기보다, 막히면 다른 날 다시 와요. 킬러님도 사흘에 나눠 올랐어요.'],
        mistake: '한 층에서 여러 번 실패하면 "나는 여기까지"라고 멈추는 것. 1위도 한 층에 50번 넘게 도전했어요.',
      } : {
        id: 'key-tower', title: 'Puzzle Tower: again, not faster', lead: 'First place came from retries, not speed.',
        explain: [
          `Puzzle Tower is a 100-floor tower with a different game on every floor. 킬러 reached floor ${TOWER.floor} in three days (18–20 December) with **${TOWER.attempts} attempts**. Their puzzle-floor times sit right in the middle of everyone who passed: not fast, just retrying a stuck floor until it gives.`,
          'The longest walls were the Hidden Word floors: floor 24 (Expansion) 68 attempts, floor 11 52, floor 47 41. The match floors fell to the same ideas as KEY 1: Wall Go on hard at floor 53 in 12, Wall Go II on hard at floor 64 in 11.',
          'Floor 94 (Three-Story Omok, hardest AI) has taken 24 attempts so far without a pass; nobody has passed it yet.',
        ],
        evidence: `By day: ${DAYS.map(([d, a, f]) => `${d}: ${a} attempts → floor ${f}`).join(', ')}. The #2 and #3 climbers also made over 400 attempts: everyone who climbs high retries a lot.`,
        figure: (
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <table className="w-full text-[13px]">
              <thead><tr className="bg-white/[0.06] text-white/60"><th className="px-3 py-2 text-left">Floor</th><th className="px-3 py-2 text-left">Game</th><th className="px-3 py-2 text-right">Attempts</th></tr></thead>
              <tbody>
                {HARD_FLOORS.map(([f, , e, a]) => (
                  <tr key={f} className="border-t border-white/10 text-white/80"><td className="px-3 py-1.5 font-mono">{f}F</td><td className="px-3 py-1.5">{e}</td><td className="px-3 py-1.5 text-right font-mono tabular-nums">{a}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
        caption: 'The floors 킬러 retried most',
        drill: ['Play the stuck floor\'s game outside the tower at the same level a few times; on match floors, use the openings from KEY 1 and 2.', 'Hidden Word floors rarely fall at once: retry right away.', 'Don\'t force it in one sitting; come back another day. 킬러 climbed over three days.'],
        mistake: 'Stopping after a few fails on one floor. The #1 climber took over 50 attempts on a single floor.',
      }),
      phaseSection('phases', ko ? 'AI를 상대로 한 판의 흐름' : 'A game against the AI, start to finish', ko ? '게임은 달라도 킬러님의 판은 비슷하게 흘러가요.' : 'Different games, the same flow.', ko ? [
        { name: '시작 — 외운 첫 수', text: ['벽바둑은 AI ○ 옆 배치, 십이장기는 자 교환부터 41수째까지의 수순, 러시아장기는 가운데 큰 컵, 블라인드 오목은 가운데와 날일자. 처음 몇 수는 생각하지 않고 둬요.'] },
        { name: '중반 — AI의 위협 다루기', text: ['벽바둑에서는 지고 있어도 AI 말 옆에 벽을 이어 세우고, 십이장기에서는 자로 막고 기다리고, 오목에서는 상대 셋·넷의 끝을 기억해 막아요. 서두르지 않는 게 공통이에요.'] },
        { name: '끝 — 이기는 모양', text: [`벽바둑은 AI의 방을 작게 묶은 채 내 방을 닫고(벽바둑 II 이긴 판의 AI 점수 중앙값 ${WG.aiScore.me}점), 러시아장기는 가운데 컵을 옮겨 줄을 만들고, 오목은 대각선 넷의 남은 끝을 채워요.`] },
      ] : [
        { name: 'Start: the memorised moves', text: ['Wall Go: beside the AI circles. 12 Janggi: the line from the pawn trade to ply 41. Russian Janggi: the big cup in the centre. Blind Gomoku: centre, then a knight\'s move. The first moves take no thinking.'] },
        { name: 'Middle: handling the AI\'s threats', text: ['In Wall Go keep walling beside AI pieces even while behind; in 12 Janggi wall with pawns and wait; in gomoku remember and block the ends of the AI\'s threes and fours. None of it is hurried.'] },
        { name: 'End: the winning shape', text: [`Wall Go: close your rooms with the AI's kept small (median AI score ${WG.aiScore.me} in Wall Go II wins). Russian Janggi: move the centre cup to make the line. Gomoku: fill the open end of a diagonal four.`] },
      ]),
      closing(loc, {
        slug: 'ranker-killer',
        key: ko ? '첫 수는 외워 두고, 생각은 중반에 써요.' : 'Know the first moves by heart; think in the middle game.',
        why: ko ? `킬러님은 벽바둑 승리 ${WG.wins}판 모두 AI ○ 옆에 놓고 시작했고, 십이장기는 ${JG.sameLine}수까지 같은 수순을 뒀어요. 시작이 늘 같으니 AI가 무엇을 바꿨는지가 바로 보여요(짐작이에요).` : `All ${WG.wins} Wall Go wins began beside the AI circles, and the 12 Janggi line ran ${JG.sameLine} plies unchanged. With the start always the same, whatever the AI does differently stands out (an inference).`,
        games: [
          { href: '/wallgo-2', label: ko ? '벽바둑 II 하러 가기' : 'Play Wall Go II' },
          { href: '/wallgo', label: ko ? '벽바둑 하러 가기' : 'Play Wall Go' },
          { href: '/janggi', label: ko ? '십이장기 하러 가기' : 'Play 12 Janggi' },
          { href: '/blind-gomoku', label: ko ? '블라인드 오목 하러 가기' : 'Play Blind Gomoku' },
          { href: '/puzzle-tower', label: ko ? '퍼즐의 탑 오르기' : 'Climb Puzzle Tower' },
          { href: '/wallgo-2/guide', label: ko ? '벽바둑 II 공략' : 'Wall Go II guide' },
          { href: '/janggi/guide', label: ko ? '십이장기 공략' : '12 Janggi guide' },
        ],
        related: ['ranker-baksudal', 'ranker-hamster29'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      '킬러님의 매우 어려움 AI 전적 전체, 이긴 판의 기록(벽바둑 24판, 십이장기 10판, 블라인드 오목 56판, 러시아장기 11판), 퍼즐의 탑 도전 424번의 층별 집계 (2026-12-20).',
      '비교: 같은 게임 매우 어려움을 이긴 다른 플레이어들의 기록 집계(벽바둑 222판, 블라인드 오목 321판). 이름은 쓰지 않았어요.',
      '복기 네 판은 모두 AI와 둔 판이에요. 퍼즐의 탑 판은 싣지 않았어요.',
    ] : [
      'All of 킬러\'s hardest-AI results, the records of their wins (Wall Go 24, 12 Janggi 10, Blind Gomoku 56, Russian Janggi 11) and the 424 Puzzle Tower attempts by floor (2026-12-20).',
      'Comparison: aggregates of other hardest-level winners in the same games (Wall Go 222 wins, Blind Gomoku 321), no names.',
      'All four replays are games against the AI. No Puzzle Tower board is shown.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-killer',
  category: 'players',
  games: ['wallgo2', 'wallgo', 'janggi', 'blindGomoku', 'russianJanggi', 'colorLinkDuel'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
