"use client";

// 복기 (/replay?id=…): loads one of my games and hands it to its game's viewer. Each viewer is its own chunk, drawn with
// the game's own board component.
import { type ComponentType, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AuthButton from '@/components/AuthButton';
import Island from '@/components/Island';
import { useAuth } from '@/components/AuthProvider';
import { BTN, BTN_ACCENT, PANEL, SHELL, accentVars } from '@/components/ui/gameUi';
import { type MatchReplay, fetchMatchReplay, matchGame } from '@/lib/matchRecords';
import type { ReplayTips } from '@/lib/replay/tips';
import type { GameId } from '@/lib/stats';
import { ReplayTipsContext } from './ReplayAdvice';

export type ViewerProps = { match: MatchReplay };

const VIEWERS: Partial<Record<GameId, ComponentType<ViewerProps>>> = {
  janggi: dynamic(() => import('./games/Janggi'), { ssr: false }),
  russian_janggi: dynamic(() => import('./games/RussianJanggi'), { ssr: false }),
  wallgo: dynamic(() => import('./games/WallGo'), { ssr: false }),
  wallgo2: dynamic(() => import('./games/WallGo'), { ssr: false }),
  blind_gomoku: dynamic(() => import('./games/BlindGomoku'), { ssr: false }),
  point_omok: dynamic(() => import('./games/PointOmok'), { ssr: false }),
  flip_omok: dynamic(() => import('./games/FlipOmok'), { ssr: false }),
  three_story_omok: dynamic(() => import('./games/ThreeStoryOmok'), { ssr: false }),
  laser_janggi: dynamic(() => import('./games/LaserJanggi'), { ssr: false }),
  nine_mens_morris: dynamic(() => import('./games/Morris'), { ssr: false }),
  monorail: dynamic(() => import('./games/Monorail'), { ssr: false }),
  color_link_duel: dynamic(() => import('./games/ColorLinkDuel'), { ssr: false }),
};

type State = { for: string; match: MatchReplay | null; failed: boolean };

export default function ReplayClient({ tips }: { tips: ReplayTips }) {
  const t = useTranslations('Replay');
  const { user, ready } = useAuth();
  const [state, setState] = useState<State | null>(null);
  const uid = user?.id;

  const load = useCallback(() => {
    if (!uid) return;
    const id = new URLSearchParams(window.location.search).get('id') ?? '';
    fetchMatchReplay(id).then((match) => setState({ for: uid, match, failed: false }), () => setState({ for: uid, match: null, failed: true }));
  }, [uid]);
  useEffect(load, [load]);

  if (!ready || (user && state?.for !== uid)) return <Notice text={t('loading')} busy />;
  if (!user) return <Notice text={t('signIn')}><AuthButton source="records" /></Notice>;
  if (state?.failed) return <Notice text={t('failed')}><button type="button" onClick={load} className={BTN_ACCENT}>{t('retry')}</button></Notice>;
  if (!state?.match) return <Notice text={t('missing')} />;
  const Viewer = state.match.moves || state.match.legacy ? VIEWERS[state.match.game] : undefined;
  if (!Viewer) return <NoMoves match={state.match} />;
  // Moves that pass the checks of decode.ts and still make no real game must end in the notice, not in the error page.
  return (
    <Island key={state.match.id} name="replay" fallback={<NoMoves match={state.match} />}>
      <ReplayTipsContext.Provider value={tips}><Viewer match={state.match} /></ReplayTipsContext.Provider>
    </Island>
  );
}

/** A game that ended before moves were kept (or whose moves went when newer games came in). */
export function NoMoves({ match }: ViewerProps) {
  const t = useTranslations('Replay');
  const info = matchGame(match.game);
  return <Notice text={t('noMoves')}>{info && <Link href={info.href} className={BTN}>{t('again')}</Link>}</Notice>;
}

function Notice({ text, busy = false, children }: { text: string; busy?: boolean; children?: React.ReactNode }) {
  const t = useTranslations('Replay');
  return (
    <div className={SHELL} style={accentVars('#ffb547', '#1c1204')}>
      <div className="mx-auto max-w-md px-4 py-16">
        <Link href="/records#matches" className="inline-flex items-center gap-1.5 text-xs font-bold text-white/60 hover:text-white"><ArrowLeft size={14} />{t('back')}</Link>
        <div className={`mt-4 flex flex-col items-start gap-4 ${PANEL} !p-6`}>
          <p className="flex items-center gap-2 break-keep text-sm leading-6 text-white/75">{busy && <Loader2 size={16} className="shrink-0 animate-spin" />}{text}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
