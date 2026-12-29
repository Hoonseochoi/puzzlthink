"use client";

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { getSupabase } from '@/lib/supabase';
import { type LiveNews, liveHref, liveIcon, liveText } from '@/lib/liveNews';

type Stage = 'pill' | 'open' | 'closing';

const OPEN_MS = 4600;
const MAX_QUEUE = 4;

/**
 * "Dynamic island" at the top of every page: live news from the whole site — a Slitherlink board claimed or taken,
 * an open-match win, a new #1, a PUZZLSTAGE record, today's challenges (src/lib/liveNews.ts). Events arrive as a Supabase Realtime broadcast sent by the database (no polling).
 * Tap it to open that game; it closes by itself.
 */
export default function LiveIsland() {
  const t = useTranslations('Live');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const [queue, setQueue] = useState<LiveNews[]>([]);
  const [stage, setStage] = useState<Stage>('pill');
  const timers = useRef<number[]>([]);
  const current = queue[0] ?? null;

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const hear = ({ payload }: { payload?: unknown }) => {
      const row = payload as LiveNews | undefined;
      if (!row?.kind || !row.name || !liveIcon(row.kind) || document.visibilityState !== 'visible') return; // nothing piles up in background tabs
      setQueue((list) => (list.length >= MAX_QUEUE ? list : [...list, row]));
    };
    // 'live2' carries the kinds added on 12/29: pages from before them word any kind they do not know as a hard clear
    const channel = supabase.channel('live-events').on('broadcast', { event: 'live' }, hear).on('broadcast', { event: 'live2' }, hear).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Each alert: a small pill grows into the message, stays a moment, then shrinks away.
  useEffect(() => {
    if (!current) return;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(30, () => setStage('open'));
    at(OPEN_MS, () => setStage('closing'));
    at(OPEN_MS + 450, () => { setStage('pill'); setQueue((list) => list.slice(1)); });
    const list = timers.current;
    return () => { list.forEach((id) => window.clearTimeout(id)); timers.current = []; };
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!current) return null;
  const text = liveText(current, t, tc, locale);
  const open = stage === 'open';

  return (
    <div data-focus-hide data-top-notice className="pointer-events-none fixed inset-x-0 top-2 z-[120] flex justify-center px-3" aria-live="polite">
      <Link
        href={liveHref(current)}
        onClick={() => setStage('closing')}
        className={`pointer-events-auto flex items-center overflow-hidden rounded-full bg-black text-white shadow-[0_10px_30px_rgba(0,0,0,.35)] ring-1 ring-white/10 transition-all duration-500 ease-[cubic-bezier(.2,.9,.25,1.15)] ${open ? 'max-w-[min(92vw,460px)] gap-2.5 py-2 pl-2 pr-4 opacity-100' : stage === 'closing' ? 'max-w-[120px] gap-0 py-2 pl-2 pr-2 opacity-0' : 'max-w-[120px] gap-0 py-2 pl-2 pr-2 opacity-100'}`}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm">{liveIcon(current.kind)}</span>
        <span className={`min-w-0 line-clamp-2 break-keep text-[12.5px] font-bold leading-[14.5px] transition-opacity duration-300 ${open ? 'opacity-100 delay-200' : 'opacity-0'}`}>{text}</span>
        <span className={`h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#3ddc97] ${open ? 'opacity-100' : 'opacity-0'}`} />
      </Link>
    </div>
  );
}
