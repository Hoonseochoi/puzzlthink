"use client";

// The way into 「퍼즐 저택 살인사건」 (퍼즐 크라임 EP.2). EP.2 has its own door on the server (ms_episode_open('ep2'):
// supporters and the owner first → EP.1 reviewers and finishers → every signed-in member since 12/17,
// 20271227100000_puzzle_crime_ep2_open_ep3_reviewers.sql). A closed door shows why (signed out: sign in, members play free;
// while tested: supporters first, with the support link); an open one the start button.
// The server refuses every run of a closed episode either way. Starting adds #play, so the back button leaves the game.
import { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { DoorOpen, Heart, LogIn, Lock } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { trackSupportClick, useSupportUrl } from '@/components/SupportLink';
import { episodeLangReady, episodeOpen } from '@/lib/missingStudy/client';
import { EPISODE2_ID } from '@/lib/missingStudy/episode2';
import { puzzleCrimeEpisode } from '@/lib/puzzleCrime';
import MansionGame from './MansionGame';
import GameUpdates from '@/components/GameUpdates';

const PLAY = '#play';
const TESTING = puzzleCrimeEpisode(2)?.stage === 'testing';
/** Listed as open (its door 'series' since 12/17): a closed door means signed out (or a hiccup). */
const OPEN_TO_MEMBERS = puzzleCrimeEpisode(2)?.stage === 'open';
const COPY = {
  ko: {
    openBadge: 'EP.2 OPEN', openTitle: '저택의 문이 열려 있어요', openBody: '이상한 곳이 있으면 게임 속 제보로, 다 풀면 후기로 알려 주세요.', start: '저택으로 들어가기',
    lockBadge: '후원자 우선 공개', lockTitle: '지금은 후원자에게 먼저 열려 있어요', lockBody: 'EP.2는 후원자께 먼저 공개했어요. 모두에게 열리면 바로 알려 드릴게요.',
    soonBadge: '준비 중', soonTitle: '아직 봉인된 사건 파일이에요', soonBody: '문이 열리면 이 페이지에서 바로 시작할 수 있어요.',
    memberBadge: '회원 무료 공개', memberTitle: '로그인하면 바로 들어갈 수 있어요', memberBody: '구글 로그인 한 번이면 회원 누구나 무료로 플레이할 수 있어요. 진행 기록과 탐정 등급이 계정에 남아요.', memberSignIn: '로그인하고 무료로 플레이',
    waitTitle: '문을 열지 못했어요', waitBody: '잠시 후 다시 열어 주세요. 계속 잠겨 있으면 게임 속 제보로 알려 주세요.',
    signedOut: '후원자라면 로그인해 주세요.', signIn: '로그인', support: '후원하고 먼저 플레이', checking: '문을 확인하는 중…',
  },
  en: {
    openBadge: 'EP.2 OPEN', openTitle: 'The mansion door is open', openBody: 'Tell us with the in-game report if anything looks wrong, and leave a review when you finish.', start: 'Enter the mansion',
    lockBadge: 'Supporters first', lockTitle: 'Supporters play it first', lockBody: 'EP.2 opened to supporters first. We will let everyone know when it opens to all.',
    soonBadge: 'Coming soon', soonTitle: 'This case file is still sealed', soonBody: 'Once the door opens you can start right here.',
    memberBadge: 'Free for members', memberTitle: 'Sign in to step inside', memberBody: 'Sign in with Google once and any member plays for free. Your progress and detective grade stay with your account.', memberSignIn: 'Sign in and play free',
    waitTitle: 'The door did not open', waitBody: 'Please try again in a moment. If it stays locked, tell us with the in-game report.',
    signedOut: 'Supporters: please sign in.', signIn: 'Sign in', support: 'Support and play first', checking: 'Checking the door…',
  },
} as const;

export default function MansionEntry() {
  const { user, ready, signIn } = useAuth();
  const en = useLocale() === 'en';
  const c = COPY[en ? 'en' : 'ko'];
  const supportUrl = useSupportUrl();
  const [open, setOpen] = useState<boolean | null>(null);
  const [asked, setAsked] = useState(false);
  const [playing, setPlaying] = useState(false);
  // the game's English (undefined: not known yet; null: the game opens in Korean)
  const [words, setWords] = useState<Record<string, string> | null | undefined>(en ? undefined : null);
  useEffect(() => {
    if (!en) return;
    let alive = true;
    // whichever comes first settles it: the answer, or 8 s (a hung request must not keep the door shut: Korean then)
    const settle = (d: Record<string, string> | null) => { if (alive) setWords((w) => (w === undefined ? d : w)); };
    episodeLangReady(EPISODE2_ID, 'en').then((ok) => (ok ? import('@/lib/missingStudy/crimeEn').then((m) => m.CRIME_EN) : null)).catch(() => null).then(settle);
    const late = window.setTimeout(() => settle(null), 8000);
    return () => { alive = false; window.clearTimeout(late); };
  }, [en]);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    episodeOpen(EPISODE2_ID).then((v) => { if (alive) { setOpen(v); setAsked(true); } });
    return () => { alive = false; };
  }, [ready, user?.id]);
  // #play opens the game (a reload keeps the player in it); leaving the hash closes it
  useEffect(() => {
    const sync = () => setPlaying(window.location.hash === PLAY);
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    if (!playing || !open || words === undefined) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [playing, open, words]);
  const start = () => { window.location.hash = PLAY; };
  const exit = useCallback(() => {
    if (window.location.hash === PLAY) window.history.back();
    setPlaying(false);
  }, []);

  if (playing && open && words !== undefined) return <MansionGame onExit={exit} words={words} />;

  const badge = (icon: React.ReactNode, text: string, tone: string) => <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black tracking-widest ${tone}`}>{icon}{text}</p>;
  return (
    <section className="rounded-2xl border border-[#d4b06a]/30 bg-[#121217]/85 p-4 sm:p-5">
      {!asked ? <p className="animate-pulse text-[13px] font-bold text-white/50">{c.checking}</p>
        : open ? <>
          {/* the update notes (lib/gameUpdates 'puzzle_mansion') live here: their dialog would open under the game's sheets */}
          <div className="flex flex-wrap items-center gap-2">{badge(<DoorOpen size={12} />, c.openBadge, 'bg-[#2a1a05] text-[#ffcf6e] ring-1 ring-[#f0a531]/50')}<GameUpdates game="puzzle_mansion" /></div>
          <h3 className="mt-3 break-keep text-lg font-black text-white">{c.openTitle}</h3>
          <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{c.openBody}</p>
          <button type="button" onClick={start} disabled={playing} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4b06a] px-5 py-3 text-[15px] font-black text-[#1d160f] disabled:opacity-70 sm:w-auto"><DoorOpen size={17} />{playing ? c.checking : c.start}</button>
        </> : OPEN_TO_MEMBERS && !user ? <>
          {/* every signed-in member plays (owner 12/17): a guest signs in here */}
          {badge(<Lock size={12} />, c.memberBadge, 'bg-[#1b1206] text-[#ffe29a] ring-1 ring-[#e8c77a]/60')}
          <h3 className="mt-3 break-keep text-lg font-black text-white">{c.memberTitle}</h3>
          <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{c.memberBody}</p>
          <button type="button" onClick={() => signIn()} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4b06a] px-5 py-3 text-[15px] font-black text-[#1d160f] sm:w-auto"><LogIn size={16} />{c.memberSignIn}</button>
        </> : OPEN_TO_MEMBERS ? <>
          {badge(<Lock size={12} />, c.memberBadge, 'bg-white/10 text-white/80')}
          <h3 className="mt-3 break-keep text-lg font-black text-white">{c.waitTitle}</h3>
          <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{c.waitBody}</p>
        </> : TESTING ? <>
          {badge(<Heart size={12} className="fill-current" />, c.lockBadge, 'bg-[#1b1206] text-[#ffe29a] ring-1 ring-[#e8c77a]/60')}
          <h3 className="mt-3 break-keep text-lg font-black text-white">{c.lockTitle}</h3>
          <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{c.lockBody}</p>
          <div data-play-hide="support" className="mt-3 flex flex-wrap gap-2">
            {!user && <button type="button" onClick={() => signIn()} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-[13px] font-black text-[#17201e]"><LogIn size={14} />{c.signIn}</button>}
            <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('puzzle_crime')} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#ff6b4a] px-3 py-2.5 text-[13px] font-black text-white"><Heart size={14} className="fill-current" />{c.support}</a>
          </div>
          {!user && <p className="mt-2 text-[11.5px] font-bold text-white/45">{c.signedOut}</p>}
        </> : <>
          {badge(<Lock size={12} />, c.soonBadge, 'bg-white/10 text-white/80')}
          <h3 className="mt-3 break-keep text-lg font-black text-white">{c.soonTitle}</h3>
          <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{c.soonBody}</p>
        </>}
    </section>
  );
}
