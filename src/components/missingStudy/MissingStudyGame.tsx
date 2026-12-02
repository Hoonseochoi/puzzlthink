"use client";

// 「사라진 퍼즐 작가의 서재」 — PUZZLTHINK ORIGINAL, a single-player mystery / escape episode.
// Flow: the letter → the study door (code) → look around the study (side puzzles: the laptop, page 99, the floor safe
// under the rug) → the book safe → the phone (pattern = 슬리더링크) → apps, the hidden album (노노그램), the secure
// folder (컬러 잇기), the scrap folder (스타배틀), parking and map (codes from evidence), the sea house's door (비나이로)
// → 유서 감정 → 결정적 증거 → 신고 → one of five endings. The server (ms_* RPCs) checks every code and sends what each lock reveals; the browser
// keeps what the player looked at and pinned (localStorage) and the run id, so a reload resumes.
import { dropLayer, forgetLayer, hasLayer, pushLayer } from '@/lib/backStack';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, Clock, House, Lightbulb, Menu, RotateCcw, Smartphone, Trophy, Volume2, VolumeX, Waves, X } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import AuthButton from '@/components/AuthButton';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import GameBackLink from '@/components/ui/GameBackLink';
import { useWallet, walletChanged } from '@/lib/pieceWallet';
import type { CharId, Clue, HintTarget, LockId, ReportField, Reveal, WatchView, ZoomId } from '@/lib/missingStudy/types';
import { DECISIVE, EPISODE, LOCK } from '@/lib/missingStudy/episode1';
import { type LocalSave, type MsState, clock, emptySave, loadSave, msCombine, msEvent, msFound, msHint, msPeek, msPing, msPresent, msPicks, msRedo, msReport, msSkip, msStart, msState, msTry, writeSave } from '@/lib/missingStudy/client';
import { isMuted, play, setMuted, buzz } from '@/lib/missingStudy/sfx';
import { StudyScene, Zoom } from './Study';
import { PhoneScreen, type AppId, type PhoneCtx } from './Phone';
import { CodeLock, type LockFeedback } from './Locks';
import { RecordsIcon, RecordsSheet } from './Records';
import { type CombineOutcome, ClueViewer, DeductionCutIn, ForgeryPanel, MomentCutIn, DoorScene, EndingPlayer, HintSheet, Intro, Magnifiers, NewClueToast, Notebook, RankingSheet, Report, ResultCard } from './Panels';
import { CaseExplain } from './Explain';
import { MS_CSS } from './motion';
import { Interrogation, type PresentOutcome } from './Interrogation';
import { WatchMoment } from './Watch';

type Tab = 'study' | 'phone' | 'notebook' | 'report' | 'ending' | 'explain' | 'result';
type Layer = 'zoom' | 'clue' | 'hint' | 'app' | 'menu' | 'ranking' | 'report' | 'talk';
const PUZZLE_KEYS = ['puzzlthink:missing-study:nono', 'puzzlthink:missing-study:vault', 'puzzlthink:missing-study:seadoor', 'puzzlthink:missing-study:stars'];

/** Cards a run holds from broken statements and caught moves of the culprit (they come back from the server). */
const extraCards = (s: MsState | null | undefined): Clue[] => [
  ...(s?.statements ?? []).flatMap((x) => x.lines.flatMap((l) => (l.gives ? [l.gives] : []))),
  ...(s?.watch ?? []).flatMap((w) => (w.card ? [w.card] : [])),
];
/** Cards a solved lock hands over the moment it opens, with no screen of their own to collect them later: its grants
 *  and the cards no `clue` inside its reveal points at (the laptop's search history, the 유서 감정 card…). A phone
 *  screen's cards are not here: they come into the notebook when the screen is shown. */
function atOnceIds(r: Reveal | undefined): string[] {
  if (!r) return [];
  const shown = new Set<string>();
  const walk = (o: unknown) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(walk); return; }
    for (const [k, v] of Object.entries(o)) { if (k === 'clue' && typeof v === 'string') shown.add(v); else if (k !== 'clues') walk(v); }
  };
  walk(r);
  return [...(r.grant ?? []), ...(r.clues ?? []).map((c) => c.id).filter((id) => !shown.has(id))];
}
/** The story's clock (11/16, minutes from midnight): it moves with the investigation, from 16:42 (the phone's time
 *  when the player arrives) to 23:40 at most, so the 05:12 high tide always stays ahead. Never a fail. */
const START_MIN = 16 * 60 + 42, TIDE_MIN = 24 * 60 + 5 * 60 + 12, MAX_STEP = 23 * 60 + 40 - START_MIN;
const storyMinute = (s: MsState | null) => START_MIN + (s ? Math.min(MAX_STEP, 14 * s.solved.length + 10 * (s.broken?.length ?? 0) + 4 * s.deductions.length + 6 * (s.events?.length ?? 0)) : 0);
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** A run worth asking about: something solved, found or combined, or more than a minute played. */
const hasProgress = (s: MsState) => s.solved.length > 0 || s.found.length > 0 || (s.deductions?.length ?? 0) > 0 || s.active_ms > 60_000;

export default function MissingStudyGame() {
  const { user, ready } = useAuth();
  const [save, setSaveState] = useState<LocalSave>(() => (typeof window === 'undefined' ? emptySave() : loadSave()));
  const [st, setSt] = useState<MsState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [askResume, setAskResume] = useState(false); // 시작하기 with a run in progress: 이어하기 or 처음부터
  const [locked, setLocked] = useState(false); // 퍼즐 크라임 is supporters-first: the server refused this player
  const [tab, setTabState] = useState<Tab>(() => (typeof window === 'undefined' ? 'study' : loadSave().tab ?? 'study'));
  const setTab = useCallback((t: Tab) => {
    setTabState(t);
    if (t === 'study' || t === 'phone' || t === 'notebook') setSaveState((p) => { const next = { ...p, tab: t }; writeSave(next); return next; });
  }, []);
  const [zoom, setZoom] = useState<{ id: ZoomId; origin: string } | null>(null);
  const [clueOpen, setClueOpen] = useState<string | null>(null);
  const [hintFor, setHintFor] = useState<HintTarget | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);
  const [app, setAppState] = useState<AppId | null>(null);
  const [menu, setMenu] = useState(false);
  const [ranking, setRanking] = useState(false);
  const [records, setRecords] = useState(false);
  const [toasts, setToasts] = useState<{ key: number; clue?: Clue; text?: string; bonus?: boolean }[]>([]);
  const [muted, setMute] = useState(() => (typeof window === 'undefined' ? false : isMuted()));
  const [idle, setIdle] = useState(false);
  const [idleLong, setIdleLong] = useState(false); // 25 s without a tap: the door scene points at the envelope
  const [reportBusy, setReportBusy] = useState(false);
  const [cutIn, setCutIn] = useState<CharId | null>(null);
  const [moment, setMoment] = useState<string | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  // 증거 수사 건너뛰기: open on a member's fresh replay (the server decides), and the confirm sheet
  const [skipRun, setSkipRun] = useState<string | null>(null); // the run the server said may skip
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [confirmRedo, setConfirmRedo] = useState(false); // 수사만 다시, from the result card
  const [doorNudge, setDoorNudge] = useState(false); // a few seconds at the study door: point at the envelope
  // the 신고 screen's choices per field (ms_picks), fetched each time the report opens
  const [picks, setPicks] = useState<Partial<Record<ReportField, string[]>> | null>(null);
  const [talk, setTalk] = useState<CharId | null>(null); // the 진술 screen open for this suspect
  const [shownWatch, setShownWatch] = useState<string | null>(null); // the culprit's move playing now
  const lastTouch = useRef(0);
  const syncedAt = useRef(0);
  const [clockMs, setClockMs] = useState(0); // the clock on screen (ticks locally between server syncs)

  // Every write keeps the opening letter in the notebook once it was read (a notebook reset for a new run, or restored
  // on another device, could lose it: it is not on the server). Put back silently, as the first card.
  const setSave = useCallback((f: (s: LocalSave) => LocalSave) => setSaveState((prev) => {
    let next = f(prev);
    if (next.letter && !next.clues.includes('letter')) next = { ...next, clues: ['letter', ...next.clues] };
    if (next !== prev) writeSave(next);
    return next;
  }), []);

  const stRef = useRef<MsState | null>(null);
  useEffect(() => { stRef.current = st; }, [st]);
  useEffect(() => { lastTouch.current = Date.now(); }, []);

  // ── The run: resume the saved one (the server hands back every reveal), or start one. ───────────────────────────
  const take = useCallback((s: MsState) => {
    setSt(s); syncedAt.current = Date.now();
    // The notebook is kept in this browser. Deductions always come back from the server. When this browser has no
    // notebook for the run (another device, another browser, storage cleared), the cards the server knows of come back
    // too: bonus cards found and every card the opened locks hold. Study cards are not on the server: look again.
    // A notebook that is there still takes back what was handed over at once but never landed in it (a lock opened on
    // another device, a tab closed right after a code): those cards have no screen to be collected from again, and
    // without them a solved 유서 감정 left the 필적 combinations out of reach for good.
    setSave((p) => {
      const revealed = [...Object.values(s.reveals ?? {}).flatMap((r) => [...(r?.grant ?? []), ...(r?.clues ?? []).map((c) => c.id)]), ...extraCards(s).map((c) => c.id)];
      const lost = p.run !== s.run || (revealed.length > 0 && !revealed.some((id) => p.clues.includes(id)));
      const handed = [...Object.values(s.reveals ?? {}).flatMap(atOnceIds), ...extraCards(s).map((c) => c.id)];
      const known = [...(lost ? [...(s.found ?? []), ...revealed] : handed), ...(s.deductions ?? []).map((c) => c.id)];
      const add = known.filter((id, i) => !p.clues.includes(id) && known.indexOf(id) === i);
      // the opening letter is the first card of any run past the door (it is not on the server)
      const letter = lost && s.solved.includes('door') && !p.clues.includes('letter');
      return p.run === s.run && !add.length && !letter ? p : { ...p, run: s.run, letter: p.letter || letter, clues: [...(letter ? ['letter'] : []), ...p.clues, ...add],
        fresh: lost ? p.fresh : [...p.fresh, ...add.filter((id) => !p.fresh.includes(id))] };
    });
  }, [setSave]);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      const saved = loadSave();
      if (saved.run) {
        const { data } = await msState(saved.run);
        if (!alive) return;
        if (data) { take(data); if (data.finished) setTab('result'); else if (hasProgress(data)) setAskResume(true); return; }
      }
      const { data, error: e } = await msStart(EPISODE.id, false);
      if (!alive) return;
      if (data) {
        // a new run for this browser (reset, another device): start its notebook clean first, then take what the server has
        if (saved.run && saved.run !== data.run) setSave((p) => ({ ...emptySave(), letter: p.letter, tips: p.tips, run: data.run }));
        take(data); if (data.finished) setTab('result'); else if (hasProgress(data)) setAskResume(true);
      }
      else if (e === 'puzzle_crime_locked') setLocked(true);
      else setError(e === 'offline' ? '서버에 연결할 수 없어요. 잠시 후 다시 열어 주세요.' : '게임을 불러오지 못했어요. 새로고침해 주세요.');
    })();
    return () => { alive = false; };
  }, [ready, user?.id, take, setSave, setTab]);

  // The sealed ??? list follows the cards: after any new card (found, revealed or combined), ask the server again.
  const runId = st?.run; const cardCount = save.clues.length; const solvedCount = st?.solved.length ?? 0; const brokenCount = st?.broken?.length ?? 0;
  useEffect(() => {
    if (!runId) return;
    const t = window.setTimeout(() => {
      msState(runId).then(({ data }) => { if (data) setSt((p) => (p && p.run === data.run ? { ...p, combinable: data.combinable, sealed: data.sealed, statements: data.statements, watch: data.watch, broken: data.broken, events: data.events } : p)); });
    }, 400);
    return () => window.clearTimeout(t);
  }, [runId, cardCount, solvedCount, brokenCount]);

  // Active time: a ping every 45 s while the page is in front (the server counts gaps of at most 2 minutes).
  useEffect(() => {
    if (!st || st.finished) return;
    const t = window.setInterval(() => {
      const base = stRef.current ? stRef.current.active_ms + stRef.current.penalty_ms : 0;
      setClockMs((prev) => Math.max(prev, base + Math.min(Date.now() - syncedAt.current, 120_000)));
      if (document.visibilityState === 'visible' && Date.now() - syncedAt.current > 45_000) {
        msPing(st.run).then(({ data }) => { if (data) { setSt((p) => (p ? { ...p, ...data } : p)); syncedAt.current = Date.now(); } });
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [st?.run, st?.finished]); // eslint-disable-line react-hooks/exhaustive-deps

  // A saved tab that is not open yet in this run (a fresh run after a replay) falls back to the study.

  // Spots not looked at glow after 20 s without a tap (no pixel hunting).
  useEffect(() => {
    const t = window.setInterval(() => { const q = Date.now() - lastTouch.current; setIdle(q > 20_000); setIdleLong(q > 25_000); }, 2000);
    const touch = () => { lastTouch.current = Date.now(); setIdle(false); setIdleLong(false); };
    window.addEventListener('pointerdown', touch);
    return () => { window.clearInterval(t); window.removeEventListener('pointerdown', touch); };
  }, []);

  const solved = useMemo(() => new Set<LockId>(st?.solved ?? []), [st?.solved]);
  const registry = useMemo(() => {
    const m = new Map<string, Clue>();
    for (const c of EPISODE.clues) m.set(c.id, c);
    for (const r of Object.values(st?.reveals ?? {})) for (const c of r?.clues ?? []) m.set(c.id, c);
    for (const c of st?.deductions ?? []) m.set(c.id, c);
    for (const c of extraCards(st)) m.set(c.id, c);
    return m;
  }, [st]);
  const clues = useMemo(() => save.clues.map((id) => registry.get(id)).filter((c): c is Clue => !!c), [save.clues, registry]);

  // ── Back gesture: one history entry while any layer is open; system back closes the top one. ─────────────────────
  // The entry lives on the shared back stack (src/lib/backStack.ts) with the game's 전체 모드 / exit guard, so closing
  // a layer pops only this entry and never reaches the exit guard underneath.
  const stack = useRef<Layer[]>([]);
  const guardId = useRef<number | null>(null);
  const closers = useRef<Record<Layer, () => void>>({
    zoom: () => setZoom(null), clue: () => setClueOpen(null), hint: () => setHintFor(null), app: () => setAppState(null),
    menu: () => setMenu(false), ranking: () => setRanking(false), report: () => setTab('notebook'), talk: () => setTalk(null),
  });
  const armGuard = useCallback(() => {
    if (guardId.current !== null && hasLayer(guardId.current)) return;
    const onPop = () => {
      // System back: close the top layer; keep an entry while more are open.
      guardId.current = null;
      const top = stack.current.pop();
      if (top) closers.current[top]();
      if (stack.current.length) guardId.current = pushLayer(onPop);
    };
    guardId.current = pushLayer(onPop);
  }, []);
  const openLayer = useCallback((l: Layer) => {
    stack.current = [...stack.current.filter((x) => x !== l), l];
    armGuard();
  }, [armGuard]);
  const closeLayer = useCallback((l: Layer) => {
    closers.current[l]();
    stack.current = stack.current.filter((x) => x !== l);
    if (!stack.current.length && guardId.current !== null) { dropLayer(guardId.current); guardId.current = null; }
  }, []);
  useEffect(() => () => { forgetLayer(guardId.current); guardId.current = null; }, []);
  const setApp = useCallback((a: AppId | null) => { if (a) { setAppState(a); openLayer('app'); } else closeLayer('app'); }, [openLayer, closeLayer]);

  // ── Toasts and clue collection ────────────────────────────────────────────────────────────────────────────────
  const toast = useCallback((t: { clue?: Clue; text?: string; bonus?: boolean }) => {
    const key = Date.now() + Math.random();
    setToasts((q) => [...q, { key, ...t }]);
    window.setTimeout(() => setToasts((q) => q.filter((x) => x.key !== key)), 2300);
  }, []);
  const collect = useCallback((ids: (string | undefined)[]) => {
    const fresh = ids.filter((id): id is string => !!id && registry.has(id) && !registry.get(id)!.bonus);
    if (!fresh.length) return;
    setSave((p) => {
      const add = fresh.filter((id, i) => !p.clues.includes(id) && fresh.indexOf(id) === i);
      if (!add.length) return p;
      add.forEach((id, i) => window.setTimeout(() => { toast({ clue: registry.get(id) }); play('clue'); buzz(12); }, i * 450));
      const turn = add.map((id) => registry.get(id)?.moment).find(Boolean);
      if (turn) window.setTimeout(() => { setMoment(turn); play('stamp'); buzz([30, 60, 30]); }, add.length * 450 + 300);
      return { ...p, clues: [...p.clues, ...add], fresh: [...p.fresh, ...add] };
    });
  }, [registry, setSave, toast]);
  // Cards a lock just revealed are collected once the registry has them (the reveal lands in state first).
  const pending = useRef<string[]>([]);
  useEffect(() => {
    if (!pending.current.length) return;
    const ready = pending.current.filter((id) => registry.has(id));
    if (!ready.length) return;
    pending.current = pending.current.filter((id) => !ready.includes(id));
    collect(ready);
  }, [registry, collect]);

  const found = useCallback(async (id: string) => {
    if (!st) return;
    const { data } = await msFound(st.run, id);
    if (!data?.ok) return;
    setSt((p) => (p ? { ...p, tokens: data.tokens, found: p.found.includes(id) ? p.found : [...p.found, id] } : p));
    setSave((p) => (p.clues.includes(id) ? p : { ...p, clues: [...p.clues, id], fresh: [...p.fresh, id] }));
    if (!data.again) {
      toast({ clue: registry.get(id), bonus: true }); play('token'); buzz([15, 30, 15]);
      const turn = registry.get(id)?.moment;
      if (turn) window.setTimeout(() => { setMoment(turn); play('stamp'); }, 900);
    }
  }, [st, registry, setSave, toast]);

  // ── Combining two cards into a deduction (server-checked) ─────────────────────────────────────────────────────
  const combine = useCallback(async (a: string, b: string): Promise<CombineOutcome> => {
    if (!st) return { status: 'none' };
    const { data } = await msCombine(st.run, a, b);
    if (!data) { toast({ text: '다시 시도해 주세요' }); return { status: 'none' }; }
    if (data.error === 'slow') return { status: 'slow' };
    if (!data.ok || !data.card) {
      if (data.penalty_ms !== undefined) setSt((p) => (p ? { ...p, penalty_ms: data.penalty_ms! } : p));
      play('wrong'); buzz([50, 30, 50]); return { status: 'none' };
    }
    const card = data.card;
    setSt((p) => (p ? { ...p, deductions: p.deductions.some((x) => x.id === card.id) ? p.deductions : [...p.deductions, card],
      sealed: p.sealed?.map((x) => (x.n === card.num ? { ...x, made: true } : x)) } : p));
    setSave((p) => (p.clues.includes(card.id) ? p : { ...p, clues: [...p.clues, card.id], fresh: [...p.fresh, card.id] }));
    // which cards still take part in an unmade combination: ask again now, so used-up cards leave the 조합 picker at once
    const run = st.run;
    void msState(run).then(({ data: v }) => { if (v) setSt((p) => (p && p.run === v.run ? { ...p, combinable: v.combinable, sealed: v.sealed } : p)); });
    if (data.again) return { status: 'again', id: card.id };
    play('unlock'); buzz([20, 40, 80]);
    if (card.moment) window.setTimeout(() => { setMoment(card.moment!); play('stamp'); }, 700);
    return { status: 'made', id: card.id };
  }, [st, toast, setSave]);

  // ── Locks ────────────────────────────────────────────────────────────────────────────────────────────────────
  const tryLock = useCallback(async (lock: LockId, code: string): Promise<LockFeedback> => {
    if (!st) return 'idle';
    const { data, error: e } = await msTry(st.run, lock, code);
    if (!data) { toast({ text: e === 'offline' ? '연결이 끊겼어요' : '다시 시도해 주세요' }); return 'idle'; }
    syncedAt.current = Date.now();
    if (data.error === 'slow') return 'slow';
    if (data.error) { toast({ text: data.error === 'locked' ? '아직 열 수 없어요' : '다시 시도해 주세요' }); return 'idle'; }
    if (!data.ok) { setSt((p) => (p ? { ...p, tokens: data.tokens, penalty_ms: data.penalty_ms, wrongs: data.wrongs ?? p.wrongs } : p)); return 'wrong'; }
    setSt((p) => (p ? { ...p, tokens: data.tokens, penalty_ms: data.penalty_ms, solved: p.solved.includes(lock) ? p.solved : [...p.solved, lock], reveals: { ...p.reveals, [lock]: data.reveal ?? {} } } : p));
    if (!data.again) {
      window.setTimeout(() => { toast({ text: `${data.reveal?.toast ?? `${LOCK[lock].title} 열림`} · 돋보기 +1` }); play('token'); }, 500);
      if (data.reveal?.grant?.length) window.setTimeout(() => collect(data.reveal!.grant!), 1300);
      // side puzzles in the study and the 유서 감정 hand their card over at once (the phone's apps collect when a screen is shown)
      const grants = new Set(data.reveal?.grant ?? []);
      pending.current.push(...atOnceIds(data.reveal).filter((id) => !grants.has(id)));
      if (lock === 'lockbox') window.setTimeout(() => { closeLayer('zoom'); setTab('phone'); }, 1500);
    } else {
      // already open (another device or tab): still hand over what this notebook may be missing
      pending.current.push(...atOnceIds(data.reveal));
    }
    return 'open';
  }, [st, toast, collect, closeLayer, setTab]);

  // ── 진술: a card held up against a statement line (server-checked) ─────────────────────────────────────────────
  const giveCard = useCallback((c: Clue, delay = 300) => {
    window.setTimeout(() => {
      setSave((p) => (p.clues.includes(c.id) ? p : { ...p, clues: [...p.clues, c.id], fresh: [...p.fresh, c.id] }));
      toast({ clue: c }); play('clue'); buzz(12);
    }, delay);
  }, [setSave, toast]);
  const present = useCallback(async (line: string, card: string): Promise<PresentOutcome> => {
    if (!st) return { status: 'none' };
    const { data } = await msPresent(st.run, line, card);
    if (!data) { toast({ text: '다시 시도해 주세요' }); return { status: 'none' }; }
    if (data.error === 'slow') return { status: 'slow' };
    if (data.error) { toast({ text: data.error === 'held' ? '가진 단서만 내밀 수 있어요' : '다시 시도해 주세요' }); return { status: 'none' }; }
    if (!data.ok || !data.react) {
      if (data.penalty_ms !== undefined) setSt((p) => (p ? { ...p, penalty_ms: data.penalty_ms! } : p));
      return { status: 'wrong', brush: data.brush ?? '…' };
    }
    const react = data.react, gives = data.gives ?? null;
    setSt((p) => (p ? { ...p, broken: p.broken?.includes(line) ? p.broken : [...(p.broken ?? []), line],
      statements: p.statements?.map((x) => ({ ...x, lines: x.lines.map((l) => (l.id === line ? { ...l, broken: true, react, gives: gives ?? undefined } : l)) })) } : p));
    if (gives && !data.again) giveCard(gives, 400);
    return { status: 'broken', react, gives };
  }, [st, toast, giveCard]);

  // ── The culprit's moves: caught on time (free) or late (+30 s); the card always ends up in the notebook ──────────
  const catchMove = useCallback(async (ev: WatchView, late: boolean) => {
    if (!st) return;
    const { data } = await msEvent(st.run, ev.id, late);
    setShownWatch(null);
    if (!data?.ok || !data.card) { if (!data) toast({ text: '연결이 끊겼어요' }); return; }
    const card = data.card;
    setSt((p) => (p ? { ...p, penalty_ms: data.penalty_ms ?? p.penalty_ms, events: p.events?.includes(ev.id) ? p.events : [...(p.events ?? []), ev.id],
      watch: p.watch?.map((w) => (w.id === ev.id ? { ...w, done: true, card } : w)) } : p));
    if (!data.again) { giveCard(card, 200); if (card.moment) window.setTimeout(() => { setMoment(card.moment!); play('stamp'); }, 1400); }
  }, [st, toast, giveCard]);
  const talkSheet = talk ? st?.statements?.find((x) => x.who === talk) : undefined;
  // lines seen on a 진술 screen lose their "새 진술" badge (follow-up lines that appear while it is open count too)
  const markHeard = useCallback((who: CharId) => {
    const ids = st?.statements?.find((x) => x.who === who)?.lines.map((l) => l.id) ?? [];
    setSave((p) => { const have = p.heard ?? []; const add = ids.filter((id) => !have.includes(id)); return add.length ? { ...p, heard: [...have, ...add] } : p; });
  }, [st?.statements, setSave]);
  const closeTalk = useCallback(() => { if (talk) markHeard(talk); closeLayer('talk'); }, [closeLayer, markHeard, talk]);
  const openFromTalk = useCallback((id: string) => {
    setClueOpen(id); openLayer('clue'); play('flip');
    setSave((p) => ({ ...p, fresh: p.fresh.filter((x) => x !== id) }));
    const m = registry.get(id)?.moment; if (m) window.setTimeout(() => setMoment(m), 600);
  }, [openLayer, setSave, registry]);
  const nextMove = st?.watch?.find((w) => !w.done);
  const quiet = !!st && !st.finished && !askResume && !zoom && !clueOpen && !hintFor && !menu && !talk && !moment && !cutIn && (tab === 'study' || tab === 'phone' || tab === 'notebook');
  useEffect(() => {
    if (!nextMove || !quiet || shownWatch) return;
    const t = window.setTimeout(() => { setShownWatch(nextMove.id); }, 1800);
    return () => window.clearTimeout(t);
  }, [nextMove?.id, quiet, shownWatch]); // eslint-disable-line react-hooks/exhaustive-deps
  const playingMove = shownWatch ? st?.watch?.find((w) => w.id === shownWatch && !w.done) : undefined;
  const storyNow = storyMinute(st);

  // ── Hints ────────────────────────────────────────────────────────────────────────────────────────────────────
  const wallet = useWallet(!!user && !!st?.member);
  const decisive = !!st?.deductions.some((c) => c.id === DECISIVE);
  const hintTargets = useMemo<HintTarget[]>(() => {
    const open = EPISODE.locks.filter((l) => !solved.has(l.id) && l.requires.every((r) => solved.has(r as LockId))).sort((a, b) => Number(!!a.optional) - Number(!!b.optional)).map((l) => l.id as HintTarget);
    if (solved.has('forgery') && !decisive) open.unshift('decisive');
    if (st?.statements?.length) open.push('testimony');
    return solved.has('phone') ? [...open, 'report'] : open;
  }, [solved, decisive, st?.statements?.length]);
  const openHint = useCallback((t?: HintTarget) => { setHintError(null); setHintFor(t ?? hintTargets[0] ?? 'report'); openLayer('hint'); }, [hintTargets, openLayer]);
  const buyHint = async (tier: number, pay: 'token' | 'piece') => {
    if (!st || !hintFor) return;
    setHintBusy(true); setHintError(null);
    const { data } = await msHint(st.run, hintFor, tier, pay);
    setHintBusy(false);
    if (!data) { setHintError('다시 시도해 주세요'); return; }
    if (!data.ok) { setHintError({ tokens: '돋보기가 모자라요', funds: '피스가 모자라요', signin: '로그인하면 피스로 살 수 있어요', order: '앞 단계를 먼저 보세요' }[data.error as string] ?? '다시 시도해 주세요'); return; }
    play('clue');
    setSt((p) => (p ? { ...p, tokens: data.tokens, hints: { ...p.hints, [hintFor]: data.texts ?? [] } } : p));
    if (pay === 'piece') walletChanged();
  };

  // ── 타임라인 conclusions: covered until the player pays a hint (server: ms_peek) ──────────────────────────────────
  const [peeks, setPeeks] = useState<string[]>([]);
  const peekRun = st?.run;
  useEffect(() => {
    if (!peekRun) return;
    let live = true;
    void msPeek(peekRun, null).then(({ data }) => { if (live && data?.ok) setPeeks(data.peeks); });
    return () => { live = false; };
  }, [peekRun]);
  const buyPeek = async (id: string, pay: 'token' | 'piece'): Promise<string | null> => {
    if (!st) return '다시 시도해 주세요';
    const { data } = await msPeek(st.run, id, pay);
    if (!data) return '다시 시도해 주세요';
    if (Array.isArray(data.peeks)) setPeeks(data.peeks);
    setSt((p) => (p ? { ...p, tokens: data.tokens ?? p.tokens } : p));
    if (!data.ok) return ({ tokens: '돋보기가 모자라요', funds: '피스가 모자라요', signin: '로그인하면 피스로 볼 수 있어요', done: '이미 끝난 사건이에요' } as Record<string, string>)[data.error as string] ?? '다시 시도해 주세요';
    play('clue');
    if (pay === 'piece') walletChanged();
    return null;
  };

  // ── Report and ending ────────────────────────────────────────────────────────────────────────────────────────
  const submitReport = async () => {
    if (!st) return;
    const d = save.draft ?? {};
    if (!d.nature) return;
    setReportBusy(true);
    if (d.culprit && (d.nature === 'plan' || d.nature === 'murdered')) setCutIn(d.culprit as CharId);
    const started = Date.now();
    const { data } = await msReport(st.run, { nature: d.nature, culprit: d.culprit, motive: d.motive, place: d.place, drawer: d.drawer }, d.evidence ?? {});
    setReportBusy(false);
    if (!data) { setCutIn(null); toast({ text: '신고를 보내지 못했어요. 다시 눌러 주세요.' }); return; }
    // let the cut-in play out before the ending
    await new Promise((r) => window.setTimeout(r, Math.max(0, 2600 - (Date.now() - started))));
    setCutIn(null);
    stack.current = stack.current.filter((x) => x !== 'report');
    setSt((p) => (p ? { ...p, finished: true, result: data, tokens: data.tokens } : p));
    setTab('ending');
  };
  // 증거 수사 건너뛰기: offered on a fresh run (nothing solved) of a member who already finished the episode once.
  const fresh = !!st && !st.finished && st.solved.length === 0;
  useEffect(() => {
    if (!user || !fresh || !st) return;
    let alive = true;
    const run = st.run;
    void msSkip(run, true).then(({ data }) => { if (alive) setSkipRun(data?.ok && !data.skipped ? run : null); });
    return () => { alive = false; };
  }, [user, fresh, st?.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const canSkip = !!user && fresh && !!st && skipRun === st.run;
  const skip = async () => {
    setConfirmSkip(false);
    if (!st) return;
    const { data } = await msSkip(st.run);
    if (!data?.ok || !data.state) { toast({ text: '건너뛰지 못했어요. 다시 눌러 주세요.' }); return; }
    const s = data.state;
    take(s);
    // the whole case in the notebook: the study's cards, every lock's, every deduction, statement and caught move
    const all = [...EPISODE.clues.map((c) => c.id), ...Object.values(s.reveals ?? {}).flatMap((r) => [...(r?.grant ?? []), ...(r?.clues ?? []).map((c) => c.id)]),
      ...(s.deductions ?? []).map((c) => c.id), ...extraCards(s).map((c) => c.id)];
    setSave((p) => {
      const add = all.filter((id, i) => !p.clues.includes(id) && all.indexOf(id) === i);
      return { ...p, letter: true, skipped: true, clues: [...p.clues, ...add], tips: [...new Set([...p.tips, 'study', 'phone', 'talk'])] };
    });
    setSkipRun(null); openLayer('report'); setTab('report'); play('whoosh');
  };
  useEffect(() => {
    if (tab !== 'report' || !st) return;
    let alive = true;
    void msPicks(st.run).then(({ data }) => { if (alive) setPicks(data?.ok && data.picks ? data.picks : null); });
    return () => { alive = false; };
  }, [tab, st?.run, st?.deductions.length, st?.solved.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // 수사만 다시: the finished run goes on as a new run with everything it had (server: ms_redo); this notebook stays as it is
  const redo = async () => {
    setConfirmRedo(false);
    if (!st) return;
    const { data } = await msRedo(st.run);
    if (!data?.ok || !data.state) { toast({ text: data?.error === 'used' ? '이 판은 이미 이어서 수사했어요' : '이어서 수사하지 못했어요. 다시 눌러 주세요.' }); return; }
    const s = data.state;
    setSave((p) => ({ ...p, run: s.run }));
    setClockMs(s.active_ms + s.penalty_ms); take(s); setTab('notebook'); setAppState(null); play('whoosh');
    window.setTimeout(() => toast({ text: '수사를 이어 가요 · 증거를 다시 맞춰 신고하세요' }), 400);
  };
  const restart = async () => {
    setConfirmRestart(false); closeLayer('menu');
    const { data } = await msStart(EPISODE.id, true);
    if (!data) { toast({ text: '다시 시작하지 못했어요' }); return; }
    PUZZLE_KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } });
    setSave((p) => ({ ...emptySave(), run: data.run, tips: p.tips }));
    setClockMs(0); take(data); setTab('study'); setAppState(null); play('whoosh');
  };

  // ── Where the player is and what to do next ────────────────────────────────────────────────────────────────
  const stage: 'loading' | 'intro' | 'door' | 'play' = !st ? 'loading' : !save.letter && !solved.has('door') ? 'intro' : !solved.has('door') ? 'door' : 'play';
  // At the door, the first thing to do shows within seconds: the envelope glows and a line says to look at it (most who
  // left the game never got past this screen, and they left within the first minute)
  useEffect(() => {
    if (stage !== 'door') return;
    const t = window.setTimeout(() => setDoorNudge(true), 4000);
    return () => window.clearTimeout(t);
  }, [stage]);
  const phoneLocks: LockId[] = ['album', 'vault', 'parking', 'map', 'scrap'];
  const goal = (() => {
    if (!st) return '';
    if (st.finished) return '사건 종결';
    if (!solved.has('door')) return '서재 문을 여세요';
    if (!solved.has('lockbox')) return '작가의 휴대폰을 찾으세요';
    if (!solved.has('phone')) return '휴대폰 잠금 패턴을 푸세요';
    const left = phoneLocks.filter((l) => !solved.has(l));
    if (left.length) return `휴대폰 속 잠긴 곳을 여세요 (${phoneLocks.length - left.length}/${phoneLocks.length})`;
    if (!solved.has('forgery')) return '결정적 증거를 찾으세요 · 그 유서, 정말 작가가 썼을까';
    if (!decisive) return '결정적 증거를 찾으세요 · 유서를 쓴 손은 누구의 것인가';
    return '범인을 밝혀 신고하세요';
  })();
  // The clock on screen: the server's active time + penalties, ticking locally between syncs; never runs backwards.
  const elapsed = st?.finished ? (st.result?.time_ms ?? clockMs) : Math.max(clockMs, st ? st.active_ms + st.penalty_ms : 0);

  const held = useMemo(() => new Set(save.clues), [save.clues]);
  const phoneCtx: PhoneCtx | null = st?.reveals.phone?.phone ? {
    phone: st.reveals.phone.phone, reveals: st.reveals, solved, wrongs: st.wrongs, collect, tryLock, hint: (t) => openHint(t), held,
  } : null;

  const openZoom = (id: ZoomId, origin: string) => {
    play('open'); buzz(8);
    setZoom({ id, origin }); openLayer('zoom');
    setSave((p) => (p.seen.includes(id) ? p : { ...p, seen: [...p.seen, id] }));
  };
  const goTab = (t: Tab) => {
    if (t === tab) return;
    play('tap');
    if (app) closeLayer('app');
    if (t === 'report') { openLayer('report'); setTab('report'); return; }
    if (tab === 'report') stack.current = stack.current.filter((x) => x !== 'report');
    setTab(t);
  };
  const tip = (id: string, text: string) => (!save.tips.includes(id) ? <Tip text={text} onClose={() => setSave((p) => ({ ...p, tips: [...p.tips, id] }))} /> : null);

  const viewer = clueOpen ? registry.get(clueOpen) : null;
  // A saved 휴대폰 tab in a run where the phone is not found yet (a replay) shows the study.
  const view: Tab = tab === 'phone' && !solved.has('lockbox') ? 'study' : tab;
  const playing = stage === 'play' && (view === 'study' || view === 'phone' || view === 'notebook');

  return (
    <div className="ms-root fixed inset-0 z-[70] flex break-keep flex-col overflow-hidden bg-[#1a1410] text-[#f3e7d0]" style={{ backgroundImage: 'radial-gradient(120% 70% at 50% 0%, #3a2a1c 0%, #1a1410 60%)' }}>
      <style>{MS_CSS}</style>
      {/* top bar: back · title + goal · magnifiers · clock · menu */}
      {tab !== 'ending' && tab !== 'explain' && <header className="relative z-20 flex shrink-0 items-center gap-2 px-2 pb-1.5 pt-[max(env(safe-area-inset-top),8px)]">
        <GameBackLink href="/missing-study" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/8 text-[#f3e7d0]/80 active:scale-95"><ArrowLeft size={20} /></GameBackLink>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10.5px] font-black tracking-[0.18em] text-[#e0a43a]">사라진 퍼즐 작가의 서재</p>
          <p key={goal} className="ms-fade-up line-clamp-2 text-[12.5px] font-black leading-[1.25]"><span className="mr-1 rounded bg-[#e0a43a] px-1 text-[10px] text-[#2b2118]">목표</span>{goal || '불러오는 중…'}</p>
        </div>
        {st && <Magnifiers n={st.tokens} />}
        {st && <span className="hidden items-center gap-1 font-mono text-[12px] font-black text-[#f3e7d0]/60 min-[380px]:flex"><Clock size={12} />{clock(elapsed)}</span>}
        <button type="button" onClick={() => { setMenu(true); openLayer('menu'); play('tap'); }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/8 active:scale-95" aria-label="메뉴"><Menu size={20} /></button>
      </header>}
      {st && solved.has('phone') && !st.finished && (tab === 'study' || tab === 'phone' || tab === 'notebook') && <TideStrip now={storyNow} />}

      <main className="relative z-10 min-h-0 flex-1">
        {locked ? <Center><div className="flex max-w-[300px] flex-col items-center gap-3 text-center">
            <span className="rounded-full bg-[#1f7a4d] px-3 py-1 text-[11px] font-black tracking-widest text-white">회원 무료 공개</span>
            <p className="break-keep text-[14px] font-bold leading-relaxed">퍼즐 크라임 EP.1은 로그인한 회원이면 누구나 무료로 플레이할 수 있어요.</p>
            <GameBackLink href="/missing-study" className="rounded-full bg-[#e0a43a] px-5 py-3 text-[14px] font-black text-[#2b2118]">안내 보기</GameBackLink>
          </div></Center>
          : error ? <Center><p className="max-w-[300px] text-center text-[14px] font-bold">{error}</p></Center>
          : stage === 'loading' ? <Center><p className="ms-blink text-[13px] font-bold text-[#f3e7d0]/60">서재 불을 켜는 중…</p></Center>
          : stage === 'intro' ? <Intro onDone={() => { collect(['letter']); setSave((p) => ({ ...p, letter: true })); play('whoosh'); }} />
          : stage === 'door' ? <DoorScene>
              {/* the envelope first: it holds the way in, the keypad comes after */}
              <DoorEnvelope nudge={(doorNudge && stage === 'door') || idleLong || (st?.wrongs.door ?? 0) >= 2} onOpen={() => { setClueOpen('letter'); openLayer('clue'); play('flip'); }} onHint={() => openHint('door')} />
              <CodeLock spec={LOCK.door} wrongs={st?.wrongs.door ?? 0} onSubmit={(c) => tryLock('door', c)} />
              {canSkip && <SkipButton onClick={() => setConfirmSkip(true)} />}
            </DoorScene>
          : view === 'study' ? <div className="flex h-full flex-col items-center justify-center px-2 pb-[84px]">
              <StudyScene seen={save.seen} onOpen={openZoom} boxOpen={solved.has('lockbox')} idle={idle} />
              {tip('study', '물건을 눌러 살펴보세요. 모은 단서는 아래 「사건 노트」에 쌓여요. 막히면 「힌트」.')}
            </div>
          : view === 'phone' ? <div className="h-full px-2 pb-[84px] pt-1">
              <PhoneScreen ctx={phoneCtx} app={app} setApp={setApp} now={solved.has('phone') ? hhmm(storyNow) : undefined} locked={!solved.has('phone')} onUnlockCode={(code) => { void tryLock('phone', code); }} />
              {solved.has('phone') && !app && tip('phone', '앱을 열어 그날 밤의 일을 알아내세요. 잠긴 앱은 서재와 휴대폰 속 단서로 열려요.')}
              {solved.has('phone') && !app && save.tips.includes('phone') && !!st?.statements?.length && tip('talk', '용의자를 대질해 보세요 — 진술에 모순되는 증거를 내밀어요. 「사건 노트」 › 「용의자」에서 사진을 누르면 돼요.')}
            </div>
          : view === 'notebook' ? <Notebook clues={clues} fresh={save.fresh} pins={save.pins} sealed={st?.sealed} combinable={st?.combinable} onCombine={combine} statements={st?.statements} heard={save.heard} onTalk={(who) => { setTalk(who); openLayer('talk'); play('open'); markHeard(who); }}
              peek={st ? { ids: peeks, all: st.finished, tokens: st.tokens, member: !!user && st.member, pieces: wallet?.pieces ?? null, buy: buyPeek } : undefined} onOpen={(id) => { setClueOpen(id); openLayer('clue'); play('flip'); setSave((p) => ({ ...p, fresh: p.fresh.filter((x) => x !== id) })); }}
              canReport={solved.has('phone') && !st?.finished} onReport={() => goTab('report')} />
          : tab === 'report' ? <Report clues={clues} picks={picks} decisive={DECISIVE} draft={save.draft ?? {}} setDraft={(d) => setSave((p) => ({ ...p, draft: d }))} busy={reportBusy} onSubmit={submitReport} onBack={() => closeLayer('report')} onHint={() => openHint('report')} />
          : tab === 'ending' && st?.result ? <EndingPlayer result={st.result} onDone={() => { setTab(st.result?.script.explain?.length ? 'explain' : 'result'); play('unlock'); }} />
          : tab === 'explain' && st?.result?.script.explain?.length ? <CaseExplain pages={st.result.script.explain} onDone={() => { setTab('result'); play('unlock'); }} />
          : tab === 'result' && st?.result ? <ResultCard result={st.result} member={!!st.member} skipped={!!save.skipped && save.run === st.run} onReplay={() => setConfirmRestart(true)} onRanking={() => { setRanking(true); openLayer('ranking'); }}
              onRedo={user && st.member && st.result.ending !== 'true' ? () => setConfirmRedo(true) : undefined}
              onExplain={st.result.script.explain?.length ? () => setTab('explain') : undefined} />
          : null}
      </main>

      {/* bottom dock, in thumb reach */}
      {playing && <nav className="fixed inset-x-0 bottom-0 z-[76] flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),10px)]">
        <div className="grid w-full max-w-[460px] grid-cols-4 gap-1 rounded-[22px] bg-[#0f0b08]/90 p-1.5 shadow-[0_-8px_30px_rgba(0,0,0,.5)] ring-1 ring-white/10 backdrop-blur">
          <DockBtn on={view === 'study'} onClick={() => goTab('study')} icon={<House size={20} />} label="서재" />
          <DockBtn on={view === 'phone'} onClick={() => goTab('phone')} icon={<Smartphone size={20} />} label="휴대폰" disabled={!solved.has('lockbox')} />
          <DockBtn on={view === 'notebook'} onClick={() => goTab('notebook')} icon={<BookOpen size={20} />} label="사건 노트" badge={save.fresh.length} />
          <DockBtn on={false} onClick={() => openHint()} icon={<Lightbulb size={20} />} label="힌트" />
        </div>
      </nav>}

      {zoom && st && <Zoom id={zoom.id} origin={zoom.origin} onClose={() => closeLayer('zoom')} collect={collect} found={found} foundIds={st.found} solved={solved as Set<string>}
        tryLock={(l, c) => tryLock(l, c)} wrongs={(l) => st.wrongs[l] ?? 0} onHint={(t) => openHint(t)} reveals={st.reveals} />}
      {viewer && <ClueViewer clue={viewer} titleOf={(id) => registry.get(id)?.title ?? id} no={save.clues.indexOf(viewer.id) + 1} pinned={save.pins[viewer.id]} onClose={() => closeLayer('clue')}
        extra={viewer.id === 'fake-note' && solved.has('phone') && st && !st.finished ? <ForgeryPanel solved={solved.has('forgery')} wrongs={st.wrongs.forgery ?? 0} onSubmit={(c) => tryLock('forgery', c)} onHint={() => openHint('forgery')} /> : undefined}
        onPin={(who: CharId | null) => setSave((p) => { const pins = { ...p.pins }; if (who) pins[viewer.id] = who; else delete pins[viewer.id]; return { ...p, pins }; })} />}
      {hintFor && st && <HintSheet target={hintFor} setTarget={(t) => { setHintFor(t); setHintError(null); }} open={hintTargets.includes(hintFor) ? hintTargets : [hintFor, ...hintTargets]} texts={st.hints[hintFor] ?? []}
        tokens={st.tokens} member={!!user && st.member} pieces={wallet?.pieces ?? null} busy={hintBusy} error={hintError} onBuy={buyHint} onClose={() => closeLayer('hint')} />}
      {ranking && <RankingSheet onClose={() => closeLayer('ranking')} />}
      {records && <RecordsSheet onClose={() => setRecords(false)} />}
      {menu && <Sheet onClose={() => closeLayer('menu')}>
        <div className="space-y-2">
          <MenuRow onClick={() => { const m = !muted; setMute(m); setMuted(m); if (!m) play('tap'); }} icon={muted ? <VolumeX size={18} /> : <Volume2 size={18} />} label={muted ? '소리 · 진동 꺼짐' : '소리 · 진동 켜짐'} />
          <MenuRow onClick={() => { closeLayer('menu'); window.setTimeout(() => { setRanking(true); openLayer('ranking'); }, 0); }} icon={<Trophy size={18} />} label="랭킹" />
          <MenuRow onClick={() => { closeLayer('menu'); window.setTimeout(() => setRecords(true), 0); }} icon={<RecordsIcon size={18} />} label="기록 · 엔딩 컬렉션" />
          <MenuRow onClick={() => setConfirmRestart(true)} icon={<RotateCcw size={18} />} label="처음부터 다시 하기" />
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white/5 p-3"><GameUpdates game="missing_study" /><BugReport /><span className="ml-auto"><AuthButton /></span></div>
          <p className="px-1 text-[11px] font-bold text-[#f3e7d0]/45">진행은 자동으로 저장돼요. {st?.member ? '로그인한 계정에 이어서 저장돼요.' : '로그인하면 다른 기기에서도 이어 하고 랭킹에 올라가요.'}</p>
        </div>
      </Sheet>}
      {askResume && st && !st.finished && <div className="fixed inset-0 z-[99] flex items-center justify-center bg-black/75 p-6">
        <div role="dialog" aria-modal="true" className="ms-fade-up w-full max-w-[340px] rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10">
          <p className="text-[17px] font-black">이어서 할까요?</p>
          <p className="mt-1 break-keep text-[13px] font-bold leading-relaxed text-[#f3e7d0]/60">저장된 수사 기록이 있어요 · 푼 잠금 {st.solved.length}개 · 단서 {save.clues.length}장 · {clock(st.active_ms)}</p>
          <button type="button" onClick={() => setAskResume(false)} className="ms-press mt-4 w-full rounded-2xl bg-[#e0a43a] py-3.5 text-[15px] font-black text-[#231a14]">이어하기</button>
          <button type="button" onClick={() => { setAskResume(false); setConfirmRestart(true); }} className="ms-press mt-2 w-full rounded-2xl bg-white/10 py-3 text-[14px] font-black text-[#f3e7d0]/85">처음부터 다시 하기</button>
          <p className="mt-2 break-keep text-[11px] font-bold text-[#f3e7d0]/45">처음부터 다시 하면 이전 진행 내용은 삭제돼요.</p>
        </div>
      </div>}
      {confirmRestart && <div className="fixed inset-0 z-[99] flex items-center justify-center bg-black/75 p-6" onClick={() => setConfirmRestart(false)}>
        <div className="w-full max-w-[340px] rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
          <p className="text-[17px] font-black">처음부터 다시 할까요?</p>
          <p className="mt-1 text-[13px] font-bold text-[#f3e7d0]/60">처음부터 다시 하면 이전 진행 내용은 삭제돼요. 랭킹에는 처음 푼 기록만 남아요.</p>
          <div className="mt-4 flex gap-2"><button type="button" onClick={() => setConfirmRestart(false)} className="flex-1 rounded-2xl bg-white/10 py-3 font-black">취소</button><button type="button" onClick={restart} className="flex-1 rounded-2xl bg-[#d0473f] py-3 font-black text-white">삭제하고 다시 시작</button></div>
        </div>
      </div>}
      {confirmSkip && <div className="fixed inset-0 z-[99] flex items-center justify-center bg-black/75 p-6" onClick={() => setConfirmSkip(false)}>
        <div className="w-full max-w-[340px] rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
          <p className="text-[17px] font-black">증거 수사를 건너뛸까요?</p>
          <p className="mt-1 break-keep text-[13px] font-bold text-[#f3e7d0]/60">모든 자물쇠가 열리고 모든 증거·진술·추리가 풀린 채로 바로 신고 단계로 가요.</p>
          <p className="mt-2 rounded-xl bg-[#d0473f]/20 py-2 text-[14px] font-black text-[#ff9a8a]">+30분이 추가됩니다</p>
          <p className="mt-2 break-keep text-[11.5px] font-bold text-[#f3e7d0]/45">재도전 기록으로 남고, 등급은 B까지예요. 되돌릴 수 없어요.</p>
          <div className="mt-4 flex gap-2"><button type="button" onClick={() => setConfirmSkip(false)} className="flex-1 rounded-2xl bg-white/10 py-3 font-black">취소</button><button type="button" onClick={() => { void skip(); }} className="flex-1 rounded-2xl bg-[#d0473f] py-3 font-black text-white">건너뛰기</button></div>
        </div>
      </div>}
      {confirmRedo && <div className="fixed inset-0 z-[99] flex items-center justify-center bg-black/75 p-6" onClick={() => setConfirmRedo(false)}>
        <div role="dialog" aria-modal="true" className="w-full max-w-[340px] rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
          <p className="text-[17px] font-black">수사만 다시 할까요?</p>
          <p className="mt-1 break-keep text-[13px] font-bold leading-relaxed text-[#f3e7d0]/65">푼 잠금, 모은 단서, 추리와 진술은 그대로예요. 서재 문부터가 아니라 지금 수사에서 이어 가며, 증거를 다시 맞춰 신고할 수 있어요.</p>
          <p className="mt-2 rounded-xl bg-[#d0473f]/20 py-2 text-[14px] font-black text-[#ff9a8a]">시간은 이어서 흐르고 +5분</p>
          <p className="mt-2 break-keep text-[11.5px] font-bold text-[#f3e7d0]/45">새 판으로 기록돼요. 랭킹에는 처음 푼 기록만 남고, 추리 랭킹에서는 재도전으로 세요.</p>
          <div className="mt-4 flex gap-2"><button type="button" onClick={() => setConfirmRedo(false)} className="flex-1 rounded-2xl bg-white/10 py-3 font-black">취소</button><button type="button" onClick={() => { void redo(); }} className="flex-1 rounded-2xl bg-[#e0a43a] py-3 font-black text-[#2b2118]">이어서 수사</button></div>
        </div>
      </div>}
      {talkSheet && <Interrogation sheet={talkSheet} cards={clues} onPresent={present} onClose={closeTalk} onOpenCard={openFromTalk} />}
      {playingMove && <WatchMoment key={playingMove.id} ev={playingMove} onCatch={(late) => { void catchMove(playingMove, late); }} />}
      {cutIn && <DeductionCutIn who={cutIn} />}
      {moment && <MomentCutIn text={moment} onClose={() => setMoment(null)} />}
      {toasts.slice(0, 1).map((t) => t.clue ? <NewClueToast key={t.key} clue={t.clue} bonus={t.bonus} /> : (
        <div key={t.key} className="ms-toast pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),10px)] z-[110] flex justify-center px-4">
          <p className="rounded-2xl bg-[#f9f2e4] px-4 py-3 text-[14px] font-black text-[#2b2118] shadow-xl ring-2 ring-[#8ff0c0]">{t.text}</p>
        </div>
      ))}
    </div>
  );
}

function Center({ children }: { children: ReactNode }) { return <div className="flex h-full items-center justify-center p-6">{children}</div>; }

function DockBtn({ on, onClick, icon, label, badge, disabled }: { on: boolean; onClick: () => void; icon: ReactNode; label: string; badge?: number; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-current={on}
      className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-[16px] text-[11px] font-black transition active:scale-95 disabled:opacity-30 ${on ? 'bg-[#e0a43a] text-[#2b2118]' : 'text-[#f3e7d0]/75'}`}>
      {icon}{label}
      {!!badge && <span className="absolute right-3 top-1.5 min-w-[18px] rounded-full bg-[#d0473f] px-1 text-[10px] leading-[18px] text-white">{badge}</span>}
    </button>
  );
}

function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-[98] flex items-end justify-center bg-black/70" onClick={onClose}>
    <div className="ms-sheet w-full max-w-[460px] rounded-t-[28px] bg-[#231a14] p-4 pb-[max(env(safe-area-inset-bottom),16px)] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
      <div className="mb-3 flex items-center justify-between"><p className="text-[16px] font-black">메뉴</p><button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10" aria-label="닫기"><X size={18} /></button></div>
      {children}
    </div>
  </div>;
}
function MenuRow({ onClick, icon, label }: { onClick: () => void; icon: ReactNode; label: string }) {
  return <button type="button" onClick={onClick} className="ms-press flex w-full items-center gap-3 rounded-2xl bg-white/5 px-4 py-3.5 text-left text-[14.5px] font-black ring-1 ring-white/10">{icon}{label}</button>;
}

function Tip({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="ms-fade-up fixed inset-x-0 top-[calc(max(env(safe-area-inset-top),8px)+64px)] z-[77] flex justify-center px-4">
      <button type="button" onClick={onClose} className="flex max-w-[420px] items-start gap-2 rounded-2xl bg-[#f9f2e4] p-3 text-left text-[13px] font-bold leading-snug text-[#2b2118] shadow-2xl ring-2 ring-[#e0a43a]">
        <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#e0a43a]" />{text}<X size={15} className="ml-1 mt-0.5 shrink-0 opacity-50" />
      </button>
    </div>
  );
}

/** The in-story clock against the 05:12 high tide (it moves as the case opens up; it never runs out). */
function TideStrip({ now }: { now: number }) {
  const left = TIDE_MIN - now, h = Math.floor(left / 60), m = left % 60;
  const capped = now >= START_MIN + MAX_STEP;
  const hot = left <= 6 * 60;
  return (
    <div className="relative z-20 mx-3 mb-1 flex shrink-0 items-center gap-2 overflow-hidden rounded-xl bg-black/35 px-3 py-1.5 ring-1 ring-white/10" role="status" aria-label={`만조까지 ${h}시간 ${m}분`}>
      <Waves size={14} className={hot ? 'text-[#ff8a8a]' : 'text-[#7fc0d6]'} />
      <p className="min-w-0 flex-1 truncate text-[11.5px] font-black">
        <span className={hot ? 'text-[#ff9a9a]' : 'text-[#bfe3f0]'}>만조 05:12까지 {h}시간 {String(m).padStart(2, '0')}분</span>
        <span className="ml-1.5 font-bold text-[#f3e7d0]/50">{capped ? '· 그가 바다 집으로 간다. 이제 신고할 때' : `· 지금 11/16 ${hhmm(now)}`}</span>
      </p>
      <span className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10"><span className={`block h-full ${hot ? 'bg-[#ff5a5a]' : 'bg-[#7fc0d6]'}`} style={{ width: `${((now - START_MIN) / (TIDE_MIN - START_MIN)) * 100}%` }} /></span>
    </div>
  );
}

/** The envelope in the reader's hand at the study door. Its postmark is the way in; a few seconds in (or after two
 *  wrong codes) it glows and a soft tip says to look at it. The first hint for the door is free. */
function DoorEnvelope({ nudge, onOpen, onHint }: { nudge: boolean; onOpen: () => void; onHint: () => void }) {
  return (
    <div className="flex w-full max-w-[320px] flex-col items-center gap-2">
      {nudge && <p className="ms-fade-up rounded-full bg-[#f9f2e4] px-4 py-1.5 text-center text-[12.5px] font-black text-[#2b2118] shadow-lg ring-2 ring-[#e0a43a]">문 번호는 받은 편지에 있어요 · 봉투를 눌러 보세요</p>}
      <div className="flex w-full items-stretch gap-2">
        <button type="button" onClick={onOpen} aria-label="받은 편지와 봉투 보기" className={`ms-press relative flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-[#efe2c6] px-3 py-2.5 text-left text-[#5a4030] shadow-[0_8px_20px_rgba(0,0,0,.4)] ${nudge ? 'ms-hot-glow' : ''}`}>
          <span className="min-w-0 flex-1"><b className="block font-serif text-[13.5px]">오래된 독자님께</b><span className="text-[11px] font-bold text-[#7a6a54]">보낸 사람 · 윤도하 · 눌러서 보기</span></span>
          <span className={`flex h-12 w-12 shrink-0 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-[#c0483e]/80 text-center font-black leading-none text-[#c0483e] ${nudge ? 'ms-pulse-ring' : ''}`}><span className="text-[9px]">솔밭</span><span className="text-[11px]">11.13</span></span>
        </button>
        <button type="button" onClick={onHint} className={`ms-press flex shrink-0 flex-col items-center justify-center rounded-2xl bg-white/10 px-3 text-[11.5px] font-black text-[#ffd98a] ring-1 ring-white/10 ${nudge ? 'animate-pulse ring-2 ring-[#ffd98a]' : ''}`}><Lightbulb size={16} />힌트<span className="text-[9.5px] text-[#8ff0c0]">① 무료</span></button>
      </div>
    </div>
  );
}

/** 증거 수사 건너뛰기: under the door on a member's replay. The +30분 is said on the button itself. */
function SkipButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="ms-press flex w-full max-w-[320px] items-center justify-between gap-2 rounded-2xl bg-white/[.06] px-4 py-3 text-left ring-1 ring-white/15">
      <span><b className="block text-[14px] text-[#f3e7d0]">증거 수사 건너뛰기</b><span className="text-[11.5px] font-bold text-[#f3e7d0]/55">재도전 · 바로 신고 단계로</span></span>
      <span className="shrink-0 rounded-full bg-[#d0473f]/25 px-2.5 py-1 text-[12px] font-black text-[#ff9a8a]">+30분이 추가됩니다</span>
    </button>
  );
}
