"use client";

import { createContext, useCallback, useContext, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, DoorOpen, GraduationCap, Play, UsersRound } from 'lucide-react';
import { Link } from '@/i18n/routing';
import '../hell/hell.css';

/** What GameGate hands its title screen: the ways to start (labels already translated) and where the friend card is. */
export type TitleGate = {
  solo: boolean;
  options: { label: string; query?: string }[];
  /** The option picked until the player taps a chip (Practice for signed-out English visitors in the logic puzzles). */
  initial?: number;
  start: (query?: string) => void;
  /** Friend rooms exist: "친구와 하기" scrolls to their card (#friends). */
  friends: boolean;
  /** Open rooms waiting right now (null while loading or for games without open rooms). */
  openRooms: number | null;
  /** The page has a laid-out tutorial (#how-to-play). */
  tutorial: boolean;
  /** The start button, watched so the bottom bar can stay away while it is on screen. */
  watchCta: (el: HTMLElement | null) => void;
};

export const TitleGateContext = createContext<TitleGate | null>(null);

/**
 * The title screen's buttons: one big start button for the picked mode, the modes as chips, and two smaller ways in
 * (friends or open rooms, and the guide or how-to-play). Renders nothing outside GameGate.
 */
export default function TitleActions({ guide, dark = true }: { guide?: string | null; dark?: boolean }) {
  const gate = useContext(TitleGateContext);
  const t = useTranslations('GameGate');
  const [picked, setPicked] = useState<number | null>(null);
  const watch = gate?.watchCta;
  const cta = useCallback((el: HTMLButtonElement | null) => watch?.(el), [watch]);
  if (!gate || !gate.options.length) return null;
  const current = Math.min(picked ?? gate.initial ?? 0, gate.options.length - 1);
  const option = gate.options[current];
  const isHell = (o: { query?: string }) => !!o.query?.split('&').includes('difficulty=hell'); // 매우 어려움 wears the hell mode fire
  const ghost = `flex h-12 min-w-0 items-center justify-center gap-2 rounded-[14px] border px-3 text-[14px] font-extrabold transition ${dark ? 'border-white/13 bg-white/[0.055] hover:bg-white/10' : 'border-black/12 bg-white/80 hover:bg-white'}`;
  const rooms = gate.openRooms ?? 0;
  const second = guide
    ? <Link href={guide} className={ghost}><GraduationCap size={17} className="shrink-0 text-(--accent)" /><span className="truncate">{t('heroGuide')}</span></Link>
    : gate.tutorial ? <a href="#how-to-play" className={ghost}><BookOpen size={17} className="shrink-0 text-(--accent)" /><span className="truncate">{t('howToPlay')}</span></a> : null;
  const first = gate.friends
    ? <a href={rooms > 0 ? '#open-rooms' : '#friends'} className={ghost}>
        {rooms > 0 ? <DoorOpen size={17} className="shrink-0 text-(--accent)" /> : <UsersRound size={17} className="shrink-0 text-(--accent)" />}
        <span className="truncate">{rooms > 0 ? t('heroOpenRooms', { n: rooms }) : t('heroFriends')}</span>
      </a>
    : null;

  return (
    <div>
      <button ref={cta} type="button" onClick={() => gate.start(option.query)}
        className={`relative mt-5 flex h-[62px] w-full items-center justify-center gap-3 overflow-hidden rounded-[18px] px-6 transition ${isHell(option) ? 'hx-btn' : 'ka-cta bg-[linear-gradient(180deg,var(--accent),color-mix(in_srgb,var(--accent)_78%,#000))] text-(--accent-ink) shadow-[0_10px_34px_-8px_var(--accent-glow),inset_0_1px_0_rgba(255,255,255,.35)]'} hover:brightness-110 active:scale-[.99] md:h-[66px] md:w-auto md:min-w-[300px] md:justify-start`}>
        <Play size={20} fill="currentColor" className="shrink-0" />
        <span className="flex min-w-0 flex-col items-start leading-tight">
          <span className="text-[19px] font-black tracking-[-0.03em]">{t(gate.solo ? 'heroPlaySolo' : 'heroPlayAi')}</span>
          <span className="max-w-full truncate text-[11.5px] font-bold opacity-75">{option.label}</span>
        </span>
      </button>
      {gate.options.length > 1 && (
        <div role="radiogroup" aria-label={t('heroModes')} className="-mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {gate.options.map((o, i) => {
            const on = i === current;
            return (
              <button key={o.label} type="button" role="radio" aria-checked={on} onClick={() => setPicked(i)}
                className={`h-[34px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-extrabold transition ${isHell(o) ? (on ? 'hx-btn border-transparent' : dark ? 'border-[#ff7a4a]/50 bg-[#1a1028] text-[#ffc48a]' : 'border-[#e8247c]/40 bg-white/70 text-[#b3164f]') : on ? 'border-(--accent)/60 bg-(--accent)/15 text-(--accent)' : dark ? 'border-white/10 bg-white/[0.045] text-white/60 hover:text-white' : 'border-black/10 bg-white/70 text-black/55 hover:text-black'}`}>
                {on && '✓ '}{o.label}
              </button>
            );
          })}
        </div>
      )}
      {(first || second) && <div className={`mt-2.5 grid gap-2 ${first && second ? 'grid-cols-2' : 'grid-cols-1'} md:max-w-[460px]`}>{first}{second}</div>}
    </div>
  );
}
