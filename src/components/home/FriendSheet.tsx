"use client";

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { KeyRound, Link2, Loader2, Swords, X } from 'lucide-react';
import { useRouter } from '@/i18n/routing';
import type { CatalogGame, GameId } from '@/lib/gameCatalog';
import { isRoomCode } from '@/lib/room';
import { openDialog } from '../OpenBar';
import { GAME_MODES } from '../gameModes';
import { homeClick } from './homeClick';

/**
 * 친구랑: pick the game, then make a room to invite into or enter the code a friend sent. The same rooms as each game's
 * own entry screen (GameGate): `${path}/room/${code}`. `games` comes most played first.
 */
export default function FriendSheet({ games, onClose }: { games: CatalogGame[]; onClose: () => void }) {
  const t = useTranslations('HomeToday');
  const tg = useTranslations('GameGate');
  const tc = useTranslations('Common');
  const router = useRouter();
  const list = games.filter((g) => GAME_MODES[g.id].rooms.length > 0);
  const [game, setGame] = useState<GameId | null>(list[0]?.id ?? null);
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !box.current) return; // Tab stays inside, as in GameSearch
      const all = [...box.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input')].filter((el) => el.offsetParent);
      const first = all[0], last = all[all.length - 1];
      if (!first) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = overflow; before?.focus?.(); };
  }, [onClose]);
  const modes = game ? GAME_MODES[game] : null;
  const enter = (e: FormEvent) => {
    e.preventDefault();
    const value = code.trim().toLowerCase();
    if (!modes || !isRoomCode(value)) { setWrong(true); return; }
    homeClick('quick', `code-${modes.path}`);
    router.push(`${modes.path}/room/${value}`);
  };
  const create = async (label: string, make: () => Promise<string>, path?: string) => {
    if (!modes) return;
    setCreating(label);
    homeClick('quick', `create-${modes.path}`);
    try { router.push(`${path ?? `${modes.path}/room`}/${await make()}`); } catch { setCreating(null); }
  };
  const STEP = 'text-[13px] font-black tracking-[-0.03em]';
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <section ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('friendTitle')} onClick={(e) => e.stopPropagation()} className="max-h-[88svh] w-full max-w-lg overflow-y-auto rounded-t-[26px] bg-[#f9f7f1] p-5 pb-[max(env(safe-area-inset-bottom),20px)] text-[#17201e] shadow-2xl outline-none sm:rounded-[26px]">
        <div className="flex items-center justify-between">
          <h3 className="text-[20px] font-black tracking-[-0.05em]">{t('friendTitle')}</h3>
          <button type="button" onClick={onClose} aria-label={t('close')} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-black/55 hover:text-black"><X size={18} /></button>
        </div>
        <p className={`mt-1 ${STEP}`}>{t('friendPick')}</p>
        <div className="mt-2 max-h-[204px] overflow-y-auto overscroll-contain rounded-2xl bg-white p-2 ring-1 ring-black/10">
          <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label={t('friendPick')}>
            {list.map((g) => (
              <button key={g.id} type="button" role="radio" aria-checked={game === g.id} onClick={() => { setGame(g.id); setWrong(false); }}
                className={`flex h-11 min-w-0 items-center gap-2 rounded-xl px-2.5 text-left text-[12.5px] font-black tracking-[-0.04em] transition ${game === g.id ? 'bg-[#17201e] text-white' : 'hover:bg-[#f3f0e8]'}`}>
                <span className="h-5 w-1.5 shrink-0 rounded-full" style={{ background: g.color }} /><span className="truncate">{tc(g.id)}</span>
              </button>
            ))}
          </div>
        </div>
        <p className={`mt-4 flex items-center gap-1.5 ${STEP}`}><Link2 size={14} />{t('friendNew')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {modes?.rooms.map((room) => (
            <button key={room.label} type="button" disabled={creating !== null} onClick={() => create(room.label, room.create, room.path)} className="flex h-12 min-w-[45%] flex-1 items-center justify-center gap-2 rounded-full bg-[#ffd36e] px-4 text-[14px] font-black tracking-[-0.03em] transition active:scale-[.98] disabled:opacity-60">
              {creating === room.label && <Loader2 size={15} className="animate-spin" />}{creating === room.label ? tg('creating') : tg(room.label)}
            </button>
          ))}
        </div>
        <form onSubmit={enter} className="mt-4">
          <label htmlFor="home-code" className={`flex items-center gap-1.5 ${STEP}`}><KeyRound size={14} />{t('friendCode')}</label>
          <div className="mt-2 flex gap-2">
            <input id="home-code" value={code} inputMode="numeric" autoComplete="off" maxLength={6} placeholder={tg('codePlaceholder')} onChange={(e) => { setCode(e.target.value.replace(/\s/g, '')); setWrong(false); }}
              className="h-12 min-w-0 flex-1 rounded-full border border-black/15 bg-white px-4 text-center font-mono text-[18px] font-black tracking-[0.4em] outline-none placeholder:text-black/25 focus:border-[#17201e]" />
            <button type="submit" className="h-12 shrink-0 rounded-full bg-[#17201e] px-6 text-[14px] font-black text-white active:scale-[.98]">{tg('join')}</button>
          </div>
          {wrong && <p role="alert" className="mt-2 text-[12px] font-bold text-[#c2361f]">{tg('codeInvalid')}</p>}
        </form>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-black/10 pt-3">
          <span className="min-w-0 break-keep text-[12.5px] font-bold text-black/60">{t('friendGuest')}</span>
          <button type="button" onClick={() => { onClose(); openDialog('create'); }} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-black ring-1 ring-black/15 active:scale-[.98]"><Swords size={13} />{t('friendOpen')}</button>
        </div>
      </section>
    </div>
  );
}
