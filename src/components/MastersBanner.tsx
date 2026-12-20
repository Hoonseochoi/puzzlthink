"use client";

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ChevronRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { PLAYER_COLUMNS } from '@/content/devlog/playerColumns';
import { type ColumnSubject, loadColumnSubjects } from '@/lib/columnSubjects';
import { Stone } from './StoneAvatar';

const ADVANCE_MS = 4000;
const LABEL = { ko: '고수들의 비법', en: "Masters' secrets" } as const;

/**
 * 「고수들의 비법」: a slim one-line banner on the home that turns through the 고수 칼럼 (ranker play-analysis
 * articles), each with its player's stone. Always the same height (the static list renders on the server; the stones
 * arrive from column_subjects_public later and only swap the icon), so nothing below it moves.
 * Advances every 4 s from a random start, swipes left/right, pauses while touched or hovered; a tap opens the article.
 */
export default function MastersBanner({ className = '' }: { className?: string }) {
  const en = useLocale() === 'en';
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [subjects, setSubjects] = useState<Map<string, ColumnSubject> | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const n = PLAYER_COLUMNS.length;

  useEffect(() => {
    let alive = true;
    // a random first column, picked after hydration so the server HTML and the first render agree
    const start = Math.floor(Math.random() * n);
    const id = window.setTimeout(() => { if (alive) setI(start); }, 0);
    loadColumnSubjects().then((m) => { if (alive) setSubjects(m); });
    return () => { alive = false; window.clearTimeout(id); };
  }, [n]);

  useEffect(() => {
    if (paused || n < 2) return;
    const id = window.setInterval(() => { if (document.visibilityState === 'visible') setI((v) => (v + 1) % n); }, ADVANCE_MS);
    return () => window.clearInterval(id);
  }, [paused, n]);

  const col = PLAYER_COLUMNS[i % n];
  const who = subjects?.get(col.slug);
  const copy = en ? col.en : col.ko;
  return (
    <Link href={`/devlog/${col.slug}`}
      aria-label={`${en ? LABEL.en : LABEL.ko} · ${copy.title}`}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; swiped.current = false; setPaused(true); }}
      onTouchMove={(e) => {
        const s = touch.current, t = e.touches[0];
        if (s && Math.abs(t.clientX - s.x) > 12 && Math.abs(t.clientX - s.x) > Math.abs(t.clientY - s.y)) swiped.current = true;
      }}
      onTouchEnd={(e) => {
        const s = touch.current, t = e.changedTouches[0];
        touch.current = null;
        setPaused(false);
        if (!s || !swiped.current) return;
        const dx = t.clientX - s.x;
        if (Math.abs(dx) >= 36) setI((v) => (v + (dx < 0 ? 1 : n - 1)) % n);
      }}
      onTouchCancel={() => { touch.current = null; setPaused(false); }}
      onClick={(e) => { if (swiped.current) { e.preventDefault(); swiped.current = false; } }}
      className={`relative flex h-12 items-center gap-2 overflow-hidden rounded-[14px] bg-[linear-gradient(100deg,#fff6dc_0%,#ffffff_55%)] pl-2 pr-2.5 text-[#17201e] ring-1 ring-[#e8c77a]/70 [touch-action:pan-y] active:scale-[.99] ${className}`}>
      <span className="shrink-0 rounded-full bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] px-2 py-1 text-[10px] font-black tracking-[0.02em] text-[#3b2604]">{en ? LABEL.en : LABEL.ko}</span>
      <span key={col.slug} className="flex min-w-0 flex-1 items-center gap-1.5 animate-[iconChip_.35s_ease-out] motion-reduce:animate-none">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center">
          <Stone name={who?.nickname ?? col.nickname} size={26} stone={who ? who.stone : null} />
        </span>
        <span className="min-w-0 flex-1 truncate text-[12.5px] font-black tracking-[-0.02em]">{copy.title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-0.5" aria-hidden="true">
        <span className="font-mono text-[9.5px] font-bold text-black/30">{(i % n) + 1}/{n}</span>
        <ChevronRight size={15} className="text-black/40" />
      </span>
    </Link>
  );
}
