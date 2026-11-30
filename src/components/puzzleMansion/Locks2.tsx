"use client";

// EP.2's lock screens beyond the number lock: the phone box (match each door to its owner), a 3×3 pattern phone, and
// the 시간 보정 slider. Each only sends what the player chose; the server checks it (ms_try). Pictures are drawn here
// in code (no image holds an answer).
import { useRef, useState } from 'react';
import { BookOpen, Check, RotateCcw } from 'lucide-react';
import type { Episode2, LockSpec, Reveal } from '@/lib/missingStudy/types';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { Padlock, type LockFeedback } from '../missingStudy/Locks';
import { type CipherSetting, decodeHangul, settingCode } from '@/lib/missingStudy/hangulCipher';

const GOLD = '#d4b06a';

function RulesButton({ onRules }: { onRules?: () => void }) {
  if (!onRules) return null;
  return <button type="button" onClick={() => { play('tap'); onRules(); }} className="ms-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><BookOpen size={13} />규칙</button>;
}

function Note({ state, wrong }: { state: LockFeedback; wrong: string }) {
  return <p className={`min-h-[18px] text-center text-[12px] font-black ${state === 'wrong' ? 'text-[#ff9a9a]' : state === 'open' ? 'text-[#8ff0c0]' : 'text-white/50'}`}>
    {state === 'wrong' ? wrong : state === 'open' ? '열렸다' : state === 'slow' ? '잠깐, 천천히 다시' : state === 'busy' ? '확인 중…' : ''}</p>;
}

// ── The phone box ───────────────────────────────────────────────────────────────────────────────────────────────────
export function OwnersLock({ spec, ep, onSubmit, onRules }: { spec: LockSpec; ep: Episode2; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [pick, setPick] = useState<Record<number, string>>({});
  const [open, setOpen] = useState<number | null>(null);
  const [state, setState] = useState<LockFeedback>('idle');
  const full = ep.phonebox.every((d) => pick[d.slot]);
  const send = async () => {
    setState('busy');
    const r = await onSubmit(ep.phonebox.map((d) => pick[d.slot]).join(' '));
    setState(r);
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); window.setTimeout(() => setState('idle'), 1100); }
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); }
    if (r === 'slow') window.setTimeout(() => setState('idle'), 900);
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <Padlock state={state} small />
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className={`grid w-full max-w-[360px] grid-cols-3 gap-2 ${state === 'wrong' ? 'ms-shake' : ''}`}>
        {ep.phonebox.map((d) => {
          const who = ep.owners.find((o) => o.id === pick[d.slot]);
          return (
            <button key={d.slot} type="button" onClick={() => { play('tap'); setOpen(d.slot); }}
              className={`ms-press flex aspect-[3/4] flex-col items-center justify-between rounded-xl border-2 p-2 text-center ${open === d.slot ? 'border-[#d4b06a]' : 'border-[#6b4a2a]'}`} style={{ background: 'linear-gradient(180deg,#5a3d24,#3b2716)' }}>
              <span className="font-mono text-[10px] font-black text-white/50">{d.slot}</span>
              {d.slot === 4 ? <StarPicture path={ep.starPattern} size={46} /> : <span className="text-[30px] leading-none" aria-hidden>{d.icon}</span>}
              <span className="text-[10px] font-bold leading-tight text-white/70">{d.picture}</span>
              <span className={`w-full truncate rounded-md px-1 py-0.5 text-[11px] font-black ${who ? 'bg-[#d4b06a] text-[#1d160f]' : 'bg-black/30 text-white/35'}`}>{who?.label ?? '주인?'}</span>
            </button>
          );
        })}
      </div>
      {open !== null && <div className="ms-fade-up w-full max-w-[360px] rounded-2xl bg-white/[.06] p-3 ring-1 ring-white/10">
        <p className="text-[12px] font-black text-white/60">{open}번 칸의 주인은?</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{ep.owners.map((o) => {
          const used = Object.entries(pick).some(([k, v]) => v === o.id && Number(k) !== open);
          return <button key={o.id} type="button" onClick={() => { play('tap'); setPick((p) => ({ ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== o.id)), [open]: o.id })); setOpen(null); }}
            className={`rounded-full px-3 py-1.5 text-[12.5px] font-black ring-1 ${pick[open] === o.id ? 'bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]' : used ? 'bg-white/5 text-white/35 ring-white/10' : 'bg-white/10 text-white ring-white/15'}`}>{o.label}</button>;
        })}</div>
      </div>}
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" onClick={() => setPick({})} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><RotateCcw size={12} />다시</button>
        <button type="button" disabled={!full || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />열기</button>
      </div>
      <Note state={state} wrong="딸깍… 열리지 않는다. 주인이 틀린 칸이 있다." />
    </div>
  );
}

// ── The star (the phone box's 4th door, the star box's lid) ─────────────────────────────────────────────────────────
const DOT = (n: number) => ({ x: ((n - 1) % 3) * 40 + 20, y: Math.floor((n - 1) / 3) * 40 + 20 });
export function StarPicture({ path, size = 64 }: { path: number[]; size?: number }) {
  const pts = path.map(DOT);
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-label="별 무늬">
      <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#f3d9a8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[0].x} cy={pts[0].y} r="7" fill="#f3d9a8" />
      <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="9" fill="none" stroke="#f3d9a8" strokeWidth="3.5" />
    </svg>
  );
}

// ── A 3×3 pattern phone ────────────────────────────────────────────────────────────────────────────────────────────
/** The dot between two dots on a line (1–3 → 2, 1–9 → 5…), or 0. */
const between = (a: number, b: number) => {
  const A = DOT(a), B = DOT(b);
  const m = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  const n = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((k) => { const p = DOT(k); return p.x === m.x && p.y === m.y; });
  return n && n !== a && n !== b ? n : 0;
};

export function PatternLock({ spec, owner, onSubmit, onRules, hint }: { spec: LockSpec; owner: string; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void; hint?: number[] }) {
  const [path, setPath] = useState<number[]>([]);
  const [state, setState] = useState<LockFeedback>('idle');
  const [showHint, setShowHint] = useState(false);
  const box = useRef<SVGSVGElement>(null);
  const drawing = useRef(false);
  const add = (n: number) => setPath((p) => {
    if (p.includes(n)) return p;
    const mid = p.length ? between(p[p.length - 1], n) : 0;
    buzz(6);
    return mid && !p.includes(mid) ? [...p, mid, n] : [...p, n];
  });
  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 120, y = ((e.clientY - r.top) / r.height) * 120;
    return [1, 2, 3, 4, 5, 6, 7, 8, 9].find((k) => { const p = DOT(k); return Math.hypot(p.x - x, p.y - y) < 15; }) ?? 0;
  };
  const finish = async () => {
    drawing.current = false;
    if (path.length < 4) { setPath([]); return; }
    setState('busy');
    const r = await onSubmit(path.join(''));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => { setState('idle'); setPath([]); }, 900);
  };
  const pts = path.map(DOT);
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-[12px] font-black tracking-[0.18em] text-white/50">{owner}</p>
      <p className="font-mono text-[44px] font-black leading-none text-white/90">09:00</p>
      <p className="text-[12.5px] font-bold text-white/60">{spec.prompt}</p>
      <svg ref={box} viewBox="0 0 120 120" className={`w-[240px] touch-none select-none ${state === 'wrong' ? 'ms-shake' : ''}`}
        onPointerDown={(e) => { if (state !== 'idle') return; drawing.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); setPath([]); const n = at(e); if (n) add(n); }}
        onPointerMove={(e) => { if (drawing.current) { const n = at(e); if (n) add(n); } }}
        onPointerUp={() => { if (drawing.current) void finish(); }}>
        {pts.length > 1 && <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={state === 'wrong' ? '#ff7a7a' : state === 'open' ? '#8ff0c0' : '#ffffff'} strokeOpacity=".85" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => { const p = DOT(k); const on = path.includes(k);
          return <g key={k}><circle cx={p.x} cy={p.y} r="13" fill="transparent" /><circle cx={p.x} cy={p.y} r={on ? 6 : 4.5} fill={on ? '#fff' : 'rgba(255,255,255,.55)'} /></g>; })}
      </svg>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        {hint && <button type="button" onClick={() => setShowHint((v) => !v)} className="ms-press rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15">보관함 칸 그림</button>}
      </div>
      {showHint && hint && <div className="ms-fade-up rounded-2xl bg-[#3b2716] p-2 ring-1 ring-[#6b4a2a]"><StarPicture path={hint} size={88} /></div>}
      <Note state={state} wrong="패턴이 맞지 않아요" />
    </div>
  );
}

// ── 시간 보정: slide the housekeeper's times onto the machine's ─────────────────────────────────────────────────────
const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;

export function TimeFix({ spec, rows, onSubmit, onRules }: { spec: LockSpec; rows: NonNullable<Reveal['timefix']>; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const ROWS = rows.said, MACHINE = rows.machine;
  const anchor = MACHINE[0]?.at ?? 0;
  const [shift, setShift] = useState(0);
  const [state, setState] = useState<LockFeedback>('idle');
  const lo = 22 * 60 + 30, hi = 24 * 60 + 30;
  const pos = (m: number) => `${((m - lo) / (hi - lo)) * 100}%`;
  const send = async () => {
    setState('busy');
    const r = await onSubmit(shift < 0 ? `m${-shift}` : shift > 0 ? `p${shift}` : 'z0');
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex w-full max-w-[400px] flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className={`relative w-full rounded-2xl bg-white/[.05] p-3 ring-1 ring-white/10 ${state === 'wrong' ? 'ms-shake' : ''}`}>
        <div className="relative h-5 font-mono text-[10px] font-bold text-white/40">{[22 * 60 + 30, 23 * 60, 23 * 60 + 30, 24 * 60, 24 * 60 + 30].map((m) => <span key={m} className="absolute -translate-x-1/2" style={{ left: pos(m) }}>{hm(m)}</span>)}</div>
        <p className="mt-2 text-[10.5px] font-black tracking-[0.14em] text-[#8fd1ff]">기계 기록 · 틀리지 않는다</p>
        {MACHINE.map((x) => <div key={x.text} className="relative mt-1 h-8 rounded-lg bg-[#8fd1ff]/10"><span className="absolute top-1/2 h-6 w-1 -translate-y-1/2 rounded bg-[#8fd1ff]" style={{ left: pos(x.at) }} /><span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11.5px] font-bold text-[#cfe9ff]">{hm(x.at)} {x.text}</span></div>)}
        <p className="mt-3 text-[10.5px] font-black tracking-[0.14em] text-[#ffd98a]">안가정부의 진술 · 그녀가 본 시계로</p>
        {ROWS.map((x) => { const m = x.at + shift; const on = shift !== 0 && !!x.anchor && Math.abs(m - anchor) <= 3;
          return <div key={x.text} className="relative mt-1 h-8 rounded-lg bg-[#ffd98a]/8"><span className={`absolute top-1/2 h-6 w-1 -translate-y-1/2 rounded transition-all ${on ? 'bg-[#8ff0c0]' : 'bg-[#ffd98a]'}`} style={{ left: pos(m) }} /><span className="absolute left-2 top-1/2 -translate-y-1/2 truncate pr-2 text-[11.5px] font-bold text-white/80">{hm(m)} {x.text}</span></div>; })}
      </div>
      <div className="w-full">
        <input type="range" min={-60} max={60} step={5} value={shift} onChange={(e) => { setShift(Number(e.target.value)); buzz(3); }} aria-label="진술 시각 옮기기" className="w-full accent-[#d4b06a]" />
        <p className="text-center font-mono text-[13px] font-black text-white/80">{shift === 0 ? '그대로' : `${shift > 0 ? '+' : '−'}${Math.abs(shift)}분`}</p>
      </div>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />이대로 맞추기</button>
      </div>
      <Note state={state} wrong="기록과 겹치지 않는다 · +30초" />
    </div>
  );
}

// ── 회장의 숫자 금고: a 4×4 mini sudoku; the gold diagonal is the code ──────────────────────────────────────────────
/** A scribble card's rows ("4 2 · 3") as pencil marks over the board (0 = none). */
export const pencilOf = (rows?: [string, string][]) => (rows ?? []).slice(0, 4).flatMap(([, r]) => r.split(/\s+/).slice(0, 4).map((x) => (/^[1-4]$/.test(x) ? Number(x) : 0)));

export function SafeLock({ spec, givens, pencil, onSubmit, onRules }: { spec: LockSpec; givens: number[]; pencil?: number[]; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [cells, setCells] = useState<number[]>(() => [...givens]);
  const [usePencil, setUsePencil] = useState(false);
  const [state, setState] = useState<LockFeedback>('idle');
  const full = cells.every((v) => v > 0);
  const clash = (i: number) => {
    const v = cells[i]; if (!v) return false;
    const r = Math.floor(i / 4), c = i % 4, br = r - (r % 2), bc = c - (c % 2);
    for (let k = 0; k < 16; k++) {
      if (k === i || cells[k] !== v) continue;
      const kr = Math.floor(k / 4), kc = k % 4;
      if (kr === r || kc === c || (kr - (kr % 2) === br && kc - (kc % 2) === bc)) return true;
    }
    return false;
  };
  const good = full && cells.every((_, i) => !clash(i));
  const tapCell = (i: number) => {
    if (givens[i] || state === 'busy' || state === 'open') return;
    play('type'); buzz(4);
    setCells((p) => { const n = [...p]; n[i] = (n[i] % 4) + 1; return n; });
  };
  const send = async () => {
    setState('busy');
    const r = await onSubmit([0, 5, 10, 15].map((i) => cells[i]).join(''));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <Padlock state={state} small />
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className={`grid grid-cols-4 overflow-hidden rounded-xl border-2 border-[#6b4a2a] bg-[#2b1d12] ${state === 'wrong' ? 'ms-shake' : ''}`}>
        {cells.map((v, i) => {
          const r = Math.floor(i / 4), c = i % 4, diag = r === c;
          const p = usePencil && !v ? pencil?.[i] : 0;
          return <button key={i} type="button" onClick={() => tapCell(i)} aria-label={`${r + 1}줄 ${c + 1}칸`}
            className={`grid h-16 w-16 place-items-center font-mono text-[26px] font-black ${c === 1 ? 'border-r-2 border-r-[#6b4a2a]' : 'border-r border-r-white/10'} ${r === 1 ? 'border-b-2 border-b-[#6b4a2a]' : 'border-b border-b-white/10'} ${diag ? 'bg-[#d4b06a]/15 shadow-[inset_0_0_0_2px_rgba(212,176,106,.55)]' : ''} ${givens[i] ? 'text-[#ffe29a]' : clash(i) ? 'text-[#ff9a9a]' : 'text-white'}`}>
            {v || (p ? <span className="font-serif text-[20px] font-bold text-white/35">{p}</span> : '')}
          </button>;
        })}
      </div>
      <p className="text-center text-[11.5px] font-bold text-white/50">칸을 누를 때마다 1 → 2 → 3 → 4. 가로·세로·굵은 칸에 같은 숫자 없이. 금빛 대각선이 번호다.</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <RulesButton onRules={onRules} />
        {pencil?.some(Boolean) && <button type="button" onClick={() => setUsePencil((v) => !v)} aria-pressed={usePencil} className={`ms-press rounded-full px-3 py-1.5 text-[12px] font-black ring-1 ${usePencil ? 'bg-white/20 ring-white/40' : 'bg-white/10 ring-white/15'}`}>낙서 대어 보기</button>}
        <button type="button" onClick={() => setCells([...givens])} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><RotateCcw size={12} />처음으로</button>
        <button type="button" disabled={!good || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />금고 열기</button>
      </div>
      <Note state={state} wrong="딸깍… 열리지 않는다" />
    </div>
  );
}

// ── 암호 쪽지 (우체통 상자): two dials, the table (거울 / 밀기) and the steps; the notes read themselves ──────────────
// The coded lines come from the server with the mailbox. A wrong setting only shows scrambled text (no penalty); the
// setting that reads the notes is what opens the lock.
export function CipherLock({ spec, data, stage, onSubmit, onRules }: { spec: LockSpec; data: NonNullable<Reveal['cipher']>; stage: 1 | 2; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [mode, setMode] = useState<'mirror' | 'shift'>('shift');
  const [n, setN] = useState(0);
  const [state, setState] = useState<LockFeedback>('idle');
  const setting: CipherSetting = mode === 'mirror' ? { mode } : { mode, n };
  const notes = data.notes.filter((x) => x.stage === stage || (stage === 1 && x.stage === 0));
  const send = async () => {
    setState('busy');
    const r = await onSubmit(settingCode(setting));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className="flex w-full items-center justify-center gap-2">
        <span className="inline-flex overflow-hidden rounded-xl ring-1 ring-white/15">{(['mirror', 'shift'] as const).map((m) => (
          <button key={m} type="button" onClick={() => { play('tap'); setMode(m); }} className={`px-4 py-2 text-[13px] font-black ${mode === m ? 'bg-[#d4b06a] text-[#1d160f]' : 'text-white/70'}`}>{m === 'mirror' ? '거울' : '밀기'}</button>))}</span>
        {mode === 'shift' && <span className="inline-flex items-center gap-1 rounded-xl bg-white/[.06] px-1 ring-1 ring-white/15">
          <button type="button" onClick={() => { play('tap'); setN((v) => (v + 13) % 14); }} aria-label="한 칸 덜" className="h-9 w-9 text-[18px] font-black">−</button>
          <span className="w-12 text-center font-mono text-[15px] font-black">{n}칸</span>
          <button type="button" onClick={() => { play('tap'); setN((v) => (v + 1) % 14); }} aria-label="한 칸 더" className="h-9 w-9 text-[18px] font-black">+</button>
        </span>}
      </div>
      <div className="w-full space-y-1.5">{notes.map((x) => (
        <div key={x.id} className="rounded-xl bg-[#f6eedd] px-3 py-2 font-serif text-[#33271d]">
          <p className="font-mono text-[10.5px] font-bold text-[#7a6a54]">{x.date}</p>
          <p className="text-[12.5px] tracking-[0.08em] text-[#33271d]/55">{x.coded}</p>
          <p className="mt-0.5 text-[15px] font-bold">{decodeHangul(x.coded, setting)}</p>
        </div>
      ))}</div>
      {data.key && <p className="rounded-xl bg-white/[.05] px-3 py-2 text-[12.5px] font-bold text-white/70 ring-1 ring-white/10">{data.key}</p>}
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />이렇게 읽힌다</button>
      </div>
      <Note state={state} wrong="뜻이 통하지 않는다" />
    </div>
  );
}
