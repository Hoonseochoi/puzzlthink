"use client";

import { useEffect, useState } from 'react';
import { READS, type ReadMoment } from '@/lib/reads';
import ReadCard from '../ReadCard';

/**
 * One article under a list of 기록실, about one of the games in it: the first of `paths` that has something for the moment
 * ('records': a game I keep losing, 'rank': how the best play it). Drawn after mount, in room kept for it.
 */
export default function RecordRead({ paths, moment, lead, className = 'mt-4' }: { paths: string[]; moment: ReadMoment; lead: (path: string) => string; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(id); }, []);
  const path = paths.find((p) => (moment === 'rank' ? READS[p]?.best?.length : p in READS));
  if (!path) return null;
  return <div className={`min-h-[64px] ${className}`}>{on && <ReadCard key={path} path={path} moment={moment} skin="paper" lead={lead(path)} />}</div>;
}
