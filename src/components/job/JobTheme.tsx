'use client';

import { useState } from 'react';
import JobMark from './JobMark';

/** The path the page was first opened on. Set once, when this code is first used in the browser. */
const openedHere = () => { try { const e = performance.getEntriesByType('navigation')[0]; return !!e && /\/job(\/|$|\?|#)/.test(new URL(e.name).pathname); } catch { return true; } };

/**
 * Coming in from the rest of the site, a blue sheet with the section's mark sweeps up over the page once, so that the
 * change of colours reads as a change of place. Mounted by the section's layout, so it does not run between its pages,
 * and not at all for someone who opened the section directly (from a search) or prefers less motion.
 */
export default function JobTheme() {
  const [show, setShow] = useState(() => typeof window !== 'undefined' && !openedHere() && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!show) return null;
  return (
    <div aria-hidden="true" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setShow(false); }} className="job-in pointer-events-none fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-[#17306f] text-white">
      <style>{'.job-in{animation:job-in .72s cubic-bezier(.7,0,.2,1) forwards}@keyframes job-in{0%,42%{clip-path:inset(0)}100%{clip-path:inset(0 0 100% 0)}}.job-in>svg{animation:job-pop .3s cubic-bezier(.2,1.5,.4,1) both}@keyframes job-pop{from{transform:scale(.6)}}'}</style>
      <JobMark size={92} uid="job-in" tone="dark" />
      <b className="text-[26px] font-black tracking-[-0.05em]">취업띵크</b>
    </div>
  );
}
