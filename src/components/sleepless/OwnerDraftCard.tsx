"use client";

// The series pages' card for an episode still in draft (stage 'owner' in lib/puzzleCrime): drawn only in the browser,
// and only for the maker (ms_episode_maker). Everyone else gets nothing at all, not even an empty slot.
import { ChevronRight, FlaskConical } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { OWNER_DRAFT_EPISODES, type PuzzleCrimeEpisode } from '@/lib/puzzleCrime';
import { useMaker } from './useMaker';

function DraftCard({ episode, locale }: { episode: PuzzleCrimeEpisode; locale: string }) {
  const maker = useMaker(episode.door ?? `ep${episode.no}`);
  if (!maker || !episode.href) return null;
  const en = locale === 'en';
  return (
    <Link href={episode.href} className="group flex items-center gap-3 rounded-[18px] border border-dashed border-[#7fd8ff]/45 bg-[#0b1220] p-3 text-white">
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp (no text in it) */}
      <img src={episode.cover.src} alt="" width={episode.cover.w} height={episode.cover.h} loading="lazy" decoding="async" className="h-[68px] w-[56px] shrink-0 rounded-[10px] object-cover ring-1 ring-white/15" style={{ objectPosition: episode.cover.focus }} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-black tracking-[0.18em] text-[#7fd8ff]">
          CASE No. {String(episode.no).padStart(3, '0')} · EP.{episode.no}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#7fd8ff]/15 px-1.5 py-[1px] font-sans text-[9.5px] tracking-normal text-[#bfeaff]"><FlaskConical size={10} />{en ? 'Draft · only you' : '초안 · 나만 보여요'}</span>
        </span>
        <span className="mt-0.5 block break-keep text-[15px] font-black leading-tight tracking-[-0.03em]">{en ? episode.en.title : `「${episode.ko.title}」`}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-white/50 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

export default function OwnerDraftCards({ locale, className }: { locale: string; className?: string }) {
  if (!OWNER_DRAFT_EPISODES.length) return null;
  return <div className={`empty:hidden ${className ?? ''}`}>{OWNER_DRAFT_EPISODES.map((e) => <DraftCard key={e.no} episode={e} locale={locale} />)}</div>;
}
