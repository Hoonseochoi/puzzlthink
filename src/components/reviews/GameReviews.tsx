"use client";

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { MessageSquareText } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import Island from '../Island';
import { usePractice } from '../OpenPractice';

const ReviewPanel = lazy(() => import('./ReviewPanel'));

/**
 * Result popups are centred in their layer (MODAL_BACKDROP, ResultLayer), so a taller popup starts higher. This keeps
 * the popup where it would be without the card: the result's ad and buttons stay in their place, and opening the text
 * box grows the popup downwards instead of sliding it up under the finger. Returns the undo.
 */
function holdPopup(card: HTMLElement): (() => void) | undefined {
  let popup = card.parentElement;
  const centred = (el: HTMLElement) => { const s = getComputedStyle(el); return s.position === 'fixed' && s.display === 'flex' && s.flexDirection === 'column'; };
  while (popup?.parentElement && !centred(popup.parentElement)) popup = popup.parentElement;
  const layer = popup?.parentElement;
  if (!popup || !layer) return undefined;
  const box = popup;
  const place = () => {
    if (card.contains(document.activeElement)) return; // the phone's keyboard opening resizes the page: stay put while writing
    const y = layer.scrollTop;
    box.style.marginTop = ''; card.style.position = 'absolute';
    const top = getComputedStyle(box).marginTop; // the centring's share, in px
    card.style.position = ''; box.style.marginTop = top;
    layer.scrollTop = y;
  };
  place();
  window.addEventListener('resize', place);
  return () => { window.removeEventListener('resize', place); box.style.marginTop = ''; };
}

/**
 * 게임 리뷰 (owner, 12/23): stars and a short text per game, each with its author's record in that game.
 *
 *  - `place="result"`: 「이 게임 어땠어요?」 on a result screen. Put it below the result's ad and every button (and the 복기
 *    button), never between them. Nothing on a 퍼즐의 탑 floor or in practice beside an open room, whose results are not
 *    the game's own.
 *  - `place="page"`: the same on the game's page, for visitors deciding whether to play.
 *
 * The panel and its data load only once the card is near the screen. Its height is held from the start (the panel's rows
 * have fixed heights until the player opens them), so nothing below it moves when they arrive.
 * No popup and no reward for a review. 퍼즐 크라임 has its own (missingStudy/Reviews).
 */
export default function GameReviews({ game: id, place = 'result', tone = 'dark', className = '' }: {
  game: GameId | undefined; place?: 'result' | 'page'; tone?: 'dark' | 'light'; className?: string;
}) {
  const en = useLocale() === 'en';
  const tower = useTowerPlay();
  const practice = usePractice();
  const off = !id || (place === 'result' && (!!tower || !!practice));
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useLayoutEffect(() => (!off && place === 'result' && ref.current ? holdPopup(ref.current) : undefined), [off, place]);
  useEffect(() => {
    const el = ref.current;
    if (off || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [off]);
  if (off) return null;
  const dark = tone === 'dark';
  const page = place === 'page';
  const Title = page ? 'h2' : 'p';
  return (
    <section ref={ref} data-game-reviews={place}
      className={`w-full text-left ${page ? 'rounded-2xl border p-4 sm:p-5' : 'rounded-[18px] border p-3.5'} ${dark ? 'border-white/10 bg-white/[0.035] text-white' : 'border-black/10 bg-white/70 text-[#17201e]'} ${className}`}>
      <Title className={`flex h-6 items-center gap-2 font-black tracking-[-0.02em] ${page ? 'text-base' : 'text-[15px]'}`}>
        <MessageSquareText size={16} className={dark ? 'text-[#ffc94d]' : 'text-[#b7791f]'} />
        {page ? (en ? 'Player reviews' : '플레이어 리뷰') : (en ? 'How was this game?' : '이 게임 어땠어요?')}
      </Title>
      {/* the panel's height before anything is opened: ReviewPanel's fixed rows */}
      <div className={page ? 'min-h-[394px]' : 'min-h-[266px]'}>
        {near && <Island name="game-reviews"><Suspense fallback={null}><ReviewPanel key={id} game={id} place={place} dark={dark} en={en} /></Suspense></Island>}
      </div>
    </section>
  );
}
