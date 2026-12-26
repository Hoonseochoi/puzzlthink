"use client";

// EP.3: a scene to look around in (the desk, a room of the yacht, the exam room). One picture with its spots on it: a
// spot not looked at yet is marked by a soft light (only that something is there, never what), one looked at turns into
// a check with its name. A spot files a card, takes out a device, opens a lock or goes into a room; the picture around
// the spots does nothing. Which spots there are, where, and what they hold all come from the server's reveals (Scene3);
// this file only draws them and counts what is found.
import { useEffect, useState } from 'react';
import { Check, ChevronLeft, Maximize2, Search } from 'lucide-react';
import type { Closeup3, Scene3, Spot3 } from '@/lib/missingStudy/types';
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
function reach(spots: Box[], ratio: number): { pad: { l: number; r: number; t: number; b: number }; short: boolean }[] {
  const wantW = (TOUCH_PX / NARROW_PX) * 100;
  const wantH = (TOUCH_PX / (NARROW_PX / ratio)) * 100;
  return spots.map((s) => {
    const over = (a: Box, b: Box, axis: 'x' | 'y') => {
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
    // Still short, with nothing free to grow into: the neighbours are flush against it. One of them may be big enough
    // to lend — a wide panel beside a hairline seam loses a sliver and is still an easy thing to hit, while the seam
    // doubles. Only a neighbour that stays a fingertip wide after lending gives anything, so this can never rob one
    // target to feed another; where every neighbour is small too, nothing moves and the spot is reported as short.
    for (const [side, axis] of [['t', 'h'], ['b', 'h'], ['l', 'w'], ['r', 'w']] as const) {
      const want = axis === 'w' ? wantW : wantH, have = axis === 'w' ? s.w + pad.l + pad.r : s.h + pad.t + pad.b;
      if (have >= want - 0.01) continue;
      const flat = side === 'l' || side === 'r';
      const touching = spots.find((o) => o !== s && over(s, o, flat ? 'y' : 'x')
        && Math.abs(side === 'l' ? s.x - (o.x + o.w) : side === 'r' ? o.x - (s.x + s.w)
          : side === 't' ? s.y - (o.y + o.h) : o.y - (s.y + s.h)) < 0.01);
      if (!touching) continue;
      const spare = Math.max(0, (axis === 'w' ? touching.w : touching.h) - (axis === 'w' ? wantW : wantH));
      pad[side] += Math.min(want - have, spare / 2);
    }
    const short = (s.w + pad.l + pad.r) < wantW - 0.01 || (s.h + pad.t + pad.b) < wantH - 0.01;
    return { pad, short };
  });
}

type Box = { x: number; y: number; w: number; h: number };

/** Where a spot sits in what is being shown: as it is in the room, or measured against the close-up's crop. */
function frame(s: Spot3, c: Closeup3 | null): Box {
  return c ? { x: ((s.x - c.x) / c.w) * 100, y: ((s.y - c.y) / c.h) * 100, w: (s.w / c.w) * 100, h: (s.h / c.h) * 100 }
    : { x: s.x, y: s.y, w: s.w, h: s.h };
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

  // the corner of the picture being looked at close up, if any
  const [near, setNear] = useState<string | null>(null);
  const [art3, setArt3] = useState<{ w: number; h: number } | null>(null);
  const noteSize = (w: number, h: number) => setArt3((p) => (p && p.w === w && p.h === h ? p : { w, h }));
  const closeups = scene.closeups ?? [];
  // A close-up's name is its own; walking into another room simply finds none by that name, and the room is shown.
  const shown = closeups.find((c) => c.id === near) ?? null;

  const all = scene.spots.map((s) => ({ s, st: stateOf(s) })).filter((x) => x.st.shown);
  // in a close-up only what lives there; in the room everything that is not kept for one
  const spots = all.filter((x) => (shown ? x.s.in === shown.id : !x.s.in)).map((x) => ({ ...x, v: frame(x.s, shown) }));
  // What a percentage of the height is worth against one of the width depends on the shape of what is drawn, and the
  // pictures are not all one shape — the rooms of the lodge are 16:9, the bedrooms 3:2. Guessing it got the bedrooms
  // wrong in both directions, so the picture is asked its own size as it comes in; until it answers, the common shape
  // stands in. A close-up is the crop's shape, not the whole picture's.
  const ratio = (art3 ? art3.w / art3.h : 16 / 9) * (shown ? shown.w / shown.h : 1);
  const reaches = reach(spots.map((x) => x.v), ratio);
  const ev = all.filter((x) => x.st.evidence && x.st.ready);
  const got = ev.filter((x) => x.st.found).length;
  const left = ev.length - got;

  const say = (text: string, x: number, y: number) => setBubble((b) => ({ text, x, y, k: (b?.k ?? 0) + 1 }));

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {shown ? <button type="button" data-closeup-back onClick={() => setNear(null)}
          className="flex min-w-0 flex-1 items-center gap-1 text-left text-[13px] font-black text-white/80">
          <ChevronLeft size={15} className="shrink-0 text-white/50" /><span className="truncate">{shown.label}</span>
          <span className="shrink-0 text-[11px] font-bold text-white/40">· 물러나기</span></button>
          : title ? <p className="min-w-0 flex-1 truncate text-[13px] font-black text-white/80">{title}</p>
            : <span className="flex-1" />}
        {ev.length > 0 && <span data-found={`${got}/${ev.length}`} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-black ${left ? 'bg-white/10 text-white/80' : 'bg-[#8ff0c0]/15 text-[#8ff0c0]'}`}>
          {left ? <Search size={12} /> : <Check size={12} />}찾은 증거 {got}/{ev.length}</span>}
      </div>
      <div className="relative overflow-hidden rounded-2xl bg-black ring-1 ring-white/10" data-scene
        style={shown ? { aspectRatio: `${shown.w * (art3?.w ?? 16)} / ${shown.h * (art3?.h ?? 9)}` } : undefined}>
        {/* Close up, the same picture is blown up and slid so that only the corner in question is in the frame. */}
        {src ? (shown
          ? <div className="absolute inset-0"><Art3 src={src} onSize={noteSize} className="absolute max-w-none select-none" draggable={false} fallback={<ArtGap />}
            style={{ width: `${(100 / shown.w) * 100}%`, left: `${(-shown.x / shown.w) * 100}%`, top: `${(-shown.y / shown.h) * 100}%` }} /></div>
          : <Art3 src={src} onSize={noteSize} className="block w-full select-none" draggable={false} fallback={<ArtGap />} />)
          : <div className="grid aspect-[4/3] place-items-center text-[12px] font-bold text-white/40">사진을 불러오는 중…</div>}
        {/* A corner too crowded to pick things out of at this size: the whole of it is one tap, and it opens on its own. */}
        {!shown && closeups.map((c) => {
          const mine = all.filter((x) => x.s.in === c.id);
          if (!mine.length) return null;
          const done = mine.filter((x) => x.st.found).length;
          const live = mine.some((x) => x.st.ready && !x.st.found);
          return <button key={c.id} type="button" data-closeup={c.id} aria-label={`${c.label} 가까이 보기`} onClick={() => setNear(c.id)}
            style={{ left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, height: `${c.h}%` }}
            className={`absolute rounded-xl border-2 border-dashed transition ${live ? 'border-[#ffe29a]/70 bg-[#ffe29a]/10' : 'border-white/35 bg-black/15'}`}>
            {/* Its name sits in the middle of the corner and never breaks mid-phrase; it is held clear of the
             *  picture's edges, so a corner against the frame does not get its name cut in half. */}
            <span className="pointer-events-none absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-black/80 px-2 py-[3px] text-[10.5px] font-black text-white ring-1 ring-white/25"
              style={{ left: `${(Math.min(76, Math.max(24, c.x + c.w / 2)) - c.x) / c.w * 100}%` }}>
              <Maximize2 size={11} className={`shrink-0 ${live ? 'text-[#ffe29a]' : 'text-white/55'}`} />{c.label}
              <span className="shrink-0 text-white/50">{done}/{mine.length}</span></span>
          </button>;
        })}
        {spots.map(({ s, st, v }, i) => {
          const hit = (e: React.MouseEvent) => {
            e.stopPropagation();
            const line = onSpot(s);
            if (line) say(line, v.x + v.w / 2, v.y + v.h / 2);
          };
          // not looked at yet: a soft light (dim while what it holds has not come in); looked at: a check and its name
          const fresh = !st.found && st.ready;
          return <button key={s.id} type="button" data-spot={s.id} data-seen={st.found ? '1' : '0'} aria-label={st.found ? s.label : '살펴보기'} onClick={hit}
            style={{ left: `${v.x}%`, top: `${v.y}%`, width: `${v.w}%`, height: `${v.h}%` }}
            className={`absolute rounded-lg transition ${fresh ? 'border border-dashed border-[#ffe29a]/45 bg-[#ffe29a]/[0.06]' : st.found ? 'border border-transparent' : 'border border-dashed border-white/20'}`}>
            {/* the part that takes the tap, reaching past the drawn edge into space no other spot wants */}
            <span aria-hidden className="absolute" style={{
              left: `${-reaches[i].pad.l / (s.w || 1) * 100}%`, right: `${-reaches[i].pad.r / (s.w || 1) * 100}%`,
              top: `${-reaches[i].pad.t / (s.h || 1) * 100}%`, bottom: `${-reaches[i].pad.b / (s.h || 1) * 100}%`,
            }} />
            {!st.found && <span className={`pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${fresh ? 'ms-twinkle bg-[#ffe29a]' : 'bg-white/35'}`} />}
          </button>;
        })}
        {/* What has been found, marked over the picture rather than inside each box. In the room only a check: a box is
         *  as big as the thing it marks, and a roomful of names written across small things close together buries the
         *  picture they are drawn on — the cabinet disappeared behind its own five labels. Up close there is room, so
         *  there the name is written out. Either mark is measured in its own right, wraps when it must, and is kept
         *  clear of the picture's edges: the furthest its middle may sit from the centre leaves half of it inside. */}
        {spots.filter((x) => x.st.found).map(({ s, v }) => (shown
          ? <span key={`name-${s.id}`} className="pointer-events-none absolute z-[5] flex max-w-[140px] -translate-x-1/2 -translate-y-1/2 items-center gap-1 break-keep rounded-full bg-black/70 px-1.5 py-[2px] text-center text-[10px] font-black leading-tight text-white ring-1 ring-[#8ff0c0]/50"
            style={{ left: `${Math.min(78, Math.max(22, v.x + v.w / 2))}%`, top: `${Math.min(94, Math.max(6, v.y + v.h / 2))}%` }}>
            <Check size={10} className="shrink-0 text-[#8ff0c0]" />{s.label}</span>
          : <span key={`name-${s.id}`} aria-hidden className="pointer-events-none absolute z-[5] grid h-[17px] w-[17px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/70 ring-1 ring-[#8ff0c0]/50"
            style={{ left: `${Math.min(97, Math.max(3, v.x + v.w / 2))}%`, top: `${Math.min(94, Math.max(6, v.y + v.h / 2))}%` }}>
            <Check size={11} className="text-[#8ff0c0]" /></span>
        ))}
        {bubble && <span key={bubble.k} className="ms-fade-up pointer-events-none absolute z-10 max-w-[70%] -translate-x-1/2 break-keep rounded-2xl bg-black/85 px-3 py-1.5 text-center text-[12.5px] font-bold leading-snug text-white ring-1 ring-white/20"
          style={{ left: `${Math.min(65, Math.max(35, bubble.x))}%`, top: `${Math.min(80, Math.max(4, bubble.y - 12))}%` }}>{bubble.text}</span>}
      </div>
      {(() => {
        const look = spots.some((x) => !x.st.found && x.st.ready);
        const line = shown ? (look ? '빛나는 곳을 눌러요. 위를 누르면 방으로 물러나요.' : '위를 눌러 방으로 물러나요.')
          : look ? '빛나는 곳을 눌러 살펴봐요.' : closeups.length ? '테두리 쳐진 곳은 가까이 가서 봐요.' : null;
        return line && <p className="mt-1.5 text-[11px] font-bold text-white/45">{line}</p>;
      })()}
    </div>
  );
}
