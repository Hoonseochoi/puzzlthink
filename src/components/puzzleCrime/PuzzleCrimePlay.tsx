"use client";

// The one gated thing on the 퍼즐 크라임 pages: the play button. Everything else (story, how to play, FAQ) is plain server HTML,
// so search engines and every visitor see the whole page.
// 후원자 먼저 공개: the database decides with puzzle_crime_open() — true once the series is open to everyone, or when the caller is a
// supporter (supporter_covers) or the site maker. Until that RPC exists (PGRST202) or on any error, the episode stays locked.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Heart, Lock, LogIn, Play } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { getSupabase } from '@/lib/supabase';
import type { PuzzleCrimeEpisode } from '@/lib/puzzleCrime';

type Gate = 'checking' | 'open' | 'locked';

/** Whether this visitor may play 퍼즐 크라임 now (null while asking). Signed-out visitors are asked too: the series may be open to all. */
export function usePuzzleCrimeOpen(): Gate {
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const [gate, setGate] = useState<{ uid: string | null; open: boolean } | null>(null);
  useEffect(() => {
    if (!ready) return;
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    supabase.rpc('puzzle_crime_open').then(({ data, error }) => {
      if (alive) setGate({ uid, open: !error && data === true });
    }, () => { if (alive) setGate({ uid, open: false }); });
    return () => { alive = false; };
  }, [ready, uid]);
  if (!getSupabase()) return 'locked';
  if (!gate || gate.uid !== uid) return 'checking';
  return gate.open ? 'open' : 'locked';
}

const COPY = {
  ko: {
    play: (n: number) => `EP.${n} 사건 파일 열기`, checking: '확인 중…',
    locked: '테스트 중 · 후원자 먼저 공개', lockedNote: '지금은 플레이 디버깅 중이라 후원자에게 먼저 열려 있어요. 다듬는 대로 모두에게 공개할게요.',
    support: '후원하고 먼저 플레이', signIn: '이미 후원했다면 로그인', supporterWait: '후원하셨다면, 확인이 끝나는 대로 이 버튼이 열려요 (보통 하루 안).', why: '후원자 먼저 공개란?',
    soon: '준비 중',
  },
  en: {
    play: (n: number) => `Open case file EP.${n}`, checking: 'Checking…',
    locked: 'Testing · supporters first', lockedNote: 'It is still being playtested, so supporters get to play first. It opens to everyone once it is polished.',
    support: 'Support and play first', signIn: 'Already a supporter? Sign in', supporterWait: 'Supported already? This button unlocks once that is confirmed (usually within a day).', why: 'What is supporters first?',
    soon: 'Coming soon',
  },
} as const;

/** The play button for one episode: open → start; locked → why, plus the support flow and sign-in. */
export default function PuzzleCrimePlay({ episode, tone = 'hero' }: { episode: PuzzleCrimeEpisode; tone?: 'hero' | 'card' }) {
  const locale = useLocale();
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  const { user, signIn } = useAuth();
  const gate = usePuzzleCrimeOpen();
  const big = tone === 'hero';
  const btn = `flex w-full items-center justify-center gap-2 rounded-2xl font-black transition active:scale-[.985] ${big ? 'h-[54px] text-[16px]' : 'h-12 text-[14px]'}`;

  if (!episode.href) return <span className={`${btn} bg-white/[.06] text-white/45 ring-1 ring-white/10`}>{c.soon}</span>;
  if (gate === 'checking') return <span className={`${btn} animate-pulse bg-white/[.08] text-white/50 ring-1 ring-white/10`} aria-busy="true">{c.checking}</span>;
  if (gate === 'open') {
    return (
      <Link href={episode.href} className={`${btn} bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] text-[#1b1206] shadow-[0_10px_30px_rgba(232,176,74,.35)] hover:brightness-105`}>
        <Play size={big ? 18 : 15} className="fill-current" />{c.play(episode.no)}
      </Link>
    );
  }
  // a case-file card on the series page: the lock and a pointer to the explanation (the hero above carries the support flow)
  if (!big) {
    return (
      <div>
        <span className={`${btn} cursor-not-allowed bg-black/40 text-[#e8c77a] ring-1 ring-[#e8c77a]/45`} role="status"><Lock size={15} />{c.locked}</span>
        <a href="#supporters-first" className="mt-2 block text-center text-[12px] font-bold text-white/50 underline-offset-2 hover:text-white/80 hover:underline">{c.why}</a>
      </div>
    );
  }
  return (
    <div>
      <span className={`${btn} cursor-not-allowed bg-black/40 text-[#e8c77a] ring-1 ring-[#e8c77a]/45`} role="status"><Lock size={big ? 17 : 15} />{c.locked}</span>
      <p className="mt-2 break-keep text-center text-[12px] font-bold leading-5 text-white/60">{user ? c.supporterWait : c.lockedNote}</p>
      <div className={`mt-3 grid gap-2 ${user ? '' : 'sm:grid-cols-2'}`}>
        {/* the site's own support flow (CTEE + 후원 확인 요청) lives on the icons page; hidden in the Play app like every support CTA */}
        <Link data-play-hide="support" href={{ pathname: '/icons', hash: 'supporter' }} className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#ff6b4a] text-[13px] font-black text-white transition hover:bg-[#ff5530]">
          <Heart size={14} fill="currentColor" />{c.support}
        </Link>
        {!user && (
          <button type="button" onClick={signIn} className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white/10 text-[13px] font-black text-white/85 ring-1 ring-white/15 transition hover:bg-white/15">
            <LogIn size={14} />{c.signIn}
          </button>
        )}
      </div>
    </div>
  );
}
