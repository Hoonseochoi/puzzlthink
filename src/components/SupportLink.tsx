"use client";

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getSupabase } from '@/lib/supabase';
import { Coffee, Heart, X } from 'lucide-react';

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

/** After a game: support keeps the free games running (server costs), with a clear button. Never replaces "play again". */
export function CoffeeNudge({ tone = 'dark', className = '' }: { tone?: 'light' | 'dark'; className?: string }) {
  const t = useTranslations('Common');
  const supportUrl = useSupportUrl();
  const dark = tone === 'dark';
  return (
    <div data-play-hide="support" className={`rounded-[18px] border p-4 text-left ${dark ? 'border-[#ff8a65]/25 bg-[#ff6b4a]/[0.08]' : 'border-[#e8590c]/20 bg-[#fff4ec]'} ${className}`}>
      <p className={`flex items-center gap-1.5 text-[13px] font-black ${dark ? 'text-[#ffb199]' : 'text-[#c2410c]'}`}><Heart size={15} className="shrink-0" />{t('supportBannerTitle')}</p>
      <p className={`mt-1.5 break-keep text-[12px] leading-5 ${dark ? 'text-white/65' : 'text-black/60'}`}>{t('supportBannerBody')}</p>
      <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('result')}
        className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#ff6b4a] px-4 py-2.5 text-[13px] font-black text-white transition hover:bg-[#ff5530]">
        <Heart size={14} fill="currentColor" />{t('supportCta')}
      </a>
      <p className={`mt-2 text-center text-[10px] leading-4 ${dark ? 'text-white/35' : 'text-black/35'}`}>{t('supportNote')}</p>
    </div>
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

const BANNER_DAY_KEY = 'puzzlthink_support_banner_day';

/** Slim notice above the header: the games are free, support covers the servers. Hidden for the rest of the day once closed. */
export function SupportBanner() {
  const t = useTranslations('Common');
  const supportUrl = useSupportUrl();
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    let off = false;
    try { off = localStorage.getItem(BANNER_DAY_KEY) === todayKst(); } catch { /* optional */ }
    const id = window.setTimeout(() => setHidden(off), 0);
    return () => window.clearTimeout(id);
  }, []);
  if (hidden) return null;
  const close = () => { try { localStorage.setItem(BANNER_DAY_KEY, todayKst()); } catch { /* optional */ } setHidden(true); };
  return (
    <div data-play-hide="support" className="bg-[#17201e] text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
        <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('banner')} className="flex min-w-0 flex-1 items-center justify-center gap-2 text-[12px] font-bold">
          <Heart size={14} className="shrink-0 text-[#ff8a65]" />
          <span className="min-w-0 truncate">{t('supportBannerShort')}</span>
          <span className="shrink-0 rounded-full bg-[#ff6b4a] px-2.5 py-0.5 text-[11px] font-black">{t('supportCta')} →</span>
        </a>
        <button type="button" onClick={close} aria-label={t('supportDismiss')} title={t('supportDismiss')} className="shrink-0 rounded-full p-1 text-white/45 transition hover:bg-white/10 hover:text-white"><X size={14} /></button>
      </div>
    </div>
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
