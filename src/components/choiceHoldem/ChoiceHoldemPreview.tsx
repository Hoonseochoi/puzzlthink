"use client";

import { ChCard, PersonaStone } from './ChArt';

const FELT = 'radial-gradient(ellipse at 50% 30%, #18483f 0%, #0f2b2a 55%, #0a1517 100%)';

/** Entry-screen art: three shared cards, and the split — one face up, one face down — under the regulars' gaze. */
export default function ChoiceHoldemPreview() {
  return (
    <div className="relative mx-auto flex h-[250px] w-[250px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-[#4fe3c1]/30 md:w-full" style={{ background: FELT }}>
      <p className="absolute left-3 top-3 font-mono text-[9px] font-black tracking-[0.25em] text-white/45">CHOICE HOLD&apos;EM</p>
      <div className="absolute right-3 top-2"><PersonaStone id="yeou" size={40} /></div>
      <div className="flex gap-1.5">{[4, 4, 2].map((v, i) => <ChCard key={i} v={v} size="md" delay={0.1 + i * 0.1} />)}</div>
      <div className="mt-4 flex items-end gap-4">
        <span className="flex flex-col items-center gap-1"><ChCard v={1} size="md" delay={0.5} /><span className="rounded-full bg-[#4fe3c1] px-2 py-0.5 text-[9px] font-black text-[#05241c]">UP</span></span>
        <span className="flex flex-col items-center gap-1"><span className="rotate-6"><ChCard v={4} up={false} size="md" delay={0.6} /></span><span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-black text-white/60">DOWN</span></span>
      </div>
    </div>
  );
}

/** Home-card picture (in the 300px preview box like the other games). */
export function ChoiceHoldemTile() {
  return (
    <div className="relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] border-[#17201e] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl" style={{ background: FELT }}>
      <div className="flex gap-1">{[4, 4, 2].map((v, i) => <ChCard key={i} v={v} size="sm" />)}</div>
      <div className="mt-2 flex items-end gap-2"><ChCard v={1} size="sm" /><span className="rotate-6"><ChCard v={null} size="sm" /></span></div>
      <span className="absolute left-2 top-2 rounded-full bg-[#4fe3c1] px-2 py-0.5 font-mono text-[9px] font-black tracking-wider text-[#05241c] sm:left-3 sm:top-3">CHOICE</span>
    </div>
  );
}
