"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, AtSign, BadgeCheck, ChevronRight, Clock3, Loader2, LogIn, RotateCcw, Send, X } from 'lucide-react';
import { usePathname } from '@/i18n/routing';
import { launchPopupFirst } from '@/lib/appPitch';
import { isGamePath } from '@/lib/siteBus';
import {
  type ClaimError, SHARE_EVENT_HANDLE, SHARE_EVENT_OPEN_EVENT, type ShareEventState, claimShareEvent, loadShareEvent,
  markClaimAfterLogin, markShareEventSeen, openShareEvent, postLinkKind, seenLocally, shareEventOpen, shareEventSnapshot,
  shareForEvent, subscribeShareEvent, takeClaimAfterLogin,
} from '@/lib/shareEvent';
import { markSignupSource } from '@/lib/signupSource';
import { useAuth } from './AuthProvider';
import { checkNewIcons } from './IconUnlock';
import { refreshStoneChoices } from './StoneAvatar';
import { ATierChip, EvShareAStone, EvShareStone, STierChip } from './ShareEventIcon';

/**
 * 공유 이벤트 (src/lib/shareEvent.ts, supabase/migrations/20280101000500_share_event.sql):
 *  - <ShareEventPopup />  in the layout: once per visitor (member: share_event_seen; guest: localStorage), never on a
 *                         game page, after the other first-visit popups and only while no other dialog is open. It also
 *                         opens on openShareEvent() from the home strip or the icon collection, and on the claim step
 *                         right after "로그인하고 인증하기" brought the player back from sign-in.
 *  - <ShareEventStrip />  the home page's small entry (the app tester strip's place).
 * Step 1 asks for the post (X / 스레드 composers prefilled with @puzzlthink, #퍼즐띵크 and the link); step 2 takes the
 * post's link and shows 지급 완료 / 확인 중 / 다시 확인 필요.
 */

// Pages that are a game in progress even though they are not a catalogue game (as ColumnSubjectPopup skips them).
const SKIP = ['/hell', '/missing-study', '/puzzle-crime', '/puzzle-mansion', '/puzzle-tower'];
const FIRST_CHECK_MS = 4500; // after the new-icon, piece-news, crown and column popups had their turn
const RETRY_MS = 2000;
const MAX_TRIES = 20;
const POLL_MS = 2500;
const POLL_MAX = 40; // ~100 s: the server turns a fetch with no answer after 90 s into 확인 중 (operator)

type Step = 'intro' | 'claim';

export function useShareEvent() {
  const auth = useAuth();
  const uid = auth.user?.id ?? null;
  const state = useSyncExternalStore(subscribeShareEvent, () => shareEventSnapshot(uid), () => undefined);
  useEffect(() => { if (uid && shareEventOpen()) loadShareEvent(uid); }, [uid]);
  return { ...auth, uid, state };
}

/** The event icons, drawn as on a profile: S (ev-share, 우수 게시글) by default, or A (ev-share-a, every verified post). */
export function ShareEventIconArt({ size, tier = 's' }: { size: number; tier?: 's' | 'a' }) {
  const id = useId().replace(/:/g, '');
  return tier === 'a' ? <EvShareAStone id={`sea-${id}`} name="ev-share-a" size={size} /> : <EvShareStone id={`sei-${id}`} name="ev-share" size={size} />;
}

const S_RAYS = 'conic-gradient(from 0deg, transparent 0 6deg, rgba(255,227,138,.7) 8deg 11deg, transparent 13deg 18deg, rgba(255,79,139,.55) 20deg 23deg, transparent 25deg 30deg, rgba(124,243,255,.55) 32deg 35deg, transparent 37deg 42deg, rgba(183,139,255,.55) 44deg 47deg, transparent 49deg 54deg)';
const RAY_MASK = { maskImage: 'radial-gradient(circle, #000 30%, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle, #000 30%, transparent 70%)' };

/** The two rewards side by side: S 「입소문 바둑알」 for 우수 게시글 (the headline prize), A 「소문 바둑알」 for everyone. */
function Prizes() {
  const t = useTranslations('ShareEvent');
  return (
    <div className="relative mt-3 flex items-end justify-center gap-2" data-share-event-prizes>
      <figure className="flex flex-col items-center">
        <div className="relative flex h-[140px] w-[140px] items-center justify-center">
          <span className="icon-rays absolute inset-[-18px] rounded-full opacity-80" style={{ background: S_RAYS, ...RAY_MASK }} />
          <span className="icon-ring absolute inset-1 rounded-full border-2 border-[#ffe38a]" />
          <span className="icon-rise relative" style={{ filter: 'drop-shadow(0 0 20px rgba(255,130,110,.6))' }}><ShareEventIconArt size={118} /></span>
        </div>
        <figcaption className="mt-1 flex flex-col items-center gap-1"><STierChip label={t('sTier')} /><b className="text-[11.5px] font-black leading-4 text-[#ffe9b8]">{t('prizeS')}</b><span className="text-[10.5px] font-bold leading-3 text-white/50">{t('nameS')}</span></figcaption>
      </figure>
      <figure className="flex flex-col items-center pb-0.5">
        <div className="relative flex h-[96px] w-[96px] items-center justify-center">
          <span className="absolute inset-2 rounded-full border border-[#f2b5a5]/70" />
          <span className="icon-rise relative" style={{ filter: 'drop-shadow(0 0 14px rgba(242,170,155,.5))', animationDelay: '.25s' }}><ShareEventIconArt size={80} tier="a" /></span>
        </div>
        <figcaption className="mt-1 flex flex-col items-center gap-1"><ATierChip label={t('aTier')} /><b className="text-[11.5px] font-black leading-4 text-[#ffd9cf]">{t('prizeA')}</b><span className="text-[10.5px] font-bold leading-3 text-white/50">{t('nameA')}</span></figcaption>
      </figure>
    </div>
  );
}

export function XMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
    </svg>
  );
}

export function ShareEventPopup() {
  const path = usePathname();
  const { ready, uid, state } = useShareEvent();
  const [step, setStep] = useState<Step | null>(null);
  const skip = isGamePath(path) || SKIP.some((p) => path === p || path.startsWith(`${p}/`));

  // Opened on purpose: the home strip, the icon collection.
  useEffect(() => {
    const onOpen = (e: Event) => setStep((e as CustomEvent<{ step?: Step }>).detail?.step ?? 'intro');
    window.addEventListener(SHARE_EVENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(SHARE_EVENT_OPEN_EVENT, onOpen);
  }, []);

  // Back from sign-in after "로그인하고 인증하기": straight to the claim step.
  useEffect(() => {
    if (!ready || !uid || !shareEventOpen()) return;
    if (!takeClaimAfterLogin()) return;
    const timer = window.setTimeout(() => setStep('claim'), 800);
    return () => window.clearTimeout(timer);
  }, [ready, uid]);

  // Once per visitor, by itself.
  const loaded = !uid || state !== undefined;
  const due = ready && loaded && shareEventOpen() && !skip && !seenLocally()
    && (!uid || (!!state && !state.seen && state.status !== 'granted' && !state.ended));
  useEffect(() => {
    if (!due || launchPopupFirst()) return;
    let alive = true;
    let timer = 0;
    let tries = 0;
    const tryShow = () => {
      if (!alive) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        if (++tries <= MAX_TRIES) timer = window.setTimeout(tryShow, RETRY_MS);
        return;
      }
      setStep((s) => s ?? 'intro');
    };
    timer = window.setTimeout(tryShow, FIRST_CHECK_MS);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [due]);

  if (!step) return null;
  return <ShareEventDialog step={step} setStep={setStep} onClose={() => { markShareEventSeen(uid); setStep(null); }} />;
}

function ShareEventDialog({ step, setStep, onClose }: { step: Step; setStep: (s: Step) => void; onClose: () => void }) {
  const t = useTranslations('ShareEvent');
  const en = useLocale() === 'en';
  const { uid, state, signIn } = useShareEvent();
  const grantedHere = useRef(false);
  const close = () => {
    onClose();
    if (grantedHere.current) checkNewIcons(300); // the "새 아이콘" celebration, once this dialog is gone
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return createPortal(
    <div className="fixed inset-0 z-[112] flex items-end justify-center overflow-y-auto overflow-x-hidden overscroll-contain bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="share-event-title" data-share-event onClick={close}>
      <div className="hall-pop relative w-full max-w-sm overflow-clip rounded-t-[28px] border border-[#ff8a6a]/35 bg-gradient-to-b from-[#3a1a12] via-[#1d1614] to-[#110e0d] px-5 pb-5 pt-6 text-center text-white shadow-[0_0_120px_rgba(255,107,74,.3),inset_0_1px_0_rgba(255,255,255,.12)] sm:my-auto sm:rounded-[28px] sm:px-6" onClick={(e) => e.stopPropagation()}>
        <span className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#ff6b4a]/25 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#ffd36b]/10 blur-3xl" />
        <button type="button" onClick={close} aria-label={t('close')} className="absolute right-3.5 top-3.5 z-10 rounded-md p-1.5 text-white/40 hover:text-white"><X size={18} /></button>
        {step === 'claim' && (
          <button type="button" onClick={() => setStep('intro')} className="absolute left-3.5 top-3.5 z-10 flex items-center gap-1 rounded-md p-1.5 text-[11.5px] font-bold text-white/45 hover:text-white"><ArrowLeft size={14} />{t('back')}</button>
        )}
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(90deg,#ffe38a,#ffb36b_40%,#ff7aa8)] px-3 py-1 font-mono text-[10px] font-black tracking-[0.18em] text-[#2a0c06]"><AtSign size={11} strokeWidth={3} />{t('eyebrow')}</span>

        {step === 'intro' ? <Prizes /> : (
          // the claim step: the reward being claimed (A), or S once picked
          <>
            <div className="relative mx-auto mt-3 flex h-[96px] w-[96px] items-center justify-center">
              <span className="icon-ring absolute inset-1 rounded-full border-2 border-[#f2b5a5]" />
              <span className="icon-rise relative" style={{ filter: 'drop-shadow(0 0 16px rgba(242,170,155,.55))' }}><ShareEventIconArt size={80} tier={state?.hasS ? 's' : 'a'} /></span>
            </div>
            <p className="relative mt-2 flex items-center justify-center gap-1.5 text-[11.5px] font-black text-[#ffd9cf]">{state?.hasS ? <><STierChip label={t('sTier')} />{t('iconLineS')}</> : <><ATierChip label={t('aTier')} />{t('iconLine')}</>}</p>
          </>
        )}

        {step === 'intro' ? (
          <>
            <h2 id="share-event-title" className="relative mt-2 break-keep text-[22px] font-black leading-tight tracking-[-0.03em]">{t('title')}</h2>
            <p className="relative mt-2 break-keep text-[13.5px] font-bold leading-[21px] text-white/80">
              {t.rich('lead', { tag: (c) => <b className="text-[#ffd36b]">{c}</b> })}
            </p>
            <div className="relative mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => shareForEvent('threads', en)} data-share-event-go="threads"
                className="flex items-center justify-center gap-1.5 rounded-[14px] bg-white py-3 text-[13.5px] font-black text-[#111] transition hover:bg-white/90 active:scale-[.98]"><AtSign size={15} strokeWidth={2.6} />{t('goThreads')}</button>
              <button type="button" onClick={() => shareForEvent('x', en)} data-share-event-go="x"
                className="flex items-center justify-center gap-1.5 rounded-[14px] bg-black py-3 text-[13.5px] font-black text-white ring-1 ring-white/20 transition hover:bg-[#151515] active:scale-[.98]"><XMark />{t('goX')}</button>
            </div>
            <p className="relative mt-2 break-keep text-[11px] font-bold leading-4 text-white/45">{t('prefilled', { tag: SHARE_EVENT_HANDLE })}</p>
            <button type="button" onClick={() => setStep('claim')}
              className="relative mt-4 flex w-full items-center justify-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#ffb199,#ff6b4a)] py-3.5 text-[15px] font-black text-[#2a0c06] shadow-[0_10px_30px_rgba(255,107,74,.35)] transition hover:brightness-105 active:scale-[.99]">
              <BadgeCheck size={17} />{t('toClaim')}
            </button>
            <button type="button" onClick={close} className="relative mt-1.5 w-full rounded-[14px] py-2.5 text-[12.5px] font-bold text-white/50 hover:text-white/85">{t('later')}</button>
            <p className="relative break-keep text-[10.5px] font-bold text-white/30">{t('until')}</p>
          </>
        ) : (
          <ClaimStep uid={uid} state={state} signIn={signIn} onGranted={() => { grantedHere.current = true; }} onDone={close} />
        )}
      </div>
    </div>,
    document.body,
  );
}

function ClaimStep({ uid, state, signIn, onGranted, onDone }: {
  uid: string | null; state: ShareEventState | null | undefined; signIn: () => Promise<void>; onGranted: () => void; onDone: () => void;
}) {
  const t = useTranslations('ShareEvent');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ClaimError | null>(null);
  const status = state?.status ?? 'none';
  const wasGranted = useRef(status === 'granted');

  // While the server is fetching the post: ask again every few seconds.
  useEffect(() => {
    if (!uid || status !== 'checking') return;
    let n = 0;
    const timer = window.setInterval(() => {
      if (++n > POLL_MAX) { window.clearInterval(timer); return; }
      loadShareEvent(uid, true);
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [uid, status]);
  useEffect(() => {
    if (status === 'granted' && !wasGranted.current) { wasGranted.current = true; refreshStoneChoices(); onGranted(); }
  }, [status, onGranted]);

  if (!uid) {
    return (
      <>
        <h2 id="share-event-title" className="relative mt-2 break-keep text-[20px] font-black leading-tight tracking-[-0.03em]">{t('claimTitle')}</h2>
        <p className="relative mt-2 break-keep text-[13px] font-bold leading-5 text-white/70">{t('loginLead')}</p>
        <button type="button" onClick={() => { markSignupSource('other'); markClaimAfterLogin(); signIn(); }}
          className="relative mt-4 flex w-full items-center justify-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#ffb199,#ff6b4a)] py-3.5 text-[15px] font-black text-[#2a0c06] shadow-[0_10px_30px_rgba(255,107,74,.35)]">
          <LogIn size={17} />{t('loginClaim')}
        </button>
        <p className="relative mt-3 break-keep text-[10.5px] font-bold leading-4 text-white/35">{t('rules')}</p>
      </>
    );
  }

  const submit = async () => {
    if (!postLinkKind(link)) { setError('invalid'); return; }
    setBusy(true); setError(null);
    const r = await claimShareEvent(uid, link);
    setBusy(false);
    if (r.error) setError(r.error);
    else setLink('');
  };
  const canSend = status === 'none' || status === 'retry';
  const ended = state?.ended === true;

  return (
    <>
      <h2 id="share-event-title" className="relative mt-2 break-keep text-[20px] font-black leading-tight tracking-[-0.03em]">{status === 'granted' ? t(state?.hasS ? 'grantedTitleS' : 'grantedTitle') : t('claimTitle')}</h2>
      {status !== 'none' && <StatusCard state={state!} />}
      {status === 'granted' ? (
        <button type="button" onClick={onDone} className="relative mt-4 flex w-full items-center justify-center rounded-[14px] bg-white py-3 text-[14px] font-black text-[#2a0c06]">{t('ok')}</button>
      ) : canSend && !ended ? (
        <>
          <p className="relative mt-2 break-keep text-[12.5px] font-bold leading-5 text-white/65">{t('claimLead', { tag: SHARE_EVENT_HANDLE })}</p>
          <form className="relative mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <input type="url" inputMode="url" autoComplete="off" spellCheck={false} value={link} onChange={(e) => { setLink(e.target.value); setError(null); }}
              placeholder={t('placeholder')} aria-label={t('placeholder')} data-share-event-link
              className="min-w-0 flex-1 rounded-[12px] border border-white/15 bg-white/10 px-3 py-3 text-[13px] font-bold text-white outline-none placeholder:text-white/30 focus:border-[#ff8a6a]" />
            <button type="submit" disabled={busy || !link.trim()} className="flex shrink-0 items-center gap-1 rounded-[12px] bg-[linear-gradient(135deg,#ffb199,#ff6b4a)] px-3.5 text-[13px] font-black text-[#2a0c06] disabled:opacity-40">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Send size={14} />}{t('send')}
            </button>
          </form>
          {error && <p className="relative mt-2 break-keep text-left text-[11.5px] font-bold text-[#ff9a8a]" role="alert">{t(`err_${error}`)}</p>}
          <p className="relative mt-3 break-keep text-[10.5px] font-bold leading-4 text-white/35">{t('rules')}</p>
        </>
      ) : ended && canSend ? (
        <p className="relative mt-3 break-keep text-[12.5px] font-bold text-white/60">{t('err_ended')}</p>
      ) : (
        <button type="button" onClick={onDone} className="relative mt-4 flex w-full items-center justify-center rounded-[14px] bg-white/10 py-3 text-[13.5px] font-black text-white ring-1 ring-white/15">{t('ok')}</button>
      )}
    </>
  );
}

/** 지급 완료 / 확인 중 / 다시 확인 필요, with what it means. */
function StatusCard({ state }: { state: ShareEventState }) {
  const t = useTranslations('ShareEvent');
  const { status, reason } = state;
  if (status === 'none') return null;
  const tone = status === 'granted' ? 'border-[#7dffb0]/40 bg-[#7dffb0]/10 text-[#b8ffd2]'
    : status === 'retry' ? 'border-[#ff9a8a]/40 bg-[#ff6b4a]/12 text-[#ffc2b8]'
    : 'border-[#ffd36b]/35 bg-[#ffd36b]/10 text-[#ffe6a8]';
  const Icon = status === 'granted' ? BadgeCheck : status === 'retry' ? RotateCcw : status === 'checking' ? Loader2 : Clock3;
  const label = status === 'granted' ? t('stGranted') : status === 'retry' ? t('stRetry') : t('stChecking');
  const line = status === 'granted' ? t(state.hasS ? 'lineGrantedS' : state.ended ? 'lineGrantedAfter' : 'lineGranted')
    : status === 'checking' ? t('lineChecking')
    : status === 'pending' ? t('linePending')
    : t(reason === 'not_found' ? 'lineNotFound' : reason === 'operator' ? 'lineOperator' : 'lineNoTag', { tag: SHARE_EVENT_HANDLE });
  return (
    <div className={`relative mt-3 rounded-[14px] border px-3.5 py-3 text-left ${tone}`} data-share-event-status={status}>
      <p className="flex items-center gap-1.5 text-[13.5px] font-black"><Icon size={15} className={status === 'checking' ? 'animate-spin' : ''} />{label}</p>
      <p className="mt-1 break-keep text-[12px] font-bold leading-[18px] text-white/70">{line}</p>
    </div>
  );
}

/** Home: a small entry while the event runs (gone once the member has the A icon). The S icon leads, A sits beside it. */
export function ShareEventStrip({ className = '' }: { className?: string }) {
  const t = useTranslations('ShareEvent');
  const { ready, uid, state } = useShareEvent();
  const [open] = useState(() => shareEventOpen());
  if (!open || !ready) return null;
  if (uid && (state === undefined || state?.status === 'granted' || state?.ended)) return null;
  const status = uid ? state?.status ?? 'none' : 'none';
  const chip = status === 'checking' || status === 'pending' ? t('stChecking') : status === 'retry' ? t('stRetry') : null;
  return (
    <button type="button" onClick={() => openShareEvent(status === 'none' ? 'intro' : 'claim')} data-share-event-strip
      className={`group flex w-full items-center gap-3 rounded-[18px] border border-[#ff6b4a]/25 bg-[linear-gradient(110deg,#fff4ef,#ffffff_60%)] px-3.5 py-3 text-left text-[#17201e] shadow-[0_10px_30px_rgba(255,107,74,.10)] transition hover:border-[#ff6b4a]/50 ${className}`}>
      <span className="relative flex h-11 w-[52px] shrink-0 items-center justify-start"><ShareEventIconArt size={44} /><span className="absolute -bottom-1 right-0"><ShareEventIconArt size={24} tier="a" /></span></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <b className="break-keep text-[13.5px] font-black leading-[18px] tracking-[-0.02em]">{t('stripTitle')}</b>
          {chip && <span className="shrink-0 rounded-full bg-[#ff6b4a]/12 px-1.5 py-0.5 text-[10px] font-black text-[#d9452a]">{chip}</span>}
        </span>
        <span className="block break-keep text-[11px] font-bold leading-4 text-[#d9452a]">{t('stripSub', { tag: SHARE_EVENT_HANDLE })}</span>
      </span>
      <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#ff6b4a] px-3 py-1.5 text-[11.5px] font-black text-white">{t('stripGo')}<ChevronRight size={13} /></span>
    </button>
  );
}
