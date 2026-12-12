"use client";

// The way into 「퍼즐 저택 살인사건」 (퍼즐 크라임 EP.2). EP.2 has its own door on the server (ms_episode_open('ep2'):
// supporters and the owner first → EP.1 reviewers and finishers → every member, 20271216400000_puzzle_crime_episode_gate.sql).
// A closed door shows why (owner 12/13: 「EP.1 클리어 후 할 수 있어요」 with a link to EP.1; while tested: supporters first,
// with the support link); an open one the start button.
// The server refuses every run of a closed episode either way. Starting adds #play, so the back button leaves the game.
import { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { DoorOpen, Heart, LogIn, Lock, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { trackSupportClick, useSupportUrl } from '@/components/SupportLink';
import { episodeOpen } from '@/lib/missingStudy/client';
import { EPISODE2_ID } from '@/lib/missingStudy/episode2';
import { puzzleCrimeEpisode } from '@/lib/puzzleCrime';
import MansionGame from './MansionGame';
import GameUpdates from '@/components/GameUpdates';

const PLAY = '#play';
const TESTING = puzzleCrimeEpisode(2)?.stage === 'testing';
const PREV = puzzleCrimeEpisode(puzzleCrimeEpisode(2)?.after ?? 0);
const COPY = {
  ko: {
    openBadge: 'EP.2 OPEN', openTitle: '저택의 문이 열려 있어요', openBody: '이상한 곳이 있으면 게임 속 제보로, 다 풀면 후기로 알려 주세요.', start: '저택으로 들어가기',
    lockBadge: '후원자 우선 공개', lockTitle: '지금은 후원자에게 먼저 열려 있어요', lockBody: 'EP.2는 후원자께 먼저 공개했어요. 모두에게 열리면 바로 알려 드릴게요.',
    soonBadge: '준비 중', soonTitle: '아직 봉인된 사건 파일이에요', soonBody: '문이 열리면 이 페이지에서 바로 시작할 수 있어요.',
    afterBadge: 'EP.1 클리어 후', afterTitle: 'EP.1 클리어 후 할 수 있어요', afterBody: '「사라진 퍼즐 작가의 서재」를 끝까지 풀면 저택의 문이 열려요. 이미 깼다면 로그인해 주세요.', afterGo: 'EP.1부터 플레이',
    signedOut: '후원자라면 로그인해 주세요.', signIn: '로그인', support: '후원하고 먼저 플레이', checking: '문을 확인하는 중…',
  },
  en: {
    openBadge: 'EP.2 OPEN', openTitle: 'The mansion door is open', openBody: 'Tell us with the in-game report if anything looks wrong, and leave a review when you finish.', start: 'Enter the mansion',
    lockBadge: 'Supporters first', lockTitle: 'Supporters play it first', lockBody: 'EP.2 opened to supporters first. We will let everyone know when it opens to all.',
    soonBadge: 'Coming soon', soonTitle: 'This case file is still sealed', soonBody: 'Once the door opens you can start right here.',
    afterBadge: 'After EP.1', afterTitle: 'Unlocks after clearing EP.1', afterBody: 'Finish 「The Missing Puzzle Maker’s Study」 and the mansion door opens. Already cleared it? Sign in.', afterGo: 'Play EP.1 first',
    signedOut: 'Supporters: please sign in.', signIn: 'Sign in', support: 'Support and play first', checking: 'Checking the door…',
  },
} as const;

export default function MansionEntry() {
  const { user, ready, signIn } = useAuth();
  const c = COPY[useLocale() === 'en' ? 'en' : 'ko'];
  const supportUrl = useSupportUrl();
  const [open, setOpen] = useState<boolean | null>(null);
  const [asked, setAsked] = useState(false);
  const [playing, setPlaying] = useState(false);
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
    if (!playing || !open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [playing, open]);
  const start = () => { window.location.hash = PLAY; };
  const exit = useCallback(() => {
    if (window.location.hash === PLAY) window.history.back();
    setPlaying(false);
  }, []);

  if (playing && open) return <MansionGame onExit={exit} />;

  const badge = (icon: React.ReactNode, text: string, tone: string) => <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black tracking-widest ${tone}`}>{icon}{text}</p>;
  return (
    <section className="rounded-2xl border border-[#d4b06a]/30 bg-[#121217]/85 p-4 sm:p-5">
      {!asked ? <p className="animate-pulse text-[13px] font-bold text-white/50">{c.checking}</p>
        : open ? <>
          {/* the update notes (lib/gameUpdates 'puzzle_mansion') live here: their dialog would open under the game's sheets */}
          <div className="flex flex-wrap items-center gap-2">{badge(<DoorOpen size={12} />, c.openBadge, 'bg-[#2a1a05] text-[#ffcf6e] ring-1 ring-[#f0a531]/50')}<GameUpdates game="puzzle_mansion" /></div>
          <h3 className="mt-3 break-keep text-lg font-black text-white">{c.openTitle}</h3>
          <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{c.openBody}</p>
          <button type="button" onClick={start} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4b06a] px-5 py-3 text-[15px] font-black text-[#1d160f] sm:w-auto"><DoorOpen size={17} />{c.start}</button>
        </> : PREV?.href ? <>
          {badge(<Lock size={12} />, c.afterBadge, 'bg-[#1b1206] text-[#ffe29a] ring-1 ring-[#e8c77a]/60')}
          <h3 className="mt-3 break-keep text-lg font-black text-white">{c.afterTitle}</h3>
          <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">{c.afterBody}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!user && <button type="button" onClick={() => signIn()} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-[13px] font-black text-[#17201e]"><LogIn size={14} />{c.signIn}</button>}
            <Link href={PREV.href} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#d4b06a] px-3 py-2.5 text-[13px] font-black text-[#1d160f]"><Play size={14} className="fill-current" />{c.afterGo}</Link>
          </div>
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
