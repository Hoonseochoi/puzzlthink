// Figures for the 12/11–12/17 new-game 개발 이야기 posts (라이트업 · 카쿠로, 켄켄 · 히토리 · 누리카베, 육각 슬리더링크, 켄켄
// clock fix). Server components. Boards use each game's own board colours (src/components/logic/LightUpBoard.tsx,
// HexSlitherBoard.tsx) and the engines' own geometry, so a figure always matches what the game draws.
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { WHITE, litCells } from '@/lib/lightup';
import { edgesOf, geometry } from '@/lib/hexslither';

/** A short code excerpt from the repository (no syntax colouring; comments may be shortened or translated). */
export function CodeFigure({ code, file }: { code: string; file: string }) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-white/10 bg-black/50 text-left">
      <p className="border-b border-white/10 px-4 py-2 font-mono text-[11px] text-white/40">{file}</p>
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[12px] leading-6 text-white/80"><code>{code}</code></pre>
    </div>
  );
}

// ── 라이트업 ─────────────────────────────────────────────────────────────────────────────────────────────────
const LU = { lamp: '#ffd45e', dark: '#1c2030', darkAlt: '#191c2b', wall: '#07080c', edge: '#0b0c12', slab: '#14161e' };

/**
 * A 라이트업 board in the game's colours: black cells with their numbers, bulbs (marks 1) with their light, dots (marks 2)
 * on cells that are neither a bulb nor lit, and a dashed ring on `focus`.
 */
export function LightUpFigure({ size: n, cells, marks, focus, label }: { size: number; cells: readonly number[]; marks: readonly number[]; focus?: number; label: string }) {
  const lit = litCells({ size: n, cells }, marks);
  return (
    <svg viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} className="mx-auto block h-auto w-full max-w-[420px] rounded-[14px]" role="img" aria-label={label} style={{ background: LU.edge }}>
      {cells.map((v, i) => {
        const r = Math.floor(i / n), c = i % n;
        if (v !== WHITE) return <rect key={`c${i}`} x={c} y={r} width={1} height={1} fill={LU.wall} />;
        return (
          <g key={`c${i}`}>
            <rect x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? LU.darkAlt : LU.dark} />
            {lit[i] ? <rect x={c} y={r} width={1} height={1} fill={LU.lamp} opacity={0.3} /> : null}
          </g>
        );
      })}
      {Array.from({ length: n - 1 }, (_, i) => (
        <g key={`g${i}`} stroke="rgba(0,0,0,.4)" strokeWidth={0.025}>
          <line x1={i + 1} y1={0} x2={i + 1} y2={n} />
          <line x1={0} y1={i + 1} x2={n} y2={i + 1} />
        </g>
      ))}
      {cells.map((v, i) => {
        if (v === WHITE) return null;
        const x = i % n, y = Math.floor(i / n);
        return (
          <g key={`w${i}`}>
            <rect x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.12} fill={LU.slab} stroke="rgba(255,255,255,.07)" strokeWidth={0.03} />
            {v >= 0 && <text x={x + 0.5} y={y + 0.65} textAnchor="middle" fontSize={0.44} fontWeight={900} fill="#f2f3f7" fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>}
          </g>
        );
      })}
      {marks.map((m, i) => {
        if (cells[i] !== WHITE) return null;
        const cx = (i % n) + 0.5, cy = Math.floor(i / n) + 0.5;
        if (m === 2) return lit[i] ? null : <circle key={`d${i}`} cx={cx} cy={cy} r={0.08} fill="rgba(255,255,255,.55)" />;
        if (m !== 1) return null;
        return (
          <g key={`b${i}`}>
            <circle cx={cx} cy={cy} r={0.46} fill={LU.lamp} opacity={0.18} />
            <circle cx={cx} cy={cy} r={0.3} fill="#f4f4f6" stroke="#b9bcc8" strokeWidth={0.04} />
          </g>
        );
      })}
      {focus !== undefined && (
        <rect x={(focus % n) + 0.08} y={Math.floor(focus / n) + 0.08} width={0.84} height={0.84} rx={0.14} fill="none" stroke={LU.lamp} strokeWidth={0.07} strokeDasharray="0.16 0.1" />
      )}
    </svg>
  );
}

// ── 육각 슬리더링크 ──────────────────────────────────────────────────────────────────────────────────────────
const HX = { inside: '#9ad8ff', outside: '#eef6fb', line: '#1d4f91', num: '#21405e', dot: '#7f9bb5', bg: '#0f1a26' };

/**
 * The colouring idea behind the 육각 슬리더링크 engine: `inside` cells (by index in geometry(size).cells) are tinted,
 * the loop is every side between an inside cell and an outside one (the rim counts as outside), and each number is how
 * many of its cell's sides the loop uses. `numbers`: which cells show their count (default: all).
 */
export function HexColourFigure({ size, inside, numbers, label }: { size: number; inside: readonly number[]; numbers?: readonly number[]; label: string }) {
  const g = geometry(size);
  const colours = g.cells.map((_, i) => (inside.includes(i) ? 1 : 2));
  const loop = edgesOf(size, colours);
  const count = g.cells.map((_, c) => g.cellEdges[c].filter((e) => loop[e] === 1).length);
  const pad = 0.5;
  const vb = `${g.box.x0 - pad} ${g.box.y0 - pad} ${g.box.x1 - g.box.x0 + pad * 2} ${g.box.y1 - g.box.y0 + pad * 2}`;
  const hex = (c: number, r = 0.97) => {
    const { x, y } = g.cells[c];
    return Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k; return `${k ? 'L' : 'M'}${(x + Math.sin(a) * r).toFixed(3)} ${(y - Math.cos(a) * r).toFixed(3)}`; }).join('') + 'Z';
  };
  return (
    <svg viewBox={vb} className="mx-auto block h-auto w-full max-w-[360px] rounded-[14px]" role="img" aria-label={label} style={{ background: HX.bg }}>
      {g.cells.map((_, c) => <path key={`h${c}`} d={hex(c)} fill={colours[c] === 1 ? HX.inside : HX.outside} />)}
      {g.edges.map((e, i) => {
        if (!loop[i]) return null;
        const a = g.verts[e.u], b = g.verts[e.v];
        return <line key={`e${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={HX.line} strokeWidth={0.16} strokeLinecap="round" />;
      })}
      {g.verts.map((v, i) => <circle key={`v${i}`} cx={v.x} cy={v.y} r={0.07} fill={HX.dot} />)}
      {g.cells.map((cell, c) => (numbers && !numbers.includes(c) ? null : (
        <text key={`n${c}`} x={cell.x} y={cell.y + 0.3} textAnchor="middle" fontSize={0.8} fontWeight={900} fill={HX.num} fontFamily="ui-rounded, system-ui, sans-serif">{count[c]}</text>
      )))}
    </svg>
  );
}

// ── 직접 해 보기 ─────────────────────────────────────────────────────────────────────────────────────────────

/** Buttons to the games a post is about (a figure node, so it can sit inside a section). */
export function TryLinks({ links }: { links: { href: string; label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-black text-black/85 hover:brightness-110" style={{ background: l.color }}>
          {l.label}<ArrowRight size={15} />
        </Link>
      ))}
    </div>
  );
}
