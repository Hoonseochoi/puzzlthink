'use client';
// 꾸미기 하나의 견본: 진짜 무대와 같은 그림을 작게 한 번만 그려요. 스킨은 무대 한 장, 노트는 네 가지, 노트패드는 누르는 칸 쪽만, 글자는 콤보 숫자와 PERFECT.
import { useEffect, useRef } from 'react';
import type { Slot } from '@/lib/stage/rewards';
import type { Song } from '@/lib/stage/songs';
import { PLAIN } from './stageDraw';
import { Demo } from './stageDemo';
import { type NoteId, arrows, stamp } from './stageNotes';
import { type CountId, drawNumber, drawWord } from './stageCounts';
import type { PadId } from './stagePads';
import { skinReady } from './stageSkins';
import StageCover from './StageCover';

const W = 300, H = 400;
function paintNotes(el: HTMLCanvasElement, id: NoteId, neon: string) {
  const g = el.getContext('2d')!, lane = 92, dpr = 2; el.width = W * dpr; el.height = 160 * dpr; g.scale(dpr, dpr); g.fillStyle = '#0b0f1e'; g.fillRect(0, 0, W, 160);
  ([['tap', 90, 48], ['hold', 210, 48], ['slide', 90, 116], ['right', 210, 116]] as const).forEach(([k, x, y]) => { stamp(g, id, k, lane, dpr, neon, false, x, y, 1, 0); if (k === 'right') arrows(g, id, x, y, 1, lane, 1, 0.5); });
}
function paintCount(el: HTMLCanvasElement, id: CountId, neon: string) {
  const g = el.getContext('2d')!, dpr = 2; el.width = W * dpr; el.height = 160 * dpr; g.scale(dpr, dpr); g.fillStyle = '#0b0f1e'; g.fillRect(0, 0, W, 160);
  if (id === 'plain') {
    const put = (text: string, size: number, y: number, tones: readonly string[], x0: number, y0: number, x1: number, y1: number) => { const c = g.createLinearGradient(x0, y0, x1, y1); tones.forEach((v, i) => c.addColorStop(i / (tones.length - 1), v)); g.font = `italic 900 ${size}px system-ui, -apple-system, sans-serif`; g.fillStyle = c; g.fillText(text, W / 2 - 3, y); };
    g.textAlign = 'center'; put('128', 70, 112, ['#ffffff', neon], 0, 60, 0, 112); put('PERFECT', 28, 147, ['#7df3ff', '#fff3a0', '#ff9be8'], W / 2 - 62, 0, W / 2 + 62, 0); return;
  }
  drawNumber(g, id, '128', W / 2, 112, 51, 1, 'tone', dpr); drawWord(g, id, 'perfect', W / 2, 147, 22, 1, dpr);
}
export default function StageTile({ slot, id, song, className = '' }: { slot: Exclude<Slot, 'icon'>; id: string; song: Song; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!; let gone = false;
    if (slot === 'count') { paintCount(el, id as CountId, song.art.neon); return; }
    if (slot === 'note') { paintNotes(el, id as NoteId, song.art.neon); return; }
    const paint = () => { if (gone) return; el.width = W; el.height = H; new Demo(song).paint(el.getContext('2d')!, W, H, 1, 4.42, slot === 'skin' ? { ...PLAIN, skin: id } : { ...PLAIN, pad: id as PadId }, false); };
    paint(); if (slot === 'skin') void skinReady(id).then(paint);
    return () => { gone = true; };
  }, [slot, id, song]);
  if (slot === 'note' || slot === 'count') return <canvas ref={ref} aria-hidden className={`block aspect-[300/160] w-full ${className}`} />;
  return (
    <span aria-hidden className={`relative block w-full overflow-hidden ${slot === 'skin' ? 'aspect-[3/4]' : 'aspect-[300/160]'} ${className}`} style={{ background: song.art.stage }}>
      <StageCover song={song} size="bg" className="absolute left-1/2 top-1/2 h-full w-auto max-w-none -translate-x-1/2 -translate-y-1/2" />
      <canvas ref={ref} className="absolute inset-x-0 bottom-0 w-full" />
    </span>
  );
}
