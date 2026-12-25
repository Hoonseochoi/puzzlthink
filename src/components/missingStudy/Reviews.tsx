"use client";

// 퍼즐 크라임 player reviews: the ask at the ending (an inline card under the result, and a sheet that opens once by
// itself), the 「플레이 후기」 list on the intro page, and a compact one on /puzzle-crime. Writing needs a finished
// run (the server checks ms_runs.finished_at); reading is public. No structured data on purpose: Google treats
// a site's own reviews of its own game as self-serving.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, Coffee, Eye, Gift, LogIn, MessageSquareQuote, PenLine, Star, TriangleAlert, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { useAuth } from '@/components/AuthProvider';
import { Stone } from '@/components/StoneAvatar';
import { SUPPORT_URL, trackSupportClick } from '@/components/SupportLink';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import { PUZZLE_CRIME_ART, puzzleCrimeEpisode, reviewUnlocks } from '@/lib/puzzleCrime';
import { useEpisode } from '@/lib/missingStudy/episodeContext';
import { dropLayer, pushLayer } from '@/lib/backStack';
import { type MyReview, type ReviewItem, type ReviewPage, REVIEW_MAX, myReview, onReviewSaved, reviewList, reviewSaved, saveReview } from '@/lib/missingStudy/reviews';
import { nickIn } from '@/lib/missingStudy/client';
import { say } from '@/lib/missingStudy/say';

const GOLD = '#ffd98a';
const LATER_KEY = 'ms_review_later';

/** The episode the reviews are about (EP.1 by default, EP.2 inside its provider): its label, page and share picture. */
function useReviewEpisode() {
  const { id } = useEpisode();
  const no = Number(id.replace(/\D/g, '')) || 1;
  const e = puzzleCrimeEpisode(no);
  return { id, ep: `EP.${no}`, href: (e?.href ?? '/missing-study') as '/missing-study' | '/puzzle-mansion', image: no === 1 ? `${PUZZLE_CRIME_ART}/trailer-ep1-poster.jpg` : e?.cover.src ?? `${PUZZLE_CRIME_ART}/og.jpg` };
}

/** Five stars, filled up to `n` (halves rounded down). With onPick, each star is a button. */
export function Stars({ n, size = 14, onPick, label }: { n: number; size?: number; onPick?: (n: number) => void; label?: (n: number) => string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role={onPick ? 'radiogroup' : 'img'} aria-label={onPick ? undefined : label?.(Math.round(n))}>
      {[1, 2, 3, 4, 5].map((i) => {
        const on = i <= Math.floor(n + 0.25);
        const icon = <Star size={size} strokeWidth={2} fill={on ? GOLD : 'transparent'} color={on ? GOLD : 'rgba(255,255,255,.3)'} />;
        return onPick
          ? <button key={i} type="button" role="radio" aria-checked={i === n} aria-label={label?.(i)} onClick={() => onPick(i)} className="ms-press rounded-md p-0.5 active:scale-90">{icon}</button>
          : <span key={i}>{icon}</span>;
      })}
    </span>
  );
}

/** The caller's review (or why they cannot write one), refetched after any save on the page. */
function useMyReview() {
  const { user, ready } = useAuth();
  const [mine, setMine] = useState<MyReview | null | undefined>(undefined);
  const { id: episode } = useEpisode();
  const load = useCallback(() => myReview(episode).then((m) => setMine(m ?? { member: false, eligible: false, review: null })), [episode]);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    myReview(episode).then((m) => { if (alive) setMine(m ?? { member: !!user, eligible: false, review: null }); });
    const off = onReviewSaved(() => { void load(); });
    return () => { alive = false; off(); };
  }, [ready, user?.id, load]); // eslint-disable-line react-hooks/exhaustive-deps
  return mine;
}

/** 「개발자에게 커피를 선물하세요! ☕」: the site's CTEE support link. Hidden in the Play app (no support links there). */
export function CoffeeButton({ className = '' }: { className?: string }) {
  const t = useTranslations('PuzzleCrimeReviews');
  return (
    <div data-play-hide="support" className={className}>
      <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" onClick={() => trackSupportClick('puzzle_crime_review')}
        className="ms-press flex items-center justify-center gap-2 rounded-2xl bg-[#ff6b4a] px-4 py-3 text-[14px] font-black text-white shadow-[0_8px_24px_rgba(255,107,74,.25)] transition hover:bg-[#ff5530]">
        <Coffee size={17} />{t('coffee')}
      </a>
      <p className="mt-1.5 text-center text-[10.5px] font-bold text-white/40">{t('coffeeNote')}</p>
    </div>
  );
}

/**
 * 「EP.2 후기를 남기면 EP.3를 먼저 플레이할 수 있어요!」 (owner 12/17; EP.1's reviews promised EP.2 the same way, 11/29).
 * Shown on the reviews of an episode that a later episode lets in first (its `reviewFirst`): a visible review passes that
 * episode's 'early' door (ms_episode_open, 20271227100000_puzzle_crime_ep2_open_ep3_reviewers.sql). Elsewhere (EP.1 now
 * that EP.2 is open to every member) nothing: the thank-you alone. `done`: the thank-you line.
 */
export function EarlyAccess({ done = false, className = '' }: { done?: boolean; className?: string }) {
  const t = useTranslations('PuzzleCrimeReviews');
  const { id } = useEpisode();
  const no = Number(id.replace(/\D/g, '')) || 1;
  const next = reviewUnlocks(no);
  if (!next) return null;
  return (
    <p className={`rounded-xl bg-[linear-gradient(135deg,#ffe29a,#e8b04a)] px-2.5 py-2 text-center break-keep text-[12px] tracking-[-0.02em] font-black leading-5 text-[#1b1206] shadow-[0_6px_20px_rgba(232,176,74,.25)] ${className}`}>
      <Gift size={15} className="mr-1 inline-block align-[-3px]" />{t(done ? 'earlyDone' : 'early', { ep: `EP.${no}`, next: `EP.${next.no}` })}
    </p>
  );
}

// ── Writing ───────────────────────────────────────────────────────────────────────────────────────────────────

function ReviewForm({ initialStars, onSaved }: { initialStars?: number; onSaved?: () => void }) {
  const t = useTranslations('PuzzleCrimeReviews');
  const { signIn } = useAuth();
  const mine = useMyReview();
  const { id: episode } = useEpisode();
  const { ep } = useReviewEpisode();
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(initialStars ?? 0);
  const [body, setBody] = useState('');
  const [spoiler, setSpoiler] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const filled = useRef(false);
  // an existing review fills the form once (the stars tapped on the result card win)
  useEffect(() => {
    if (filled.current || !mine?.review) return;
    filled.current = true;
    const r = mine.review;
    const id = window.setTimeout(() => { setStars((s) => initialStars ?? (s || r.stars)); setBody(r.body); setSpoiler(r.spoiler); if (initialStars) setEditing(true); }, 0);
    return () => window.clearTimeout(id);
  }, [mine, initialStars]);

  if (mine === undefined) return <p className="py-6 text-center text-[13px] font-bold text-white/50">{t('loading')}</p>;
  if (!mine?.member) return (
    <div className="rounded-2xl bg-white/[.06] p-4">
      <p className="break-keep text-[13px] font-bold leading-6 text-white/75">{t('guest', { ep })}</p>
      <button type="button" onClick={() => signIn()} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[13px] font-black text-[#17201e]"><LogIn size={14} />{t('signIn')}</button>
    </div>
  );
  if (!mine.eligible) return <p className="rounded-2xl bg-white/[.06] p-4 break-keep text-[13px] font-bold leading-6 text-white/75">{t('notYet', { ep })}</p>;

  if (mine.review && !editing) return (
    <div className="rounded-2xl bg-white/[.06] p-4 text-center">
      <p className="text-[17px] font-black text-white">{t('thanks')}</p>
      <div className="mt-2 flex justify-center"><Stars n={mine.review.stars} size={22} label={(n) => t('starsLabel', { n })} /></div>
      {mine.review.body && <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-6 text-white/75">{mine.review.body}</p>}
      <p className="mt-2 break-keep text-[11.5px] font-bold leading-5 text-white/45">{t('thanksBody')}</p>
      {mine.review.hidden ? <p className="mt-2 rounded-xl bg-[#d0473f]/20 px-3 py-2 text-[11.5px] font-bold text-[#ffb3a8]">{t('hiddenNote')}</p>
        : <EarlyAccess done className="mt-3" />}
      <button type="button" onClick={() => { setEditing(true); setErr(null); }} className="ms-press mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-[13px] font-black text-white"><PenLine size={14} />{t('edit')}</button>
    </div>
  );

  const submit = async () => {
    if (!stars) { setErr(t('err.stars')); return; }
    setBusy(true); setErr(null);
    const r = await saveReview(episode, stars, body.trim(), spoiler);
    setBusy(false);
    if (!r.ok) { setErr(t.has(`err.${r.reason}`) ? t(`err.${r.reason}`) : t('err.error')); return; }
    setEditing(false);
    reviewSaved();
    onSaved?.();
  };

  return (
    <div>
      <div className="flex flex-col items-center gap-1">
        <Stars n={stars} size={34} onPick={(n) => { setStars(n); setErr(null); }} label={(n) => t('starsLabel', { n })} />
        <p className="h-4 text-[12px] font-black" style={{ color: GOLD }}>{stars ? t(`star${stars}`) : ''}</p>
      </div>
      <div className="relative mt-3">
        <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, REVIEW_MAX))} maxLength={REVIEW_MAX} rows={4} placeholder={t('placeholder')}
          className="block w-full resize-none rounded-2xl bg-black/30 px-3.5 py-3 text-[14px] leading-6 text-white ring-1 ring-white/12 placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[#e0a43a]" />
        <span className="pointer-events-none absolute bottom-2 right-3 font-mono text-[10.5px] font-bold text-white/35">{body.length}/{REVIEW_MAX}</span>
      </div>
      <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 rounded-xl bg-white/[.04] px-3 py-2.5">
        <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#e0a43a]" />
        <span className="min-w-0">
          <span className="block text-[13px] font-black text-white">{t('spoiler')}</span>
          <span className="block break-keep text-[11px] font-bold leading-4 text-white/45">{t('spoilerHint')}</span>
        </span>
      </label>
      {err && <p role="alert" className="mt-2.5 rounded-xl bg-[#d0473f]/20 px-3 py-2 break-keep text-[12px] font-bold text-[#ffb3a8]">{err}</p>}
      <button type="button" disabled={busy} onClick={submit} className="ms-press mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#e0a43a] py-3.5 text-[15px] font-black text-[#2b2118] disabled:opacity-60">
        {busy ? t('saving') : mine.review ? t('update') : t('submit')}
      </button>
      <p className="mt-2 text-center text-[10.5px] font-bold text-white/35">{t('rules')}</p>
    </div>
  );
}

/** The ask as a bottom sheet: stars, up to 200 characters, 스포일러 있음, then the coffee button and 「나중에」. */
export function ReviewSheet({ onClose, initialStars }: { onClose: () => void; initialStars?: number }) {
  const t = useTranslations('PuzzleCrimeReviews');
  const [saved, setSaved] = useState(false);
  // its own entry on the shared back stack: the system back gesture closes the sheet, not the game
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  // (pushed a tick later, so a mount that is undone at once — React's dev double effect — never touches history)
  useEffect(() => {
    let id: number | null = null;
    const tm = window.setTimeout(() => { id = pushLayer(() => close.current()); }, 0);
    return () => { window.clearTimeout(tm); dropLayer(id); };
  }, []);
  return (
    <div className="fixed inset-0 z-[98] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t('askTitle')} className="ms-sheet max-h-[90dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] bg-[#231a14] p-4 text-left pb-[max(env(safe-area-inset-bottom),16px)] text-[#f3e7d0]" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[18px] font-black text-white"><MessageSquareQuote size={19} style={{ color: GOLD }} />{t('askTitle')}</p>
            <p className="mt-1 break-keep text-[12px] font-bold leading-5 text-[#f3e7d0]/55">{t('askLead')}</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10" aria-label={t('close')}><X size={17} /></button>
        </div>
        {!saved && <EarlyAccess className="mb-3" />}
        <ReviewForm initialStars={initialStars} onSaved={() => setSaved(true)} />
        <CoffeeButton className="mt-4" />
        <button type="button" onClick={onClose} className="mt-2 w-full rounded-2xl py-3 text-[13.5px] font-black text-white/55 active:bg-white/5">{saved ? t('close') : t('later')}</button>
      </div>
    </div>
  );
}

/**
 * Under the result card: 「후기를 남겨 주세요」 with tappable stars (or the stars already given), and the coffee button.
 * The sheet opens once by itself a moment after the result, for members who may write and have not; 「나중에」 keeps it
 * closed for the rest of this tab's visit. The result card never waits for it.
 */
export function ResultReview({ ending, grade }: { ending?: string | null; grade?: string | null }) {
  const t = useTranslations('PuzzleCrimeReviews');
  const { ep, href, image } = useReviewEpisode();
  const en = useLocale() === 'en';
  const { signIn } = useAuth();
  const mine = useMyReview();
  const [sheet, setSheet] = useState<{ stars?: number } | null>(null);
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || !mine?.member || !mine.eligible || mine.review) return;
    asked.current = true;
    let later = false;
    try { later = sessionStorage.getItem(LATER_KEY) === '1'; } catch { /* optional */ }
    if (later) return;
    const id = window.setTimeout(() => setSheet({}), 1600);
    return () => window.clearTimeout(id);
  }, [mine]);
  const closeSheet = () => { setSheet(null); try { sessionStorage.setItem(LATER_KEY, '1'); } catch { /* optional */ } };

  return (
    <div className="mt-4 w-full max-w-[400px] shrink-0 rounded-[22px] bg-[#231a14] p-4 text-center ring-1 ring-white/10">
      {mine?.review ? <>
        <p className="text-[14px] font-black text-white">{t('thanks')}</p>
        <div className="mt-1.5 flex items-center justify-center gap-2">
          <Stars n={mine.review.stars} size={20} label={(n) => t('starsLabel', { n })} />
          <button type="button" onClick={() => setSheet({})} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-black text-white/80"><PenLine size={12} />{t('edit')}</button>
        </div>
        {!mine.review.hidden && <EarlyAccess done className="mt-2.5" />}
      </> : <>
        <p className="flex items-center justify-center gap-1.5 text-[15px] font-black text-white"><MessageSquareQuote size={17} style={{ color: GOLD }} />{t('askTitle')}</p>
        <EarlyAccess className="mt-2" />
        {mine === undefined ? <p className="mt-2 text-[12px] font-bold text-white/45">{t('loading')}</p>
          : !mine?.member ? <div className="mt-2">
              <p className="break-keep text-[12px] font-bold leading-5 text-white/60">{t('guest', { ep })}</p>
              <button type="button" onClick={() => signIn()} className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12.5px] font-black text-[#17201e]"><LogIn size={13} />{t('signIn')}</button>
            </div>
          : !mine.eligible ? <p className="mt-2 break-keep text-[12px] font-bold text-white/55">{t('notYet', { ep })}</p>
          : <>
              <p className="mt-1 text-[12px] font-bold text-white/50">{t('inlineAsk')}</p>
              <div className="mt-2 flex justify-center"><Stars n={0} size={32} onPick={(n) => setSheet({ stars: n })} label={(n) => t('starsLabel', { n })} /></div>
            </>}
      </>}
      <CoffeeButton className="mt-3.5" />
      {/* 친구에게 공유하기: no spoilers on the card, only the ending type (TRUE / NORMAL / BAD END) and the grade */}
      <KakaoShareButton className="mt-2 w-full !rounded-2xl !py-3 !text-[13.5px]" label={t('share')} get={() => {
        const base = t(ending === 'true' ? 'shareTitleTrue' : 'shareTitle', { ep });
        return {
          title: grade ? `${base} (${t('shareGrade', { grade })})` : base,
          description: t('shareBody'),
          url: en ? `/en${href}` : href,
          imageUrl: image,
          buttonTitle: en ? 'Play' : say('플레이하기'),
          kind: 'invite',
        };
      }} />
      {sheet && <ReviewSheet initialStars={sheet.stars} onClose={closeSheet} />}
    </div>
  );
}

// ── Reading ───────────────────────────────────────────────────────────────────────────────────────────────────

/** 2026.11.29 (ko) or Nov 29, 2026 (en), in Korean time. */
function useDate() {
  const locale = useLocale();
  const fmt = useRef<Intl.DateTimeFormat | null>(null);
  fmt.current ??= new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'en-CA', locale === 'en' ? { timeZone: 'Asia/Seoul', year: 'numeric', month: 'short', day: 'numeric' } : { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
  return (ms: number) => { const v = fmt.current!.format(new Date(ms)); return locale === 'en' ? v : v.replaceAll('-', '.'); };
}

function ReviewCard({ r }: { r: ReviewItem }) {
  const locale = useLocale();
  const t = useTranslations('PuzzleCrimeReviews');
  const date = useDate();
  const [open, setOpen] = useState(!r.spoiler);
  return (
    <li className={`rounded-2xl p-3.5 ${r.mine ? 'bg-[#e0a43a]/12 ring-1 ring-[#e0a43a]/40' : 'bg-white/[.05] ring-1 ring-white/8'}`}>
      <div className="flex items-center gap-2.5">
        <Stone name={r.nickname} size={36} />
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[13.5px] font-black text-white">{nickIn(r.nickname, locale)}</span>
            {r.mine && <span className="shrink-0 rounded-full bg-[#e0a43a] px-1.5 py-px text-[9.5px] font-black text-[#2b2118]">{t('me')}</span>}
          </p>
          <p className="mt-0.5 flex items-center gap-2"><Stars n={r.stars} size={12} label={(n) => t('starsLabel', { n })} /><span className="font-mono text-[10.5px] font-bold text-white/40">{date(r.at)}</span></p>
        </div>
        {r.spoiler && <span className="shrink-0 rounded-full bg-[#d0473f]/25 px-2 py-0.5 text-[10px] font-black text-[#ffb3a8]">{t('spoilerChip')}</span>}
      </div>
      {r.body ? (
        open ? <p className="mt-2.5 whitespace-pre-line break-words text-[13.5px] leading-6 text-white/80">{r.body}</p>
          : <button type="button" onClick={() => setOpen(true)} className="relative mt-2.5 block w-full overflow-hidden rounded-xl text-left">
              <span aria-hidden className="block select-none whitespace-pre-line break-words px-1 text-[13.5px] leading-6 text-white/80 blur-[6px]">{r.body}</span>
              <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/35 text-[12px] font-black text-white"><Eye size={14} />{t('spoilerTap')}</span>
            </button>
      ) : <p className="mt-2 text-[12px] font-bold text-white/35">{t('starsOnly')}</p>}
    </li>
  );
}

/**
 * 「플레이 후기」: the average and count, then the newest reviews with 「더 보기」. `compact` (on /puzzle-crime): the
 * summary and three reviews, with a link to the full list on the episode page.
 */
export function CrimeReviews({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('PuzzleCrimeReviews');
  const per = compact ? 3 : 6;
  const [page, setPage] = useState<ReviewPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const mine = useMyReview();
  const { id: episode } = useEpisode();
  const { ep, href } = useReviewEpisode();

  const load = useCallback(async () => {
    const p = await reviewList(episode, per, 0);
    if (p) setPage(p); else setFailed(true);
  }, [per, episode]);
  useEffect(() => {
    let alive = true;
    reviewList(episode, per, 0).then((p) => { if (!alive) return; if (p) setPage(p); else setFailed(true); });
    const off = onReviewSaved(() => { void load(); });
    return () => { alive = false; off(); };
  }, [per, load, episode]);

  const more = async () => {
    if (!page || busy) return;
    setBusy(true);
    const p = await reviewList(episode, 10, page.items.length);
    setBusy(false);
    if (p) setPage({ ...p, items: [...page.items, ...p.items] });
  };

  return (
    <div className="text-[#f3e7d0]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="font-mono text-[40px] font-black leading-none text-white">{page?.avg != null ? page.avg.toFixed(1) : '–'}</p>
          <div>
            <Stars n={page?.avg ?? 0} size={18} label={(n) => t('starsLabel', { n })} />
            <p className="mt-1 text-[12px] font-bold text-white/55">{t('summary', { count: page?.count ?? 0 })}</p>
          </div>
        </div>
        {!compact && <button type="button" onClick={() => setSheet(true)} className="ms-press inline-flex items-center gap-1.5 rounded-full bg-[#e0a43a] px-3.5 py-2 text-[12.5px] font-black text-[#2b2118]">
          <PenLine size={14} />{mine?.review ? t('editMine') : t('write')}
        </button>}
      </div>
      {!compact && page && page.count > 0 && <ol className="mt-3 space-y-1" aria-label={t('distLabel')}>
        {page.dist.map((n, i) => (
          <li key={i} className="flex items-center gap-2 text-[11px] font-bold text-white/50">
            <span className="w-5 shrink-0 font-mono">{5 - i}★</span>
            <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[#ffd98a]" style={{ width: `${page.count ? (n / page.count) * 100 : 0}%` }} /></span>
            <span className="w-6 shrink-0 text-right font-mono">{n}</span>
          </li>
        ))}
      </ol>}
      <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-[#d0473f]/12 px-3 py-2 break-keep text-[11.5px] font-bold leading-5 text-[#ffc2b8]"><TriangleAlert size={13} className="mt-[3px] shrink-0" />{t('spoilerWarn')}</p>
      {!page ? <p className="py-6 text-center text-[13px] font-bold text-white/45">{failed ? t('failed') : t('loading')}</p>
        : !page.items.length ? <p className="mt-3 rounded-2xl bg-white/[.04] px-4 py-6 text-center break-keep text-[13px] font-bold text-white/55">{t('empty')}</p>
        : <ul className="mt-3 space-y-2">{page.items.map((r, i) => <ReviewCard key={`${r.at}-${i}`} r={r} />)}</ul>}
      {!compact && page && page.items.length < page.count && (
        <button type="button" disabled={busy} onClick={more} className="mt-3 w-full rounded-2xl bg-white/[.06] py-3 text-[13px] font-black text-white/75 ring-1 ring-white/10 disabled:opacity-60">{busy ? t('loading') : t('more')}</button>
      )}
      {compact && page && page.count > 0 && (
        <Link href={{ pathname: href, hash: 'reviews' }} className="mt-3 inline-flex items-center gap-1 text-[13px] font-black text-[#e8c77a]">{t('seeAll', { ep })}<ChevronRight size={14} /></Link>
      )}
      {sheet && <ReviewSheet onClose={() => setSheet(false)} />}
    </div>
  );
}
