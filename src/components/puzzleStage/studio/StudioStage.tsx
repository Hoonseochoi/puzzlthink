'use client';
// 움직이는 작은 무대: 진짜 무대와 같은 그림이에요. 화면 밖에 있거나 다른 창에 가려지면(rest) 쉬고, 움직임을 줄인 기기에서는 한 장면만 그려요.
import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import type { Song } from '@/lib/stage/songs';
import StageCover from '../StageCover';
import { Demo } from '../stageDemo';
import type { Look } from '../stageDraw';

function Live({ song, look, fever, rest }: { song: Song; look: Look; fever: boolean; rest: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), now = useRef({ look, fever });
  useEffect(() => { now.current = { look, fever }; });
  useEffect(() => {
    if (rest) return;
    const el = ref.current!, g = el.getContext('2d')!, demo = new Demo(song), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, w = 1, h = 1, dpr = 1, seen = true, clock = 3, last = 0;
    const paint = () => demo.paint(g, w, h, dpr, still ? 4.42 : clock % demo.length, now.current.look, now.current.fever);
    const loop = (time: number) => { clock += last ? Math.min(0.05, (time - last) / 1000) : 0; last = time; paint(); raf = seen ? requestAnimationFrame(loop) : 0; };
    const ro = new ResizeObserver(() => { const b = el.getBoundingClientRect(); if (!b.width || !b.height) return; w = b.width; h = b.height; dpr = Math.min(2, window.devicePixelRatio || 1); el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); paint(); }); ro.observe(el);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !still) { last = 0; raf = requestAnimationFrame(loop); } }); io.observe(el);
    const again = still ? window.setInterval(paint, 400) : 0;
    return () => { seen = false; cancelAnimationFrame(raf); window.clearInterval(again); ro.disconnect(); io.disconnect(); };
  }, [song, rest]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}

export default function StudioStage({ song, look, fever, rest = false, onFever, className }: { song: Song; look: Look; fever: boolean; rest?: boolean; onFever: (on: boolean) => void; className: string }) {
  const t = useTranslations('PuzzleStage');
  return (
    <div className={`relative w-full overflow-hidden ${className}`} style={{ background: song.art.stage }}>
      <div role="img" aria-label={t('rwPreview')} className="absolute inset-0">
        <StageCover song={song} size="bg" className="absolute left-1/2 top-1/2 h-auto min-h-full w-full max-w-none -translate-x-1/2 -translate-y-1/2" />
        <Live song={song} look={look} fever={fever} rest={rest} />
      </div>
      {/* 평소와 피버를 번갈아 봐요 */}
      <div className="absolute left-2 top-2 flex rounded-full bg-black/65 p-1">
        {[false, true].map((on) => <button key={String(on)} type="button" aria-pressed={fever === on} onClick={() => onFever(on)} className={`h-9 rounded-full px-3 text-[13px] font-black ${fever === on ? (on ? 'bg-[#ffd45e] text-[#1b1030]' : 'bg-white text-[#1b1030]') : 'text-white'}`}>{t(on ? 'rwFeverOn' : 'rwFeverOff')}</button>)}
      </div>
    </div>
  );
}
