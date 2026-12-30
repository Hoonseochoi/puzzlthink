"use client";

// One cell of 지역대전 on a board of the war's own pool: 라이트업, 노노그램, 퍼즐 스너그, 컬러 잇기 or 육각 슬리더링크
// (20280101003700_rw_newyear.sql). The page has the puzzle and never the answer: the server replays the moves
// (rw_board_finish), times the run on its own clock and decides the cell. Leaving the board for 5 s or more ends the
// run, not counted (rw_board_away), as on every other cell; the board is covered while the player is away.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Check, Clock3, Crown, Flag, Loader2, RefreshCw, RotateCcw, Swords, TriangleAlert, X } from 'lucide-react';
import { formatClock } from '@/lib/slitherlink';
import { watchToken } from '@/lib/keepaliveRpc';
import { type BoardAnswer, type BoardGame, type BoardRun, GAME_KEY, THRONE, boardAway, boardFinish, boardGiveUp, boardSave, cellLabel, gapText, sizeText, teamName, teamOf, regionWon } from '@/lib/regionWar';
import { useInputNote } from '@/lib/regionInput';
import { type Letter, type Step as SnugStep, cellsOf } from '@/lib/snug';
import { useFocusPlay } from '@/components/focus/focusStore';
import { setGameBackGuard } from '@/components/ui/GameBackLink';
import { checkNewIcons } from '@/components/IconUnlock';
import FlagNotice from '@/components/FlagNotice';
import ResultAd from '@/components/ResultAd';
import { GAMES, type GameId as CatalogId } from '@/lib/gameCatalog';
import ReadCard from '@/components/ReadCard';
import { BTN, BTN_ACCENT, KICKER } from '@/components/ui/gameUi';
import SnugPlay, { type SnugCtl } from '@/components/puzzleSnug/SnugPlay';
import { LOOK } from '@/components/puzzleSnug/SnugArt';
import { snugSoundOn } from '@/components/puzzleSnug/snugSound';
import RegionLogicBoard, { type BoardStep } from './RegionLogicBoard';
import RegionHowTo, { HardChip } from './RegionHowTo';
import { GameMark } from './GameMark';

const SAVE_EVERY = 8000; // the server takes a page without a save for 25 s as gone
type Phase = 'play' | 'sending' | 'done';

/** The catalogue's id of a region board's game (its guide and columns). */
const CATALOG_ID: Record<BoardGame, CatalogId> = { lightup: 'lightup', nonogram: 'nonogram', snug: 'puzzleSnug', colorlink: 'colorlink', hexslither: 'hexslither' };

export default function BoardRegionPlay({ run, onExit }: { run: BoardRun; onExit: () => void }) {
  const t = useTranslations('RegionWar');
  const ts = useTranslations('PuzzleSnug');
  const locale = useLocale();
  const [phase, setPhase] = useState<Phase>('play');
  const phaseRef = useRef<Phase>('play');
  const go = (p: Phase) => { phaseRef.current = p; setPhase(p); };
  const [answer, setAnswer] = useState<BoardAnswer | null>(null);
  // the clock starts at the server's elapsed time, and never before the last saved move (moves can't go back in time)
  const [startedAt] = useState(() => {
    const last = run.steps[run.steps.length - 1];
    return performance.now() - Math.max(run.elapsed, last ? last[last.length - 1] : 0);
  });
  const [now, setNow] = useState(startedAt);
  const [away, setAway] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [leaveTo, setLeaveTo] = useState<(() => void) | null>(null);
  const [failed, setFailed] = useState<{ clock: number } | null>(null); // the finished board did not reach the server
  const stepsRef = useRef<number[][]>(run.steps);
  const savedLen = useRef(run.steps.length);
  const awayRef = useRef(false);
  const leaveSent = useRef<Promise<unknown> | null>(null);
  const leavingRef = useRef(false);
  const snug = useRef<SnugCtl>(null);
  const over = phase === 'done';
  useFocusPlay(!over, false);
  const box = useRef<HTMLDivElement>(null);
  const sendNote = useInputNote(run.run, box, !over);

  useEffect(() => { if (phase !== 'play') return; const id = window.setInterval(() => setNow(performance.now()), 250); return () => window.clearInterval(id); }, [phase]);

  const ended = useCallback((a: BoardAnswer) => {
    phaseRef.current = 'done'; setPhase('done'); setAnswer(a); setAway(false); setFailed(null);
    if (a.region && (a.region.result === 'claim' || a.region.result === 'capture')) checkNewIcons(1800);
  }, []);

  const send = useCallback(async (clock: number) => {
    phaseRef.current = 'sending'; setPhase('sending'); setFailed(null);
    await Promise.resolve(leaveSent.current);
    for (let i = 0; i < 4; i++) {
      const { data } = await boardFinish(run.run, stepsRef.current, Math.round(clock));
      if (data?.over) { if (data.ended === 'clear') sendNote(); ended(data); return; }
      if (data) break; // the server could not follow the moves: the run is still open
      await new Promise((r) => window.setTimeout(r, 700 * (i + 1)));
    }
    setFailed({ clock });
  }, [run.run, ended, sendNote]);

  // The moves go to the server every few seconds: a reload within 5 s carries on from them.
  useEffect(() => {
    if (over) return;
    const id = window.setInterval(() => {
      if (awayRef.current || document.hidden) return;
      const n = stepsRef.current.length;
      void boardSave(run.run, stepsRef.current).then(({ data }) => {
        if (data) savedLen.current = n;
        // the run is over on the server (ended elsewhere, or three hours passed): show how
        else if (data === false && phaseRef.current === 'play') void boardAway(run.run, true).then((r) => { if (r.data?.over) ended(r.data); });
      });
    }, SAVE_EVERY);
    return () => window.clearInterval(id);
  }, [over, run.run, ended]);

  // Keep a phone's screen on while playing: a screen that locks itself would count as a leave.
  useEffect(() => {
    if (over) return;
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    if (!wl) return;
    let lock: { release: () => Promise<void> } | null = null, gone = false;
    const take = () => { if (!document.hidden) wl.request('screen').then((l) => { if (gone) l.release().catch(() => {}); else lock = l; }, () => {}); };
    const onVisible = () => { if (!document.hidden) take(); };
    take();
    document.addEventListener('visibilitychange', onVisible);
    return () => { gone = true; document.removeEventListener('visibilitychange', onVisible); lock?.release().catch(() => {}); };
  }, [over]);

  // Leaving the board is reported at once (keepalive as the page hides); the return asks the server whether the run is over.
  useEffect(() => {
    watchToken();
    const leave = () => {
      if (phaseRef.current !== 'play' || awayRef.current) return;
      awayRef.current = true; setAway(true);
      leaveSent.current = boardAway(run.run, false, stepsRef.current);
    };
    const back = () => {
      if (!awayRef.current || document.hidden) return;
      awayRef.current = false; setAway(false);
      if (phaseRef.current !== 'play') return;
      const sent = Promise.resolve(leaveSent.current).then(() => boardAway(run.run, true)).then(({ data }) => { if (data?.over) ended(data); });
      leaveSent.current = sent;
    };
    if (awayRef.current && !document.hidden) back();
    const onVisibility = () => { if (document.hidden) leave(); else if (document.hasFocus()) back(); };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', leave);
    window.addEventListener('blur', leave);
    window.addEventListener('focus', back);
    window.addEventListener('pointerdown', back);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', leave);
      window.removeEventListener('blur', leave); window.removeEventListener('focus', back); window.removeEventListener('pointerdown', back);
    };
  }, [run.run, ended]);

  // 뒤로가기 while playing: confirm first (leaving ends the run, and the board can't be tried again)
  useEffect(() => {
    if (over) return;
    setGameBackGuard((exit) => setLeaveTo(() => exit));
    const mark = () => ({ ...((window.history.state as object | null) ?? {}), rwGuard: run.run });
    window.history.pushState(mark(), '');
    const onPop = () => {
      if (phaseRef.current === 'done') return;
      window.history.pushState(mark(), '');
      setLeaveTo(() => () => { window.history.back(); onExit(); });
    };
    window.addEventListener('popstate', onPop);
    return () => {
      setGameBackGuard(null);
      window.removeEventListener('popstate', onPop);
      if (!leavingRef.current && (window.history.state as { rwGuard?: string } | null)?.rwGuard === run.run) window.history.back();
    };
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps -- run and onExit are fixed for this board

  const giveUp = async () => {
    if (!confirm) { setConfirm(true); window.setTimeout(() => setConfirm(false), 2500); return; }
    setConfirm(false);
    const { data } = await boardGiveUp(run.run);
    if (data?.over) ended(data);
  };
  const leaveNow = async (exit: () => void) => {
    leavingRef.current = true;
    setLeaveTo(null); go('done');
    await boardGiveUp(run.run);
    exit();
  };

  const labels = useMemo(() => ({ tray: ts('trayLabel'), board: ts('boardLabel'), piece: (p: Letter) => ts('pieceLabel', { name: locale === 'en' ? LOOK[p].en : LOOK[p].ko, n: cellsOf(p, 0).length }) }), [ts, locale]);
  const elapsed = over ? answer?.ms ?? 0 : Math.max(0, now - startedAt);
  const target = run.target_ms;
  const owner = teamOf(run.owner);
  const behind = target !== null && elapsed > target;
  const r = answer?.region ?? null;
  const readPath = GAMES.find((g) => g.id === CATALOG_ID[run.game])?.href;

  return (
    <div ref={box} data-testid="rw-board-play" data-game={run.game}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={KICKER}>{t(run.retry ? 'playKickerRetake' : 'playKicker', { cell: cellLabel(run.idx), size: sizeText(run) })}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-black"><GameMark game={run.game} size={17} />{t(GAME_KEY[run.game])}{run.hard && <HardChip />}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-white/65">
            <span className="flex items-center gap-1"><Clock3 size={13} />{formatClock(elapsed)}</span>
            {target !== null
              ? <span className={`flex items-center gap-1 font-black ${behind ? 'text-[#ff8f8f]' : 'text-(--accent)'}`}><Swords size={13} />{t('playTarget', { time: formatClock(target), team: owner ? teamName(owner.id, locale) : '' })}</span>
              : <span className="font-bold text-[#7ee2ae]">{t('playEmpty')}</span>}
          </p>
        </div>
        {!over && <RegionHowTo game={run.game} running />}
      </div>
      {!over && <p className="mb-2 flex items-start gap-1.5 break-keep rounded-md bg-[#ffb35c]/10 px-2.5 py-2 text-[11.5px] font-bold leading-4 text-[#ffd29a] ring-1 ring-[#ffb35c]/35" data-testid="rw-leave-rule"><TriangleAlert size={13} className="mt-px shrink-0" />{t('playRule')}</p>}

      <div className="relative">
        {run.game === 'snug'
          ? <SnugPlay board={run.puzzle.board ?? ''} pieces={run.puzzle.pieces ?? ''} clock={startedAt} sound={snugSoundOn()} locked={phase !== 'play' || away} gid="rws" ctl={snug} labels={labels}
              initialSteps={run.steps as unknown as SnugStep[]} onSteps={(s) => { stepsRef.current = s as unknown as number[][]; }}
              onSolved={(s) => { stepsRef.current = s as unknown as number[][]; void send(performance.now() - startedAt); }} />
          : <RegionLogicBoard run={run} startedAt={startedAt} locked={phase !== 'play' || away} initialSteps={run.steps as BoardStep[]}
              onSteps={(s) => { stepsRef.current = s; }} onSolved={(s, clock) => { stepsRef.current = s; void send(clock); }} />}
        {away && !over && <div className="absolute inset-0 z-20 grid place-items-center rounded-[14px] bg-[#0d0b1f] px-6 text-center" data-testid="rw-away-cover"><p className="break-keep text-sm font-black text-[#ffd29a]">{t('awayCover')}</p></div>}
        {phase === 'sending' && !failed && <p className="pointer-events-none absolute inset-x-0 top-3 z-10 mx-auto flex w-fit items-center gap-2 rounded-full bg-black/75 px-4 py-2 text-[12.5px] font-bold text-white"><Loader2 size={14} className="animate-spin" />{t('checking')}</p>}
      </div>

      {failed && (
        <div className="mt-3 rounded-[12px] border border-[#ff8f8f]/35 bg-[#e5484d]/10 p-3 text-center" role="alert">
          <p className="break-keep text-xs font-bold text-white/80">{t('sendFailed')}</p>
          <button type="button" onClick={() => void send(failed.clock)} className={`${BTN_ACCENT} mx-auto mt-2 px-4 py-2 text-xs`}><RefreshCw size={13} />{t('sendAgain')}</button>
        </div>
      )}
      {!over ? (
        <div className={`mt-1.5 grid gap-1.5 ${run.game === 'snug' ? 'grid-cols-2' : ''}`}>
          {run.game === 'snug' && <button type="button" disabled={phase !== 'play'} onClick={() => snug.current?.clear()} className={`${BTN} w-full py-2.5`}><RotateCcw size={14} />{ts('clearBoard')}</button>}
          <button type="button" disabled={phase === 'sending' && !failed} onClick={giveUp} className={`w-full py-2.5 ${confirm ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : BTN}`}>{confirm ? t('giveUpConfirm') : <><Flag size={14} />{t('giveUp')}</>}</button>
        </div>
      ) : (
        <div className="mt-4 rounded-[12px] border border-white/10 bg-black/30 p-4 text-center" data-testid="rw-board-result">
          {answer?.left
            ? <FlagNotice game={run.game} name={t(GAME_KEY[run.game])} reason="away" reasonText={t('leftReason')} className="mt-1"
                facts={{ mode: 'region', run: run.run, board: `${run.game} ${run.season}-${run.idx}`, size: sizeText(run), ms: answer.ms ?? 0, cell: run.idx, flag: 'left_board' }} />
            : answer?.ended === 'giveup' ? <><p className="text-lg font-black">{t('gaveUpTitle')}</p><p className="mt-1 break-keep text-xs text-white/50">{t('gaveUpDesc')}</p></>
            : result()}
          {/* the result's ad in 지도로's place, the button under it (owner, 12/20) */}
          <ResultAd placement="puzzle" className="mt-1" />
          <button type="button" onClick={onExit} className={`${BTN_ACCENT} w-full py-3 text-sm`}><ArrowLeft size={15} />{t('backToMap')}</button>
          {readPath && answer && !answer.left && !regionWon(r) && <ReadCard path={readPath} moment="region" skin="quiet" className="mt-3" />}
        </div>
      )}

      {leaveTo && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-5" role="dialog" aria-modal="true" aria-labelledby="rw-board-leave-title">
          <div className="w-full max-w-[340px] rounded-2xl border border-white/10 bg-[#17142b] p-5 text-white shadow-2xl">
            <p id="rw-board-leave-title" className="break-keep text-base font-black">{t('leaveTitle')}</p>
            <p className="mt-1.5 break-keep text-xs text-white/60">{t('leaveDesc')}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => leaveNow(leaveTo)} className={`${BTN} py-2.5 text-sm`}>{t('leaveGo')}</button>
              <button type="button" autoFocus onClick={() => setLeaveTo(null)} className={`${BTN_ACCENT} py-2.5 text-sm`}>{t('leaveStay')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  function result() {
    if (!answer) return <p className="text-sm font-bold text-white/70">{t('loading')}</p>;
    const won = regionWon(r);
    const team = r?.team ? teamName(r.team, locale) : '';
    const ms = answer.ms ?? 0;
    const timed = r?.result === 'too_slow' || r?.result === 'slower_own' || r?.result === 'season_over';
    return <>
      <p className="flex items-center justify-center gap-2 text-2xl font-black">{won ? <Check size={24} className="text-[#7ee2ae]" /> : <X size={24} className="text-[#ff8f8f]" />}{formatClock(ms)}</p>
      {r?.result === 'claim' && <p className="mt-2 flex items-center justify-center gap-1.5 text-base font-black text-[#ffcf3f]"><Crown size={17} />{t('resClaim', { cell: cellLabel(r.idx), team })}</p>}
      {r?.result === 'capture' && <p className="mt-2 break-keep text-base font-black text-[#ffcf3f]">{t('resCapture', { cell: cellLabel(r.idx), team, prev: teamName(r.prev_team, locale), gap: gapText(Math.max(0, (r.prev_ms ?? ms) - ms), locale) })}</p>}
      {r?.result === 'defend' && <p className="mt-2 break-keep text-base font-black text-[#7ee2ae]">{t('resDefend', { cell: cellLabel(r.idx), time: formatClock(r.prev_ms ?? 0) })}</p>}
      {r?.result === 'too_slow' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resTooSlow', { time: formatClock(r.prev_ms ?? 0), gap: gapText(ms - (r.prev_ms ?? 0), locale) })}</p>}
      {r?.result === 'slower_own' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resSlowerOwn', { time: formatClock(r.prev_ms ?? 0) })}</p>}
      {r?.result === 'season_over' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resSeasonOver')}</p>}
      {!won && !timed && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resNotCounted')}</p>}
      {won && run.score > 1 && <p className="mt-2 text-xs font-black text-[#ffcf3f]">{r?.idx === THRONE ? t('resThrone') : t('resPoints', { n: run.score })}</p>}
    </>;
  }
}
