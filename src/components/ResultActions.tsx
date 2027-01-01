"use client";

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Hourglass, RotateCcw, Share2, Trophy } from 'lucide-react';
import { usePractice } from './OpenPractice';
import HomeButton from './ui/HomeButton';
import { RoomNextButtons, RoomScore, useRoomNext } from './RoomAgain';
import { displayName, useAuth } from './AuthProvider';
import AuthButton from './AuthButton';
import GuestPieceCard, { useGuestPieceShown } from './GuestPieceCard';
import { clearPendingGame } from '@/lib/stats';
import { ResultSupportCard } from './SupportLink';
import ResultAd from './ResultAd';
import GameReviews from '@/components/reviews/GameReviews';
import { gamesOfPath } from './ResultTickets';
import { AppTesterCard } from './AppTesterInvite';
import MatchWinner from './match/MatchWinner';
import { useGameName } from './ui/KakaoShareButton';
import GuideNudge from './GuideNudge';
import MomentShare, { type Moment, useMomentShare } from './MomentShare';
import SocialShareButtons from '@/components/ui/SocialShareButtons';
import { useFocusResult } from './focus/focusStore';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';

/** "Keep this on record?" card with Google sign-in, for signed-out players whose game earned no piece (a loss, a draw, a room). */
function RecordPrompt() {
  const t = useTranslations('Common');
  const { user, ready, configured } = useAuth();
  const [wasSignedOut, setWasSignedOut] = useState(false);
  const [saved, setSaved] = useState(false);
  const piece = useGuestPieceShown();
  if (ready && !user && !wasSignedOut) setWasSignedOut(true);

  useEffect(() => {
    const onSaved = () => setSaved(true);
    window.addEventListener('puzzlthink:game-saved', onSaved);
    return () => window.removeEventListener('puzzlthink:game-saved', onSaved);
  }, []);

  if (!ready || !configured || piece) return null; // GuestPieceCard, right under the buttons, asks instead
  if (user) {
    // Only confirm when the player signed in from this screen.
    if (!wasSignedOut && !saved) return null;
    return (
      <div className="mt-5 flex items-center justify-center gap-2 rounded-[14px] border border-[#3ddc97]/35 bg-[#3ddc97]/10 px-4 py-3 text-xs font-bold text-[#7ff0bf]">
        <Check size={14} />{saved ? t('recordSaved') : t('recordSignedIn', { name: displayName(user) })}
      </div>
    );
  }
  return (
    <div className="mt-5 rounded-[16px] border border-[#ffd36e]/30 bg-gradient-to-b from-[#ffd36e]/12 to-white/[0.03] px-4 py-4 text-center">
      <Trophy size={22} className="mx-auto text-[#ffd36e]" />
      <p className="mt-2 text-sm font-black text-white">{t('recordTitle')}</p>
      <p className="mt-1 text-xs text-white/60">{t('recordDesc')}</p>
      <div className="mt-3 flex justify-center"><AuthButton source="result" /></div>
    </div>
  );
}

/**
 * End-of-game panel: the result's ad, then quit / play again / share (share copies the game's page link), the guide after a
 * loss, 카카오톡 / X / 스레드 in one row, then
 * `replay` (the screen's 복기 button and anything tied to it), the sign-in prompt (signed-out players) and the sponsor
 * card. The ad takes 다시 하기's place and the buttons sit right under it (owner, 12/20).
 * `won` picks the sponsor card's copy (unknown → the winning line).
 * `lost`: the game is on the record as a loss, which offers the game's guide under the buttons (GuideNudge). Defaults to
 *  `won === false`; pass it where that is also a draw or a middle place.
 * `hardWin`: a win over the AI at 어려움 or above, which offers a top player's column for games that have one.
 * In a friend room the first row is 다시 하기 | 다른 게임 고르기 (RoomAgain.tsx), 홈으로 | 공유 under it.
 * `gamePath` is the game page (e.g. "/heavy13"); 홈으로 (HomeButton) leaves for the home page.
 * `moment`: the 「SNS에 공유해 주세요!」 card's moment (MomentShare), below the buttons; a win defaults to a clear
 * ("{게임} 클리어!"), `null` turns it off. The 카카오톡 / X / 스레드 row stays where it is either way (owner, 12/26).
 */
export default function ResultActions({ onAgain, waitingLabel, gamePath, primaryClass, won, lost, hardWin = false, replay, moment }: {
  onAgain?: () => void; waitingLabel?: string; gamePath: string; primaryClass: string; won?: boolean; lost?: boolean; hardWin?: boolean; replay?: React.ReactNode;
  moment?: Moment | null;
}) {
  const t = useTranslations('Common');
  const tp = useTranslations('OpenPractice');
  const ts = useTranslations('ShareEvent');
  const locale = useLocale();
  const [copied, setCopied] = useState(false);
  const practice = usePractice();
  const tower = useTowerPlay();
  const gameName = useGameName();
  const friends = !!useRoomNext()?.on; // a friend room: 다시 하기 | 다른 게임 고르기, and the score over the matches
  const shown: Moment | null = practice || tower ? null : moment !== undefined ? moment
    : won && gameName ? { kind: 'clear', game: gamePath, text: ts('momentClear', { game: gameName }), url: `/${locale}${gamePath}` } : null;
  const showMoment = useMomentShare(shown);
  useFocusResult(); // a result is showing: the game is over, leaving it costs nothing

  const share = async () => {
    const url = `${window.location.origin}/${locale}${gamePath}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Older browsers or blocked clipboard: fall back to a hidden textarea.
      const area = document.createElement('textarea');
      area.value = url; area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select();
      try { document.execCommand('copy'); } catch { /* nothing else to try */ }
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const secondary = 'flex items-center justify-center gap-1.5 rounded-[12px] border border-white/15 bg-white/5 py-3 text-xs font-bold text-white/80 hover:bg-white/10';
  // A 퍼즐의 탑 floor: the tower shows the verdict and the way on (next floor, again, back to the tower).
  if (tower) return <>{replay}</>;
  // Practice beside an open room: back to waiting, or another practice game.
  if (practice) {
    return (
      <>
      {replay}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={practice.wait} className={secondary}><Hourglass size={14} />{tp('wait')}</button>
        <button onClick={practice.again} className={`flex items-center justify-center gap-1.5 py-3 text-xs font-black ${primaryClass}`}><RotateCcw size={14} />{tp('again')}</button>
      </div>
      </>
    );
  }
  return (
    <>
      {/* Friend / open matches: the winner's icon, big (nothing in AI and solo games). */}
      <MatchWinner />
      {/* The result's ad in 다시 하기's place, the buttons right under it (owner, 12/20). Nothing between the two can
          load late, so a fill or a collapse never moves a button under the player's finger (ResultAd). */}
      <div data-result-actions>
      <ResultAd placement="result" />
      <div className="space-y-2">
        {friends && <RoomNextButtons onAgain={onAgain && (() => { clearPendingGame(); onAgain(); })}
          primary={`flex items-center justify-center gap-1.5 px-2 py-3 text-xs font-black disabled:opacity-50 ${primaryClass}`} second={`${secondary} px-2 !font-black !text-white`} />}
        {!friends && !onAgain && waitingLabel && <p className="pb-1 text-center text-xs text-white/45">{waitingLabel}</p>}
        <div className={`grid gap-2 ${onAgain && !friends ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <HomeButton block onClick={clearPendingGame} />
          {onAgain && !friends && <button onClick={() => { clearPendingGame(); onAgain(); }} className={`flex items-center justify-center gap-1.5 py-3 text-xs font-black ${primaryClass}`}><RotateCcw size={14} />{t('playAgainShort')}</button>}
          <button onClick={share} className={copied ? `${secondary} !border-[#3ddc97]/60 !bg-[#3ddc97]/15 !text-[#7ff0bf]` : secondary}>
            {copied ? <Check size={14} /> : <Share2 size={14} />}{copied ? t('linkCopied') : t('share')}
          </button>
        </div>
        {friends && <RoomScore />}
        <GuestPieceCard className="!mt-4" />
        <GuideNudge path={gamePath} lost={lost ?? won === false} best={hardWin && won === true} />
        <SocialShareButtons kakao url={`/${locale}${gamePath}`} buttonClassName="rounded-[12px]" />
      </div>
      </div>
      {replay}
      {/* 게임 리뷰, below every button (its height is held from the start) */}
      <GameReviews game={gamesOfPath(gamePath)[0]} className="mt-5" />
      <MomentShare moment={shown} show={showMoment} className="mt-5" />
      <RecordPrompt />
      <ResultSupportCard won={won} className="mt-5" />
      {/* Below the buttons (it loads the member's status first), so it never shifts them under the player's finger. */}
      <AppTesterCard className="mt-5" />
    </>
  );
}
