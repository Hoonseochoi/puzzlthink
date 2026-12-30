"use client";

// One article at the moment it helps: after a loss, a slow clear, a best, a failed tower floor or 지역대전 board, in a 복기.
// At most one per result screen, below the buttons, never over a board or between two buttons. What it offers and what
// this browser already saw: src/lib/reads.ts, src/lib/readStore.ts.
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { BookOpen, ChevronRight } from 'lucide-react';
import { Link, usePathname } from '@/i18n/routing';
import { gaEvent } from '@/lib/ga';
import { READ_LABEL, type ReadMoment } from '@/lib/reads';
import { noteOpened, noteShown, pickRead } from '@/lib/readStore';

const SKIN = {
  /** The blue button right under a result's own buttons. */
  loud: 'bg-[#2f6bff] shadow-[0_6px_22px_rgba(47,107,255,.45)] ring-white/25 hover:bg-[#4a7eff]',
  /** On a dark card whose own button is the accent (tower, 지역대전, 복기). */
  quiet: 'bg-white/[0.07] ring-white/15 hover:bg-white/[0.12]',
};

/**
 * Mount it when the moment has come (a loss is on the record, the board failed): the piece is picked once, on mount, and
 * stays. Client only: it reads localStorage. Renders nothing when there is nothing new for a moment without a guide.
 */
export default function ReadCard({ path, moment, skin = 'loud', className = '' }: {
  path: string; moment: ReadMoment; skin?: keyof typeof SKIN; className?: string;
}) {
  const t = useTranslations('Common');
  const l = useLocale() === 'en' ? 'en' : 'ko';
  const pathname = usePathname();
  const [read] = useState(() => (typeof window === 'undefined' ? null : pickRead(path, moment)));
  const counted = useRef(false);
  useEffect(() => {
    if (!read || counted.current) return;
    counted.current = true;
    noteShown(read);
    gaEvent('read_shown', { content_type: moment, content_id: read.href });
  }, [read, moment]);
  if (!read) return null;
  const guide = read.kind === 'guide';
  return (
    // From a friend/open room it opens in a new tab, so reading does not drop the player out of the room.
    <Link href={read.href} {...(pathname.includes('/room/') ? { target: '_blank' } : {})} data-guide-nudge={moment} data-read={read.href}
      onClick={() => { noteOpened(read); gaEvent('read_click', { content_type: moment, content_id: read.href }); }}
      className={`flex min-h-[56px] w-full items-center gap-3 rounded-[12px] px-4 py-2.5 text-left text-white ring-1 ring-inset transition active:scale-[.98] ${SKIN[skin]} ${className}`}>
      <BookOpen size={20} className="shrink-0" />
      <span className="min-w-0 flex-1 break-keep">
        <span className={`block text-[12px] font-bold leading-4 ${skin === 'quiet' ? 'text-white/65' : ''}`}>{guide ? t('guideNudgeLead') : READ_LABEL[read.kind][l]}</span>
        <span className="block text-[15px] font-black leading-5">{guide ? t('guideNudgeCta') : read[l]}</span>
      </span>
      <ChevronRight size={18} className="shrink-0" />
    </Link>
  );
}
