"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { BookOpen, RotateCcw, Trophy, X } from 'lucide-react';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import { THREE_STORY_OMOK_ROOM } from '@/hooks/useThreeStoryOmokRoom';
import { useLocalRoom } from '@/hooks/useRealtimeRoom';
import { useEndReveal } from '@/hooks/useEndReveal';
import { type TsoLevel } from '@/lib/threeStoryOmokAi';
import { createTsoRoom, tsoHellTurn } from '@/lib/threeStoryOmokRoom';
import { requestTsoHell } from '@/lib/threeStoryOmokHellClient';
import { setRoomPlaying } from '@/lib/roomChat';
import LanguageSwitcher from '../LanguageSwitcher';
import GameHeader from '../ui/GameHeader';
import { EndRevealBanner } from '../ui/EndReveal';
import { roomPlayers } from '@/components/ui/PlayerStrip';
import { BTN, BTN_ACCENT, MODAL, MODAL_BACKDROP, MODAL_CLOSE, PANEL_TITLE, SHELL } from '../ui/gameUi';
import { TSO_ACCENT, TSO_ROOT_STYLE, type TsoCopy, tsoCopy } from './copy';
import TsoTable from './TsoTable';
import TsoResult, { matchHeadline, useTsoReport } from './TsoResult';
import { StoneIcon } from './TsoStones';
import PlayAreaAd from '@/components/PlayAreaAd';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';

function readLevel(): TsoLevel {
  if (typeof window === 'undefined') return 'normal';
  const v = new URLSearchParams(window.location.search).get('difficulty');
  return v === 'easy' || v === 'hard' || v === 'hell' ? v : 'normal';
}

/** 3층 오목 against the AI, all in this browser. */
export default function ThreeStoryOmokGame() {
  const locale = useLocale();
  const t = tsoCopy(locale);
  // 퍼즐의 탑 floor: the floor's level instead of the link's; no again, and input stops once the floor is over.
  const tower = useTowerPlay();
  const [level] = useState<TsoLevel>(() => (tower ? (['easy', 'normal', 'hard', 'hell'] as const).find((l) => l === tower.level) ?? 'normal' : readLevel()));
  const create = useCallback(() => createTsoRoom({ id: 'me', name: t.you, at: 0 }, { solo: true, level }), [t.you, level]);
  const { state, dispatch, reset } = useLocalRoom(THREE_STORY_OMOK_ROOM, create);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [closedKey, setClosedKey] = useState<string | null>(null);
  const finished = state?.phase === 'finished';
  const resultKey = state && finished ? `tso-${state.match.gid}` : null;
  const reveal = useEndReveal(resultKey);
  useTsoReport(state, 0, 'ai');
  // The tower's report, once per match (the match is the floor). Rounds won go in `detail`: the floor is won by the match.
  const towerReported = useRef(false);
  useEffect(() => {
    if (!tower || towerReported.current || !state || state.phase !== 'finished' || state.match.phase !== 'finished') return;
    towerReported.current = true;
    const m = state.match;
    tower.report({ result: m.winner === null ? 'draw' : m.winner === 0 ? 'win' : 'loss', detail: { level, wins: m.wins[0], losses: m.wins[1], rounds: m.rounds.length, endings: m.rounds.map((r) => r.ending) } });
  }, [tower, state, level]);
  const act = useCallback((a: Parameters<typeof dispatch>[0]) => { if (!tower?.over) dispatch(a); }, [tower?.over, dispatch]);
  useEffect(() => { setRoomPlaying(true); return () => setRoomPlaying(false); }, []);
  // 매우 어려움 thinks in a Web Worker: ask once per turn, and answer no sooner than the usual pause.
  const hellKey = state && tsoHellTurn(state) ? `${state.match.gid}-${state.match.rounds.length}-${state.match.round.ply}` : null;
  useEffect(() => {
    if (!hellKey || !state) return;
    let cancelled = false;
    const { match, holdUntil } = state;
    void requestTsoHell(match.round).then(async (a) => {
      await new Promise((resolve) => { window.setTimeout(resolve, Math.max(0, holdUntil - Date.now())); });
      if (!cancelled && a) dispatch({ t: 'hell', a, gid: match.gid, ply: match.round.ply });
    });
    return () => { cancelled = true; };
    // Keyed by the turn; the state of that turn does not change until it is answered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hellKey, dispatch]);
  const again = () => { setClosedKey(null); reset(); };

  return (
    <div className={SHELL} style={TSO_ROOT_STYLE}>
      <GameHeader players={roomPlayers(state, true)} me={0} backHref="/three-story-omok" backLabel={t.back} title={t.title} titleClass="font-black !text-[15px] min-[400px]:!text-lg sm:!text-xl" subtitle={`AI · ${t.levelName[level]}`}>
        <button type="button" onClick={() => setRulesOpen(true)} className={BTN} aria-label={t.rules}><BookOpen size={14} /><span className="hidden sm:inline">{t.rules}</span></button>
        <GameUpdates game="three_story_omok" /><BugReport /><LanguageSwitcher compact dark />
        <button type="button" onClick={again} className={BTN_ACCENT} aria-label={t.again}><RotateCcw size={14} /><span className="hidden sm:inline">{t.again}</span></button>
      </GameHeader>
      <main className="relative z-10 px-3 py-3 sm:px-5 sm:py-5">
        {state && <TsoTable room={state} mySeat={0} onAction={act} t={t} />}
        {finished && reveal.showResult && closedKey === resultKey && (
          <div className={`mx-auto mt-3 grid max-w-[560px] gap-2 ${tower ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <button type="button" onClick={() => setClosedKey(null)} className={`${BTN} py-3`}><Trophy size={14} />{t.showResult}</button>
            {!tower && <button type="button" onClick={again} className={`${BTN_ACCENT} py-3`}><RotateCcw size={14} />{t.again}</button>}
          </div>
        )}
        <PlayAreaAd />
      </main>
      {state && finished && <EndRevealBanner show={reveal.revealing} text={matchHeadline(state, 0, t)} color={TSO_ACCENT} onSkip={reveal.skip} />}
      {state && finished && reveal.showResult && closedKey !== resultKey && <TsoResult room={state} mySeat={0} t={t} onAgain={tower ? undefined : again} onClose={() => setClosedKey(resultKey)} />}
      {rulesOpen && <TsoRules t={t} onClose={() => setRulesOpen(false)} />}
    </div>
  );
}

/** Rules at a glance, tips, how this differs from the show, and the AI levels. */
export function TsoRules({ t, onClose }: { t: TsoCopy; onClose: () => void }) {
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${MODAL} max-h-[85vh] max-w-md overflow-y-auto text-left text-white`} onClick={(event) => event.stopPropagation()} data-testid="tso-rules">
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className={PANEL_TITLE}>{t.rules}</p>
        <div className="mt-3 flex items-end justify-center gap-3"><StoneIcon seat={0} size={36} /><StoneIcon seat={1} size={40} levels={2} /><StoneIcon seat={0} size={46} levels={3} /></div>
        <ol className="mt-3 space-y-3 text-[13px] leading-relaxed text-white/75">{t.quick.map((line, i) => <li key={i} className="flex gap-3"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{line}</span></li>)}</ol>
        <p className={`${PANEL_TITLE} mt-5`}>{t.tipTitle}</p>
        <ul className="mt-2 space-y-1.5 rounded-[10px] border border-(--accent)/45 bg-(--accent)/10 px-3 py-2 text-[12.5px] font-bold leading-snug text-white">{t.tips.map((line) => <li key={line} className="break-keep">★ {line}</li>)}</ul>
        <p className={`${PANEL_TITLE} mt-5`}>{t.siteDiff}</p>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-white/60">{t.siteDiffs.map((line) => <li key={line} className="break-keep">· {line}</li>)}</ul>
        <p className="mt-4 break-keep text-[11px] leading-4 text-white/45">{t.aiNote}</p>
      </div>
    </div>
  );
}
