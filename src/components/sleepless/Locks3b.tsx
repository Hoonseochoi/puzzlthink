"use client";

// EP.3 v3 puzzle screens: no word sheets (owner 12/15: "말 맞히기 폼은 0개").
//   ZoomLock    a photo looked at up close: zoom in, drag around, tap the thing. The tap sends the grid cell it lands
//               in; which cells are right lives only on the server.
//   FilterLock  a long record (a server log, a key register) narrowed by filter chips until a handful of lines are
//               left; tapping one sends its id.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Filter, Minus, Plus, Search, X } from 'lucide-react';
import type { Filter3, Zoom3 } from '@/lib/missingStudy/types';
import type { LockFeedback, Tried } from '@/lib/missingStudy/useCrimeRun';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { useHeldSrc } from './Phone3';

const isPath = (s: string) => s.startsWith('/') || s.startsWith('http') || s.startsWith('data:');

function Verdict({ fb, wrong }: { fb: LockFeedback; wrong: string }) {
  if (fb === 'wrong') return <p className="ms-shake mt-2 text-center text-[13px] font-black text-[#ff9a9a]">{wrong}</p>;
  if (fb === 'slow') return <p className="mt-2 text-center text-[12.5px] font-bold text-white/60">잠깐만요, 한 번에 하나씩 확인해요.</p>;
  if (fb === 'open') return <p className="ms-pop mt-2 text-center text-[13px] font-black text-[#8ff0c0]">맞았어요</p>;
  return null;
}

export function ZoomLock({ zoom, onSubmit }: { zoom: Zoom3; onSubmit: (code: string) => Promise<Tried> }) {
  const held = useHeldSrc(isPath(zoom.src) ? null : zoom.src);
  const src = isPath(zoom.src) ? zoom.src : held;
  const [scale, setScale] = useState(1);
  const [fb, setFb] = useState<LockFeedback>('idle');
  const [miss, setMiss] = useState(0);
  const [mark, setMark] = useState<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; sl: number; st: number; moved: boolean } | null>(null);
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2000); return () => window.clearTimeout(t); } }, [fb]);

  const zoomTo = (next: number) => {
    const el = box.current; if (!el) { setScale(next); return; }
    // keep the middle of what is seen in the middle
    const cx = (el.scrollLeft + el.clientWidth / 2) / scale, cy = (el.scrollTop + el.clientHeight / 2) / scale;
    setScale(next);
    requestAnimationFrame(() => { el.scrollLeft = cx * next - el.clientWidth / 2; el.scrollTop = cy * next - el.clientHeight / 2; });
  };
  const tap = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (drag.current?.moved || fb === 'busy') return;
    const r = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    if (fx < 0 || fy < 0 || fx >= 1 || fy >= 1) return;
    const cx = Math.floor(fx * zoom.cols), cy = Math.floor(fy * zoom.rows);
    setMark({ x: fx * 100, y: fy * 100 });
    play('tap'); setFb('busy');
    const { fb: res } = await onSubmit(`${cx}-${cy}`);
    setFb(res);
    if (res === 'wrong') { play('wrong'); buzz([25, 40, 25]); setMiss((m) => m + 1); }
  };
  const misses = zoom.misses?.length ? zoom.misses : ['여긴 아닌 것 같아요.', '조금 더 키워서 봐요.'];
  return (
    <div data-zoom className="text-white">
      <p className="break-keep text-[13.5px] font-bold leading-relaxed text-white/80">{zoom.ask}</p>
      <div ref={box} className="relative mt-3 overflow-auto rounded-2xl bg-black ring-1 ring-white/10" style={{ aspectRatio: String(zoom.aspect), touchAction: scale > 1 ? 'pan-x pan-y' : 'auto' }}
        onPointerDown={(e) => { const el = box.current; if (el) drag.current = { x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current, el = box.current; if (!d || !el || e.buttons === 0) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true; el.scrollLeft = d.sl - dx; el.scrollTop = d.st - dy; }}
        onPointerUp={() => { window.setTimeout(() => { drag.current = null; }, 0); }}>
        <div data-zoom-pic onClick={tap} className="relative cursor-crosshair select-none" style={{ width: `${scale * 100}%`, aspectRatio: String(zoom.aspect) }}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element -- a held picture (a data URL from ms_art), not a page image
            <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />)
            : <div className="grid h-full w-full place-items-center text-[12px] font-bold text-white/40">{src === undefined ? '사진을 불러오는 중…' : zoom.caption ?? '사진'}</div>}
          {mark && <span className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ffe29a] shadow-[0_0_0_3px_rgba(0,0,0,.4)]" style={{ left: `${mark.x}%`, top: `${mark.y}%` }} />}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" aria-label="작게" data-zoom-out disabled={scale <= 1} onClick={() => zoomTo(Math.max(1, scale - 1))} className="ms-press grid h-10 w-10 place-items-center rounded-full bg-white/10 disabled:opacity-30"><Minus size={17} /></button>
        <span className="min-w-[3.5em] text-center font-mono text-[13px] font-black text-white/70">×{scale}</span>
        <button type="button" aria-label="크게" data-zoom-in disabled={scale >= 4} onClick={() => zoomTo(Math.min(4, scale + 1))} className="ms-press grid h-10 w-10 place-items-center rounded-full bg-white/10 disabled:opacity-30"><Plus size={17} /></button>
        <p className="flex-1 text-right text-[11.5px] font-bold text-white/45">키우고, 끌어서 옮기고, 찾은 곳을 눌러요</p>
      </div>
      {zoom.caption && <p className="mt-1 text-[11.5px] font-bold text-white/40">{zoom.caption}</p>}
      <Verdict fb={fb} wrong={misses[(miss - 1 + misses.length) % misses.length]} />
    </div>
  );
}

export function FilterLock({ filter, onSubmit }: { filter: Filter3; onSubmit: (code: string) => Promise<Tried> }) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [fb, setFb] = useState<LockFeedback>('idle');
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => { if (fb === 'wrong' || fb === 'slow') { const t = window.setTimeout(() => setFb('idle'), 2000); return () => window.clearTimeout(t); } }, [fb]);
  const show = filter.show ?? 6;
  const n = Object.keys(chosen).length;
  const hits = useMemo(() => filter.rows.filter((r) => Object.entries(chosen).every(([f, o]) => r.values[f] === o)), [filter.rows, chosen]);
  // how many lines of the whole record are left: the whole when nothing narrows it, then shrinking with each filter
  const left = n === 0 ? filter.total : hits.length <= show ? hits.length : Math.max(hits.length, Math.round(filter.total * Math.pow(hits.length / filter.rows.length, 1.6)));
  const send = async (id: string) => {
    if (fb === 'busy') return;
    setPicked(id); play('tap'); setFb('busy');
    const { fb: res } = await onSubmit(id);
    setFb(res);
    if (res === 'wrong') { play('wrong'); buzz([25, 40, 25]); }
  };
  return (
    <div data-filter className="text-white">
      <p className="flex items-center gap-1.5 text-[13px] font-black text-white/80"><Search size={14} className="text-[#7fd8ff]" />{filter.title}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{filter.filters.map((f) => {
        const o = f.options.find((x) => x.id === chosen[f.id]);
        return <button key={f.id} type="button" data-filter-chip={f.id} onClick={() => { play('tap'); setOpen(open === f.id ? null : f.id); }}
          className={`ms-press flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-black ring-1 ${o ? 'bg-[#7fd8ff] text-[#0b1220] ring-[#7fd8ff]' : 'bg-white/[0.06] text-white/80 ring-white/15'}`}>
          <Filter size={12} />{f.label}{o ? ` · ${o.label}` : ''}
          {o && <span role="button" aria-label="거름 빼기" onClick={(e) => { e.stopPropagation(); setChosen((p) => { const c = { ...p }; delete c[f.id]; return c; }); }} className="ml-0.5 grid h-4 w-4 place-items-center rounded-full bg-black/20"><X size={10} /></span>}
        </button>;
      })}</div>
      {open && (() => { const f = filter.filters.find((x) => x.id === open)!; return <div data-filter-options={f.id} className="mt-2 flex flex-wrap gap-1.5 rounded-2xl bg-[#0d1626] p-2 ring-1 ring-white/10">
        {f.options.map((o) => <button key={o.id} type="button" data-filter-option={o.id} onClick={() => { play('tap'); setChosen((p) => ({ ...p, [f.id]: o.id })); setOpen(null); }}
          className={`ms-press rounded-lg px-2.5 py-1.5 font-mono text-[12px] font-black ${chosen[f.id] === o.id ? 'bg-[#7fd8ff] text-[#0b1220]' : 'bg-white/[0.06] text-white/85'}`}>{o.label}</button>)}
      </div>; })()}
      <p data-filter-left={left} className="mt-3 font-mono text-[12px] font-black text-white/55">{left.toLocaleString()}줄{hits.length > show && n > 0 ? ' · 거름을 더 골라요' : n === 0 ? ' · 거름을 골라 줄여요' : ''}</p>
      {n > 0 && hits.length > 0 && hits.length <= show && <div className="mt-1.5 overflow-x-auto rounded-xl ring-1 ring-white/10">
        <table className="min-w-full font-mono text-[11.5px]">
          <thead><tr className="bg-white/[0.06] text-left text-white/55">{filter.columns.map((c) => <th key={c} className="whitespace-nowrap px-2 py-1.5 font-black">{c}</th>)}</tr></thead>
          <tbody>{hits.map((r) => <tr key={r.id} data-filter-row={r.id} onClick={() => void send(r.id)} className={`cursor-pointer border-t border-white/[0.06] ${picked === r.id ? 'bg-[#7fd8ff]/15' : 'hover:bg-white/[0.04]'}`}>
            {r.cells.map((c, i) => <td key={i} className="whitespace-nowrap px-2 py-1.5 font-bold text-white/85">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>}
      {n === 0 && <p data-filter-start className="mt-1.5 break-keep text-[12px] font-bold text-white/60">줄이 너무 많아 다 볼 수 없어요. 위의 거름 버튼을 눌러 줄여 봐요.</p>}
      {n > 0 && hits.length === 0 && <p className="mt-2 text-[12.5px] font-bold text-white/45">맞는 줄이 없어요. 거름 하나를 빼 봐요.</p>}
      {n > 0 && hits.length > 0 && hits.length <= show && <p className="mt-1.5 text-[11.5px] font-bold text-white/40">찾는 줄을 눌러요.</p>}
      <Verdict fb={fb} wrong="그 줄은 아닌 것 같아요." />
    </div>
  );
}
