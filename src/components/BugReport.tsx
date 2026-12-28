"use client";

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Bug, Check, Loader2, X } from 'lucide-react';
import { usePathname } from '@/i18n/routing';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from './AuthProvider';
import AuthButton from './AuthButton';

/** Game pages that get the floating "오류 제보" button, with the Common message key for the game's name. */
const GAMES: { path: string; id: string; label: string }[] = [
  { path: '/four-three', id: 'four_three', label: 'fourThree' },
  { path: '/missing-study', id: 'missing_study', label: 'missingStudy' },
  { path: '/proposition-go', id: 'proposition_go', label: 'propositionGo' },
  { path: '/flip-omok', id: 'flip_omok', label: 'flipOmok' },
  { path: '/nine-mens-morris', id: 'nine_mens_morris', label: 'nineMensMorris' },
  { path: '/wallgo-2', id: 'wallgo2', label: 'wallgo2' },
  { path: '/wallgo', id: 'wallgo', label: 'wallgo' },
  { path: '/janggi', id: 'janggi', label: 'janggi' },
  { path: '/heavy13', id: 'heavy13', label: 'heavy13' },
  { path: '/russian-roulette', id: 'russian_roulette', label: 'russianRoulette' },
  { path: '/russian-janggi', id: 'russian_janggi', label: 'russianJanggi' },
  { path: '/blind-gomoku', id: 'blind_gomoku', label: 'blindGomoku' },
  { path: '/hexagon', id: 'hexagon', label: 'hexagon' },
  { path: '/piggy-bank', id: 'piggy_bank', label: 'piggyBank' },
  { path: '/black-white-2', id: 'black_white_2', label: 'blackWhite2' },
  { path: '/black-white', id: 'black_white', label: 'blackWhite' },
  { path: '/laser-janggi', id: 'laser_janggi', label: 'laserJanggi' },
  { path: '/nemo-count', id: 'nemo_count', label: 'nemoCount' },
  { path: '/slitherlink', id: 'slitherlink', label: 'slitherlink' },
  { path: '/binairo', id: 'binairo', label: 'binairo' },
  { path: '/one-stroke', id: 'onestroke', label: 'onestroke' },
  { path: '/color-link', id: 'colorlink', label: 'colorlink' },
  { path: '/magic-square', id: 'magicswap', label: 'magicswap' },
  { path: '/block-stack', id: 'blockstack', label: 'blockstack' },
  { path: '/2048', id: 'merge2048', label: 'merge2048' },
  { path: '/point-omok', id: 'point_omok', label: 'pointOmok' },
  { path: '/gradation', id: 'gradation', label: 'gradation' },
  { path: '/hidden-word-plus', id: 'hidden_word_plus', label: 'hiddenWordPlus' },
  { path: '/hidden-word', id: 'hidden_word', label: 'hiddenWord' },
  { path: '/equation-signal', id: 'equation_signal', label: 'equationSignal' },
  { path: '/equation-tower', id: 'equation_tower', label: 'equationTower' },
  { path: '/card-janggi', id: 'card_janggi', label: 'cardJanggi' },
  { path: '/sniper-holdem', id: 'sniper_holdem', label: 'sniperHoldem' },
  { path: '/hit-stay', id: 'hit_stay', label: 'hitStay' },
  { path: '/time-auction', id: 'time_auction', label: 'timeAuction' },
  { path: '/mine-of-oblivion', id: 'mine_oblivion', label: 'mineOblivion' },
  { path: '/gold-silver-bronze', id: 'gold_silver_bronze', label: 'goldSilverBronze' },
  { path: '/three-story-omok', id: 'three_story_omok', label: 'threeStoryOmok' },
  { path: '/choice-holdem', id: 'choice_holdem', label: 'choiceHoldem' },
  { path: '/three-doors', id: 'three_doors', label: 'threeDoors' },
  { path: '/fog-slither', id: 'fog_slither', label: 'fogSlither' },
  { path: '/puzzle-stage', id: 'puzzle_stage', label: 'puzzleStage' },
  { path: '/ox-quiz', id: 'ox_quiz', label: 'oxQuiz' },
  { path: '/puzzle-half', id: 'puzzle_half', label: 'puzzleHalf' },
  { path: '/puzzle-cube', id: 'puzzle_cube', label: 'puzzleCube' },
  { path: '/ice-delivery', id: 'ice_delivery', label: 'iceDelivery' },
  { path: '/puzzle-snug', id: 'puzzle_snug', label: 'puzzleSnug' },
  { path: '/parking', id: 'parking', label: 'parking' },
  { path: '/mystery-sign', id: 'mystery_sign', label: 'mysterySign' },
  { path: '/color-link-duel', id: 'color_link_duel', label: 'colorLinkDuel' },
  { path: '/star-battle', id: 'starbattle', label: 'starbattle' },
  { path: '/nurikabe', id: 'nurikabe', label: 'nurikabe' },
  { path: '/hitori', id: 'hitori', label: 'hitori' },
  { path: '/kenken', id: 'kenken', label: 'kenken' },
  { path: '/light-up', id: 'lightup', label: 'lightup' },
  { path: '/kakuro', id: 'kakuro', label: 'kakuro' },
  { path: '/hex-slitherlink', id: 'hexslither', label: 'hexslither' },
  { path: '/masyu', id: 'masyu', label: 'masyu' },
  { path: '/nonogram', id: 'nonogram', label: 'nonogram' },
  { path: '/play', id: 'sudoku', label: 'sudoku' },
];
const CATEGORIES = ['bug', 'rule', 'display', 'online', 'other'] as const;
/** `flag`: an appeal from a result the anti-cheat checks did not count (opened from FlagNotice, never offered in the list otherwise). */
export type BugCategory = (typeof CATEGORIES)[number] | 'flag';
// Web3Forms relays the report to the address the key was created for (contact@puzzlthink.com).
const WEB3FORMS_KEY = process.env.NEXT_PUBLIC_WEB3FORMS_KEY || '';

type Status = 'idle' | 'sending' | 'sent' | 'failed' | 'limited';

/** The game a report is about: its bug-report id and its name as shown to the player. */
export type BugReportGame = { id: string; name: string };
/**
 * Fields filled in before the dialog opens. `facts`: lines about the run (ids, time, reason) sent below the player's
 * comment; with facts the comment may be left empty.
 */
export type BugReportPrefill = { category?: BugCategory; facts?: string };

/**
 * "오류 제보" button for a game's top bar (solo games and friend rooms). Reports are stored in
 * Supabase and emailed to the site owner. The game is worked out from the current path.
 */
export default function BugReport({ dark = true }: { dark?: boolean }) {
  const pathname = usePathname();
  const game = GAMES.find((g) => pathname === g.path || pathname.startsWith(`${g.path}/`));
  return game ? <BugReportButton game={game} dark={dark} key={game.id} /> : null;
}

function BugReportButton({ game, dark }: { game: (typeof GAMES)[number]; dark: boolean }) {
  const t = useTranslations('BugReport');
  const tc = useTranslations('Common');
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" data-focus-hide onClick={() => setOpen(true)} aria-label={t('button')} title={t('button')}
        className={dark
          ? 'inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-2 text-xs font-extrabold text-white/80 transition hover:bg-white/10'
          : 'inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/70 px-3 py-2 text-xs font-extrabold text-black/70 transition hover:bg-white'}>
        <Bug size={14} /><span className="hidden sm:inline">{t('button')}</span>
      </button>
      <BugReportDialog open={open} game={{ id: game.id, name: tc(game.label) }} onClose={() => setOpen(false)} />
    </>
  );
}

/**
 * The report form, as a dialog. Stays mounted while closed so a half-written report survives closing it; after a
 * report is sent, closing it resets the form. `onSent` runs once the report is stored or mailed.
 */
export function BugReportDialog({ open, game, prefill, onClose, onSent }: {
  open: boolean; game: BugReportGame; prefill?: BugReportPrefill; onClose: () => void; onSent?: () => void;
}) {
  const t = useTranslations('BugReport');
  const locale = useLocale();
  const { user, nickname } = useAuth();
  const initial: BugCategory = prefill?.category ?? 'bug';
  const facts = prefill?.facts?.trim() || '';
  const appeal = initial === 'flag';
  const [category, setCategory] = useState<BugCategory>(initial);
  const [message, setMessage] = useState('');
  const [trap, setTrap] = useState(''); // honeypot: bots fill every field
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const gameName = game.name;

  const close = () => { onClose(); if (status === 'sent') { setStatus('idle'); setMessage(''); setCategory(initial); } };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // With the run's facts attached the comment is optional; otherwise it needs a few words.
    if (!facts && message.trim().length < 5) { setError(t('tooShort')); return; }
    setError('');
    if (trap) { setStatus('sent'); return; }
    setStatus('sending');
    const page = window.location.href;
    const ua = navigator.userAgent;
    const screen = `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio || 1}`;
    // Reports are for signed-in members: the nickname and the account email go with it (the form says so).
    if (!user) return;
    const account = { nickname: nickname?.trim() || '', email: user.email || '' };
    const contact = account.email;
    const body = [message.trim(), facts && `---\n${facts}`].filter(Boolean).join('\n\n');

    // Stored first: over the per-member limit (rate_limited) nothing is sent, not even the mail copy.
    const stored = await (getSupabase()?.rpc('submit_bug_report', {
      p_game: game.id, p_category: category, p_message: body, p_contact_email: contact || null,
      p_page_url: page, p_user_agent: ua, p_screen: screen, p_locale: locale,
    }).then(({ data, error: e2 }) => (e2?.message?.includes('rate_limited') ? 'limited' : !e2 && data === true), () => false) ?? Promise.resolve(false));
    if (stored === 'limited') { setStatus('limited'); return; }

    const mailed = WEB3FORMS_KEY
      ? fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: category === 'flag' ? `[PUZZLTHINK 기록 미인정 이의] ${gameName}` : `[PUZZLTHINK 오류 제보] ${gameName} · ${t(`cat_${category}`)}`,
          from_name: 'PUZZLTHINK 오류 제보',
          ...(contact ? { email: contact } : {}),
          게임: `${gameName} (${game.id})`,
          분류: t(`cat_${category}`),
          내용: message.trim() || '(없음)',
          ...(facts ? { '기록 정보': facts } : {}),
          페이지: page,
          브라우저: ua,
          화면: screen,
          언어: locale,
          닉네임: account.nickname || '(없음)',
          '계정 이메일': account.email || '(없음)',
          로그인: `로그인 사용자 (${user.id})`,
        }),
      }).then((r) => r.json()).then((r) => Boolean(r?.success), () => false)
      : Promise.resolve(false);

    const ok2 = await mailed;
    setStatus(stored || ok2 ? 'sent' : 'failed');
    if (stored || ok2) onSent?.();
  };

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="bug-report-title" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-[22px] border border-black/10 bg-[#f9f7f1] p-5 text-[#17201e] shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="bug-report-title" className="flex items-center gap-2 text-lg font-black"><Bug size={18} className="text-[#ff6b4a]" />{t('title')}</h2>
            <p className="mt-1 break-keep text-xs text-black/55">{t(appeal ? 'flagDesc' : 'desc', { game: gameName })}</p>
          </div>
          <button type="button" onClick={close} aria-label={t('close')} className="text-black/40 hover:text-black"><X size={18} /></button>
        </div>

        {!user ? (
          <div className="mt-5 space-y-3">
            <p className="break-keep text-sm font-bold leading-6 text-black/70">{t('signInFirst')}</p>
            <AuthButton full source="other" />
          </div>
        ) : status === 'sent' ? (
          <div className="mt-6 flex flex-col items-center gap-3 py-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#12a594] text-white"><Check size={22} /></span>
            <p className="break-keep text-sm font-bold" data-testid="bug-report-sent">{t(category === 'flag' ? 'sentFlag' : 'sent')}</p>
            <button type="button" onClick={close} className="mt-2 rounded-full bg-[#17201e] px-5 py-2.5 text-xs font-bold text-white">{t('close')}</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            {appeal ? (
              <p className="flex items-center gap-2 rounded-xl border border-[#17201e] bg-white px-3 py-2 text-xs font-bold">
                <input type="radio" checked readOnly className="accent-[#17201e]" aria-hidden />{t('cat_flag')}
              </p>
            ) : <fieldset>
              <legend className="text-xs font-bold text-black/60">{t('category')}</legend>
              <div className="mt-2 grid gap-1.5">
                {CATEGORIES.map((c) => (
                  <label key={c} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${category === c ? 'border-[#17201e] bg-white' : 'border-black/10 text-black/60 hover:bg-white/60'}`}>
                    <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="accent-[#17201e]" />
                    {t(`cat_${c}`)}
                  </label>
                ))}
              </div>
            </fieldset>}
            <label className="block">
              <span className="text-xs font-bold text-black/60">{t('message')}</span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={facts ? 3000 : 4000} rows={facts ? 3 : 4} required={!facts} placeholder={t(facts ? 'flagPlaceholder' : 'messagePlaceholder')}
                className="mt-2 w-full resize-y rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#17201e]" />
            </label>
            {facts && (
              <div>
                <p className="text-xs font-bold text-black/60">{t('factsLabel')}</p>
                <pre className="mt-2 whitespace-pre-wrap break-all rounded-xl border border-black/10 bg-[#efece3] px-3 py-2.5 font-mono text-[11px] leading-5 text-black/65" data-testid="bug-report-facts">{facts}</pre>
              </div>
            )}
            <p className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-xs font-bold leading-5 text-black/70">
              {t('withAccount')}
              <span className="block break-all text-[11px] font-normal text-black/45">{[nickname?.trim(), user?.email].filter(Boolean).join(' · ')}</span>
              <span className="block text-[11px] font-normal text-black/45">{t('withAccountHint')}</span>
            </p>
            <input type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} className="hidden" aria-hidden />
            <p className="text-[11px] text-black/40">{t('attached')}</p>
            {(error || status === 'failed' || status === 'limited') && <p className="rounded-xl bg-[#fff0eb] px-3 py-2 text-xs font-bold text-[#c2410c]">{error || t(status === 'limited' ? 'limited' : 'failed')}</p>}
            <button type="submit" disabled={status === 'sending'} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#17201e] py-3 text-sm font-black text-white disabled:opacity-60">
              {status === 'sending' ? <><Loader2 size={15} className="animate-spin" />{t('sending')}</> : t('send')}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
