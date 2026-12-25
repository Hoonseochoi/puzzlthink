"use client";

// Under a replay: advice on my own moves (asked for with a button, worked out in the browser) and tips from the game's guide.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, Flag, Lightbulb, Sparkles } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { BTN, BTN_ACCENT, PANEL } from '@/components/ui/gameUi';
import { type MatchReplay, matchGame } from '@/lib/matchRecords';
import type { Review, ReviewPoint } from '@/lib/replay/review/types';
import type { ReplayTips } from '@/lib/replay/tips';

/** Tips for every game with a replay, read from the guides on the server (the page's HTML does not know the game). */
export const ReplayTipsContext = createContext<ReplayTips>({});

export type Advice = { state: 'idle' | 'busy' | 'done' | 'failed'; share: number; review: Review | null };

export function useAdvice(match: MatchReplay) {
  const [advice, setAdvice] = useState<Advice>({ state: 'idle', share: 0, review: null });
  const work = useRef<AbortController | null>(null);
  useEffect(() => () => work.current?.abort(), []);
  const ask = () => {
    work.current?.abort();
    const job = new AbortController();
    work.current = job;
    const set = (a: Advice) => { if (!job.signal.aborted) setAdvice(a); };
    set({ state: 'busy', share: 0, review: null });
    import('@/lib/replay/review/client')
      .then(({ requestReview }) => requestReview(match, (share) => set({ state: 'busy', share, review: null }), job.signal))
      .then((review) => set({ state: 'done', share: 1, review }), () => set({ state: 'failed', share: 0, review: null }));
  };
  return { ...advice, ask };
}

/** Topics with their own sentence; the rest are told by how much the move cost. */
const OWN_WORDS = new Set(['check', 'dead', 'hasty', 'three', 'detour', 'first', 'retrace', 'feel', 'narrow', 'ownBeam']);

/** Games judged by sure wins and losses alone, with no opinion on the balance. */
const FORCED_ONLY = new Set<string>(['blind_gomoku', 'flip_omok', 'monorail', 'color_link_duel']);

export function useAdviceText(match: MatchReplay, ending?: string | null) {
  const t = useTranslations('Replay');
  const label = (review: Review, p: ReviewPoint) => t(review.points[review.turning] !== p ? 'rvOther' : match.result === 'loss' ? 'rvTurning' : 'rvClosest');
  const why = (p: ReviewPoint) => t(match.game === 'point_omok' ? `rvBid_${p.kind}` : OWN_WORDS.has(p.topic) ? `rvWhy_${p.topic}` : `rvKind_${p.kind}`);
  const summary = (review: Review) => {
    const top = review.points[review.turning], n = top?.at ?? 0;
    if (match.result === 'win') return t(top ? 'rvSumWinShaky' : 'rvSumWin');
    if (match.result === 'draw') return top ? t('rvSumDrawChance', { n }) : t('rvSumDraw');
    if (ending === 'timeout') return top ? t('rvSumTimeoutAt', { n }) : t('rvSumTimeout');
    return top ? t(top.kind === 'swing' ? 'rvSumSwing' : 'rvSumLoss', { n }) : t('rvSumLossNone');
  };
  return { label, why, summary };
}

export function AdvicePanel({ match, ending, advice, better, active, onMine, onBetter }: {
  match: MatchReplay; ending?: string | null; advice: ReturnType<typeof useAdvice>;
  /** The better move in words. */
  better: (p: ReviewPoint) => string;
  /** The point whose better move is on the board now. */
  active: ReviewPoint | null;
  onMine: (p: ReviewPoint) => void; onBetter: (p: ReviewPoint) => void;
}) {
  const t = useTranslations('Replay');
  const text = useAdviceText(match, ending);
  const { state, share, review, ask } = advice;
  return (
    <section className={`mt-4 ${PANEL}`} aria-labelledby="advice-title" data-testid="advice">
      <h2 id="advice-title" className="flex items-center gap-2 text-sm font-black text-[#eef1f7]"><Sparkles size={15} className="text-(--accent)" />{t('rvTitle')}</h2>
      {(state === 'idle' || state === 'failed') && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 flex-1 basis-56 break-keep text-[13px] leading-6 text-white/65" role={state === 'failed' ? 'alert' : undefined}>{t(state === 'failed' ? 'rvFailed' : 'rvIntro')}</p>
          <button type="button" onClick={ask} className={BTN_ACCENT}>{t(state === 'failed' ? 'retry' : 'rvAsk')}</button>
        </div>
      )}
      {state === 'busy' && (
        <div className="mt-3" role="status">
          <p className="text-[13px] text-white/65">{t('rvBusy')}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-(--accent) transition-[width] duration-300" style={{ width: `${Math.round(6 + share * 94)}%` }} /></div>
        </div>
      )}
      {state === 'done' && !review && <p className="mt-2 break-keep text-[13px] leading-6 text-white/65">{t('rvNothing')}</p>}
      {state === 'done' && review && (
        <>
          <ol className="mt-3 space-y-2.5">
            {review.points.map((p) => {
              const turning = review.points[review.turning] === p;
              return (
                <li key={p.at} data-testid="advice-point" className={`rounded-[10px] border px-3 py-2.5 ${turning ? 'border-(--accent)/45 bg-(--accent)/[0.07]' : 'border-white/10 bg-white/[0.03]'}`}>
                  <p className={`flex items-center gap-1.5 text-[12px] font-black ${turning ? 'text-(--accent)' : 'text-white/70'}`}>{turning && <Flag size={12} />}{t('rvMoveNo', { n: p.at })} · {text.label(review, p)}</p>
                  <p className="mt-1 break-keep text-[13px] leading-6 text-white/75">{text.why(p)}</p>
                  <p className="mt-0.5 break-keep text-[13px] font-bold leading-6 text-[#7fe3b0]">{t('rvBetter')}: {better(p)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => onMine(p)} className={BTN}>{t('rvShowMine')}</button>
                    <button type="button" onClick={() => onBetter(p)} aria-pressed={active === p} className={`${BTN} ${active === p ? '!border-[#46d38b] !text-[#7fe3b0]' : ''}`}>{t('rvShowBetter')}</button>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 break-keep text-[13px] font-bold leading-6 text-[#eef1f7]" data-testid="advice-summary">{text.summary(review)}</p>
          <p className="mt-1 break-keep text-[11px] leading-5 text-white/45">{review.judged < review.total ? t('rvSeenSome', { n: review.judged, total: review.total }) : t('rvSeen', { n: review.judged })} {t(match.game === 'point_omok' ? 'rvNoteBids' : FORCED_ONLY.has(match.game) ? 'rvNoteForced' : 'rvNote')}</p>
        </>
      )}
    </section>
  );
}

const TIPS_SHOWN = 3;

/** Two or three lines of the game's guide, the ones that fit the advice first, with the way to the whole guide on top. */
export function TipsPanel({ match, review }: { match: MatchReplay; review: Review | null }) {
  const t = useTranslations('Replay');
  const all = useContext(ReplayTipsContext)[match.game] ?? [];
  const info = matchGame(match.game);
  if (!all.length || !info) return null;
  const turning = review?.points[review.turning];
  const wanted = [...new Set([turning, ...(review?.points ?? [])].flatMap((p) => (p ? [p.topic] : [])))];
  const rank = (topic: string) => { const i = wanted.indexOf(topic); return i < 0 ? wanted.length : i; };
  const tips = [...all].sort((a, b) => rank(a.topic) - rank(b.topic)).slice(0, TIPS_SHOWN);
  return (
    <section className={`mt-4 ${PANEL}`} aria-labelledby="tips-title" data-testid="replay-tips">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="tips-title" className="flex items-center gap-2 text-sm font-black text-[#eef1f7]"><Lightbulb size={15} className="text-(--accent)" />{t('tipsTitle')}</h2>
        <Link href={`${info.href}/guide`} className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-(--accent) underline-offset-4 hover:underline"><BookOpen size={13} />{t('tipsGuide')}</Link>
      </div>
      <ul className="mt-3 space-y-3">
        {tips.map((tip) => (
          <li key={tip.topic} className="border-l-2 border-(--accent)/40 pl-3">
            <p className="break-keep text-[13px] font-black text-white/90">{tip.title}{wanted.includes(tip.topic) && <span className="ml-2 whitespace-nowrap rounded bg-(--accent)/15 px-1.5 py-0.5 text-[10px] font-black text-(--accent)">{t('tipsMatch')}</span>}</p>
            <p className="mt-0.5 break-keep text-[13px] leading-6 text-white/60">{tip.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
