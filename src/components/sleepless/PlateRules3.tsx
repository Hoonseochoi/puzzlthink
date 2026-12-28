"use client";

// EP.3: how each hand puzzle is played, as a bottom sheet that opens by itself the first time a kind of board is met
// (owner, 2026-12-26: the boards were unfriendly without it) and again from 「규칙 보기」. Rules and moves only, each
// with a tiny made-up board: nothing here comes from the episode's own boards, and nothing says what a board opens.
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, Filter, GraduationCap, Layers, ListFilter, MousePointerClick, Move, PaintBucket, Table2, UserCheck, X, ZoomIn, type LucideIcon } from 'lucide-react';
import { play } from '@/lib/missingStudy/sfx';
import type { Plate3Board } from '@/lib/missingStudy/types';
import { useBackClose } from '@/hooks/useBackClose';

/** The other lock screens that get a sheet: a photo looked at up close, a long record narrowed with filters, two
 *  sheets laid over each other, a list to give one person each. */
export type HowKind = 'zoom' | 'filter' | 'grid' | 'match';
type Kind = Plate3Board['type'] | HowKind;
type Step = { fig: ReactNode; text: string };
type Rules = { title: string; steps: Step[]; note: string };

const GOLD = '#d4b06a';
const PAPER = '#f3ead6';
const INK = '#1d160f';
const WARN = '#ff8a7a';

const SEEN = (k: Kind) => `pc3-rules-seen:${k}`;
/** Whether this kind of board has had its rules shown on this device. */
export function rulesSeen(k: Kind) {
  try { return window.localStorage.getItem(SEEN(k)) === '1'; } catch { return true; }
}
export function markRulesSeen(k: Kind) {
  try { window.localStorage.setItem(SEEN(k), '1'); } catch { /* private mode: the sheet just opens again next time */ }
}

// ── tiny boards ───────────────────────────────────────────────────────────────────────────────────────────────

type Cell = { bg?: string; text?: string | number; ink?: string; bulb?: boolean; dot?: boolean; ring?: string; small?: string };
/** An n×n board of unit cells; `thick` are heavy lines in cell units [x1, y1, x2, y2]. */
/** A 3×3 slitherlink figure: dots, the drawn edges, the ✕ marks and the numbers, so the card shows the thing itself.
 *  `h` are horizontal edges as [row, col], `v` vertical as [row, col]; `x` are ✕ marks on horizontal edges. */
function SlitherFig({ h = [], v = [], x = [], nums = {}, label }: {
  h?: [number, number][]; v?: [number, number][]; x?: [number, number][]; nums?: Record<number, number>; label: string }) {
  const n = 3;
  return (
    <svg viewBox="-0.3 -0.3 3.6 3.6" role="img" aria-label={label} className="mx-auto block w-full max-w-[92px]">
      <rect x={-0.3} y={-0.3} width={3.6} height={3.6} fill={PAPER} rx={0.12} />
      {Object.entries(nums).map(([k, val]) => {
        const i = Number(k);
        return <text key={k} x={(i % n) + 0.5} y={Math.floor(i / n) + 0.68} fontSize={0.52} fontWeight={800} fill={INK} textAnchor="middle">{val}</text>;
      })}
      {h.map(([r, c], i) => <line key={`h${i}`} x1={c} y1={r} x2={c + 1} y2={r} stroke="#c9972f" strokeWidth={0.13} strokeLinecap="round" />)}
      {v.map(([r, c], i) => <line key={`v${i}`} x1={c} y1={r} x2={c} y2={r + 1} stroke="#c9972f" strokeWidth={0.13} strokeLinecap="round" />)}
      {x.map(([r, c], i) => <g key={`x${i}`} stroke="#b4483c" strokeWidth={0.09} strokeLinecap="round">
        <line x1={c + 0.38} y1={r - 0.12} x2={c + 0.62} y2={r + 0.12} /><line x1={c + 0.62} y1={r - 0.12} x2={c + 0.38} y2={r + 0.12} />
      </g>)}
      {Array.from({ length: (n + 1) * (n + 1) }, (_, d) => (
        <circle key={d} cx={d % (n + 1)} cy={Math.floor(d / (n + 1))} r={0.1} fill={INK} />
      ))}
    </svg>
  );
}

function Mini({ n, cell, thick = [], label }: { n: number; cell: (i: number) => Cell; thick?: [number, number, number, number][]; label: string }) {
  return (
    <svg viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} role="img" aria-label={label} className="mx-auto block w-full max-w-[92px]">
      {Array.from({ length: n * n }, (_, i) => {
        const x = i % n, y = Math.floor(i / n), c = cell(i);
        return (
          <g key={i}>
            <rect x={x} y={y} width={1} height={1} fill={c.bg ?? PAPER} stroke={INK} strokeWidth={0.04} />
            {c.ring && <rect x={x + 0.07} y={y + 0.07} width={0.86} height={0.86} rx={0.12} fill="none" stroke={c.ring} strokeWidth={0.09} />}
            {c.bulb && <circle cx={x + 0.5} cy={y + 0.5} r={0.27} fill="#fff6c8" stroke="#b8860b" strokeWidth={0.07} />}
            {c.dot && <circle cx={x + 0.5} cy={y + 0.5} r={0.08} fill={INK} opacity={0.55} />}
            {c.small && <text x={x + 0.1} y={y + 0.34} fontSize={0.3} fontWeight={900} fill={c.ink ?? INK}>{c.small}</text>}
            {c.text !== undefined && <text x={x + 0.5} y={y + (c.small ? 0.8 : 0.69)} textAnchor="middle" fontSize={c.small ? 0.46 : 0.56} fontWeight={900} fill={c.ink ?? INK}>{c.text}</text>}
          </g>
        );
      })}
      {thick.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={0.13} strokeLinecap="round" />)}
      <rect x={0} y={0} width={n} height={n} fill="none" stroke={INK} strokeWidth={0.13} rx={0.04} />
    </svg>
  );
}

const HI = '#ffe29a';

// 4×4 sudoku, finished
const SUDOKU = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];
const BOX_LINES: [number, number, number, number][] = [[2, 0, 2, 4], [0, 2, 4, 2]];
const sudokuFig = (on: (i: number) => boolean, label: string) =>
  <Mini n={4} label={label} thick={BOX_LINES} cell={(i) => ({ text: SUDOKU[i], bg: on(i) ? HI : PAPER })} />;

// light up 3×3: walls by index (null = no number), bulbs by index; light runs along rows and columns up to a wall
function lightFig(walls: Record<number, number | null>, bulbs: number[], label: string, bad: number[] = []) {
  const n = 3, lit = new Set<number>(bulbs);
  for (const b of bulbs) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let x = (b % n) + dx, y = Math.floor(b / n) + dy;
    while (x >= 0 && x < n && y >= 0 && y < n && !(y * n + x in walls)) { lit.add(y * n + x); x += dx; y += dy; }
  }
  return <Mini n={n} label={label} cell={(i) => (i in walls
    ? { bg: '#0f0c08', text: walls[i] ?? undefined, ink: PAPER }
    : { bg: lit.has(i) ? '#f6e08a' : '#8c8473', bulb: bulbs.includes(i), ring: bad.includes(i) ? WARN : undefined })} />;
}

// kenken: a 3×3 that keeps the rows and columns, and single cages
const LATIN = [1, 2, 3, 2, 3, 1, 3, 1, 2];
const cageFig = (tag: string, a: number, b: number, label: string) =>
  <Mini n={2} label={label} thick={[[0, 1, 2, 1]]} cell={(i) => (i < 2 ? { small: i === 0 ? tag : undefined, text: i === 0 ? a : b, bg: HI } : { bg: '#cfc4a8' })} />;

// hitori 3×3: two cells go dark
const HITORI = [1, 1, 2, 2, 3, 1, 3, 2, 2];
const hitoriFig = (dark: number[], mark: number[], label: string) =>
  <Mini n={3} label={label} cell={(i) => (dark.includes(i) ? { bg: '#0f0c08', text: HITORI[i], ink: '#6f6756' } : { text: HITORI[i], ring: mark.includes(i) ? WARN : undefined })} />;

function rulesOf(plate: Plate3Board): Rules {
  switch (plate.type) {
    case 'sudoku4': return {
      title: '4×4 숫자 판',
      steps: [
        { fig: sudokuFig((i) => i < 4, '가로 한 줄'), text: '가로 한 줄에 1, 2, 3, 4가 한 번씩 들어가요. 세로 한 줄도 마찬가지예요.' },
        { fig: sudokuFig((i) => i % 4 < 2 && i < 8, '작은 네모'), text: '굵은 선으로 나뉜 작은 네모 안에서도 1~4가 한 번씩이에요.' },
      ],
      note: '빈 칸을 누른 다음 아래 숫자를 눌러요. 같은 숫자를 한 번 더 누르면 지워져요.',
    };
    case 'lightup': return {
      title: '등 켜기 (라이트업)',
      steps: [
        { fig: lightFig({ 5: null }, [3], '등 하나가 비추는 칸'), text: '칸에 등을 놓으면 가로·세로로 벽에 닿을 때까지 밝아져요.' },
        { fig: lightFig({ 4: null }, [0, 2], '서로 비추는 등', [0, 2]), text: '등끼리 서로 비추면 안 돼요. 사이에 벽이 있으면 괜찮아요.' },
        { fig: lightFig({ 4: 2 }, [1, 3], '숫자 벽'), text: '벽에 적힌 숫자는 그 벽의 위·아래·왼쪽·오른쪽에 붙은 등의 개수예요.' },
        { fig: lightFig({ 4: 2 }, [1, 3, 8], '다 밝아진 판'), text: '벽이 아닌 칸이 전부 밝아지면 풀린 거예요.' },
      ],
      note: '칸을 누를 때마다 등 → 점(여긴 등 없음 표시) → 빈칸으로 바뀌어요.',
    };
    case 'kenken': return {
      title: '셈 묶음 판 (켄켄)',
      steps: [
        { fig: <Mini n={3} label="줄마다 한 번씩" cell={(i) => ({ text: LATIN[i], bg: i < 3 ? HI : PAPER })} />, text: `가로 한 줄, 세로 한 줄에 같은 수가 두 번 올 수 없어요. 이 판에는 1부터 ${plate.size}까지를 써요.` },
        { fig: cageFig('5+', 2, 3, '더하기 묶음'), text: '굵은 선으로 묶인 칸의 수들을 왼쪽 위 기호대로 셈하면 적힌 수가 나와야 해요. 5+ 는 더해서 5, 6× 는 곱해서 6이에요.' },
        { fig: cageFig('1−', 3, 2, '빼기 묶음'), text: '− 는 큰 수에서 작은 수를 뺀 값, ÷ 는 큰 수를 작은 수로 나눈 값이에요. 칸 순서는 상관없어요.' },
      ],
      note: '칸을 누른 다음 아래 숫자를 눌러요. 「메모」를 켜면 후보를 작게 적어 둘 수 있어요.',
    };
    case 'nonogram': return {
      title: '칠해서 그림 찾기 (노노그램)',
      steps: [
        { fig: <Mini n={3} label="세 칸을 이어서 칠한 줄" cell={(i) => ({ bg: i >= 3 && i < 6 ? '#8a6a2f' : PAPER })} />, text: '줄 바깥의 수는 그 줄에서 이어서 칠하는 칸 수예요. 3이면 세 칸을 붙여서 칠해요.' },
        { fig: <Mini n={3} label="한 칸씩 떨어진 줄" cell={(i) => ({ bg: i === 3 || i === 5 ? '#8a6a2f' : PAPER })} />, text: '수가 둘이면 두 덩이예요. 1 1은 한 칸, 빈칸, 한 칸이에요. 덩이 사이는 한 칸 넘게 비워요.' },
      ],
      note: '가로와 세로가 다 맞으면 풀려요. 비울 칸은 「✕ 표시」로 적어 둘 수 있어요.',
    };
    case 'slither': return {
      title: '한 고리로 잇기 (슬리더링크)',
      steps: [
        { fig: <SlitherFig label="점과 점 사이" h={[[1, 1]]} v={[[1, 1]]} x={[[2, 2]]} />, text: '점과 점 사이에 선을 그어요. 끌면 그어지고, 선을 누르면 ✕(여기엔 선이 없다는 표시)가 돼요.' },
        { fig: <SlitherFig label="칸의 숫자" nums={{ 4: 2 }} h={[[1, 1]]} v={[[1, 1]]} />, text: '칸에 적힌 숫자는 그 칸을 둘러싼 네 변 중 선이 몇 개인지예요. 여기 2는 왼쪽 변과 위쪽 변, 둘이에요. 숫자가 없는 칸은 몇 개든 괜찮고요.' },
        { fig: <SlitherFig label="고리 하나" h={[[0, 0], [0, 1], [2, 0], [2, 1]]} v={[[0, 0], [1, 0], [0, 2], [1, 2]]} />, text: '선은 전부 이어져서 고리 하나가 돼야 해요. 끊긴 데도, 갈라지는 데도 없어야 하고요.' },
      ],
      note: '숫자가 맞으면 초록, 넘으면 빨강으로 바뀌어요. 고리 하나가 되면 바로 풀려요.',
    };
    case 'hitori': return {
      title: '지우는 판 (히토리)',
      steps: [
        { fig: hitoriFig([], [0, 1, 6, 8, 2], '겹치는 수'), text: '가로줄이나 세로줄에 같은 수가 둘 이상 있으면, 하나만 남기고 나머지를 칠해요.' },
        { fig: hitoriFig([0, 8], [], '칠한 칸'), text: '칠한 칸끼리는 옆으로도 위아래로도 붙을 수 없어요.' },
        { fig: hitoriFig([0, 8], [], '이어진 칸'), text: '남은 칸은 끊기지 않고 전부 한 덩어리로 이어져 있어야 해요.' },
      ],
      note: '칸을 누를 때마다 검은 돌(칠함) → 동그라미(남김 표시) → 빈칸으로 바뀌어요.',
    };
  }
}

const ico = (Icon: LucideIcon) => <span className="mx-auto grid h-[58px] w-[58px] place-items-center rounded-2xl bg-[#d4b06a]/15 ring-1 ring-[#d4b06a]/30"><Icon size={28} color={GOLD} /></span>;

const HOW: Record<HowKind, Rules> = {
  filter: {
    title: '기록 거르기',
    steps: [
      { fig: ico(Filter), text: '위에 있는 알약 모양 버튼 하나하나가 거름이에요. 누르면 고를 수 있는 값이 펼쳐져요.' },
      { fig: ico(ListFilter), text: '값을 고르면 거기에 맞는 줄만 남고, 아래에 적힌 줄 수가 줄어요. 거름은 여러 개를 겹쳐 쓸 수 있어요.' },
      { fig: ico(Table2), text: '몇 줄만 남으면 그 줄들이 표로 나타나요. 찾던 줄을 누르면 돼요.' },
      { fig: ico(X), text: '고른 거름은 버튼 안의 × 로 빼요. 맞는 줄이 하나도 없으면 하나를 빼 보세요.' },
    ],
    note: '처음에는 줄이 너무 많아서 표가 안 보여요. 거름을 골라야 줄이 나타나요.',
  },
  zoom: {
    title: '사진 살펴보기',
    steps: [
      { fig: ico(ZoomIn), text: '+ 와 − 로 사진을 키우고 줄여요. 네 배까지 커져요.' },
      { fig: ico(Move), text: '키운 사진은 손가락으로 끌어서 옮겨요.' },
      { fig: ico(MousePointerClick), text: '사진 위에 적힌 물음의 답이 되는 곳을 사진에서 직접 눌러요. 누른 자리에 동그라미가 찍혀요.' },
    ],
    note: '아닌 곳이면 아니라고 알려 줘요. 다른 곳을 다시 눌러 보면 돼요.',
  },
  grid: {
    title: '두 장 겹쳐 보기',
    steps: [
      { fig: ico(Layers), text: '종이 두 장이 겹쳐져 있어요. 칸마다 큰 글씨가 한 장, 오른쪽 아래 작은 글씨가 다른 한 장이에요.' },
      { fig: ico(PaintBucket), text: '두 글씨가 서로 다른 칸을 눌러 칠해요. 다시 누르면 지워져요.' },
      { fig: ico(Check), text: '다른 칸을 빠짐없이 칠하면 저절로 다음으로 넘어가요.' },
    ],
    note: '두 글씨가 같은 칸은 칠하지 않아요.',
  },
  match: {
    title: '누구 것인지 짝 맞추기',
    steps: [
      { fig: ico(MousePointerClick), text: '줄 하나를 누르면 사람 얼굴이 펼쳐져요.' },
      { fig: ico(UserCheck), text: '그 줄의 주인이라고 생각하는 사람을 골라요. 다시 눌러서 바꿀 수 있어요.' },
      { fig: ico(Check), text: '모든 줄에 사람을 정한 다음 「정리 끝」을 눌러 확인해요.' },
    ],
    note: '틀린 줄이 있으면 알려 줘요. 고쳐서 다시 확인하면 돼요.',
  },
};

/** 「하는 법」 over a lock screen: the sheet opens by itself the first time this kind of screen is met. */
export function HowTo3({ kind }: { kind: HowKind }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!rulesSeen(kind)) setOpen(true); }, [kind]); // eslint-disable-line react-hooks/set-state-in-effect -- read what this device has seen, after the first paint
  return <>
    <div className="mb-2 flex justify-end">
      <button type="button" data-how-open={kind} onClick={() => { play('tap'); setOpen(true); }} aria-haspopup="dialog"
        className="ms-press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-white/85 ring-1 ring-white/15"><GraduationCap size={13} />하는 법</button>
    </div>
    {open && <RulesSheet rules={HOW[kind]} head="이 화면에서 하는 법" onClose={() => { markRulesSeen(kind); setOpen(false); }} />}
  </>;
}

/** A board's rules. Closing it is remembered for this kind of board, so it opens by itself only once. */
export default function PlateRules3({ plate, onClose }: { plate: Plate3Board; onClose: () => void }) {
  return <RulesSheet rules={rulesOf(plate)} head="이 판의 규칙" onClose={onClose} />;
}

function RulesSheet({ rules: r, head, onClose }: { rules: Rules; head: string; onClose: () => void }) {
  useBackClose(true, onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[99] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`${head} · ${r.title}`} data-plate-rules onClick={(e) => e.stopPropagation()}
        className="ms-sheet max-h-[90dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-[#17120b] p-4 pb-[max(env(safe-area-inset-bottom),16px)] text-left text-[#f3ead6] shadow-2xl ring-1 ring-[#d4b06a]/25">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-black tracking-widest" style={{ color: GOLD }}><GraduationCap size={14} />{head}</p>
            <p className="mt-0.5 text-[17px] font-black">{r.title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="닫기" className="rounded-full p-1.5 opacity-60 hover:opacity-100"><X size={18} /></button>
        </div>
        <ol className="mt-3 space-y-2">
          {r.steps.map((s, i) => (
            <li key={i} className="flex items-center gap-3 rounded-2xl bg-white/[0.06] p-2.5">
              <span className="w-[100px] shrink-0">{s.fig}</span>
              <p className="min-w-0 flex-1 break-keep text-[13px] font-bold leading-[1.5]">
                <span className="mr-1.5 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full align-[1px] text-[10.5px] font-black text-[#17120b]" style={{ background: GOLD }}>{i + 1}</span>
                {s.text}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-3 break-keep text-center text-[12px] font-bold text-white/60">{r.note}</p>
        <button type="button" onClick={onClose} data-plate-rules-ok className="mt-3 w-full rounded-2xl py-3 text-[14px] font-black text-[#17120b] active:scale-[.98]" style={{ background: GOLD }}>알겠어요</button>
      </div>
    </div>,
    document.body,
  );
}
