"use client";

// 퍼즐 크라임 EP.3, the draft (owner only), on the shared engine. The run lives on the server (useCrimeRun with 'ep3':
// ms_start · ms_try · ms_hint · ms_present); what the player has found lives in this browser. Five tabs along the
// bottom (owner 12/15): 「현장」 the analyst's desk and the places (pictures to tap around in), 「폰」 the seized
// devices, 「증거함」 the links the two of them draw and where to look next, 「인물」 the relation map and each person's file, and
// 「추리판」 the theory boards, one of which is handed in at the end. Each tab keeps its own place, and back steps back
// inside the tab in front only. Locks (a phone, a folder, a hatch) are met where they are, inside the tab. Every scene,
// spot, card, link, tie and line comes with a lock's reveal; the public file knows only the steps by plain names. The
// board handed in is judged by ms_report2 and ends the run with one of the endings.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, FlaskConical, Lightbulb, Link2, Lock, MessageCircle, NotebookPen, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { CharId, Clue, Cut3, Device3, Ep3LockId, Ep3Reveal, Expr, HintTarget, Link3, LockId, LockSpec, Notify3, Place3, ReportField2, Reveal, Room3, Scene3, Spot3, Step3Info, Tie3, Brief3 as Brief3Data } from '@/lib/missingStudy/types';
import { CardArtContext, cardArtLoader } from '@/lib/missingStudy/cardArt';
import { EpisodeProvider, useEpisode } from '@/lib/missingStudy/episodeContext';
import { CHARACTERS3, CLOCK3, EPISODE3, INTRO_ART3, INTERROGATION_ART3, LOCKS3, actOf3 } from '@/lib/missingStudy/episode3';
import { type MsResult, msPresent, msReport2 } from '@/lib/missingStudy/client';
import { type LockFeedback, type Tried, useCrimeRun } from '@/lib/missingStudy/useCrimeRun';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { useWallet } from '@/lib/pieceWallet';
import { MS_CSS } from '../missingStudy/motion';
import { NumberLock } from '../missingStudy/NumberLock';
import { ClueViewer, EndingPlayer, HintSheet, Magnifiers } from '../missingStudy/Panels';
import PushSlot from '../push/PushSlot';
import { Interrogation, type PresentOutcome } from '../missingStudy/Interrogation';
import { Portrait } from '../missingStudy/Cast';
import { LookLock, MatchLock } from './Locks3';
import { FilterLock, ZoomLock } from './Locks3b';
import { KeypadLock } from './Keypads3';
import { CodeLock } from '../missingStudy/Locks';
import { SLEEPLESS_ART } from './Cast3';
import { type Action3, DeviceView, Icon3View, PlaceView, type SceneHooks, useHeldSrc } from './Phone3';
import { ActCard3, type ActItem } from './Act3';
import { forgetLayer, popLayerThen, pushLayer } from '@/lib/backStack';
import { SceneView, type SpotState } from './Scene3';
import { TabBar3, type Tab3 } from './Tabs3';
import { type Grade3, People3 } from './People3';
import { Box3, type Slot3 } from './Box3';
import { Warrant3 } from './Warrant3';
import GridOverlay3 from './GridOverlay3';
import PlateLock3 from './PlateLock3';
import { HowTo3 } from './PlateRules3';
import MasterLock3, { type Plate3 } from './MasterLock3';
import SuspectBoard3, { EMPTY_BOARD3, foldSuspects } from './SuspectBoard3';
import type { Board3State } from './SuspectBoard3';
import Brief3 from './Brief3';
import { type MusicId, useContestMusic, useContestSfx } from './contestAudio';

type Line = { who: CharId | 'sys'; text: string; expr?: Expr };
/** What this browser has found in the run: cards filed (in order), spots looked at, devices taken out, questions seen,
 *  cards not opened since they were filed, the act each card was filed in, the screens opened ('dev:…', 'place:…',
 *  'room:…/…': what is new stays marked until it is opened) and the acts whose opening card was shown. */
type Found = { cards: string[]; spots: string[]; devices: string[]; asks: string[]; fresh: string[]; cardAct?: Record<string, number>; visits?: string[]; acts?: number[] };
const NO_FOUND: Found = { cards: [], spots: [], devices: [], asks: [], fresh: [] };
const foundKey = (run: string) => `ms-ep3-found:${run}`;
/** Kinds a player opens where they are (a code, a pattern, a photo, a record, a turn of the story). A pair is made in
 *  the evidence box. */
const MET_KINDS = new Set(['digits', 'pattern', 'look', 'word', 'zoom', 'filter', 'slide', 'grid', 'sudoku', 'logic', 'lightup', 'kenken']);
/** The hand puzzles drawn by PlateLock3, from a board the server sends (Ep3Reveal.plates). */
const PLATE_KINDS = new Set<LockSpec['kind']>(['sudoku', 'logic', 'lightup', 'kenken']);
const PEOPLE: CharId[] = CHARACTERS3.filter((c) => c.suspect || c.id === 'dogyeom').map((c) => c.id);
/** How far a tie has opened. A later reveal may move it up this list, never back down. */
const TIE_RANK: Record<Tie3['state'], number> = { surface: 0, unknown: 1, suspect: 2, known: 3, cleared: 4 };
/** The people the suspect board lists, victim included, in the cast's own order. */
const SUSPECTS3 = CHARACTERS3.filter((c) => c.suspect);
/** The plates of the cabinet, top to bottom. They are pressed in any order: each is its own lock. */
const PLATE_LOCKS = ['a1-lock1', 'a1-lock2', 'a1-lock3', 'a1-lock4'] as const;
/** The track an act plays where the room itself does not name one (Place3.music). */
const ACT_MUSIC: Record<number, MusicId> = { 1: 'still-room', 2: 'night-before', 3: 'cold-light' };

function readFound(run: string): Found {
  try { const raw = localStorage.getItem(foundKey(run)); return raw ? { ...NO_FOUND, ...(JSON.parse(raw) as Found) } : NO_FOUND; } catch { return NO_FOUND; }
}
function useFound(run: string | null) {
  const [state, setState] = useState<{ run: string | null; found: Found }>({ run: null, found: NO_FOUND });
  // a run read for the first time (or a new run after 「처음부터」): take what this browser kept for it
  if (run && state.run !== run) setState({ run, found: readFound(run) });
  const update = useCallback((f: (p: Found) => Found) => setState((p) => {
    if (!run || p.run !== run) return p;
    const n = f(p.found);
    if (n === p.found) return p;
    try { localStorage.setItem(foundKey(run), JSON.stringify(n)); } catch { /* storage full: play goes on */ }
    return { run, found: n };
  }), [run]);
  return [state.run === run ? state.found : NO_FOUND, update] as const;
}
const addTo = (list: string[], ids: string[]) => { const add = ids.filter((x, i) => !list.includes(x) && ids.indexOf(x) === i); return add.length ? [...list, ...add] : list; };

export default function SleeplessGame({ onExit }: { onExit: () => void }) {
  return <EpisodeProvider episode={EPISODE3}><Desk onExit={onExit} /></EpisodeProvider>;
}

function Desk({ onExit }: { onExit: () => void }) {
  const { CHAR } = useEpisode();
  const [talk, setTalk] = useState<Line[]>([]);
  const [curtain, setCurtain] = useState<string | null>(null);
  // the opening briefing: once on the way in, then whenever they ask for it again
  const [briefOpen, setBriefOpen] = useState(false);
  // a scene change: a short cut first, then the lines, then a notification drops in
  const [cuts, setCuts] = useState<Cut3[]>([]);
  const [notes, setNotes] = useState<Notify3[]>([]);
  // what a pair (or a lock that hands over evidence) just gave: shown first, the lines and scenes wait for it
  const [pairShow, setPairShow] = useState<string | null>(null);
  const onReveal = useCallback((lock: LockId, r: Reveal) => {
    const e = r.ep3;
    const kind = LOCKS3.find((l) => l.id === lock)?.kind;
    if (kind && kind !== 'look' && !e?.cut && (r.clues ?? []).some((c) => !c.side)) setPairShow(lock);
    if (e?.cut) setCuts((p) => [...p, e.cut!]);
    // a pair's lines belong to the merge scene, which shows them beside the two cards: sending them to the
    // overlay as well would play the same dialogue twice.
    if (e?.say?.length && kind !== 'pair') setTalk((p) => [...p, ...e.say!]);
    if (e?.curtain) setCurtain(e.curtain);
    // an alert is news until the next lock is solved; after that it is old and goes
    setNotes(e?.notify ? [e.notify] : []);
  }, []);
  const run = useCrimeRun(EPISODE3.id, { onReveal });
  const { st, save, setSave } = run;
  const wallet = useWallet(run.member && !!st?.member);
  // pictures the server keeps for held cards (ms_art), asked for once per run and card
  const runId = st?.run ?? null;
  const artLoader = useMemo(() => (runId ? cardArtLoader(runId) : null), [runId]);
  const [found, setFound] = useFound(runId);
  const [sheet, setSheet] = useState<Ep3LockId | null>(null);
  const [device, setDevice] = useState<{ id: string; app: string | null } | null>(null);
  const [place, setPlace] = useState<{ id: string; room: string | null } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab3>('scene');
  // the tab a lock was opened in: it stays there while the player looks at another tab
  const [sheetTab, setSheetTab] = useState<Tab3>('scene');
  const [who, setWho] = useState<CharId | null>(null);
  // the warrant screen, a pair just made
  const [warrantOpen, setWarrantOpen] = useState(false);
  const [pairBusy, setPairBusy] = useState(false);
  const [viewer, setViewer] = useState<Clue | null>(null);
  const [talkTo, setTalkTo] = useState<CharId | null>(null);
  const [hintFor, setHintFor] = useState<HintTarget | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [ending, setEnding] = useState<'play' | 'result' | null>(null);

  const solved = useMemo(() => new Set<string>(st?.solved ?? []), [st?.solved]);
  const reveals = useMemo(() => st?.reveals ?? {}, [st?.reveals]);
  const sheets = useMemo(() => st?.statements ?? [], [st?.statements]);
  // every card the run has been sent: lock reveals, cards from broken lines
  const registry = useMemo(() => {
    const m = new Map<string, Clue>();
    for (const r of Object.values(reveals)) for (const c of r?.clues ?? []) m.set(c.id, c);
    for (const sh of sheets) for (const l of sh.lines) if (l.gives) m.set(l.gives.id, l.gives);
    for (const c of st?.deductions ?? []) m.set(c.id, c);
    return m;
  }, [reveals, sheets, st?.deductions]);
  // 등급 (owner 12/15): a card a puzzle gave is 「원본」 when the puzzle was solved without its answer hint (the last
  // tier), 「사본」 when that hint was bought. Cards from a plain look have none. (「일부」, a puzzle passed by, comes later.)
  const grades = useMemo(() => {
    const m = new Map<string, Grade3>();
    for (const l of LOCKS3) {
      if (l.kind === 'look' || !solved.has(l.id)) continue;
      const g: Grade3 = st?.parts?.includes(l.id) ? 'part' : (st?.hints?.[l.id]?.length ?? 0) >= 3 ? 'copy' : 'orig';
      for (const c of reveals[l.id]?.clues ?? []) if (!m.has(c.id)) m.set(c.id, g);
    }
    return m;
  }, [reveals, solved, st?.hints, st?.parts]);
  // the sheets, devices, places and questions the reveals so far carry, in story order (a later device or place with
  // the same id replaces the earlier one)
  const ep3 = useMemo(() => {
    const out: Required<Pick<Ep3Reveal, 'matches' | 'zooms' | 'filters' | 'keypads' | 'grids' | 'plates'>> & { steps: Record<string, Step3Info> } = { matches: {}, zooms: {}, filters: {}, keypads: {}, grids: {}, plates: {}, steps: {} };
    let suspects = EMPTY_BOARD3;
    const devices = new Map<string, Device3>();
    const places = new Map<string, Place3>();
    const links = new Map<string, Link3>();
    const ties = new Map<string, Tie3>();
    const outside = new Map<string, { id: string; name: string }>();
    const answers: Record<string, string> = {};
    let brief: Brief3Data | null = null;
    for (const l of LOCKS3) {
      const e = reveals[l.id]?.ep3;
      if (!e) continue;
      Object.assign(out.matches, e.matches); Object.assign(out.steps, e.steps);
      Object.assign(out.zooms, e.zooms); Object.assign(out.filters, e.filters); Object.assign(out.keypads, e.keypads);
      Object.assign(out.grids, e.grids); Object.assign(out.plates, e.plates);
      suspects = foldSuspects(suspects, e.suspects);
      Object.assign(answers, e.answers);
      for (const d of e.devices ?? []) devices.set(d.id, d);
      for (const p of e.places ?? []) places.set(p.id, p);
      if (e.brief) brief = e.brief;
      for (const k of e.links ?? []) links.set(k.id, k);
      // a tie only ever opens further. The folding runs in LOCKS3 order, not the order they were played, so a step
      // that merely says 「뭔가 있다」 can sit after the one that opened the tie — without this, finding more would
      // close a line the player had already earned.
      for (const t of e.ties ?? []) {
        const had = ties.get(t.id);
        ties.set(t.id, had && TIE_RANK[had.state] > TIE_RANK[t.state] ? had : t);
      }
      for (const o of e.outside ?? []) outside.set(o.id, o);
    }
    return { ...out, suspects, devices: [...devices.values()], places: [...places.values()], answers, links: [...links.values()], ties: [...ties.values()], outside: [...outside.values()], brief };
  }, [reveals]);
  // the columns are the run's, every mark in them is the player's own (LocalSave.board / .badges)
  const myBoard = useMemo<Board3State>(() => ({ ...ep3.suspects, marks: save.board ?? {}, lit: save.badges ?? {} }), [ep3.suspects, save.board, save.badges]);
  const markCell = useCallback((who: CharId, col: string, mark: 'o' | 'x' | null) => setSave((p) => {
    const board = { ...(p.board ?? {}) }; const row = { ...(board[who] ?? {}) };
    if (mark) row[col] = mark; else delete row[col];
    board[who] = row; return { ...p, board };
  }), [setSave]);
  const markBadge = useCallback((who: CharId, badge: string, on: boolean) => setSave((p) => {
    const badges = { ...(p.badges ?? {}) }; const mine = new Set(badges[who] ?? []);
    if (on) mine.add(badge); else mine.delete(badge);
    badges[who] = [...mine]; return { ...p, badges };
  }), [setSave]);
  const reportFields = useMemo<ReportField2[] | null>(() => {
    let f: ReportField2[] | null = null;
    for (const l of LOCKS3) { const r = reveals[l.id]?.ep3?.report; if (r) f = r; }
    return f;
  }, [reveals]);
  const result = (st?.result ?? null) as MsResult | null;

  // a card sent with no place (a lock's finding, a broken line's card) is the partner's own note: filed at once
  const actNow = useRef(1);
  const withAct = (p: Found, ids: string[]): Record<string, number> => ({ ...Object.fromEntries(ids.map((id) => [id, actNow.current])), ...(p.cardAct ?? {}) });
  const unplaced = [...registry.values()].filter((c) => !c.at).map((c) => c.id).filter((id) => !found.cards.includes(id)).join(' ');
  useEffect(() => { if (runId && unplaced) setFound((p) => { const ids = unplaced.split(' '); return { ...p, cards: addTo(p.cards, ids), fresh: addTo(p.fresh, ids), cardAct: withAct(p, ids) }; }); }, [runId, unplaced, setFound]);
  const foundCards = useMemo(() => new Set(found.cards), [found.cards]);
  const cards = useMemo(() => found.cards.map((id) => registry.get(id)).filter((c): c is Clue => !!c), [found.cards, registry]);
  // the run's notebook on the server side (the interrogation and the report pick from it) is what is found
  const missingSave = found.cards.filter((id) => registry.has(id) && !save.clues.includes(id)).join(' ');
  useEffect(() => { if (missingSave) setSave((p) => ({ ...p, clues: addTo(p.clues, missingSave.split(' ')) })); }, [missingSave, setSave]);
  const fresh = useMemo(() => new Set(found.fresh), [found.fresh]);
  const file = useCallback((ids: string[]) => setFound((p) => {
    const add = ids.filter((id) => !p.cards.includes(id));
    return add.length ? { ...p, cards: addTo(p.cards, add), fresh: addTo(p.fresh, add), cardAct: withAct(p, add) } : p;
  }), [setFound]);

  const lockOf = (id: string) => LOCKS3.find((l) => l.id === id);
  const broken = useMemo(() => new Set(st?.broken ?? []), [st?.broken]);
  const held = (id: string) => solved.has(id) || registry.has(id) || broken.has(id);
  const ready = (id: string) => lockOf(id)?.requires.every(held) ?? false;
  const named = (l: LockSpec): LockSpec => { const n = ep3.steps[l.id]; return n ? { ...l, title: n.title, prompt: n.prompt } : l; };
  const open = LOCKS3.filter((l) => !solved.has(l.id) && ready(l.id));
  // the clock: the story's first step not done and ready, else how far the night has got. It never goes back — steps
  // can be done out of order (the four plates, any order), so the furthest time reached is taken, not the last id in
  // the list, which could be an earlier hour than one already shown.
  const next = LOCKS3.find((l) => !l.optional && !solved.has(l.id)) ?? null;
  const hour = (id: string) => CLOCK3[id as Ep3LockId];
  const furthest = LOCKS3.reduce<Ep3LockId | null>((best, l) => (
    solved.has(l.id) && hour(l.id) && (!best || hour(l.id)! > hour(best)!) ? l.id as Ep3LockId : best), null);
  const pending = next && ready(next.id) && hour(next.id) ? next.id as Ep3LockId : null;
  const at = (pending && (!furthest || hour(pending)! > hour(furthest)!) ? pending : furthest ?? LOCKS3[0].id) as Ep3LockId;
  const now = CLOCK3[at] ?? '09:00';
  const [tick, setTick] = useState<{ from: string; to: string } | null>(null);
  // the game fills the screen: the site's own live toasts (other games' news) stay hidden while it is open
  useEffect(() => {
    const h = document.documentElement; const had = h.hasAttribute('data-focus');
    h.setAttribute('data-focus', '');
    return () => { if (!had) h.removeAttribute('data-focus'); };
  }, []);
  const lastNow = useRef<string | null>(null);
  useEffect(() => {
    if (!st) return;
    const prev = lastNow.current;
    lastNow.current = now;
    if (!prev || prev === now) return;
    setTick({ from: prev, to: now });
    const t = window.setTimeout(() => setTick(null), 2200);
    return () => window.clearTimeout(t);
  }, [now, st]);
  const act = actOf3(at);
  // Sound. Kept here, above every early return, so the hooks run on each render. The track is the room's own
  // (Place3.music), the evidence box's, else the act's; `music` is the one switch the whole episode's sound runs off.
  const musicId = (tab === 'box' ? 'loose-threads'
    : (ep3.places.find((pl) => pl.id === place?.id)?.music as MusicId | undefined) ?? ACT_MUSIC[act] ?? 'night-before') as MusicId;
  const music = useContestMusic(musicId);
  useContestSfx();
  useEffect(() => { actNow.current = act; }, [act]);
  // the act each card came with (a card filed before the act was noted), each device and place was handed over in,
  // and each act's goal
  const actsOf = useMemo(() => {
    const card = new Map<string, number>();
    const dev = new Map<string, number>();
    const place = new Map<string, number>();
    const goal: Record<number, string> = {};
    const title: Record<number, string> = {};
    for (const l of LOCKS3) {
      const r = reveals[l.id];
      if (!r) continue;
      const n = actOf3(l.id as Ep3LockId);
      for (const c of r.clues ?? []) if (!card.has(c.id)) card.set(c.id, n);
      for (const d of r.ep3?.devices ?? []) if (!dev.has(d.id)) dev.set(d.id, n);
      for (const p of r.ep3?.places ?? []) place.set(p.id, n);
      if (r.ep3?.goal) goal[n] = r.ep3.goal;
      if (r.ep3?.actTitle) title[n] = r.ep3.actTitle;
    }
    return { card, dev, place, goal, title };
  }, [reveals]);

  // ── the places, scenes and spots ──
  const desk = ep3.places.find((p) => p.id === 'desk') ?? null;
  const places = ep3.places.filter((p) => p.id !== 'desk');
  const delivered = (id: string) => ep3.devices.some((d) => d.id === id);
  const spotState = (s: Spot3): SpotState => {
    const shown = (!s.after || solved.has(s.after)) && (!s.until || !solved.has(s.until));
    // a spot that only gets a remark is drawn faint, never glowing: the glow is for what moves the case
    const isReady = s.card ? registry.has(s.card) : s.device ? delivered(s.device) : s.lock ? solved.has(s.lock) || ready(s.lock) : !!s.room;
    const isFound = s.card ? foundCards.has(s.card) : s.device ? found.devices.includes(s.device) : s.lock ? solved.has(s.lock) : found.spots.includes(s.id);
    return { shown, evidence: !!s.card, found: isFound, ready: isReady };
  };
  const countScene = (sc: Scene3) => {
    const ev = sc.spots.map((s) => ({ s, st: spotState(s) })).filter((x) => x.st.shown && x.st.evidence && x.st.ready);
    return { got: ev.filter((x) => x.st.found).length, total: ev.length };
  };
  const countPlace = (pl: Place3) => {
    const scenes = [pl.scene, ...(pl.map?.rooms ?? []).filter((r) => (r.act ?? 1) <= act && (!r.after || solved.has(r.after))).map((r) => r.scene)].filter((x): x is Scene3 => !!x);
    return scenes.map(countScene).reduce((a, x) => ({ got: a.got + x.got, total: a.total + x.total }), { got: 0, total: 0 });
  };
  // every spot the player has actually tapped, whatever it held. A spot that opens a lock used to leave no trace,
  // so there was no way to tell a room the player had searched from one they had only walked into.
  const noteSpot = (s: Spot3) => setFound((p) => (p.spots.includes(s.id) ? p : { ...p, spots: [...p.spots, s.id] }));
  const tapSpot = (s: Spot3): string | null => {
    if (s.lock && !solved.has(s.lock)) {
      if (ready(s.lock)) { noteSpot(s); play('open'); openLock(s.lock); return s.say ?? null; }
      return s.wait ?? '아직은 손댈 수 없어요.';
    }
    if (s.device) {
      if (!delivered(s.device)) return s.wait ?? '아직 해경이 넘기지 않은 봉투예요.';
      noteSpot(s);
      openDevice(s.device, null);
      return null;
    }
    if (s.card) {
      const c = registry.get(s.card);
      if (!c) return s.wait ?? '…지금은 잘 모르겠어요.';
      const isNew = !foundCards.has(c.id);
      noteSpot(s);
      file([c.id]);
      play(isNew ? 'clue' : 'tap');
      if (isNew) { buzz([12]); setToast(`수첩에 적었어요 · ${c.title}`); }
      openCard(c);
      return null;
    }
    noteSpot(s);
    play('tap');
    return s.say ?? null;
  };
  const hooks: SceneHooks = { stateOf: spotState, onSpot: tapSpot, count: countScene };

  // ── where things are (for the nudges) ──
  const devName = (d: Device3) => `${d.name ?? CHAR[d.owner]?.name ?? ''} ${d.label}`;
  // ── moving around ──
  const openCard = (c: Clue) => { setViewer(c); setFound((p) => (p.fresh.includes(c.id) ? { ...p, fresh: p.fresh.filter((x) => x !== c.id) } : p)); };
  // what an app or a place lists is read as it is filed: in the notebook, not 「새로 찾은 것」
  const seen = useCallback((ids: string[]) => setFound((p) => {
    const add = ids.filter((id) => !p.cards.includes(id));
    return add.length ? { ...p, cards: addTo(p.cards, add), cardAct: withAct(p, add) } : p;
  }), [setFound]);
  const openDevice = (id: string, app: string | null) => {
    const d = ep3.devices.find((x) => x.id === id);
    if (!d) return;
    play('tap');
    setFound((p) => (p.devices.includes(id) ? p : { ...p, devices: [...p.devices, id] }));
    if (d.lock && !solved.has(d.lock)) {
      if (ready(d.lock)) { setTab('phone'); setSheetTab('phone'); setSheet(d.lock as Ep3LockId); }
      else setToast('아직 열 수 없어요.');
      return;
    }
    setTab('phone');
    setDevice({ id, app });
  };
  const openLock = (id: string, inTab: Tab3 = tab) => {
    const l = lockOf(id);
    if (l?.kind === 'look') { void tryLock(id as Ep3LockId, ''); return; }
    setSheetTab(inTab); setTab(inTab);
    setSheet(id as Ep3LockId);
  };
  /** Go to a spot a notification names: a device (its app) or a place. */
  const go = (spot: string) => {
    play('tap');
    setTalkTo(null);
    if (spot.startsWith('@talk-')) { setTab('people'); setTalkTo(spot.slice(6) as CharId); return; }
    if (spot.startsWith('@')) { const [pl, room] = spot.slice(1).split('/'); setTab('scene'); setPlace({ id: pl, room: room ?? null }); return; }
    const [dev, app] = spot.split('/');
    openDevice(dev, app ?? null);
  };
  // the code locks and the turns of the story met in an app or a room, as one button there
  const actionsAt = (spot: string): Action3[] => open.filter((l) => MET_KINDS.has(l.kind) && ep3.steps[l.id]?.at === spot)
    .map((l) => ({ id: l.id, title: named(l).title, kind: l.kind }));
  // Where a lock sits in a picture, if it does. Built once from every scene the case has.
  const spotOfLock = useMemo(() => {
    const m = new Map<string, string>();
    for (const pl of ep3.places) {
      for (const sc of [pl.scene, ...(pl.map?.rooms ?? []).map((r) => r.scene)]) {
        for (const sp of sc?.spots ?? []) if (sp.lock) m.set(sp.lock, sp.id);
      }
    }
    return m;
  }, [ep3.places]);
  const devActions = (d: Device3): Record<string, Action3[]> => Object.fromEntries(d.apps.map((a) => [a.id, actionsAt(`${d.id}/${a.id}`)]));
  const cardsIn = (id: string) => [...registry.values()].filter((c) => c.at === `@${id}` || !!c.at?.startsWith(`@${id}/`));
  const devCards = (id: string) => [...registry.values()].filter((c) => c.at?.split('/')[0] === id);

  const tryLock = async (id: Ep3LockId, code: string): Promise<LockFeedback> => (await trySheet(id, code)).fb;
  // a sheet's try: the verdict and, on a wrong pick, the server's word on it
  const trySheet = async (id: Ep3LockId, code: string): Promise<Tried> => {
    const r = await run.tryLock(id, code);
    if (r.fb === 'open') { play('unlock'); buzz([10, 30, 10]); window.setTimeout(() => setSheet((s) => (s === id ? null : s)), 700); }
    // a device opened by its own lock shows its home screen
    if (r.fb === 'open') { const d = ep3.devices.find((x) => x.lock === id); if (d) window.setTimeout(() => { setTab('phone'); setDevice({ id: d.id, app: null }); }, 800); }
    return { fb: r.fb, react: r.react };
  };
  // a turn of the story (a look lock with no place of its own) runs by itself once it is ready and the screen is quiet
  const autoTried = useRef(new Set<string>());
  const quiet = !!st && save.letter && !briefOpen && !cuts.length && !talk.length && !curtain && !sheet && !talkTo && !viewer && !hintFor && !pairShow;
  const autoIds = open.filter((l) => l.kind === 'look' && !ep3.steps[l.id]?.at).map((l) => l.id).join(' ');
  useEffect(() => {
    const autoNext = autoIds.split(' ').find((id) => id && !autoTried.current.has(id));
    if (!quiet || !autoNext) return;
    const t = window.setTimeout(() => { autoTried.current.add(autoNext); void run.tryLock(autoNext as Ep3LockId, ''); }, autoNext === 'door' ? 0 : 600);
    return () => window.clearTimeout(t);
  }, [quiet, autoIds, run]);
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 2400); return () => window.clearTimeout(t); }, [toast]);

  const present = async (line: string, card: string): Promise<PresentOutcome> => {
    if (!st) return { status: 'none' };
    const { data } = await msPresent(st.run, line, card);
    if (!data) return { status: 'none' };
    if (data.error === 'slow') return { status: 'slow' };
    // EP.3: a wrong card costs no time; the server says whether this line can be broken by evidence at all
    if (!data.ok && data.soft) return { status: 'wrong', brush: '', soft: data.soft === 'firm' ? '이 말은 증거로 깰 수 없어요.' : '이 카드로는 안 맞아요.' };
    if (!data.ok) { run.patch((p) => (p ? { ...p, penalty_ms: data.penalty_ms ?? p.penalty_ms } : p)); return { status: 'wrong', brush: data.brush ?? '…' }; }
    if (data.gives) file([data.gives.id]);
    void run.refresh();
    return { status: 'broken', react: data.react!, gives: data.gives ?? null };
  };
  // what the hint buttons offer first: the puzzles and pairs the story waits on, then the optional ones
  const hintTargets = (): HintTarget[] => {
    const need = open.filter((l) => l.kind !== 'look' && !l.optional).map((l) => l.id as HintTarget);
    const rest = open.filter((l) => l.kind !== 'look' && l.optional).map((l) => l.id as HintTarget);
    return [...new Set([...need, ...(sheets.length ? ['testimony' as HintTarget] : []), ...rest, ...(reportFields ? ['report' as HintTarget] : [])])];
  };
  // 서윤에게 묻기 (in the evidence box): the next pair not showing yet (a ready one is a slot on top already), else
  // whatever the hint list starts with
  const pairTargets = (): HintTarget[] => {
    const ready = new Set((st?.pair_slots ?? []).map((x) => x.id));
    const pairs = open.filter((l) => l.kind === 'pair' && !ready.has(l.id));
    const ids = [...pairs.filter((l) => !l.optional), ...pairs.filter((l) => l.optional)].map((l) => l.id as HintTarget);
    return ids.length ? [...ids, ...hintTargets().filter((t) => !ids.includes(t))] : hintTargets();
  };
  // two cards put together: a right pair shows what it says (and the cards it brings); a wrong one only a toast
  const makePair = async (a: string, b: string) => {
    setPairBusy(true);
    const r = await run.pair(a, b);
    setPairBusy(false);
    if (r.fb === 'idle') { setToast(r.error ?? '다시 시도해 주세요'); return; }
    if (r.fb === 'miss') { play('wrong'); buzz([30]); setToast('연결되지 않아요'); return; }
    play('unlock'); buzz([10, 30, 10]);
    if (r.again) { setToast('이미 이어 본 두 장이에요'); return; }
    setPairShow(r.lock ?? null);
  };
  // 영장 청구: judged once
  const submitWarrant = async (answers: Record<string, string>, evidence: Record<string, string[]>) => {
    if (!st) return;
    setReportBusy(true);
    const { data } = await msReport2(st.run, answers, evidence);
    setReportBusy(false);
    const refused = (data as unknown as { error?: string } | null)?.error;
    if (!data || refused) { window.alert(refused === 'locked' ? '아직 낼 수 없어요.' : '다시 시도해 주세요.'); return; }
    run.patch((p) => (p ? { ...p, finished: true, result: data } : p));
    setWarrantOpen(false); setEnding('play'); play('stamp');
  };
  // ── back: one step at a time, inside the tab in front ──
  // One history entry while anything is open (src/lib/backStack.ts); the system back (Android, the browser, the TWA
  // app, an edge swipe) closes the top layer only: a card or a hint over everything first, then inside the tab in front
  // a lock → an app → the phone list (a room → the plan → the desk; a person's file → the people; a board → the list).
  const seenAct = (n: number) => setFound((p) => ((p.acts ?? []).includes(n) ? p : { ...p, acts: [...(p.acts ?? []), n] }));
  const actCard = act > 1 && !(found.acts ?? []).includes(act) && quiet && !autoIds && !notes.length;
  const sheetHere = !!sheet && sheetTab === tab;
  // nothing left to close: the back press asks before it leaves (owner, 2026-12-26: "뒤로가기로는 못 나가게")
  const [askExit, setAskExit] = useState(false);
  const backOne = () => {
    if (askExit) setAskExit(false);
    else if (ending === 'play') setEnding('result');
    else if (actCard) seenAct(act);
    else if (pairShow) setPairShow(null);
    else if (hintFor) setHintFor(null);
    else if (viewer) setViewer(null);
    else if (talkTo) setTalkTo(null);
    else if (warrantOpen) setWarrantOpen(false);
    else if (sheetHere) setSheet(null);
    else if (tab === 'phone' && device?.app) setDevice({ ...device, app: null });
    else if (tab === 'phone' && device) setDevice(null);
    else if (tab === 'scene' && place?.room && ep3.places.find((p) => p.id === place.id)?.map) setPlace({ ...place, room: null });
    // a case with one place shows its plan as the scene tab itself: there is nothing behind the plan to go back to
    else if (tab === 'scene' && place && places.length !== 1) setPlace(null);
    else if (tab === 'people' && who) setWho(null);
    else setAskExit(true);
  };
  const backRef = useRef(backOne);
  useEffect(() => { backRef.current = backOne; });
  const guard = useRef<number | null>(null);
  const [pops, setPops] = useState(0);
  // the entry is always there while the game is up, so a back press never leaves by itself; it is put back after
  // every press (next tick: a dev-mode double mount must not push twice)
  useEffect(() => {
    if (guard.current !== null) return;
    const timer = window.setTimeout(() => { guard.current = pushLayer(() => { guard.current = null; backRef.current(); setPops((n) => n + 1); }); }, 0);
    return () => window.clearTimeout(timer);
  }, [pops]);
  useEffect(() => () => { forgetLayer(guard.current); guard.current = null; }, []);
  // leaving for real: take our own entry out first, then let the page drop #play
  const leave = () => { const id = guard.current; guard.current = null; if (!popLayerThen(id, onExit)) onExit(); };
  const exitAsk = { asking: askExit, setAsking: setAskExit };

  // ── what is new: a screen opened is noted, and what opened in this act stays marked until then ──
  const visits = useMemo(() => new Set(found.visits ?? []), [found.visits]);
  const placeKey = (id: string) => `place:${id}:${actsOf.place.get(id) ?? 1}`;
  const visitKey = tab === 'phone' && device ? `dev:${device.id}` : tab === 'scene' && place ? (place.room ? `room:${place.id}/${place.room}` : placeKey(place.id)) : '';
  useEffect(() => {
    if (!visitKey) return;
    setFound((p) => ((p.visits ?? []).includes(visitKey) ? p : { ...p, visits: [...(p.visits ?? []), visitKey] }));
  }, [visitKey, setFound]);
  const roomOpen = (r: Room3) => (r.act ?? 1) <= act && (!r.after || solved.has(r.after));
  const roomNew = (pl: string, r: Room3) => act > 1 && (r.act ?? 1) === act && roomOpen(r) && !visits.has(`room:${pl}/${r.id}`);
  const placeNew = (pl: Place3) => (act > 1 && actsOf.place.get(pl.id) === act && !visits.has(placeKey(pl.id))) || (pl.map?.rooms ?? []).some((r) => roomNew(pl.id, r));


  // the box: what was found by looking, plus the two cards any merged card names (a run picked up in another browser
  // has not 'looked' at them here, but a card already made must never point at a card the box cannot pick)
  const boxCards = (() => {
    const have = new Set(cards.map((c) => c.id));
    const named = cards.flatMap((c) => c.from ?? []);
    const more = [...new Set(named)].filter((id) => !have.has(id)).map((id) => registry.get(id)).filter((c): c is Clue => !!c);
    return more.length ? [...more, ...cards] : cards;
  })();
  const pairsMade = LOCKS3.filter((l) => l.kind === 'pair' && solved.has(l.id)).length;
  // pairs ready to put together (the server lists them once both cards are held): slots on top of the box
  const slots: Slot3[] = (st?.pair_slots ?? []).filter((x) => !x.made && !solved.has(x.id))
    .map((x) => ({ id: x.id, cards: x.cards, title: ep3.steps[x.id]?.title ?? '같이 볼 두 장', ask: ep3.steps[x.id]?.todo }));
  const side = (c: Clue) => !!c.side;
  // 「지금 할 일」: the first step the story waits on, said in one line, a tap away
  const nextUp = ((): { text: string; go: () => void } | null => {
    const l = open.find((x) => !x.optional && !(x.kind === 'look' && !ep3.steps[x.id]?.at));
    if (l) {
      const n = ep3.steps[l.id];
      const text = n?.todo ?? (l.kind === 'pair' ? '같이 보면 말이 되는 두 장이 있어요. 「증거」에서 합쳐 봐요.' : named(l).title);
      if (l.kind === 'pair') return { text, go: () => { play('tap'); setTab('box'); } };
      if (n?.at) return { text, go: () => go(n.at!) };
      return { text, go: () => openLock(l.id) };
    }
    const wait = LOCKS3.find((x) => !x.optional && !solved.has(x.id));
    const line = wait?.requires.find((r) => !held(r) && sheets.some((sh) => sh.lines.some((ln) => ln.id === r)));
    const sh = line ? sheets.find((x) => x.lines.some((ln) => ln.id === line)) : null;
    if (sh) return { text: `${CHAR[sh.who]?.name}의 진술에 증거와 안 맞는 말이 있어요. 카드를 내밀어 봐요.`, go: () => { play('tap'); setTab('people'); setTalkTo(sh.who); } };
    return null;
  })();

  if (run.locked) return <Shell onExit={leave} {...exitAsk}><Center title="이 사건 파일은 아직 열 수 없어요" body="초안은 만든 사람만 볼 수 있어요." /></Shell>;
  if (run.error) return <Shell onExit={leave} {...exitAsk}><Center title="불러오지 못했어요" body={run.error} /></Shell>;
  if (!st) return <Shell onExit={leave} {...exitAsk}><Center title="불을 켜는 중…" body="" /></Shell>;

  if (!save.letter) return <Shell onExit={leave} {...exitAsk}><Intro onDone={() => setSave((p) => ({ ...p, letter: true }))} /></Shell>;
  // The case is told on the way in. 「brief」 is kept per browser, so someone coming back used to land straight on the
  // floor plan with no idea why they were walking around (owner, 12/28). It is shown again while the night has
  // barely started; past that they know the case, and the people tab keeps it one tap away.
  if (ep3.brief && (!save.brief || briefOpen || solved.size <= 1)) return <Shell onExit={leave} {...exitAsk}>
    <Brief3 brief={ep3.brief} people={SUSPECTS3} onClose={() => { setBriefOpen(false); setSave((p) => ({ ...p, brief: true })); }} /></Shell>;
  if (st.finished && result) {
    if (ending === 'play') return <div className="ms-root fixed inset-0 z-[95] bg-black text-white"><style>{MS_CSS}</style><EndingPlayer result={result} onDone={() => setEnding('result')} /></div>;
    return <Shell onExit={leave} {...exitAsk}><Result result={result} onReplay={() => setEnding('play')} onRestart={async () => { if (await run.restart()) setEnding(null); }} /></Shell>;
  }

  const spec = sheet ? named(lockOf(sheet)!) : null;
  const sheetBody = () => {
    if (!spec) return null;
    if (solved.has(spec.id)) return <p className="text-[14px] font-bold text-white/70">이미 끝낸 일이에요. 찾은 건 「인물」 탭에 있어요.</p>;
    if (spec.kind === 'look') return <LookLock spec={spec} onGo={() => tryLock(spec.id as Ep3LockId, '')} />;
    if (spec.kind === 'digits' && ep3.keypads[spec.id]) return <KeypadLock skin={ep3.keypads[spec.id]} spec={spec} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} />;
    if (spec.kind === 'digits') return <div className="rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10">
      <NumberLock spec={spec} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} penaltyNote="맞지 않아요" /></div>;
    if (spec.kind === 'match') { const m = ep3.matches[spec.id]; return m ? <><HowTo3 kind="match" /><MatchLock spec={spec} match={m} run={st.run} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /></> : <DraftGap what="이 정리판" />; }
    if (spec.kind === 'zoom') { const z = ep3.zooms[spec.id]; return z ? <><HowTo3 kind="zoom" /><ZoomLock zoom={z} onSubmit={(c) => trySheet(spec.id as Ep3LockId, c)} /></> : <DraftGap what="이 사진" />; }
    if (spec.kind === 'filter') { const f = ep3.filters[spec.id]; return f ? <><HowTo3 kind="filter" /><div className="rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10"><FilterLock filter={f} onSubmit={(c) => trySheet(spec.id as Ep3LockId, c)} /></div></> : <DraftGap what="이 기록" />; }
    if (spec.kind === 'grid') { const g = ep3.grids[spec.id]; return g ? <><HowTo3 kind="grid" /><GridOverlay3 spec={spec} grid={g} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /></> : <DraftGap what="이 문제지" />; }
    if (PLATE_KINDS.has(spec.kind)) { const pl = ep3.plates[spec.id]; return pl ? <PlateLock3 spec={spec} plate={pl} onSubmit={(c) => tryLock(spec.id as Ep3LockId, c)} /> : <DraftGap what="이 판" />; }
    if (spec.kind === 'word') return <div className="rounded-2xl bg-[#0d1626] p-3 ring-1 ring-white/10"><CodeLock spec={spec} wrongs={0} onSubmit={async (c) => (await trySheet(spec.id as Ep3LockId, c)).fb} /></div>;
    return <DraftGap what="이 화면" />;
  };

  const statementTiles = sheets.map((sh) => (
    <button key={sh.who} type="button" data-talk={sh.who} onClick={() => { play('tap'); setTalkTo(sh.who); }} className="ms-press flex items-center gap-3 rounded-2xl bg-[#101c30] p-3 text-left ring-1 ring-[#ffd56a]/30">
      <Portrait id={sh.who} size={36} />
      <span className="min-w-0 flex-1"><span className="block text-[14px] font-black">진술 · {CHAR[sh.who]?.name}</span>
        <span className="block text-[11.5px] font-bold text-white/50">깬 줄 {sh.lines.filter((x) => x.broken).length} / {sh.lines.length} · 지금 증거로는 못 깨는 말도 있어요</span></span>
      <ChevronRight size={17} className="text-white/35" />
    </button>
  ));
  const openDev = device ? ep3.devices.find((d) => d.id === device.id) ?? null : null;
  const onlyPlace = places.length === 1 ? places[0] : null;
  const openPlace = place ? ep3.places.find((p) => p.id === place.id) ?? null : onlyPlace;
  // where we are: the plan's own address, or the room standing open on it
  const hereRoom = openPlace ? (place?.room ?? null) : null;
  const hereAt = openPlace ? `@${openPlace.id}${hereRoom ? `/${hereRoom}` : ''}` : null;
  // the cabinet: the room its plates are at — it is a room now, so the whole address has to match, or the
  // cabinet would hang on the plan and in every other room too
  const plateAt = ep3.steps[PLATE_LOCKS[0]]?.at ?? null;
  // Which actions earn a row under a room's picture. The picture is how a room is searched: a thing drawn in it is
  // found by tapping it there, and the row is only a way back once that has happened. Two things never get a row —
  // one whose spot has not been tapped yet, and one the panel below already lists, so the same four are not written
  // out twice on one screen. An action with nothing drawn for it has no other door, so it always gets its row.
  const rowShown = (a: Action3): boolean => {
    if (PLATE_KINDS.has(a.kind as LockSpec['kind']) && ep3.steps[a.id]?.at === plateAt) return false;
    const sp = spotOfLock.get(a.id);
    return !sp || found.spots.includes(sp);
  };
  const plates3: Plate3[] = PLATE_LOCKS.flatMap((id): Plate3[] => {
    const l = LOCKS3.find((x) => x.id === id);
    if (!l) return [];
    const n = ep3.steps[id];
    // met: pressed on the door in the picture at least once, so the panel may give it a row
    const sp = spotOfLock.get(id);
    return [{ id, label: n?.title ?? l.title, note: n?.todo, solved: solved.has(id), open: ready(id), met: !!sp && found.spots.includes(sp) }];
  });
  const goal = actsOf.goal[act];
  // the seed's title where the run carries one. Acts are how WE cut the story; a player is never shown 「n막」,
  // so a missing title, or a stand-in that is only a number, shows nothing
  const actTitle = /^\s*\d+\s*막\s*$/.test(actsOf.title[act] ?? '') ? '' : actsOf.title[act] ?? '';
  // what opened with this act, for its opening card: devices handed over, places (or a place's new rooms)
  const actItems: ActItem[] = actCard ? [
    ...ep3.devices.filter((d) => actsOf.dev.get(d.id) === act).map((d): ActItem => ({ key: `dev:${d.id}`, label: devName(d), who: d.owner,
      sub: [d.lock && !solved.has(d.lock) ? '잠김' : '', d.note ?? ''].filter(Boolean).join(' · '), onGo: () => { seenAct(act); openDevice(d.id, null); } })),
    // a device handed over before, with records that came with this act
    ...ep3.devices.filter((d) => actsOf.dev.get(d.id) !== act && found.devices.includes(d.id)).flatMap((d): ActItem[] => {
      const news = devCards(d.id).filter((c) => !foundCards.has(c.id) && actsOf.card.get(c.id) === act);
      if (!news.length) return [];
      const apps = [...new Set(news.map((c) => d.apps.find((x) => x.id === c.at?.split('/')[1])?.name).filter(Boolean))];
      return [{ key: `dev:${d.id}`, label: devName(d), who: d.owner, sub: `새 기록 ${news.length}${apps.length ? ` · ${apps.join(' · ')}` : ''}`, onGo: () => { seenAct(act); openDevice(d.id, null); } }];
    }),
    ...places.flatMap((pl): ActItem[] => {
      const rooms = (pl.map?.rooms ?? []).filter((r) => (r.act ?? 1) === act && roomOpen(r));
      if (actsOf.place.get(pl.id) !== act && !rooms.length) return [];
      return [{ key: `place:${pl.id}`, label: pl.label, icon: pl.icon, sub: rooms.length ? `새로 찍힌 칸 · ${rooms.map((r) => r.label).join(' · ')}` : pl.note,
        onGo: () => { seenAct(act); setTab('scene'); setPlace({ id: pl.id, room: null }); } }];
    }),
  ] : [];

  // ── the tabs' badges ──
  const unseenIn = (d: Device3) => (d.lock && !solved.has(d.lock) ? 0 : devCards(d.id).filter((c) => !foundCards.has(c.id)).length);
  const handed = ep3.devices;
  const sceneHot = places.some((pl) => placeNew(pl) || countPlace(pl).total > countPlace(pl).got) || (desk?.scene ? countScene(desk.scene).total > countScene(desk.scene).got : false);
  const badges = {
    scene: sceneHot,
    phone: handed.filter((d) => !found.devices.includes(d.id) || unseenIn(d) > 0).length,
    box: fresh.size + slots.length,
  };

  // a lock, met in the tab it was opened in
  // A lock needs its own dark ground. The scene tab draws no wash, so without this the venue art behind shows
  // straight through, and a lock that brings no panel of its own — a record being narrowed down, say — leaves its
  // small grey text sitting on a lit picture. The locks that build a panel themselves only gain contrast from it.
  const lockPanel = spec && sheetHere ? <div data-lock={spec.id} className="absolute inset-0 overflow-y-auto bg-[#070d18]/92 backdrop-blur-[2px]">
    {<div className="mx-auto w-full max-w-[520px] px-4 pb-8 pt-3">
        <div className="mb-3 flex items-center gap-2">
          <button type="button" aria-label="잠금 닫기" data-lock-back onClick={() => setSheet(null)} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><ChevronLeft size={18} /></button>
          <p className="flex-1 text-[17px] font-black">{spec.title}</p>
          {!solved.has(spec.id) && spec.kind !== 'look' && <button type="button" onClick={() => { setHintError(null); setHintFor(spec.id as HintTarget); }} className="ms-press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-[#ffd56a]"><Lightbulb size={14} />힌트</button>}
        </div>
        {sheetBody()}
      </div>}
  </div> : null;

  const sceneTab = lockPanel ?? (openPlace
    ? <div className="absolute inset-0"><PlaceView inline key={openPlace.id} place={openPlace} cards={cardsIn(openPlace.id)} fresh={new Set(cardsIn(openPlace.id).filter((c) => !foundCards.has(c.id)).map((c) => c.id))} actionsAt={actionsAt} rowShown={rowShown}
      room={place?.room ?? null} onRoom={(r) => setPlace((p) => ({ id: p?.id ?? openPlace.id, room: r }))} box={null}
      roomOpen={roomOpen} roomNew={(r) => roomNew(openPlace.id, r)} art={SLEEPLESS_ART} hooks={hooks} onAction={(id) => openLock(id, 'scene')} onOpenCard={openCard} onSeen={seen} onClose={() => setPlace(onlyPlace ? { id: onlyPlace.id, room: null } : null)}>
      {hereRoom === 'room' && sheets.length > 0 ? <div className="grid gap-2">{statementTiles}</div>
        : hereAt && hereAt === plateAt ? <MasterLock3 plates={plates3} onOpen={(id) => openLock(id, 'scene')} /> : undefined}
    </PlaceView></div>
    : <div className="absolute inset-0 overflow-y-auto"><div className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-3">
      <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-black tracking-[0.2em] text-[#7fd8ff]/80"><FlaskConical size={12} />DRAFT{actTitle ? ` · 「${actTitle}」` : ''}</p>
      {goal && <p data-goal className="mt-1 break-keep text-[13px] font-bold leading-snug text-white/75">{goal}</p>}
      {nextUp && <button type="button" data-next onClick={nextUp.go} className="ms-press mt-2 flex w-full items-center gap-2 rounded-2xl bg-[#ffe29a]/[0.08] px-3 py-2.5 text-left ring-1 ring-[#ffe29a]/35">
        <span className="ms-twinkle h-2 w-2 shrink-0 rounded-full bg-[#ffe29a]" /><span className="min-w-0 flex-1 break-keep text-[13px] font-black leading-snug text-[#ffe29a]">{nextUp.text}</span><ChevronRight size={16} className="shrink-0 text-[#ffe29a]/70" /></button>}
      {/* the desk itself: a picture to look around in */}
      {desk?.scene && <div className="mt-2"><SceneView scene={desk.scene} art={SLEEPLESS_ART} stateOf={spotState} onSpot={tapSpot} title="확인용 책상" /></div>}
      {places.length > 0 && <>
        <p className="mt-5 text-[12px] font-black text-white/55">현장</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {places.map((pl) => {
            const c = countPlace(pl);
            const talks = pl.id === 'room' ? sheets.filter((sh) => sh.lines.some((l) => !l.broken)).length : 0;
            const isNew = placeNew(pl);
            const left = c.total - c.got;
            const acting = actionsAt(`@${pl.id}`).length > 0;
            return <button key={pl.id} type="button" data-place={pl.id} data-new={isNew ? '1' : undefined} onClick={() => { play('tap'); setPlace({ id: pl.id, room: null }); }}
              className={`ms-press relative flex flex-col items-start gap-1 rounded-2xl bg-[#101c30] p-3 text-left ring-1 ${isNew || left > 0 || acting ? 'ring-[#ffe29a]/45' : 'ring-white/10'}`}>
              {isNew && <span className="absolute right-2.5 top-2.5 rounded-full bg-[#ffe29a] px-1.5 py-[1px] text-[9.5px] font-black tracking-wider text-[#1d160f]">NEW</span>}
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10"><Icon3View icon={pl.icon} size={18} /></span>
              <span className="text-[14px] font-black leading-tight">{pl.label}</span>
              {pl.note && <span className="line-clamp-1 text-[11px] font-bold text-white/45">{pl.note}</span>}
              <span className={`mt-0.5 flex items-center gap-1 rounded-full px-2 py-[2px] text-[10.5px] font-black ${c.total && !left ? 'bg-[#8ff0c0]/15 text-[#8ff0c0]' : left || acting ? 'bg-[#ffe29a]/12 text-[#ffe29a]' : 'bg-white/10 text-white/70'}`}>
                {(left > 0 || acting) && <span className="ms-twinkle h-1.5 w-1.5 rounded-full bg-[#ffe29a]" />}
                {acting ? '할 일이 있어요' : left ? `못 찾은 증거 ${left}` : c.total ? `다 찾음 ${c.got}` : talks ? `진술 ${talks}` : '둘러보기'}</span>
            </button>;
          })}
        </div>
      </>}
      <button type="button" onClick={() => { if (window.confirm('처음부터 다시 할까요? 이 초안의 진행이 지워져요.')) void run.restart(); }} className="mx-auto mt-8 flex items-center gap-1 text-[12px] font-bold text-white/35"><RotateCcw size={12} />처음부터</button>
    </div></div>);

  const phoneTab = lockPanel ?? (openDev
    ? <div className="absolute inset-0"><DeviceView inline key={openDev.id} device={openDev} cards={devCards(openDev.id)} fresh={new Set(devCards(openDev.id).filter((c) => !foundCards.has(c.id)).map((c) => c.id))} actions={devActions(openDev)} clock={now}
      app={device?.app ?? null} onApp={(a) => setDevice((d) => (d ? { ...d, app: a } : d))} box={null}
      onAction={(id) => openLock(id, 'phone')} onOpenCard={openCard} onSeen={seen} onClose={() => setDevice(null)} /></div>
    : <div className="absolute inset-0 overflow-y-auto"><div className="mx-auto w-full max-w-[560px] px-4 pb-10 pt-3">
      <p className="text-[12px] font-black text-white/55">기기 · {handed.length}</p>
      {!handed.length && <p className="mt-6 text-center text-[13px] font-bold text-white/45">아직 넘겨받은 기기가 없어요. 「현장」의 책상부터 봐요.</p>}
      <div className="mt-2 grid grid-cols-3 gap-2">
        {handed.map((d) => {
          const taken = found.devices.includes(d.id);
          const locked = !!d.lock && !solved.has(d.lock);
          const n = unseenIn(d);
          return <button key={d.id} type="button" data-device={d.id} onClick={() => openDevice(d.id, null)} className={`ms-press relative flex flex-col items-center gap-1 rounded-2xl bg-[#101c30] p-2.5 ring-1 ${!taken || (!locked && n) ? 'ring-[#ffe29a]/40' : 'ring-white/10'}`}>
            <Portrait id={d.owner} size={34} />
            <span className="w-full truncate text-center text-[12px] font-black">{d.name ?? CHAR[d.owner]?.name} {d.label}</span>
            <span className={`flex items-center gap-1 rounded-full px-1.5 py-[1px] text-[10px] font-black ${!taken ? 'bg-[#ffe29a]/12 text-[#ffe29a]' : locked ? 'bg-white/10 text-white/60' : n ? 'bg-[#ffe29a]/12 text-[#ffe29a]' : 'bg-[#8ff0c0]/15 text-[#8ff0c0]'}`}>
              {locked && <Lock size={9} />}{!taken ? '봉투 안' : locked ? '잠김' : n ? `안 본 기록 ${n}` : '다 봄'}</span>
          </button>;
        })}
      </div>
    </div></div>);

  const peopleTab = lockPanel ?? (<div className="absolute inset-0 overflow-y-auto">
    {!!ep3.suspects.cols.length && <div className="mx-auto w-full max-w-[560px] px-4 pt-3"><SuspectBoard3 board={myBoard} people={SUSPECTS3} onWho={setWho} onMark={markCell} onBadge={markBadge} /></div>}
    <People3 people={PEOPLE} ties={ep3.ties} outside={ep3.outside} cards={cards} fresh={fresh} sheets={sheets} devices={handed} solved={solved}
      who={who} onWho={setWho} gradeOf={(id) => grades.get(id) ?? null} onAll={() => setTab('box')} onTalk={(w) => setTalkTo(w)} onOpenCard={openCard} onDevice={(id) => openDevice(id, null)}
      onBrief={ep3.brief ? () => { play('tap'); setBriefOpen(true); } : undefined} /></div>);

  const boxTab = lockPanel ?? <div className="absolute inset-0"><Box3 cards={boxCards} fresh={fresh} side={side} cardOf={(id) => registry.get(id)}
    made={pairsMade} total={PAIRS_ALL} busy={pairBusy} onOpenCard={openCard} onPair={(a, b) => void makePair(a, b)} slots={slots} more={st.pair_more ?? 0}
    onHint={() => { const t = pairTargets(); if (t.length) { setHintError(null); setHintFor(t[0]); } }}
    warrant={reportFields ? () => { play('open'); setWarrantOpen(true); } : null} /></div>;

  return (
    <CardArtContext.Provider value={artLoader}>
    <Shell onExit={leave} {...exitAsk} bar={<>
      {/* The clock says the time moved in its own chip. A pill floating over the screen had nowhere to go that was
          not already someone's — the bar's chips at the top, a title under them, a room's list at the bottom — and
          the one place the news belongs is the clock it is news about. The chip keeps its spot in the row, so
          nothing moves around it; it only widens for the moment the old time is still being struck out. */}
      <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[12px] font-black text-[#7fd8ff] transition-colors ${tick ? 'bg-[#0b1220] ring-1 ring-[#7fd8ff]/60' : 'bg-black/40'}`}>
        <Clock size={13} />
        {tick ? <><span className="text-white/45 line-through">{tick.from}</span><ChevronRight size={13} className="text-white/45" />{tick.to}</> : <>01-10 {now}</>}
      </span>
      <Magnifiers n={st.tokens} />
      {!music.dataOff && <button type="button" aria-label={music.on ? '소리 끄기' : '소리 켜기'} aria-pressed={music.on} onClick={music.toggle} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10">
        {music.on ? <Volume2 size={17} className="text-white/70" /> : <VolumeX size={17} className="text-white/40" />}</button>}
      <button type="button" aria-label="힌트" onClick={() => { const t = hintTargets(); if (t.length) { setHintError(null); setHintFor(t[0]); } }} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><Lightbulb size={17} className="text-[#ffd56a]" /></button>
    </>} tabs={<TabBar3 tab={tab} onTab={(t) => {
      // the tab in front, tapped again, goes back to its own first screen (the phone list, the desk, the people)
      if (t !== tab) { setTab(t); return; }
      if (sheetHere) setSheet(null);
      if (t === 'phone') setDevice(null);
      else if (t === 'scene') setPlace(null);
      else if (t === 'people') setWho(null);
    }} badges={badges} />}>
      <div data-tab-panel={tab} className={`absolute inset-0 ${tab === 'scene' ? '' : 'bg-[#070d18]/85 backdrop-blur-[2px]'}`}>
        {tab === 'scene' ? sceneTab : tab === 'phone' ? phoneTab : tab === 'box' ? boxTab : peopleTab}
      </div>
      {toast && <div className="ms-fade-up pointer-events-none fixed inset-x-0 bottom-24 z-[99] mx-auto w-fit max-w-[90vw] rounded-full bg-black/85 px-4 py-2.5 text-[13px] font-black text-white ring-1 ring-white/15">{toast}</div>}

      {viewer && <ClueViewer clue={viewer} no={found.cards.indexOf(viewer.id) + 1} pinned={save.pins[viewer.id]} onClose={() => setViewer(null)}
        titleOf={(id) => registry.get(id)?.title ?? id}
        onPin={(w) => setSave((p) => { const pins = { ...p.pins }; if (w) pins[viewer.id] = w; else delete pins[viewer.id]; return { ...p, pins }; })} />}

      {pairShow && LOCKS3.find((l) => l.id === pairShow)?.kind === 'pair' && (() => {
        const rv = reveals[pairShow as LockId];
        const made = (rv?.clues ?? []).find((c) => c.from);
        const [x, y] = made?.from ?? [];
        const topic = ep3.steps[pairShow]?.title ?? '합치기';
        return <PairMerge topic={topic} a={registry.get(x ?? '')} b={registry.get(y ?? '')} made={made}
          lines={rv?.ep3?.say ?? []} onOpenCard={(c) => { setPairShow(null); openCard(c); }} onClose={() => setPairShow(null)} />;
      })()}
      {pairShow && LOCKS3.find((l) => l.id === pairShow)?.kind !== 'pair' && (() => {
        const rv = reveals[pairShow as LockId];
        const texts = [...(rv?.ep3?.links ?? []).map((l) => l.text), ...Object.values(rv?.ep3?.fixes ?? {}).map((f) => f.text)];
        // the cards the case is built on, by name; the background ones only as a count (they wait under 「배경 기록」)
        const got = (rv?.clues ?? []).filter((c) => !c.side);
        const more = (rv?.clues ?? []).length - got.length;
        // a whole phone or laptop opening: a count, not a list (its apps are for looking through one by one)
        const many = got.length > 5;
        return <div data-pair-result="lock" className="fixed inset-0 z-[96] flex items-end justify-center bg-black/60" onClick={() => setPairShow(null)}>
          <div className="ms-sheet m-3 mb-[max(env(safe-area-inset-bottom),16px)] w-full max-w-[460px] rounded-[22px] bg-[#101c30] p-4 ring-1 ring-[#7fd8ff]/40" onClick={(e) => e.stopPropagation()}>
            <p className="flex items-center gap-1.5 text-[12px] font-black text-[#7fd8ff]"><Link2 size={14} />열렸어요 · 안에서 나온 것</p>
            {texts.map((t, i) => <p key={i} className="mt-2 break-keep text-[15.5px] font-black leading-snug">{t}</p>)}
            {many && <p className="mt-2 break-keep text-[15.5px] font-black leading-snug">새 증거 {got.length + more}장. 앱을 하나씩 열어 보면 어디서 나왔는지 보여요.</p>}
            {!many && got.length > 0 && <div className="mt-3 grid max-h-[42vh] gap-1.5 overflow-y-auto">{got.map((c) => <button key={c.id} type="button" onClick={() => { setPairShow(null); openCard(c); }}
              className="ms-press flex items-center gap-2 rounded-xl bg-white/[0.07] px-3 py-2 text-left"><span className="rounded-full bg-[#ffd56a] px-1.5 py-[1px] text-[9.5px] font-black text-[#1d160f]">새 증거</span><span className="min-w-0 flex-1 truncate text-[13.5px] font-black">{c.title}</span><ChevronRight size={15} /></button>)}</div>}
            {!many && more > 0 && <p className="mt-2 text-[12px] font-bold text-white/45">배경 기록 +{more} · 「증거」 맨 아래</p>}
            <button type="button" onClick={() => setPairShow(null)} className="ms-press mt-4 w-full rounded-xl bg-[#7fd8ff] py-3 text-[14px] font-black text-[#0b1220]">계속</button>
          </div>
        </div>;
      })()}
      {warrantOpen && reportFields && (() => {
        const f = reportFields.find((x) => x.id === 'killer') ?? reportFields[0];
        return <Warrant3 field={f} extra={reportFields.filter((x) => x.id !== f.id)} cards={boxCards} side={side} busy={reportBusy} onSubmit={(a, e) => void submitWarrant(a, e)} onClose={() => setWarrantOpen(false)} />;
      })()}
      {talkTo && (() => { const sh = sheets.find((x) => x.who === talkTo); return sh ? <Interrogation gentle sheet={sh} cards={boxCards.filter((c) => !side(c))} onPresent={present} onClose={() => setTalkTo(null)}
        onOpenCard={(id) => { const c = registry.get(id); if (c) openCard(c); }} picks={st.picks} lies={st.lies?.[talkTo]} backdrop={INTERROGATION_ART3} /> : null; })()}

      {hintFor && <HintSheet target={hintFor} setTarget={(t) => { setHintError(null); setHintFor(t); }} open={hintTargets().includes(hintFor) ? hintTargets() : [hintFor, ...hintTargets()]} texts={st.hints[hintFor] ?? []}
        tokens={st.tokens} member={run.member} pieces={wallet?.pieces ?? null} busy={hintBusy} error={hintError}
        onBuy={async (tier, pay) => { setHintBusy(true); setHintError(await run.buyHint(hintFor, tier, pay)); setHintBusy(false); }} onClose={() => setHintFor(null)} />}

      {actCard && <ActCard3 act={act} title={actTitle} clock={now} goal={goal} items={actItems} asks={0}
        onNotebook={() => { seenAct(act); setTab('box'); }} onDone={() => seenAct(act)} />}
      {cuts.length > 0 && !pairShow && <CutScene key={cuts.length} cut={cuts[0]} art={SLEEPLESS_ART} onDone={() => setCuts((p) => p.slice(1))} />}
      {cuts.length === 0 && !pairShow && talk.length > 0 && <TalkOverlay lines={talk} onDone={() => setTalk([])} tick={tick} after={null} />}
      {curtain && cuts.length === 0 && talk.length === 0 && <Curtain text={curtain} onDone={() => setCurtain(null)} />}
      {notes.length > 0 && cuts.length === 0 && talk.length === 0 && !curtain && !talkTo && <NotifyBanner key={notes.length} note={notes[0]} onDone={() => setNotes((p) => p.slice(1))}
        onGo={notes[0].at ? () => { const to = notes[0].at!; setNotes((p) => p.slice(1)); go(to); } : undefined} />}
      {/* The time-moved pill is centred on the whole width, so at the top it had the bar's own chips to its left and
          right and cut the magnifier count in half on a phone. Every row up there is spoken for — the bar, then a
          screen's title — so it says its piece from the bottom, the same place the other passing notices use, just
          above the toast line so the two can stack rather than sit on each other. */}
      {run.askResume && <Sheet title="이어서 할까요?" onClose={() => run.setAskResume(false)}>
        <p className="text-[13.5px] font-bold text-white/70">지난번에 하던 데서 이어서 할 수 있어요.</p>
        <div className="mt-4 flex gap-2">
          <button type="button" data-resume-go onClick={() => run.setAskResume(false)} className="ms-press flex-1 rounded-xl bg-[#7fd8ff] py-3 text-[14px] font-black text-[#0b1220]">이어서</button>
          <button type="button" data-resume-restart onClick={() => void run.restart()} className="ms-press flex-1 rounded-xl bg-white/10 py-3 text-[14px] font-black">처음부터</button>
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

function Shell({ children, onExit, asking, setAsking, bar, tabs }: { children: React.ReactNode; onExit: () => void; asking: boolean; setAsking: (v: boolean) => void; bar?: React.ReactNode; tabs?: React.ReactNode }) {
  return (
    <div className="ms-root fixed inset-0 z-[90] flex flex-col overflow-hidden bg-[#070b14] text-white">
      <style>{MS_CSS + EP3_CSS}</style>
      {/* eslint-disable-next-line @next/next/no-img-element -- the lab, a fixed webp with no text in it */}
      <img src={`${SLEEPLESS_ART}/bg/lounge.webp`} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      <div className="relative flex items-center gap-2 px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)]">
        <button type="button" aria-label="나가기" onClick={() => { play('tap'); setAsking(true); }} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/10"><X size={18} /></button>
        <span className="flex-1" />
        {bar}
      </div>
      <div className={`relative flex-1 ${tabs ? 'overflow-hidden' : 'overflow-y-auto'}`}>{children}</div>
      {tabs}
      {asking && <div className="absolute inset-0 z-[99] grid place-items-center bg-black/70 px-6" onClick={() => setAsking(false)}>
        <div role="alertdialog" aria-modal="true" aria-label="나가시겠어요?" data-exit-ask onClick={(e) => e.stopPropagation()} className="ms-pop w-full max-w-[320px] rounded-3xl bg-[#101c30] p-5 text-center shadow-2xl ring-1 ring-white/15">
          <p className="text-[17px] font-black">나가시겠어요?</p>
          <p className="mt-1.5 text-[13px] font-bold text-white/60">하던 데는 저장돼요. 다시 들어오면 이어서 할 수 있어요.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" data-exit-stay onClick={() => setAsking(false)} className="ms-press rounded-2xl bg-[#7fd8ff] py-3 text-[14px] font-black text-[#0b1220]">계속하기</button>
            <button type="button" data-exit-go onClick={onExit} className="ms-press rounded-2xl bg-white/10 py-3 text-[14px] font-black text-white/80">나가기</button>
          </div>
        </div>
      </div>}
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
    <div data-sheet className="fixed inset-0 z-[93] flex items-end justify-center bg-black/70" onClick={onClose}>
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

/** Every pair of the episode: the box counts toward this one number from the start, so it never jumps as acts open. */
const PAIRS_ALL = LOCKS3.filter((l) => l.kind === 'pair').length;

/** The case in three pages, then the desk (bible §1-0). */
function Intro({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const pages = EPISODE3.letter.body;
  return (
    // the whole page turns it (a tap on the picture too, not only on the words)
    <button type="button" onClick={() => { play('tap'); if (i < pages.length - 1) setI(i + 1); else onDone(); }} className="relative grid h-full w-full place-items-end text-left">
      {/* eslint-disable-next-line @next/next/no-img-element -- one picture per page, fixed webps with no text in them */}
      <img key={i} src={`${SLEEPLESS_ART}/${INTRO_ART3[Math.min(i, INTRO_ART3.length - 1)]}.webp`} alt="" className="ms-fade absolute inset-0 h-full w-full object-cover opacity-75" />
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,11,20,.1)_20%,#070b14_78%)]" />
      <span className="relative block w-full max-w-[460px] p-6 pb-12">
        <p className="font-mono text-[11px] font-black tracking-[0.25em] text-[#7fd8ff]">PUZZLE CRIME · EP.3 · DRAFT</p>
        <p key={i} className="ms-fade-up mt-3 break-keep text-[19px] font-black leading-[1.6]">{pages[i]}</p>
        <p className="mt-6 text-[12px] font-bold text-white/50">{i + 1} / {pages.length} · 눌러서 넘기기</p>
      </span>
    </button>
  );
}

/** Steps through lines: taps in the first 400 ms of a line are ignored, and back() returns to the previous line. */
function useLineStep(count: number, onDone: () => void) {
  const [i, setI] = useState(0);
  const shown = useRef(0);
  useEffect(() => { shown.current = Date.now(); }, [i]);
  const next = () => { if (Date.now() - shown.current < 400) return; play('tap'); if (i < count - 1) setI(i + 1); else onDone(); };
  const back = i > 0 ? (e: React.MouseEvent) => { e.stopPropagation(); play('tap'); setI(i - 1); } : null;
  return { i, next, back };
}
const BackLine = ({ onBack }: { onBack: ((e: React.MouseEvent) => void) | null }) => onBack
  ? <button type="button" aria-label="이전 대사" onClick={onBack} className="ms-press rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-black text-white/70">◂ 이전</button> : <span />;

function TalkOverlay({ lines, onDone, after, tick }: { lines: Line[]; onDone: () => void; after?: { label: string; onGo: () => void } | null; tick?: { from: string; to: string } | null }) {
  const { CHAR } = useEpisode();
  const { i, next, back } = useLineStep(lines.length, onDone);
  const l = lines[Math.min(i, lines.length - 1)];
  const last = i >= lines.length - 1;
  return (
    <div className="fixed inset-0 z-[97] flex flex-col items-center justify-end bg-black/55" onClick={next}>
      {tick && <p className="ms-fade-up flex items-center gap-2 rounded-full bg-black/80 px-3.5 py-1.5 font-mono text-[12.5px] font-black ring-1 ring-[#7fd8ff]/40">
        <Clock size={13} className="text-[#7fd8ff]" /><span className="text-white/45 line-through">{tick.from}</span><ChevronRight size={13} className="text-white/45" /><span className="text-[#7fd8ff]">{tick.to}</span></p>}
      <div key={i} className="ms-fade-up m-3 mb-[max(env(safe-area-inset-bottom),20px)] flex w-full max-w-[460px] items-start gap-3 rounded-[22px] bg-[#101c30] p-4 ring-1 ring-[#7fd8ff]/30">
        {l.who === 'sys' ? <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10"><NotebookPen size={20} /></span> : <Portrait id={l.who} expr={l.expr} size={48} />}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-black text-[#7fd8ff]">{l.who === 'sys' ? '수사 수첩' : CHAR[l.who]?.name}</p>
          <p className="mt-1 break-keep text-[15px] font-bold leading-relaxed">{l.text}</p>
          {last && after ? <button type="button" onClick={(e) => { e.stopPropagation(); play('open'); after.onGo(); }} className="ms-press mt-3 flex w-full items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-left">
            <MessageCircle size={16} className="text-[#7fd8ff]" /><span className="min-w-0 flex-1 truncate text-[13.5px] font-black">{after.label}</span><span className="text-[12px] font-black text-white/60">서윤</span><ChevronRight size={16} />
          </button> : <p className="mt-2 flex items-center justify-between text-[11px] font-bold text-white/40"><BackLine onBack={back} /><span>{i + 1}/{lines.length} ▸</span></p>}
        </div>
      </div>
    </div>
  );
}

/** 합치기 (오너 12/28: 「합치면 '이어졌어요'가 휙 지나가 버려서 뭐가 일어났는지 모르겠다」).
 *  전에는 쌍이 아무 카드도 내놓지 않아서, 글자 몇 줄이 떴다 사라지는 게 전부였어요. 이제 두 장이 나란히 서고,
 *  수사관과 그 자리에 어울리는 사람의 말이 한 줄씩 흐르고, 말이 끝나면 두 장이 가라앉으면서 그 자리에서 새 카드
 *  한 장이 올라와요 — 「빈 종이 + 펜 = 글 써진 종이」. 두 장은 없어지지 않고, 결과도 증거함에 남아요.
 *  아무 데나 누르면 다음 줄, 「건너뛰기」로 말을 한 번에 건너뛰어요. */
function PairMerge({ topic, a, b, made, lines, onOpenCard, onClose }: {
  topic: string; a: Clue | undefined; b: Clue | undefined; made: Clue | undefined;
  lines: Line[]; onOpenCard: (c: Clue) => void; onClose: () => void;
}) {
  const { CHAR } = useEpisode();
  const [i, setI] = useState(0);
  // 말이 없으면 (옛 판) 바로 합쳐요
  const [stage, setStage] = useState<'talk' | 'fuse' | 'done'>(lines.length ? 'talk' : 'fuse');
  const rang = useRef(false);
  useEffect(() => {
    if (stage !== 'fuse' || rang.current) return;
    rang.current = true;
    play('unlock'); buzz([10, 30, 10]);
    const t = setTimeout(() => setStage('done'), 620);
    return () => clearTimeout(t);
  }, [stage]);
  const next = () => {
    if (stage === 'talk') { if (i + 1 < lines.length) { setI(i + 1); play('tap'); } else setStage('fuse'); return; }
    if (stage === 'done') onClose();
  };
  const l = lines[i];
  const fusing = stage !== 'talk';
  const mini = (c: Clue | undefined) => (c
    ? <div className="min-w-0 flex-1 rounded-xl bg-black/30 px-2.5 py-2 ring-1 ring-white/10">
        <span className="block truncate text-[12.5px] font-black text-white/90">{c.title}</span>
        <span className="block truncate text-[10.5px] font-bold text-white/45">{c.summary}</span>
      </div>
    : <span className="min-w-0 flex-1" />);
  return (
    // 한 판에 다 담아요: 뒤의 증거함 목록이 글자 사이로 비쳐 보이면 뭘 읽는지 알 수 없어요
    <div data-pair-merge className="fixed inset-0 z-[96] flex flex-col justify-end bg-black/80 backdrop-blur-[3px]" onClick={next}>
      <div className="ms-sheet mx-auto m-3 mb-[max(env(safe-area-inset-bottom),16px)] w-full max-w-[460px] rounded-[22px] bg-[#0c1626] p-3.5 ring-1 ring-[#7fd8ff]/35">
        <p className="mb-2 flex items-center gap-1.5 px-0.5 text-[12px] font-black text-[#7fd8ff]"><Link2 size={14} />{topic}</p>
        {/* 왼쪽 ＋ 오른쪽 → 결과. 두 장은 가라앉고 그 자리에 새 카드가 올라와요 */}
        <div className="relative mb-2">
          <div className={`flex items-stretch gap-1.5 transition-all duration-500 ${fusing ? 'translate-y-2 scale-[0.97] opacity-0' : 'opacity-100'}`}>
            {mini(a)}<span className="self-center text-[15px] font-black text-white/40">＋</span>{mini(b)}
          </div>
          {stage === 'done' && made && <button type="button" data-made-card={made.id} onClick={(e) => { e.stopPropagation(); onOpenCard(made); }}
            className="ms-press ms-fade-up absolute inset-0 flex items-center gap-2 rounded-xl bg-[#ffd56a]/15 px-2.5 py-2 text-left ring-1 ring-[#ffd56a]/50">
            <span className="shrink-0 rounded-full bg-[#ffd56a] px-1.5 py-[1px] text-[9.5px] font-black text-[#1d160f]">새 증거</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-black text-[#ffd56a]">{made.title}</span>
              <span className="block truncate text-[10.5px] font-bold text-white/50">{made.summary}</span></span>
            <ChevronRight size={15} className="shrink-0 text-white/40" />
          </button>}
        </div>
        {stage === 'talk' && l && <div key={i} className="ms-fade-up flex items-start gap-3 rounded-2xl bg-white/[0.05] p-3.5 ring-1 ring-white/10">
          {l.who === 'sys' ? <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10"><NotebookPen size={18} /></span> : <Portrait id={l.who} expr={l.expr} size={44} />}
          <span className="min-w-0 flex-1">
            <span className="block text-[11.5px] font-black text-[#7fd8ff]">{l.who === 'sys' ? '수사 수첩' : CHAR[l.who]?.name}</span>
            <span className="mt-0.5 block break-keep text-[14.5px] font-bold leading-relaxed text-white/95">{l.text}</span>
            <span className="mt-1.5 block text-right text-[11px] font-bold text-white/35">{i + 1}/{lines.length} ▸</span>
          </span>
        </div>}
        {fusing && <div className="ms-fade-up rounded-2xl bg-white/[0.05] p-3.5 ring-1 ring-white/10">
          <p className="break-keep text-[14.5px] font-black leading-snug text-white/95">{made ? made.lines?.[0] ?? made.summary : '두 장이 이어졌어요.'}</p>
          {stage === 'done' && made && <p className="mt-1.5 text-[11.5px] font-bold text-white/45">증거함 「{made.group ?? '합쳐서 알게 된 것'}」에 들어갔어요</p>}
        </div>}
        <div className="mt-2 flex gap-2">
          {stage === 'talk' && lines.length > 1 && <button type="button" data-merge-skip onClick={(e) => { e.stopPropagation(); setStage('fuse'); }}
            className="ms-press rounded-xl bg-white/[0.08] px-4 py-2.5 text-[13px] font-black text-white/60">건너뛰기</button>}
          <button type="button" data-merge-go onClick={(e) => { e.stopPropagation(); next(); }}
            className="ms-press flex-1 rounded-xl bg-[#7fd8ff] py-2.5 text-[13.5px] font-black text-[#0b1220]">{stage === 'done' ? '계속' : '다음'}</button>
        </div>
      </div>
    </div>
  );
}

/** A scene changes: one picture, where and when, a line or two; a tap moves on. */
function CutScene({ cut, art, onDone }: { cut: Cut3; art: string; onDone: () => void }) {
  const { CHAR } = useEpisode();
  const { i, next, back } = useLineStep(cut.lines.length, onDone);
  const held = useHeldSrc(cut.card);
  const src = cut.pic ? `${art}/${cut.pic}.webp` : held ?? null;
  useEffect(() => { play('notify'); buzz([40, 60, 40]); }, []);
  const l = cut.lines[Math.min(i, cut.lines.length - 1)];
  return (
    <div className="ms-fade fixed inset-0 z-[98] flex flex-col bg-black" onClick={next}>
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
          {l.who !== 'sys' && <p className="text-[12px] font-black text-[#7fd8ff]">{CHAR[l.who]?.name}</p>}
          <p className={`mt-1 break-keep font-bold leading-relaxed ${l.who === 'sys' ? 'text-[16px] text-white/80' : 'text-[16px]'}`}>{l.text}</p>
          <p className="mt-2 flex items-center justify-between text-[11px] font-bold text-white/40"><BackLine onBack={back} /><span>{i + 1}/{cut.lines.length} ▸</span></p>
        </div>
      </div>}
    </div>
  );
}

/** A phone notification dropping in from the top, with a sound and a buzz; it goes by itself after a few seconds. */
function NotifyBanner({ note, onDone, onGo }: { note: Notify3; onDone: () => void; onGo?: () => void }) {
  // the parent passes a new onDone on every render: keep the latest in a ref so the six seconds are not restarted
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => { play('notify'); buzz([40, 60, 40]); const t = window.setTimeout(() => done.current(), 6000); return () => window.clearTimeout(t); }, []);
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

const SLOT_NAMES: Record<string, string> = { killer: '범인', cause: '사인', time: '시각', hider: '숨긴 사람' };
const SLOT_ORDER = Object.keys(SLOT_NAMES);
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
        {/* which slot of the warrant held: a missed ending says where, not only that it missed */}
        {result.checks && Object.keys(result.checks).length > 0 && <div className="mt-4 grid gap-1.5 text-left" data-result-checks>
          {Object.entries(result.checks).sort(([a], [b]) => SLOT_ORDER.indexOf(a) - SLOT_ORDER.indexOf(b)).map(([k, ok]) => <p key={k} className={`flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-black ${ok ? 'bg-[#1f7a4d]/25 text-[#8ff0c0]' : 'bg-[#ff7a7a]/10 text-[#ff9a9a]'}`}>
            <span>{SLOT_NAMES[k] ?? k}</span><span className="text-[12px]">{ok ? '영장에 들어갔어요' : '이 칸은 이름 · 카드가 모자랐어요'}</span></p>)}
        </div>}
        <div className="mt-6 grid gap-2">
          <button type="button" onClick={onReplay} className="ms-press rounded-xl bg-white/10 py-3 text-[14px] font-black">엔딩 다시 보기</button>
          <button type="button" onClick={onRestart} className="ms-press rounded-xl bg-[#7fd8ff] py-3 text-[14px] font-black text-[#0b1220]">처음부터 다시</button>
        </div>
        <p className="mt-6 text-[11.5px] font-bold text-white/40">초안이에요. 기록판과 엔딩 모음은 아직 없어요.</p>
        <PushSlot ending={result.ending} />
      </div>
    </div>
  );
}
