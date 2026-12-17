"use client";

// The one gated thing on the 퍼즐 크라임 pages: the play button. Everything else (story, how to play, FAQ) is plain server HTML,
// so search engines and every visitor see the whole page.
// Who may play: the database decides with puzzle_crime_open(). Since 11/29 every signed-in member (open_to_members), and
// supporters and the maker as before. An episode with its own door (EP.2, EP.3) asks ms_episode_open(door) instead: while
// it is being tested only its supporters and the owner get in, at 'early' also the previous episode's reviewers, and
// everyone else is told so. Until the RPC exists (PGRST202) or on any error, the episode stays locked.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Heart, Lock, LogIn, Play } from 'lucide-react';
import { trackSupportClick, useSupportUrl } from '@/components/SupportLink';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { getSupabase } from '@/lib/supabase';
import { type PuzzleCrimeEpisode, puzzleCrimeEpisode } from '@/lib/puzzleCrime';

type Gate = 'checking' | 'open' | 'locked';

/** Whether this visitor may play 퍼즐 크라임 now (null while asking). Signed-out visitors are asked too: the series may be open to all.
 *  `door`: an episode's own door (ms_episode_open), else the series door. */
export function usePuzzleCrimeOpen(door?: string): Gate {
  const { user, ready } = useAuth();
  const uid = user?.id ?? null;
  const [gate, setGate] = useState<{ uid: string | null; open: boolean } | null>(null);
  useEffect(() => {
    if (!ready) return;
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    (door ? supabase.rpc('ms_episode_open', { p_episode: door }) : supabase.rpc('puzzle_crime_open')).then(({ data, error }) => {
      if (alive) setGate({ uid, open: !error && data === true });
    }, () => { if (alive) setGate({ uid, open: false }); });
    return () => { alive = false; };
  }, [ready, uid, door]);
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
    testing: '후원자 우선 공개', testingNote: '지금은 후원자에게 먼저 열려 있어요. 모두에게 열리면 바로 알려 드릴게요.', support: '후원하고 먼저 플레이',
    reviewFirst: (n: number) => `EP.${n} 후기 작성자 먼저 공개`, reviewFirstNote: (n: number) => `EP.${n}를 끝까지 풀고 후기를 남기면 먼저 플레이할 수 있어요.`, reviewFirstGo: (n: number) => `EP.${n} 플레이`, reviewFirstSignIn: '로그인하고 확인하기',
  },
  en: {
    play: (n: number) => `Open case file EP.${n}`, checking: 'Checking…',
    locked: 'Sign in and play free', lockedNote: 'Sign in with Google once and any member plays for free. Your progress and detective grade stay with your account.',
    waitNote: 'Please try again in a moment. If it stays locked, tell us with the in-game report.',
    soon: 'Coming soon',
    testing: 'Supporters first', testingNote: 'Supporters play this case first. We will let everyone know when it opens to all.', support: 'Support and play first',
    reviewFirst: (n: number) => `EP.${n} reviewers first`, reviewFirstNote: (n: number) => `Finish EP.${n} and leave a review to play this case first.`, reviewFirstGo: (n: number) => `Play EP.${n}`, reviewFirstSignIn: 'Sign in to check',
  },
} as const;

/** The play button for one episode: open → start; locked → why, plus the support flow and sign-in. */
export default function PuzzleCrimePlay({ episode, tone = 'hero' }: { episode: PuzzleCrimeEpisode; tone?: 'hero' | 'card' }) {
  const locale = useLocale();
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  const { user, signIn } = useAuth();
  const gate = usePuzzleCrimeOpen(episode.door);
  const supportUrl = useSupportUrl();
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
  // owner 12/17: an episode whose early door lets in the previous episode's reviewers says so and links to that one
  const prev = episode.reviewFirst ? puzzleCrimeEpisode(episode.reviewFirst) : undefined;
  if (episode.stage === 'open' && prev?.href) {
    return (
      <div>
        <span className={`${btn} cursor-default bg-white/[.07] text-[#ffe29a] ring-1 ring-[#e8c77a]/35`}><Lock size={big ? 17 : 14} />{c.reviewFirst(prev.no)}</span>
        {big && <p className="mt-2 break-keep text-center text-[12px] font-bold leading-5 text-white/60">{c.reviewFirstNote(prev.no)}</p>}
        <div className="mt-2 flex gap-2">
          {!user && <button type="button" onClick={() => signIn()} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[12.5px] font-black text-white ring-1 ring-white/15"><LogIn size={14} />{c.reviewFirstSignIn}</button>}
          <Link href={prev.href} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] py-2.5 text-[12.5px] font-black text-[#1b1206]"><Play size={13} className="fill-current" />{c.reviewFirstGo(prev.no)}</Link>
        </div>
      </div>
    );
  }
  // an episode in testing: supporters and the owner first; a signed-out supporter signs in, anyone else may support
  if (episode.stage === 'testing') {
    return (
      <div>
        <span className={`${btn} cursor-default bg-white/[.07] text-[#ffe29a] ring-1 ring-[#e8c77a]/35`}>{c.testing}</span>
        <p className="mt-2 break-keep text-center text-[12px] font-bold leading-5 text-white/60">{c.testingNote}</p>
        <div data-play-hide="support" className="mt-2 flex gap-2">
          {!user && <button type="button" onClick={() => signIn()} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-[12.5px] font-black text-white ring-1 ring-white/15"><LogIn size={14} />{locale === 'en' ? 'Sign in' : '로그인'}</button>}
          <a href={supportUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('puzzle_crime')} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#ff6b4a] py-2.5 text-[12.5px] font-black text-white"><Heart size={14} className="fill-current" />{c.support}</a>
        </div>
      </div>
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
