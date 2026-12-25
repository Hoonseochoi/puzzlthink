"use client";

// EP.2's lock screens beyond the number lock: the phone box (match each door to its owner), a 3×3 pattern phone, and
// the 시간 보정 slider. Each only sends what the player chose; the server checks it (ms_try). Pictures are drawn here
// in code, except the spot-the-difference pair when the episode's data names two pictures.
import { Fragment, useContext, useEffect, useRef, useState } from 'react';
import { BookOpen, Check, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { Episode2, LockSpec, Reveal, SceneThing, SpotZone } from '@/lib/missingStudy/types';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { CardArtContext } from '@/lib/missingStudy/cardArt';
import { CAST2 } from '@/lib/missingStudy/cast2';
import { Padlock, type LockFeedback } from '../missingStudy/Locks';
import { type CipherSetting, decodeHangul, settingCode } from '@/lib/missingStudy/hangulCipher';
import { decodeLatin, latinCode } from '@/lib/missingStudy/latinCipher';
import { type GyulCard, isHap } from '@/lib/gyulhap';
import { GyulCardView } from '../gyulhap/GyulhapParts';
import { type BlockStackPuzzle, isSolved as blockSolved } from '@/lib/blockstack';
import { isMagic } from '@/lib/magicswap';
import { liveTruth } from '@/lib/propositionGo';
import { Portrait } from '../missingStudy/Cast';
import BlockStackBoard from '../logic/BlockStackBoard';
import { crimeLang, say, sayAll, sayX } from '@/lib/missingStudy/say';

const GOLD = '#d4b06a';

export function RulesButton({ onRules }: { onRules?: () => void }) {
  if (!onRules) return null;
  return <button type="button" onClick={() => { play('tap'); onRules(); }} className="ms-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><BookOpen size={13} />{say('규칙')}</button>;
}

export function Note({ state, wrong }: { state: LockFeedback; wrong: string }) {
  return <p className={`min-h-[18px] text-center text-[12px] font-black ${state === 'wrong' ? 'text-[#ff9a9a]' : state === 'open' ? 'text-[#8ff0c0]' : 'text-white/50'}`}>
    {state === 'wrong' ? wrong : state === 'open' ? say('열렸다') : state === 'slow' ? say('잠깐, 천천히 다시') : state === 'busy' ? say('확인 중…') : ''}</p>;
}

// ── The phone box ───────────────────────────────────────────────────────────────────────────────────────────────────
// Meant to be worked out, not guessed: each door's picture is its owner's thing, and every owner's job is on the chip
// (from the cast), so act 1 settles it. A wrong try costs time on the server; after two, the hint is pointed to.
const OWNER_ROLE: Record<string, string> = { me: '탐정 (나)' };
const roleOf = (id: string) => sayAll(OWNER_ROLE)[id] ?? say((CAST2 as Record<string, { role: string } | undefined>)[id]?.role ?? '');

/** The phone box: a picture on each door, and its owner to pick. The chairman's note on the box (a card the player
 *  reads first, `note`) says whose each picture is; a wrong try says how many doors were right (the server's score). */
export function OwnersLock({ spec, ep, onSubmit, onRules, note, onNote }: { spec: LockSpec; ep: Episode2; onSubmit: (code: string) => Promise<{ fb: LockFeedback; score?: { p: number } }>; onRules?: () => void;
  note?: { title: string; lines: string[] } | null; onNote?: () => void }) {
  const [pick, setPick] = useState<Record<number, string>>({});
  const [open, setOpen] = useState<number | null>(null);
  const [state, setState] = useState<LockFeedback>('idle');
  const [misses, setMisses] = useState(0);
  const [right, setRight] = useState<number | null>(null);
  const full = ep.phonebox.every((d) => pick[d.slot]);
  const penalty = Math.round((spec.wrongMs ?? 30000) / 1000);
  const send = async () => {
    setState('busy');
    const { fb: r, score } = await onSubmit(ep.phonebox.map((d) => pick[d.slot]).join(' '));
    setState(r);
    setRight(r === 'wrong' && typeof score?.p === 'number' ? score.p : null);
    if (r === 'wrong') { setMisses((n) => n + 1); play('wrong'); buzz([60, 40, 60]); window.setTimeout(() => setState('idle'), 1100); }
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); }
    if (r === 'slow') window.setTimeout(() => setState('idle'), 900);
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <Padlock state={state} small />
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {/* the note on the box: once read, it stays here, so every pair can be worked out on this screen */}
      {note ? <div className="w-full max-w-[360px] rounded-xl bg-[#f6eedd] px-3.5 py-3 font-serif text-[#33271d] shadow-[0_6px_14px_rgba(0,0,0,.35)] [transform:rotate(-.6deg)]">
          <p className="font-sans text-[10.5px] font-black tracking-[0.18em] text-[#8a5c12]">{note.title}</p>
          <ul className="mt-1 space-y-0.5">{note.lines.map((l) => <li key={l} className="text-[13px] leading-6">{l}</li>)}</ul>
        </div>
        : <button type="button" onClick={onNote} className="ms-press ms-hot-glow w-full max-w-[360px] rounded-xl bg-[#f6eedd] px-3 py-2.5 text-center text-[13px] font-black text-[#33271d]">{say('보관함 위에 쪽지가 붙어 있다 · 먼저 읽기')}</button>}
      <p className="w-full max-w-[360px] rounded-xl bg-white/[.06] px-3 py-2 text-center text-[11.5px] font-bold leading-snug text-white/65 ring-1 ring-white/10">{sayX('칸 문의 그림은 {0}이에요. 쪽지를 보고 칸마다 주인을 고르세요.{1}틀리면 몇 칸이 맞았는지 알려 줘요 · {2}', <b className="text-white">{say('그 칸 주인의 물건')}</b>, <br />, <b className="text-[#ff9a9a]">{sayX('+{0}초', penalty)}</b>)}</p>
      <div className={`grid w-full max-w-[360px] grid-cols-3 gap-2 ${state === 'wrong' ? 'ms-shake' : ''}`}>
        {ep.phonebox.map((d) => {
          const who = ep.owners.find((o) => o.id === pick[d.slot]);
          return (
            <button key={d.slot} type="button" onClick={() => { play('tap'); setOpen(d.slot); }}
              className={`ms-press flex aspect-[3/4] flex-col items-center justify-between rounded-xl border-2 p-2 text-center ${open === d.slot ? 'border-[#d4b06a]' : 'border-[#6b4a2a]'}`} style={{ background: 'linear-gradient(180deg,#5a3d24,#3b2716)' }}>
              <span className="font-mono text-[10px] font-black text-white/50">{d.slot}</span>
              {d.slot === 4 ? <StarPicture path={ep.starPattern} size={46} /> : <span className="text-[30px] leading-none" aria-hidden>{d.icon}</span>}
              <span className="text-[10px] font-bold leading-tight text-white/70">{d.picture}</span>
              <span className={`w-full truncate rounded-md px-1 py-0.5 text-[11px] font-black ${who ? 'bg-[#d4b06a] text-[#1d160f]' : 'bg-black/30 text-white/35'}`}>{who?.label ?? say('주인?')}</span>
            </button>
          );
        })}
      </div>
      {open !== null && <div className="ms-fade-up w-full max-w-[360px] rounded-2xl bg-white/[.06] p-3 ring-1 ring-white/10">
        <p className="text-[12px] font-black text-white/60">{sayX('{0}번 칸의 주인은?', open)}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">{ep.owners.map((o) => {
          const used = Object.entries(pick).some(([k, v]) => v === o.id && Number(k) !== open);
          return <button key={o.id} type="button" onClick={() => { play('tap'); setPick((p) => ({ ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== o.id)), [open]: o.id })); setOpen(null); }}
            className={`flex flex-col items-start rounded-xl px-3 py-1.5 text-left ring-1 ${pick[open] === o.id ? 'bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]' : used ? 'bg-white/5 text-white/35 ring-white/10' : 'bg-white/10 text-white ring-white/15'}`}>
            <span className="text-[12.5px] font-black leading-tight">{o.label}</span>{roleOf(o.id) && <span className="text-[10px] font-bold leading-tight opacity-70">{roleOf(o.id)}</span>}</button>;
        })}</div>
      </div>}
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" onClick={() => setPick({})} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><RotateCcw size={12} />{say('다시')}</button>
        <button type="button" disabled={!full || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('열기')}</button>
      </div>
      <Note state={state} wrong={right !== null ? say('딸깍… 열리지 않는다. 여섯 칸 중 {0}칸이 맞다. (+{1}초)', right, penalty) : say('딸깍… 열리지 않는다. 주인이 틀린 칸이 있다. (+{0}초)', penalty)} />
      {right !== null && state === 'idle' && <p className="ms-fade-up text-center text-[12px] font-black text-[#ffe29a]">{sayX('방금 고른 것 중 {0}칸이 맞았다', right)}</p>}
      {misses >= 2 && state === 'idle' && <p className="ms-fade-up max-w-[360px] text-center text-[11.5px] font-bold leading-snug text-[#ffe29a]/85">{say('막혔다면 위의 💡 힌트를 열어 보세요. 1단계는 무료예요.')}</p>}
    </div>
  );
}

// ── The star (the phone box's 4th door, the star box's lid) ─────────────────────────────────────────────────────────
const DOT = (n: number) => ({ x: ((n - 1) % 3) * 40 + 20, y: Math.floor((n - 1) / 3) * 40 + 20 });
export function StarPicture({ path, size = 64 }: { path: number[]; size?: number }) {
  const pts = path.map(DOT);
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-label={say('별 무늬')}>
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
      {hint && <p className="-mt-1 text-[11px] font-bold text-white/45">{say('화면에 늘 그리던 손자국이 희미하게 남아 있다')}</p>}
      <svg ref={box} viewBox="0 0 120 120" className={`w-[240px] touch-none select-none ${state === 'wrong' ? 'ms-shake' : ''}`}
        onPointerDown={(e) => { if (state !== 'idle') return; drawing.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); setPath([]); const n = at(e); if (n) add(n); }}
        onPointerMove={(e) => { if (drawing.current) { const n = at(e); if (n) add(n); } }}
        onPointerUp={() => { if (drawing.current) void finish(); }}>
        {/* the finger's smudge on the glass from drawing the same star every day, faint under the dots (owner's
            playtests: 11 wrong tries on a copy lock) */}
        {hint && <defs><filter id="ms-smudge" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" /></filter></defs>}
        {hint && <g opacity=".22" filter="url(#ms-smudge)" aria-hidden><polyline points={hint.map((n) => `${DOT(n).x},${DOT(n).y}`).join(' ')} fill="none" stroke="#f3d9a8" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={DOT(hint[0]).x} cy={DOT(hint[0]).y} r="9" fill="#f3d9a8" /><circle cx={DOT(hint[hint.length - 1]).x} cy={DOT(hint[hint.length - 1]).y} r="11" fill="none" stroke="#f3d9a8" strokeWidth="3" /></g>}
        {pts.length > 1 && <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={state === 'wrong' ? '#ff7a7a' : state === 'open' ? '#8ff0c0' : '#ffffff'} strokeOpacity=".85" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => { const p = DOT(k); const on = path.includes(k);
          return <g key={k}><circle cx={p.x} cy={p.y} r="13" fill="transparent" /><circle cx={p.x} cy={p.y} r={on ? 6 : 4.5} fill={on ? '#fff' : 'rgba(255,255,255,.55)'} /></g>; })}
      </svg>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        {hint && <button type="button" onClick={() => setShowHint((v) => !v)} className="ms-press rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15">{say('보관함 칸 그림')}</button>}
      </div>
      {showHint && hint && <div className="ms-fade-up rounded-2xl bg-[#3b2716] p-2 ring-1 ring-[#6b4a2a]"><StarPicture path={hint} size={88} /></div>}
      <Note state={state} wrong={say('패턴이 맞지 않아요')} />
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
        <p className="mt-2 text-[10.5px] font-black tracking-[0.14em] text-[#8fd1ff]">{say('기계 기록 · 틀리지 않는다')}</p>
        {MACHINE.map((x) => <div key={x.text} className="relative mt-1 h-8 rounded-lg bg-[#8fd1ff]/10"><span className="absolute top-1/2 h-6 w-1 -translate-y-1/2 rounded bg-[#8fd1ff]" style={{ left: pos(x.at) }} /><span className="absolute left-2 top-1/2 -translate-y-1/2 text-[11.5px] font-bold text-[#cfe9ff]">{hm(x.at)} {x.text}</span></div>)}
        <p className="mt-3 text-[10.5px] font-black tracking-[0.14em] text-[#ffd98a]">{say('안가정부의 진술 · 그녀가 본 시계로')}</p>
        {ROWS.map((x) => { const m = x.at + shift; const on = shift !== 0 && !!x.anchor && Math.abs(m - anchor) <= 3;
          return <div key={x.text} className="relative mt-1 h-8 rounded-lg bg-[#ffd98a]/8"><span className={`absolute top-1/2 h-6 w-1 -translate-y-1/2 rounded transition-all ${on ? 'bg-[#8ff0c0]' : 'bg-[#ffd98a]'}`} style={{ left: pos(m) }} /><span className="absolute left-2 top-1/2 -translate-y-1/2 truncate pr-2 text-[11.5px] font-bold text-white/80">{hm(m)} {x.text}</span></div>; })}
      </div>
      <div className="w-full">
        <input type="range" min={-60} max={60} step={5} value={shift} onChange={(e) => { setShift(Number(e.target.value)); buzz(3); }} aria-label={say('진술 시각 옮기기')} className="w-full accent-[#d4b06a]" />
        <p className="text-center font-mono text-[13px] font-black text-white/80">{shift === 0 ? say('그대로') : say('{0}{1}분', shift > 0 ? '+' : '−', Math.abs(shift))}</p>
      </div>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('이대로 맞추기')}</button>
      </div>
      <Note state={state} wrong={say('기록과 겹치지 않는다 · +30초')} />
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
          return <button key={i} type="button" onClick={() => tapCell(i)} aria-label={say('{0}줄 {1}칸', r + 1, c + 1)}
            className={`grid h-16 w-16 place-items-center font-mono text-[26px] font-black ${c === 1 ? 'border-r-2 border-r-[#6b4a2a]' : 'border-r border-r-white/10'} ${r === 1 ? 'border-b-2 border-b-[#6b4a2a]' : 'border-b border-b-white/10'} ${diag ? 'bg-[#d4b06a]/15 shadow-[inset_0_0_0_2px_rgba(212,176,106,.55)]' : ''} ${givens[i] ? 'text-[#ffe29a]' : clash(i) ? 'text-[#ff9a9a]' : 'text-white'}`}>
            {v || (p ? <span className="font-serif text-[20px] font-bold text-white/35">{p}</span> : '')}
          </button>;
        })}
      </div>
      <p className="text-center text-[11.5px] font-bold text-white/50">{say('칸을 누를 때마다 1 → 2 → 3 → 4. 가로·세로·굵은 칸에 같은 숫자 없이. 금빛 대각선이 번호다.')}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <RulesButton onRules={onRules} />
        {pencil?.some(Boolean) && <button type="button" onClick={() => setUsePencil((v) => !v)} aria-pressed={usePencil} className={`ms-press rounded-full px-3 py-1.5 text-[12px] font-black ring-1 ${usePencil ? 'bg-white/20 ring-white/40' : 'bg-white/10 ring-white/15'}`}>{say('낙서 대어 보기')}</button>}
        <button type="button" onClick={() => setCells([...givens])} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><RotateCcw size={12} />{say('처음으로')}</button>
        <button type="button" disabled={!good || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('금고 열기')}</button>
      </div>
      <Note state={state} wrong={say('딸깍… 열리지 않는다')} />
    </div>
  );
}

// ── 암호 쪽지 (우체통 상자): each stage shows only its own tool; the notes read themselves ──────────────────────────
// Stage 1 holds the lid's table up to a mirror (one switch); stage 2 shifts by the key word (one dial). Owner 12/12:
// both tools on both stages left players unsure whether to press 거울 or turn 밀기. The coded lines come from the
// server with the mailbox; a wrong setting only shows scrambled text (no penalty), and the reading setting opens it.
export function CipherLock({ spec, data, stage, onSubmit, onRules }: { spec: LockSpec; data: NonNullable<Reveal['cipher']>; stage: 1 | 2; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [mirrored, setMirrored] = useState(false);
  const [n, setN] = useState(0);
  const [state, setState] = useState<LockFeedback>('idle');
  // 14 basic consonants in Korean, 26 letters in English
  const en = crimeLang() === 'en', size = en ? 26 : 14;
  const setting: CipherSetting = stage === 1 ? (mirrored ? { mode: 'mirror' } : { mode: 'shift', n: 0 }) : { mode: 'shift', n };
  const notes = data.notes.filter((x) => x.stage === stage || (stage === 1 && x.stage === 0));
  const send = async () => {
    setState('busy');
    const r = await onSubmit((en ? latinCode : settingCode)(setting));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className="flex w-full items-center justify-center gap-2">
        {stage === 1 && <button type="button" aria-pressed={mirrored} onClick={() => { play('tap'); setMirrored((v) => !v); }}
          className={`ms-press rounded-xl px-4 py-2 text-[13px] font-black ring-1 ${mirrored ? 'bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]' : 'text-white/80 ring-white/25'}`}>{mirrored ? say('거울에 비춰 보는 중') : say('쪽지를 거울에 비춰 보기')}</button>}
        {stage === 2 && <span className="inline-flex items-center gap-1 rounded-xl bg-white/[.06] px-1 ring-1 ring-white/15">
          <span className="pl-2 text-[12px] font-black text-white/70">{say('밀기')}</span>
          <button type="button" onClick={() => { play('tap'); setN((v) => (v + size - 1) % size); }} aria-label={say('한 칸 덜')} className="h-9 w-9 text-[18px] font-black">−</button>
          <span className="w-12 text-center font-mono text-[15px] font-black">{sayX('{0}칸', n)}</span>
          <button type="button" onClick={() => { play('tap'); setN((v) => (v + 1) % size); }} aria-label={say('한 칸 더')} className="h-9 w-9 text-[18px] font-black">+</button>
        </span>}
      </div>
      <div className="w-full space-y-1.5">{notes.map((x) => (
        <div key={x.id} className="rounded-xl bg-[#f6eedd] px-3 py-2 font-serif text-[#33271d]">
          <p className="font-mono text-[10.5px] font-bold text-[#7a6a54]">{x.date}</p>
          <p className="text-[12.5px] tracking-[0.08em] text-[#33271d]/55">{x.coded}</p>
          <p className="mt-0.5 text-[15px] font-bold">{(en ? decodeLatin : decodeHangul)(x.coded, setting)}</p>
        </div>
      ))}</div>
      {data.key && <p className="rounded-xl bg-white/[.05] px-3 py-2 text-[12.5px] font-bold text-white/70 ring-1 ring-white/10">{data.key}</p>}
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('이렇게 읽힌다')}</button>
      </div>
      <Note state={state} wrong={say('뜻이 통하지 않는다')} />
    </div>
  );
}

// ── 회장 폰: the 결합 lock screen (bible 18-3) — find every 합 in a row, then 「결!」 ─────────────────────────────────
// Three cards whose shape, colour and background are each all the same or all different make a 합. A found 합 rings
// its cards (a card in two 합 gets two rings); a wrong three clears every ring and the count starts again. With all
// of them found, 「결!」 sends the 합 (slots 1–9) to the server.
const HAP_RING = ['#ffd56a', '#8fd1ff', '#ff8fb1', '#8ff0c0'];
export function GyulhapLock({ spec, cards, need, onSubmit, onRules }: { spec: LockSpec; cards: GyulCard[]; need: number; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [found, setFound] = useState<number[][]>([]);
  const [picks, setPicks] = useState<number[]>([]);
  const [state, setState] = useState<LockFeedback>('idle');
  const [flash, setFlash] = useState<'hap' | 'miss' | null>(null);
  // owner 12/14: a wrong three says which of shape · colour · background broke the rule (two alike, one not)
  const [why, setWhy] = useState('');
  const tapCard = (i: number) => {
    if (state !== 'idle') return;
    play('tap');
    const next = picks.includes(i) ? picks.filter((x) => x !== i) : [...picks, i];
    if (next.length < 3) { setPicks(next); return; }
    const hap = [...next].sort((a, b) => a - b);
    setPicks([]);
    if (found.some((h) => h.join() === hap.join())) return; // a 합 already found: ignored
    const ok = isHap(hap.map((k) => cards[k]));
    if (ok) { setFound((f) => [...f, hap]); setFlash('hap'); play('clue'); buzz(15); }
    // owner 12/12: a wrong pick no longer wipes the 합 already found; only the three just picked let go
    else {
      const three = hap.map((k) => cards[k]);
      const broke = (['shape', 'color', 'background'] as const).filter((a) => new Set(three.map((c) => c[a])).size === 2);
      setWhy(say('{0}이 둘만 같다', broke.map((a) => ({ shape: say('모양'), color: say('색'), background: say('배경') })[a]).join('·')));
      setFlash('miss'); play('wrong'); buzz([60, 40, 60]);
    }
    window.setTimeout(() => setFlash(null), ok ? 700 : 2200); // long enough to read why
  };
  const send = async () => {
    setState('busy');
    const r = await onSubmit(found.map((h) => h.map((k) => k + 1).join('')).sort().join(''));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') play('wrong');
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex flex-col items-center gap-3" style={{ ['--accent' as string]: GOLD, ['--accent-ink' as string]: '#1d160f' }}>
      <p className="text-[12px] font-black tracking-[0.18em] text-white/50">{say('최회장')}</p>
      <p className="font-mono text-[44px] font-black leading-none text-white/90">09:00</p>
      <p className="text-[12.5px] font-bold text-white/60">{spec.prompt}</p>
      <div className={`flex gap-2 ${flash === 'miss' ? 'ms-shake' : ''}`} aria-label={say('찾은 합 {0}/{1}', found.length, need)}>
        {Array.from({ length: need }, (_, i) => <span key={i} className="h-4 w-4 rounded-full ring-2" style={{ background: i < found.length ? HAP_RING[i] : 'transparent', boxShadow: `0 0 0 2px ${i < found.length ? HAP_RING[i] : 'rgba(255,255,255,.35)'}` }} />)}
      </div>
      <div className="grid w-[264px] grid-cols-3 gap-2.5">
        {cards.map((c, i) => {
          const rings = found.map((h, k) => (h.includes(i) ? HAP_RING[k] : null)).filter(Boolean) as string[];
          return <div key={i} className="rounded-[16px] p-[3px]" style={{ boxShadow: rings.map((col, k) => `0 0 0 ${3 + k * 3}px ${col}`).join(', ') || undefined }}>
            <GyulCardView card={c} index={i} selected={picks.includes(i)} onClick={() => tapCard(i)} />
          </div>;
        })}
      </div>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={found.length < need || state !== 'idle'} onClick={send} className="ms-press rounded-full px-6 py-2.5 text-[16px] font-black text-[#1d160f] disabled:opacity-35" style={{ background: GOLD }}>{say('결!')}</button>
      </div>
      <Note state={state} wrong={say('잠금이 풀리지 않는다')} />
      {flash === 'miss' && state === 'idle' && <p className="text-[12px] font-black text-[#ff9a9a]">{sayX('합이 아니다 · {0}', why)}</p>}
    </div>
  );
}

// ── 서재 책장의 블록 받침: the site's 블록쌓기 board, one 4×4 build with a glass block ──────────────────────────────
export function BlocksLock({ spec, puzzle, onSubmit, onRules }: { spec: LockSpec; puzzle: BlockStackPuzzle; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const len = puzzle.size * puzzle.size * puzzle.height;
  const [marks, setMarks] = useState<number[]>(() => new Array<number>(len).fill(0));
  const [state, setState] = useState<LockFeedback>('idle');
  const board = { kind: 'blockstack' as const, mode: 'glass' as const, size: puzzle.size, seed: 0, parts: [puzzle], answers: [], answer: [] };
  const solved = blockSolved(puzzle, marks);
  // owner 12/12: a first-time how-to (the site's board assumes you know 블록쌓기), kept closed once read
  // (a lock sheet only mounts in the browser, as the word lock's saved guesses below)
  const [howto, setHowto] = useState(() => { try { return !localStorage.getItem('pm-blocks-howto'); } catch { return false; } });
  const closeHowto = () => { setHowto(false); try { localStorage.setItem('pm-blocks-howto', '1'); } catch { /* full */ } };
  const send = async () => {
    setState('busy');
    const r = await onSubmit(marks.join(''));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {howto ? <div className="w-full rounded-2xl bg-[#f6eedd] px-3.5 py-3 text-[#2b2118] ring-2 ring-[#d4b06a]">
        <p className="text-[13.5px] font-black">{say('처음이라면 · 블록 쌓는 법')}</p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[12.5px] font-bold leading-snug">
          <li>{sayX('위쪽 다섯 그림은 완성된 블록 더미를 {0}에서 본 모습이에요. 그림을 누르면 그 방향이 판 가장자리에 빛나요.', <b>{say('위·앞·오른쪽·뒤·왼쪽')}</b>)}</li>
          <li>{sayX('아래 4×4 판은 바닥을 {0} 것이에요. 아래쪽이 앞, 위쪽이 뒤예요. 색을 고르고 칸을 누를 때마다 그 칸에 블록이 한 층씩 쌓여요(최대 3층). 길게 누르면 맨 위 블록이 빠져요.', <b>{say('위에서 내려다본')}</b>)}</li>
          <li>{say('유리 블록은 그림에 보이지 않지만 자리를 차지해요. 블록 수와 유리 수를 맞추고 다섯 그림이 모두 ✓가 되면 「책장에 올린다」.')}</li>
        </ol>
        <button type="button" onClick={() => { play('tap'); closeHowto(); }} className="ms-press mt-2.5 w-full rounded-xl bg-[#2b2118] py-2 text-[13px] font-black text-[#ffe29a]">{say('알겠어요 · 쌓아 보기')}</button>
      </div>
      : <button type="button" onClick={() => { play('tap'); setHowto(true); }} className="text-[11.5px] font-black text-[#d4b06a] underline underline-offset-2">{say('블록 쌓는 법 다시 보기')}</button>}
      {/* the site's board is drawn for a dark page: on cream its 뒤·왼쪽·오른쪽 labels vanished (owner 12/12) */}
      <div className="w-full rounded-2xl bg-[#121217] p-2 text-white" style={{ '--accent': '#d4b06a', '--accent-ink': '#1d160f' } as React.CSSProperties}>
        <BlockStackBoard board={board} marks={marks} solved={state === 'open'} onMarks={(changes) => setMarks((m) => { const n = [...m]; for (const [i, v] of changes) n[i] = v; return n; })} />
      </div>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={!solved || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('책장에 올린다')}</button>
      </div>
      <Note state={state} wrong={say('아무 일도 일어나지 않는다')} />
    </div>
  );
}

// ── 서재 퍼즐 도구함: a 3×3 magic square, two cells swapped at a time ──────────────────────────────────────────────
export function MagicLock({ spec, start, onSubmit, onRules }: { spec: LockSpec; start: number[]; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [cells, setCells] = useState<number[]>(() => [...start]);
  const [pick, setPick] = useState<number | null>(null);
  const [state, setState] = useState<LockFeedback>('idle');
  const sum = (ix: number[]) => ix.reduce((a, i) => a + cells[i], 0);
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const done = isMagic(3, cells);
  const tapCell = (i: number) => {
    if (state !== 'idle') return;
    play('tap');
    if (pick === null) { setPick(i); return; }
    if (pick !== i) setCells((c) => { const n = [...c]; [n[pick], n[i]] = [n[i], n[pick]]; return n; });
    setPick(null);
  };
  const send = async () => {
    setState('busy');
    const r = await onSubmit(cells.join(''));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <Padlock state={state} small />
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className="relative grid grid-cols-[repeat(3,64px)_auto] items-center gap-1.5">
        {[0, 1, 2].map((r) => <Fragment key={r}>
          {[0, 1, 2].map((c) => { const i = r * 3 + c; return <button key={i} type="button" onClick={() => tapCell(i)} className={`grid h-16 w-16 place-items-center rounded-xl font-mono text-[26px] font-black ring-2 ${pick === i ? 'bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]' : 'bg-[#3b2716] text-[#ffe29a] ring-[#6b4a2a]'}`}>{cells[i]}</button>; })}
          <span className={`pl-1 font-mono text-[12px] font-black ${sum(lines[r]) === 15 ? 'text-[#8ff0c0]' : 'text-white/45'}`}>{sum(lines[r])}</span>
        </Fragment>)}
        {[3, 4, 5].map((k) => <span key={k} className={`text-center font-mono text-[12px] font-black ${sum(lines[k]) === 15 ? 'text-[#8ff0c0]' : 'text-white/45'}`}>{sum(lines[k])}</span>)}
        <span className={`pl-1 font-mono text-[11px] font-black ${sum(lines[6]) === 15 && sum(lines[7]) === 15 ? 'text-[#8ff0c0]' : 'text-white/45'}`}>╲{sum(lines[6])} ╱{sum(lines[7])}</span>
      </div>
      <p className="text-center text-[11.5px] font-bold text-white/50">{say('두 칸을 차례로 누르면 자리를 바꾼다. 가로·세로·대각선 모두 15.')}</p>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" onClick={() => setCells([...start])} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><RotateCcw size={12} />{say('처음으로')}</button>
        <button type="button" disabled={!done || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('뚜껑 열기')}</button>
      </div>
      <Note state={state} wrong={say('뚜껑이 열리지 않는다')} />
    </div>
  );
}

// ── 보이스레코더 · 종소리 세기: the end of the chairman's recording, drawn as a waveform ────────────────────────────
// Big peaks are bells; a replay rings them (Web Audio, made on tap, never at load). The player counts and gives the number.
export function BellsLock({ spec, rec, onSubmit, onRules }: { spec: LockSpec; rec: NonNullable<Reveal['recording']>; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [count, setCount] = useState(0);
  const [state, setState] = useState<LockFeedback>('idle');
  const [playing, setPlaying] = useState(false);
  // the end of the recording, zoomed so the bells stand apart: from two seconds before the first bell (90 s if none)
  const firstBell = Math.min(...rec.sounds.filter((x) => x.kind === 'bell').map((x) => x.at));
  const span = Number.isFinite(firstBell) ? Math.max(8, Math.ceil(rec.length - firstBell + 2)) : 90;
  const from = rec.length - span;
  const shown = rec.sounds.filter((x) => x.at >= from);
  const ring = () => {
    if (playing) return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ac = new Ctx(); setPlaying(true);
    const bells = shown.filter((x) => x.kind === 'bell');
    const t0 = ac.currentTime + 0.2;
    bells.forEach((b, i) => {
      const at = t0 + i * 1.1;
      for (const [f, g] of [[523.25, 0.32], [1046.5, 0.12], [1567.98, 0.06]] as const) {
        const o = ac.createOscillator(), v = ac.createGain();
        o.frequency.value = f; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g, at + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, at + 2.4);
        o.connect(v).connect(ac.destination); o.start(at); o.stop(at + 2.5);
      }
    });
    window.setTimeout(() => { setPlaying(false); void ac.close(); }, (bells.length * 1.1 + 2.8) * 1000);
  };
  const send = async () => {
    setState('busy');
    const r = await onSubmit(String(count));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  const W = 320, H = 96;
  const x = (at: number) => ((at - from) / span) * W;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className="w-full rounded-2xl bg-[#0f1216] p-3 ring-1 ring-white/10">
        <p className="mb-1 flex justify-between font-mono text-[10.5px] font-bold text-white/45"><span>{sayX('녹음 · {0} 시작', rec.start)}</span><span>{sayX('마지막 {0}초', span)}</span></p>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {Array.from({ length: 80 }, (_, i) => { const h = 4 + ((i * 37) % 11); return <rect key={i} x={i * 4} y={H / 2 - h / 2} width="2" height={h} rx="1" fill="rgba(255,255,255,.18)" />; })}
          {shown.map((s, i) => { const h = s.kind === 'bell' ? 80 : s.kind === 'door' ? 34 : s.kind === 'metal' ? 22 : 28;
            return <rect key={i} x={x(s.at)} y={H / 2 - h / 2} width={s.kind === 'bell' ? 3 : 2} height={h} rx="1.5" fill={s.kind === 'bell' ? '#ffd56a' : '#8fd1ff'} />; })}
        </svg>
        {shown.filter((s) => s.text).map((s, i) => <p key={i} className="mt-1 text-[11.5px] font-bold text-white/60">{s.text}</p>)}
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={ring} disabled={playing} className="ms-press rounded-full bg-white/10 px-4 py-2 text-[12.5px] font-black ring-1 ring-white/15 disabled:opacity-50">{playing ? say('듣는 중…') : say('다시 듣기')}</button>
        <span className="inline-flex items-center gap-1 rounded-xl bg-white/[.06] px-1 ring-1 ring-white/15">
          <button type="button" onClick={() => setCount((v) => Math.max(0, v - 1))} aria-label={say('하나 덜')} className="h-9 w-9 text-[18px] font-black">−</button>
          <span className="w-14 text-center font-mono text-[16px] font-black">{sayX('{0}번', count)}</span>
          <button type="button" onClick={() => setCount((v) => Math.min(24, v + 1))} aria-label={say('하나 더')} className="h-9 w-9 text-[18px] font-black">+</button>
        </span>
      </div>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={!count || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('이만큼 울렸다')}</button>
      </div>
      <Note state={state} wrong={say('다시 들어 보자')} />
    </div>
  );
}

// ── 틀린 그림 찾기: an old photo and the room now, drawn from the server's lists; ring three differences ──────────────
function Thing({ t }: { t: SceneThing }) {
  const { x, y } = t;
  switch (t.kind) {
    case 'person': return <g><circle cx={x} cy={y - 7} r="4.2" fill="#e8c9a8" /><rect x={x - 5} y={y - 3} width="10" height="13" rx="3" fill={t.v ?? '#3d5a8a'} />{t.label && <text x={x} y={y + 15} fontSize="3.4" textAnchor="middle" fill="#f3ece0" fontWeight="800">{t.label}</text>}</g>;
    case 'cufflink': return <g>{Array.from({ length: Number(t.v ?? 1) }, (_, i) => <circle key={i} cx={x + i * 2.4} cy={y} r="0.9" fill="#e6e8ec" stroke="#888" strokeWidth=".2" />)}</g>;
    case 'clock': { const [h, m] = (t.v ?? '12:00').split(':').map(Number); const ha = ((h % 12) + m / 60) * 30 - 90, ma = m * 6 - 90, r = (d: number) => (d * Math.PI) / 180;
      return <g><rect x={x - 5} y={y - 9} width="10" height="22" rx="2" fill="#5a3d24" /><circle cx={x} cy={y - 3} r="3.8" fill="#f3ece0" /><line x1={x} y1={y - 3} x2={x + 2 * Math.cos(r(ha))} y2={y - 3 + 2 * Math.sin(r(ha))} stroke="#1d160f" strokeWidth=".7" /><line x1={x} y1={y - 3} x2={x + 3.2 * Math.cos(r(ma))} y2={y - 3 + 3.2 * Math.sin(r(ma))} stroke="#1d160f" strokeWidth=".45" /></g>; }
    case 'key': return <g><circle cx={x} cy={y} r="1.3" fill="none" stroke="#ffd56a" strokeWidth=".6" /><line x1={x + 1.3} y1={y} x2={x + 4} y2={y} stroke="#ffd56a" strokeWidth=".6" /></g>;
    case 'vase': return <path d={`M${x - 2} ${y + 3} Q${x - 3} ${y} ${x - 1} ${y - 3} L${x + 1} ${y - 3} Q${x + 3} ${y} ${x + 2} ${y + 3} Z`} fill={t.v ?? '#b3364a'} />;
    case 'candle': return <g><rect x={x - .8} y={y - 4} width="1.6" height="5" fill="#f3ece0" /><circle cx={x} cy={y - 4.8} r=".8" fill="#ffb347" /></g>;
    case 'plate': return <ellipse cx={x} cy={y} rx="3.4" ry="1.3" fill="#f6eedd" stroke="#c9b48a" strokeWidth=".3" />;
    case 'glass': return <path d={`M${x - 1.2} ${y - 2.5} L${x + 1.2} ${y - 2.5} L${x + .5} ${y + 1} L${x - .5} ${y + 1} Z`} fill="rgba(200,230,255,.6)" />;
    case 'frame': return <rect x={x - 5} y={y - 4} width="10" height="8" fill={t.v ?? '#2b3340'} stroke="#c9a35a" strokeWidth=".6" />;
    case 'lamp': return <g><path d={`M${x - 3} ${y - 2} L${x + 3} ${y - 2} L${x + 2} ${y - 5} L${x - 2} ${y - 5} Z`} fill="#ffe29a" /><line x1={x} y1={y - 2} x2={x} y2={y + 4} stroke="#5a3d24" strokeWidth=".6" /></g>;
    default: return null;
  }
}
function Scene({ things, title, marks, spots = things, onTap }: { things: SceneThing[]; title: string; marks?: string[]; spots?: SceneThing[]; onTap?: (x: number, y: number) => void }) {
  return (
    <figure className="w-full">
      <figcaption className="mb-1 text-[11px] font-black text-white/55">{title}</figcaption>
      <svg viewBox="0 0 100 60" className={`w-full rounded-xl ${onTap ? 'cursor-crosshair' : ''}`} onClick={onTap ? (e) => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); onTap(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 60); } : undefined}>
        <rect width="100" height="60" fill="#2a1f17" /><rect y="40" width="100" height="20" fill="#3b2a1d" /><rect x="10" y="36" width="80" height="6" rx="1.5" fill="#5a3d24" />
        {things.map((t) => <Thing key={t.id} t={t} />)}
        {marks?.map((id) => { const t = spots.find((x) => x.id === id); return t ? <circle key={id} cx={t.x} cy={t.y} r="5.5" fill="none" stroke="#ff5a5f" strokeWidth=".9" /> : null; })}
      </svg>
    </figure>
  );
}
/** One of the two pictures in image mode: rings on the marked zones, a brief ✕ where a tap missed. Zoomed, the picture
 *  is twice as wide inside a box of the same shape, and the two boxes scroll together. */
function Photo({ src, title, zones, marks, miss, zoom, ratio, boxRef, onScroll, onTap, onRatio }: {
  src: string; title: string; zones: SpotZone[]; marks: string[]; miss?: { x: number; y: number; n: number } | null; zoom: boolean; ratio: number;
  boxRef: React.RefObject<HTMLDivElement | null>; onScroll: () => void; onTap: (x: number, y: number, k: number) => void; onRatio: (r: number) => void;
}) {
  return (
    <figure className="w-full">
      <figcaption className="mb-1 text-[11px] font-black text-white/55">{title}</figcaption>
      <div ref={boxRef} onScroll={onScroll} className={`relative w-full rounded-xl ring-1 ring-white/10 ${zoom ? 'overflow-auto overscroll-contain' : 'overflow-hidden'}`} style={zoom ? { aspectRatio: ratio } : undefined}>
        <div className="relative cursor-crosshair select-none" style={{ width: zoom ? '200%' : '100%' }}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onTap(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100, r.height / r.width); }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ */}
          <img src={src} alt={title} draggable={false} className="block h-auto w-full" onLoad={(e) => { const i = e.currentTarget; if (i.naturalHeight) onRatio(i.naturalWidth / i.naturalHeight); }} />
          {marks.map((id) => { const z = zones.find((q) => q.id === id); return z ? <span key={id} className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[#ff5a5f] shadow-[0_0_0_2px_rgba(0,0,0,.35),inset_0_0_0_1px_rgba(0,0,0,.35)]" style={{ left: `${z.x}%`, top: `${z.y}%`, width: `${z.r * 2}%` }} /> : null; })}
          {miss && <span key={miss.n} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[18px] font-black text-white/80 [text-shadow:0_0_4px_#000]" style={{ left: `${miss.x}%`, top: `${miss.y}%` }}>✕</span>}
        </div>
      </div>
    </figure>
  );
}
export function SpotDiffLock({ spec, data, need, onSubmit, onRules }: { spec: LockSpec; data: NonNullable<Reveal['spotdiff']>; need: number; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [marks, setMarks] = useState<string[]>([]);
  const [state, setState] = useState<LockFeedback>('idle');
  const [zoom, setZoom] = useState(false);
  const [ratio, setRatio] = useState(1.5);
  const [miss, setMiss] = useState<{ pic: 'a' | 'b'; x: number; y: number; n: number } | null>(null);
  const boxA = useRef<HTMLDivElement>(null), boxB = useRef<HTMLDivElement>(null), missTimer = useRef<number | undefined>(undefined);
  // image mode: aImg/bImg are either paths under public/ or keys of pictures the server keeps for this run (ms_art,
  // given once the lock that shows them is solved). Until both arrive the pictures are blank; if either is refused,
  // the drawn version stands in.
  const load = useContext(CardArtContext);
  const wantPics = !!(data.aImg && data.bImg && data.zones?.length);
  const [pics, setPics] = useState<{ a: string; b: string } | 'none' | null>(null);
  useEffect(() => {
    if (!data.aImg || !data.bImg) return;
    const get = (k: string) => (k.startsWith('/') ? Promise.resolve(k) : load ? load(k) : Promise.resolve(null));
    let alive = true;
    void Promise.all([get(data.aImg), get(data.bImg)]).then(([a, b]) => { if (alive) setPics(a && b ? { a, b } : 'none'); });
    return () => { alive = false; };
  }, [data.aImg, data.bImg, load]);
  const zones = wantPics && pics !== 'none' ? data.zones! : null;
  const mark = (id: string) => {
    play('tap');
    setMarks((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length < need ? [...m, id] : m));
  };
  // what can be ringed in the picture of now: everything in either picture, at its place (a missing thing leaves its spot)
  const targets = [...data.b, ...data.a.filter((t) => !data.b.some((u) => u.id === t.id)).map((t) => ({ ...t, kind: 'frame' as const, v: 'transparent' }))];
  const tap = (x: number, y: number) => {
    const near = targets.map((t) => ({ t, d: Math.hypot(t.x - x, t.y - y) })).sort((p, q) => p.d - q.d)[0];
    if (!near || near.d > 7) return;
    mark(near.t.id);
  };
  // image mode: x, y in % of the picture; k = height / width, so distances are measured in % of the width
  const tapPhoto = (pic: 'a' | 'b') => (x: number, y: number, k: number) => {
    if (!zones || state !== 'idle') return;
    const hit = zones.map((z) => ({ z, d: Math.hypot(z.x - x, (z.y - y) * k) / z.r })).filter((h) => h.d <= 1).sort((p, q) => p.d - q.d)[0];
    if (hit) { mark(hit.z.id); return; }
    buzz(8);
    window.clearTimeout(missTimer.current);
    setMiss((m) => ({ pic, x, y, n: (m?.n ?? 0) + 1 }));
    missTimer.current = window.setTimeout(() => setMiss(null), 500);
  };
  const follow = (f: HTMLDivElement | null, t: HTMLDivElement | null) => {
    if (!f || !t) return;
    if (t.scrollLeft !== f.scrollLeft) t.scrollLeft = f.scrollLeft;
    if (t.scrollTop !== f.scrollTop) t.scrollTop = f.scrollTop;
  };
  const send = async () => {
    setState('busy');
    const r = await onSubmit([...marks].sort().join(' '));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); setMarks([]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  const count = say('다른 곳을 누르세요 ({0}/{1})', marks.length, need);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {zones && !pics ? <>
        {[data.aTitle, `${data.bTitle} · ${count}`].map((t) => <figure key={t} className="w-full"><figcaption className="mb-1 text-[11px] font-black text-white/55">{t}</figcaption><div className="grid w-full place-items-center rounded-xl bg-white/[.04] text-[12px] font-bold text-white/40 ring-1 ring-white/10" style={{ aspectRatio: ratio }}>{say('사진을 불러오는 중…')}</div></figure>)}
      </> : zones && pics && pics !== 'none' ? <>
        <Photo src={pics.a} title={data.aTitle} zones={zones} marks={marks} miss={miss?.pic === 'a' ? miss : null} zoom={zoom} ratio={ratio} boxRef={boxA} onScroll={() => follow(boxA.current, boxB.current)} onTap={tapPhoto('a')} onRatio={setRatio} />
        <Photo src={pics.b} title={`${data.bTitle} · ${count}`} zones={zones} marks={marks} miss={miss?.pic === 'b' ? miss : null} zoom={zoom} ratio={ratio} boxRef={boxB} onScroll={() => follow(boxB.current, boxA.current)} onTap={tapPhoto('b')} onRatio={setRatio} />
      </> : <>
        <Scene things={data.a} title={data.aTitle} />
        <Scene things={data.b} title={`${data.bTitle} · ${count}`} marks={marks} spots={targets} onTap={tap} />
      </>}
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        {zones && <button type="button" onClick={() => { play('tap'); setZoom((z) => !z); }} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15">{zoom ? <ZoomOut size={13} /> : <ZoomIn size={13} />}{zoom ? say('전체') : say('확대')}</button>}
        <button type="button" disabled={marks.length < need || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{sayX('다른 곳 {0}개', need)}</button>
      </div>
      <Note state={state} wrong={say('다시 비교해 보자')} />
    </div>
  );
}

// ── 명제 바둑 「23시 25분, 저택의 지도」: put the people on the house map; exactly one card is a lie ─────────────
/** The code a placement sends: each person's cell as two digits, in tray order (the server keeps digits only). */
export const propCode = (cells: number[]) => cells.map((c) => String(c).padStart(2, '0')).join('');
export function PropMapLock({ spec, data, onSubmit, onRules }: { spec: LockSpec; data: NonNullable<Reveal['propgo']>; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [cells, setCells] = useState<number[]>(() => data.stones.map(() => -1));
  const [sel, setSel] = useState<number | null>(0);
  const [state, setState] = useState<LockFeedback>('idle');
  const truth = data.props.map((p) => liveTruth(p, cells));
  const full = cells.every((c) => c >= 0);
  const lies = full ? truth.filter((t) => t === 'false').length : -1;
  const place = (cell: number) => {
    if (state !== 'idle') return;
    const at = cells.indexOf(cell);
    if (at >= 0) { play('tap'); setCells((c) => c.map((v, i) => (i === at ? -1 : v))); setSel(at); return; }
    if (sel === null) return;
    play('type'); buzz(5);
    const next = cells.map((v, i) => (i === sel ? cell : v));
    setCells(next);
    const free = next.findIndex((v) => v < 0);
    setSel(free >= 0 ? free : null);
  };
  const send = async () => {
    setState('busy');
    const r = await onSubmit(propCode(cells));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1000);
  };
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className="flex gap-1.5">{data.stones.map((who, i) => (
        <button key={who} type="button" onClick={() => { play('tap'); setSel(i); }} className={`rounded-full p-0.5 ${sel === i ? 'ring-2 ring-[#d4b06a]' : cells[i] >= 0 ? 'opacity-40' : ''}`}><Portrait id={who} size={40} /></button>
      ))}</div>
      <div className="grid w-full max-w-[340px] grid-cols-4 gap-1">
        {data.cells.map((name, c) => {
          const who = cells.indexOf(c);
          return <button key={c} type="button" onClick={() => place(c)} className={`relative flex aspect-square flex-col items-center justify-center rounded-lg p-0.5 text-center ring-1 ${c < 8 ? 'bg-[#2b3340] ring-white/10' : 'bg-[#3b2716] ring-[#6b4a2a]'}`}>
            {who >= 0 ? <Portrait id={data.stones[who]} size={36} /> : <span className="text-[9.5px] font-bold leading-tight text-white/55">{name}</span>}
          </button>;
        })}
      </div>
      <p className="text-[11px] font-bold text-white/45">{say('위 두 줄 2층 · 아래 두 줄 1층')}</p>
      <ol className="w-full space-y-1">{data.texts.map((t, i) => (
        <li key={i} className={`relative flex items-start gap-2 rounded-xl px-3 py-2 text-[12.5px] font-bold ring-1 ${truth[i] === 'true' ? 'bg-[#1f7a4d]/25 ring-[#8ff0c0]/30' : truth[i] === 'false' ? 'bg-[#b8292c]/25 ring-[#ff9a9a]/40' : 'bg-white/[.05] ring-white/10'}`}>
          <span className="font-mono text-white/45">{i + 1}</span><span className="flex-1">{t}</span>
          {full && lies === 1 && truth[i] === 'false' && <span className="absolute -right-1 -top-2 rotate-12 rounded-md border-2 border-[#ff5a5f] px-1.5 text-[11px] font-black text-[#ff5a5f]">{say('거짓')}</span>}
        </li>))}</ol>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" onClick={() => { setCells(data.stones.map(() => -1)); setSel(0); }} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15"><RotateCcw size={12} />{say('다시')}</button>
        <button type="button" disabled={lies !== 1 || state !== 'idle'} onClick={send} className="ms-press inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}><Check size={14} />{say('이 지도가 맞다')}</button>
      </div>
      <Note state={state} wrong={say('지도가 맞지 않는다')} />
    </div>
  );
}

// ── 별 상자: one word in the lid's slot (히든 워드, bible 17-4 v2) ───────────────────────────────────────────────────
// Each wrong word comes back with how close it was (the server keeps the table); the first five cost nothing, then
// +30 s each. The 「회장의 말 n/7」 badge re-reads the fragments the player has gathered. The guesses stay on this device.
export type WordGuess = { w: string; p: number; r?: number; x?: boolean };
export function HiddenWordLock({ spec, run, words, wrongs, onTry, onRules }: {
  spec: LockSpec; run: string; words: { id: string; title: string; text: string }[]; wrongs: number;
  onTry: (code: string) => Promise<{ fb: LockFeedback; score?: { p: number; r?: number; x?: boolean } }>; onRules?: () => void;
}) {
  const key = `puzzlthink:crime-words:${run}`;
  const [guesses, setGuesses] = useState<WordGuess[]>(() => { try { return JSON.parse(localStorage.getItem(key) ?? '[]') as WordGuess[]; } catch { return []; } });
  const [word, setWord] = useState('');
  const [state, setState] = useState<LockFeedback>('idle');
  const [open, setOpen] = useState(false);
  const en = crimeLang() === 'en';
  const free = spec.freeWrongs ?? 0;
  const left = Math.max(0, free - wrongs);
  const send = async () => {
    const w = en ? word.trim().toLowerCase() : word.trim().normalize('NFC');
    if (!(en ? /^[a-z]{1,14}$/ : /^[가-힣]{1,8}$/).test(w) || state !== 'idle') return;
    if (guesses.some((g) => g.w === w)) { setWord(''); return; }
    setState('busy');
    const r = await onTry(w);
    setState(r.fb);
    if (r.fb === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r.fb === 'wrong') {
      play('wrong'); buzz(30); setWord('');
      const next = [...guesses, { w, p: r.score?.p ?? 0, ...(r.score?.r ? { r: r.score.r } : {}), ...(r.score?.x ? { x: true } : {}) }];
      setGuesses(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* full */ }
    }
    window.setTimeout(() => setState('idle'), r.fb === 'slow' ? 1200 : 600);
  };
  const sorted = [...guesses].sort((a, b) => b.p - a.p);
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="grid h-24 w-24 place-items-center rounded-2xl bg-[#3b2716] ring-2 ring-[#6b4a2a]"><svg viewBox="0 0 24 24" width="56" height="56" aria-hidden><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill="#d4b06a" /></svg></div>
      <p className="text-center text-[13.5px] font-black text-white/80">“{spec.prompt}”</p>
      <button type="button" onClick={() => { play('tap'); setOpen((v) => !v); }} className="ms-press rounded-full bg-white/10 px-3.5 py-1.5 text-[12px] font-black ring-1 ring-[#d4b06a]/40">{sayX('회장의 말 {0}/7', words.length)}</button>
      {open && <div className="w-full space-y-1.5 rounded-2xl bg-[#f6eedd] p-3 font-serif text-[12.5px] leading-6 text-[#33271d]">
        {words.map((x) => <p key={x.id}><b className="mr-1 font-sans text-[11px] text-[#7a6a54]">{x.title}</b>{x.text}</p>)}
        {words.length >= 7 && <p className="font-sans text-[12px] font-black text-[#8a3a2a]">{say('일곱 마디가 모두 같은 단어를 가리키고 있다.')}</p>}
      </div>}
      <div className="flex items-center gap-1.5" aria-label={say('벌칙 없는 기회 {0}번', left)}>
        {Array.from({ length: free }, (_, i) => <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < left ? 'bg-[#d4b06a]' : 'bg-white/15'}`} />)}
        <span className="ml-1 text-[11px] font-bold text-white/50">{left > 0 ? say('벌칙 없이 {0}번', left) : say('이제 한 번에 +30초')}</span>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex w-full max-w-[320px] gap-2">
        <input value={word} onChange={(e) => setWord(e.target.value)} maxLength={en ? 14 : 8} placeholder={say('한 단어')} aria-label={say('단어')}
          className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5 text-center text-[16px] font-black text-[#1d160f] outline-none ring-2 ring-[#d4b06a]/60" />
        <button type="submit" disabled={!word.trim() || state !== 'idle'} className="ms-press rounded-xl px-4 text-[14px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}>{say('넣기')}</button>
      </form>
      {wrongs >= 4 && words.length >= 4 && <p className="text-[11.5px] font-bold italic text-[#ffd98a]">{say('회장의 말을 다시 읽어 보게.')}</p>}
      <Note state={state} wrong={say('상자는 열리지 않는다')} />
      {sorted.length > 0 && <ol className="w-full max-w-[320px] space-y-1">{sorted.map((g) => (
        <li key={g.w} className="rounded-xl bg-white/[.06] px-3 py-2 ring-1 ring-white/10">
          <div className="flex items-center gap-2 text-[13px] font-black">
            <span className="flex-1">{g.w}</span>
            {g.r && <span className="font-mono text-[11px] text-white/45">{sayX('{0}위', g.r)}</span>}
            <span className="w-12 text-right font-mono">{g.p}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#d4b06a]" style={{ width: `${Math.max(3, g.p)}%` }} /></div>
          {g.x && <p className="mt-1 text-[11px] font-bold text-[#ff9a9a]">{say('회장이 지운 말이다')}</p>}
        </li>))}</ol>}
      <RulesButton onRules={onRules} />
    </div>
  );
}

// ── 문지르기: pencil over the notepad's top sheet; the pressed-in lines come up where it has been rubbed ──────────────
export function RubbingPad({ lines, onDone }: { lines: NonNullable<Reveal['rubbing']>; onDone: () => void }) {
  const COLS = 10, ROWS = lines.length * 2;
  const [rubbed, setRubbed] = useState<Set<number>>(() => new Set());
  const down = useRef(false);
  const rub = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!down.current && e.pointerType === 'mouse' && e.buttons === 0) return;
    const b = e.currentTarget.getBoundingClientRect();
    const c = Math.floor(((e.clientX - b.left) / b.width) * COLS), r = Math.floor(((e.clientY - b.top) / b.height) * ROWS);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return;
    setRubbed((s) => { if (s.has(r * COLS + c)) return s; const n = new Set(s); for (const d of [0, 1, -1]) n.add(r * COLS + Math.min(COLS - 1, Math.max(0, c + d))); return n; });
  };
  const done = rubbed.size >= COLS * ROWS * 0.55;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <p className="text-[12.5px] font-bold text-white/60">{say('맨 위 장을 연필로 살살 문질러 보세요')}</p>
      <div className="relative w-full max-w-[320px] touch-none select-none overflow-hidden rounded-xl bg-[#f3ecdc] px-4 py-3 font-serif"
        onPointerDown={(e) => { down.current = true; rub(e); }} onPointerUp={() => { down.current = false; }} onPointerLeave={() => { down.current = false; }} onPointerMove={rub}>
        {/* graphite where the pencil has been, under the letters; the letters are the paper's colour, so they only show
            against the graphite (pressed-in lines take no lead) */}
        <div className="pointer-events-none absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}>
          {Array.from({ length: COLS * ROWS }, (_, i) => <span key={i} className={rubbed.has(i) ? 'bg-[#4a4640]/80' : ''} />)}
        </div>
        <div className="pointer-events-none relative">
          {lines.map((l, i) => <p key={i} className={`py-1 text-center text-[15px] font-black leading-7 text-[#f3ecdc] ${l.struck ? 'line-through decoration-2' : ''}`}>{l.text}</p>)}
        </div>
      </div>
      <button type="button" disabled={!done} onClick={onDone} className="ms-press rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-40" style={{ background: GOLD }}>{say('다 문질렀다')}</button>
    </div>
  );
}
