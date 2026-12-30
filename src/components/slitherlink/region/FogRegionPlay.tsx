"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Check, Clock3, CloudFog, Crown, Flag, Pencil, Swords, TriangleAlert, X } from 'lucide-react';
import { formatClock, edgeAt } from '@/lib/slitherlink';
import { watchToken } from '@/lib/slitherChallenge';
import { type FogRegionRun, type RegionOutcome, THRONE, cellLabel, gapText, teamName, teamOf, regionWon } from '@/lib/regionWar';
import { useInputNote } from '@/lib/regionInput';
import { FOG_MISTAKE_MS, type FogView, fogAway, fogGeometry, fogGiveUp, fogMove, parseKnown, parseShown } from '@/lib/fogSlither';
import { useFocusPlay } from '@/components/focus/focusStore';
import { setGameBackGuard } from '@/components/ui/GameBackLink';
import { checkNewIcons } from '@/components/IconUnlock';
import FlagNotice from '@/components/FlagNotice';
import { BTN, BTN_ACCENT, KICKER, seg } from '@/components/ui/gameUi';
import FogBoard, { type FogTool, type Pencil as PencilMap } from '@/components/fogSlither/FogBoard';
import { FogConfirmBar, Lamp } from '@/components/fogSlither/FogParts';
import { buzz, playClear, playCross, playFail, playLamp, playReveal, playWrong, unlockFogAudio } from '@/components/fogSlither/fogAudio';
import ResultAd from '@/components/ResultAd';
import ReadCard from '@/components/ReadCard';

/**
 * One cell of 대항전 on a 안개 board (from the season of 2026-12-21): the same cell rules as before, played as 안개 슬리더.
 * Every edge is checked by the server as it is settled (fog_move), which sends back only the numbers it reveals; three
 * lamps, no 새벽바람, the record is time + 30 s per mistake on the server's clock. Leaving the board for 5 s or more ends
 * the run, not counted (fog_away), as on ordinary boards; the board is covered while the player is away.
 * Mis-tap guard (owner, 12/20): nothing settles on one touch. A tap (or a drag) only marks candidate edges; a second tap
 * on one, or the 확정 button under the board, settles them. A wrong edge costs a lamp, so this is always on here.
 */
export default function FogRegionPlay({ run, onExit }: { run: FogRegionRun; onExit: () => void }) {
  const t = useTranslations('RegionWar');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const [view, setView] = useState<FogView>(run.view);
  const [known, setKnown] = useState(() => parseKnown(run.view.known));
  const [shown, setShown] = useState(() => parseShown(run.view.shown));
  const [scars, setScars] = useState<Set<number>>(() => new Set(run.view.scars ?? []));
  const [pending, setPending] = useState<Map<number, 0 | 1>>(new Map());
  const [pencil, setPencil] = useState<PencilMap>(new Map());
  const [tool, setTool] = useState<FogTool>('lamp');
  const [cands, setCands] = useState<number[]>([]);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [flash, setFlash] = useState<{ edge: number; key: number } | null>(null);
  const [lampOut, setLampOut] = useState(-1);
  const [shake, setShake] = useState(0);
  const [away, setAway] = useState(false);
  const [now, setNow] = useState(0);
  const [offset] = useState(() => run.view.now - Date.now());
  const [confirm, setConfirm] = useState(false);
  const [leaveTo, setLeaveTo] = useState<(() => void) | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const viewRef = useRef(view);
  const queue = useRef<[number, 0 | 1][][]>([]);
  const busy = useRef(false);
  const awayRef = useRef(false);
  const leaveSent = useRef<Promise<unknown> | null>(null);
  const leavingRef = useRef(false);
  const over = view.over;
  useEffect(() => { viewRef.current = view; }, [view]);
  useFocusPlay(!over, false);
  const box = useRef<HTMLDivElement>(null);
  const sendNote = useInputNote(run.run, box, !over);

  useEffect(() => {
    if (over) return;
    setNow(Date.now()); // eslint-disable-line react-hooks/set-state-in-effect
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [over]);

  const ended = useCallback((v: FogView) => {
    setView(v); viewRef.current = v;
    setShown(parseShown(v.shown)); setKnown(parseKnown(v.known)); setPending(new Map()); queue.current = [];
    const r = v.outcome as unknown as RegionOutcome | null;
    if (v.result === 'clear') window.setTimeout(() => { playClear(); buzz('clear'); }, 250); else window.setTimeout(playFail, 400);
    if (r && (r.result === 'claim' || r.result === 'capture')) checkNewIcons(1800);
  }, []);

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
      if (viewRef.current.over || awayRef.current) return;
      awayRef.current = true; setAway(true);
      leaveSent.current = fogAway(run.run, false);
    };
    const back = () => {
      if (!awayRef.current || document.hidden) return;
      awayRef.current = false; setAway(false);
      if (viewRef.current.over) return;
      void Promise.resolve(leaveSent.current).then(() => fogAway(run.run, true)).then((res) => {
        if (!('error' in res) && res.view.over) ended(res.view);
      });
    };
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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- handlers read refs only; the parent keys this by run

  // 뒤로가기 while playing: confirm first (leaving ends the run, and the board can't be tried again)
  useEffect(() => {
    if (over) return;
    setGameBackGuard((go) => setLeaveTo(() => go));
    const mark = () => ({ ...((window.history.state as object | null) ?? {}), rwGuard: run.run });
    window.history.pushState(mark(), '');
    const onPop = () => {
      if (viewRef.current.over) return;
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

  const showToast = (text: string) => { setToast(text); window.setTimeout(() => setToast((x) => (x === text ? null : x)), 2400); };

  const flush = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      for (;;) {
        const batch = queue.current.shift();
        if (!batch || viewRef.current.over) return;
        const res = await fogMove(run.run, batch);
        if ('error' in res) { queue.current = []; setPending(new Map()); showToast(t('errGeneric')); return; }
        const wrong = res.results.find((r) => r[1] === 0);
        viewRef.current = res.view;
        setKnown(parseKnown(res.view.known)); setShown(parseShown(res.view.shown)); setView(res.view);
        setPending((p) => { const m = new Map(p); for (const [e] of batch) m.delete(e); return wrong || res.view.over ? new Map() : m; });
        const last = res.results.length ? res.results[res.results.length - 1][0] : null;
        if (last !== null) {
          const { horizontal, r, c } = edgeAt(fogGeometry(res.view.n), last);
          setOrigin({ x: horizontal ? c + 1 : c + 0.5, y: horizontal ? r + 0.5 : r + 1 });
        }
        if (res.reveal.length) window.setTimeout(() => playReveal(res.reveal.length), 120);
        if (wrong) {
          queue.current = [];
          setScars((s) => new Set(s).add(wrong[0]));
          setFlash({ edge: wrong[0], key: Date.now() });
          setLampOut(res.view.lives); setShake((k) => k + 1);
          playWrong(); buzz('wrong');
        }
        if (res.view.over) { if (res.view.result === 'clear') sendNote(); ended(res.view); return; }
      }
    } finally { busy.current = false; }
  }, [run.run, ended, sendNote, t]);

  const commit = useCallback((moves: [number, 0 | 1][]) => {
    if (viewRef.current.over || awayRef.current) return;
    const fresh = moves.filter(([e]) => known[e] === -1 && !pending.has(e));
    if (!fresh.length) return;
    unlockFogAudio();
    const lines = known.reduce((s, x) => s + (x === 1 ? 1 : 0), 0);
    if (fresh.some(([, m]) => m === 1)) playLamp(lines % 10); else playCross();
    buzz('ok');
    setPending((p) => { const m = new Map(p); for (const [e, v] of fresh) m.set(e, v); return m; });
    setPencil((p) => { if (!fresh.some(([e]) => p.has(e))) return p; const m = new Map(p); for (const [e] of fresh) m.delete(e); return m; });
    queue.current.push(fresh);
    void flush();
  }, [known, pending, flush]);
  const onPencil = useCallback((changes: [number, 0 | 1 | 2][]) => {
    setPencil((p) => { const m = new Map(p); for (const [e, v] of changes) { if (v === 0) m.delete(e); else m.set(e, v); } return m; });
    buzz('tap');
  }, []);

  const giveUp = async () => {
    if (!confirm) { setConfirm(true); window.setTimeout(() => setConfirm(false), 2500); return; }
    setConfirm(false);
    const res = await fogGiveUp(run.run);
    if (!('error' in res)) ended(res);
  };
  const leaveNow = async (go: () => void) => {
    leavingRef.current = true;
    setLeaveTo(null);
    await fogGiveUp(run.run);
    go();
  };

  const elapsed = over ? view.ms : now ? Math.max(0, now + offset - view.startedAt) : 0;
  const score = elapsed + FOG_MISTAKE_MS * view.mistakes;
  const target = run.target_ms;
  const owner = teamOf(run.owner);
  const ahead = target !== null ? target - score : null;
  const r = over ? (view.outcome as unknown as RegionOutcome | null) : null;
  const margin = r && r.prev_ms !== null ? Math.max(0, r.prev_ms - r.ms) : null;
  const away5 = view.ended === 'away';

  return (
    <div ref={box}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={KICKER}>{t(run.retry ? 'playKickerRetake' : 'playKicker', { cell: cellLabel(run.idx), size: `${run.dots - 1}×${run.dots - 1}` })}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-white/65">
            <span className="flex items-center gap-1"><Clock3 size={13} />{formatClock(elapsed)}</span>
            {view.mistakes > 0 && <span className="text-[#ff8f8f]">+{view.mistakes * 30}s</span>}
            {target !== null
              ? <span className={`flex items-center gap-1 font-black ${ahead !== null && ahead < 0 ? 'text-[#ff8f8f]' : 'text-(--accent)'}`}><Swords size={13} />{t('playTarget', { time: formatClock(target), team: owner ? teamName(owner.id, locale) : '' })}</span>
              : <span className="font-bold text-[#7ee2ae]">{t('playEmpty')}</span>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5" aria-label={`${t('fogLamps')} ${view.lives}/${view.maxLives}`}>
          {Array.from({ length: view.maxLives }, (_, i) => <Lamp key={`${i}-${i < view.lives}`} out={i >= view.lives} size={22} className={i >= view.lives && i === lampOut ? 'fog-lamp-out' : ''} />)}
        </div>
      </div>
      {!over && <p className="mb-2 flex items-start gap-1.5 break-keep rounded-md bg-[#ffb35c]/10 px-2.5 py-2 text-[11.5px] font-bold leading-4 text-[#ffd29a] ring-1 ring-[#ffb35c]/35" data-testid="rw-leave-rule"><TriangleAlert size={13} className="mt-px shrink-0" />{t('playRule')}</p>}
      {!over && <p className="mb-2 flex items-start gap-1.5 break-keep text-[11px] font-bold leading-4 text-white/55"><CloudFog size={13} className="mt-px shrink-0 text-(--accent)" />{t('fogPlayRule')}</p>}

      <div key={shake} className={`relative ${shake ? 'fog-shake' : ''}`}>
        <FogBoard n={view.n} shown={shown} known={known} pending={pending} pencil={pencil} scars={scars} tool={tool} look="night" safeTap candidates={cands} onCandidates={setCands}
          readOnly={over || away} origin={origin} flash={flash} celebrate={view.result === 'clear'} failed={view.result === 'fail'} answer={null} motion
          onCommit={commit} onPencil={onPencil} onWind={() => {}} onTap={unlockFogAudio} />
        {away && !over && <div className="absolute inset-0 grid place-items-center rounded-[14px] bg-[#0d0b1f] px-6 text-center" data-testid="rw-away-cover"><p className="break-keep text-sm font-black text-[#ffd29a]">{t('awayCover')}</p></div>}
        {toast && <p className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] rounded-full bg-black/75 px-4 py-2 text-center text-[12.5px] font-bold text-white">{toast}</p>}
      </div>

      {!over && !away && <FogConfirmBar count={cands.length} mark={tool === 'cross' ? 'cross' : 'line'} label={t(tool === 'cross' ? 'fogConfirmCross' : 'fogConfirmLine')}
        cancel={t('fogConfirmCancel')} hint={t('fogConfirmHint')} onCancel={() => setCands([])}
        onConfirm={() => { const list = cands; setCands([]); commit(list.map((e) => [e, tool === 'cross' ? 0 : 1])); }} />}
      {!over ? (
        <div className="mt-3 grid gap-2">
          <div className="grid grid-cols-3 gap-1.5">
            {([['lamp', t('fogToolLamp')], ['cross', t('fogToolCross')], ['pencil', t('fogToolPencil')]] as [FogTool, string][]).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setTool(k)} aria-pressed={tool === k} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === k)}`}>
                {k === 'lamp' ? <span className="flex h-[17px] items-center"><span className="block h-[3px] w-5 rounded-full bg-current" /></span> : k === 'cross' ? <X size={17} /> : <Pencil size={17} />}{label}
              </button>
            ))}
          </div>
          <button type="button" onClick={giveUp} className={`w-full py-2.5 ${confirm ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : BTN}`}><Flag size={14} />{confirm ? t('giveUpConfirm') : t('giveUp')}</button>
        </div>
      ) : (
        <div className="mt-4 rounded-[12px] border border-white/10 bg-black/30 p-4 text-center">
          {away5
            ? <FlagNotice game="slitherlink" name={tc('slitherlink')} reason="away" reasonText={t('leftReason')} className="mt-1"
                facts={{ mode: 'region-fog', run: run.run, board: `fog ${run.season}-${run.idx}`, size: `${view.n}x${view.n}`, ms: view.ms, cell: run.idx, flag: 'left_board' }} />
            : view.ended === 'giveup' ? <><p className="text-lg font-black">{t('gaveUpTitle')}</p><p className="mt-1 break-keep text-xs text-white/50">{t('gaveUpDesc')}</p></>
            : result()}
          {/* the result's ad in 지도로's place, the button under it (owner, 12/20) */}
          <ResultAd placement="puzzle" className="mt-1" />
          <button type="button" onClick={onExit} className={`${BTN_ACCENT} w-full py-3 text-sm`}><ArrowLeft size={15} />{t('backToMap')}</button>
          {!away5 && !regionWon(r) && <ReadCard path="/fog-slither" moment="region" skin="quiet" className="mt-3" />}
        </div>
      )}

      {leaveTo && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-5" role="dialog" aria-modal="true" aria-labelledby="rw-fog-leave-title">
          <div className="w-full max-w-[340px] rounded-2xl border border-white/10 bg-[#17142b] p-5 text-white shadow-2xl">
            <p id="rw-fog-leave-title" className="break-keep text-base font-black">{t('leaveTitle')}</p>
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
    const won = regionWon(r);
    const team = r?.team ? teamName(r.team, locale) : '';
    const ms = view.scoreMs ?? view.ms;
    return <>
      <p className="flex items-center justify-center gap-2 text-2xl font-black">{won ? <Check size={24} className="text-[#7ee2ae]" /> : <X size={24} className="text-[#ff8f8f]" />}{formatClock(ms)}</p>
      {view.result === 'clear' && view.mistakes > 0 && <p className="mt-1 font-mono text-[11px] text-white/50">{t('fogScoreLine', { time: formatClock(view.ms), n: view.mistakes })}</p>}
      {view.ended === 'lamps' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('fogLampsOut')}</p>}
      {r?.result === 'claim' && <p className="mt-2 flex items-center justify-center gap-1.5 text-base font-black text-[#ffcf3f]"><Crown size={17} />{t('resClaim', { cell: cellLabel(r.idx), team })}</p>}
      {r?.result === 'capture' && <p className="mt-2 break-keep text-base font-black text-[#ffcf3f]">{t('resCapture', { cell: cellLabel(r.idx), team, prev: teamName(r.prev_team, locale), gap: gapText(margin ?? 0, locale) })}</p>}
      {r?.result === 'defend' && <p className="mt-2 break-keep text-base font-black text-[#7ee2ae]">{t('resDefend', { cell: cellLabel(r.idx), time: formatClock(r.prev_ms ?? 0) })}</p>}
      {r?.result === 'too_slow' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resTooSlow', { time: formatClock(r.prev_ms ?? 0), gap: gapText(ms - (r.prev_ms ?? 0), locale) })}</p>}
      {r?.result === 'slower_own' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resSlowerOwn', { time: formatClock(r.prev_ms ?? 0) })}</p>}
      {r?.result === 'season_over' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resSeasonOver')}</p>}
      {view.ended !== 'lamps' && (!r || r.result === 'no_clear' || r.result === 'hint' || r.result === 'no_team' || r.result === 'no_cell') && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resNotCounted')}</p>}
      {r?.idx === THRONE && won && <p className="mt-2 text-xs font-black text-[#ffcf3f]">{t('resThrone')}</p>}
    </>;
  }
}
