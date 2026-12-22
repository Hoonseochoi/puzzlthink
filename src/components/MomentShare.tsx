"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { AtSign, ChevronRight, X } from 'lucide-react';
import { SHARE_EVENT_HANDLE, openShareEvent, shareEventOpen } from '@/lib/shareEvent';
import { shareSocial, type SocialChannel } from '@/lib/socialShare';
import { ShareEventIconArt, XMark, useShareEvent } from './ShareEvent';

/**
 * 「SNS에 공유해 주세요!」: the card a result screen shows at a moment worth showing off (owner, 12/22) — a clear, a
 * new personal best, a ranking entry or rank-up. X and 스레드 open with the moment's line, @puzzlthink, #퍼즐띵크 and
 * the link. While the 공유 이벤트 runs (src/lib/shareEvent.ts) it adds the event icon and 「인증하고 아이콘 받기」,
 * which opens the claim step; after the end the card stays, without that line.
 *
 *  - Always below the result's ad and its buttons (owner, 12/20: the ad, then the buttons right under it).
 *  - No nagging: once per browser session for each game and kind of moment, and 「다시 보지 않기」 turns it off for good.
 *    The decision is made when the card mounts, so it never pops in or out under the player's finger.
 */
export type MomentKind = 'clear' | 'record' | 'rank';
export type Moment = {
  kind: MomentKind;
  /** Key for the once-per-session limit, e.g. "slitherlink" or "hall:omok". */
  game: string;
  /** The moment's line, e.g. "슬리더링크 7×7 1:23 클리어! 🎉". */
  text: string;
  /** The page the post links to (site-relative, with the locale). */
  url: string;
};

const OFF_KEY = 'pt_moment_share_off_v1';
const SEEN_PREFIX = 'pt_moment_share_v1:';

function store(kind: 'local' | 'session'): Storage | null {
  try { return kind === 'local' ? window.localStorage : window.sessionStorage; } catch { return null; }
}
/** Whether this moment may show now (not turned off, not shown for this game and kind in this session). */
export function momentAllowed(game: string, kind: MomentKind): boolean {
  if (typeof window === 'undefined') return false;
  if (store('local')?.getItem(OFF_KEY) === '1') return false;
  return store('session')?.getItem(`${SEEN_PREFIX}${game}:${kind}`) !== '1';
}
function markMoment(game: string, kind: MomentKind) {
  try { store('session')?.setItem(`${SEEN_PREFIX}${game}:${kind}`, '1'); } catch { /* full or blocked */ }
}

/** Decided once, when the screen mounts: whether the card shows (and the other share buttons can step aside). */
export function useMomentShare(moment: Moment | null | undefined): boolean {
  const [show] = useState(() => !!moment && momentAllowed(moment.game, moment.kind));
  const game = moment?.game;
  const kind = moment?.kind;
  useEffect(() => { if (show && game && kind) markMoment(game, kind); }, [show, game, kind]);
  return show;
}

/** The card. `show` comes from useMomentShare (call it where the screen decides its layout). */
export default function MomentShare({ moment, show, className = '' }: { moment: Moment | null | undefined; show: boolean; className?: string }) {
  const t = useTranslations('ShareEvent');
  const { uid, state } = useShareEvent();
  const [open] = useState(() => shareEventOpen());
  const [hidden, setHidden] = useState(false);
  if (!show || !moment || hidden) return null;

  const post = `${moment.text} ${SHARE_EVENT_HANDLE} #퍼즐띵크`;
  const go = (channel: SocialChannel) => shareSocial(channel, { text: post, url: moment.url, kind: 'play' });
  const eventLine = open && !(uid && (state?.status === 'granted' || state?.ended));
  const never = () => { try { store('local')?.setItem(OFF_KEY, '1'); } catch { /* blocked */ } setHidden(true); };
  const btn = 'flex items-center justify-center gap-1.5 rounded-[12px] bg-[#0f1014] py-2.5 text-xs font-black text-white ring-1 ring-white/15 transition hover:bg-black active:scale-[.98]';

  return (
    <div className={`relative overflow-hidden rounded-[18px] border border-[#ff8a6a]/30 bg-gradient-to-b from-[#ff6b4a]/[.13] to-white/[.03] px-4 pb-3 pt-3.5 text-left text-white ${className}`} data-moment-share={moment.kind}>
      <button type="button" onClick={() => setHidden(true)} aria-label={t('close')} className="absolute right-2 top-2 rounded-md p-1.5 text-white/35 hover:text-white"><X size={15} /></button>
      <p className="pr-7 text-[15px] font-black tracking-[-0.02em]">{t('momentTitle')}</p>
      <p className="mt-0.5 break-keep text-[11.5px] font-bold text-white/55">{t('momentSub')}</p>
      <p className="mt-2.5 break-keep rounded-[10px] bg-black/25 px-3 py-2 text-[12.5px] font-bold leading-[18px] text-white/85">
        {moment.text} <span className="text-[#ff9a7e]">{SHARE_EVENT_HANDLE} #퍼즐띵크</span>
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => go('x')} className={btn} data-moment-share-go="x"><XMark size={13} />X</button>
        <button type="button" onClick={() => go('threads')} className={btn} data-moment-share-go="threads"><AtSign size={14} strokeWidth={2.6} aria-hidden />{t('momentThreads')}</button>
      </div>
      {eventLine && (
        <div className="mt-2.5 rounded-[12px] border border-[#ff8a6a]/30 bg-[#ff6b4a]/10 p-2.5" data-moment-share-event>
          <div className="flex items-center gap-2.5">
            <span className="shrink-0"><ShareEventIconArt size={36} /></span>
            <span className="min-w-0 flex-1 break-keep text-[12px] font-bold leading-[17px] text-white/80">{t('momentEvent', { tag: SHARE_EVENT_HANDLE })}</span>
          </div>
          <button type="button" onClick={() => openShareEvent('claim')}
            className="mt-2 flex w-full items-center justify-center gap-0.5 rounded-[10px] bg-[#ff6b4a] py-2 text-[12px] font-black text-white transition hover:bg-[#ff7d5f] active:scale-[.98]">{t('toClaim')}<ChevronRight size={13} /></button>
        </div>
      )}
      <button type="button" onClick={never} className="mt-2 block w-full text-center text-[11px] font-bold text-white/35 underline-offset-2 hover:text-white/60 hover:underline">{t('momentNever')}</button>
    </div>
  );
}

/** The hook and the card in one, for a screen that mounts it only once the moment is known (a solo puzzle's result). */
export function MomentCard({ moment, className = '' }: { moment: Moment | null; className?: string }) {
  const show = useMomentShare(moment);
  return <MomentShare moment={moment} show={show} className={className} />;
}
