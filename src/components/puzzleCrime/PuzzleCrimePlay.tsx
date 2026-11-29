"use client";

// The one gated thing on the 퍼즐 크라임 pages: the play button. Everything else (story, how to play, FAQ) is plain server HTML,
// so search engines and every visitor see the whole page.
// Who may play: the database decides with puzzle_crime_open(). Since 11/29 every signed-in member (open_to_members), and
// supporters and the maker as before. Until that RPC exists (PGRST202) or on any error, the episode stays locked.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { LogIn, Play } from 'lucide-react';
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
    locked: '로그인하고 무료로 플레이', lockedNote: '구글 로그인 한 번이면 회원 누구나 무료로 플레이할 수 있어요. 진행 기록과 탐정 등급이 계정에 남아요.',
    waitNote: '잠시 후 다시 열어 주세요. 계속 잠겨 있으면 게임 속 제보로 알려 주세요.',
    soon: '준비 중',
  },
  en: {
    play: (n: number) => `Open case file EP.${n}`, checking: 'Checking…',
    locked: 'Sign in and play free', lockedNote: 'Sign in with Google once and any member plays for free. Your progress and detective grade stay with your account.',
    waitNote: 'Please try again in a moment. If it stays locked, tell us with the in-game report.',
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
  // open to every signed-in member (11/29): a signed-out visitor signs in here, on the card or the hero
  return (
    <div>
      <button type="button" onClick={() => signIn()} className={`${btn} bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] text-[#1b1206] shadow-[0_10px_30px_rgba(232,176,74,.35)] hover:brightness-105`}>
        <LogIn size={big ? 18 : 15} />{c.locked}
      </button>
      {big && <p className="mt-2 break-keep text-center text-[12px] font-bold leading-5 text-white/60">{user ? c.waitNote : c.lockedNote}</p>}
    </div>
  );
}
