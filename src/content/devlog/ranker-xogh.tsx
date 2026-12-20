// 고수들의 비법: Xogh님의 비나이로·마슈·라이트업 (+ 모노레일 결과 기록). Aggregates of the player's own clears and games
// and of other players' (2026-12-20). The column is built around 결정적 장면: four moments from real clears, each
// re-checked with the site's own rules (src/lib/binairo.ts propagation, the masyu.ts solver's propagation, the
// lightup.ts plain rules): is the move forced by an easy rule, by one line alone, or only by a one-step "what if"?
// The logic maps are live, so every figure is a crop of a few rows of the real position (never a whole board, no
// seed, no map id). Drills are small practice fragments built for the pattern. Monorail keeps no move record, so it
// gets the result numbers only. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import type { GridCell, GridData } from '@/components/devlog/boards';
import { type Loc, baseSources, closing, momentSection, versus, weekly } from './masters-kit';

const BIN = { clears: 1347, rec: 1077, med: 47, best: 27, others: 68, first10: 138, last10: 38, weeks: [63, 47, 42, 41] };
const MAS = { clears: 241, rec: 218, med: 122, best: 49, others: 288, weeks: [274, 191, 133, 99, 87] };
const LIGHT = { clears: 46, med: 31, others: 62 };
// 모노레일 against the hard AI: games, wins, wins that ended on move 5 (Xogh's third turn); others' hard-AI win rate
// and the median move their wins ended on.
const MONO = { games: 43, wins: 43, at5: 38, othersPct: 52, othersMoves: 9 };
const CARD = { games: 43, wins: 22, avg: 24.7 };
const TOP = { top10: 19, top3: 7 };
// Timings read off the move records (seconds, or counts). 비나이로: 1,077 clears vs a 1,545-clear sample of others.
const BT = { decisions: 62446, notEasy: 921, line: 795, lineGap: 1.5, pair: 0.3, pairS: 0.46, sign: 0.35, signS: 0.48, count: 0.62, countS: 0.67, pairLong: 2.2, pairLongS: 6, signLong: 3, signLongS: 7.1, wrong: 0.5, wrongS: 0.8, sample: 1545 };
// 마슈: 218 clears with a record. Line pieces already forced by the lines on the board vs needing one "what if".
const MT = { first: 1.5, edgeBlack: 121, forced0: 186, p1: 0.73, p2: 1.46, ahead: 3 };
// 라이트업: 46 clears.
const LT = { first: 1.25, dots0: 131, first4: 184, bulbs: 825, probes: 29 };
const sec = (s: number, loc: Loc) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return loc === 'ko' ? (m ? `${m}분 ${r}초` : `${r}초`) : (m ? `${m}:${String(r).padStart(2, '0')}` : `${r} s`); };

// ── Crops ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Frames from strings, a row each. 비나이로: B black, W white. 마슈: B black pearl, W white pearl (lines are paths
// between cell indexes of the crop). 라이트업: # black cell, 0–4 numbered black cell, O bulb, - lit, . dark.
const LIT = '#fff1b8';
const disc = (ch: string): GridCell => (ch === 'B' ? { k: 'discB' } : ch === 'W' ? { k: 'discW' } : null);
const pearl = (ch: string): GridCell => (ch === 'B' ? { k: 'pearlB' } : ch === 'W' ? { k: 'pearlW' } : null);
const light = (ch: string): GridCell => (ch === '#' ? { k: 'wall' } : /[0-4]/.test(ch) ? { k: 'wall', t: ch } : ch === 'O' ? { k: 'bulb', fill: LIT } : ch === '-' ? { fill: LIT } : null);
const cells = (rows: string[], f: (ch: string) => GridCell) => rows.join('').split('').map(f);
const grid = (data: GridData) => ({ kind: 'grid' as const, data });
type Seg = [number, number];

// 1. 비나이로 (맵 뺏기 한 판, 1–2행): F1 at 1.4 s, then D1 at 2.0 s. The sign C1 = C2 sits in the crop.
const B1 = grid({
  rows: 2, cols: 8,
  frames: [
    { cells: cells(['....B.BB', '...W....'], disc), signs: [[2, 10, '=']] },
    { cells: cells(['....BWBB', '...W....'], disc), signs: [[2, 10, '=']] },
    { cells: cells(['...WBWBB', '...W....'], disc), signs: [[2, 10, '=']] },
  ],
});
const oneLeft = (loc: Loc) => (
  <KeyMoment locale={loc} spec={B1} before={1} after={2}
    hlBefore={{ cells: [[0, 4], [0, 5], [0, 6], [0, 7]], move: [[0, 3]] }}
    hlAfter={{ cells: [[0, 0], [0, 3]] }}
    caption={loc === 'ko'
      ? ['판의 1–2행만 잘라 보여요. 1행에 검은 돌 셋(E1, G1, H1)과 흰 돌 하나(F1, 방금 둔 첫 수). 남은 칸은 A1–D1 네 칸이에요.', 'D1에 흰 돌. 같은 이유로 A1도 흰 돌이에요(밝게 표시). Xogh님은 A1을 43초쯤에 돌아와 채웠어요.']
      : ['Rows 1–2 of the board only. Row 1 has three blacks (E1, G1, H1) and one white (F1, the first move just played). A1–D1 are left.', 'White on D1. A1 is white for the same reason (outlined); Xogh came back for it about 43 s in.']} />
);
const oneLeftDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={grid({ rows: 1, cols: 8, rowLabels: [''], frames: [{ cells: cells(['B...BWB.'], disc) }] })}
      hl={{ labels: [{ cell: [0, 2], text: 'A' }, { cell: [0, 7], text: 'B' }, { cell: [0, 3], text: 'C' }] }}
      question={ko ? '연습용 한 줄(8칸)이에요. 확실히 흰 돌인 칸은?' : 'A practice line of eight cells. Which cell is surely white?'}
      choices={ko ? [
        { label: 'A', correct: false, text: 'C', why: 'C는 아직 몰라요. 남은 검은 돌 하나는 B, C, D 가운데 어디에 가도 줄이 성립해요.' },
        { label: 'B', correct: true, text: 'H', why: '검은 돌이 이미 셋(A, E, G), 흰 돌이 하나(F)라 남은 네 칸에는 검은 하나, 흰 셋이 들어가요. 검은 돌이 H로 가면 B·C·D가 흰 셋 연속이 돼요. 그래서 H는 흰 돌이에요.' },
        { label: 'C', correct: false, text: 'D', why: 'D도 아직 몰라요. "BWWBBWBW"처럼 D가 검은 돌인 줄도, D가 흰 돌인 줄도 모두 규칙에 맞아요.' },
      ] : [
        { label: 'A', correct: false, text: 'C', why: 'Not yet: the last black can go on B, C or D and the line still works.' },
        { label: 'B', correct: true, text: 'H', why: 'Three blacks (A, E, G) and one white (F) are down, so the four empty cells take one black and three whites. A black on H would leave B, C, D as three whites in a row. So H is white.' },
        { label: 'C', correct: false, text: 'D', why: 'Not yet either: a line with a black on D ("BWWBBWBW") and one with a white on D both keep the rules.' },
      ]} />
  );
};

// 2. 마슈 opening (rows 7–10, columns B–H): D10's arm at 1.7 s, F9's arm at 2.4 s.
const M1C = cells(['....B..', '.......', 'W...B..', '..B....'], pearl);
const M1S1: Seg[] = [[9, 16], [16, 23]];
const M1S2: Seg[] = [...M1S1, [18, 19], [19, 20]];
const M1 = grid({ rows: 4, cols: 7, colLabels: ['B', 'C', 'D', 'E', 'F', 'G', 'H'], rowLabels: ['7', '8', '9', '10'], frames: [{ cells: M1C }, { cells: M1C, paths: M1S1 }, { cells: M1C, paths: M1S2 }] });
const edgeBlack = (loc: Loc) => (
  <KeyMoment locale={loc} spec={M1} before={1} after={2}
    hlBefore={{ cells: [[3, 2], [2, 2], [1, 2], [2, 4], [3, 4], [2, 3]], move: [[2, 5], [2, 6]] }}
    hlAfter={{ cells: [[3, 2], [2, 4]] }}
    caption={loc === 'ko'
      ? ['판의 왼쪽 아래(7–10행, B–H열)만 잘라 보여요. 첫 선 D10–D9–D8을 그은 직후예요. F9에도 검은 진주가 있어요.', 'F9에서 오른쪽으로 두 칸(G9, H9). 1초 뒤에는 F9의 위쪽 팔(F8, F7)도 그었어요.']
      : ['The bottom-left of the board only (rows 7–10, columns B–H), right after the first line D10–D9–D8. F9 holds a black pearl too.', 'Two cells right from F9 (G9, H9). A second later F9\'s upward arm (F8, F7) followed.']} />
);

// 3. 마슈 white pearl (rows 6–10, columns A–F): B7–B8–B9 after a 1.8 s think, then B9–B10 and C10's arm to the right.
const M2C = cells(['B...B.', '...B..', '.W....', 'W..B..', '..B...'], pearl);
const M2S0: Seg[] = [[21, 22], [22, 23], [24, 25], [9, 15], [12, 18], [14, 20], [15, 21], [18, 24], [20, 26]];
const M2S1: Seg[] = [...M2S0, [7, 13], [13, 19], [19, 25], [26, 27], [27, 28], [28, 29]];
const M2 = grid({ rows: 5, cols: 6, rowLabels: ['6', '7', '8', '9', '10'], frames: [{ cells: M2C, paths: M2S0 }, { cells: M2C, paths: M2S1 }] });
const whiteLoop = (loc: Loc) => (
  <KeyMoment locale={loc} spec={M2} before={0} after={1}
    hlBefore={{ cells: [[2, 0], [3, 0], [4, 0], [4, 1], [2, 2], [3, 2], [4, 2]], move: [[1, 1], [2, 1], [3, 1]], labels: [{ cell: [3, 1], text: '1', tone: 'ev' }, { cell: [4, 2], text: '2', tone: 'ev' }] }}
    hlAfter={{ cells: [[2, 1], [4, 2]] }}
    caption={loc === 'ko'
      ? ['판의 왼쪽 아래(6–10행, A–F열)만 잘라 보여요. 왼쪽에 A8–A10–B10의 ㄴ자 선, 오른쪽에 C10 검은 진주의 세로 팔(C8–C10). 그 사이 B8에 흰 진주가 있어요.', 'B8을 세로로(B7–B9) 지나고, B10에서 꺾어 A10으로. C10의 가로 팔은 오른쪽(D10, E10)으로 갔어요.']
      : ['The bottom-left of the board only (rows 6–10, columns A–F). On the left an L-shaped line A8–A10–B10, on the right C10\'s vertical arm (C8–C10), and between them a white pearl on B8.', 'Straight down through B8 (B7–B9), turning at B10 towards A10. C10\'s horizontal arm went right (D10, E10).']} />
);
// Drill: a 5×5 practice fragment (the same shape, mirrored, with the pocket on the right).
const MDC = cells(['B....', '.....', '...W.', '....W', '..B..'], pearl);
const MDS: Seg[] = [[14, 19], [19, 24], [23, 24], [12, 17], [17, 22], [0, 1], [1, 2], [0, 5], [5, 10]];
const whiteLoopDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={grid({ rows: 5, cols: 5, frames: [{ cells: MDC, paths: MDS }] })}
      hl={{ labels: [{ cell: [2, 2], text: 'A' }, { cell: [1, 3], text: 'B' }] }}
      question={ko ? '5×5 연습 판이에요. D3의 흰 진주는 어느 쪽으로 지나가나요? (A: 가로로 C3 쪽, B: 세로로 D2 쪽)' : 'A 5×5 practice board. Which way does the line pass the white pearl on D3? (A: across, towards C3; B: up and down, towards D2)'}
      choices={ko ? [
        { label: 'A', correct: false, text: '가로 (C3–D3–E3)', why: '가로로 지나면 D4는 왼쪽(C4)·오른쪽(E4)·위(D3)가 모두 꽉 차서 선이 못 들어가요. 그러면 D5는 왼쪽 C5와 이어져야 하고, 그 순간 C3–D3–E3–E4–E5–D5–C5–C4가 작은 고리로 닫혀요. A1의 선이 밖에 남으니 안 돼요.' },
        { label: 'B', correct: true, text: '세로 (D2–D3–D4)', why: '가로가 작은 고리를 만드니 남은 건 세로예요. 장면 3과 같은 모양이에요.' },
        { label: 'C', correct: false, text: '아직 몰라요', why: '정할 수 있어요. 가로로 이어 보면 D4가 막힌 칸이 되고, 그 끝에서 고리가 닫혀요.' },
      ] : [
        { label: 'A', correct: false, text: 'Across (C3–D3–E3)', why: 'Across, D4 is full on its left (C4), right (E4) and top (D3), so no line can enter it. Then D5 must join C5 on its left, and at that moment C3–D3–E3–E4–E5–D5–C5–C4 closes into a small loop while A1\'s lines lie outside. Not allowed.' },
        { label: 'B', correct: true, text: 'Up and down (D2–D3–D4)', why: 'Across makes a small loop, so up and down it is. The same shape as moment 3.' },
        { label: 'C', correct: false, text: 'Can\'t tell yet', why: 'You can tell: try it across, D4 becomes a dead pocket, and the loop closes at its end.' },
      ]} />
  );
};

// 4. 라이트업 (rows 8–10): A10 after an 11.4 s think, then B9, H10 and J10 within 2 s.
const L1 = grid({
  rows: 3, cols: 10, rowLabels: ['8', '9', '10'],
  frames: [
    { cells: cells(['----O----#', '...--.....', '.2.--...2.'], light) },
    { cells: cells(['----O----#', '-O--------', 'O2-----O2O'], light) },
  ],
});
const twoTwos = (loc: Loc) => (
  <KeyMoment locale={loc} spec={L1} before={0} after={1}
    hlBefore={{ cells: [[2, 1], [2, 8], [1, 1], [2, 2], [1, 8], [2, 7]], move: [[2, 0]] }}
    hlAfter={{ cells: [[2, 0], [2, 8]] }}
    caption={loc === 'ko'
      ? ['판의 맨 아래 세 줄(8–10행)만 잘라 보여요. 노란 칸은 이미 밝혀진 칸이에요. 10행의 B10과 I10에 2가 있고, 9행은 거의 다 어두워요.', 'A10에 전구. 이어서 2초 안에 B9, H10, J10에 전구를 놓아 두 줄이 다 밝아졌어요.']
      : ['The bottom three rows of the board only (rows 8–10). Yellow cells are already lit. There are 2s on B10 and I10, and row 9 is almost all dark.', 'A bulb on A10. Within 2 s came bulbs on B9, H10 and J10, and both rows were lit.']} />
);
const twoTwosDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={0}
      spec={grid({ rows: 2, cols: 7, frames: [{ cells: cells(['.2...2.', '.......'], light) }] })}
      hl={{ labels: [{ cell: [0, 2], text: 'A' }, { cell: [0, 6], text: 'B' }, { cell: [1, 1], text: 'C' }] }}
      question={ko ? '2×7 연습 판이에요. 확실히 전구가 들어가는 칸은?' : 'A 2×7 practice board. Which cell surely holds a bulb?'}
      choices={ko ? [
        { label: 'A', correct: false, text: 'C1', why: 'C1은 아직 몰라요. B1의 2는 A1과 함께 C1이나 B2 가운데 하나를 쓰면 되고, 둘 다 답이 될 수 있어요.' },
        { label: 'B', correct: true, text: 'G1', why: 'G1을 비우면 F1의 2는 E1과 F2가 모두 전구여야 해요. F2는 2행 전체를, E1은 왼쪽의 D1·C1을 밝혀요. 그러면 B1의 2에 남는 칸은 A1 하나라 2를 못 채워요. 그래서 G1은 전구예요.' },
        { label: 'C', correct: false, text: 'B2', why: 'B2도 아직 몰라요. 2행은 전구 하나로 다 밝아지는데, 그 전구가 B2일 수도 F2일 수도 있어요.' },
      ] : [
        { label: 'A', correct: false, text: 'C1', why: 'Not yet: the 2 on B1 needs A1 plus either C1 or B2, and both can be the answer.' },
        { label: 'B', correct: true, text: 'G1', why: 'Leave G1 empty and the 2 on F1 needs bulbs on both E1 and F2. F2 lights all of row 2 and E1 lights D1 and C1 to its left. The 2 on B1 is left with A1 only and can\'t reach 2. So G1 holds a bulb.' },
        { label: 'C', correct: false, text: 'B2', why: 'Not yet either: one bulb lights all of row 2, and it can be on B2 or on F2.' },
      ]} />
  );
};

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  return {
    meta: {
      title: ko ? 'Xogh님의 비나이로·마슈·라이트업 공략법 — 남은 한 개, 벽 쪽 검은 진주, 작은 고리, 숫자 둘의 줄다리기: 결정적 장면 4개 | 고수들의 비법' : "Xogh's Binairo, Masyu & Light Up playbook: the last one left, black pearls by the wall, small loops, two numbers on one row: four key moments | Masters' secrets",
      description: ko
        ? `비나이로·마슈 1위, 순위표 ${TOP.top10}곳 10위 안의 Xogh님. 실제 판에서 고른 결정적 장면 4개(비나이로의 "남은 한 개", 마슈의 벽 쪽 검은 진주와 작은 고리, 라이트업의 2 두 개)를 판 그림과 풀이 규칙으로 짚고, 연습 판 3개를 붙였어요.`
        : `Xogh is #1 in Binairo and Masyu and top 10 on ${TOP.top10} rankings. Four key moments from real boards (Binairo's "last one left", Masyu's black pearl by the wall and the small loop, Light Up's two 2s), with the board, the rule that forces each move and three practice boards.`,
      keywords: ko ? ['비나이로 공략', '마슈 공략', '라이트업 공략', '모노레일 공략', '비나이로 잘하는 법', 'Xogh', '고수들의 비법'] : ['Binairo strategy', 'Masyu strategy', 'Light Up tips', 'Akari strategy', 'PUZZLTHINK'],
    },
    title: ko ? 'Xogh님의 비나이로·마슈·라이트업 공략법' : "Xogh's Binairo, Masyu & Light Up playbook",
    lead: ko ? '쉬운 모양은 보자마자 두고, 막히면 "반대로 두면 어디가 깨지나"를 봐요.' : 'Easy shapes go down on sight; when stuck, ask "if it were the other way, what breaks?"',
    intro: ko ? [
      `Xogh님은 **비나이로 1위, 마슈 1위**, 모노레일과 라이트업 2위예요. 10위 안에 든 순위표가 ${TOP.top10}개, 그중 3위 안이 ${TOP.top3}개예요. 비나이로만 ${BIN.clears.toLocaleString('en-US')}판을 풀었어요.`,
      `수 기록을 규칙별로 다시 풀어 보면, Xogh님이 맞게 둔 비나이로 칸 ${BT.decisions.toLocaleString('en-US')}개는 **모두 그 순간 판에서 이미 정해진 칸**이었어요. 찍어서 맞힌 칸은 하나도 없어요. 이 글은 비나이로·마슈·라이트업의 실제 판에서 고른 **결정적 장면 네 개**로, 그 수가 왜 정답인지와 무엇을 보고 정했는지를 짚어요.`,
    ] : [
      `Xogh is **#1 in Binairo and #1 in Masyu**, #2 in Monorail and Light Up, and top 10 on ${TOP.top10} rankings (${TOP.top3} of them top 3). In Binairo alone they have ${BIN.clears.toLocaleString('en-US')} clears.`,
      `Re-solve the move records rule by rule and every one of Xogh's ${BT.decisions.toLocaleString('en-US')} correct Binairo cells was **already settled on the board at that moment**: not a single lucky guess. This post walks through **four key moments** from real Binairo, Masyu and Light Up boards: why each move was right and what it was read from.`,
    ],
    summary: ko ? `비나이로·마슈 1위, ${TOP.top10}개 순위표 10위 안. 결정적 장면 4개와 연습 판 3개, 그리고 빠른 이유.` : `#1 in Binairo and Masyu, top 10 on ${TOP.top10} rankings: four key moments, three practice boards and where the speed comes from.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '비나이로 클리어 (중앙값)' : 'Binairo clear (median)', me: sec(BIN.med, loc), all: sec(BIN.others, loc) },
            { label: ko ? '마슈 클리어 (중앙값)' : 'Masyu clear (median)', me: sec(MAS.med, loc), all: sec(MAS.others, loc) },
            { label: ko ? '라이트업 클리어 (중앙값)' : 'Light Up clear (median)', me: sec(LIGHT.med, loc), all: sec(LIGHT.others, loc) },
            { label: ko ? '모노레일 어려움 AI 승률' : 'Monorail win rate vs the hard AI', me: `${Math.round((100 * MONO.wins) / MONO.games)}%`, all: `${MONO.othersPct}%` },
          ], ko ? ['Xogh님', '다른 플레이어'] : ['Xogh', 'others']) },
          { type: 'p', text: ko ? `모노레일은 어려움 AI와 ${MONO.games}판을 둬서 **한 판도 지지 않았어요**. 카드장기도 어려움 AI 상대로 ${CARD.games}판 ${CARD.wins}승(평균 승률 ${CARD.avg}%)이에요.` : `In Monorail they played the hard AI ${MONO.games} times and **never lost**. In Card Janggi it is ${CARD.wins} wins in ${CARD.games} against the hard AI (average ${CARD.avg}%).` },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-one-left', title: '비나이로: 남은 한 개는 빈칸 셋을 끊는 자리에', lead: '판을 열고 2초. 두 번째 수가 쉬운 네 규칙으로는 안 나오는 칸이었어요.',
        situation: [
          '맵 뺏기 판 하나의 시작이에요. 첫 수는 1.4초에 F1(흰 돌)이었어요. 오른쪽의 G1·H1이 검은 돌 둘이라, 그 옆은 흰 돌이에요. 여기까지는 "둘 옆 막기"예요.',
          '0.4초 뒤 두 번째 수가 D1(흰 돌)이었어요. D1 둘레에는 같은 색 둘도, = / × 표시도 없고, 줄의 반이 찬 색도 없어요. 쉬운 규칙으로는 안 나오는 칸이에요.',
        ],
        figure: oneLeft('ko'),
        caption: '"둔 뒤"를 누르면 수가 놓인 판이 보여요.',
        why: [
          '8칸 줄에는 검은 돌 넷, 흰 돌 넷이 들어가요. 1행에는 이미 검은 셋, 흰 하나가 있으니 A1–D1 네 칸에는 **검은 하나, 흰 셋**이 들어가요.',
          '검은 돌 하나가 D1에 가면 A1·B1·C1이 흰 셋 연속이 돼요. A1에 가도 B1·C1·D1이 흰 셋이에요.',
          '그래서 검은 돌은 B1이나 C1, 양 끝 A1과 D1은 흰 돌이에요. 남은 한 개는 빈칸 셋이 이어지지 않게 끊는 자리에만 갈 수 있어요.',
        ],
        engine: '사이트 풀이기의 기본 규칙(둘 옆 막기, 사이 메우기, 반반 세기, = / ×)을 한 번 돌려서는 D1이 안 나와요. 풀이기로는 "D1에 검은 돌을 놓아 보면 판 어딘가가 막힌다"는 한 단계 가정으로 정해지고, 1행 하나만 놓고 가능한 배치를 다 세어 봐도 D1은 흰 돌뿐이에요. 사람에게는 줄 하나를 세는 쪽이 빨라요.',
        pattern: { see: '한 줄에 한 색이 하나만 남았고 빈칸이 셋 넘게 이어짐', act: '그 하나를 놓을 수 있는 자리는 빈칸을 끊는 곳뿐. 양 끝은 반대 색' },
        note: `기록으로 보면 Xogh님은 이 규칙을 알고 있지만, 늘 이렇게 빠르지는 않아요. ${BIN.rec.toLocaleString('en-US')}판에서 줄 하나만 따져야 나오는 칸은 ${BT.line}개였고, 그 앞에서는 가운데값 ${BT.lineGap}초를 썼어요. 이 판에서도 같은 이유로 정해진 A1은 43초쯤에야 채웠어요. 한 칸을 찾으면 양 끝을 같이 보는 게 좋아요.`,
        drill: oneLeftDrill('ko'),
      } : {
        id: 'moment-one-left', title: 'Binairo: the last one goes where it breaks up three blanks', lead: 'Two seconds in, the second move was a cell none of the four easy rules gives.',
        situation: [
          'The start of a map-takeover board. The first move came at 1.4 s: white on F1, beside the two blacks on G1 and H1. That is "block beside a pair".',
          '0.4 s later came white on D1. Around D1 there is no pair, no = / × sign, and no colour already at half in its row or column. No easy rule gives it.',
        ],
        figure: oneLeft('en'),
        caption: 'Press "After" to see the move played.',
        why: [
          'An eight-cell line holds four blacks and four whites. Row 1 already has three blacks and one white, so A1–D1 take **one black and three whites**.',
          'A black on D1 leaves A1, B1, C1 as three whites in a row. A black on A1 leaves B1, C1, D1 the same way.',
          'So the black goes on B1 or C1, and both ends, A1 and D1, are white. The last one can only go where it breaks up the run of blanks.',
        ],
        engine: 'One pass of the site solver\'s basic rules (block a pair, fill a gap, count to half, = / ×) does not give D1. The solver settles it with a one-step "what if": put black on D1 and something on the board jams. Count every arrangement of row 1 alone and D1 is white in all of them too. For a person, counting one line is faster.',
        pattern: { see: 'One colour has just one left in a line, and three or more blanks in a row', act: 'It can only go where it breaks the blanks; both ends get the other colour' },
        note: `Going by the record, Xogh knows this rule but isn't always this quick with it. Over ${BIN.rec.toLocaleString('en-US')} boards, ${BT.line} cells needed one line counted out like this, and they took a median ${BT.lineGap} s before each. On this board A1, settled by the same reasoning, waited until about 43 s. Once you find one end, look at the other.`,
        drill: oneLeftDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-edge-black', title: '마슈: 벽 쪽 검은 진주부터, 그 선이 옆 진주의 길을 막아요', lead: '첫 선 1.7초, 둘째 선 2.4초. 둘째 선은 첫 선이 있어야 보이는 수였어요.',
        situation: [
          `10×10 마슈 판의 시작이에요(이 판은 ${sec(51, 'ko')}에 끝났어요). Xogh님은 1.7초에 맨 아랫줄 D10의 검은 진주에서 위로 두 칸(D9, D8)을 그었어요.`,
          '0.7초 뒤 손이 바로 옆 F9의 검은 진주로 갔어요. F9는 아랫줄 바로 위에 있어요.',
        ],
        figure: edgeBlack('ko'),
        caption: '"두기 전"은 첫 선을 그은 직후예요.',
        why: [
          '검은 진주에서는 선이 꺾이고, 꺾인 양쪽으로 두 칸씩 곧게 가야 해요. D10은 맨 아랫줄이라 아래로 못 가니 위로 두 칸(D10–D9–D8)이 정해져요.',
          'F9에서 아래로 가면 F10 한 칸 뒤 판이 끝나서 두 칸을 못 가요. 그래서 세로 팔은 위(F8, F7)예요.',
          '가로 팔이 왼쪽이면 E9를 지나 D9까지 곧게 가야 해요. 그런데 D9는 방금 그은 세로선이 곧게 지나가는 칸이라 이미 선이 둘이에요. 그래서 오른쪽(G9, H9)이에요.',
        ],
        engine: '두 선 모두 빈 판에서 풀이기의 기본 규칙만으로 정해지는 선이에요(가정 없이). 둘째 선은 첫 선 덕분에 바로 보여요. D10의 세로선이 있으면 F9를 왼쪽으로 보내는 순간 D9에 선이 셋이 되어 바로 깨져요(풀이기 판정: 갈림길).',
        pattern: { see: '판 끝(또는 그 바로 안쪽)의 검은 진주', act: '벽 반대쪽으로 두 칸 긋고, 그 선이 지나는 칸을 옆 진주가 쓸 수 있는지 바로 봐요' },
        note: `기록으로 보면 이렇게 시작하는 게 Xogh님의 습관이에요. 기록이 있는 마슈 ${MAS.rec}판 가운데 ${MT.edgeBlack}판이 판 바깥 줄의 검은 진주를 지나는 선으로 시작했고, ${MT.forced0}판은 첫 선이 빈 판에서 이미 정해진 선이었어요.`,
      } : {
        id: 'moment-edge-black', title: 'Masyu: black pearls by the wall first, and their lines block the next pearl', lead: 'First line at 1.7 s, second at 2.4 s. The second only shows once the first is down.',
        situation: [
          `The start of a 10×10 Masyu board (finished in ${sec(51, 'en')}). At 1.7 s Xogh drew two cells up (D9, D8) from the black pearl on D10, in the bottom row.`,
          '0.7 s later the hand moved to the black pearl next door on F9, one row above the bottom.',
        ],
        figure: edgeBlack('en'),
        caption: '"Before" is right after the first line.',
        why: [
          'At a black pearl the line turns and runs straight for two cells on both sides. D10 is in the bottom row and can\'t go down, so two cells up (D10–D9–D8) is settled.',
          'Going down from F9 gives one cell (F10) before the edge, not two. So the vertical arm goes up (F8, F7).',
          'A horizontal arm to the left would run straight through E9 to D9. But the new vertical line already runs straight through D9, which has two lines. So the arm goes right (G9, H9).',
        ],
        engine: 'Both lines follow from the solver\'s basic rules on an empty board, no assumption needed. The second shows at once thanks to the first: with D10\'s vertical line down, sending F9 left gives D9 three lines and breaks immediately (the solver\'s verdict: a branch).',
        pattern: { see: 'A black pearl on the edge (or one row in)', act: 'Draw two cells away from the wall, then check at once whether the cells that line uses are needed by the next pearl' },
        note: `Going by the record, this is how Xogh opens. Of ${MAS.rec} Masyu clears with a record, ${MT.edgeBlack} began with a line through a black pearl on the outer ring, and on ${MT.forced0} the first line was one already forced on the empty board.`,
      }),
      momentSection(loc, 3, ko ? {
        id: 'moment-small-loop', title: '마슈: 흰 진주로 이으면 고리가 닫히는지 먼저 봐요', lead: '두 선 끝이 흰 진주 하나를 사이에 두고 마주 봐요. 가로로 이으면 판보다 작은 고리가 생겨요.',
        situation: [
          '다른 마슈 판, 시작 11초쯤이에요. 왼쪽 아래에 선이 몇 줄 그어져 있어요. A8–A9–A10–B10(A9의 흰 진주를 곧게 지나 B10으로 꺾임)과 C10 검은 진주의 세로 팔 C10–C9–C8이에요.',
          '그 사이 B8에 흰 진주가 있어요. Xogh님은 1.8초를 본 뒤 B8을 세로로 그었어요.',
        ],
        figure: whiteLoop('ko'),
        caption: '①은 B9, ②는 C10이에요. "둔 뒤"에는 이어서 그은 다섯 조각까지 보여요.',
        why: [
          '흰 진주는 선이 곧게 지나가요. B8은 가로(A8–B8–C8)나 세로(B7–B8–B9) 둘 중 하나예요.',
          '가로라고 해 봐요. ① B9는 왼쪽 A9, 오른쪽 C9가 이미 선 둘로 찼고, 위 B8도 가로선이 지나가요. 들어올 길이 B10 하나뿐이라 B9에는 선이 못 와요.',
          '그러면 B10은 오른쪽 ② C10으로 가야 하고, C10의 가로 팔은 왼쪽이 돼요. 그 순간 A8–B8–C8–C9–C10–B10–A10–A9가 작은 고리로 닫혀요. 판에는 이 고리 밖의 선(D7–D9 등)도 있으니 안 돼요.',
          '그래서 세로예요. 실제로 B9–B10을 잇고, C10의 가로 팔은 오른쪽으로 보냈어요.',
        ],
        engine: '그 순간 판의 선 13조각으로 풀이기의 기본 규칙을 끝까지 돌려도 B8의 방향은 안 정해져요. "가로로 놓아 본다 → 작은 고리"라는 한 단계 가정으로 정해져요(풀이기 판정: 고리). 찍은 수가 아니에요.',
        pattern: { see: '두 선 끝이 진주 하나를 사이에 두고 마주 봄', act: '그 진주로 이으면 고리가 닫히는지 먼저 세어 봐요. 닫히면 반대 방향' },
        note: `기록으로 보면 이런 "가정 한 번" 칸에서 Xogh님은 가운데값 ${MT.p2}초를 써요. 판의 선만 보고 이미 정해진 선은 ${MT.p1}초예요. 오래 생각하는 곳이 정해져 있는 셈이에요.`,
        drill: whiteLoopDrill('ko'),
      } : {
        id: 'moment-small-loop', title: 'Masyu: before joining through a white pearl, check whether a loop closes', lead: 'Two line ends face each other across a white pearl. Joined across, they make a loop smaller than the board.',
        situation: [
          'Another Masyu board, about 11 s in. A few lines are down at the bottom left: A8–A9–A10–B10 (straight through the white pearl on A9, turning at B10) and C10\'s vertical arm C10–C9–C8.',
          'Between them sits a white pearl on B8. Xogh looked for 1.8 s, then drew B8 up and down.',
        ],
        figure: whiteLoop('en'),
        caption: '① is B9, ② is C10. "After" shows the next five pieces too.',
        why: [
          'A line goes straight through a white pearl, so B8 is either across (A8–B8–C8) or up and down (B7–B8–B9).',
          'Say it goes across. Then ① B9 has full cells on the left (A9) and right (C9), and B8 above is taken by the line across. The only way in is from B10, so no line can reach B9.',
          'Then B10 has to go right to ② C10, and C10\'s horizontal arm goes left. At that moment A8–B8–C8–C9–C10–B10–A10–A9 closes into a small loop, while other lines (D7–D9 and more) lie outside it. Not allowed.',
          'So up and down. Xogh joined B9–B10 next and sent C10\'s horizontal arm to the right.',
        ],
        engine: 'Running the solver\'s basic rules to the end with the 13 line pieces on the board does not settle B8. A one-step "what if" does: put it across and a small loop closes (the solver\'s verdict: loop). Not a guess.',
        pattern: { see: 'Two line ends facing each other across a pearl', act: 'Before joining them through it, check whether that closes a loop; if it does, go the other way' },
        note: `Going by the record, Xogh spends a median ${MT.p2} s on such "one what-if" pieces, against ${MT.p1} s for pieces the lines on the board already force. The long thinks go to known places.`,
        drill: whiteLoopDrill('en'),
      }),
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 보자마자 두는 모양, 오래 생각하는 곳' : 'Why it\'s fast: shapes played on sight, and where the long thinks go',
        blocks: [
          { type: 'p', text: ko ? '수와 수 사이의 시간을, 그 수를 정한 규칙별로 나눠 보면 어디서 빠른지 보여요.' : 'Split the time between moves by the rule that settled each move, and it shows where the speed is.' },
          { type: 'list', ordered: true, items: ko ? [
            `**비나이로의 쉬운 모양은 보자마자.** "둘 옆 막기"는 수 사이 ${BT.pair}초(다른 플레이어 ${BT.pairS}초), "= / × 표시"는 ${BT.sign}초(${BT.signS}초)예요. 2초 넘게 멈춘 비율도 ${BT.pairLong}%(${BT.pairLongS}%), ${BT.signLong}%(${BT.signLongS}%)로 절반이 안 돼요.`,
            `**세는 속도는 비슷해요.** "반반 세기"는 ${BT.count}초로 다른 플레이어(${BT.countS}초)와 거의 같아요. 기록으로 보면 차이는 세는 데서가 아니라, 모양을 알아보는 데서 나는 것 같아요.`,
            `**오래 생각하는 곳은 줄 하나를 따지는 칸이에요.** 비나이로 ${BT.decisions.toLocaleString('en-US')}번의 결정 가운데 쉬운 네 규칙으로 바로 안 나오는 칸은 ${BT.notEasy}개(1.5%)뿐이고, 그중 ${BT.line}개가 장면 1처럼 줄 하나만 세면 나오는 칸이에요. 그 앞에서는 가운데값 ${BT.lineGap}초를 써요.`,
            `**찍지 않아요.** 맞게 둔 칸은 모두 그 순간 판에서 정해진 칸이었어요. 틀리게 둔 칸은 한 판에 ${BT.wrong}개꼴(다른 플레이어 ${BT.wrongS}개)이에요.`,
            `**마슈는 첫 선 ${MT.first}초, 벽 쪽 검은 진주에서.** 판의 선만 보고 이미 정해진 선은 ${MT.p1}초, 가정 한 번이 필요한 선은 ${MT.p2}초에 그어요(장면 2·3). 아직 정해지지 않은 선을 앞서 그은 건 선 조각의 ${MT.ahead}%예요.`,
            `**라이트업은 0 옆에 점부터.** 첫 수는 ${LT.first}초, 첫 네 수의 71%(${LT.first4}개 중 ${LT.dots0}개)가 0 옆 칸에 찍은 "전구 없음" 점이에요. 전구 ${LT.bulbs}개 가운데 가정이 필요한 칸은 ${LT.probes}개뿐인데, 판의 긴 멈춤은 거기서 나와요(장면 4).`,
          ] : [
            `**Binairo's easy shapes, on sight.** "Block beside a pair" comes ${BT.pair} s after the previous move (others ${BT.pairS} s), "= / × signs" ${BT.sign} s (${BT.signS} s). Pauses over 2 s before them: ${BT.pairLong}% (${BT.pairLongS}%) and ${BT.signLong}% (${BT.signLongS}%), under half.`,
            `**Counting is about as fast as anyone's.** "Count to half" takes ${BT.count} s, close to others' ${BT.countS} s. Going by the record, the gap comes from recognising shapes, not from counting.`,
            `**The long thinks go to one-line cells.** Of ${BT.decisions.toLocaleString('en-US')} Binairo decisions, only ${BT.notEasy} (1.5%) didn't follow from the four easy rules, and ${BT.line} of those come from counting one line, as in moment 1. Those take a median ${BT.lineGap} s.`,
            `**No guessing.** Every correct cell was settled on the board at that moment. Wrong cells: about ${BT.wrong} per board (others ${BT.wrongS}).`,
            `**Masyu: first line at ${MT.first} s, from a black pearl by the wall.** Pieces the lines on the board already force come at ${MT.p1} s; pieces needing one what-if at ${MT.p2} s (moments 2 and 3). Only ${MT.ahead}% of line pieces were drawn before they were forced.`,
            `**Light Up: dots beside the 0s first.** The first move comes at ${LT.first} s, and 71% of the first four moves (${LT.dots0} of ${LT.first4}) are "no bulb" dots beside a 0. Of ${LT.bulbs} bulbs only ${LT.probes} needed a what-if, and that is where the long pauses are (moment 4).`,
          ] },
        ],
      },
      momentSection(loc, 4, ko ? {
        id: 'moment-two-twos', title: '라이트업: 한 줄을 나눠 쓰는 2 두 개', lead: '이 판에서 가장 길게 멈춘 11.4초. 끝난 뒤 네 전구가 2초 만에 이어졌어요.',
        situation: [
          '10×10 라이트업 판, 29.6초째예요. 끝나기 3초쯤 전이에요. 위쪽은 거의 다 밝혔고, 맨 아래 두 줄이 남았어요. 10행의 B10과 I10에 2가 있어요.',
          'Xogh님은 여기서 11.4초를 멈췄어요. 이 판에서 두 번째로 긴 멈춤은 2.7초였어요. 그다음 A10에 전구를 놓았어요.',
        ],
        figure: twoTwos('ko'),
        caption: '"둔 뒤"는 이어서 놓은 세 전구까지 보여 줘요.',
        why: [
          'B10의 2는 이웃이 A10, C10, B9 셋뿐이에요(아래는 판 끝). 셋 중 둘에 전구가 들어가요.',
          'A10을 비워 둔다고 해 봐요. 그러면 B9와 C10이 모두 전구여야 해요.',
          'B9 전구는 9행 전체를 밝혀요(9행에는 검은 칸이 없어요). C10 전구는 10행을 오른쪽으로 H10까지 밝혀요.',
          '그러면 I10의 2는 이웃 H10과 I9가 이미 밝혀져서 전구를 못 놓고, J10 하나만 남아요. 2를 못 채워요. 그래서 A10은 전구예요.',
        ],
        engine: '사이트의 라이트업 풀이기(solveSteps)와 같은 기본 규칙(밝혀진 칸, 다 찬 숫자, 필요한 칸 모두, 하나만 남은 칸)으로는 그 순간 정해지지 않아요. "A10을 비워 본다"는 가정 한 번이 I10의 2를 깨뜨려서 정해져요. 10×10 판은 이런 가정이 많아야 두 번 필요하게 만들어져요.',
        pattern: { see: '같은 줄(또는 같은 칸)을 함께 밝히는 숫자 둘', act: '한쪽을 채우는 방법이 다른 쪽의 빈칸을 밝혀 버리는지 따라가 봐요' },
        note: `기록으로 보면 Xogh님의 라이트업 ${LIGHT.clears}판에서 전구 ${LT.bulbs}개 가운데 이런 가정이 필요한 칸은 ${LT.probes}개였어요. 막히면 숫자 하나를 붙들기보다, 숫자 둘이 같이 쓰는 줄을 찾는 게 빠른 것 같아요.`,
        drill: twoTwosDrill('ko'),
      } : {
        id: 'moment-two-twos', title: 'Light Up: two 2s sharing one row', lead: 'The longest pause on this board, 11.4 s. After it, four bulbs in 2 s.',
        situation: [
          'A 10×10 Light Up board, 29.6 s in, about 3 s before it ended. The top is nearly all lit; the bottom two rows are left, with 2s on B10 and I10.',
          'Xogh stopped here for 11.4 s; the second-longest pause on the board was 2.7 s. Then came a bulb on A10.',
        ],
        figure: twoTwos('en'),
        caption: '"After" shows the next three bulbs as well.',
        why: [
          'The 2 on B10 has only three neighbours: A10, C10 and B9 (below is the edge). Two of the three hold bulbs.',
          'Say A10 stays empty. Then B9 and C10 both need bulbs.',
          'A bulb on B9 lights the whole of row 9 (it has no black cell). A bulb on C10 lights row 10 to the right up to H10.',
          'Then the 2 on I10 can\'t use H10 or I9, both lit, and only J10 is left. It can\'t reach 2. So A10 holds a bulb.',
        ],
        engine: 'The basic rules of the site\'s Light Up solver (solveSteps: lit cells, full numbers, numbers needing every free cell, the only cell left) don\'t settle it at that moment. One "what if" does: leave A10 empty and the 2 on I10 breaks. 10×10 boards are built to need at most two such steps.',
        pattern: { see: 'Two numbers lighting the same row (or the same cells)', act: 'Follow how filling one would light up the cells the other needs' },
        note: `Going by the record, of ${LT.bulbs} bulbs over Xogh's ${LIGHT.clears} Light Up clears, ${LT.probes} needed a step like this. When stuck, finding a row two numbers share seems faster than staring at one number.`,
        drill: twoTwosDrill('en'),
      }),
      {
        id: 'monorail',
        title: ko ? `모노레일: 어려움 AI ${MONO.games}전 전승, 대부분 세 번째 차례에` : `Monorail: ${MONO.games}–0 against the hard AI, mostly on the third turn`,
        blocks: [
          { type: 'p', text: ko ? '모노레일은 판 기록(어느 칸에 어떤 레일을 놓았는지)이 남지 않아서 결정적 장면을 고를 수 없었어요. 결과 기록으로 보이는 것만 적어요.' : 'Monorail keeps no board record (which rail went where), so no key moment could be picked. Here is only what the results show.' },
          { type: 'p', text: ko ? `어려움 AI와 둔 ${MONO.games}판을 모두 고리를 완성해서 이겼어요. 그중 ${MONO.at5}판은 전체 5수째, 곧 Xogh님의 세 번째 차례에 끝났어요. 어려움 AI를 이긴 다른 플레이어의 판은 가운데값 ${MONO.othersMoves}수째에 끝나요. 기록으로 보면 AI가 판을 키우기 전에 작은 고리로 빨리 닫는 쪽을 노리는 것 같아요. 수 읽기는 모노레일 공략에 정리돼 있어요.` : `All ${MONO.games} games against the hard AI were won by completing the loop, and ${MONO.at5} of them ended on move 5 overall, Xogh's third turn. Other players' wins against the hard AI end on move ${MONO.othersMoves} (median). Going by the record, they aim to close a small loop before the AI can grow the layout. The Monorail guide covers reading the moves.` },
        ],
      },
      {
        id: 'growth',
        title: ko ? '많이 풀며 빨라지기' : 'Faster with volume',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? 'Xogh님의 마슈 주별 클리어 시간 (중앙값, 초)' : "Xogh's Masyu clear time by week (median, seconds)", MAS.weeks) },
          { type: 'p', text: ko ? `마슈는 주별 중앙값이 ${MAS.weeks.map((w) => sec(w, 'ko')).join(' → ')}로 매주 줄었어요. 비나이로는 처음 10판 중앙값 ${sec(BIN.first10, 'ko')}에서 마지막 10판 **${sec(BIN.last10, 'ko')}**가 됐고, 가장 빠른 판은 ${sec(BIN.best, 'ko')}예요.` : `Masyu's weekly median fell every week: ${MAS.weeks.map((w) => sec(w, 'en')).join(' → ')}. Binairo went from a ${sec(BIN.first10, 'en')} median over the first ten clears to **${sec(BIN.last10, 'en')}** over the last ten; the best is ${sec(BIN.best, 'en')}.` },
        ],
      },
      closing(loc, {
        slug: 'ranker-xogh',
        key: ko ? '쉬운 모양은 보자마자, 막히면 "반대로 두면 어디가 깨지나".' : 'Easy shapes on sight; when stuck, "if it were the other way, what breaks?"',
        why: ko ? `네 장면 모두 반대 경우를 하나 따라가 보면 바로 깨지는 자리였어요. 흰 셋 연속, 선이 셋인 칸, 작은 고리, 못 채우는 2. Xogh님이 맞게 둔 비나이로 칸 ${BT.decisions.toLocaleString('en-US')}개 가운데 찍은 칸은 하나도 없어요.` : `In all four moments, following the other case one step broke something at once: three whites in a row, a cell with three lines, a small loop, a 2 that can't be filled. Of Xogh's ${BT.decisions.toLocaleString('en-US')} correct Binairo cells, not one was a guess.`,
        games: [
          { href: '/binairo', label: ko ? '비나이로 하러 가기' : 'Play Binairo' },
          { href: '/masyu', label: ko ? '마슈 하러 가기' : 'Play Masyu' },
          { href: '/binairo/guide', label: ko ? '비나이로 공략' : 'Binairo guide' },
          { href: '/masyu/guide', label: ko ? '마슈 공략' : 'Masyu guide' },
        ],
        related: ['ranker-hamster29', 'ranker-geobuktokki'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `Xogh님의 비나이로 클리어 ${BIN.clears.toLocaleString('en-US')}판(수 기록이 있는 판 ${BIN.rec.toLocaleString('en-US')}판), 마슈 ${MAS.clears}판(기록 ${MAS.rec}판), 라이트업 ${LIGHT.clears}판의 수 순서와 시간, 모노레일·카드장기 AI 대국의 결과 기록.`,
      `비교: 다른 플레이어들의 같은 게임 클리어와 대국(비나이로 수 시간 비교는 ${BT.sample.toLocaleString('en-US')}판 표본).`,
      '규칙 판정: 각 수를 그 순간의 판에서 사이트의 풀이 규칙(src/lib의 binairo.ts, masyu.ts, lightup.ts)으로 다시 풀어, 쉬운 규칙으로 정해지는지, 줄 하나로 정해지는지, 한 단계 가정이 필요한지 셌어요.',
      '그림은 지금도 쓰이는 맵 판의 일부만 잘라 보여 줘요. 연습 문제는 이 글을 위해 만든 작은 판이에요.',
    ] : [
      `Move order and timing of Xogh's ${BIN.clears.toLocaleString('en-US')} Binairo clears (${BIN.rec.toLocaleString('en-US')} with move records), ${MAS.clears} Masyu clears (${MAS.rec} with records) and ${LIGHT.clears} Light Up clears; Monorail and Card Janggi AI results.`,
      `Comparison: other players' clears and games of the same titles (Binairo move timing: a ${BT.sample.toLocaleString('en-US')}-clear sample).`,
      'Rule check: every move re-solved on the board as it stood, with the site\'s own rules (binairo.ts, masyu.ts, lightup.ts in src/lib): settled by an easy rule, by one line, or only by a one-step what-if.',
      'Figures show only part of maps still in play. The practice boards were made for this post.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-xogh',
  category: 'players',
  games: ['binairo', 'masyu', 'lightup', 'monorail'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
