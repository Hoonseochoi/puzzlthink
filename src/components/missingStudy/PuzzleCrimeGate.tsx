"use client";

// 퍼즐 크라임 is open to every signed-in member since 11/29 (puzzle_crime_open(), open_to_members). The entry page stays
// readable for everyone and for search engines; a signed-out visitor gets a sign-in notice in place of the start buttons.
// The server refuses their runs either way.
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { LogIn, Unlock } from 'lucide-react';
import GameGate from '@/components/GameGate';
import { useAuth } from '@/components/AuthProvider';
import { puzzleCrimeOpen } from '@/lib/missingStudy/client';

export default function PuzzleCrimeGate({ hero, guide, children }: { hero: ReactNode; guide: ReactNode; children: ReactNode }) {
  const t = useTranslations('PuzzleCrime');
  const { user, ready, signIn } = useAuth();
  // null: not known yet (the start button shows; if the player is locked the server says so in the game)
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    puzzleCrimeOpen().then((v) => { if (alive) setOpen(v); });
    return () => { alive = false; };
  }, [ready, user?.id]);
  // a shared #play link while locked: stay on the entry page, without the game's full-screen chrome
  useEffect(() => {
    if (open === false && window.location.hash === '#play') window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }, [open]);

  const lock = open === false ? {
    card: (
      <section className="rounded-2xl border border-[#e0a43a]/30 bg-[#121217]/85 p-4 sm:p-5">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#1f7a4d] px-3 py-1 text-[11px] font-black tracking-widest text-white"><Unlock size={12} />{t('badge')}</p>
        <h3 className="mt-3 break-keep text-lg font-black text-white">{t('title')}</h3>
        <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{t('body')}</p>
        {!user && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-white/[.05] px-3.5 py-3">
            <p className="min-w-0 flex-1 break-keep text-[12.5px] font-bold text-white/75">{t('signedOut')}</p>
            <button type="button" onClick={() => signIn()} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[12.5px] font-black text-[#17201e]"><LogIn size={14} />{t('signIn')}</button>
          </div>
        )}
      </section>
    ),
    bar: (
      <button type="button" onClick={() => signIn()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#e0a43a] px-5 py-2.5 text-sm font-extrabold text-[#2b2118] sm:flex-none">
        <LogIn size={15} />{t('bar')}
      </button>
    ),
  } : null;

  return (
    <GameGate game="missingStudy" accent="#e0a43a" ink="#2b2118" hero={hero} guide={guide} lock={lock}>
      {children}
    </GameGate>
  );
}
