import InlineSteps from '@/components/ui/InlineSteps';
import { CELLS, CENTER, N_CELLS, NEIGHBOURS, cellAt, type TsoSeat } from '@/lib/threeStoryOmok';
import TsoBoard, { type TsoBoardView } from './TsoBoard';

const at = cellAt;
function stacks(cells: [number, number, TsoSeat[]][]): TsoSeat[][] {
  const s: TsoSeat[][] = Array.from({ length: N_CELLS }, () => []);
  for (const [q, r, st] of cells) s[at(q, r)] = st;
  return s;
}
const around = (q: number, r: number, k = 2) => {
  const out: number[] = [];
  for (let dq = -k; dq <= k; dq++) for (let dr = -k; dr <= k; dr++) { const c = at(q + dq, r + dr); if (c >= 0 && Math.abs(dq + dr) <= k) out.push(c); }
  return out;
};

function Mini({ view, crop }: { view: TsoBoardView; crop: number[] }) {
  return <div className="w-[230px]"><TsoBoard view={view} crop={crop} /></div>;
}

const TEXT = {
  ko: [
    ['판과 돌', '삼각형 격자의 91칸 위에서 둬요. 칸마다 이웃이 여섯이고, 돌은 각자 25개예요.'],
    ['기본 배치 1-2-2-1', '선 1 → 후 2 → 선 2 → 후 1개를 놓아요. 정중앙과 내 돌 옆(✕)에는 못 놓지만, 상대 돌 옆은 괜찮아요.'],
    ['놓기 또는 옮기기', '그다음 차례마다 빈칸에 돌을 놓거나, 맨 위가 내 돌인 더미에서 그 돌을 이웃 칸으로 옮겨요. 돌이 있는 칸이면 그 위에 쌓여요.'],
    ['높이 규칙', '최대 3층. 지금 선 더미보다 높은 더미로는 못 가요. 1층 돌은 2층 더미에 못 오르고, 2층 돌은 2층 더미에 올라 3층이 돼요.'],
    ['위에서 본 정확히 5목', '맨 위 돌 색만 줄에 들어가요. 정확히 다섯이면 승리, 여섯 이상은 무효. 상대 돌을 덮으면 그 줄이 끊겨요.'],
    ['3층 승리', '3층에 내 돌 5개, 또는 이웃으로 이어진 3층 셋(일자·꺾인 모양·삼각형 모두)을 만들어도 이겨요. 3판 2선승!'],
  ],
  en: [
    ['Board and stones', 'Play on the 91 cells of a triangular grid: six neighbours each, 25 stones a player.'],
    ['Opening 1-2-2-1', 'First 1 → second 2 → first 2 → second 1. Never the centre or next to your own stones (✕); next to theirs is fine.'],
    ['Place or move', 'Then each turn place a stone on an empty cell, or move your top stone to a neighbouring cell, stacking it on whatever is there.'],
    ['Height rule', 'Three levels at most, and never onto a stack taller than yours: a level-1 stone cannot climb a two-high stack; a level-2 stone can, and stands on the third level.'],
    ['Exactly five, from above', 'Only top stones count. Exactly five wins; six or more do not. Covering a stone breaks its line.'],
    ['Third-level wins', 'Five of your stones on the third level, or three of them joined through neighbouring cells (a line, a bend or a triangle), also win. Best of three!'],
  ],
} as const;

export function TsoTutorialSteps({ locale }: { locale: string }) {
  const tx = TEXT[locale === 'en' ? 'en' : 'ko'];
  const own = at(-1, 1);
  const s1 = stacks([[-1, 0, [0]], [0, 0, [1]], [1, -1, [0]], [0, 1, [1, 0]], [-1, 1, [1]], [1, 0, [0, 1, 1]]]);
  const s2 = stacks([[-1, 1, [0]], [1, 0, [1]]]);
  const forbidden = [CENTER, ...NEIGHBOURS[own]].filter((c) => !s2[c].length);
  const s3 = stacks([[0, 0, [0]], [1, 0, [1]], [-1, 0, [1, 1]], [0, 1, [1]]]);
  const s4 = stacks([[0, 0, [1, 0]], [1, 0, [1, 1]], [-1, 0, [0, 1]], [0, -1, [1, 1, 1]], [1, -1, [1]]]);
  const row = [-2, -1, 0, 1, 2].map((q) => at(q, 0));
  const s5 = stacks([[-2, 0, [0]], [-1, 0, [1, 0]], [0, 0, [0]], [1, 0, [1, 1, 0]], [2, 0, [0]], [0, -1, [1]], [1, 1, [0, 1]]]);
  const tri = [at(-1, 0), at(0, 0), at(1, 0)]; // a straight three: lines and bends count as well as triangles
  const s6 = stacks([[-1, 0, [1, 1, 0]], [0, 0, [0, 1, 0]], [1, 0, [1, 0, 0]], [-1, 1, [0, 1]], [1, -1, [1]], [0, 1, [1, 1]]]);
  const steps = [
    { title: tx[0][0], desc: tx[0][1], visual: <Mini view={{ stacks: s1 }} crop={around(0, 0)} /> },
    { title: tx[1][0], desc: tx[1][1], visual: <Mini view={{ stacks: s2, forbidden }} crop={around(0, 0)} /> },
    { title: tx[2][0], desc: tx[2][1], visual: <Mini view={{ stacks: s3, selected: at(0, 0), targets: NEIGHBOURS[at(0, 0)].filter((c) => s3[c].length <= 1) }} crop={around(0, 0)} /> },
    { title: tx[3][0], desc: tx[3][1], visual: <Mini view={{ stacks: s4, selected: at(0, 0), targets: NEIGHBOURS[at(0, 0)].filter((c) => s4[c].length <= 2) }} crop={around(0, 0)} /> },
    { title: tx[4][0], desc: tx[4][1], visual: <Mini view={{ stacks: s5, win: row }} crop={around(0, 0, 3).filter((c) => Math.abs(CELLS[c].r) <= 1)} /> },
    { title: tx[5][0], desc: tx[5][1], visual: <Mini view={{ stacks: s6, win: tri }} crop={around(0, 0)} /> },
  ];
  return <InlineSteps steps={steps} />;
}
