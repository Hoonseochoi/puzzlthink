"use client";

// 1막's last step: the detective asked on the phone for photos of the scene, so the player takes them with their own
// phone's camera. A tap on the picture frames the spot nearest to it (each spot has a reach); a framed spot tapped
// again, or its chip below, is dropped. With the photos the detective wants (`need`), they go: the spots' ids, sorted,
// as one word. Which spots are wanted is on the server.
import { useState } from 'react';
import { Camera, X } from 'lucide-react';
import type { LockSpec } from '@/lib/missingStudy/types';
import type { CameraBoard } from '@/lib/missingStudy/puzzles2';
import { buzz, play } from '@/lib/missingStudy/sfx';
import type { LockFeedback } from '../missingStudy/Locks';
import { Note, RulesButton } from './Locks2';
import { say } from '@/lib/missingStudy/say';

const GOLD = '#d4b06a';

/** Viewfinder corners round a framed spot (its name is on the chip below, so the picture stays clear). */
function Frame({ x, y }: { x: number; y: number }) {
  const c = 'pointer-events-none absolute h-2.5 w-2.5 border-[#ffe29a] drop-shadow-[0_0_2px_rgba(0,0,0,.8)]';
  return <span className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
    <span className={`${c} left-0 top-0 border-l-2 border-t-2`} /><span className={`${c} right-0 top-0 border-r-2 border-t-2`} />
    <span className={`${c} bottom-0 left-0 border-b-2 border-l-2`} /><span className={`${c} bottom-0 right-0 border-b-2 border-r-2`} />
  </span>;
}

export function CameraLock({ spec, board, onSubmit, onRules }: { spec: LockSpec; board: CameraBoard; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [shots, setShots] = useState<string[]>([]);
  const [state, setState] = useState<LockFeedback>('idle');
  const [miss, setMiss] = useState<{ x: number; y: number; n: number } | null>(null);
  const [flash, setFlash] = useState(0);
  const done = state === 'open' || state === 'busy';
  const label = (id: string) => board.spots.find((s) => s.id === id)?.label ?? id;
  const tap = (x: number, y: number, k: number) => {
    if (done) return;
    // y is a share of the height: in widths it is y·k (k = height / width), the unit the reach is measured in
    const hit = board.spots.map((s) => ({ s, d: Math.hypot(s.x - x, (s.y - y) * k) / s.r })).filter((h) => h.d <= 1).sort((a, b) => a.d - b.d)[0];
    if (!hit) { setMiss({ x, y, n: Date.now() }); play('tap'); return; }
    const id = hit.s.id;
    if (shots.includes(id)) { play('tap'); setShots(shots.filter((s) => s !== id)); return; }
    if (shots.length >= board.need) { buzz(15); return; }
    play('stamp'); buzz(12); setFlash((f) => f + 1);
    setShots([...shots, id]);
  };
  const send = async () => {
    setState('busy');
    const r = await onSubmit([...shots].sort().join(' '));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); }
    if (r === 'wrong') { play('wrong'); window.setTimeout(() => setState('idle'), 1400); }
  };
  return (
    <div className="flex flex-col items-center gap-2.5">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <div className="relative w-full overflow-hidden rounded-xl ring-1 ring-white/10" role="group" aria-label={spec.title}>
        <div className="relative cursor-crosshair select-none"
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); tap(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100, r.height / r.width); }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ */}
          <img src={`/puzzle-mansion/ev/${board.pic}.webp`} alt="" draggable={false} className="block aspect-[4/3] h-auto w-full bg-black object-cover" />
          {shots.map((id) => { const s = board.spots.find((q) => q.id === id); return s ? <Frame key={id} x={s.x} y={s.y} /> : null; })}
          {miss && <span key={miss.n} className="ms-fade-up pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[16px] font-black text-white/80 [text-shadow:0_0_4px_#000]" style={{ left: `${miss.x}%`, top: `${miss.y}%` }}>✕</span>}
          {flash > 0 && <span key={flash} className="ms-flash pointer-events-none absolute inset-0 bg-white" />}
        </div>
      </div>
      <div className="flex w-full items-center justify-center gap-1.5">
        {Array.from({ length: board.need }, (_, i) => shots[i]).map((id, i) => id
          ? <button key={id} type="button" disabled={done} onClick={() => { play('tap'); setShots(shots.filter((s) => s !== id)); }} aria-label={say('사진 {0} · {1} · 빼기', i + 1, label(id))}
              className="ms-press inline-flex items-center gap-1 rounded-full bg-[#3b2716] px-2.5 py-1 text-[11.5px] font-black text-[#ffe29a] ring-1 ring-[#6b4a2a]">{label(id)}{!done && <X size={11} />}</button>
          : <span key={`e${i}`} className="inline-flex items-center gap-1 rounded-full border border-dashed border-white/20 px-2.5 py-1 text-[11.5px] font-bold text-white/35"><Camera size={11} />{i + 1}</span>)}
      </div>
      <p className="text-center text-[11px] font-bold text-white/55">{say('사진에서 찍을 곳을 누르면 찍힌다 · 찍힌 곳을 다시 누르면 지워진다')}</p>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={shots.length < board.need || done} onClick={() => void send()}
          className="ms-press rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f] disabled:opacity-35" style={{ background: GOLD }}>{say('이형사에게 보내기')}</button>
      </div>
      <Note state={state} wrong={say('이형사: "상처랑 상관없는 사진이 섞였어요. 다시 골라 주세요."')} />
    </div>
  );
}
