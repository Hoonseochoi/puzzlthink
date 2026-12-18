// 오늘의 주차장: pictures outside the game — the title screen's key art, the home card, the tutorial and the guide.
// The demo lot is drawn by hand for these pictures (not from the pool): 3 moves — C down 3, D up 1, the hypercar out.
import type { CSSProperties, ReactNode } from 'react';
import InlineSteps from '@/components/ui/InlineSteps';
import { N, parse, type Vehicle } from '@/lib/parking';
import { LOT, LOT_H, LOT_W, LotFloor, NEON, ParkDefs, PillarArt, VehicleGroup } from './VehicleArt';

export const DEMO = 'bbb..C' + '...D.C' + 'aa.D.C' + '.cc...' + 'G..dd.' + 'G.e...';

const { M, EXT } = LOT;
const LW = LOT_W, LH = LOT_H;

/**
 * A still lot (no dragging), in the same look as the game. `children` are drawn over it in lot units: 100 per bay,
 * (0, 0) at the top-left bay. `moved` shifts vehicles by bays (for pictures of a move in progress).
 */
export function LotPicture({ board, children, moved, className = 'block h-auto w-full', gateUp = false, hell = false }: {
  board: string; children?: ReactNode; moved?: Record<string, number>; className?: string; gateUp?: boolean; hell?: boolean;
}) {
  const vs = parse(board) ?? [];
  return (
    <svg viewBox={`0 0 ${LW} ${LH}`} className={className} aria-hidden>
      <ParkDefs />
      <LotFloor open={gateUp} still />
      <g transform={`translate(${M} ${M})`}>
        {Array.from(board).map((ch, i) => ch === '#' && <svg key={i} x={(i % N) * 100} y={Math.floor(i / N) * 100} width="100" height="100" viewBox="0 0 100 100" overflow="visible"><PillarArt /></svg>)}
        {vs.map((v) => {
          const s = moved?.[v.id] ?? 0;
          const x = (v.horiz ? v.pos + s : v.lane) * 100, y = (v.horiz ? v.lane : v.pos + s) * 100;
          return <g key={v.id} transform={`translate(${x} ${y})`}><VehicleGroup v={v} hell={hell && v.id === 'a'} still /></g>;
        })}
        {children}
      </g>
    </svg>
  );
}

// ─── title screen ───────────────────────────────────────────────────────────────────────────────────────────────

const at = (s: number, extra?: CSSProperties): CSSProperties => ({ animationDelay: `${s.toFixed(2)}s`, ...extra });

/** Title-screen key art: the demo lot plays itself — D backs up, the transit rolls down, the light gate opens and the
 *  hypercar leaves with its trail. */
export function ParkingKeyArt() {
  const vs = parse(DEMO) ?? [];
  // in the 300×300 stage: the lot is scaled to fit, a little left of centre so the exit road shows
  const k = 280 / LW, ox = 8, oy = 150 - (LH * k) / 2;
  const plan: Record<string, { to: string; s: number; cls: string }> = {
    D: { to: 'translateY(-100px)', s: 0.6, cls: 'pk-ka-move' },
    C: { to: 'translateY(300px)', s: 1.25, cls: 'pk-ka-move' },
    a: { to: 'translateX(560px)', s: 2.35, cls: 'pk-ka-out' },
  };
  const ey = M + 200;
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <ParkDefs />
      <g transform={`translate(${ox} ${oy}) scale(${k})`}>
        <LotFloor />
        <rect className="pk-ka-gate" style={at(2.2)} x={LW - EXT - 6} y={ey + 4} width="16" height="92" rx="8" fill="#07080d" />
        <g transform={`translate(${M} ${M})`}>
          {vs.map((v) => {
            const p = plan[v.id];
            const x = (v.horiz ? v.pos : v.lane) * 100, y = (v.horiz ? v.lane : v.pos) * 100;
            return (
              <g key={v.id} transform={`translate(${x} ${y})`}>
                <g className={p?.cls} style={p ? at(p.s, { ['--to' as string]: p.to }) : undefined}><VehicleGroup v={v} /></g>
              </g>
            );
          })}
        </g>
      </g>
    </svg>
  );
}

/** The home card's picture: the demo lot, tilted a little. */
export function ParkingPreview() {
  return (
    <div className="w-full -rotate-[2deg] rounded-xl bg-gradient-to-br from-[#ff4fd8] via-[#7a5cff] to-[#3ee8ff] p-1.5 shadow-xl sm:w-[70%] sm:rounded-[22px] sm:p-2.5 sm:shadow-2xl">
      <LotPicture board={DEMO} className="block h-auto w-full rounded-[8px] sm:rounded-[16px]" />
    </div>
  );
}

// ─── tutorial (entry screen) ────────────────────────────────────────────────────────────────────────────────────

/** A double-headed arrow along a vehicle's lane, in lot units. */
function Lane({ v, color = NEON.cyan as string }: { v: Vehicle; color?: string }) {
  const cx = (v.horiz ? v.pos + v.len / 2 : v.lane + 0.5) * 100, cy = (v.horiz ? v.lane + 0.5 : v.pos + v.len / 2) * 100;
  const half = v.len * 50 + 38;
  const d = v.horiz ? `M${cx - half} ${cy} H${cx + half}` : `M${cx} ${cy - half} V${cy + half}`;
  const heads = v.horiz
    ? `M${cx - half + 18} ${cy - 16} L${cx - half} ${cy} L${cx - half + 18} ${cy + 16} M${cx + half - 18} ${cy - 16} L${cx + half} ${cy} L${cx + half - 18} ${cy + 16}`
    : `M${cx - 16} ${cy - half + 18} L${cx} ${cy - half} L${cx + 16} ${cy - half + 18} M${cx - 16} ${cy + half - 18} L${cx} ${cy + half} L${cx + 16} ${cy + half - 18}`;
  return <g fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"><path d={d} strokeOpacity="0.9" /><path d={heads} /></g>;
}

function Badge({ x, y, text, fill = NEON.yellow as string, ink = '#1d1606' }: { x: number; y: number; text: string; fill?: string; ink?: string }) {
  const w = 30 + text.length * 26;
  return <g><rect x={x - w / 2} y={y - 34} width={w} height="68" rx="34" fill={fill} stroke="#1d1606" strokeWidth="4" /><text x={x} y={y + 14} textAnchor="middle" fontSize="40" fontWeight="900" fill={ink}>{text}</text></g>;
}

const STEPS = {
  ko: [
    ['하이퍼카를 출구로', '빼곡한 주차장에서 빛나는 하이퍼카를 오른쪽 빛의 게이트로 빼내면 클리어예요. 앞을 막은 차들을 밀어 길을 열어요.'],
    ['차는 자기 방향으로만', '가로로 선 차는 좌우로, 세로로 선 차는 위아래로만 움직여요. 1칸 호버 포드는 위아래에 그려진 짧은 레일 방향으로만 가요(잡으면 화살표가 떠요). 기둥은 움직이지 않아요.'],
    ['한 번 끌기 = 1수', '차를 끌어서 놓으면 몇 칸을 가든 1수예요. 되돌리기와 처음부터는 몇 번이든 쓸 수 있어요.'],
    ['적게 움직여 뺏어요', '주차장마다 주인이 있어요. 주인보다 적은 수로 풀면 그 주차장과 점수(어려움 1 · 히든 스테이지 : 헬모드 3)를 뺏고, 최소 수로 풀면 「최소수」로 잠가요.'],
  ],
  en: [
    ['Get the hypercar out', 'Clear the packed lot by driving the glowing hypercar out through the light gate on the right. Slide the cars in its way to open a path.'],
    ['Cars keep to their lane', 'A car facing across moves left and right; one facing up and down moves up and down. A 1-bay hover pod glides only along its short rails (grab it and arrows show the way). Pillars never move.'],
    ['One drag = one move', 'Drag a car and let go: that is one move, however far it went. Undo and restart as often as you like.'],
    ['Fewer moves take the lot', 'Every lot has an owner. Solve it in fewer moves than the owner to take the lot and its points (hard 1 · Hidden Stage: Hell Mode 3); solve it in the fewest possible and it locks for good.'],
  ],
} as const;

/** The entry screen's tutorial cards (server component). */
export function ParkingTutorialSteps({ locale }: { locale: string }) {
  const steps = STEPS[locale === 'en' ? 'en' : 'ko'];
  const vs = parse(DEMO) ?? [];
  const byId = (id: string) => vs.find((v) => v.id === id)!;
  const pic = (node: ReactNode) => <div className="w-[190px]">{node}</div>;
  const visuals = [
    pic(<LotPicture board={DEMO}><circle cx="100" cy="250" r="78" fill="none" stroke="#ff7ab8" strokeWidth="8" strokeDasharray="18 14" /></LotPicture>),
    pic(<LotPicture board={DEMO}><Lane v={byId('D')} /><Lane v={byId('c')} /></LotPicture>),
    pic(<LotPicture board={DEMO} moved={{ C: 3 }}><path d="M550 60 V330" stroke={NEON.cyan} strokeWidth="9" strokeDasharray="16 14" strokeLinecap="round" /><Badge x={430} y={420} text={locale === 'en' ? '1 move' : '1수'} /></LotPicture>),
    pic(<LotPicture board={DEMO} moved={{ C: 3, D: -1, a: 4 }} gateUp><Badge x={300} y={110} text={locale === 'en' ? '3 · fewest' : '3수 · 최소수'} /></LotPicture>),
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}

