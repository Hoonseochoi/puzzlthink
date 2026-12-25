"use client";

import { type ReactNode, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';
import { useMatchText } from '@/components/records/matchText';
import { ReplayControls, ReplayHeader } from '@/components/ui/ReplayBar';
import { CHIP, SHELL, STAGE, accentVars, fog } from '@/components/ui/gameUi';
import { useReplayPlayer } from '@/hooks/useReplayFrames';
import { type MatchReplay, matchGame } from '@/lib/matchRecords';

const BACK = '/records#matches';
const TONE = { win: '#46d38b', loss: '#ff7a7a', draw: '#ffc65c' } as const;

/** The two sides' names on a replay: never a nickname, only 나 and AI or 상대. */
export function useSides(match: MatchReplay) {
  const t = useTranslations('Replay');
  const rival = t(match.kind === 'ai' ? 'aiName' : 'rival');
  /** Names by seat, with me on seat `me`. */
  return { you: t('you'), rival, seats: (me: 0 | 1): [string, string] => (me === 0 ? [t('you'), rival] : [rival, t('you')]) };
}

/** One game stepped through: header, the game's own board (children), step controls, whose turn and the final result. */
export default function ReplayShell({ match, total, caption, turn, ending, look, stepMs, children, extra }: {
  match: MatchReplay; total: number;
  /** What the step `at` (1…total) did. */
  caption: (at: number) => string;
  /** Who moves next in the position after step `at`; null when nobody does. */
  turn: (at: number) => string | null;
  /** How it ended (resign, timeout …), when the board does not say. */
  ending?: string | null;
  look: { accent: string; ink?: string; fog?: string; image?: string };
  stepMs?: number;
  children: (at: number) => ReactNode;
  extra?: (at: number) => ReactNode;
}) {
  const t = useTranslations('Replay'), tc = useTranslations('Common');
  const locale = useLocale(), router = useRouter();
  const text = useMatchText();
  const player = useReplayPlayer(total, true, stepMs);
  const { at, go } = player;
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
        <Link href={BACK} className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-white/60 hover:text-white"><ArrowLeft size={14} />{t('back')}</Link>
        <div className="mb-3 mt-2 flex flex-wrap items-center gap-2">
          <h1 className="mr-1 text-xl font-black tracking-tight text-[#eef1f7]">{text.gameName(match.game)} {tc('replayTitle')}</h1>
          <span className={CHIP}>{text.kindName(match.kind, level)}</span>
          <span className={CHIP} style={{ color: TONE[match.result], borderColor: `${TONE[match.result]}66` }}>{t(`result_${match.result}`)}</span>
          <span className={CHIP}><time dateTime={match.at}>{new Date(match.at).toLocaleString(locale === 'en' ? 'en-US' : 'ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></span>
        </div>
        <section className={STAGE}>
          <ReplayHeader player={player} caption={at === 0 ? tc('replayStart') : caption(at)} onClose={() => router.push(BACK)} />
          <p className="mb-3 text-center text-sm font-extrabold" data-testid="replay-turn" aria-live="polite">
            {over ? <span style={{ color: TONE[match.result] }}>{t('over')} · {t(`result_${match.result}`)}{why && ` (${why})`}</span> : <span className="text-white/70">{next ? t('turn', { who: next }) : ' '}</span>}
          </p>
          <div data-testid="replay-board">{children(at)}</div>
          {extra?.(at)}
          <ReplayControls player={player} />
          <p className="mt-3 hidden text-center text-[11px] text-white/35 sm:block">{t('keys')}</p>
        </section>
        {info && <div className="mt-4 text-center"><Link href={info.href} className="text-xs font-bold text-white/55 underline-offset-4 hover:text-white hover:underline">{t('again')}</Link></div>}
      </main>
    </div>
  );
}
