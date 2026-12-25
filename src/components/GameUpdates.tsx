"use client";

import { useMemo, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import { History, Sparkles, X } from 'lucide-react';
import { GAME_UPDATES, type GameUpdate, updateLogKey } from '@/lib/gameUpdates';
import { BUILT_AT } from '@/lib/season';
import { subscribeSeason } from '@/lib/useSeason';
import PushSettingsLink from './push/PushSettingsLink';
import ResultAd from './ResultAd';

const COPY = {
  ko: { tag: '업데이트', title: (name: string) => `${name} 업데이트`, latest: (d: string) => `최근 업데이트 ${d}`, ok: '확인', close: '닫기' },
  en: { tag: 'UPDATE', title: (name: string) => `${name} updates`, latest: (d: string) => `Last updated ${d}`, ok: 'Got it', close: 'Close' },
};

// "Seen" = the player opened the notes since the newest entry was added; until then the badge shows a red dot.
const seenKey = (game: string) => `game-updates-seen:${game}`;
const SEEN_EVENT = 'game-updates-seen';
const subscribe = (fn: () => void) => { window.addEventListener(SEEN_EVENT, fn); return () => window.removeEventListener(SEEN_EVENT, fn); };
const readSeen = (game: string) => { try { return localStorage.getItem(seenKey(game)); } catch { return null; } };

const NONE: GameUpdate[] = [];
/** A game's notes without those whose day has not come (`from`); a stored page shows what had come when it was built. */
function useNotes(game: string): GameUpdate[] {
  const items = GAME_UPDATES[game]?.items ?? NONE;
  // The latest `from` that has passed: a number, so it changes only when a waiting note comes due.
  const due = (at: number) => items.reduce((m, i) => (i.from && i.from <= at && i.from > m ? i.from : m), 0);
  const come = useSyncExternalStore(subscribeSeason, () => due(Date.now()), () => due(BUILT_AT));
  return useMemo(() => (items.some((i) => (i.from ?? 0) > come) ? items.filter((i) => (i.from ?? 0) <= come) : items), [items, come]);
}

/** "업데이트" badge for a game's header (`wide`: keeps its word on phones, where a header has no room for it): tap for that game's update notes (src/lib/gameUpdates.ts). Nothing when it has none. */
export default function GameUpdates({ game, wide = false }: { game: string; wide?: boolean }) {
  const log = GAME_UPDATES[game], items = useNotes(game);
  const en = useLocale() === 'en';
  const t = en ? COPY.en : COPY.ko;
  const [open, setOpen] = useState(false);
  const stamp = items.length ? `${items[0].date}:${items.length}` : '';
  const seen = useSyncExternalStore(subscribe, () => readSeen(game), () => stamp);
  if (!log || !items.length) return null;
  const name = en ? log.name.en : log.name.ko;
  const show = () => {
    setOpen(true);
    try { localStorage.setItem(seenKey(game), stamp); } catch { /* private mode: the dot just stays */ }
    window.dispatchEvent(new Event(SEEN_EVENT));
  };
  return <>
    <button type="button" data-focus-hide onClick={show} className="relative inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#3ddc97] to-[#2bb8ff] px-2.5 py-1 text-[10px] font-black tracking-[0.12em] text-[#06231a] shadow-[0_0_16px_rgba(61,220,151,.45)] transition hover:brightness-110 active:scale-95">
      {seen !== stamp && <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff4d5e] opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff4d5e]" /></span>}
      <Sparkles size={11} className={wide ? undefined : 'max-sm:h-3.5 max-sm:w-3.5'} /><span className={wide ? undefined : 'max-sm:sr-only'}>{t.tag}</span>
    </button>
    {open && createPortal(
      <div role="dialog" aria-modal="true" aria-label={t.title(name)} className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => setOpen(false)}>
        <section onClick={(e) => e.stopPropagation()} className="max-h-[86svh] w-full max-w-md overflow-y-auto rounded-t-[24px] bg-[#f9f7f1] p-5 text-[#17201e] shadow-2xl sm:rounded-[24px] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-lg font-black"><Sparkles size={18} />{t.title(name)}</h3>
            <button type="button" onClick={() => setOpen(false)} className="rounded-md p-2 text-black/40 hover:text-black" aria-label={t.close}><X size={16} /></button>
          </div>
          <p className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-[11px] font-bold text-black/40">{t.latest(items[0].date)}<PushSettingsLink look="line" /></p>
          <ul className="mt-4 space-y-2.5">
            {items.map((item, i) => {
              const Icon = item.icon;
              const text = en ? item.en : item.ko;
              return (
                <li key={i} className="flex gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#5b45c9] text-white"><Icon size={14} /></span>
                  <div className="min-w-0">
                    <p className="break-keep text-sm font-black"><span className="mr-1.5 inline-block rounded-full bg-[#5b45c9]/10 px-1.5 py-0.5 align-middle text-[10px] font-black leading-none text-[#5b45c9]">{item.date}</span>{text.title}</p>
                    <p className="mt-0.5 break-keep text-xs leading-5 text-black/55">{text.desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          {log.note && <p className="mt-3 break-keep text-center text-[11px] font-bold text-black/45">{en ? log.note.en : log.note.ko}</p>}
          <button type="button" onClick={() => setOpen(false)} className="mt-4 flex w-full items-center justify-center rounded-full bg-[#17201e] py-3 text-sm font-black text-white">{t.ok}</button>
          {/* after the OK button, kept well clear of it (the result ads elsewhere sit above their buttons) */}
          <ResultAd tone="light" className="mt-4" />
        </section>
      </div>,
      document.body,
    )}
  </>;
}

/**
 * The "업데이트" card of a game's entry screen (GameGate, beside the ranking): the two newest notes, and the badge
 * above that opens the whole history in its popup. Nothing for a game without notes.
 */
export function GameUpdatesSection({ game, tone = 'dark' }: { game: string; tone?: 'dark' | 'light' }) {
  const key = updateLogKey(game);
  const items = useNotes(key);
  const en = useLocale() === 'en';
  if (!items.length) return null;
  const dark = tone === 'dark';
  const latest = items.slice(0, 2);
  return (
    <section className={`flex flex-col rounded-2xl border p-4 sm:p-5 ${dark ? 'border-white/10 bg-white/[0.035]' : 'border-black/10 bg-white/70'}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[15px] font-black"><History size={16} className="text-(--accent)" />{en ? 'Updates' : '업데이트'}</h3>
        <GameUpdates game={key} wide />
      </div>
      <ul className="mt-3 space-y-1.5">
        {latest.map((item, i) => {
          const Icon = item.icon;
          const text = en ? item.en : item.ko;
          return (
            <li key={i} className={`flex gap-2.5 rounded-xl px-3 py-2.5 ${dark ? 'bg-white/[0.05]' : 'bg-white'}`}>
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-(--accent)/15 text-(--accent)"><Icon size={13} /></span>
              <div className="min-w-0">
                <p className="break-keep text-[13px] font-extrabold leading-5"><span className={`mr-1.5 font-mono text-[10px] font-black ${dark ? 'text-white/40' : 'text-black/40'}`}>{item.date}</span>{text.title}</p>
                <p className={`mt-0.5 line-clamp-2 break-keep text-[12px] leading-[1.6] ${dark ? 'text-white/55' : 'text-black/55'}`}>{text.desc}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
