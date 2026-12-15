"use client";

// EP.3: a scene to look around in (the desk, a room of the yacht, the exam room). One picture with its spots on it: a
// spot not looked at yet is marked by a soft light (only that something is there, never what), one looked at turns into
// a check with its name. A spot files a card, takes out a device, opens a lock or goes into a room; the picture around
// the spots does nothing. Which spots there are, where, and what they hold all come from the server's reveals (Scene3);
// this file only draws them and counts what is found.
import { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import type { Scene3, Spot3 } from '@/lib/missingStudy/types';
import { useHeldSrc } from './Phone3';

/** What the desk knows about a spot: shown at all, holding evidence, already found, and what it holds is here yet. */
export type SpotState = { shown: boolean; evidence: boolean; found: boolean; ready: boolean };

export function SceneView({ scene, art, stateOf, onSpot, title }: {
  scene: Scene3; art: string;
  stateOf: (s: Spot3) => SpotState;
  /** A spot tapped (the desk decides what it does); returns the line to show, if any. */
  onSpot: (s: Spot3) => string | null | void;
  title?: string;
}) {
  const held = useHeldSrc(scene.pic ? null : scene.card);
  const src = scene.pic ? `${art}/${scene.pic}.webp` : held ?? null;
  const [bubble, setBubble] = useState<{ text: string; x: number; y: number; k: number } | null>(null);
  useEffect(() => { if (!bubble) return; const t = window.setTimeout(() => setBubble(null), 2400); return () => window.clearTimeout(t); }, [bubble]);

  const spots = scene.spots.map((s) => ({ s, st: stateOf(s) })).filter((x) => x.st.shown);
  const ev = spots.filter((x) => x.st.evidence && x.st.ready);
  const got = ev.filter((x) => x.st.found).length;
  const left = ev.length - got;

  const say = (text: string, x: number, y: number) => setBubble((b) => ({ text, x, y, k: (b?.k ?? 0) + 1 }));

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {title && <p className="min-w-0 flex-1 truncate text-[13px] font-black text-white/80">{title}</p>}
        {!title && <span className="flex-1" />}
        {ev.length > 0 && <span data-found={`${got}/${ev.length}`} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-black ${left ? 'bg-white/10 text-white/80' : 'bg-[#8ff0c0]/15 text-[#8ff0c0]'}`}>
          {left ? <Search size={12} /> : <Check size={12} />}찾은 증거 {got}/{ev.length}</span>}
      </div>
      <div className="relative overflow-hidden rounded-2xl bg-black ring-1 ring-white/10" data-scene>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ (or a data URL from the server) with no text in it */}
        {src ? <img src={src} alt="" className="block w-full select-none" draggable={false} /> : <div className="grid aspect-[4/3] place-items-center text-[12px] font-bold text-white/40">사진을 불러오는 중…</div>}
        {spots.map(({ s, st }) => {
          const hit = (e: React.MouseEvent) => {
            e.stopPropagation();
            const line = onSpot(s);
            if (line) say(line, s.x + s.w / 2, s.y + s.h / 2);
          };
          // not looked at yet: a soft light (dim while what it holds has not come in); looked at: a check and its name
          const fresh = !st.found && st.ready;
          return <button key={s.id} type="button" data-spot={s.id} data-seen={st.found ? '1' : '0'} aria-label={st.found ? s.label : '살펴보기'} onClick={hit}
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}
            className={`absolute rounded-lg transition ${fresh ? 'border border-dashed border-[#ffe29a]/45 bg-[#ffe29a]/[0.06]' : st.found ? 'border border-transparent' : 'border border-dashed border-white/20'}`}>
            {!st.found && <span className={`pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${fresh ? 'ms-twinkle bg-[#ffe29a]' : 'bg-white/35'}`} />}
            {st.found && <span className="pointer-events-none absolute left-1/2 top-1/2 flex max-w-[160%] -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-black/70 px-1.5 py-[2px] text-[10px] font-black text-white ring-1 ring-[#8ff0c0]/50">
              <Check size={10} className="text-[#8ff0c0]" />{s.label}</span>}
          </button>;
        })}
        {bubble && <span key={bubble.k} className="ms-fade-up pointer-events-none absolute z-10 max-w-[70%] -translate-x-1/2 break-keep rounded-2xl bg-black/85 px-3 py-1.5 text-center text-[12.5px] font-bold leading-snug text-white ring-1 ring-white/20"
          style={{ left: `${Math.min(82, Math.max(18, bubble.x))}%`, top: `${Math.min(80, Math.max(4, bubble.y - 12))}%` }}>{bubble.text}</span>}
      </div>
      {spots.some((x) => !x.st.found && x.st.ready) && <p className="mt-1.5 text-[11px] font-bold text-white/45">빛나는 곳을 눌러 살펴봐요.</p>}
    </div>
  );
}
