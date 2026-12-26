'use client';

// 메모지: a sheet to write on with a finger (or a mouse) while the question stays readable above it. What is written is
// kept per question for the visit. The strokes are kept, not pixels, so the sheet can be made taller and shorter.
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Maximize2, Minimize2, PencilLine, Trash2, Undo2 } from 'lucide-react';

type Stroke = [number, number][];
const KEY = 'puzzlthink:job:memo:';
const sheets = new Map<string, Stroke[]>();
const load = (id: string): Stroke[] => {
  const have = sheets.get(id);
  if (have) return have;
  let s: Stroke[] = [];
  try { s = JSON.parse(sessionStorage.getItem(KEY + id) ?? '[]') as Stroke[]; } catch { /* blocked or broken: an empty sheet */ }
  sheets.set(id, s);
  return s;
};
const keep = (id: string, s: Stroke[]) => { sheets.set(id, s); try { sessionStorage.setItem(KEY + id, JSON.stringify(s)); } catch { /* full or blocked: kept in memory */ } };

function draw(c: HTMLCanvasElement, strokes: Stroke[]) {
  const g = c.getContext('2d');
  if (!g) return;
  const r = c.width / Math.max(1, c.clientWidth);
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, c.clientWidth, c.clientHeight);
  g.strokeStyle = '#14203a'; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of strokes) {
    g.beginPath(); g.moveTo(s[0][0], s[0][1]);
    if (s.length === 1) g.lineTo(s[0][0] + 0.1, s[0][1]);
    for (let i = 1; i < s.length; i++) { const [x, y] = s[i - 1], [a, b] = s[i]; g.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); }
    g.stroke();
  }
}

export const MemoButton = ({ on, onClick, className = '' }: { on: boolean; onClick: () => void; className?: string }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-black ${on ? 'border-[#2f5bd3] bg-[#2f5bd3]/10 text-[#2349b3]' : 'border-black/20 bg-white'} ${className}`}><PencilLine size={15} />메모지</button>
);

/** Mount it with key={id}. `fixed`: held to the bottom of the screen (practice); otherwise it takes its place in a column (the mock). */
export default function MemoPad({ id, onClose, fixed = false }: { id: string; onClose: () => void; fixed?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef<Stroke | null>(null);
  const [n, setN] = useState(() => load(id).length);
  const [tall, setTall] = useState(false);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => { const r = Math.min(3, window.devicePixelRatio || 1); c.width = Math.round(c.clientWidth * r); c.height = Math.round(c.clientHeight * r); draw(c, load(id)); };
    const o = new ResizeObserver(fit);
    o.observe(c);
    return () => o.disconnect();
  }, [id]);

  const at = (e: React.PointerEvent): [number, number] => { const b = e.currentTarget.getBoundingClientRect(); return [Math.round((e.clientX - b.left) * 10) / 10, Math.round((e.clientY - b.top) * 10) / 10]; };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => { if (!e.isPrimary || e.button > 0) return; e.currentTarget.setPointerCapture(e.pointerId); now.current = [at(e)]; draw(e.currentTarget, [...load(id), now.current]); };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = now.current;
    if (!s || !e.isPrimary) return;
    const p = at(e), q = s[s.length - 1];
    if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1.5) return;
    s.push(p); draw(e.currentTarget, [...load(id), s]);
  };
  const up = () => { const s = now.current; now.current = null; if (!s) return; const all = [...load(id), s]; keep(id, all); setN(all.length); };
  const set = (all: Stroke[]) => { keep(id, all); setN(all.length); if (canvas.current) draw(canvas.current, all); };
  const tool = 'flex h-10 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-black disabled:opacity-35';

  return (
    <section aria-label="메모지" data-job-memo className={`${fixed ? 'fixed inset-x-0 bottom-0 z-[70] mx-auto max-w-3xl rounded-t-[18px] shadow-[0_-10px_30px_rgba(20,32,58,.22)]' : 'mx-auto w-full max-w-3xl shrink-0'} flex flex-col overflow-hidden border-t-2 border-[#2f5bd3] bg-[#fffef8] text-[#14203a] ${tall ? 'h-[58dvh]' : 'h-[38dvh]'}`}>
      <div className="flex shrink-0 items-center gap-0.5 border-b border-black/10 px-1.5">
        <span className="mr-auto pl-2 text-[12.5px] font-black text-[#2349b3]">메모지</span>
        <button type="button" disabled={!n} onClick={() => set(load(id).slice(0, -1))} className={tool}><Undo2 size={15} />한 획</button>
        <button type="button" disabled={!n} onClick={() => set([])} className={tool}><Trash2 size={15} />모두 지우기</button>
        <button type="button" aria-label={tall ? '메모지 줄이기' : '메모지 늘리기'} onClick={() => setTall((v) => !v)} className={tool}>{tall ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
        <button type="button" onClick={onClose} className={tool}><ChevronDown size={17} />접기</button>
      </div>
      <canvas ref={canvas} aria-label="손가락으로 쓰는 메모지" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="min-h-0 w-full flex-1 cursor-crosshair touch-none select-none" style={{ backgroundImage: 'linear-gradient(rgba(47,91,211,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(47,91,211,.12) 1px,transparent 1px)', backgroundSize: '24px 24px' }} />
      {fixed && <div className="h-[env(safe-area-inset-bottom)] shrink-0" />}
    </section>
  );
}
