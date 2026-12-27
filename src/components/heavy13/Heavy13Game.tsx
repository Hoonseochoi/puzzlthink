"use client";

import BugReport from '@/components/BugReport';
import PlayAreaAd from '@/components/PlayAreaAd';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import type { AiLevel } from '@/lib/heavy13';
import { createH13Room } from '@/lib/heavy13Room';
import { ranking } from '@/lib/heavy13';
import { reportGame } from '@/lib/stats';
import { H13_ROOM} from '@/hooks/useHeavy13Room';
import { useLocalRoom } from '@/hooks/useRealtimeRoom';
import LanguageSwitcher from '../LanguageSwitcher';
import GameMusic from '@/components/gameMusic';
import WallGoShards from '../WallGoShards';
import GameHeader from '../ui/GameHeader';
import { roomPlayers } from '@/components/ui/PlayerStrip';
import { BTN, BTN_ACCENT, MAIN, NOTE, PANEL, PANEL_TITLE, SHELL, STAGE, seg } from '../ui/gameUi';
import Heavy13Result from './Heavy13Result';
import Heavy13Table from './Heavy13Table';
import Heavy13Tutorial from './Heavy13Tutorial';
import { ReplayControls, ReplayHeader } from '../ui/ReplayBar';
import { useH13Replay } from './useH13Replay';
import { H_ROOT_STYLE, SHARD_TINT } from './theme';
import GameUpdates from '@/components/GameUpdates';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';

const LEVELS: AiLevel[] = ['easy', 'normal', 'hard'];
const TUTORIAL_KEY = 'puzzlthink_heavy13_tutorial_seen';

export default function Heavy13Game() {
  const t = useTranslations('Heavy13');
  // 퍼즐의 탑: a floor plays at its own AI level, without the picker, tutorial, new game or replay.
  const tower = useTowerPlay();
  const inTower = !!tower;
  const towerOver = !!tower?.over;
  const [picked, setLevel] = useState<AiLevel>('normal');
  const level: AiLevel = tower ? (LEVELS.includes(tower.level as AiLevel) ? tower.level as AiLevel : 'normal') : picked;
  const create = useCallback(() => createH13Room({ id: 'me', name: t('you'), at: 0 }, { solo: true, aiLevel: level }), [level, t]);
  const { state, dispatch, reset } = useLocalRoom(H13_ROOM, create);
  // Once the floor is over (reported or out of time) my seat takes no more actions.
  const onAction = useCallback((action: Parameters<typeof dispatch>[0]) => { if (!towerOver) dispatch(action); }, [dispatch, towerOver]);
  const [showTutorial, setShowTutorial] = useState(false);
  const mySeat = 0;
  const replay = useH13Replay(state);

  // Report a finished game once, when the room moves into "finished".
  const prevPhase = useRef<string | null>(null);
  useEffect(() => {
    const phase = state?.phase ?? null;
    if (phase === 'finished' && prevPhase.current && prevPhase.current !== 'finished' && mySeat !== null && state) {
      const rank = ranking(state.game).indexOf(0) + 1;
      reportGame(`heavy13-ai-${state.sid}`, 'heavy13', 'ai', rank === 1 ? 'win' : rank >= 6 ? 'loss' : 'draw', { rank, penalty: state.game.players[0].penalty, level: state.aiLevel });
      // 퍼즐의 탑: only 1st clears. Penalties count against you, so me/opp are negated (bigger is better):
      // me = −my penalty, opp = −the best (lowest) other penalty.
      if (tower && !tower.over) {
        const penalties = state.game.players.map((p) => p.penalty);
        tower.report({ result: rank === 1 ? 'win' : 'loss', place: rank, me: -penalties[0], opp: -Math.min(...penalties.slice(1)), detail: { penalty: penalties[0], penalties, negated: true, level: state.aiLevel } });
      }
    }
    prevPhase.current = phase;
  });
  useEffect(() => {
    if (inTower) return; // a tower floor never opens the tutorial by itself
    const timer = window.setTimeout(() => { try { if (!localStorage.getItem(TUTORIAL_KEY)) setShowTutorial(true); } catch { /* optional */ } }, 0);
    return () => window.clearTimeout(timer);
  }, [inTower]);
  const closeTutorial = () => { try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch { /* optional */ } setShowTutorial(false); };

  return (
    <div className={SHELL} style={H_ROOT_STYLE}>
      <WallGoShards tint={SHARD_TINT} />
      <GameHeader players={roomPlayers(state, true)} me={0} backHref="/" backLabel="PUZZLTHINK" title={t('title')} subtitle="HEAVY 13">
        <button onClick={() => setShowTutorial(true)} className={BTN}><BookOpen size={14} /><span className="hidden sm:inline">{t('howToPlay')}</span></button>
        <GameMusic game="heavy13" playing={state?.phase === 'playing'} /><GameUpdates game="heavy13" /><BugReport /><LanguageSwitcher compact dark />
        <button onClick={reset} className={BTN_ACCENT}><RotateCcw size={14} /><span className="hidden sm:inline">{t('newGame')}</span></button>
      </GameHeader>
      <main className={MAIN}>
        <section className={`min-w-0 ${STAGE}`}>
          {replay.frame ? <>
            <ReplayHeader player={replay.player} onClose={replay.close} />
            <Heavy13Table room={replay.frame} mySeat={null} onAction={() => {}} online={false} />
            <ReplayControls player={replay.player} onShowResult={replay.close} />
          </> : state && <Heavy13Table room={state} mySeat={0} onAction={onAction} online={false} />}
        </section>
        <PlayAreaAd grid bottom={false} />
        <aside className="flex flex-col gap-4">
          {!tower && <section className={PANEL}>
            <h2 className={PANEL_TITLE}>{t('aiLevel')}</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">{LEVELS.map((l) => <button key={l} onClick={() => setLevel(l)} className={`p-2.5 ${seg(level === l)}`}>{t(`level_${l}`)}</button>)}</div>
            <p className="mt-2 text-[10px] text-white/35">{t('levelHint')}</p>
          </section>}
          <section data-focus-hide className={NOTE}>
            <div className="mb-3 flex items-center gap-2"><Sparkles size={15} className="text-(--accent)" /><h2 className={PANEL_TITLE}>{t('quickRules')}</h2></div>
            <ol className="space-y-3 text-xs leading-relaxed text-white/65">{['quick1', 'quick2', 'quick3', 'quick4', 'quick5'].map((k, i) => <li key={k} className="flex gap-3"><span className="font-mono text-(--accent)">0{i + 1}</span><span>{t(k)}</span></li>)}</ol>
          </section>
        </aside>
      </main>
      {state?.phase === 'finished' && !replay.frame && <Heavy13Result room={state} mySeat={0} onAgain={tower ? undefined : reset} onReplay={replay.canReplay && !tower ? replay.open : undefined} />}
      {showTutorial && <Heavy13Tutorial onClose={closeTutorial} />}
    </div>
  );
}
