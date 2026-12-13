"use client";

// 퍼즐 크라임 EP.3, the draft (owner only): the acts so far on the shared engine. The run lives on the server (useCrimeRun with
// 'ep3': ms_start · ms_try · ms_hint · ms_present), the notebook in this browser. The screen is the analyst's desk:
// the partner's last line, the next thing to do, and one tile per step (episode3's locks, in order). Every card, line
// and board comes with a lock's reveal; the public file knows only the steps (acts 2 and 3 by plain names, which the
// server's reveals replace). The report (Report2, judged by ms_report2) ends the run with one of the endings.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Check, ChevronRight, Clock, FlaskConical, Gavel, Lightbulb, Lock, MessageCircle, RotateCcw, X } from 'lucide-react';
import type { CharId, Clue, Ep3LockId, Ep3Reveal, Expr, HintTarget, LockId, LockSpec, ReportField2, Reveal } from '@/lib/missingStudy/types';
import { CardArtContext, cardArtLoader } from '@/lib/missingStudy/cardArt';
import { EpisodeProvider, useEpisode } from '@/lib/missingStudy/episodeContext';
import { ACT_TITLES3, CLOCK3, EPISODE3, INTRO_ART3, INTERROGATION_ART3, LOCKS3, actOf3 } from '@/lib/missingStudy/episode3';
import { type MsResult, msPresent, msReport2 } from '@/lib/missingStudy/client';
import { type LockFeedback, useCrimeRun } from '@/lib/missingStudy/useCrimeRun';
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

type Line = { who: CharId | 'sys'; text: string; expr?: Expr };

export default function SleeplessGame({ onExit }: { onExit: () => void }) {
  return <EpisodeProvider episode={EPISODE3}><Desk onExit={onExit} /></EpisodeProvider>;
}

function Desk({ onExit }: { onExit: () => void }) {
  const { CHAR } = useEpisode();
  const [talk, setTalk] = useState<Line[]>([]);
  const [curtain, setCurtain] = useState<string | null>(null);
  const onReveal = useCallback((_lock: LockId, r: Reveal) => {
    const e = r.ep3;
    if (e?.say?.length) setTalk((p) => [...p, ...e.say!]);
    if (e?.curtain) setCurtain(e.curtain);
  }, []);
  const run = useCrimeRun(EPISODE3.id, { onReveal });
  const { st, save, setSave, collect } = run;
  const wallet = useWallet(run.member && !!st?.member);
  // pictures the server keeps for held cards (ms_art), asked for once per run and card
  const runId = st?.run ?? null;
  const artLoader = useMemo(() => (runId ? cardArtLoader(runId) : null), [runId]);
  const [sheet, setSheet] = useState<Ep3LockId | null>(null);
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
    const out: Required<Pick<Ep3Reveal, 'boards' | 'matches' | 'choices' | 'phones' | 'forms' | 'slides' | 'patterns' | 'steps'>> = { boards: {}, matches: {}, choices: {}, phones: {}, forms: {}, slides: {}, patterns: {}, steps: {} };
    for (const r of Object.values(reveals)) {
      const e = r?.ep3;
      if (!e) continue;
      Object.assign(out.boards, e.boards); Object.assign(out.matches, e.matches); Object.assign(out.choices, e.choices); Object.assign(out.phones, e.phones);
      Object.assign(out.forms, e.forms); Object.assign(out.slides, e.slides); Object.assign(out.patterns, e.patterns); Object.assign(out.steps, e.steps);
    }
    return out;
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
  // acts 2 and 3 keep plain names in the public file: what a step is called comes from the server (Ep3Reveal.steps)
  const named = (l: LockSpec): LockSpec => { const n = ep3.steps[l.id]; return n ? { ...l, title: n.title, prompt: n.prompt } : l; };
  const steps = LOCKS3.filter((l) => solved.has(l.id) || ready(l.id)).map(named);
  const next = steps.find((l) => !l.optional && !solved.has(l.id));
  // while the next step waits on a statement, the clock stays at the last step done
  const at = (next?.id ?? [...LOCKS3].reverse().find((l) => solved.has(l.id))?.id ?? LOCKS3[0].id) as Ep3LockId;
  const now = CLOCK3[at];
  const act = actOf3(at);
  const cards = save.clues.map((id) => registry.get(id)).filter((c): c is Clue => !!c);
  const fresh = new Set(save.fresh);
  const sheets = st?.statements ?? [];

  const lastLine: Line = talk[talk.length - 1] ?? (st && !solved.has('door') ? { who: 'seoyun', text: EPISODE3.letter.ps } : { who: 'seoyun', text: next ? `다음은 「${next.title}」. 천천히 해.` : '여기까지 다 봤어.' });

  const tryLock = async (id: Ep3LockId, code: string): Promise<LockFeedback> => {
    const r = await run.tryLock(id, code);
    if (r.fb === 'open') { play('unlock'); buzz([10, 30, 10]); window.setTimeout(() => setSheet((s) => (s === id ? null : s)), 700); }
    return r.fb;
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
  const hintTargets = (): HintTarget[] => [...LOCKS3.filter((l) => l.kind !== 'look' && !solved.has(l.id) && ready(l.id)).map((l) => l.id as HintTarget), ...(sheets.length ? ['testimony' as HintTarget] : []), ...(reportFields ? ['report' as HintTarget] : [])];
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
    if (spec.kind === 'choice') { const ch = ep3.choices[spec.id]; return ch ? <ChoiceLock choice={ch} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 비교" />; }
    if (spec.kind === 'form') { const f = ep3.forms[spec.id]; return f ? <FormLock spec={spec} form={f} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 정리판" />; }
    if (spec.kind === 'slide') { const sl = ep3.slides[spec.id]; return sl ? <SlideLock spec={spec} slide={sl} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 시계판" />; }
    if (spec.kind === 'pattern') { const pt = ep3.patterns[spec.id]; return pt ? <PatternLock3 pattern={pt} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 잠금" />; }
    return <DraftGap what="이 화면" />;
  };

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
        {/* the partner's last line (N2: one next thing on screen) */}
        <button type="button" onClick={() => talk.length && setTalk((p) => p.slice(-6))} className="mt-2 flex w-full items-start gap-2.5 rounded-2xl bg-[#101c30] p-3 text-left ring-1 ring-white/10">
          {lastLine.who === 'sys' ? <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10"><MessageCircle size={18} /></span> : <Portrait id={lastLine.who} size={40} />}
          <span className="min-w-0 flex-1">
            <span className="block text-[11.5px] font-black text-[#7fd8ff]">{lastLine.who === 'sys' ? '알림' : `${lastLine.who === 'moa' ? '✦ ' : ''}${CHAR[lastLine.who]?.name}`}</span>
            <span className="mt-0.5 block break-keep text-[14px] font-bold leading-relaxed text-white/90">{lastLine.text}</span>
          </span>
        </button>

        {next && <button type="button" onClick={() => setSheet(next.id as Ep3LockId)} className="ms-press ms-hot mt-4 flex w-full items-center gap-3 rounded-2xl bg-[#7fd8ff] p-3.5 text-left text-[#0b1220]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0b1220]/10 text-[13px] font-black">다음</span>
          <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-black">{next.title}</span><span className="block truncate text-[12px] font-bold opacity-70">{next.prompt}</span></span>
          <ChevronRight size={20} />
        </button>}

        {reportFields && <button type="button" onClick={() => { play('tap'); setReport(true); }} className={`ms-press mt-3 flex w-full items-center gap-3 rounded-2xl p-3.5 text-left ring-1 ${next ? 'bg-[#1a1408] ring-[#d4b06a]/40' : 'ms-hot bg-[#d4b06a] text-[#1d160f] ring-[#d4b06a]'}`}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black/15"><Gavel size={18} /></span>
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-black">보고서 · 영장 신청</span>
            <span className="block text-[12px] font-bold opacity-70">누구를, 무엇으로. 내면 사건이 끝나요 (한 번뿐)</span></span>
          <ChevronRight size={20} />
        </button>}

        <p className="mt-6 text-[12px] font-black text-white/55">책상 위</p>
        <div className="mt-2 grid gap-2">
          {steps.map((l) => {
            const done = solved.has(l.id);
            return <button key={l.id} type="button" onClick={() => setSheet(l.id as Ep3LockId)} className={`ms-press flex items-center gap-3 rounded-2xl p-3 text-left ring-1 ${done ? 'bg-white/[0.04] ring-white/8' : 'bg-[#101c30] ring-[#7fd8ff]/30'}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${done ? 'bg-[#8ff0c0]/15 text-[#8ff0c0]' : 'bg-white/10 text-white/70'}`}>{done ? <Check size={17} /> : <Lock size={15} />}</span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[14px] font-black ${done ? 'text-white/55' : ''}`}>{l.title}{l.optional && <span className="ml-1.5 rounded-full bg-white/10 px-1.5 py-[1px] text-[10px] text-white/60">선택</span>}</span>
                <span className="block font-mono text-[11px] font-bold text-white/40">⏱ {CLOCK3[l.id as Ep3LockId]}</span>
              </span>
              <ChevronRight size={17} className="text-white/35" />
            </button>;
          })}
          {sheets.map((sh) => <button key={sh.who} type="button" onClick={() => setTalkTo(sh.who)} className="ms-press flex items-center gap-3 rounded-2xl bg-[#101c30] p-3 text-left ring-1 ring-[#ffd56a]/30">
            <Portrait id={sh.who} size={36} />
            <span className="min-w-0 flex-1"><span className="block text-[14px] font-black">진술 · {CHAR[sh.who]?.name}</span>
              <span className="block text-[11.5px] font-bold text-white/50">거짓 같은 말에 수첩의 카드를 내밀어요 · 깬 줄 {sh.lines.filter((x) => x.broken).length}</span></span>
            <ChevronRight size={17} className="text-white/35" />
          </button>)}
        </div>
        <button type="button" onClick={() => { if (window.confirm('처음부터 다시 할까요? 이 초안의 진행이 지워져요.')) void run.restart(); }} className="mx-auto mt-8 flex items-center gap-1 text-[12px] font-bold text-white/35"><RotateCcw size={12} />처음부터</button>
      </div>

      {spec && spec.kind === 'digits' && !solved.has(spec.id) && ep3.phones[spec.id]
        ? <PhoneLock spec={spec} phone={ep3.phones[spec.id]} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} onClose={() => setSheet(null)}
          onHint={() => { setHintError(null); setHintFor(spec.id as HintTarget); }} />
        : spec && <Sheet title={spec.title} onClose={() => setSheet(null)} onHint={!solved.has(spec.id) && spec.kind !== 'look' ? () => { setHintError(null); setHintFor(spec.id as HintTarget); } : undefined}>{sheetBody()}</Sheet>}

      {notebook && <Sheet title={`수첩 · 카드 ${cards.length}`} onClose={() => setNotebook(false)}>
        {cards.length ? <div className="grid grid-cols-2 gap-2">{[...cards].reverse().map((c) => <ClueTile key={c.id} clue={c} no={save.clues.indexOf(c.id) + 1} fresh={fresh.has(c.id)} pinned={save.pins[c.id]} onOpen={() => openCard(c)} />)}</div>
          : <p className="text-[13px] font-bold text-white/55">아직 모은 카드가 없어요.</p>}
      </Sheet>}

      {viewer && <ClueViewer clue={viewer} no={save.clues.indexOf(viewer.id) + 1} pinned={save.pins[viewer.id]} onClose={() => setViewer(null)}
        onPin={(who) => setSave((p) => { const pins = { ...p.pins }; if (who) pins[viewer.id] = who; else delete pins[viewer.id]; return { ...p, pins }; })} />}

      {talkTo && (() => { const sh = sheets.find((x) => x.who === talkTo); return sh ? <Interrogation sheet={sh} cards={cards} onPresent={present} onClose={() => setTalkTo(null)}
        onOpenCard={(id) => { const c = registry.get(id); if (c) openCard(c); }} picks={st.picks} lies={st.lies?.[talkTo]} backdrop={INTERROGATION_ART3} /> : null; })()}

      {hintFor && <HintSheet target={hintFor} setTarget={(t) => { setHintError(null); setHintFor(t); }} open={hintTargets().includes(hintFor) ? hintTargets() : [hintFor, ...hintTargets()]} texts={st.hints[hintFor] ?? []}
        tokens={st.tokens} member={run.member} pieces={wallet?.pieces ?? null} busy={hintBusy} error={hintError}
        onBuy={async (tier, pay) => { setHintBusy(true); setHintError(await run.buyHint(hintFor, tier, pay)); setHintBusy(false); }} onClose={() => setHintFor(null)} />}

      {report && reportFields && <div className="ms-root"><Report2 fields={reportFields} cards={cards} draft={draft} setDraft={setDraft} busy={reportBusy} onSubmit={submitReport}
        onBack={() => setReport(false)} onHint={() => { setHintError(null); setHintFor('report'); }} picks={null}
        heading="영장 신청" note="한 번 내면 사건이 끝나요. 고른 대로 엔딩이 이어져요." /></div>}

      {talk.length > 0 && <TalkOverlay lines={talk} onDone={() => setTalk([])} />}
      {curtain && talk.length === 0 && <Curtain text={curtain} onDone={() => setCurtain(null)} />}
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

function Shell({ children, onExit, bar }: { children: React.ReactNode; onExit: () => void; bar?: React.ReactNode }) {
  return (
    <div className="ms-root fixed inset-0 z-[90] flex flex-col overflow-hidden bg-[#070b14] text-white">
      <style>{MS_CSS}</style>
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

function TalkOverlay({ lines, onDone }: { lines: Line[]; onDone: () => void }) {
  const { CHAR } = useEpisode();
  const [i, setI] = useState(0);
  const l = lines[Math.min(i, lines.length - 1)];
  return (
    <div className="fixed inset-0 z-[97] flex items-end justify-center bg-black/55" onClick={() => { play('tap'); if (i < lines.length - 1) setI(i + 1); else onDone(); }}>
      <div key={i} className="ms-fade-up m-3 mb-[max(env(safe-area-inset-bottom),20px)] flex w-full max-w-[460px] items-start gap-3 rounded-[22px] bg-[#101c30] p-4 ring-1 ring-[#7fd8ff]/30">
        {l.who === 'sys' ? <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10"><MessageCircle size={20} /></span> : <Portrait id={l.who} expr={l.expr} size={48} />}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-black text-[#7fd8ff]">{l.who === 'sys' ? '알림' : `${l.who === 'moa' ? '✦ ' : ''}${CHAR[l.who]?.name}`}</p>
          <p className="mt-1 break-keep text-[15px] font-bold leading-relaxed">{l.text}</p>
          <p className="mt-2 text-right text-[11px] font-bold text-white/40">{i + 1}/{lines.length} ▸</p>
        </div>
      </div>
    </div>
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
