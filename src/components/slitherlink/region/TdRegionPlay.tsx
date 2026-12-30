"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Crown, DoorOpen, RotateCcw, Swords } from 'lucide-react';
import { type TdRegionOutcome, type TdRegionRun, cellLabel, startCell, isTdRun, tdRegionPick, teamName, teamOf } from '@/lib/regionWar';
import { tdLeave } from '@/lib/threeDoors';
import { useFocusPlay } from '@/components/focus/focusStore';
import { checkNewIcons } from '@/components/IconUnlock';
import { BTN, BTN_ACCENT, KICKER } from '@/components/ui/gameUi';
import { Door, HellStoneArt, PutStone, TdRoom, themeFor } from '@/components/threeDoors/TdArt';
import { TD_CSS } from '@/components/threeDoors/tdStyle';
import { buzz, playHell, playOpen, playPass, playPick, unlockTdAudio } from '@/components/threeDoors/tdAudio';
import ResultAd from '@/components/ResultAd';
import ReadCard from '@/components/ReadCard';

type Stage = 'idle' | 'pick' | 'open' | 'reveal' | 'enter' | 'hell';
const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, Math.max(0, ms)));

/**
 * One 3개의 문 cell of 퍼즐띵크 지역대전 (20271230100000_pt_region_war.sql). The server draws every 헬 door (rw_td_pick →
 * td_pick) and decides the cell (rw_td_take): passing the cell's `need`-th room (5 on an empty cell, record + 1 on a held
 * one) takes it at once, and every further room of the same run raises its record. A 헬 door ends the run, not the
 * chance: runs are unlimited, so 「다시 도전」 starts the next one on the same cell.
 */
export default function TdRegionPlay({ run: first, onExit }: { run: TdRegionRun; onExit: () => void }) {
  const t = useTranslations('RegionWar');
  const locale = useLocale();
  const [run, setRun] = useState(first);
  const [rooms, setRooms] = useState(first.view.rooms);
  const [need, setNeed] = useState(first.need);
  const [stage, setStage] = useState<Stage>('enter');
  const [picked, setPicked] = useState<number | null>(null);
  const [hell, setHell] = useState<number | null>(null);
  const [roomKey, setRoomKey] = useState(0);
  const [took, setTook] = useState<TdRegionOutcome | null>(null); // this run took (or holds) the cell
  const [note, setNote] = useState<{ key: number; text: string; gold?: boolean } | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [runs, setRuns] = useState(1);
  const [best, setBest] = useState(0);
  const runRef = useRef(first);
  const stageRef = useRef<Stage>('enter');
  const overRef = useRef(false);
  useEffect(() => { stageRef.current = stage; }, [stage]);
  useEffect(() => { runRef.current = run; }, [run]);
  useFocusPlay(!over, false);

  useEffect(() => { const id = window.setTimeout(() => { if (stageRef.current === 'enter') setStage('idle'); }, 420); return () => window.clearTimeout(id); }, [roomKey]);
  // leaving the page ends the open run with the rooms it had (the cell was already decided room by room). On unmount the
  // leave waits a tick, so a remount of the same board (React's dev double mount) doesn't end the run it is playing.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const leave = () => { if (!overRef.current) { overRef.current = true; void tdLeave(runRef.current.run); } };
    window.addEventListener('pagehide', leave);
    return () => { window.removeEventListener('pagehide', leave); mounted.current = false; window.setTimeout(() => { if (!mounted.current) leave(); }, 0); };
  }, []);

  const say = (text: string, gold = false) => setNote({ key: Date.now(), text, gold });

  const pick = useCallback(async (i: number) => {
    if (overRef.current || stageRef.current !== 'idle') return;
    unlockTdAudio(); playPick(); buzz(12);
    stageRef.current = 'pick'; setPicked(i); setStage('pick');
    const t0 = performance.now();
    let res = await tdRegionPick(runRef.current.run, i);
    if (res.error === 'too_fast') { await sleep((res.data?.wait ?? 300) + 40); res = await tdRegionPick(runRef.current.run, i); }
    await sleep(220 - (performance.now() - t0));
    const r = res.data;
    if (!r || typeof r.pass !== 'boolean') { say(t('errGeneric')); setPicked(null); setStage('idle'); return; }
    setStage('open'); playOpen('creak');
    await sleep(240);
    setHell(r.hell); setStage('reveal');
    if (r.pass) {
      playPass(r.rooms); buzz([16, 40, 16]);
      await sleep(420);
      setRooms(r.rooms); setBest((b) => Math.max(b, r.rooms)); setPicked(null); setHell(null); setRoomKey((k) => k + 1); setStage('enter');
      const g = r.region;
      if (g) {
        setNeed(g.need);
        if (g.result === 'claim' || g.result === 'capture' || g.result === 'defend') {
          setTook(g);
          say(g.result === 'claim' ? t('tdTookClaim', { cell: cellLabel(g.idx) }) : g.result === 'capture' ? t('tdTookCapture', { cell: cellLabel(g.idx), prev: teamName(g.prev_team, locale) }) : t('tdTookDefend', { n: g.rooms }), true);
          if (g.result !== 'defend') checkNewIcons(1600);
        } else if (g.result === 'raise') {
          setTook((x) => (x ? { ...x, rooms: g.rooms } : g));
          say(t('tdRaise', { n: g.rooms }));
        } else if (g.result === 'season_over') say(t('resSeasonOver'));
      }
    } else {
      playHell(); buzz([90, 50, 220]);
      setStage('hell');
      await sleep(1100);
      overRef.current = true; setOver(true);
      setBest((b) => Math.max(b, r.rooms));
    }
  }, [t, locale]);

  const again = async () => {
    setBusy(true);
    const { data } = await startCell(run.idx);
    setBusy(false);
    if (!data || !isTdRun(data)) { say(t('errGeneric')); return; }
    overRef.current = false;
    setRun(data); runRef.current = data; setRooms(data.view.rooms); setNeed(data.need); setTook(null);
    setPicked(null); setHell(null); setOver(false); setRuns((n) => n + 1); setRoomKey((k) => k + 1); setStage('enter');
  };

  // keys 1 2 3 pick a door
  useEffect(() => {
    if (over) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = ({ '1': 0, '2': 1, '3': 2 } as Record<string, number>)[e.key];
      if (k !== undefined) { e.preventDefault(); void pick(k); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [over, pick]);

  const theme = themeFor(rooms);
  const owner = teamOf(run.owner);
  const left = Math.max(0, need - rooms);
  const doorState = (i: number): 'idle' | 'pick' | 'open' => (stage === 'hell' ? 'open' : picked !== i ? 'idle' : stage === 'pick' ? 'pick' : stage === 'open' || stage === 'reveal' ? 'open' : 'idle');

  return (
    <div data-testid="rw-td-play">
      <style>{TD_CSS}</style>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={KICKER}>{t('tdKicker', { cell: cellLabel(run.idx) })}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-white/65">
            {run.target !== null
              ? <span className="flex items-center gap-1 font-black text-(--accent)"><Swords size={13} />{t('tdTarget', { n: run.target, team: owner ? teamName(owner.id, locale) : '' })}</span>
              : <span className="font-black text-[#7ee2ae]">{t('tdEmpty')}</span>}
            <span className="font-mono text-white/45">{t('tdRuns', { n: runs })}</span>
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-[10px] font-black tracking-[0.2em] text-white/50">{t('tdRoomsLabel')}</p>
          <p key={rooms} className="td-tick text-[30px] font-black leading-none">{rooms}</p>
        </div>
      </div>

      {/* what this run needs, or that it holds the cell */}
      <div className={`mb-2 flex items-center gap-2 rounded-[10px] px-3 py-2 text-[12.5px] font-black ring-1 ${took ? 'bg-[#ffcf3f]/12 text-[#ffdf7a] ring-[#ffcf3f]/40' : 'bg-white/[.05] text-white/80 ring-white/12'}`} data-testid="rw-td-need">
        {took ? <Crown size={15} className="shrink-0" /> : <DoorOpen size={15} className="shrink-0 text-(--accent)" />}
        <span className="min-w-0 flex-1 break-keep">{took ? t('tdHolding', { n: rooms }) : left > 0 ? t('tdNeed', { need, left }) : t('tdNeedNow')}</span>
        <span className="flex shrink-0 gap-0.5" aria-hidden>{Array.from({ length: Math.min(need, 12) }, (_, k) => <i key={k} className={`h-2 w-2 rounded-full ${k < rooms ? (took ? 'bg-[#ffcf3f]' : 'bg-(--accent)') : 'bg-white/15'}`} />)}</span>
      </div>

      <div className={`td-stage relative aspect-[4/3] w-full overflow-hidden rounded-[14px] ${stage === 'hell' ? 'td-quake' : ''}`} style={{ '--td-light': theme.light } as React.CSSProperties}>
        <TdRoom theme={theme} />
        <div key={roomKey} className={`absolute inset-x-0 top-[22%] mx-auto grid w-full max-w-[520px] grid-cols-3 items-end gap-[4%] px-[7%] ${stage === 'enter' ? 'td-enter' : ''}`}>
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" onClick={() => void pick(i)} disabled={over || stage !== 'idle'} aria-label={t('tdDoor', { n: i + 1 })}
              className="group relative block w-full touch-manipulation outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-default">
              <div className="transition-transform duration-200 group-hover:-translate-y-1 group-active:scale-[0.97]">
                <Door theme={theme} v={i} state={doorState(i)} dim={picked !== null && picked !== i && stage !== 'hell'} reveal={stage === 'hell' || (picked === i && stage === 'reveal')}
                  delay={stage === 'hell' && i !== picked ? 200 : 0}
                  inside={hell === null ? null : <div className="relative w-[64%]">{i === hell ? <HellStoneArt size={120} className="relative h-auto w-full" /> : <PutStone size={120} className="relative h-auto w-full" />}</div>} />
              </div>
              <span className={`mt-1.5 block text-center font-mono text-[11px] font-black tracking-[0.2em] ${picked === i ? 'text-white' : 'text-white/40'}`}>{i + 1}</span>
            </button>
          ))}
        </div>
        {note && <p key={note.key} className={`td-toast pointer-events-none absolute left-1/2 top-[6%] z-30 max-w-[92%] -translate-x-1/2 break-keep rounded-2xl border bg-black/75 px-4 py-2 text-center text-[13px] font-black ${note.gold ? 'border-[#ffcf3f]/70 text-[#ffdf7a]' : 'border-white/20 text-white'}`} onAnimationEnd={() => setNote(null)}>{note.text}</p>}
        {stage === 'hell' && <p className="absolute inset-x-0 bottom-[7%] text-center text-[20px] font-black text-[#ff5a74] drop-shadow-[0_0_14px_rgba(255,30,60,.7)]">{t('tdHell')}</p>}
      </div>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] font-bold text-white/50">
        <PutStone size={15} />×2 <span className="text-white/25">·</span> <HellStoneArt size={15} />×1 <span className="text-white/25">·</span> {t('tdRule')}
      </p>

      {over ? (
        <div className="mt-3 rounded-[12px] border border-white/10 bg-black/30 p-4 text-center" data-testid="rw-td-over">
          <p className="text-lg font-black">{t('tdOverTitle', { n: rooms })}</p>
          <p className="mt-1 break-keep text-[12.5px] font-bold text-white/65">{took ? t('tdOverTook', { n: rooms }) : t('tdOverMiss', { need })}</p>
          <p className="mt-1 font-mono text-[11px] text-white/40">{t('tdOverStat', { runs, best })}</p>
          {/* the result's ad in 다시 도전's place, 다시 도전 under it, then 지도로 (as every game end, owner 12/20) */}
          <ResultAd placement="puzzle" className="mt-1" />
          <button type="button" disabled={busy} onClick={() => void again()} className={`${BTN_ACCENT} w-full py-3 text-sm`}><RotateCcw size={15} />{t('tdAgain')}</button>
          <button type="button" onClick={onExit} className={`${BTN} mt-2 w-full py-3 text-sm`}><ArrowLeft size={15} />{t('backToMap')}</button>
          {!took && <ReadCard path="/three-doors" moment="region" skin="quiet" className="mt-3" />}
        </div>
      ) : (
        <button type="button" onClick={onExit} className={`${BTN} mt-3 w-full py-2.5`}><ArrowLeft size={14} />{t('tdStop')}</button>
      )}
    </div>
  );
}
