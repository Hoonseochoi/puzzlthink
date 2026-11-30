"use client";

// The way into 「퍼즐 저택 살인사건」 (퍼즐 크라임 EP.2). EP.2 has its own door on the server (ms_episode_open('ep2'):
// off → early access → the series door, 20271216400000_puzzle_crime_episode_gate.sql), so the page can be live
// while the case is still closed: a closed door shows a sealed case file, an open one the start button. The server
// refuses every run of a closed episode either way. Starting adds #play, so the back button leaves the game.
import { useCallback, useEffect, useState } from 'react';
import { DoorOpen, Gift, LogIn, Lock } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { episodeOpen } from '@/lib/missingStudy/client';
import { EPISODE2_ID } from '@/lib/missingStudy/episode2';
import MansionGame from './MansionGame';

const PLAY = '#play';

export default function MansionEntry() {
  const { user, ready, signIn } = useAuth();
  const [open, setOpen] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    episodeOpen(EPISODE2_ID).then((v) => { if (alive) setOpen(v); });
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
    if (!playing) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [playing]);
  const start = () => { window.location.hash = PLAY; };
  const exit = useCallback(() => {
    if (window.location.hash === PLAY) window.history.back();
    setPlaying(false);
  }, []);

  if (playing && open) return <MansionGame onExit={exit} />;

  return (
    <section className="rounded-2xl border border-[#d4b06a]/30 bg-[#121217]/85 p-4 sm:p-5">
      {open ? <>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#1f7a4d] px-3 py-1 text-[11px] font-black tracking-widest text-white"><Gift size={12} />얼리 액세스</p>
        <h3 className="mt-3 break-keep text-lg font-black text-white">저택의 문이 열려 있어요</h3>
        <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">아직 다듬는 중인 사건이에요. 먼저 들어가 보고 이상한 곳이 있으면 알려 주세요.</p>
        <button type="button" onClick={start} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4b06a] px-5 py-3 text-[15px] font-black text-[#1d160f] sm:w-auto"><DoorOpen size={17} />저택으로 들어가기</button>
      </> : <>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-black tracking-widest text-white/80"><Lock size={12} />준비 중</p>
        <h3 className="mt-3 break-keep text-lg font-black text-white">아직 봉인된 사건 파일이에요</h3>
        <p className="mt-1.5 break-keep text-[13px] leading-6 text-white/65">EP.1 「사라진 퍼즐 작가의 서재」에 후기를 남긴 탐정님께 가장 먼저 열려요.</p>
        {ready && !user && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-white/[.05] px-3.5 py-3">
            <p className="min-w-0 flex-1 break-keep text-[12.5px] font-bold text-white/75">얼리 액세스 대상이라면 로그인해 주세요.</p>
            <button type="button" onClick={() => signIn()} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[12.5px] font-black text-[#17201e]"><LogIn size={14} />로그인</button>
          </div>
        )}
      </>}
    </section>
  );
}
