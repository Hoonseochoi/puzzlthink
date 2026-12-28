"use client";

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowRight, Check, ChevronDown, Users, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useBackClose } from '@/hooks/useBackClose';
import type { GameId } from '@/lib/stats';
import { CERT_GAMES, HARD_GAMES, HARD_MISSION_NEED, RANK_MISSION_NEED } from '@/lib/hardClear';
import { hellGames } from '@/lib/hell';
import { openShareEvent } from '@/lib/shareEvent';
import { getSupabase } from '@/lib/supabase';
import { Stone } from '../StoneAvatar';
import { type CatalogIcon } from './useIconCatalog';

/** The signed-in player's way to the HIDDEN MISSION icons. */
export type MissionProgress = { hardDone: Set<GameId>; hell: number; ranked: number; top10: number };

const GO = 'flex w-full items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-black transition active:scale-[.98]';
const GO_MAIN = `${GO} bg-[#17201e] text-white`;
const GO_MORE = `${GO} border border-black/15 text-[#17201e] hover:border-black/35`;

function Gauge({ part, children }: { part: number; children: ReactNode }) {
  return (
    <div className="mt-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-black/10"><span className="block h-full rounded-full bg-[#ff6b4a]" style={{ width: `${Math.min(100, part * 100)}%` }} /></div>
      <div className="mt-1.5 text-[11px] font-black text-black/55">{children}</div>
    </div>
  );
}

function MissionGauge({ icon, mine, progress }: { icon: CatalogIcon; mine: boolean; progress: MissionProgress }) {
  const t = useTranslations('IconCollection');
  const lang = useLocale() === 'en' ? 'en' : 'ko';
  const [open, setOpen] = useState(false);
  const m = icon.mission!;
  const total = m === 'hard' ? HARD_MISSION_NEED : m === 'hell' ? hellGames().length : RANK_MISSION_NEED;
  const n = m === 'hard' ? Math.min(progress.hardDone.size, HARD_MISSION_NEED) : m === 'hell' ? progress.hell : Math.min(progress.top10, RANK_MISSION_NEED);
  const words = mine ? t('missionDone') : m === 'rank' ? t('missionRankCount', { n, total, ranked: progress.ranked }) : t('missionCount', { n, total });
  if (m !== 'hard') return <Gauge part={n / total}>{words}</Gauge>;
  // ALL HARD: the games cleared, and the ones left as links to play them.
  const left = HARD_GAMES.filter((g) => !progress.hardDone.has(g)), cleared = HARD_GAMES.filter((g) => progress.hardDone.has(g));
  const none = <span className="text-[11px] font-bold text-black/40">{t('missionHardNone')}</span>;
  return (
    <Gauge part={n / total}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-1 py-1">
        {words}<span className="text-[#c2410c]">· {t(open ? 'missionHardClose' : 'missionHardOpen')}</span>
        <ChevronDown size={12} className={`text-[#c2410c] transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-1 space-y-2.5">
          <div>
            <p>{t('missionHardLeft', { n: left.length })}</p>
            <div className="mt-1 flex flex-wrap gap-1">{left.length ? left.map((g) => <Link key={g} href={CERT_GAMES[g].href} className="rounded-full border border-black/15 bg-white px-2 py-0.5 font-bold text-[#17201e] hover:border-black/40">{CERT_GAMES[g][lang]}</Link>) : none}</div>
          </div>
          <div>
            <p>{t('missionHardCleared', { n: cleared.length })}</p>
            <div className="mt-1 flex flex-wrap gap-1">{cleared.length ? cleared.map((g) => <span key={g} className="flex items-center gap-0.5 rounded-full bg-[#ffe9e1] px-2 py-0.5 font-bold text-[#c2410c]"><Check size={10} strokeWidth={3} />{CERT_GAMES[g][lang]}</span>) : none}</div>
          </div>
        </div>
      )}
    </Gauge>
  );
}

/** One icon, opened: how to get it and the way there first, then who has it. */
export default function IconSheet({ icon, mine, signedIn, count, progress, playSec, onClose }: {
  icon: CatalogIcon; mine: boolean; signedIn: boolean; count: number | undefined; progress: MissionProgress | null; playSec: number | null; onClose: () => void;
}) {
  const t = useTranslations('IconCollection');
  const locale = useLocale();
  const [rows, setRows] = useState<{ nickname: string; granted_at: string }[] | null>(null);
  const close = useRef<HTMLButtonElement>(null);
  useBackClose(true, onClose);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    if (icon.free) return;
    let alive = true;
    getSupabase()?.rpc('icon_holders', { p_icon: icon.id, p_limit: 60 }).then(({ data }) => { if (alive) setRows(Array.isArray(data) ? data as { nickname: string; granted_at: string }[] : []); });
    return () => { alive = false; };
  }, [icon]);

  const total = count ?? rows?.length ?? 0;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-3 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={icon.name} onClick={(e) => e.stopPropagation()} data-icon-sheet={icon.id}
        className="relative max-h-[85svh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-[26px] bg-white p-5 text-[#17201e] shadow-[0_24px_80px_rgba(0,0,0,.45)]">
        <button ref={close} type="button" onClick={onClose} aria-label={t('close')} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/5 text-black/60 hover:bg-black/10"><X size={16} /></button>
        <div className="flex items-center gap-4 pr-8">
          <span className="flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-3xl bg-[#f3f0e8]"><Stone name="" size={80} icon={icon.art} cover={false} border={0} /></span>
          <div className="min-w-0">
            <h2 className="break-keep text-lg font-black leading-tight">{icon.name}</h2>
            {(mine || icon.over) && (
              <p className="mt-2 flex flex-wrap gap-1 text-[11px] font-black">
                {mine && <span className="flex items-center gap-1 rounded-full bg-[#ff6b4a] px-2 py-0.5 text-white"><Check size={11} strokeWidth={3.5} />{t('owned')}</span>}
                {icon.over && <span className="rounded-full bg-black/10 px-2 py-0.5 text-black/60">{t('overTag')}</span>}
              </p>
            )}
          </div>
        </div>

        <h3 className="mt-4 text-[11px] font-black text-[#c2410c]">{t(icon.over ? 'aboutTitle' : 'howTitle')}</h3>
        <p className="mt-1 break-keep text-[15px] font-bold leading-6">{icon.how}</p>
        {icon.note && <p className="mt-1 break-keep text-[12px] font-bold leading-5 text-black/50">{icon.note}</p>}
        {icon.mission && (signedIn
          ? progress && <MissionGauge icon={icon} mine={mine} progress={progress} />
          : <p className="mt-2 text-[12px] font-bold text-black/50">{t('missionLocked')}</p>)}
        {icon.hours && playSec !== null && !mine && <Gauge part={playSec / 3600 / icon.hours}>{t('playMine', { h: (playSec / 3600).toFixed(1) })}</Gauge>}

        {!!icon.go?.length && (
          <div className="mt-4 flex gap-2">
            {icon.go.map((go, i) => 'share' in go
              ? <button key={go.label} type="button" onClick={() => { onClose(); openShareEvent(); }} className={GO_MAIN}>{go.label}<ArrowRight size={15} /></button>
              : <Link key={go.label} href={go.hash ? { pathname: go.href, hash: go.hash } : go.href} className={i ? GO_MORE : GO_MAIN}>{go.label}{!i && <ArrowRight size={15} />}</Link>)}
          </div>
        )}

        {!icon.free && (
          <div className="mt-5 border-t border-black/[.07] pt-4">
            <p className="flex items-center gap-1 text-xs font-black text-black/60"><Users size={13} />{total === 1 && rows?.[0] ? t('holdersOne', { name: rows[0].nickname }) : t('holdersTotal', { n: total })}</p>
            {!rows ? <p className="py-3 text-center text-xs font-bold text-black/40">…</p>
              : rows.length === 0 ? (!icon.over && <p className="mt-2 break-keep text-xs font-bold text-black/50">{t('holdersNone')}</p>)
              : rows.length > 1 && (
                <>
                  <ol aria-label={t('holdersTitle')} className="mt-2 max-h-[168px] space-y-1 overflow-y-auto overscroll-contain">
                    {rows.map((r, i) => (
                      <li key={i} className="flex items-center gap-2 rounded-xl bg-[#f6f4ee] px-3 py-1.5">
                        <span className="w-5 shrink-0 text-center text-[10px] font-black tabular-nums text-black/40">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold">{r.nickname}</span>
                        <span className="shrink-0 text-[10px] font-bold tabular-nums text-black/45">{new Date(r.granted_at).toLocaleDateString(locale === 'en' ? 'en-US' : 'ko-KR', { month: 'numeric', day: 'numeric' })}</span>
                      </li>
                    ))}
                  </ol>
                  {total > rows.length && <p className="mt-2 text-center text-[11px] font-bold text-black/45">{t('holdersMore', { n: total - rows.length })}</p>}
                </>
              )}
          </div>
        )}
      </div>
    </div>
  );
}
