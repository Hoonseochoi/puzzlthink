"use client";

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getSupabase } from '@/lib/supabase';
import { Coffee, Heart } from 'lucide-react';
import { AppReviewCard } from '@/components/playApp/AppReviewAsk';

/** Voluntary support goes through CTEE: supporters see only "PUZZLTHINK", never the developer's name or account. */
export const SUPPORT_URL = 'https://ctee.kr/place/puzzlthink/donation';
/** CTEE's English page, for the English site. */
export const SUPPORT_URL_EN = 'https://ctee.kr/place/puzzlthink?language=en';

/** The support link for the current site language. */
export function useSupportUrl() {
  return useLocale() === 'en' ? SUPPORT_URL_EN : SUPPORT_URL;
}

type SupportPlace = 'footer' | 'result' | 'hall' | 'open_rank' | 'hard_clear' | 'banner' | 'header' | 'cover_records' | 'cover_icons' | 'puzzle_crime' | 'puzzle_crime_review' | 'blog';
/** Counts clicks by place and page so we can measure whether each quiet link is useful. */
export function trackSupportClick(place: SupportPlace = 'footer') {
  try {
    const page = window.location.pathname.replace(/^\/(ko|en)(?=\/|$)/, '').split('/')[1] ?? '';
    getSupabase()?.rpc('count_support_click', { p_place: place, p_page: page || 'home' }).then(() => {});
  } catch { /* optional */ }
}

/** A single, unobtrusive voluntary-support link in the global footer. */
export default function SupportLink() {
  const t = useTranslations('Common');
  const supportUrl = useSupportUrl();
  return (
    <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('footer')} className="inline-flex items-center gap-1 text-black/35 transition hover:text-black/60">
      <Heart size={10} />{t('supportShort')}
    </a>
  );
}

/** After a game: a warm card asking for support (server costs), under the result. Never replaces "play again". */
export function ResultSupportCard({ won, className = '' }: { won?: boolean; className?: string }) {
  const t = useTranslations('Common');
  const supportUrl = useSupportUrl();
  const [shown, setShown] = useState(false);
  useEffect(() => { const id = window.requestAnimationFrame(() => setShown(true)); return () => window.cancelAnimationFrame(id); }, []);
  const title = won === true ? t('supportCardWon') : won === false ? t('supportCardLost') : t('supportCardTitle');
  const chips = [t('supportChipFree'), t('supportChipServer'), t('supportChipCover')];
  return (
    <>
    {/* Google Play app: support is hidden there, so the same spot asks testers for a Play Store review instead. */}
    <AppReviewCard className={className} />
    <div data-play-hide="support"
      className={`rounded-[20px] bg-gradient-to-br from-[#ff3d81]/70 via-[#ff6b4a]/50 to-[#ffc46b]/40 p-px shadow-[0_10px_34px_-12px_rgba(255,61,129,.55)] transition duration-500 ease-out motion-reduce:transition-none ${shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'} ${className}`}>
      <div className="relative overflow-hidden rounded-[19px] bg-[#140d14] px-4 pb-3.5 pt-4 text-left">
        <span className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#ff3d81]/25 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-14 -left-10 h-32 w-32 rounded-full bg-[#ff9a4a]/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff4f8f] to-[#ff7a4a] shadow-[0_0_18px_rgba(255,61,129,.6)]">
            <span className="absolute inset-0 rounded-full ring-2 ring-[#ff3d81]/40 motion-safe:animate-ping" />
            <Heart size={18} fill="currentColor" className="relative text-white" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#ffb3cc]/70">{t('supportCardKicker')}</p>
            <p className="mt-0.5 break-keep text-[15.5px] font-black leading-snug text-white">{title}</p>
          </div>
        </div>
        <p className="relative mt-2.5 break-keep text-[12.5px] leading-[1.6] text-white/65">{t('supportBannerBody')}</p>
        <div className="relative mt-2.5 flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <span key={c} className="rounded-full border border-[#ff8fb8]/25 bg-[#ff3d81]/10 px-2 py-[3px] text-[10.5px] font-extrabold text-[#ffc2d6]">{c}</span>
          ))}
        </div>
        <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('result')}
          className="group relative mt-3.5 flex items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-gradient-to-r from-[#ff3d81] to-[#ff6b4a] px-4 py-3 text-[13.5px] font-black text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.16),0_6px_20px_rgba(255,61,129,.4)] transition hover:brightness-110">
          <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-20deg] bg-white/20 opacity-0 transition-all duration-700 group-hover:left-[110%] group-hover:opacity-100" />
          <Heart size={15} fill="currentColor" />{t('supportCta')} →
        </a>
        <p className="relative mt-2 text-center text-[10.5px] leading-4 text-white/35">{t('supportCardNote')}</p>
      </div>
    </div>
    </>
  );
}

/** Heart button in the global header (desktop row and phones). */
export function HeaderSupportButton({ full = false }: { full?: boolean }) {
  const t = useTranslations('Common');
  const supportUrl = useSupportUrl();
  return (
    <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('header')}
      className={full
        ? 'flex w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#ff6b4a] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#ff5530]'
        : 'group relative flex h-10 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl bg-[#0a0a0f] pl-2.5 pr-3 text-white shadow-[0_0_14px_rgba(255,61,129,.45),inset_0_0_10px_rgba(255,61,129,.18)] ring-1 ring-[#ff3d81]/70 transition hover:shadow-[0_0_22px_rgba(255,61,129,.75),inset_0_0_12px_rgba(255,61,129,.3)]'}>
      {full ? <><Heart size={15} fill="currentColor" />{t('supportShort')}</> : <>
        {/* one neon tag: 개발자 응원하기 (no amount on it: the owner dropped 3,000원 from the header, 11/29) */}
        <span className="pointer-events-none absolute inset-x-2 top-0 h-px bg-gradient-to-r from-transparent via-[#ff8fb8] to-transparent" />
        <Heart size={15} fill="currentColor" className="shrink-0 text-[#ff3d81] drop-shadow-[0_0_6px_#ff3d81] transition group-hover:scale-110" />
        <span className="text-[12.5px] font-black leading-none tracking-[-0.02em] [text-shadow:0_0_8px_rgba(255,61,129,.9)]">{t('supportShort')}</span>
      </>}
    </a>
  );
}

const CHEER_DAY_KEY = 'puzzlthink_support_cheer_day';
const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

/** One warm line inside a ranking/clear celebration, under its share buttons. At most once a day per browser. */
export function CelebrationSupport({ place }: { place: 'hall' | 'open_rank' | 'hard_clear' }) {
  const t = useTranslations('Common');
  const supportUrl = useSupportUrl();
  const [show] = useState(() => { try { return localStorage.getItem(CHEER_DAY_KEY) !== todayKst(); } catch { return false; } });
  useEffect(() => { if (show) try { localStorage.setItem(CHEER_DAY_KEY, todayKst()); } catch { /* optional */ } }, [show]);
  if (!show) return null;
  return (
    <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick(place)}
      className="mt-3 flex items-center justify-center gap-1.5 rounded-[12px] border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[11px] font-bold leading-4 text-white/60 transition hover:bg-white/[0.08] hover:text-white/80">
      <Coffee size={13} className="shrink-0" /><span className="break-keep">{t('celebrationSupport')}</span>
    </a>
  );
}

/** The 개발 blog's top banner: the same CTEE support flow as the header button had, on the blog's dark page. */
export function BlogSupportBanner() {
  const t = useTranslations('Common');
  const supportUrl = useSupportUrl();
  return (
    <div data-play-hide="support" className="border-b border-white/[0.07] bg-[linear-gradient(90deg,rgba(255,61,129,.12),rgba(255,107,74,.08)_60%,transparent)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 lg:px-8">
        <p className="flex min-w-0 flex-1 items-start gap-2 text-[12.5px] leading-5 text-white/70">
          <Heart size={15} fill="currentColor" className="mt-0.5 shrink-0 text-[#ff3d81] drop-shadow-[0_0_6px_#ff3d81]" />
          <span className="break-keep"><b className="font-black text-white/90">{t('supportBannerTitle')}</b> <span className="hidden sm:inline">· {t('supportBannerShort')}</span></span>
        </p>
        <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('blog')}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#ff6b4a] px-4 py-2 text-[12.5px] font-black text-white shadow-[0_0_14px_rgba(255,107,74,.35)] transition hover:bg-[#ff5530]">
          <Heart size={13} fill="currentColor" />{t('supportCta')} →
        </a>
      </div>
    </div>
  );
}
