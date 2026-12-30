"use client";

import { type ReactNode, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Flag, Sparkles } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import SideStickyAd from '@/components/SideStickyAd';
import { useMatchText } from '@/components/records/matchText';
import { ReplayControls, ReplayHeader } from '@/components/ui/ReplayBar';
import { CHIP, SHELL, STAGE, accentVars, fog } from '@/components/ui/gameUi';
import { useReplayPlayer } from '@/hooks/useReplayFrames';
import { type MatchReplay, matchGame } from '@/lib/matchRecords';
import type { ReviewPoint } from '@/lib/replay/review/types';
import ReadCard from '@/components/ReadCard';
import { AdvicePanel, TipsPanel, useAdvice, useAdviceText } from './ReplayAdvice';

const BACK = '/records#matches';
const TONE = { win: '#46d38b', loss: '#ff7a7a', draw: '#ffc65c' } as const;

/** The two sides' names on a replay: never a nickname, only 나 and AI or 상대. */
export function useSides(match: MatchReplay) {
  const t = useTranslations('Replay');
  const rival = t(match.kind === 'ai' ? 'aiName' : 'rival');
  /** Names by seat, with me on seat `me`. */
  return { you: t('you'), rival, seats: (me: 0 | 1): [string, string] => (me === 0 ? [t('you'), rival] : [rival, t('you')]) };
}

/**
 * One game stepped through: header, the game's own board (children), step controls, whose turn and the final result;
 * under it the advice on my moves, tips from the guide, and one ad.
 * Ads (existing units only): one in-page band after the tips, whose plain text keeps it away from the last link and the
 * step buttons (150px or more:
 * measure in a browser when the order changes), and the desktop side unit. One at a time on a phone, none on the notices
 * of ReplayClient. In the Play app they follow PLAY_APP_HIDE.ads like every other unit.
 */
export default function ReplayShell({ match, total, caption, turn, ending, look, stepMs, better, children, extra }: {
  match: MatchReplay; total: number;
  /** What the step `at` (1…total) did. */
  caption: (at: number) => string;
  /** Who moves next in the position after step `at`; null when nobody does. */
  turn: (at: number) => string | null;
  /** How it ended (resign, timeout …), when the board does not say. */
  ending?: string | null;
  look: { accent: string; ink?: string; fog?: string; image?: string };
  stepMs?: number;
  /** The move the advice prefers, in words. */
  better: (p: ReviewPoint) => string;
  /** The board after step `at`; with `hint`, the move the advice prefers in this position is drawn on it. */
  children: (at: number, hint: ReviewPoint | null) => ReactNode;
  extra?: (at: number, hint: ReviewPoint | null) => ReactNode;
}) {
  const t = useTranslations('Replay'), tc = useTranslations('Common');
  const locale = useLocale(), router = useRouter();
  const text = useMatchText();
  const player = useReplayPlayer(total, true, stepMs);
  const { at } = player;
  const advice = useAdvice(match), adviceText = useAdviceText(match, ending);
  // The advice's move on the board; any step through the game puts it away.
  const [shown, setShown] = useState<ReviewPoint | null>(null);
  const go = (n: number) => { setShown(null); player.go(n); };
  const controls = { ...player, go, toggle: () => { setShown(null); player.toggle(); } };
  const hint = shown && shown.from === at ? shown : null;
  const point = advice.review?.points.find((p) => p.at === at);
  const show = (p: ReviewPoint, wanted: boolean) => {
    player.go(wanted ? p.from : p.at);
    setShown(wanted ? p : null);
    document.getElementById('replay-stage')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const info = matchGame(match.game);
  const over = at === total;
  const level = typeof match.detail.difficulty === 'string' ? match.detail.difficulty : typeof match.detail.level === 'string' ? match.detail.level : null;
  const why = text.endingName(match.detail.resign === true || match.detail.resigned === true ? 'resign' : ending);
  const next = turn(at);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowLeft') go(at - 1); else if (e.key === 'ArrowRight') go(at + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className={SHELL} style={{ ...accentVars(look.accent, look.ink), backgroundImage: look.image ?? fog(look.fog ?? '120, 110, 150') }}>
      {/* As wide as lets the board and its controls stand on one screen together. */}
      <main className="relative z-10 mx-auto w-full px-3 py-4 sm:px-4 sm:py-5" style={{ maxWidth: 'clamp(460px, calc(100svh - 320px), 760px)' }}>
        <SideStickyAd clear />
        <Link href={BACK} className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-white/60 hover:text-white"><ArrowLeft size={14} />{t('back')}</Link>
        <div className="mb-3 mt-2 flex flex-wrap items-center gap-2">
          <h1 className="mr-1 text-xl font-black tracking-tight text-[#eef1f7]">{text.gameName(match.game)} {tc('replayTitle')}</h1>
          <span className={CHIP}>{text.kindName(match.kind, level)}</span>
          <span className={CHIP} style={{ color: TONE[match.result], borderColor: `${TONE[match.result]}66` }}>{t(`result_${match.result}`)}</span>
          <span className={CHIP}><time dateTime={match.at}>{new Date(match.at).toLocaleString(locale === 'en' ? 'en-US' : 'ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></span>
        </div>
        <section id="replay-stage" className={`${STAGE} scroll-mt-20`}>
          <ReplayHeader player={controls} caption={at === 0 ? tc('replayStart') : caption(at)} onClose={() => router.push(BACK)} />
          <p className="mb-3 text-center text-sm font-extrabold" data-testid="replay-turn" aria-live="polite">
            {hint ? <span className="text-[#7fe3b0]"><Sparkles size={13} className="-mt-0.5 mr-1 inline" />{t('rvBetter')}: {better(hint)}</span> : over ? <span style={{ color: TONE[match.result] }}>{t('over')} · {t(`result_${match.result}`)}{why && ` (${why})`}</span> : <span className="text-white/70">{next ? t('turn', { who: next }) : ' '}</span>}
            {!hint && point && advice.review && <span className="ml-2 whitespace-nowrap text-(--accent)"><Flag size={12} className="-mt-0.5 mr-1 inline" />{adviceText.label(advice.review, point)}</span>}
          </p>
          <div data-testid="replay-board">{children(at, hint)}</div>
          {extra?.(at, hint)}
          <ReplayControls player={controls} />
          <p className="mt-3 hidden text-center text-[11px] text-white/35 sm:block">{t('keys')}</p>
        </section>
        <AdvicePanel match={match} ending={ending} advice={advice} better={better} active={hint} onMine={(p) => show(p, false)} onBetter={(p) => show(p, true)} />
        {/* a lost game: why people lose it (the guide itself is linked from the tips below) */}
        {info && match.result === 'loss' && <ReadCard path={info.href} moment="replay" skin="quiet" className="mt-4" />}
        {info && <div className="mt-4 text-center"><Link href={info.href} className="text-xs font-bold text-white/55 underline-offset-4 hover:text-white hover:underline">{t('again')}</Link></div>}
        <TipsPanel match={match} review={advice.review} />
        <AdBand placement="inline" tone="dark" className="pb-14 pt-10" />
      </main>
    </div>
  );
}
