"use client";

import { type ReactNode, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Check, Sparkles } from 'lucide-react';
import { type GuestPiece, type PieceKind, setGuestPiece, useGuestPiece } from '@/lib/guestPiece';
import { PUZZLE_PAY, puzzleDayCap } from '@/lib/puzzlePiece';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import type { SignupSource } from '@/lib/signupSource';
import type { GameId } from '@/lib/stats';
import AuthButton from './AuthButton';
import { useAuth } from './AuthProvider';
import { Piece } from './Piece';
import { PuzzlePiece } from './PuzzlePiece';
import { BlackPiece } from './hell/BlackPiece';

/** The three pieces, each in its own colour: 금 피스 (AI 대전), 보라 퍼즐피스 (퍼즐), 붉은 테 블랙피스 (헬 모드). */
const LOOK: Record<PieceKind, { ko: string; en: string; box: string; slot: string; full: string; ink: string; icon: ReactNode }> = {
  piece: { ko: '피스', en: 'Piece', box: 'bg-[#2f2510]', slot: 'border-[#f2c75c]/65', full: 'border-[#f2c75c] bg-[#f2c75c]/25', ink: 'text-[#ffe7a8]', icon: <Piece size={25} /> },
  puzzle: { ko: '퍼즐피스', en: 'Puzzle Piece', box: 'bg-[#2a1a4d]', slot: 'border-[#a06bff]/65', full: 'border-[#a06bff] bg-[#a06bff]/25', ink: 'text-[#dcc6ff]', icon: <PuzzlePiece size={35} /> },
  black: { ko: '블랙피스', en: 'Black Piece', box: 'bg-[#1d0d16]', slot: 'border-[#ff3355]/65 bg-[#7a1c30]', full: 'border-[#ff3355] bg-[#7a1c30]', ink: 'text-[#ffc2cb]', icon: <BlackPiece size={25} /> },
};

let cards = 0; // cards on the page: while one shows the piece, the toast (a sign-in that reloaded the page) stays away

function Shell({ kind, held = false, dim = false, title, sub, children, className = '' }: { kind: PieceKind; held?: boolean; dim?: boolean; title: ReactNode; sub: string; children?: ReactNode; className?: string }) {
  const l = LOOK[kind];
  return (
    <div data-guest-piece={kind} className={`w-full rounded-[18px] p-3.5 text-left text-white ${l.box} ${className}`}>
      <div className="flex items-center gap-3" role="status">
        <span className={`relative grid h-[58px] w-[58px] shrink-0 place-items-center rounded-[15px] border-2 ${held ? l.full : `border-dashed ${l.slot}`}`}>
          <span key={String(held)} className={held ? 'guest-piece-in' : dim ? 'opacity-45' : 'guest-piece-float'}>{l.icon}</span>
          {held && <span className="absolute -right-2 -top-2 grid h-[22px] w-[22px] place-items-center rounded-full bg-[#3ddc97] text-[#07291a]"><Check size={13} strokeWidth={4} /></span>}
        </span>
        <div className="min-w-0 flex-1 break-keep">
          <p className="text-[16px] font-extrabold leading-[1.3] tracking-[-0.02em]">{title}</p>
          <p className="mt-0.5 text-[13px] leading-[1.45] text-white/75">{sub}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function words(p: GuestPiece, en: boolean): { title: ReactNode; sub: string } {
  const l = LOOK[p.kind], b = <b className={`font-black ${l.ink}`}>{en ? `1 ${l.en}` : `${l.ko} 1개`}</b>;
  switch (p.state) {
    case 'offer': return en ? { title: <>You earned {b}</>, sub: 'Sign in to keep it.' } : { title: <>{b}를 얻었어요</>, sub: '로그인하면 내 기록에 담겨요' };
    case 'saving': return en ? { title: <>Saving {b}</>, sub: 'One moment.' } : { title: <>{b}를 담고 있어요</>, sub: '잠깐만 기다려 주세요' };
    case 'got': return en ? { title: <>{b} is yours</>, sub: 'This game is saved to your records too.' } : { title: <>{b}를 담았어요</>, sub: '방금 이 판도 내 기록에 저장됐어요' };
    case 'full': return en ? { title: 'This game is saved', sub: `You already have all of today's ${l.en}s from this game.` } : { title: '이 판을 저장했어요', sub: `이 게임에서 받을 수 있는 오늘의 ${l.ko}는 이미 다 받았어요` };
    default: return en ? { title: 'This game could not be saved', sub: 'Pieces will be kept from your next win.' } : { title: '이 판은 저장하지 못했어요', sub: '다음에 이기는 판부터 피스가 담겨요' };
  }
}

/** Whether GuestPieceCard has something to show for this game (the plain 「기록을 남기시겠어요?」 prompt steps aside then). */
export function useGuestPieceShown(game?: GameId): boolean {
  const p = useGuestPiece();
  return !!p && (!game || p.game === game);
}

/**
 * On a won game's result, for a signed-out player: the piece the game earned and the sign-in that keeps it, then the same piece
 * in its place (owner, 12/31). Under the result's buttons, never between the ad and 다시 하기; in the 어려움 / 매우 어려움 popups it
 * takes the number's place. `cert`: the popup's certificate line. Nothing for a game that paid nothing.
 */
export default function GuestPieceCard({ game, source = 'guest_piece', cert = false, className = '' }: { game?: GameId; source?: SignupSource; cert?: boolean; className?: string }) {
  const en = useLocale() === 'en';
  const p = useGuestPiece(), tower = useTowerPlay();
  const { user, ready, configured } = useAuth();
  const shown = !!p && (!game || p.game === game) && !tower && ready && configured;
  useEffect(() => {
    if (!shown) return;
    cards += 1;
    return () => { cards -= 1; };
  }, [shown]);
  if (!shown) return null;
  const view: GuestPiece = user && p.state === 'offer' ? { ...p, state: 'saving' } : p;
  return (
    <Shell kind={p.kind} held={view.state === 'got'} dim={view.state === 'full' || view.state === 'failed'} {...words(view, en)} className={className}>
      {view.state === 'offer' && <>
        <div className="mt-3 flex min-h-11 items-center justify-center"><AuthButton full large width={240} source={source} /></div>
        {cert && <p className="mt-2 break-keep text-center text-[12.5px] leading-[1.45] text-white/65">{en ? 'Your first clear also comes with a numbered certificate.' : '첫 클리어라면 번호가 새겨진 인증서도 받아요'}</p>}
      </>}
    </Shell>
  );
}

/**
 * After a signed-out practice clear of a map puzzle: practice pays nothing and a paying map needs a member, so this says what the
 * next one brings. Signed in from here: a button that starts it. Nothing for a player who was already signed in.
 */
export function GuestMapCard({ game, onStart, className = '' }: { game: GameId; onStart: () => void; className?: string }) {
  const en = useLocale() === 'en';
  const { user, ready, configured } = useAuth(), tower = useTowerPlay();
  const [guest, setGuest] = useState(false);
  if (ready && !user && !guest) setGuest(true);
  if (!ready || !configured || !guest || tower || !PUZZLE_PAY[game]) return null;
  const cap = puzzleDayCap(game), l = LOOK.puzzle;
  return user ? (
    <Shell kind="puzzle" className={className} title={en ? <>You can collect <b className={`font-black ${l.ink}`}>Puzzle Pieces</b> now</> : <>이제 <b className={`font-black ${l.ink}`}>퍼즐피스</b>를 모을 수 있어요</>} sub={en ? `Up to ${cap} a day from this game.` : `이 게임에서 하루 ${cap}개까지 모여요`}>
      <button type="button" onClick={onStart} className="mt-3 flex h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#a06bff] text-[15px] font-extrabold text-[#160733]"><Sparkles size={15} />{en ? 'Start a new map' : '새로운 맵 시작'}</button>
    </Shell>
  ) : (
    <Shell kind="puzzle" dim className={className} title={en ? <>Clear a new map for <b className={`font-black ${l.ink}`}>1 Puzzle Piece</b></> : <>새로운 맵을 깨면 <b className={`font-black ${l.ink}`}>퍼즐피스 1개</b></>} sub={en ? 'Practice pays none. Sign in to take on a new map.' : '연습은 피스가 없어요. 로그인하고 도전해요'}>
      <div className="mt-3 flex min-h-11 items-center justify-center"><AuthButton full large width={240} source="guest_piece_map" /></div>
    </Shell>
  );
}

/** The same good news when no result is on screen any more: the sign-in reloaded the page, or came later from the header. */
export function GuestPieceToast() {
  const en = useLocale() === 'en';
  const p = useGuestPiece();
  const done = p?.state === 'got' || p?.state === 'full';
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!done) return;
    let close = 0;
    const show = window.setTimeout(() => {
      if (cards > 0) return;
      setOpen(true);
      close = window.setTimeout(() => { setOpen(false); setGuestPiece(null); }, 6000);
    }, 700);
    return () => { window.clearTimeout(show); window.clearTimeout(close); setOpen(false); };
  }, [done]);
  if (!open || !p) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[108] flex justify-center px-4">
      <Shell kind={p.kind} held={p.state === 'got'} dim={p.state === 'full'} {...words(p, en)} className="max-w-[340px] shadow-[0_16px_50px_rgba(0,0,0,.45)]" />
    </div>
  );
}
