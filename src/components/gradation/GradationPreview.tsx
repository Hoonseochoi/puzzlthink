"use client";

import { useLocale } from 'next-intl';
import { GR_CUPS, grTier } from '@/lib/gradation';
import { GrCup } from './GradationParts';
import { HtmlTile } from '../tiles/TileFrame';

// The row from the show's title card: 0 · 1 · 3 · 4 · 5 · 8 · 9 (sum 30).
const SHOW_ROW = [0, 1, 3, 4, 5, 8, 9];
const POS = Array.from({ length: GR_CUPS }, (_, p) => p);

/** Entry-screen art: the gradation rack on the prison wall. */
export default function GradationPreview() {
  const en = useLocale() === 'en';
  return (
    <div className="relative mx-auto flex h-[230px] w-[260px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-white/10 bg-[radial-gradient(ellipse_at_50%_35%,rgba(150,120,210,.35),rgba(22,18,30,.96)_72%)] px-3 md:w-full">
      <p className="absolute left-3 top-3 font-mono text-[9px] font-black tracking-[0.25em] text-white/40">SUM 30</p>
      <p className="mb-2 rounded-md border border-[#cbb6ff]/30 bg-black/40 px-2 py-0.5 text-[10px] font-black tracking-[0.2em] text-[#e9dcff]">{en ? 'PRISON MATCH' : '감옥 매치'}</p>
      <div className="grid w-full grid-cols-7 items-end gap-1">
        {POS.map((p) => <GrCup key={p} fluid tier={grTier(p)} value={SHOW_ROW[p]} />)}
      </div>
      <p className="mt-3 font-serif text-[22px] font-bold tracking-[0.08em] text-[#f1ecff]">{en ? 'Gradation' : '그라데이션'}</p>
    </div>
  );
}

/**
 * Home-card picture: a duel in progress. The other side's rack on top (only the cup colours show), my rack below
 * (one cube already spent, one lifted out), and the two black end cups facing off: my 9 against their hidden cube.
 */
export function GradationTile() {
  return (
    <HtmlTile background="radial-gradient(ellipse at 50% 45%, #5b4690, #17121f 72%)">
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-[18px]">
        <div className="grid w-full grid-cols-7 items-end gap-1 opacity-90">
          {POS.map((p) => <GrCup key={p} fluid tier={grTier(p)} dim={p === 0} />)}
        </div>
        <div className="relative flex w-full items-center justify-center gap-5">
          <span className="w-[78px]"><GrCup fluid tier={0} value={9} /></span>
          <span className="rounded-full bg-[#b073ff] px-2 py-0.5 font-mono text-[13px] font-black tracking-wider text-white shadow-[0_0_16px_rgba(176,115,255,.7)]">VS</span>
          <span className="w-[78px]"><GrCup fluid tier={0} value={null} /></span>
        </div>
        <div className="grid w-full grid-cols-7 items-end gap-1">
          {POS.map((p) => <GrCup key={p} fluid tier={grTier(p)} value={p === GR_CUPS - 1 ? undefined : SHOW_ROW[p]} used={p === 2} dim={p === GR_CUPS - 1} />)}
        </div>
      </div>
    </HtmlTile>
  );
}
