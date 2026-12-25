"use client";

// 퍼즐 크라임 EP.2 trailer (owner 12/12: "실제 플레이 퍼즐들을 보여줘야지, 속도감 있는 트레일러로 슥슥"): a 19 s vertical cut of
// real puzzles being played (lockers, pattern lock, footprints, one-stroke, hitori, safe, 결합, 3D blocks, magic square,
// knife rack), recorded from the game's own lock components. Every puzzle is shown mid-solve with wrong or partial
// moves; no answer is shown. Silent. Starts muted and plays on its own once it scrolls into view (once), with
// controls; the counts go to source 'ep2-trailer'.
import { useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';
import { countPromo } from '@/lib/promoEvents';

// one cut per language: the captions and the locks' own words are part of the picture
const CUT = { ko: '/puzzle-mansion/trailer-ep2', en: '/puzzle-mansion/trailer-ep2-en' };
const SOURCE = 'ep2-trailer';

export default function MansionTeaser({ className = '' }: { className?: string }) {
  const en = useLocale() === 'en';
  const cut = CUT[en ? 'en' : 'ko'];
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v || typeof IntersectionObserver === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      v.play().catch(() => { /* autoplay refused: the poster and controls stay */ });
    }, { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <section id="trailer" aria-labelledby="pm-trailer" className={`mx-auto w-full max-w-[420px] scroll-mt-28 ${className}`}>
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 id="pm-trailer" className="flex items-center gap-2 text-[15px] font-black tracking-[-0.02em] text-white">
          <span className="rounded-[5px] bg-[#d0473f] px-1.5 py-[3px] font-mono text-[9.5px] font-black tracking-[0.16em] text-white">TRAILER</span>
          {en ? 'Puzzle Crime EP.2' : '퍼즐 크라임 EP.2 트레일러'}
        </h2>
        <span className="text-[11px] font-bold text-white/45">{en ? '19 s · no sound' : '19초 · 소리 없음'}</span>
      </div>
      <div className="mx-auto mt-2.5 w-full max-w-[340px] overflow-hidden rounded-[22px] bg-black shadow-[0_18px_50px_rgba(0,0,0,.6)] ring-1 ring-[#d4b06a]/35">
        <video
          ref={ref}
          className="block aspect-[9/16] w-full bg-black object-cover"
          src={`${cut}.mp4`} poster={`${cut}-poster.webp`}
          controls playsInline muted preload="metadata"
          aria-label={en ? 'Puzzle Crime EP.2 trailer: real puzzles from the game' : '퍼즐 크라임 EP.2 트레일러 영상 · 실제 게임 속 퍼즐'}
          onPlay={() => countPromo('trailer_play', SOURCE)}
          onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration && v.currentTime / v.duration >= 0.5) countPromo('trailer_half', SOURCE); }}
          onEnded={() => countPromo('trailer_end', SOURCE)}
        />
      </div>
    </section>
  );
}
