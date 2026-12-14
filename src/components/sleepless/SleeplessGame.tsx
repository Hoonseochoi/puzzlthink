"use client";

// 퍼즐 크라임 EP.3, the draft (owner only), on the shared engine. The run lives on the server (useCrimeRun with 'ep3':
// ms_start · ms_try · ms_hint · ms_present), the notebook in this browser. The screen is the analyst's desk: one line
// saying what to do now and where, the seized devices (each a phone with its apps) and the places. Cards sit in an
// app or a place (Clue.at); a lock or a paper sits where its step says (Ep3Reveal.steps) and shows there as one button.
// Every device, place, card and line comes with a lock's reveal; the public file knows only the steps by plain names.
// The report (Report2, judged by ms_report2) ends the run with one of the endings.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Clock, FlaskConical, Gavel, Lightbulb, Lock, MessageCircle, RotateCcw, X } from 'lucide-react';
import type { CharId, Clue, Cut3, Device3, Ep3LockId, Ep3Reveal, Expr, HintTarget, LockId, LockSpec, Notify3, Place3, ReportField2, Reveal, Step3Info } from '@/lib/missingStudy/types';
import { CardArtContext, cardArtLoader } from '@/lib/missingStudy/cardArt';
import { EpisodeProvider, useEpisode } from '@/lib/missingStudy/episodeContext';
import { ACT_TITLES3, CLOCK3, EPISODE3, INTRO_ART3, INTERROGATION_ART3, LOCKS3, actOf3 } from '@/lib/missingStudy/episode3';
import { type MsResult, msPresent, msReport2 } from '@/lib/missingStudy/client';
import { type LockFeedback, type Tried, useCrimeRun } from '@/lib/missingStudy/useCrimeRun';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { useWallet } from '@/lib/pieceWallet';
import { MS_CSS } from '../missingStudy/motion';
import { NumberLock } from '../missingStudy/NumberLock';
import { ClueTile } from '../missingStudy/ClueCard';
import { ClueViewer, EndingPlayer, HintSheet, Magnifiers } from '../missingStudy/Panels';
import { Report2, type Draft2 } from '../missingStudy/Report2';
import { Interrogation, type PresentOutcome } from '../missingStudy/Interrogation';
import { Portrait } from '../missingStudy/Cast';
import { BoardLock, ChoiceLock, FormLock, LookLock, MatchLock, PatternLock3, SlideLock } from './Locks3';
import { PhoneLock } from './PhoneLock';
import { SLEEPLESS_ART } from './Cast3';
import { type Action3, DeviceView, Icon3View, PlaceView, useHeldSrc } from './Phone3';

type Line = { who: CharId | 'sys'; text: string; expr?: Expr };

export default function SleeplessGame({ onExit }: { onExit: () => void }) {
  return <EpisodeProvider episode={EPISODE3}><Desk onExit={onExit} /></EpisodeProvider>;
}

function Desk({ onExit }: { onExit: () => void }) {
  const { CHAR } = useEpisode();
  const [talk, setTalk] = useState<Line[]>([]);
  const [curtain, setCurtain] = useState<string | null>(null);
  // a scene change: a short cut first, then the lines, then a notification drops in
  const [cuts, setCuts] = useState<Cut3[]>([]);
  const [notes, setNotes] = useState<Notify3[]>([]);
  const onReveal = useCallback((_lock: LockId, r: Reveal) => {
    const e = r.ep3;
    if (e?.cut) setCuts((p) => [...p, e.cut!]);
    if (e?.say?.length) setTalk((p) => [...p, ...e.say!]);
    if (e?.curtain) setCurtain(e.curtain);
    // an alert is news until the next step is solved; after that it is old and goes
    setNotes(e?.notify ? [e.notify] : []);
  }, []);
  const run = useCrimeRun(EPISODE3.id, { onReveal });
  const { st, save, setSave, collect } = run;
  const wallet = useWallet(run.member && !!st?.member);
  // pictures the server keeps for held cards (ms_art), asked for once per run and card
  const runId = st?.run ?? null;
  const artLoader = useMemo(() => (runId ? cardArtLoader(runId) : null), [runId]);
  const [sheet, setSheet] = useState<Ep3LockId | null>(null);
  const [device, setDevice] = useState<{ id: string; app: string | null } | null>(null);
  const [place, setPlace] = useState<{ id: string; room: string | null } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [notebook, setNotebook] = useState(false);
  const [viewer, setViewer] = useState<Clue | null>(null);
  const [talkTo, setTalkTo] = useState<CharId | null>(null);
  const [hintFor, setHintFor] = useState<HintTarget | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);
  const [report, setReport] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [ending, setEnding] = useState<'play' | 'result' | null>(null);
  const [draft, setDraft] = useState<Draft2>({ answers: {}, evidence: {} });

  const solved = useMemo(() => new Set<string>(st?.solved ?? []), [st?.solved]);
  const reveals = useMemo(() => st?.reveals ?? {}, [st?.reveals]);
  // every card the run has been shown: lock reveals, cards from broken lines
  const registry = useMemo(() => {
    const m = new Map<string, Clue>();
    for (const r of Object.values(reveals)) for (const c of r?.clues ?? []) m.set(c.id, c);
    for (const sh of st?.statements ?? []) for (const l of sh.lines) if (l.gives) m.set(l.gives.id, l.gives);
    for (const c of st?.deductions ?? []) m.set(c.id, c);
    return m;
  }, [reveals, st?.statements, st?.deductions]);
  // the boards the next locks need (sent with earlier reveals)
  const ep3 = useMemo(() => {
    const out: Required<Pick<Ep3Reveal, 'boards' | 'matches' | 'choices' | 'phones' | 'forms' | 'slides' | 'patterns'>> & { steps: Record<string, Step3Info> } = { boards: {}, matches: {}, choices: {}, phones: {}, forms: {}, slides: {}, patterns: {}, steps: {} };
    const devices = new Map<string, Device3>();
    const places = new Map<string, Place3>();
    // in story order, so a later reveal's device or place replaces the earlier one
    for (const l of LOCKS3) {
      const e = reveals[l.id]?.ep3;
      if (!e) continue;
      Object.assign(out.boards, e.boards); Object.assign(out.matches, e.matches); Object.assign(out.choices, e.choices); Object.assign(out.phones, e.phones);
      Object.assign(out.forms, e.forms); Object.assign(out.slides, e.slides); Object.assign(out.patterns, e.patterns); Object.assign(out.steps, e.steps);
      for (const d of e.devices ?? []) devices.set(d.id, d);
      for (const p of e.places ?? []) places.set(p.id, p);
    }
    return { ...out, devices: [...devices.values()], places: [...places.values()] };
  }, [reveals]);
  // the report's questions: the latest step (in the desk's order) that sent a list
  const reportFields = useMemo<ReportField2[] | null>(() => {
    let f: ReportField2[] | null = null;
    for (const l of LOCKS3) { const r = reveals[l.id]?.ep3?.report; if (r) f = r; }
    return f;
  }, [reveals]);
  const result = (st?.result ?? null) as MsResult | null;
  // cards shown by a reveal go into the notebook (a reload takes them back from the server)
  const missing = [...registry.keys()].filter((id) => !save.clues.includes(id)).join(' ');
  useEffect(() => { if (missing) collect(missing.split(' ')); }, [missing, collect]);

  const held = (id: string) => solved.has(id) || registry.has(id) || (st?.broken ?? []).includes(id);
  const ready = (id: string) => LOCKS3.find((l) => l.id === id)?.requires.every(held) ?? false;
  // every step keeps a plain name in the public file: what it is called and where it is done come from the server
  const named = (l: LockSpec): LockSpec => { const n = ep3.steps[l.id]; return n ? { ...l, title: n.title, prompt: n.prompt } : l; };
  const open = LOCKS3.filter((l) => !solved.has(l.id) && ready(l.id));
  // the step the story waits on: the first one not done (ready, or waiting on a statement)
  const next = LOCKS3.find((l) => !l.optional && !solved.has(l.id)) ?? null;
  const nextReady = !!next && ready(next.id);
  const info = next ? ep3.steps[next.id] : undefined;
  const sheets = st?.statements ?? [];
  // waiting on a statement: the first line it needs that is said and not broken yet (else anyone with a line left)
  const waitOn = (() => {
    if (!next || nextReady) return null;
    const need = next.requires.filter((r) => !held(r));
    for (const sh of sheets) for (const l of sh.lines) if (!l.broken && need.includes(l.id)) return { who: sh.who, text: l.text };
    // a needed line not said yet: the statement it is in (the server says whose), at its first line still standing
    for (const r of need) {
      const sh = sheets.find((x) => x.who === info?.needs?.[r]);
      const l = sh?.lines.find((x) => !x.broken);
      if (sh) return { who: sh.who, text: l?.text ?? null };
    }
    const sh = sheets.find((x) => x.lines.some((l) => !l.broken));
    return sh ? { who: sh.who, text: null } : null;
  })();
  const todo = next ? (nextReady ? info?.todo : info?.wait ?? (waitOn ? (waitOn.text
    ? `조사실 · ${CHAR[waitOn.who]?.name} 진술. 「${waitOn.text}」 이 말과 부딪히는 증거 카드를 내밀어.`
    : `조사실 · ${CHAR[waitOn.who]?.name} 진술에서 아직 안 깬 말을 깨자.`) : null)) ?? null : null;
  const target = next ? (nextReady ? info?.at : info?.waitAt ?? (waitOn ? `@talk-${waitOn.who}` : null)) ?? null : null;
  const at = (next && nextReady ? next.id : [...LOCKS3].reverse().find((l) => solved.has(l.id))?.id ?? LOCKS3[0].id) as Ep3LockId;
  const now = CLOCK3[at] ?? '09:00';
  // the story's clock moving on shows for a moment under the bar
  const [tick, setTick] = useState<{ from: string; to: string } | null>(null);
  const lastNow = useRef<string | null>(null);
  useEffect(() => {
    if (!st) return;
    const prev = lastNow.current;
    lastNow.current = now;
    if (!prev || prev === now) return;
    setTick({ from: prev, to: now });
    const t = window.setTimeout(() => setTick(null), 3200);
    return () => window.clearTimeout(t);
  }, [now, st]);
  const act = actOf3(at);
  const cards = save.clues.map((id) => registry.get(id)).filter((c): c is Clue => !!c);
  const fresh = new Set(save.fresh);
  // the steps done at a spot ('dev', 'dev/app', '@place'), as buttons there
  const actionsAt = (spot: string): Action3[] => open.filter((l) => ep3.steps[l.id]?.at === spot)
    .map((l) => ({ id: l.id, title: named(l).title, kind: l.kind, hot: l.id === next?.id }));
  // a place's cards, its rooms' included ('@bella', '@bella/stern')
  const cardsIn = (id: string) => cards.filter((c) => c.at === `@${id}` || !!c.at?.startsWith(`@${id}/`));
  const seen = useCallback((ids: string[]) => setSave((p) => (ids.some((x) => p.fresh.includes(x)) ? { ...p, fresh: p.fresh.filter((x) => !ids.includes(x)) } : p)), [setSave]);

  // the first step opens the desk by itself (the first envelope arrives)
  const doorDone = solved.has('door');
  const doorTried = useRef(false);
  useEffect(() => { if (st && save.letter && !doorDone && !doorTried.current) { doorTried.current = true; void run.tryLock('door', ''); } }, [st, save.letter, doorDone, run]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 2200); return () => window.clearTimeout(t); }, [toast]);

  const lastLine: Line = talk[talk.length - 1] ?? { who: 'seoyun', text: todo ?? (reportFields ? '영장을 신청할 수 있어. 누가, 무엇으로, 언제.' : '여기까지 다 봤어.') };

  /** Go where a step is done: a device (its app), a place, or a step with no spot (it runs at once). */
  const go = (spot: string | null, id?: string) => {
    play('tap');
    // leaving the screen the player is on for the spot (a phone's app, a room, a statement)
    setDevice(null); setPlace(null); setTalkTo(null);
    if (!spot) { if (id) doAction(id); return; }
    if (spot.startsWith('@talk-')) { setTalkTo(spot.slice(6) as CharId); return; }
    if (spot.startsWith('@')) { const [pl, room] = spot.slice(1).split('/'); setPlace({ id: pl, room: room ?? null }); return; }
    const [dev, app] = spot.split('/');
    openDevice(dev, app ?? null);
  };
  const openDevice = (id: string, app: string | null) => {
    const d = ep3.devices.find((x) => x.id === id);
    if (!d) return;
    if (d.lock && !solved.has(d.lock)) {
      if (ready(d.lock)) setSheet(d.lock as Ep3LockId);
      else setToast('아직 열 수 없어요. 위의 「지금 할 일」부터 해요.');
      return;
    }
    setDevice({ id, app });
  };
  const doAction = (id: string) => {
    const l = LOCKS3.find((x) => x.id === id);
    if (l?.kind === 'look') { void tryLock(id as Ep3LockId, ''); return; }
    setSheet(id as Ep3LockId);
  };

  const tryLock = async (id: Ep3LockId, code: string): Promise<LockFeedback> => (await trySheet(id, code)).fb;
  // a sheet's try: the verdict and, on a wrong pick, the server's word on it
  const trySheet = async (id: Ep3LockId, code: string): Promise<Tried> => {
    const r = await run.tryLock(id, code);
    if (r.fb === 'open') { play('unlock'); buzz([10, 30, 10]); window.setTimeout(() => setSheet((s) => (s === id ? null : s)), 700); }
    // a device opened by its own lock shows its home screen
    if (r.fb === 'open') { const d = ep3.devices.find((x) => x.lock === id); if (d) window.setTimeout(() => setDevice({ id: d.id, app: null }), 800); }
    return { fb: r.fb, react: r.react };
  };
  const present = async (line: string, card: string): Promise<PresentOutcome> => {
    if (!st) return { status: 'none' };
    const { data } = await msPresent(st.run, line, card);
    if (!data) return { status: 'none' };
    if (data.error === 'slow') return { status: 'slow' };
    if (!data.ok) { run.patch((p) => (p ? { ...p, penalty_ms: data.penalty_ms ?? p.penalty_ms } : p)); return { status: 'wrong', brush: data.brush ?? '…' }; }
    if (data.gives) collect([data.gives.id]);
    void run.refresh();
    return { status: 'broken', react: data.react!, gives: data.gives ?? null };
  };
  const openCard = (c: Clue) => { setViewer(c); setSave((p) => (p.fresh.includes(c.id) ? { ...p, fresh: p.fresh.filter((x) => x !== c.id) } : p)); };
  const hintTargets = (): HintTarget[] => {
    const locks = open.filter((l) => l.kind !== 'look').map((l) => l.id as HintTarget);
    const first = next && nextReady && next.kind !== 'look' ? [next.id as HintTarget] : next && !nextReady && sheets.length ? ['testimony' as HintTarget] : [];
    return [...new Set([...first, ...locks, ...(sheets.length ? ['testimony' as HintTarget] : []), ...(reportFields ? ['report' as HintTarget] : [])])];
  };
  const submitReport = async () => {
    if (!st) return;
    setReportBusy(true);
    const { data } = await msReport2(st.run, draft.answers, draft.evidence);
    setReportBusy(false);
    const refused = (data as unknown as { error?: string } | null)?.error;
    if (!data || refused) { window.alert(refused === 'locked' ? '아직 보고서를 낼 수 없어요.' : '다시 시도해 주세요.'); return; }
    run.patch((p) => (p ? { ...p, finished: true, result: data } : p));
    setReport(false); setEnding('play'); play('stamp');
  };

  if (run.locked) return <Shell onExit={onExit}><Center title="이 사건 파일은 아직 열 수 없어요" body="초안은 만든 사람만 볼 수 있어요." /></Shell>;
  if (run.error) return <Shell onExit={onExit}><Center title="불러오지 못했어요" body={run.error} /></Shell>;
  if (!st) return <Shell onExit={onExit}><Center title="분석실 불을 켜는 중…" body="" /></Shell>;

  if (!save.letter) return <Shell onExit={onExit}><Intro onDone={() => setSave((p) => ({ ...p, letter: true }))} /></Shell>;
  if (st.finished && result) {
    if (ending === 'play') return <div className="ms-root fixed inset-0 z-[95] bg-black text-white"><style>{MS_CSS}</style><EndingPlayer result={result} onDone={() => setEnding('result')} /></div>;
    return <Shell onExit={onExit}><Result result={result} onReplay={() => setEnding('play')} onRestart={async () => { if (await run.restart()) { setEnding(null); setDraft({ answers: {}, evidence: {} }); } }} /></Shell>;
  }

  const spec = sheet ? named(LOCKS3.find((l) => l.id === sheet)!) : null;
  const sheetBody = () => {
    if (!spec) return null;
    if (solved.has(spec.id)) return <p className="text-[14px] font-bold text-white/70">이미 끝낸 일이에요. 찾은 건 수첩에 있어요.</p>;
    if (spec.kind === 'look') return <LookLock spec={spec} onGo={() => tryLock(spec.id as Ep3LockId, '')} />;
    if (spec.kind === 'digits') {
      // what can be looked at on the thing itself (the locked phone's own screens), once held
      const near = (spec.near ?? []).map((id) => registry.get(id)).filter((x): x is Clue => !!x);
      return <div className="rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10">
        <NumberLock spec={spec} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} penaltyNote="맞지 않아요" />
        {near.length > 0 && <div className="mt-3 grid grid-cols-2 gap-2">{near.map((x) => <button key={x.id} type="button" onClick={() => openCard(x)} className="ms-press rounded-xl bg-white/[0.07] px-2.5 py-2 text-left text-[12.5px] font-black ring-1 ring-white/10">{x.title}</button>)}</div>}
      </div>;
    }
    if (spec.kind === 'board') { const b = ep3.boards[spec.id]; return b ? <BoardLock spec={spec} board={b} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 보드" />; }
    if (spec.kind === 'match') { const m = ep3.matches[spec.id]; return m ? <MatchLock spec={spec} match={m} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 정리판" />; }
    if (spec.kind === 'choice') { const ch = ep3.choices[spec.id]; return ch ? <ChoiceLock choice={ch} onSubmit={(c) => trySheet(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 비교" />; }
    if (spec.kind === 'form') { const f = ep3.forms[spec.id]; return f ? <FormLock spec={spec} form={f} run={st.run} onSubmit={(c) => trySheet(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 정리판" />; }
    if (spec.kind === 'slide') { const sl = ep3.slides[spec.id]; return sl ? <SlideLock spec={spec} slide={sl} run={st.run} onSubmit={(c) => trySheet(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 시계판" />; }
    if (spec.kind === 'pattern') { const pt = ep3.patterns[spec.id]; return pt ? <PatternLock3 pattern={pt} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 잠금" />; }
    return <DraftGap what="이 화면" />;
  };

  /** A spot's name for the 「가기」 button: 'dev' → "세린 폰", 'dev/app' → "세린 폰 · 앨범", '@place' → its label. */
  const spotName = (spot: string | null): string | null => {
    if (!spot) return null;
    if (spot.startsWith('@talk-')) return `조사실 · ${CHAR[spot.slice(6) as CharId]?.name} 진술`;
    if (spot.startsWith('@')) {
      const [id, room] = spot.slice(1).split('/');
      const pl = ep3.places.find((p) => p.id === id);
      const r = room ? pl?.map?.rooms.find((x) => x.id === room) : null;
      return pl ? (r ? `${pl.label} · ${r.label}` : pl.label) : null;
    }
    const [dev, app] = spot.split('/');
    const d = ep3.devices.find((x) => x.id === dev);
    if (!d) return null;
    const who = `${d.name ?? CHAR[d.owner]?.name ?? ''} ${d.label}`;
    const a = app ? d.apps.find((x) => x.id === app) : null;
    return a ? `${who} · ${a.name}` : who;
  };
  const spotIcon = (spot: string | null) => {
    if (spot?.startsWith('@talk-')) return <MessageCircle size={16} />;
    if (spot?.startsWith('@')) { const pl = ep3.places.find((p) => p.id === spot.slice(1).split('/')[0]); return <Icon3View icon={pl?.icon ?? 'room'} size={16} />; }
    const [dev, app] = (spot ?? '').split('/');
    const a = ep3.devices.find((x) => x.id === dev)?.apps.find((x) => x.id === app);
    return a ? <Icon3View icon={a.icon} size={16} /> : <Lock size={15} />;
  };
  const statementTiles = sheets.map((sh) => {
    const hot = target === `@talk-${sh.who}`;
    return <button key={sh.who} type="button" onClick={() => { play('tap'); setTalkTo(sh.who); }} className={`ms-press flex items-center gap-3 rounded-2xl p-3 text-left ring-1 ${hot ? 'ms-hot-glow bg-[#1a1408] ring-[#ffd56a]' : 'bg-[#101c30] ring-[#ffd56a]/30'}`}>
      <Portrait id={sh.who} size={36} />
      <span className="min-w-0 flex-1"><span className="block text-[14px] font-black">진술 · {CHAR[sh.who]?.name}</span>
        <span className="block text-[11.5px] font-bold text-white/50">거짓 같은 말에 증거 카드를 내밀어요 · 깬 줄 {sh.lines.filter((x) => x.broken).length}</span></span>
      {hot && <span className="h-[14px] w-[14px] rounded-full bg-[#ff3b3b]" />}
      <ChevronRight size={17} className="text-white/35" />
    </button>;
  });
  const openDev = device ? ep3.devices.find((d) => d.id === device.id) ?? null : null;
  const openPlace = place ? ep3.places.find((p) => p.id === place.id) ?? null : null;
  /** The 「지금 할 일」 bar at the bottom of an open phone or place: the line, and the way there when it is elsewhere. */
  const nextBar = (here: string) => {
    if (!next || !todo) return null;
    const there = target ?? null;
    const isHere = !!there && there === here;
    const inside = !!there && !isHere && there.startsWith(`${here}/`);
    return <div className="relative border-t border-white/10 bg-[#0e1830] px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-2.5">
      <p className="text-[10.5px] font-black tracking-[0.12em] text-[#ffd56a]">지금 할 일</p>
      <p className="mt-0.5 line-clamp-2 break-keep text-[13px] font-bold leading-snug text-white/85">{todo}</p>
      {isHere ? <p className="mt-1.5 text-[11.5px] font-black text-[#7fd8ff]">바로 여기예요 · 위의 파란 버튼</p>
        : (there || (nextReady && next.kind === 'look')) && <button type="button" onClick={() => go(there, next.id)} className="ms-press ms-hot mt-2 flex w-full items-center gap-2 rounded-xl bg-[#7fd8ff] px-3 py-2 text-left text-[#0b1220]">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#0b1220]/10">{spotIcon(there)}</span>
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-black">{inside ? `「${spotName(there)?.split(' · ').pop()}」 열기` : spotName(there) ?? named(next).title}</span>
          <span className="text-[12px] font-black">가기</span><ChevronRight size={16} />
        </button>}
    </div>;
  };
  const devActions = (d: Device3): Record<string, Action3[]> => Object.fromEntries(d.apps.map((a) => [a.id, actionsAt(`${d.id}/${a.id}`)]));

  return (
    <CardArtContext.Provider value={artLoader}>
    <Shell onExit={onExit} bar={<>
      <span className="flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 font-mono text-[12px] font-black text-[#7fd8ff]"><Clock size={13} />01-17 {now}</span>
      <Magnifiers n={st.tokens} />
      <button type="button" aria-label="힌트" onClick={() => { const t = hintTargets(); if (t.length) { setHintError(null); setHintFor(t[0]); } }} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><Lightbulb size={17} className="text-[#ffd56a]" /></button>
      <button type="button" aria-label="수첩" onClick={() => setNotebook(true)} className="ms-press relative grid h-9 w-9 place-items-center rounded-full bg-white/10"><BookOpen size={17} />{save.fresh.length > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#ff5a5a]" />}</button>
    </>}>
      <div className="mx-auto w-full max-w-[460px] px-4 pb-10 pt-3">
        <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-black tracking-[0.2em] text-[#7fd8ff]/80"><FlaskConical size={12} />DRAFT · ACT {act} 「{ACT_TITLES3[act]}」</p>
        {/* 지금 할 일: the partner's line says what and where; the button goes there */}
        <div className="mt-2 rounded-2xl bg-[#101c30] p-3 ring-1 ring-[#7fd8ff]/30">
          <p className="text-[11px] font-black tracking-[0.15em] text-[#ffd56a]">지금 할 일</p>
          <button type="button" onClick={() => talk.length && setTalk((p) => p.slice(-6))} className="mt-1.5 flex w-full items-start gap-2.5 text-left">
            {lastLine.who === 'sys' ? <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10"><MessageCircle size={18} /></span> : <Portrait id={lastLine.who} size={40} />}
            <span className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-black text-[#7fd8ff]">{lastLine.who === 'sys' ? '알림' : `${lastLine.who === 'moa' ? '✦ ' : ''}${CHAR[lastLine.who]?.name}`}</span>
              <span className="mt-0.5 block break-keep text-[14.5px] font-bold leading-relaxed text-white/90">{lastLine.text}</span>
            </span>
          </button>
          {next && (target || (nextReady && next.kind !== 'look')) && <button type="button" onClick={() => go(target, next.id)} className="ms-press ms-hot mt-3 flex w-full items-center gap-2.5 rounded-xl bg-[#7fd8ff] px-3 py-2.5 text-left text-[#0b1220]">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0b1220]/10">{spotIcon(target)}</span>
            <span className="min-w-0 flex-1 truncate text-[14.5px] font-black">{spotName(target) ?? named(next).title}</span>
            <span className="text-[12.5px] font-black">가기</span><ChevronRight size={18} />
          </button>}
          {next && nextReady && next.kind === 'look' && !target && <button type="button" onClick={() => doAction(next.id)} className="ms-press ms-hot mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#7fd8ff] py-2.5 text-[14.5px] font-black text-[#0b1220]">{named(next).title}<ChevronRight size={18} /></button>}
        </div>

        {reportFields && <button type="button" onClick={() => { play('tap'); setReport(true); }} className={`ms-press mt-3 flex w-full items-center gap-3 rounded-2xl p-3.5 text-left ring-1 ${next ? 'bg-[#1a1408] ring-[#d4b06a]/40' : 'ms-hot bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]'}`}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black/15"><Gavel size={18} /></span>
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-black">영장 신청</span>
            <span className="block text-[12px] font-bold opacity-70">누구를, 무엇으로. 내면 사건이 끝나요 (한 번뿐)</span></span>
          <ChevronRight size={20} />
        </button>}

        {ep3.devices.length > 0 && <>
          <p className="mt-6 text-[12px] font-black text-white/55">증거 봉투 · {ep3.devices.length}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {ep3.devices.map((d) => {
              const locked = !!d.lock && !solved.has(d.lock);
              // a locked phone shows no count: what it holds is seen only once it opens
              const n = locked ? 0 : cards.filter((c) => c.at?.split('/')[0] === d.id && fresh.has(c.id)).length;
              const hot = !!target && target.split('/')[0] === d.id;
              return <button key={d.id} type="button" aria-label={`${CHAR[d.owner]?.name} ${d.label}`} onClick={() => { play('tap'); openDevice(d.id, null); }}
                className={`ms-press relative flex flex-col items-start gap-1.5 rounded-2xl p-3 text-left ring-1 ${hot ? 'ms-hot-glow bg-[#13233b] ring-[#7fd8ff]' : 'bg-[#101c30] ring-white/10'}`}>
                {(hot || n > 0) && <span className="absolute right-2 top-2 grid min-h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ff3b3b] px-1 text-[10.5px] font-black">{n > 0 ? n : ''}</span>}
                <span className="flex items-center gap-2"><Portrait id={d.owner} size={36} /><span className="grid h-7 w-7 place-items-center rounded-lg bg-white/10 text-white/70"><Icon3View icon={d.kind === 'laptop' ? 'terminal' : d.kind === 'files' ? 'doc' : 'phone'} size={15} /></span></span>
                <span className="text-[14px] font-black leading-tight">{d.name ?? CHAR[d.owner]?.name}<span className="block text-[11.5px] font-bold text-white/55">{d.label}</span></span>
                <span className={`rounded-full px-2 py-[2px] text-[10.5px] font-black ${locked ? 'bg-white/10 text-white/60' : n > 0 ? 'bg-[#ff3b3b]/20 text-[#ff9a9a]' : 'bg-[#8ff0c0]/15 text-[#8ff0c0]'}`}>{locked ? '🔒 잠김' : n > 0 ? `새 증거 ${n}` : '열림'}</span>
                {d.note && <span className="break-keep text-[10.5px] font-bold text-white/40">{d.note}</span>}
              </button>;
            })}
          </div>
        </>}

        {(ep3.places.length > 0 || sheets.length > 0) && <>
          <p className="mt-6 text-[12px] font-black text-white/55">장소</p>
          <div className="mt-2 grid gap-2">
            {ep3.places.map((pl) => {
              const n = cardsIn(pl.id).filter((c) => fresh.has(c.id)).length;
              const hot = target === `@${pl.id}` || !!target?.startsWith(`@${pl.id}/`) || (pl.id === 'room' && !!target?.startsWith('@talk-'));
              return <button key={pl.id} type="button" onClick={() => { play('tap'); setPlace({ id: pl.id, room: null }); }} className={`ms-press relative flex items-center gap-3 rounded-2xl p-3 text-left ring-1 ${hot ? 'ms-hot-glow bg-[#13233b] ring-[#7fd8ff]' : 'bg-[#101c30] ring-white/10'}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10"><Icon3View icon={pl.icon} size={19} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[14px] font-black">{pl.label}</span>{pl.note && <span className="block truncate text-[11.5px] font-bold text-white/50">{pl.note}</span>}</span>
                {(hot || n > 0) && <span className="grid min-h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ff3b3b] px-1 text-[10.5px] font-black">{n > 0 ? n : ''}</span>}
                <ChevronRight size={17} className="text-white/35" />
              </button>;
            })}
            {!ep3.places.some((pl) => pl.id === 'room') && sheets.length > 0 && statementTiles}
          </div>
        </>}
        <button type="button" onClick={() => { if (window.confirm('처음부터 다시 할까요? 이 초안의 진행이 지워져요.')) void run.restart(); }} className="mx-auto mt-8 flex items-center gap-1 text-[12px] font-bold text-white/35"><RotateCcw size={12} />처음부터</button>
      </div>

      {spec && spec.kind === 'digits' && !solved.has(spec.id) && ep3.phones[spec.id]
        ? <PhoneLock spec={spec} phone={ep3.phones[spec.id]} onSubmit={(c) => trySheet(spec.id as Ep3LockId, c)} onClose={() => setSheet(null)}
          onHint={() => { setHintError(null); setHintFor(spec.id as HintTarget); }} />
        : spec && <Sheet title={spec.title} onClose={() => setSheet(null)} onHint={!solved.has(spec.id) && spec.kind !== 'look' ? () => { setHintError(null); setHintFor(spec.id as HintTarget); } : undefined}>{sheetBody()}</Sheet>}

      {openDev && <DeviceView key={`${openDev.id}/${device?.app ?? ''}`} device={openDev} cards={cards} fresh={fresh} target={target} actions={devActions(openDev)} startApp={device?.app} clock={now}
        footer={nextBar} onAction={doAction} onOpenCard={openCard} onSeen={seen} onClose={() => setDevice(null)} />}
      {openPlace && <PlaceView key={`${openPlace.id}/${place?.room ?? ''}`} place={openPlace} cards={cardsIn(openPlace.id)} fresh={fresh} actionsAt={actionsAt} target={target} act={act}
        startRoom={place?.room} art={SLEEPLESS_ART} footer={nextBar} onAction={doAction} onOpenCard={openCard} onSeen={seen} onClose={() => setPlace(null)}>
        {openPlace.id === 'room' && sheets.length > 0 ? <div className="grid gap-2">{statementTiles}</div> : undefined}
      </PlaceView>}
      {toast && <div className="ms-fade-up fixed inset-x-0 bottom-8 z-[99] mx-auto w-fit max-w-[90vw] rounded-full bg-black/85 px-4 py-2.5 text-[13px] font-black text-white ring-1 ring-white/15">{toast}</div>}

      {notebook && <Sheet title={`수첩 · 카드 ${cards.length}`} onClose={() => setNotebook(false)}>
        {cards.length ? <div className="grid grid-cols-2 gap-2">{[...cards].reverse().map((c) => <ClueTile key={c.id} clue={c} no={save.clues.indexOf(c.id) + 1} fresh={fresh.has(c.id)} pinned={save.pins[c.id]} onOpen={() => openCard(c)} />)}</div>
          : <p className="text-[13px] font-bold text-white/55">아직 모은 카드가 없어요.</p>}
      </Sheet>}

      {viewer && <ClueViewer clue={viewer} no={save.clues.indexOf(viewer.id) + 1} pinned={save.pins[viewer.id]} onClose={() => setViewer(null)}
        onPin={(who) => setSave((p) => { const pins = { ...p.pins }; if (who) pins[viewer.id] = who; else delete pins[viewer.id]; return { ...p, pins }; })} />}

      {talkTo && (() => { const sh = sheets.find((x) => x.who === talkTo); return sh ? <Interrogation sheet={sh} cards={cards} onPresent={present} onClose={() => setTalkTo(null)}
        onOpenCard={(id) => { const c = registry.get(id); if (c) openCard(c); }} picks={st.picks} lies={st.lies?.[talkTo]} backdrop={INTERROGATION_ART3} /> : null; })()}

      {/* a statement whose line the story waited on is broken: the way on shows over it */}
      {talkTo && next && target !== `@talk-${talkTo}` && (target || (nextReady && next.kind === 'look')) && talk.length === 0 && cuts.length === 0 && <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),12px)] z-[96] mt-14 flex justify-center px-4">
        <button type="button" onClick={() => go(target, next.id)} className="ms-press ms-hot ms-fade-up pointer-events-auto flex max-w-[440px] items-center gap-2 rounded-full bg-[#7fd8ff] py-2 pl-3 pr-2.5 text-left text-[#0b1220] shadow-2xl">
          <span className="text-[11px] font-black opacity-70">다음</span>
          <span className="min-w-0 truncate text-[13.5px] font-black">{spotName(target) ?? named(next).title}</span>
          <ChevronRight size={17} />
        </button>
      </div>}

      {hintFor && <HintSheet target={hintFor} setTarget={(t) => { setHintError(null); setHintFor(t); }} open={hintTargets().includes(hintFor) ? hintTargets() : [hintFor, ...hintTargets()]} texts={st.hints[hintFor] ?? []}
        tokens={st.tokens} member={run.member} pieces={wallet?.pieces ?? null} busy={hintBusy} error={hintError}
        onBuy={async (tier, pay) => { setHintBusy(true); setHintError(await run.buyHint(hintFor, tier, pay)); setHintBusy(false); }} onClose={() => setHintFor(null)} />}

      {report && reportFields && <div className="ms-root"><Report2 fields={reportFields} cards={cards} draft={draft} setDraft={setDraft} busy={reportBusy} onSubmit={submitReport}
        onBack={() => setReport(false)} onHint={() => { setHintError(null); setHintFor('report'); }} picks={null}
        heading="영장 신청" note="한 번 내면 사건이 끝나요. 고른 대로 엔딩이 이어져요." /></div>}

      {cuts.length > 0 && <CutScene key={cuts.length} cut={cuts[0]} art={SLEEPLESS_ART} onDone={() => setCuts((p) => p.slice(1))} />}
      {cuts.length === 0 && talk.length > 0 && <TalkOverlay lines={talk} onDone={() => setTalk([])} tick={tick}
        next={!curtain && next && todo && (target || (nextReady && next.kind === 'look')) ? { todo, label: spotName(target) ?? named(next).title, onGo: () => { setTalk([]); go(target, next.id); } } : null} />}
      {curtain && cuts.length === 0 && talk.length === 0 && <Curtain text={curtain} onDone={() => setCurtain(null)} />}
      {notes.length > 0 && cuts.length === 0 && talk.length === 0 && !curtain && !talkTo && !device && !place && <NotifyBanner key={notes.length} note={notes[0]} onDone={() => setNotes((p) => p.slice(1))}
        onGo={notes[0].at ? () => { const at = notes[0].at!; setNotes((p) => p.slice(1)); go(at); } : undefined} />}
      {tick && !talk.length && !cuts.length && !talkTo && !device && !place && <div className="ms-fade-up pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),10px)] z-[99] mx-auto mt-12 flex w-fit items-center gap-2 rounded-full bg-black/85 px-4 py-2 font-mono text-[13px] font-black ring-1 ring-[#7fd8ff]/40">
        <Clock size={14} className="text-[#7fd8ff]" /><span className="text-white/45 line-through">{tick.from}</span><ChevronRight size={14} className="text-white/45" /><span className="text-[#7fd8ff]">{tick.to}</span>
      </div>}
      {run.askResume && <Sheet title="이어서 할까요?" onClose={() => run.setAskResume(false)}>
        <p className="text-[13.5px] font-bold text-white/70">지난번에 하던 데서 이어서 할 수 있어요.</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => run.setAskResume(false)} className="ms-press flex-1 rounded-xl bg-[#7fd8ff] py-3 text-[14px] font-black text-[#0b1220]">이어서</button>
          <button type="button" onClick={() => void run.restart()} className="ms-press flex-1 rounded-xl bg-white/10 py-3 text-[14px] font-black">처음부터</button>
        </div>
      </Sheet>}
    </Shell>
    </CardArtContext.Provider>
  );
}

// a cut's picture drifts in slowly; a notification drops from the top
const EP3_CSS = `
@keyframes ms-cut-zoom { from { transform: scale(1.12); opacity: 0 } 12% { opacity: 1 } to { transform: scale(1) } }
.ms-cut-zoom { animation: ms-cut-zoom 6s cubic-bezier(.2,.7,.2,1) both }
@keyframes ms-drop { from { transform: translateY(-140%) } 70% { transform: translateY(6%) } to { transform: translateY(0) } }
.ms-drop { animation: ms-drop .5s cubic-bezier(.2,.8,.2,1) both }
@media (prefers-reduced-motion: reduce) { .ms-cut-zoom, .ms-drop { animation: none } }
`;

function Shell({ children, onExit, bar }: { children: React.ReactNode; onExit: () => void; bar?: React.ReactNode }) {
  return (
    <div className="ms-root fixed inset-0 z-[90] flex flex-col overflow-hidden bg-[#070b14] text-white">
      <style>{MS_CSS + EP3_CSS}</style>
      {/* eslint-disable-next-line @next/next/no-img-element -- the lab, a fixed webp with no text in it */}
      <img src={`${SLEEPLESS_ART}/bg/lab.webp`} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" />
      <div className="relative flex items-center gap-2 px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)]">
        <button type="button" aria-label="나가기" onClick={onExit} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ArrowLeft size={18} /></button>
        <span className="flex-1" />
        {bar}
      </div>
      <div className="relative flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}

function Center({ title, body }: { title: string; body: string }) {
  return <div className="grid h-full place-items-center p-6 text-center"><div><p className="text-[18px] font-black">{title}</p>{body && <p className="mt-2 text-[13px] font-bold text-white/60">{body}</p>}</div></div>;
}

function DraftGap({ what }: { what: string }) {
  return <div className="rounded-2xl border border-dashed border-[#7fd8ff]/50 p-4 text-center"><p className="text-[15px] font-black">초안: 여기까지</p><p className="mt-1 text-[12.5px] font-bold text-white/55">{what}은(는) 아직 서버 데이터가 없어요.</p></div>;
}

function Sheet({ title, children, onClose, onHint }: { title: string; children: React.ReactNode; onClose: () => void; onHint?: () => void }) {
  return (
    <div className="fixed inset-0 z-[93] flex items-end justify-center bg-black/70" onClick={onClose}>
      <div className="ms-sheet max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[26px] bg-[#0b1220] p-4 pb-[max(env(safe-area-inset-bottom),18px)] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center gap-2">
          <p className="flex-1 text-[17px] font-black">{title}</p>
          {onHint && <button type="button" onClick={onHint} className="ms-press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-[#ffd56a]"><Lightbulb size={14} />힌트</button>}
          <button type="button" aria-label="닫기" onClick={onClose} className="ms-press grid h-8 w-8 place-items-center rounded-full bg-white/10"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** The case in three pages, then the desk (bible §1-0). */
function Intro({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const pages = EPISODE3.letter.body;
  return (
    <div className="relative grid h-full place-items-end">
      {/* eslint-disable-next-line @next/next/no-img-element -- one picture per page, fixed webps with no text in them */}
      <img key={i} src={`${SLEEPLESS_ART}/${INTRO_ART3[Math.min(i, INTRO_ART3.length - 1)]}.webp`} alt="" className="ms-fade absolute inset-0 h-full w-full object-cover opacity-75" />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,11,20,.1)_20%,#070b14_78%)]" />
      <button type="button" onClick={() => { play('tap'); if (i < pages.length - 1) setI(i + 1); else onDone(); }} className="relative w-full max-w-[460px] p-6 pb-12 text-left">
        <p className="font-mono text-[11px] font-black tracking-[0.25em] text-[#7fd8ff]">PUZZLE CRIME · EP.3 · DRAFT</p>
        <p key={i} className="ms-fade-up mt-3 break-keep text-[19px] font-black leading-[1.6]">{pages[i]}</p>
        <p className="mt-6 text-[12px] font-bold text-white/50">{i + 1} / {pages.length} · 눌러서 넘기기</p>
      </button>
    </div>
  );
}

function TalkOverlay({ lines, onDone, next, tick }: { lines: Line[]; onDone: () => void; next?: { todo: string; label: string; onGo: () => void } | null; tick?: { from: string; to: string } | null }) {
  const { CHAR } = useEpisode();
  const [i, setI] = useState(0);
  const l = lines[Math.min(i, lines.length - 1)];
  const last = i >= lines.length - 1;
  return (
    <div className="fixed inset-0 z-[97] flex flex-col items-center justify-end bg-black/55" onClick={() => { play('tap'); if (i < lines.length - 1) setI(i + 1); else onDone(); }}>
      {tick && <p className="ms-fade-up flex items-center gap-2 rounded-full bg-black/80 px-3.5 py-1.5 font-mono text-[12.5px] font-black ring-1 ring-[#7fd8ff]/40">
        <Clock size={13} className="text-[#7fd8ff]" /><span className="text-white/45 line-through">{tick.from}</span><ChevronRight size={13} className="text-white/45" /><span className="text-[#7fd8ff]">{tick.to}</span></p>}
      <div key={i} className="ms-fade-up m-3 mb-[max(env(safe-area-inset-bottom),20px)] flex w-full max-w-[460px] items-start gap-3 rounded-[22px] bg-[#101c30] p-4 ring-1 ring-[#7fd8ff]/30">
        {l.who === 'sys' ? <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10"><MessageCircle size={20} /></span> : <Portrait id={l.who} expr={l.expr} size={48} />}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-black text-[#7fd8ff]">{l.who === 'sys' ? '알림' : `${l.who === 'moa' ? '✦ ' : ''}${CHAR[l.who]?.name}`}</p>
          <p className="mt-1 break-keep text-[15px] font-bold leading-relaxed">{l.text}</p>
          {last && next ? <button type="button" onClick={(e) => { e.stopPropagation(); play('open'); next.onGo(); }} className="ms-press ms-hot mt-3 flex w-full items-center gap-2 rounded-xl bg-[#7fd8ff] px-3 py-2.5 text-left text-[#0b1220]">
            <span className="min-w-0 flex-1 truncate text-[14px] font-black">{next.label}</span><span className="text-[12.5px] font-black">가기</span><ChevronRight size={17} />
          </button> : <p className="mt-2 text-right text-[11px] font-bold text-white/40">{i + 1}/{lines.length} ▸</p>}
        </div>
      </div>
    </div>
  );
}

/** A scene changes: one picture, where and when, a line or two; a tap moves on. */
function CutScene({ cut, art, onDone }: { cut: Cut3; art: string; onDone: () => void }) {
  const { CHAR } = useEpisode();
  const [i, setI] = useState(0);
  const held = useHeldSrc(cut.card);
  const src = cut.pic ? `${art}/${cut.pic}.webp` : held ?? null;
  useEffect(() => { play('notify'); buzz([40, 60, 40]); }, []);
  const l = cut.lines[Math.min(i, cut.lines.length - 1)];
  return (
    <div className="ms-fade fixed inset-0 z-[98] flex flex-col bg-black" onClick={() => { play('tap'); if (i < cut.lines.length - 1) setI(i + 1); else onDone(); }}>
      <div className="relative flex-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ (or a data URL from the server) with no text in it */}
        {src && <img src={src} alt="" className="ms-cut-zoom absolute inset-0 h-full w-full object-cover" />}
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.35),transparent_30%,transparent_55%,#000)]" />
        {(cut.place || cut.clock) && <p className="absolute left-5 top-[max(env(safe-area-inset-top),18px)] flex items-center gap-2 font-mono text-[12.5px] font-black tracking-[0.15em] text-white/85">
          {cut.clock && <span className="flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[#7fd8ff]"><Clock size={13} />{cut.clock}</span>}{cut.place}</p>}
      </div>
      {l && <div key={i} className="ms-fade-up mx-auto -mt-24 flex w-full max-w-[460px] items-start gap-3 px-5 pb-[max(env(safe-area-inset-bottom),28px)]">
        {l.who === 'sys' ? null : <Portrait id={l.who} expr={l.expr} size={44} />}
        <div className="min-w-0 flex-1">
          {l.who !== 'sys' && <p className="text-[12px] font-black text-[#7fd8ff]">{l.who === 'moa' ? '✦ ' : ''}{CHAR[l.who]?.name}</p>}
          <p className={`mt-1 break-keep font-bold leading-relaxed ${l.who === 'sys' ? 'text-[16px] text-white/80' : 'text-[16px]'}`}>{l.text}</p>
          <p className="mt-2 text-right text-[11px] font-bold text-white/40">{i + 1}/{cut.lines.length} ▸</p>
        </div>
      </div>}
    </div>
  );
}

/** A phone notification dropping in from the top, with a sound and a buzz; it goes by itself after a few seconds. */
function NotifyBanner({ note, onDone, onGo }: { note: Notify3; onDone: () => void; onGo?: () => void }) {
  useEffect(() => { play('notify'); buzz([40, 60, 40]); const t = window.setTimeout(onDone, 6000); return () => window.clearTimeout(t); }, [onDone]);
  return (
    <button type="button" onClick={() => (onGo ? onGo() : onDone())} className="ms-drop fixed inset-x-0 top-[max(env(safe-area-inset-top),10px)] z-[99] mx-auto flex w-[calc(100%-24px)] max-w-[440px] items-start gap-3 rounded-[20px] bg-[#1b2536]/95 p-3 text-left shadow-2xl ring-1 ring-white/15 backdrop-blur">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#7fd8ff] text-[#0b1220]"><MessageCircle size={18} /></span>
      <span className="min-w-0 flex-1"><span className="block text-[12px] font-black text-white/60">{note.from} · 지금</span>
        <span className="block break-keep text-[14px] font-bold leading-snug">{note.text}</span></span>
      {onGo && <ChevronRight size={18} className="mt-2 text-white/50" />}
    </button>
  );
}

function Curtain({ text, onDone }: { text: string; onDone: () => void }) {
  return (
    <div className="ms-fade fixed inset-0 z-[98] grid place-items-center bg-black p-8" onClick={onDone}>
      <p className="max-w-[420px] break-keep text-center text-[19px] font-black leading-[1.8] text-white/90">{text}</p>
    </div>
  );
}

const ENDING_NAMES: Record<string, string> = { true: 'TRUE END', normal: 'NORMAL END', normal2: 'NORMAL END', bad: 'BAD END', bad2: 'BAD END', bad3: 'BAD END', bad4: 'BAD END' };

/** After the report: which ending, the score, and the way back (the draft has no records board yet). */
function Result({ result, onReplay, onRestart }: { result: MsResult; onReplay: () => void; onRestart: () => void }) {
  return (
    <div className="mx-auto grid min-h-full w-full max-w-[460px] place-items-center px-6 py-10 text-center">
      <div>
        <p className="font-mono text-[11px] font-black tracking-[0.3em] text-[#7fd8ff]">{ENDING_NAMES[result.ending] ?? result.ending}{result.bonus ? ' · BONUS' : ''}</p>
        <p className="mt-2 text-[28px] font-black">「{result.script?.title ?? '사건 종결'}」</p>
        {result.script?.sub && <p className="mt-1 text-[13px] font-bold text-white/60">{result.script.sub}</p>}
        <p className="mt-5 font-mono text-[15px] font-black text-[#ffd56a]">{result.score.toLocaleString()}점</p>
        {result.script?.missed && <p className="mt-4 break-keep rounded-2xl bg-white/[0.06] p-3 text-[13px] font-bold leading-relaxed text-white/75">{result.script.missed}</p>}
        <div className="mt-6 grid gap-2">
          <button type="button" onClick={onReplay} className="ms-press rounded-xl bg-white/10 py-3 text-[14px] font-black">엔딩 다시 보기</button>
          <button type="button" onClick={onRestart} className="ms-press rounded-xl bg-[#7fd8ff] py-3 text-[14px] font-black text-[#0b1220]">처음부터 다시</button>
        </div>
        <p className="mt-6 text-[11.5px] font-bold text-white/40">초안이에요. 기록판과 엔딩 모음은 아직 없어요.</p>
      </div>
    </div>
  );
}
