'use client';

// The one ad on the mock exam screen. It is mounted once per sitting, not per question, so 다음 never asks for a new one.
//
// AdSense allows an ad that stays put while the content scrolls on desktop only, 300px wide or less, never on phones or
// tablets (Ad formats FAQ → Sticky ads, support.google.com/adsense/answer/10734935). So there are two places:
// - a wide window driven by a mouse: it stands still in the right margin, 150px from the paper and from every control;
// - everywhere else: a banner on top of the paper, in the same place at every question, that scrolls away with it.
// Which one is picked when the exam opens and never changes; a side unit that no longer fits after a resize is hidden.
import { useEffect, useState } from 'react';
import AdSlot from '@/components/AdSlot';
import { DESKTOP } from '@/components/SideStickyAd';

const COLUMN = 768, NEAR = 150, EDGE = 24, LABEL = 18;
/** Room above and below the unit, and the exam's header and footer bars. */
const PAD = 24, BARS = 130;
const SIZES = [
  { w: 300, h: 600, cls: 'w-[300px] h-[600px]' },
  { w: 160, h: 600, cls: 'w-[160px] h-[600px]' },
  { w: 300, h: 250, cls: 'w-[300px] h-[250px]' },
];
export type ExamAdSpot = (typeof SIZES)[number] | 'top';

const fits = (s: { w: number; h: number }) => window.matchMedia(DESKTOP).matches
  && COLUMN / 2 + NEAR + s.w + EDGE <= window.innerWidth / 2 && BARS + PAD * 2 + LABEL + s.h <= window.innerHeight;

export const pickExamAd = (): ExamAdSpot => SIZES.find(fits) ?? 'top';

/** First in the scrolling paper. The box is held at its full height, so neither a fill nor a no-fill moves the question. */
export function ExamTopAd() {
  return <div data-exam-ad="top" className="mb-8 h-[78px] sm:h-[108px]"><AdSlot placement="stickySide" tone="light" thin size="w-full h-[60px] sm:h-[90px]" /></div>;
}

/** Beside the paper, from the header down to the footer; the memo pad keeps to the paper's width and never reaches it. */
export function ExamSideAd({ spot }: { spot: Exclude<ExamAdSpot, 'top'> }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const check = () => setOn(fits(spot));
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [spot]);
  return (
    <aside data-exam-ad="side" className={`absolute ${on ? '' : 'hidden'}`} style={{ top: PAD, width: spot.w, left: `calc(50% + ${COLUMN / 2 + NEAR}px)` }}>
      <AdSlot placement="stickySide" tone="light" size={spot.cls} />
    </aside>
  );
}
