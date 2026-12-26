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
import { Art3, ArtGap } from './Art3';

/** What the desk knows about a spot: shown at all, holding evidence, already found, and what it holds is here yet. */
export type SpotState = { shown: boolean; evidence: boolean; found: boolean; ready: boolean };

/** The narrowest screen we draw for, less the page's side padding: what a percentage is worth in pixels there. */
const NARROW_PX = 360 - 32;
/** A finger. Anything smaller is a target the player has to aim at. */
const TOUCH_PX = 40;

/** How far each spot may reach past its drawn edge to take a tap.
 *
 *  A box is drawn as big as the thing it sits on, and most things in a room are small — on a narrow phone nearly all
 *  of them come out under a finger's width. Rather than draw bigger boxes, which would misreport where the thing is
 *  and litter the picture, the drawn box stays exactly as it is and only the invisible area that takes the tap grows.
 *
 *  It grows into empty space only. For each side we find the nearest other spot facing it and give away at most half
 *  the gap between them, so two stretched targets can meet but never overlap: a tap always lands on whichever spot it
 *  is nearer to. Spots packed tightly together — a row of panels on one door — therefore stay small on purpose, and
 *  this returns what they could not get. Pixels are reckoned at the narrow width, the worst case; a wider screen draws
 *  the same boxes bigger and needs less of this, and the same percentage costs it nothing. */
function reach(spots: Spot3[], ratio: number): { pad: { l: number; r: number; t: number; b: number }; short: boolean }[] {
  const wantW = (TOUCH_PX / NARROW_PX) * 100;
  const wantH = (TOUCH_PX / (NARROW_PX / ratio)) * 100;
  return spots.map((s) => {
    const over = (a: Spot3, b: Spot3, axis: 'x' | 'y') => {
      const [p, d] = axis === 'x' ? ['x', 'w'] as const : ['y', 'h'] as const;
      return a[p] < b[p] + b[d] && b[p] < a[p] + a[d];
    };
    // the nearest edge facing this one, on each side; nothing there means the picture's own edge
    const gap = (side: 'l' | 'r' | 't' | 'b') => {
      const flat = side === 'l' || side === 'r';
      const near = spots.filter((o) => o !== s && over(s, o, flat ? 'y' : 'x'))
        .map((o) => (side === 'l' ? s.x - (o.x + o.w) : side === 'r' ? o.x - (s.x + s.w)
          : side === 't' ? s.y - (o.y + o.h) : o.y - (s.y + s.h)))
        .filter((d) => d >= 0);
      const edge = side === 'l' ? s.x : side === 'r' ? 100 - (s.x + s.w) : side === 't' ? s.y : 100 - (s.y + s.h);
      return Math.max(0, Math.min(edge, ...near));
    };
    const wantL = Math.max(0, (wantW - s.w) / 2), wantT = Math.max(0, (wantH - s.h) / 2);
    const pad = {
      l: Math.min(wantL, gap('l') / 2), r: Math.min(wantL, gap('r') / 2),
      t: Math.min(wantT, gap('t') / 2), b: Math.min(wantT, gap('b') / 2),
    };
    const short = (s.w + pad.l + pad.r) < wantW - 0.01 || (s.h + pad.t + pad.b) < wantH - 0.01;
    return { pad, short };
  });
}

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
  // the room pictures are drawn 3:2; a percentage of the height is worth that much less than one of the width
  const reaches = reach(spots.map((x) => x.s), 3 / 2);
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
        {src ? <Art3 src={src} className="block w-full select-none" draggable={false} fallback={<ArtGap />} />
          : <div className="grid aspect-[4/3] place-items-center text-[12px] font-bold text-white/40">사진을 불러오는 중…</div>}
        {spots.map(({ s, st }, i) => {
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
            {/* the part that takes the tap, reaching past the drawn edge into space no other spot wants */}
            <span aria-hidden className="absolute" style={{
              left: `${-reaches[i].pad.l / (s.w || 1) * 100}%`, right: `${-reaches[i].pad.r / (s.w || 1) * 100}%`,
              top: `${-reaches[i].pad.t / (s.h || 1) * 100}%`, bottom: `${-reaches[i].pad.b / (s.h || 1) * 100}%`,
            }} />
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
