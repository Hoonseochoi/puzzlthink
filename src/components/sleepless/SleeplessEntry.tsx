"use client";

// The way into 퍼즐 크라임 EP.3 while it is a draft (owner 12/13: "나만 할 수 있게 열어 놔 줘"). The page itself shows
// nothing of the episode: only the maker (ms_episode_maker) sees its title, its picture and the start button, and the
// server refuses every other run anyway (ms_episode_open with the door 'off'). Starting adds #play, so the back
// button leaves the game.
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { FlaskConical, Lock, LogIn, Play } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { puzzleCrimeEpisode } from '@/lib/puzzleCrime';
import { useMaker } from './useMaker';

// the game (and its text) is fetched only when the maker starts it
const SleeplessGame = dynamic(() => import('./SleeplessGame'), { ssr: false });

const PLAY = '#play';
const EP = puzzleCrimeEpisode(3)!;

export default function SleeplessEntry() {
  const { user, ready, signIn } = useAuth();
  const maker = useMaker(EP.door ?? 'ep3');
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const sync = () => setPlaying(window.location.hash === PLAY);
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    if (!playing || !maker) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [playing, maker]);
  const exit = useCallback(() => {
    if (window.location.hash === PLAY) window.history.back();
    setPlaying(false);
  }, []);

  if (!ready || maker === null) return <p className="animate-pulse p-6 text-center text-[13px] font-bold text-white/45">확인하는 중…</p>;
  if (!maker) return (
    <section className="mx-auto mt-16 max-w-[420px] rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
      <Lock size={22} className="mx-auto text-white/50" />
      <h1 className="mt-3 text-[18px] font-black">열 수 없는 페이지예요</h1>
      <p className="mt-1.5 text-[13px] font-bold text-white/55">아직 준비 중인 페이지예요.</p>
      {!user && <button type="button" onClick={() => signIn()} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-[13px] font-black text-[#17201e]"><LogIn size={14} />로그인</button>}
    </section>
  );
  if (playing) return <SleeplessGame onExit={exit} />;
  return (
    <div>
      <div className="relative mx-auto max-w-[620px] overflow-hidden sm:mt-6 sm:rounded-[24px]">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed, pre-sized webp (no text in it) */}
        <img src={EP.cover.src} alt={EP.cover.ko} width={EP.cover.w} height={EP.cover.h} decoding="async" className="h-[300px] w-full object-cover sm:h-[340px]" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,11,20,0)_35%,#070b14_100%)]" />
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#7fd8ff]/20 px-2.5 py-1 text-[11px] font-black text-[#bfeaff] ring-1 ring-[#7fd8ff]/50"><FlaskConical size={12} />초안 · 나만 보여요</span>
      </div>
      <div className="relative mx-auto -mt-16 max-w-[620px] px-4">
        <p className="font-mono text-[10.5px] font-bold tracking-[0.22em] text-[#7fd8ff]">PUZZLTHINK ORIGINAL · 퍼즐 크라임 EP.3 · DRAFT</p>
        <h1 className="mt-2 text-[30px] font-black tracking-[-0.04em] sm:text-[38px]">{EP.ko.title}</h1>
        <p className="mt-3 break-keep text-[14px] leading-7 text-white/70">{EP.ko.logline}</p>
        <section className="mt-6 rounded-2xl border border-[#7fd8ff]/30 bg-[#0b1220]/85 p-4">
          <p className="break-keep text-[13px] leading-6 text-white/65">1막은 처음부터 끝까지 돌아가요. 2막부터는 「초안: 여기까지」 화면에서 멈춰요. 진행은 이 초안 런에만 저장돼요.</p>
          <button type="button" onClick={() => { window.location.hash = PLAY; }} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7fd8ff] px-5 py-3 text-[15px] font-black text-[#0b1220] sm:w-auto"><Play size={16} className="fill-current" />분석실로 들어가기</button>
        </section>
      </div>
    </div>
  );
}
