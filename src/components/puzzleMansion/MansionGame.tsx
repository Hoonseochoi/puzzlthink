"use client";

// 「퍼즐 저택 살인사건」 — 퍼즐 크라임 EP.2, PUZZLTHINK ORIGINAL. The house of puzzles: the invitation → the front door
// (code) → the house, room by room and act by act (three acts; their titles come with the cards that open them), the
// evidence box (증거함 · 관계도 · 수첩), the people's statements, the culprit's moves, the report at noon → one of seven
// endings and its 「그 후」. The server (ms_* RPCs, episode 'ep2') checks every code, every place looked at, every card
// held up and every combination, and sends what each opens; this file draws the screens on top of the shared run
// (lib/missingStudy/useCrimeRun) and the shared pieces of components/missingStudy.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { forgetLayer, hasLayer, popLayerThen, pushLayer } from '@/lib/backStack';
import { ArrowLeft, Archive, BookOpen, Check, ChevronRight, Clock, Eye, Gavel, Hourglass, KeyRound, Lightbulb, Lock, Mail, Map as MapIcon, Menu, MessageCircle, RotateCcw, Search, Smartphone, Snowflake, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useWallet } from '@/lib/pieceWallet';
import type { AwayShow, CharId, Clue, Ending, HintTarget, LockId, Room, StatementView, WatchView } from '@/lib/missingStudy/types';
import { EndingShelf, GRADE_NEED, RecordsSheet } from '../missingStudy/Records';
import { SceneBg } from '../missingStudy/Scenes';
import { checkNewIcons } from '@/components/IconUnlock';
import { CardArtContext, cardArtLoader } from '@/lib/missingStudy/cardArt';
import { EpisodeProvider } from '@/lib/missingStudy/episodeContext';
import { ResultReview } from '../missingStudy/Reviews';
import PushSlot from '../push/PushSlot';
import { EPISODE2, LOCK2, ROOM2 } from '@/lib/missingStudy/episode2';
import { type MsResult, clock, msCombine, msEvent, msPicks, msPresent, msReport2 } from '@/lib/missingStudy/client';
import { useCrimeRun } from '@/lib/missingStudy/useCrimeRun';
import { buzz, isMuted, play, setMuted } from '@/lib/missingStudy/sfx';
import { type LockFeedback } from '../missingStudy/Locks';
import { NumberLock } from '../missingStudy/NumberLock';
import { ClueTile, LetterLine } from '../missingStudy/ClueCard';
import { ClueViewer, EndingPlayer, HintSheet, Magnifiers, MomentCutIn, RankingSheet } from '../missingStudy/Panels';
import { Interrogation, type PresentOutcome } from '../missingStudy/Interrogation';
import { WatchMoment } from '../missingStudy/Watch';
import { EvidenceBox, type BoxCard } from '../missingStudy/EvidenceBox';
import { Report2, type Draft2 } from '../missingStudy/Report2';
import { Timeline } from '../missingStudy/Timeline';
import { Portrait } from '../missingStudy/Cast';
import { MS_CSS } from '../missingStudy/motion';
import { MANSION_ART } from './Cast';
import { RelationMap } from './RelationMap';
import { FloorPlan, type RoomState } from './FloorPlan';
import { ObjectArt } from './ObjectArt';
import { BellsLock, BlocksLock, CipherLock, GyulhapLock, HiddenWordLock, MagicLock, OwnersLock, PatternLock, PropMapLock, RubbingPad, SafeLock, SpotDiffLock, StarPicture, TimeFix, pencilOf } from './Locks2';
import { CHOI_PHONE_GYULHAP, CHOI_PHONE_HAPS, CAMERA2, LOGIC2, PARK_SAFE, STUDY_BLOCKSTACK } from '@/lib/missingStudy/puzzles2';
import { KnifeSlotsLock, LogicLock } from './LogicLock';
import { CameraLock } from './CameraLock';
import { say, sayAll, sayX, setCrimeLang } from '@/lib/missingStudy/say';

const INK = '#15110d', GOLD = '#d4b06a';
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
type Phone = 'son' | 'ahn' | 'park' | 'choi' | 'kim';
type Sheet = { kind: 'lock'; id: LockId } | { kind: 'obj'; room: Room['id']; obj: string } | { kind: 'rub' } | { kind: 'phones' } | { kind: 'phone'; who: Phone } | { kind: 'rules'; page?: number } | null;
const PHONE_LOCK: Record<Phone, LockId | null> = { son: 'son-phone', ahn: null, park: 'park-phone', choi: 'choi-phone', kim: 'kim-phone' };
const PHONE_NAME: Record<Phone, string> = { son: '도련님 폰', ahn: '가정부 폴더폰', park: '박비서 폰', choi: '회장 폰', kim: '김변호사 폰' };

/** words: the dictionary of the game's language (lib/missingStudy/say); null is Korean, as it is written. */
export default function MansionGame({ onExit, words = null }: { onExit: () => void; words?: Record<string, string> | null }) {
  useState(() => setCrimeLang(words ? 'en' : 'ko', words)); // before the first screen is drawn
  // a layout effect: it is back before the run's own effects ask the server for its words
  useLayoutEffect(() => { setCrimeLang(words ? 'en' : 'ko', words); return () => setCrimeLang('ko', null); }, [words]);
  return <EpisodeProvider episode={sayAll(EPISODE2)}><Mansion onExit={onExit} /></EpisodeProvider>;
}

function Mansion({ onExit }: { onExit: () => void }) {
  const [toastText, setToast] = useState<{ key: number; text: string } | null>(null);
  const toast = useCallback((text: string) => setToast({ key: Date.now(), text }), []);
  const [moment, setMoment] = useState<string | null>(null);
  const pendingOpen = useRef<string | null>(null);
  const run = useCrimeRun(sayAll(EPISODE2).id, {
    onReveal: (lock, r) => {
      const look = sayAll(LOCK2)[lock]?.kind === 'look';
      // 1막's hand puzzles stand where a look was: they hand over its card the same way (and a 돋보기, as any lock)
      const hand = sayAll(LOCK2)[lock]?.kind === 'logic' || sayAll(LOCK2)[lock]?.kind === 'slots';
      // a look that hands over a card says what was found and where it went
      const got = look ? r.clues?.find((c) => !c.side) ?? r.clues?.[0] : hand ? r.clues?.find((c) => !c.side) : undefined;
      if (got) { window.setTimeout(() => { toast(say('찾았다! 「{0}」 · 증거함에 넣었다{1}', got.title, hand ? say(' · 돋보기 +1') : '')); play('clue'); buzz(15); }, hand ? 500 : 0); }
      else if (r.toast) window.setTimeout(() => { toast(look ? r.toast! : say('{0} · 돋보기 +1', r.toast)); play(look ? 'clue' : 'token'); }, look ? 0 : 500);
      if (r.act?.title) window.setTimeout(() => setMoment(say('{0}막 · {1}', r.act!.no, r.act!.title)), 900);
      const first = r.clues?.[0];
      // the notepad: rub it first, the card after
      if (r.rubbing) { window.setTimeout(() => setSheet({ kind: 'rub' }), 300); return; }
      if (first) pendingOpen.current = first.id;
    },
  });
  const { st, save, setSave } = run;
  // pictures the server keeps for some cards, asked for once per run
  const runId = st?.run;
  const artLoader = useMemo(() => (runId ? cardArtLoader(runId) : null), [runId]);
  const wallet = useWallet(run.member && !!st?.member);
  const [muted, setMute] = useState(() => (typeof window === 'undefined' ? false : isMuted()));
  const [room, setRoom] = useState<Room['id'] | null>(null);
  const [menu, setMenu] = useState(false);
  const [boards, setBoards] = useState<'records' | 'ranking' | null>(null);
  const [lastFloor, setLastFloor] = useState<1 | 2>(1);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [box, setBox] = useState(false);
  const [viewer, setViewer] = useState<Clue | null>(null);
  const [talk, setTalk] = useState<CharId | null>(null);
  /** The line a candidate chip opened the interrogation on (picked already there). */
  const [talkLine, setTalkLine] = useState<string | null>(null);
  const [people, setPeople] = useState(false);
  const [hintFor, setHintFor] = useState<HintTarget | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  /** The 진술 coach (owner 12/12): once nothing is left to find, open or combine, a two-step walkthrough points at the
   *  dock's 진술 (step 'dock') and then at the person to question (step 'pick'); `key` marks it seen for this act. */
  const [coach, setCoach] = useState<{ step: 'dock' | 'pick'; key: string } | null>(null);
  const markCoach = (key: string) => setSave((p) => (p.seen.includes(key) ? p : { ...p, seen: [...p.seen, key] }));
  const endCoach = () => { if (coach) markCoach(coach.key); setCoach(null); };
  const closePeople = () => { setPeople(false); setCoach(null); };
  /** The act brief (owner 12/12): once an act's cut-in has played, what to do now and how many lies still stand. */
  const [brief, setBrief] = useState<number | null>(null);
  const endBrief = () => { if (brief) setSave((p) => (p.seen.includes(`brief:act:${brief}`) ? p : { ...p, seen: [...p.seen, `brief:act:${brief}`] })); setBrief(null); };
  /** 「저택에서 나갈까요?」: back on the house map asks first; 'closing' plays its way out. */
  const [exitAsk, setExitAsk] = useState<'open' | 'closing' | null>(null);
  const closeExitAsk = useCallback(() => {
    setExitAsk((v) => (v === 'open' ? 'closing' : v));
    window.setTimeout(() => setExitAsk((v) => (v === 'closing' ? null : v)), 170);
  }, []);
  const [report, setReport] = useState(false);
  // the 신고 screen's candidates per field (ms_picks), fetched each time it opens
  const [reportPicks, setReportPicks] = useState<Record<string, string[]> | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [ending, setEnding] = useState<'play' | 'explain' | 'result' | null>(null);
  const [shownWatch, setShownWatch] = useState<string | null>(null);
  /** A timed absence just began: its cut-in (the move's id), and its return move on screen. */
  const [awayCut, setAwayCut] = useState<string | null>(null);
  const [awayBack, setAwayBack] = useState(false);
  /** The inner-monologue nudge towards a statement (the goal line's text), and who it points at. */
  const [thought, setThought] = useState<{ text: string; who: CharId } | null>(null);

  // ── System back (Android back, browser back): one step back inside the game, never straight out of it. Card → hint
  // → lock or phone → statements → evidence box / report → room → the house map → 「저택에서 나갈까요?」, and back once
  // more closes that question again. One history entry is kept on the shared back stack (src/lib/backStack.ts) for as
  // long as the game is open: a back press pops it, closes the top layer (or asks on the map), and the entry comes
  // back. Only 나가기 (the question's, the map's arrow, the result's) gives it up, then leaves through #play.
  const layers: [boolean, () => void][] = [
    [exitAsk === 'open', closeExitAsk], [coach?.step === 'dock', endCoach], [brief !== null, endBrief],
    [!!viewer, () => setViewer(null)], [!!hintFor, () => setHintFor(null)], [!!sheet, () => setSheet(null)],
    [!!talk, () => setTalk(null)], [people, closePeople], [report, () => setReport(false)], [box, () => setBox(false)],
    [confirmRestart, () => setConfirmRestart(false)], [menu, () => setMenu(false)], [!!room, () => setRoom(null)],
  ];
  const layersRef = useRef(layers);
  useEffect(() => { layersRef.current = layers; });
  const backId = useRef<number | null>(null);
  const leaving = useRef(false);
  // a closed door or an error notice has nothing to lose and no 나가기 of its own: back simply leaves there
  const noticeOnly = useRef(false);
  const exitRef = useRef(onExit);
  useEffect(() => { noticeOnly.current = run.locked || !!run.error; exitRef.current = onExit; });
  const [backTick, setBackTick] = useState(0);
  useEffect(() => {
    if (leaving.current || hasLayer(backId.current)) return;
    // after this tick: a dev double mount must not push twice, and never inside the router's own popstate work
    const timer = window.setTimeout(() => {
      if (leaving.current || hasLayer(backId.current)) return;
      backId.current = pushLayer(() => {
        backId.current = null;
        if (noticeOnly.current) { leaving.current = true; exitRef.current(); return; }
        const top = layersRef.current.find(([open]) => open);
        if (top) top[1](); else setExitAsk('open');
        play('tap');
        setBackTick((t) => t + 1);
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [backTick]);
  useEffect(() => () => { forgetLayer(backId.current); backId.current = null; }, []);
  const leave = useCallback(() => {
    leaving.current = true;
    setExitAsk(null);
    const id = backId.current; backId.current = null;
    if (!popLayerThen(id, onExit)) onExit();
  }, [onExit]);

  const solved = useMemo(() => new Set<string>(st?.solved ?? []), [st?.solved]);
  const inside = solved.has('door');
  // every card this run can show: public, revealed by a lock, a broken line, a caught move, or made by combining
  const registry = useMemo(() => {
    const m = new Map<string, Clue>();
    for (const c of sayAll(EPISODE2).clues) m.set(c.id, c);
    for (const r of Object.values(st?.reveals ?? {})) for (const c of r?.clues ?? []) m.set(c.id, c);
    for (const s of st?.statements ?? []) for (const l of s.lines) if (l.gives) m.set(l.gives.id, l.gives);
    for (const w of st?.watch ?? []) if (w.card) m.set(w.card.id, w.card);
    for (const c of st?.deductions ?? []) m.set(c.id, c);
    return m;
  }, [st?.reveals, st?.statements, st?.watch, st?.deductions]);
  const heldIds = useMemo(() => new Set(save.clues), [save.clues]);
  const held = useCallback((id: string) => heldIds.has(id) || solved.has(id), [heldIds, solved]);
  // a close-up's code (RoomObject.art.held) → the held card that carries it (Clue.artAt), whose picture replaces it
  const heldArt = useCallback((code: string) => { for (const c of registry.values()) if (c.artAt === code && held(c.id)) return c.id; return null; }, [registry, held]);
  // the act: the highest act a held card or a solved lock opened
  const act = useMemo(() => {
    let best: { no: number; title?: string } = { no: 1 };
    for (const r of Object.values(st?.reveals ?? {})) if (r?.act && r.act.no >= best.no) best = { no: r.act.no, title: r.act.title };
    for (const id of save.clues) { const a = registry.get(id)?.act; if (a && a.no >= best.no) best = { no: a.no, title: a.title }; }
    return best;
  }, [st?.reveals, save.clues, registry]);
  const { collect } = run;
  // collect what the server has that this notebook does not (deductions, a broken line's card, a caught move's card,
  // and the 곁가지 cards an opened lock holds: they are not in its grant, so they would never reach the 관계도 list)
  useEffect(() => {
    if (!st) return;
    const got = [...(st.deductions ?? []).map((c) => c.id), ...Object.values(st.reveals ?? {}).flatMap((r) => (r?.clues ?? []).filter((c) => c.side).map((c) => c.id)), ...(st.statements ?? []).flatMap((s) => s.lines.flatMap((l) => (l.broken && l.gives ? [l.gives.id] : []))), ...(st.watch ?? []).flatMap((w) => (w.done && w.card ? [w.card.id] : []))];
    const add = got.filter((id) => !save.clues.includes(id));
    if (add.length) collect(add);
  }, [st, save.clues, collect]);
  const openCard = useCallback((c: Clue) => {
    play('flip'); setViewer(c);
    setSave((p) => (p.fresh.includes(c.id) ? { ...p, fresh: p.fresh.filter((x) => x !== c.id) } : p));
    if (c.moment && !(save.heard ?? []).includes(`m:${c.id}`)) { setSave((p) => ({ ...p, heard: [...(p.heard ?? []), `m:${c.id}`] })); window.setTimeout(() => setMoment(c.moment!), 600); }
  }, [setSave, save.heard, setViewer]);
  // the act each new card came in (막별 view), and the card a look just revealed
  useEffect(() => {
    const missing = save.clues.filter((id) => !save.acts?.[id]);
    if (missing.length) setSave((p) => ({ ...p, acts: { ...(p.acts ?? {}), ...Object.fromEntries(missing.map((id) => [id, act.no])) } }));
    if (pendingOpen.current && save.clues.includes(pendingOpen.current)) { const c = registry.get(pendingOpen.current); pendingOpen.current = null; if (c) window.setTimeout(() => openCard(c), 350); }
  }, [save.clues]); // eslint-disable-line react-hooks/exhaustive-deps
  // the story clock: 09:00 → noon with the investigation (never a fail)
  const storyMin = 9 * 60 + Math.min(175, 2 * (st?.solved.length ?? 0) + 6 * (st?.broken?.length ?? 0) + 5 * (st?.deductions.length ?? 0) + 6 * (st?.events?.length ?? 0));

  const readLetter = () => { play('flip'); setSave((p) => ({ ...p, letter: true })); };
  const tryLock = async (lock: LockId, code: string): Promise<LockFeedback> => (await tryLockFull(lock, code)).fb;
  const tryLockFull = async (lock: LockId, code: string) => {
    const r = await run.tryLock(lock, code);
    if (r.error) toast(r.error);
    const phone = (Object.entries(PHONE_LOCK).find(([, l]) => l === lock)?.[0] ?? null) as Phone | null;
    const back: Sheet = lock === 'phonebox' ? { kind: 'phones' } : phone ? { kind: 'phone', who: phone } : lock === 'son-proto' ? { kind: 'phone', who: 'son' } : null;
    if (r.fb === 'open' && sayAll(LOCK2)[lock]?.kind !== 'look') window.setTimeout(() => setSheet((s) => (s?.kind === 'lock' && s.id === lock ? back : s)), 1200);
    return r;
  };
  const look = async (lock: LockId) => {
    if (solved.has(lock)) { const c = st?.reveals[lock]?.clues?.[0]; if (c) openCard(registry.get(c.id) ?? c); else play('tap'); return; }
    const fb = await tryLock(lock, '');
    if (fb !== 'open') toast(say('아직 볼 수 없다'));
  };
  const enterRoom = (r: Room) => {
    play('whoosh'); setRoom(r.id); setLastFloor(r.floor === 2 ? 2 : 1); setVisitNew([]);
    if (!save.seen.includes(`room:${r.id}`)) setSave((p) => ({ ...p, seen: [...new Set([...p.seen, `room:${r.id}`, ...openSpots(r).map((x) => spotKey(r, x))])] }));
    if (r.id === 'stairs' && !solved.has('look-stairs')) void run.tryLock('look-stairs', '');
  };
  const spotTap = (lock: LockId) => {
    const spec = sayAll(LOCK2)[lock];
    if (!spec) return;
    if (spec.kind === 'look') { void look(lock); return; }
    play('tap');
    if (lock === 'phonebox' && solved.has('phonebox')) setSheet({ kind: 'phones' });
    else if (solved.has(lock)) { const c = st?.reveals[lock]?.clues?.[0]; if (c) openCard(registry.get(c.id) ?? c); }
    else setSheet({ kind: 'lock', id: lock });
  };

  // ── statements: a held card against a line (server-checked) ──────────────────────────────────────────────────────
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
  // ── the culprit's moves ─────────────────────────────────────────────────────────────────────────────────────────
  // the return move of a timed absence is not shown as it comes due: it waits for the absence's countdown (below)
  const backIds = useMemo(() => new Set((st?.watch ?? []).flatMap((w) => (w.show.away ? [w.show.away.back] : []))), [st?.watch]);
  const watchNow: WatchView | undefined = (st?.watch ?? []).find((w) => !w.done && !backIds.has(w.id));
  // one thing on screen at a time: a move waits until the card, the cut-in and any sheet in front of it are closed
  const calm = !sheet && !report && !talk && !viewer && !moment && !awayCut && !awayBack && !run.askResume && inside;
  useEffect(() => {
    if (watchNow && !shownWatch && calm) { const t = window.setTimeout(() => setShownWatch(watchNow.id), 900); return () => window.clearTimeout(t); }
  }, [watchNow?.id, shownWatch, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const catchMove = async (late: boolean) => {
    if (!st || !shownWatch) return;
    const ev = st.watch?.find((w) => w.id === shownWatch);
    const { data } = await msEvent(st.run, shownWatch, late);
    setShownWatch(null);
    // an absence begins: its countdown starts now (a late catch's +30 s is already on the clock), and its cut-in says
    // what is open and for how long instead of the card
    if (ev?.show.away && data?.ok) {
      const id = ev.id;
      setSave((p) => (p.away?.[id] ? p : { ...p, away: { ...(p.away ?? {}), [id]: { at: run.clockMs + (late ? 30_000 : 0) } } }));
      if (data.card) collect([data.card.id]);
      window.setTimeout(() => { setAwayCut(id); play('whoosh'); }, 250);
    } else if (data?.card) { collect([data.card.id]); pendingOpen.current = data.card.id; }
    void run.refresh();
  };
  // ── a timed absence (WatchShow.away): someone steps out for a while, on the run clock ─────────────────────────────
  const awayNow = (() => {
    for (const w of st?.watch ?? []) {
      const a = w.show.away;
      const back = a && w.done ? (st?.watch ?? []).find((x) => x.id === a.back) : undefined;
      if (a && back && !back.done) return { id: w.id, show: a, card: w.card, back };
    }
    return null;
  })();
  const awaySave = awayNow ? save.away?.[awayNow.id] : undefined;
  // begun on another device (or this browser's notebook was cleared): the countdown starts here, in full
  useEffect(() => { if (awayNow && !awaySave && st && !st.finished) setSave((p) => ({ ...p, away: { ...(p.away ?? {}), [awayNow.id]: { at: run.clockMs } } })); }, [awayNow?.id, !!awaySave]); // eslint-disable-line react-hooks/exhaustive-deps
  const awayLeft = awayNow ? Math.max(0, awayNow.show.min * 60_000 - (run.clockMs - (awaySave?.at ?? run.clockMs))) : 0;
  const met = useCallback((id: string) => held(id) || !!st?.broken?.includes(id) || !!st?.events?.includes(id), [held, st?.broken, st?.events]);
  const awayDone = !!awayNow && (awayNow.back.show.until ?? []).length > 0 && (awayNow.back.show.until ?? []).every(met);
  // done before the time ran out: remembered, so the return is in time even if it plays a moment later
  useEffect(() => {
    if (awayNow && awayDone && awayLeft > 0 && awaySave && !awaySave.ok) setSave((p) => ({ ...p, away: { ...(p.away ?? {}), [awayNow.id]: { ...awaySave, ok: true } } }));
  }, [awayNow?.id, awayDone, awayLeft > 0, !!awaySave]); // eslint-disable-line react-hooks/exhaustive-deps
  const awayDue = !!awayNow && !!awaySave && (awayLeft <= 0 || awayDone) && !st?.finished;
  useEffect(() => {
    if (awayDue && !awayBack && !shownWatch && !sheet && !report && !talk && !viewer && !moment && !awayCut && !run.askResume && inside) { const t = window.setTimeout(() => setAwayBack(true), 700); return () => window.clearTimeout(t); }
  }, [awayDue, awayBack, shownWatch, sheet, report, talk, viewer, moment, awayCut, run.askResume, inside]);
  const comeBack = async (late: boolean) => {
    if (!st || !awayNow) { setAwayBack(false); return; }
    await msEvent(st.run, awayNow.back.id, late);
    setAwayBack(false); play(late ? 'wrong' : 'clue');
    void run.refresh();
  };
  // ── combinations ────────────────────────────────────────────────────────────────────────────────────────────────
  const combine = async (a: string, b: string): Promise<'made' | 'again' | 'none' | 'slow'> => {
    if (!st) return 'none';
    const { data } = await msCombine(st.run, a, b);
    const key = [a, b].sort().join('+');
    if (!data || data.error === 'slow') return 'slow';
    if (!data.ok) { setSave((p) => ({ ...p, tried: [...new Set([...(p.tried ?? []), key])] })); play('wrong'); buzz([40, 30, 40]); void run.refresh(); return 'none'; }
    // the new card opens over the box; closing it lands back on the 조합 tab for the next combination
    if (data.card) { const card = data.card; collect([card.id]); play('stamp'); window.setTimeout(() => openCard(card), 400); }
    void run.refresh();
    return data.again ? 'again' : 'made';
  };
  // ── hints ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const openTargets: HintTarget[] = useMemo(() => {
    if (!inside) return ['door'];
    const codes = sayAll(EPISODE2).locks.filter((l) => l.kind !== 'look' && !solved.has(l.id) && l.requires.every((r) => held(r))).map((l) => l.id as HintTarget);
    return [...codes, ...(st?.statements?.length ? ['testimony' as HintTarget] : []), 'report'];
  }, [inside, solved, st?.statements, held]);
  // the hint for what is in front of the player, as EP.1 does: the lock on screen, then a code lock of the thing or
  // room open, then the 목표 step's lock, then the first open one
  const hintHere = (): HintTarget => {
    const open = (id: string | undefined) => id && openTargets.includes(id as HintTarget) ? (id as HintTarget) : null;
    if (sheet?.kind === 'lock' && open(sheet.id)) return sheet.id as HintTarget;
    const here = sheet?.kind === 'obj' ? sayAll(EPISODE2).rooms.find((r) => r.id === sheet.room) : current;
    if (here) {
      const spots = visibleSpots(here, held).filter((x) => (sheet?.kind !== 'obj' || x.at === sheet.obj) && !solved.has(x.lock));
      const lock = spots.map((x) => open(x.lock)).find(Boolean);
      if (lock) return lock;
    }
    return st?.goal?.done.map(open).find(Boolean) ?? openTargets[0];
  };
  const buyHint = async (tier: number, pay: 'token' | 'piece') => {
    if (!hintFor) return;
    setHintBusy(true); setHintError(null);
    const err = await run.buyHint(hintFor, tier, pay);
    setHintBusy(false);
    if (err) setHintError(err); else play('clue');
  };
  // ── the report ──────────────────────────────────────────────────────────────────────────────────────────────────
  const draft: Draft2 = save.draft2 ?? { answers: {}, evidence: {} };
  const submitReport = async () => {
    if (!st) return;
    setReportBusy(true);
    const { data, error } = await msReport2(st.run, draft.answers, draft.evidence);
    setReportBusy(false);
    const refused = (data as unknown as { error?: string } | null)?.error;
    if (!data || refused) { toast(refused === 'locked' || error === 'locked' ? sayAll(REPORT_SHUT) : say('다시 시도해 주세요')); return; }
    run.patch((p) => (p ? { ...p, finished: true, result: data } : p));
    setReport(false); setEnding('play'); play('stamp');
  };
  // the 신고 waits until the evidence has pointed at someone; the server says when (report_open, EP.2's judge)
  const reportOpen = !st || st.report_open !== false;
  const openReport = () => {
    play('tap');
    if (!reportOpen) { toast(sayAll(REPORT_SHUT)); return; }
    setReport(true);
    if (st) void msPicks(st.run).then(({ data }) => setReportPicks(data?.ok && data.picks ? (data.picks as Record<string, string[]>) : null));
  };
  const wasOpen = useRef(reportOpen);
  useEffect(() => {
    if (st && !st.finished && !wasOpen.current && reportOpen) toast(say('신고가 열렸다. 신고하면 사건이 끝난다.'));
    wasOpen.current = reportOpen;
  }, [reportOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  // a run already finished (a reload): straight to its result
  const endingNow = ending ?? (st?.finished ? 'result' : null);

  const cards: Clue[] = save.clues.map((id) => registry.get(id)).filter((c): c is Clue => !!c);
  // the evidence box: the chairman's quotes (words-*) live in the notebook and the star box, not here; the tour cards
  // stack as one 「평면도 조각 n/7」, under the first one held
  const tours = cards.filter((c) => /^tour-\d$/.test(c.id)).sort((a, b) => a.id.localeCompare(b.id));
  const boxCards: BoxCard[] = cards.flatMap((c, i) => {
    if (c.id.startsWith('words-')) return [];
    const box = { clue: c, no: i + 1, act: save.acts?.[c.id] ?? 1 };
    if (!tours.length || !tours.includes(c)) return [box];
    if (c === tours[0]) return [{ ...box, clue: { ...c, title: say('평면도 조각 {0}/7', tours.length), summary: `${c.title} · ${c.summary}`, stackLabel: say('조각') } }];
    return [{ ...box, clue: { ...c, stack: tours[0].id } }];
  });
  // 회장의 말: the invitation's postscript is the first of seven (bible 17-4), the rest are words-2 … words-7
  const invite = registry.get('invite');
  const words = [...(invite && heldIds.has('invite') ? [{ ...invite, title: say('회장의 말 ① · 초대장 추신'), summary: `"${sayAll(EPISODE2).letter.ps}"` }] : []),
    ...cards.filter((c) => c.id.startsWith('words-')).sort((a, b) => a.id.localeCompare(b.id))];
  const sheets = (st?.statements ?? []) as StatementView[];
  const heard = save.heard ?? [];
  const newLines = (s: StatementView) => s.lines.filter((l) => !heard.includes(l.id)).length;
  // rooms that still have something to look at or open (the map's gold glow): the dock's map badge
  const newRooms = sayAll(EPISODE2).rooms.filter((r) => r.act <= act.no && (!r.hidden || (!!r.key && held(r.key)))
    && ((!!r.key && !held(r.key) && !!sayAll(LOCK2)[r.key] && !solved.has(r.key as LockId)) || visibleSpots(r, held).some((x) => !solved.has(x.lock)))).length;
  // ── what is NEW (owner 12/03: everything lit up at once, so what had just opened was lost) ─────────────────────
  // A spot is seen once the player has stood in its room while it was there (save.seen 'spot:<room>:<spot>'). Strong
  // marks (a pulse and a NEW tag) go only on what came since: a spot that turned up in a room already visited, a room
  // just opened (its key found, or a later act's room) and not yet entered, and the cards of the latest find. All
  // else still to do keeps a calm mark. Marks clear once the player has looked.
  const seenSet = useMemo(() => new Set(save.seen), [save.seen]);
  const openSpots = (r: Room) => visibleSpots(r, held).filter((x) => !solved.has(x.lock));
  const roomOpen = (r: Room) => r.act <= act.no && (!r.hidden || (!!r.key && held(r.key))) && (!r.key || held(r.key));
  const hotRoom = (r: Room) => roomOpen(r) && (seenSet.has(`room:${r.id}`)
    ? openSpots(r).some((x) => !seenSet.has(spotKey(r, x))) : (!!r.key || r.act > 1) && openSpots(r).length > 0);
  const marksReady = !!st && inside && seenSet.has('spots:v1');
  const hotRooms = marksReady ? sayAll(EPISODE2).rooms.filter(hotRoom) : [];
  const hotKey = hotRooms.map((r) => r.id).join();
  // a save from before these marks: what was already there counts as seen, once
  useEffect(() => {
    if (!st || seenSet.has('spots:v1')) return;
    const keys = sayAll(EPISODE2).rooms.filter((r) => seenSet.has(`room:${r.id}`)).flatMap((r) => openSpots(r).map((x) => spotKey(r, x)));
    setSave((p) => ({ ...p, seen: [...new Set([...p.seen, ...keys, 'spots:v1'])] }));
  }, [st, seenSet]); // eslint-disable-line react-hooks/exhaustive-deps
  // the spots that turned up in the room the player is in, during this visit: NEW there until the room is left
  const [visitNew, setVisitNew] = useState<string[]>([]);
  const markSeen = useCallback((keys: string[]) => {
    setSave((p) => ({ ...p, seen: [...new Set([...p.seen, ...keys])] }));
    setVisitNew((v) => [...new Set([...v, ...keys])]);
  }, [setSave]);
  // a room that just became new: a banner over the dock that names it, with a tap to go there (worked out while
  // rendering, from the rooms that were new the last time)
  const [notice, setNotice] = useState<Room[] | null>(null);
  const [hotBefore, setHotBefore] = useState<string | null>(null);
  if (marksReady && hotKey !== hotBefore) {
    const prev = hotBefore === null ? null : hotBefore.split(',').filter(Boolean);
    setHotBefore(hotKey);
    const keep = (notice ?? []).filter((r) => hotRooms.includes(r));
    const add = prev ? hotRooms.filter((r) => !prev.includes(r.id) && r.id !== room) : [];
    setNotice(add.length ? add : keep.length ? keep : null);
  }
  const covered = !!(sheet || box || viewer || talk || people || report || hintFor || menu);
  useEffect(() => { if (!notice || covered) return; const t = window.setTimeout(() => setNotice(null), 9000); return () => window.clearTimeout(t); }, [notice, covered]);
  // the cards of the latest find (each find replaces the last): NEW in the evidence box until it has been opened and
  // closed with them in it
  const [recent, setRecent] = useState<string[]>([]);
  const prevClues = useRef<string[] | null>(null);
  useEffect(() => {
    if (!st) return;
    const prev = prevClues.current; prevClues.current = save.clues;
    if (!prev) return;
    if (save.clues.length < prev.length) { setRecent([]); return; }
    const add = save.clues.filter((id) => !prev.includes(id) && !id.startsWith('words-'));
    if (add.length) setRecent(add);
  }, [save.clues, st]);
  const shownRecent = useRef<string[]>([]);
  useEffect(() => {
    if (box) { shownRecent.current = recent; return; }
    const shown = shownRecent.current; shownRecent.current = [];
    if (shown.length) setRecent((r) => r.filter((id) => !shown.includes(id)));
  }, [box]); // eslint-disable-line react-hooks/exhaustive-deps
  // 목표: the next step, as EP.1's goal line (places and actions only, never an answer)
  // the server sends only the step the run is on (its steps follow the solution order, so they stay in the seed)
  const goalSub = !st || st.finished ? null : st.goal_sub?.text ?? null;
  const goal = (() => {
    if (!st) return '';
    if (st.finished) return say('사건 종결');
    if (st.goal?.text) return st.goal.text;
    return newRooms ? say('새로 볼 것이 있는 방 {0}곳을 살피고, 진술의 거짓을 깨자', newRooms) : say('증거를 맞춰 보고, 준비되면 신고하자');
  })();
  // a goal that is someone's statement (its done ids are lines on their sheet, not broken yet): the goal line gets a
  // button to that person, and a player who stays on it a minute without talking to them hears the goal as a thought
  const goalWho = (() => {
    const d = st?.goal?.done ?? [];
    return sheets.find((x) => x.lines.some((l) => !l.broken && d.includes(l.id)))?.who ?? null;
  })();
  const goalSince = useRef<{ key: string; at: number; talked: boolean } | null>(null);
  useEffect(() => {
    if (!goalWho || !st || st.finished) { goalSince.current = null; return; }
    const key = `${goalWho}:${goal}`;
    if (goalSince.current?.key !== key) goalSince.current = { key, at: run.clockMs, talked: false };
    if (talk === goalWho) goalSince.current.talked = true;
    const g = goalSince.current;
    if (!g.talked && !thought && run.clockMs - g.at >= 60_000 && !save.seen.includes(`nudge:${key}`) && calm && !shownWatch) {
      setSave((p) => ({ ...p, seen: [...new Set([...p.seen, `nudge:${key}`])] }));
      setThought({ text: goal, who: goalWho }); play('tap'); buzz(15);
    }
  }, [goalWho, goal, talk, run.clockMs, calm, shownWatch]); // eslint-disable-line react-hooks/exhaustive-deps
  const openTalk = (who: CharId, line: string | null = null) => { play('tap'); setThought(null); setTalkLine(line); setTalk(who); };
  // ── the act brief: from 2막 on, once per act, after its cut-in has played and the screen is calm
  const liesLeft = Object.values(st?.lies ?? {}).reduce((n, x) => n + x, 0);
  const briefReady = !!st && inside && !st.finished && act.no >= 2 && !save.seen.includes(`brief:act:${act.no}`);
  // ── the 진술 coach: every place looked at, every code lock open, nothing left to combine, and still a statement to
  // break → the walkthrough, once per act, a moment after the screen has settled
  const combosLeft = (st?.combinable ?? []).filter((id) => held(id)).length >= 2;
  const codesLeft = openTargets.some((t) => t !== 'testimony' && t !== 'report' && t !== 'door');
  // (a line that stands may simply be true: only a person the server still counts a lie for is pointed at)
  const coachWho = goalWho ?? sheets.find((x) => x.lines.some((l) => !l.broken) && (!st?.lies || (st.lies[x.who] ?? 0) > 0))?.who ?? null;
  const coachKey = `guide:testimony:${act.no}`;
  const coachReady = !!st && inside && !st.finished && !!coachWho && newRooms === 0 && !codesLeft && !combosLeft && !save.seen.includes(coachKey);
  // ── 진술 뒤집기 후보 (owner 12/12: act 1 dragged once everything was found; "찍어서라도 맞추게"): once nothing is
  // left to find, open or combine, up to ten lines still standing, as chips under the goal. A tap opens that person
  // with the line picked. The goal's own lines first, then its person's, then everyone else who still has a lie
  // (the server's count: a person with none left has only true lines standing, so theirs are left out).
  const allFound = !!st && inside && !st.finished && newRooms === 0 && !codesLeft && !combosLeft;
  const candidates = (() => {
    if (!allFound) return [];
    const done = st?.goal?.done ?? [];
    const rows = sheets.flatMap((x) => x.lines.filter((l) => !l.broken).map((l) => ({ who: x.who, id: l.id, text: l.text })))
      .filter((l) => !st?.lies || (st.lies[l.who] ?? 0) > 0 || done.includes(l.id));
    const rank = (l: { who: CharId; id: string }) => (done.includes(l.id) ? 0 : l.who === goalWho ? 1 : 2);
    return rows.map((l, i) => ({ ...l, i })).sort((a, b) => rank(a) - rank(b) || a.i - b.i).slice(0, 10);
  })();
  const coachQuiet = calm && !box && !people && !hintFor && !menu && !thought && !shownWatch && !endingNow && !exitAsk && !confirmRestart;
  useEffect(() => {
    if (!briefReady || brief !== null || coach || !coachQuiet || moment) return;
    const t = window.setTimeout(() => { setBrief(act.no); play('flip'); }, 800);
    return () => window.clearTimeout(t);
  }, [briefReady, brief, coach, coachQuiet, moment, act.no]);
  useEffect(() => {
    if (!coachReady || coach || !coachQuiet || brief !== null || briefReady) return;
    const t = window.setTimeout(() => { setCoach({ step: 'dock', key: coachKey }); play('tap'); buzz(15); }, 1200);
    return () => window.clearTimeout(t);
  }, [coachReady, coach, coachQuiet, coachKey, brief, briefReady]);
  // step 'pick' lasts while the statements sheet is open (closing it, or picking someone, ends it)
  const openPeople = () => {
    play('tap'); setPeople(true);
    if (coach?.step === 'dock') { markCoach(coach.key); setCoach({ step: 'pick', key: coach.key }); }
  };

  if (run.locked) return <Shell><Notice title={say('아직 열리지 않은 사건이에요')} body={say('로그인한 회원이면 누구나 들어갈 수 있어요. 로그인한 뒤 이 페이지에서 다시 시작해 주세요.')} /></Shell>;
  if (run.error) return <Shell><Notice title={say('잠시 문제가 있어요')} body={run.error} /></Shell>;

  const current = room ? sayAll(EPISODE2).rooms.find((r) => r.id === room)! : null;
  const result = (st?.result ?? null) as MsResult | null;

  // A lock's own screen, by kind: in its sheet, or inside the close-up of the thing it is on. A code lock the player
  // seems stuck on (three wrong tries, or 40 seconds on it) gets a short line pointing at the goal line and the hint.
  // the opened phone box: in the locker's close-up and in its own sheet
  const phoneBox = <PhoneBox solved={solved} held={held} cards={registry} onPhone={(who) => setSheet({ kind: 'phone', who })} onLock={(id) => setSheet({ kind: 'lock', id })} onLook={(id) => void look(id)} onCard={(c) => openCard(c)} />;
  const renderLock = (id: LockId) => {
    const el = renderLockBody(id);
    if (!el || !st || sayAll(LOCK2)[id]?.kind === 'look' || solved.has(id)) return el;
    const near = (sayAll(LOCK2)[id]?.near ?? []).map((c) => registry.get(c)).filter((c): c is Clue => !!c);
    return <>{el}{near.length > 0 && <NearCards cards={near} onCard={openCard} />}<StuckNudge key={id} wrongs={st.wrongs?.[id] ?? 0} free={(sayAll(LOCK2)[id]?.freeHints ?? 0) > 0} hand={sayAll(LOCK2)[id]?.kind === 'logic' || sayAll(LOCK2)[id]?.kind === 'slots'} camera={sayAll(LOCK2)[id]?.kind === 'camera'}
      onHint={() => { setHintError(null); setHintFor(openTargets.includes(id as HintTarget) ? (id as HintTarget) : hintHere()); }} /></>;
  };
  const renderLockBody = (id: LockId) => {
    if (!st) return null;
          const spec = sayAll(LOCK2)[id];
          const rulesPage = sayAll(EPISODE2).rulebook.find((p) => p.locks?.includes(id))?.page;
          const onRules = rulesPage ? () => setSheet({ kind: 'rules', page: rulesPage }) : undefined;
          if (spec.kind === 'owners') { const n = held('phonebox-note') ? registry.get('phonebox-note') : undefined;
            return <OwnersLock spec={spec} ep={sayAll(EPISODE2)} onSubmit={(c) => tryLockFull(id, c)} onRules={onRules}
              note={n ? { title: n.meta ?? n.title, lines: n.lines ?? [] } : null} onNote={() => void look('look-phonebox-note')} />; }
          if (spec.kind === 'pattern') return <PatternLock spec={spec} owner={say('최도련님')} hint={sayAll(EPISODE2).starPattern} onSubmit={(c) => tryLock(id, c)} onRules={onRules} />;
          const src = spec.from ? st.reveals[spec.from as LockId] : undefined;
          const notYet = <p className="text-center text-[13px] font-bold text-white/55">{say('아직 풀 수 있는 단서가 모자라다.')}</p>;
          if (spec.kind === 'hidden') return <HiddenWordLock spec={spec} run={st.run} words={words.map((w) => ({ id: w.id, title: w.title, text: w.summary }))} wrongs={st.wrongs?.[id] ?? 0} onTry={(c) => tryLockFull(id, c)} onRules={onRules} />;
          if (spec.kind === 'gyulhap') return <GyulhapLock spec={spec} cards={CHOI_PHONE_GYULHAP} need={CHOI_PHONE_HAPS} onSubmit={(c) => tryLock(id, c)} onRules={onRules} />;
          if (spec.kind === 'bells') return src?.recording ? <BellsLock spec={spec} rec={src.recording} onSubmit={(c) => tryLock(id, c)} onRules={onRules} /> : notYet;
          if (spec.kind === 'spotdiff') return src?.spotdiff ? <SpotDiffLock spec={spec} data={src.spotdiff} need={3} onSubmit={(c) => tryLock(id, c)} onRules={onRules} /> : notYet;
          if (spec.kind === 'propgo') return src?.propgo ? <PropMapLock spec={spec} data={src.propgo} onSubmit={(c) => tryLock(id, c)} onRules={onRules} /> : notYet;
          if (spec.kind === 'magic') return src?.magic ? <MagicLock spec={spec} start={src.magic} onSubmit={(c) => tryLock(id, c)} onRules={onRules} /> : notYet;
          if (spec.kind === 'blocks') return <BlocksLock spec={spec} puzzle={STUDY_BLOCKSTACK} onSubmit={(c) => tryLock(id, c)} onRules={onRules} />;
          if (spec.kind === 'sudoku') return <SafeLock spec={spec} givens={PARK_SAFE.givens} pencil={held('scribble') ? pencilOf(registry.get('scribble')?.rows) : undefined} onSubmit={(c) => tryLock(id, c)} onRules={onRules} />;
          if (spec.kind === 'cipher') { const data = st.reveals['look-mailbox']?.cipher; return data ? <CipherLock spec={spec} data={data} stage={id === 'mailbox2' ? 2 : 1} onSubmit={(c) => tryLock(id, c)} onRules={onRules} /> : <p className="text-center text-[13px] font-bold text-white/55">{say('먼저 우체통 상자를 열어 보세요.')}</p>; }
          if (spec.kind === 'logic') { const board = LOGIC2[id]; return board ? <LogicLock key={`logic:${id}`} spec={spec} board={board} onSubmit={(c) => tryLock(id, c)} onRules={onRules} /> : notYet; }
          if (spec.kind === 'slots') return <KnifeSlotsLock spec={spec} onSubmit={(c) => tryLock(id, c)} onRules={onRules} />;
          if (spec.kind === 'camera' && sayAll(CAMERA2)[id]) return <CameraLock spec={spec} board={sayAll(CAMERA2)[id]} onSubmit={(c) => tryLock(id, c)} onRules={onRules} />;
          if (spec.kind === 'timefix') { const rows = st.reveals['look-garage']?.timefix; return rows ? <TimeFix spec={spec} rows={rows} onSubmit={(c) => tryLock(id, c)} onRules={onRules} /> : <p className="text-center text-[13px] font-bold text-white/55">{say('기준이 될 기계 기록이 필요해요.')}</p>; }
          return <NumberLock spec={spec} run={st.run} onSubmit={(c) => tryLock(id, c)} onRules={onRules} />;
  };

  return (
    <CardArtContext.Provider value={artLoader}>
    <Shell bg={current?.bg ?? (inside ? 'hall' : 'intro')}>
      <header className="relative z-10 flex items-center gap-2 px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)]">
        <button type="button" onClick={() => { if (room) { play('tap'); setRoom(null); } else leave(); }} aria-label={room ? say('저택 지도로') : say('나가기')} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/8 ring-1 ring-white/12"><ArrowLeft size={18} /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10.5px] font-black tracking-[0.18em]" style={{ color: GOLD }}>{inside ? say('EP.2 · {0}막', act.no) : 'PUZZLE CRIME · EP.2'}</p>
          <p className="truncate text-[14px] font-black">{inside && act.title ? act.title : say('퍼즐 저택 살인사건')}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-1 font-mono text-[12px] font-bold ring-1 ring-white/12" title={say('이야기 시각 · 정오에 경찰이 도착한다')}><Snowflake size={13} className="text-[#a8c8e8]" />{hhmm(storyMin)}</span>
        {st && <Magnifiers n={st.tokens} />}
        {st && inside && <button type="button" onClick={() => { play('tap'); setMenu(true); }} aria-label={say('메뉴')} className="ms-press grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/8 ring-1 ring-white/12"><Menu size={18} /></button>}
        {st && <span className="hidden items-center gap-1 font-mono text-[12px] font-bold text-white/60 min-[400px]:inline-flex"><Clock size={13} />{clock(run.clockMs)}</span>}
      </header>
      {/* a timed absence: its countdown under the top bar, or at the very top over an open sheet (a lock, the phones) */}
      {inside && awayNow && awaySave && (sheet
        ? <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),8px)] z-[89] flex justify-center px-4"><AwayClock show={awayNow.show} left={awayLeft} /></div>
        : <div className="relative z-10 -mt-1 flex justify-center px-4 pb-1.5"><AwayClock show={awayNow.show} left={awayLeft} /></div>)}
      {/* 목표: the whole width under the top bar, up to two lines, and the bonus line under it */}
      {inside && <div className="relative z-10 mx-auto -mt-0.5 w-full max-w-[560px] px-4 pb-2">
        <div className="flex items-start gap-2">
          <p key={goal} className="ms-fade-up line-clamp-2 min-w-0 flex-1 text-[13px] font-black leading-[1.3]"><span className="mr-1.5 rounded px-1 align-[1px] text-[10px] text-[#1d160f]" style={{ background: GOLD }}>{say('목표')}</span>{goal}</p>
          {goalWho && <button type="button" onClick={() => openTalk(goalWho)} className="ms-press ms-fade-up inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 py-0.5 pl-0.5 pr-2 text-[11.5px] font-black ring-1 ring-[#d4b06a]/60">
            {sayX('{0}심문하기', <span className="overflow-hidden rounded-full"><Portrait id={goalWho} size={22} /></span>)}</button>}
        </div>
        {!!st?.flips && <p className="ms-fade-up mt-1 inline-flex items-center gap-1 rounded-full bg-[#ffe29a]/12 px-2 py-0.5 text-[11px] font-black text-[#ffe29a] ring-1 ring-[#ffe29a]/30"><MessageCircle size={11} />{sayX('이 목표까지 뒤집을 진술 {0}개', st.flips)}</p>}
        {goalSub && <GoalSub text={goalSub} />}
        {candidates.length > 0 && <div className="ms-fade-up mt-2">
          <p className="text-[11px] font-black tracking-wide text-[#ffe29a]">{sayX('진술 뒤집기 후보 {0} · 찾을 건 다 찾았다. 하나를 골라 카드를 내밀어 보자', candidates.length)}</p>
          <div className="-mx-4 mt-1.5 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {candidates.map((l) => <button key={l.id} type="button" onClick={() => openTalk(l.who, l.id)}
              className={`ms-press flex w-[200px] shrink-0 snap-start items-start gap-2 rounded-2xl p-2 text-left ring-1 ${(st?.goal?.done ?? []).includes(l.id) ? 'bg-[#ffe29a]/12 ring-[#ffe29a]/60' : 'bg-black/45 ring-white/12'}`}>
              <span className="shrink-0 overflow-hidden rounded-full"><Portrait id={l.who} size={26} /></span>
              <span className="line-clamp-2 min-w-0 break-keep text-[11.5px] font-bold leading-snug text-white/85">“{l.text}”</span>
            </button>)}
          </div>
        </div>}
      </div>}

      <main className="relative z-0 min-h-0 flex-1 overflow-y-auto px-4 pb-28">
        {!st ? <p className="mt-24 text-center text-[13px] font-bold text-white/50">{say('저택으로 가는 길…')}</p>
          : !inside && !save.letter ? <Invitation onRead={readLetter} />
          : !inside ? <Porch onSubmit={(c) => tryLock('door', c)} run={st.run} onHint={() => { setHintError(null); setHintFor('door'); }} onLetter={() => openCard(sayAll(EPISODE2).clues[0])} onRules={() => setSheet({ kind: 'rules', page: 3 })} />
          : current ? <RoomView key={current.id} room={current} held={held} solved={solved} seen={seenSet} fresh={visitNew} onSeen={markSeen} onSpot={spotTap} early={!solved.has('look-wound')} guide={!save.seen.includes('guide:find')}
              onObject={(obj) => { play('tap'); if (!save.seen.includes('guide:find')) setSave((p) => ({ ...p, seen: [...p.seen, 'guide:find'] })); setSheet({ kind: 'obj', room: current.id, obj }); }} onDoor={(id) => { play('tap'); setSheet({ kind: 'lock', id }); }} />
          : <HouseMap act={act.no} held={held} solved={solved} seen={save.seen} hot={hotRooms} floor={lastFloor} onRoom={enterRoom} />}
      </main>

      {/* a room that just became new, named, with a tap to go there (it clears once entered, or after a while) */}
      {notice && inside && !st?.finished && <button key={notice[0].id} type="button" onClick={() => { const r = notice[0]; setNotice(null); setRoom(null); enterRoom(r); }}
        className="ms-fade-up absolute inset-x-3 bottom-[92px] z-20 mx-auto flex max-w-[520px] items-center gap-2.5 rounded-2xl bg-[#f9f2e4] px-3.5 py-2.5 text-left text-[#1d160f] shadow-[0_10px_30px_rgba(0,0,0,.55)] ring-2 ring-[#ff5a4e]">
        <NewTag />
        <span className="min-w-0 flex-1"><b className="block truncate text-[13.5px]">{notice[0].name}{notice.length > 1 ? say(' 외 {0}곳', notice.length - 1) : ''}</b>
          <span className="block truncate text-[11.5px] font-bold text-[#5a4030]">{notice[0].floor === 2 ? say('2층') : say('1층')} · {save.seen.includes(`room:${notice[0].id}`) ? say('새로 살펴볼 곳이 생겼다') : say('새로 열렸다')}</span></span>
        <span className="shrink-0 rounded-xl bg-[#1d160f] px-3 py-2 text-[12px] font-black text-[#ffe29a]">{say('가 보기')}</span>
      </button>}

      {/* the 진술 coach, step 1: the screen dims, the dock's 진술 stays lit and the bubble points down at it */}
      {coach?.step === 'dock' && <div className="ms-fade absolute inset-0 z-[60] bg-black/70 [animation-duration:.3s]" onClick={endCoach}>
        <div className="absolute inset-x-4 bottom-[104px] mx-auto max-w-[400px]" onClick={(e) => e.stopPropagation()}>
          <div className="ms-zoom-in rounded-3xl bg-[#f9f2e4] p-4 text-center text-[#1d160f] shadow-[0_14px_40px_rgba(0,0,0,.6)]">
            <p className="text-[11px] font-black tracking-[0.18em] text-[#9a6a1c]">{say('수사 노트')}</p>
            <p className="mt-1 break-keep text-[16px] font-black leading-snug">{say('찾을 증거는 다 찾았고, 조합도 끝났다')}</p>
            <p className="mt-1.5 break-keep text-[12.5px] font-bold leading-relaxed text-[#5a4030]">{sayX('이제 남은 건 사람들의 말. 진술 속 거짓에 맞는 카드를 내밀어 말을 바꾸게 하자.{0}', st?.flips ? say(' 이 목표까지 뒤집을 진술은 {0}개.', st.flips) : liesLeft ? say(' 들은 말 중 뒤집을 거짓은 {0}개.', liesLeft) : '')}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1d160f] px-3.5 py-1.5 text-[13px] font-black text-[#ffe29a]"><MessageCircle size={14} />{say('아래 「진술」을 눌러 보세요')}</p>
            <button type="button" onClick={() => { play('tap'); endCoach(); }} className="mt-2 block w-full text-[11.5px] font-bold text-[#5a4030]/70 underline-offset-2 hover:underline">{say('나중에 할게요')}</button>
          </div>
          <span className="ms-bob mx-auto mt-1 block h-0 w-0 border-x-[11px] border-t-[13px] border-x-transparent border-t-[#f9f2e4]" aria-hidden />
        </div>
      </div>}

      {/* the dock, in thumb reach, as EP.1's: map · evidence · statements · hint · report */}
      {st && inside && <nav className={`absolute inset-x-0 bottom-0 ${coach?.step === 'dock' ? 'z-[61]' : 'z-10'} flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-3`}>
        <div className="grid w-full max-w-[520px] grid-cols-5 gap-1 rounded-[22px] bg-[#0f0b08]/90 p-1.5 shadow-[0_-8px_30px_rgba(0,0,0,.5)] ring-1 ring-white/10 backdrop-blur">
          <DockBtn on={!room} onClick={() => { play('tap'); setRoom(null); }} icon={<MapIcon size={20} />} label={say('지도')} badge={hotRooms.length} hot faded={coach?.step === 'dock'} />
          <DockBtn on={false} onClick={() => { play('tap'); setBox(true); }} icon={<Archive size={20} />} label={say('증거함')} badge={recent.length || save.fresh.length} hot={recent.length > 0} faded={coach?.step === 'dock'} />
          <div className={`relative ${coach?.step === 'dock' ? 'z-[62] rounded-[16px] bg-[#2a1f14] outline outline-2 outline-[#ffe29a] ms-hot-glow' : ''}`}>
            {coach?.step === 'dock' && <span className="ms-ping pointer-events-none absolute inset-1 rounded-[14px] bg-[#ffe29a]/25" aria-hidden />}
            <DockBtn on={false} onClick={openPeople} icon={<MessageCircle size={20} />} label={say('진술')} badge={sheets.reduce((n, x) => n + newLines(x), 0)} />
          </div>
          <DockBtn on={false} onClick={() => { setHintError(null); setHintFor(hintHere()); }} icon={<Lightbulb size={20} />} label={say('힌트')} faded={coach?.step === 'dock'} />
          <DockBtn on={false} red={reportOpen} dim={!reportOpen} onClick={openReport} icon={reportOpen ? <Gavel size={19} /> : <Lock size={17} />} label={say('신고')} faded={coach?.step === 'dock'} />
        </div>
      </nav>}
      {boards === 'records' && <RecordsSheet onClose={() => setBoards(null)} />}
      {boards === 'ranking' && <RankingSheet onClose={() => setBoards(null)} />}
      {menu && <SheetFrame onClose={() => setMenu(false)} title={say('메뉴')}>
        <div className="grid gap-2">
          <MenuRow onClick={() => { const m = !muted; setMuted(m); setMute(m); if (!m) play('tap'); }} icon={muted ? <VolumeX size={18} /> : <Volume2 size={18} />} label={muted ? say('소리 · 진동 꺼짐') : say('소리 · 진동 켜짐')} />
          <MenuRow onClick={() => { setMenu(false); setSheet({ kind: 'rules' }); }} icon={<BookOpen size={18} />} label={say('회장의 퍼즐 수첩 (규칙)')} />
          {/* owner 12/13: the records (four-step icons) and the rankings, as in EP.1 */}
          <MenuRow onClick={() => { setMenu(false); setBoards('records'); }} icon={<Search size={18} />} label={say('내 기록 · 단계별 클리어')} />
          <MenuRow onClick={() => { setMenu(false); setBoards('ranking'); }} icon={<Trophy size={18} />} label={say('랭킹')} />
          <MenuRow onClick={() => { setMenu(false); setConfirmRestart(true); }} icon={<RotateCcw size={18} />} label={say('처음부터 다시 하기')} />
          <p className="px-1 text-[11px] font-bold text-white/45">{sayX('진행은 자동으로 저장돼요. {0}', st?.member ? say('로그인한 계정에 이어서 저장돼요.') : say('로그인하면 다른 기기에서도 이어 해요.'))}</p>
        </div>
      </SheetFrame>}

      {sheet && st && <SheetFrame onClose={() => setSheet(null)} onHint={(sheet.kind === 'lock' || sheet.kind === 'obj') && hintHere() !== openTargets[openTargets.length - 1] ? () => { setHintError(null); setHintFor(hintHere()); } : undefined} title={sheet.kind === 'lock' ? sayAll(LOCK2)[sheet.id]?.title ?? '' : sheet.kind === 'obj' ? sayAll(EPISODE2).rooms.find((r) => r.id === sheet.room)?.scene?.find((o) => o.id === sheet.obj)?.label ?? '' : sheet.kind === 'rub' ? say('책상 메모장') : sheet.kind === 'phones' ? say('휴대폰 보관함') : sheet.kind === 'phone' ? sayAll(PHONE_NAME)[sheet.who] : say('회장의 퍼즐 수첩')}>
        {sheet.kind === 'lock' && renderLock(sheet.id)}
        {sheet.kind === 'phones' && phoneBox}
        {sheet.kind === 'phone' && <PhoneScreen
          cards={(sheet.who === 'son' ? [...(st.reveals['son-phone']?.clues ?? []), ...(st.reveals['son-proto']?.clues ?? []), registry.get('silver-sms')] : sheet.who === 'choi' ? [...(st.reveals['choi-phone']?.clues ?? []), ...(st.reveals.spotdiff?.clues ?? [])]
            : sheet.who === 'kim' ? st.reveals['kim-phone']?.clues ?? [] : sheet.who === 'park' ? [...(st.reveals['park-phone']?.clues ?? []), ...(st.reveals['park-phone']?.trash ?? []).flatMap((x) => st.reveals[x.lock as LockId]?.clues ?? [])] : (st.reveals.phonebox?.clues ?? []).filter((c) => c.file === 'ahn' || c.id === 'dinner-small')).filter((c): c is Clue => !!c)}
          trash={sheet.who === 'park' ? (st.reveals['park-phone']?.trash ?? []).map((x) => ({ ...x, done: solved.has(x.lock) })) : []} onRecover={(lock) => void look(lock as LockId)} fresh={save.fresh} onCard={openCard}
          album={sheet.who === 'choi' ? { label: say('공유 앨범 「우리 집」 · 저녁 사진 원본'), done: solved.has('spotdiff'), onOpen: () => setSheet({ kind: 'lock', id: 'spotdiff' }) }
            : sheet.who === 'son' && sayAll(LOCK2)['son-proto'] ? { label: say('폴더 · 퍼즐 게임 시제품 「첫 판」'), done: solved.has('son-proto'), onOpen: () => setSheet({ kind: 'lock', id: 'son-proto' }) } : undefined} />}
        {sheet.kind === 'rules' && <Rulebook focus={sheet.page} act={act.no} />}
        {sheet.kind === 'obj' && <ObjectView room={sayAll(EPISODE2).rooms.find((r) => r.id === sheet.room)!} obj={sheet.obj} held={held} heldArt={heldArt} solved={solved} onSpot={spotTap} lockUI={renderLock} inside={{ phonebox: phoneBox }} />}
        {sheet.kind === 'rub' && <RubbingPad lines={st.reveals['look-rubbing']?.rubbing ?? []} onDone={() => { play('clue'); setSheet(null); const c = registry.get('rubbing'); if (c) openCard(c); }} />}
      </SheetFrame>}

      {box && <EvidenceBox cards={boxCards} fresh={save.fresh} recent={recent} people={sayAll(EPISODE2).characters.filter((c) => c.id !== 'lee')} files={save.pins} stars={save.stars ?? []} tried={save.tried ?? []} sealed={st?.sealed ?? []} combinable={st?.combinable} topics={st?.card_topics} words={words}
        rules={<Rulebook act={act.no} />} map={<RelationMap links={st?.links ?? []} people={sayAll(EPISODE2).characters} />} timeline={<Timeline clues={cards} fresh={save.fresh} onOpen={(id) => { const c = registry.get(id); if (c) openCard(c); }} />}
        onOpen={openCard} onStar={(id) => setSave((p) => ({ ...p, stars: (p.stars ?? []).includes(id) ? (p.stars ?? []).filter((x) => x !== id) : [...(p.stars ?? []), id] }))}
        onCombine={combine} reportOpen={reportOpen} onReport={() => { if (reportOpen) setBox(false); openReport(); }} onClose={() => setBox(false)} />}

      {people && <div className="fixed inset-0 z-[91] flex items-end justify-center bg-black/70" onClick={closePeople}>
        <div className="ms-sheet w-full max-w-[520px] rounded-t-[28px] bg-[#1f1914] p-4 pb-[max(env(safe-area-inset-bottom),16px)] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
          <p className="text-[16px] font-black">{say('사람들의 진술')}</p>
          <p className="mt-0.5 text-[12px] font-bold text-white/55">{say('진술 한 줄에 맞는 카드를 내밀면 말이 바뀐다. 틀리면 10초.')}</p>
          {st?.lies && <p className="mt-1.5 text-[12.5px] font-black text-[#ffe29a]">{liesLeft ? say('지금까지 들은 말 중 뒤집을 거짓 {0}개', liesLeft) : say('지금까지 들은 말 중 남은 거짓은 없다. 더 살피면 새 진술이 나온다.')}</p>}
          {coach?.step === 'pick' && <p className="ms-fade-up mt-2 rounded-xl bg-[#ffe29a]/12 px-3 py-2 text-[12.5px] font-black leading-snug text-[#ffe29a] ring-1 ring-[#ffe29a]/35">{say('빛나는 사람을 눌러 심문해 보세요. 진술 한 줄을 고르고, 그 말이 거짓임을 보여 주는 카드를 내밀면 돼요.')}</p>}
          <div className="mt-3 grid gap-2">{sayAll(EPISODE2).characters.filter((c) => c.suspect).map((c) => {
            const s = sheets.find((x) => x.who === c.id);
            const lit = coach?.step === 'pick' && c.id === coachWho;
            return <button key={c.id} type="button" disabled={!s} onClick={() => { play('tap'); setCoach(null); setPeople(false); setTalkLine(null); setTalk(c.id); }} className={`ms-press flex items-center gap-3 rounded-2xl p-2.5 text-left disabled:opacity-40 ${lit ? 'ms-hot-glow bg-[#ffe29a]/10 outline outline-2 outline-[#ffe29a]' : `bg-white/[.06] ring-1 ring-white/10 ${coach?.step === 'pick' ? 'opacity-55' : ''}`}`}>
              <span className="overflow-hidden rounded-full" style={{ boxShadow: `0 0 0 2px ${c.color}` }}><Portrait id={c.id} size={44} /></span>
              <span className="min-w-0 flex-1"><b className="block text-[14px]">{c.name}</b><span className="block truncate text-[11.5px] font-bold text-white/55">{s ? say('진술 {0}줄{1}', s.lines.length, s.lines.filter((l) => l.broken).length ? say(' · 깨진 말 {0}', s.lines.filter((l) => l.broken).length) : '') : say('아직 말을 나누지 않았다')}{s && st?.lies && <b className={(st.lies[c.id] ?? 0) ? 'text-[#ffd98a]' : 'text-white/40'}>{` · ${(st.lies[c.id] ?? 0) ? say('거짓 {0}개 남음', st.lies[c.id]) : say('남은 거짓 없음')}`}</b>}</span></span>
              {lit ? <span className="rounded-full bg-[#ffe29a] px-2 py-0.5 text-[10.5px] font-black text-[#1d160f]">{say('여기부터')}</span>
                : s && newLines(s) > 0 && <span className="rounded-full bg-[#e5483e] px-2 py-0.5 text-[10.5px] font-black">{say('새 진술')}</span>}
              {s && <ChevronRight size={16} className="text-white/40" />}
            </button>;
          })}</div>
        </div>
      </div>}
      {talk && (() => { const s = sheets.find((x) => x.who === talk); return s ? <Interrogation key={`${s.who}:${talkLine ?? ''}`} initialLine={talkLine} picks={st?.picks} sheet={s} cards={cards} lies={st?.lies ? st.lies[s.who] ?? 0 : undefined} onPresent={present} onClose={() => { setTalk(null); setSave((p) => ({ ...p, heard: [...new Set([...(p.heard ?? []), ...s.lines.map((l) => l.id)])] })); }} onOpenCard={(id) => { const c = registry.get(id); if (c) openCard(c); }} heard={heard}
        guide={{ first: !save.seen.includes('guide:talk'), onSeen: () => setSave((p) => ({ ...p, seen: [...new Set([...p.seen, 'guide:talk'])] })), onHint: () => { setHintError(null); setHintFor(openTargets.includes('testimony') ? 'testimony' : hintHere()); } }} /> : null; })()}

      {shownWatch && watchNow && watchNow.id === shownWatch && <WatchMoment ev={watchNow} onCatch={catchMove} />}
      {awayCut && awayNow && awayNow.id === awayCut && <AwayCutIn show={awayNow.show} card={awayNow.card} left={awayLeft}
        onPhones={() => { setAwayCut(null); play('tap'); setSheet({ kind: 'phones' }); }}
        onRoom={awayNow.show.room && sayAll(ROOM2)[awayNow.show.room] ? () => { setAwayCut(null); setSheet(null); enterRoom(sayAll(ROOM2)[awayNow.show.room!]); } : undefined}
        onCard={(c) => { setAwayCut(null); openCard(c); }} onClose={() => setAwayCut(null)} />}
      {awayBack && awayNow && <AwayReturn ev={awayNow.back} late={!awaySave?.ok} onDone={comeBack} />}
      {thought && !talk && <ThoughtNudge text={thought.text} who={thought.who} onTalk={() => openTalk(thought.who)} onClose={() => setThought(null)} />}
      {report && st && <Report2 fields={sayAll(EPISODE2).report} cards={cards} draft={draft} setDraft={(d) => setSave((p) => ({ ...p, draft2: d }))} busy={reportBusy} onSubmit={submitReport} onBack={() => setReport(false)} onHint={() => { setHintError(null); setHintFor('report'); }} picks={reportPicks} />}
      {endingNow === 'play' && result && <EndingPlayer result={result} onDone={() => setEnding(result.script?.explain?.length ? 'explain' : 'result')} />}
      {endingNow === 'explain' && result?.script?.explain && <ExplainViewer pages={result.script.explain} onDone={() => setEnding('result')} />}
      {endingNow === 'result' && result && <ResultView result={result} onExplain={result.script?.explain?.length ? () => setEnding('explain') : undefined} onReplay={async () => { if (await run.restart()) { setEnding(null); setRoom(null); play('whoosh'); } }} onExit={leave} />}

      {viewer && <ClueViewer clue={viewer} no={save.clues.indexOf(viewer.id) + 1} pinned={viewer.file ?? save.pins[viewer.id]} titleOf={(id) => registry.get(id)?.title ?? id}
        onPin={(who) => { if (viewer.file) return; setSave((p) => { const pins = { ...p.pins }; if (who) pins[viewer.id] = who; else delete pins[viewer.id]; return { ...p, pins }; }); }} onClose={() => setViewer(null)} />}
      {hintFor && st && <HintSheet target={hintFor} setTarget={(t) => { setHintFor(t); setHintError(null); }} open={openTargets.includes(hintFor) ? openTargets : [hintFor, ...openTargets]} texts={st.hints[hintFor] ?? []}
        tokens={st.tokens} member={st.member} pieces={wallet?.pieces ?? null} busy={hintBusy} error={hintError} onBuy={buyHint} onClose={() => setHintFor(null)} />}
      {moment && <MomentCutIn text={moment} onClose={() => setMoment(null)} />}
      {brief !== null && <ActBrief act={brief} title={act.no === brief ? act.title : undefined} goal={goal} flips={st?.flips} lies={st?.lies ? liesLeft : undefined}
        rooms={hotRooms.map((r) => r.name)} who={goalWho} onTalk={goalWho ? () => { endBrief(); openTalk(goalWho); } : undefined} onClose={() => { play('tap'); endBrief(); }} />}
      {exitAsk && <Confirm closing={exitAsk === 'closing'} title={say('저택에서 나갈까요?')} body={say('지금까지의 수사는 자동 저장돼요. 다시 들어오면 이어서 할 수 있어요.')} no={say('계속하기')} yes={say('나가기')} onNo={() => { play('tap'); closeExitAsk(); }} onYes={leave} />}
      {confirmRestart && <Confirm title={say('처음부터 다시 할까요?')} body={say('지금까지 연 자물쇠와 모은 카드가 사라져요.')} no={say('계속하기')} yes={say('처음부터')} onNo={() => setConfirmRestart(false)} onYes={async () => { setConfirmRestart(false); if (await run.restart()) { setRoom(null); play('whoosh'); toast(say('새 수사를 시작했어요')); } }} />}
      {run.askResume && st && !st.finished && <Confirm title={say('이어서 수사할까요?')} body={say('자물쇠 {0}개 · 카드 {1}장 · {2}', st.solved.length, cards.length, clock(st.active_ms + st.penalty_ms))} no={say('처음부터')} yes={say('이어하기')} onNo={async () => { if (await run.restart()) play('whoosh'); }} onYes={() => { run.setAskResume(false); play('tap'); }} />}
      {toastText && <div key={toastText.key} className="ms-toast pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),64px)] z-[120] flex justify-center px-4" onAnimationEnd={() => setToast(null)}>
        <p className="rounded-full bg-[#f6efe2] px-4 py-2.5 text-[13px] font-black text-[#1d160f] shadow-[0_10px_30px_rgba(0,0,0,.5)]">{toastText.text}</p>
      </div>}
    </Shell>
    </CardArtContext.Provider>
  );
}

/** The frame of every screen: the night-blue gradient, a room picture behind it (public/puzzle-mansion/bg, no text in
 *  any of them) and the snow. */
function Shell({ children, bg }: { children: React.ReactNode; bg?: string }) {
  return (
    <div className="ms-root fixed inset-0 z-[70] flex flex-col overflow-hidden break-keep text-[#f3ece0]" style={{ background: `radial-gradient(120% 70% at 50% 0%, #2b3340 0%, ${INK} 62%)` }}>
      <style>{MS_CSS}</style>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ */}
      {bg && <img key={bg} src={`${MANSION_ART}/bg/${bg}.webp`} alt="" aria-hidden className="ms-fade pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30" />}
      {bg && <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(21,17,13,.55),rgba(21,17,13,.82)_55%,#15110d)]" />}
      <Snow />
      {children}
    </div>
  );
}

/** Falling snow, drawn once in CSS (no timer). */
function Snow() {
  return <div aria-hidden className="pointer-events-none absolute inset-0 opacity-50 [background-image:radial-gradient(2px_2px_at_20px_30px,#fff,transparent),radial-gradient(1.5px_1.5px_at_90px_120px,#fff,transparent),radial-gradient(2px_2px_at_160px_60px,#fff,transparent),radial-gradient(1px_1px_at_230px_160px,#fff,transparent)] [background-size:260px_200px] motion-safe:animate-[pm-snow_14s_linear_infinite]">
    <style>{'@keyframes pm-snow { from { background-position: 0 0; } to { background-position: 40px 400px; } }'}</style>
  </div>;
}

function Notice({ title, body }: { title: string; body: string }) {
  return <div className="m-auto max-w-[340px] p-6 text-center"><Lock className="mx-auto" style={{ color: GOLD }} /><p className="mt-3 text-[17px] font-black">{title}</p><p className="mt-2 text-[13px] font-bold leading-6 text-white/60">{body}</p></div>;
}

/** An act has begun: what to do now (the 목표), what just opened, and how many statements are still to be turned. */
function ActBrief({ act, title, goal, flips, lies, rooms, who, onTalk, onClose }: { act: number; title?: string; goal: string; flips?: number; lies?: number; rooms: string[]; who: CharId | null; onTalk?: () => void; onClose: () => void }) {
  const row = (icon: React.ReactNode, head: string, body: React.ReactNode) => <li className="flex gap-2.5 rounded-2xl bg-white/[.05] p-3 ring-1 ring-white/10">
    <span className="mt-0.5 shrink-0 text-[#ffe29a]">{icon}</span><span className="min-w-0"><b className="block text-[11px] tracking-wide text-[#ffe29a]/80">{head}</b><span className="block break-keep text-[13.5px] font-bold leading-snug">{body}</span></span></li>;
  return <div className="fixed inset-0 z-[96] grid place-items-center bg-black/75 p-5" onClick={onClose}>
    <div className="ms-zoom-in w-full max-w-[380px] rounded-3xl bg-[#231a14] p-5 ring-1 ring-[#d4b06a]/40" onClick={(e) => e.stopPropagation()}>
      <p className="text-center text-[11px] font-black tracking-[0.22em]" style={{ color: GOLD }}>{sayX('{0}막{1}', act, title ? ` · ${title}` : '')}</p>
      <p className="mt-1 text-center text-[19px] font-black">{say('이제 할 일')}</p>
      <ul className="mt-4 grid gap-2">
        {row(<Search size={16} />, say('목표'), goal)}
        {(!!flips || lies !== undefined) && row(<MessageCircle size={16} />, say('진술'), flips ? say('이 목표까지 뒤집을 진술 {0}개{1}', flips, lies ? say(' · 들은 말 중 남은 거짓 {0}개', lies) : '') : lies ? say('들은 말 중 뒤집을 거짓 {0}개. 「진술」에서 사람마다 남은 수를 볼 수 있다.', lies) : say('들은 말 중 남은 거짓은 없다. 새 방을 살피면 새 진술이 나온다.'))}
        {rooms.length > 0 && row(<MapIcon size={16} />, say('새로 열린 곳'), rooms.join(' · '))}
      </ul>
      <div className="mt-4 flex gap-2">
        {onTalk && who && <button type="button" onClick={onTalk} className="ms-press inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white/10 py-3 text-[14px] font-black">{sayX('{0}심문하기', <span className="overflow-hidden rounded-full"><Portrait id={who} size={20} /></span>)}</button>}
        <button type="button" onClick={onClose} className="ms-press flex-1 rounded-2xl py-3 text-[14px] font-black text-[#1d160f]" style={{ background: GOLD }}>{say('확인')}</button>
      </div>
    </div>
  </div>;
}

function Confirm({ title, body, no, yes, onNo, onYes, closing }: { title: string; body: string; no: string; yes: string; onNo: () => void; onYes: () => void; closing?: boolean }) {
  return <div className={`fixed inset-0 z-[97] grid place-items-center bg-black/70 p-6 ${closing ? 'ms-fade-out pointer-events-none' : ''}`}>
    <div className={`${closing ? 'ms-zoom-out' : 'ms-zoom-in'} w-full max-w-[340px] rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10`}>
      <p className="text-[16px] font-black">{title}</p>
      <p className="mt-1.5 text-[12.5px] font-bold text-white/55">{body}</p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onNo} className="ms-press flex-1 rounded-2xl bg-white/10 py-3 text-[14px] font-black">{no}</button>
        <button type="button" onClick={onYes} className="ms-press flex-1 rounded-2xl py-3 text-[14px] font-black text-[#1d160f]" style={{ background: GOLD }}>{yes}</button>
      </div>
    </div>
  </div>;
}

function SheetFrame({ title, children, onClose, onHint }: { title: string; children: React.ReactNode; onClose: () => void; onHint?: () => void }) {
  return <div className="fixed inset-0 z-[88] flex items-end justify-center bg-black/70" onClick={onClose}>
    <div className="ms-sheet max-h-[92dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] bg-[#1f1914] p-4 pb-[max(env(safe-area-inset-bottom),16px)] ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
      <div className="mb-3 flex items-center justify-between gap-2"><p className="min-w-0 flex-1 truncate text-[16px] font-black">{title}</p>{onHint && <button type="button" onClick={onHint} className="ms-press inline-flex shrink-0 items-center gap-1 rounded-full bg-white/8 px-3 py-1.5 text-[12px] font-black"><Lightbulb size={13} className="text-[#ffd56a]" />{say('힌트')}</button>}<button type="button" onClick={onClose} aria-label={say('닫기')} className="ms-press grid h-9 w-9 place-items-center rounded-full bg-white/8"><X size={17} /></button></div>
      {children}
    </div>
  </div>;
}

// ── The invitation and the front door ──────────────────────────────────────────────────────────────────────────────
function Invitation({ onRead }: { onRead: () => void }) {
  const [open, setOpen] = useState(false);
  const L = sayAll(EPISODE2).letter;
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-5 py-6">
      <p className="ms-fade text-center text-[12.5px] font-bold leading-6 text-white/65">{sayX('12월 23일 아침, 밤새 내린 눈으로 길이 끊긴 안개봉 중턱.{0}초대장 한 장을 들고 고개에서 눈길을 걸어 올라왔다.', <br />)}</p>
      {!open ? (
        <button type="button" onClick={() => { play('flip'); setOpen(true); }} className="ms-press ms-zoom group relative flex flex-col items-center">
          <span className="relative block h-[200px] w-[300px] max-w-[86vw] rounded-[6px] bg-[#efe4cf] shadow-[0_24px_60px_rgba(0,0,0,.55)] [background-image:linear-gradient(155deg,transparent_49.5%,#d9c9ab_50%,transparent_50.5%),linear-gradient(25deg,transparent_49.5%,#d9c9ab_50%,transparent_50.5%)]">
            <span className="absolute left-1/2 top-[46%] grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#8a1f1a] text-[20px] font-black text-[#f3d9a8] shadow-[inset_0_-3px_6px_rgba(0,0,0,.35)]">★</span>
            <span className="absolute bottom-3 left-4 font-serif text-[13px] font-bold text-[#5a4030]">{say('탐정님께')}</span>
            <span className="absolute right-3 top-3 -rotate-12 rounded-full border-2 border-[#3d5a8a]/60 px-2 py-2 text-center text-[9.5px] font-black leading-tight text-[#3d5a8a]/75">{sayX('안개봉{0}12.21', <br />)}</span>
          </span>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-[15px] font-black text-[#1d160f]" style={{ background: GOLD }}><Mail size={16} />{say('초대장 뜯기')}</span>
        </button>
      ) : (
        <div className="ms-letter ms-fade-up w-full max-w-[380px] rounded-[6px] bg-[#f6eedd] p-5 font-serif text-[#33271d] shadow-[0_20px_50px_rgba(0,0,0,.5)] [background-image:repeating-linear-gradient(#f6eedd_0_27px,#e6d9bf_27px_28px)]">
          {L.body.map((l, i) => <p key={i} className={`text-[14.5px] leading-[28px] ${i === L.body.length - 1 ? 'mt-2 text-right' : ''}`}><LetterLine text={l} /></p>)}
          <p className="text-right text-[14.5px] leading-[28px]">{L.from} <span className="ml-1 inline-grid h-6 w-6 -rotate-6 place-items-center rounded-[4px] border-2 border-[#b3261e]/75 align-middle font-sans text-[9px] font-black text-[#b3261e]/80">崔</span></p>
          <p className="mt-2 text-[14px] font-bold leading-[28px] text-[#7a2a1e]"><LetterLine text={say('추신. {0}', L.ps)} /></p>
          <p className="mt-2 font-sans text-[11px] font-bold text-[#7a6a54]">{sayX('소인: {0}', L.postmark)}</p>
        </div>
      )}
      {open && <button type="button" onClick={onRead} className="ms-press ms-fade-up inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-black text-[#1d160f]" style={{ background: GOLD }}>{say('현관 앞으로')}</button>}
    </div>
  );
}

function Porch({ onSubmit, run, onHint, onLetter, onRules }: { onSubmit: (code: string) => Promise<LockFeedback>; run: string; onHint: () => void; onLetter: () => void; onRules: () => void }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 py-6">
      <div className="ms-fade relative w-full max-w-[380px] overflow-hidden rounded-[22px] p-4 ring-1 ring-white/10" style={{ background: 'linear-gradient(180deg,#3a2c20,#1e1712)' }}>
        <p className="text-[11px] font-black tracking-[0.2em]" style={{ color: GOLD }}>{say('현관 · 퍼즐 자물쇠')}</p>
        <p className="mt-1.5 text-[13px] font-bold leading-6 text-white/70">{say('묵직한 참나무 문에 회장이 만든 네 칸짜리 퍼즐 자물쇠가 달려 있다. 문 옆 머릿돌에는 눈이 소복이 쌓였다.')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={onLetter} className="ms-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[12px] font-black ring-1 ring-white/15"><Mail size={13} />{say('초대장 다시 보기')}</button>
          <button type="button" onClick={onHint} className="ms-press inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-[12px] font-black ring-1 ring-white/15"><Lightbulb size={13} className="text-[#ffd56a]" />{say('힌트 ① 무료')}</button>
        </div>
      </div>
      <div className="w-full max-w-[380px]"><NumberLock spec={sayAll(LOCK2).door} run={run} onSubmit={onSubmit} onRules={onRules} /></div>
    </div>
  );
}

// ── The house and its rooms ───────────────────────────────────────────────────────────────────────────────────────
const REPORT_SHUT = '아직 신고할 때가 아니다. 증거가 한 사람을 가리키면 열린다.';

/** badge: a count over the button; hot: it is new (red, with a ring that pulses), else a calm grey count. */
function DockBtn({ on, onClick, icon, label, badge, hot, red, dim, faded }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string; badge?: number; hot?: boolean; red?: boolean; dim?: boolean; faded?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-current={on} aria-disabled={dim || undefined} aria-label={dim ? say('{0} · 아직 열리지 않음', label) : badge ? say('{0} · 새것 {1}', label, badge) : label}
      className={`relative flex h-[56px] w-full flex-col items-center justify-center gap-0.5 rounded-[16px] text-[11px] font-black transition active:scale-95 ${faded ? 'pointer-events-none opacity-25' : ''} ${on ? 'text-[#1d160f]' : red ? 'bg-[#b8292c] text-white' : dim ? 'text-[#f3ece0]/35' : 'text-[#f3ece0]/80'}`} style={on ? { background: GOLD } : undefined}>
      {icon}{label}
      {!!badge && <span className={`absolute right-2 top-1 min-w-[18px] rounded-full px-1 text-[10px] leading-[18px] ${hot ? 'bg-[#e5483e] text-white' : 'bg-white/20 text-white/85'}`}>
        {hot && <span className="ms-ping absolute inset-0 rounded-full bg-[#e5483e]/60" aria-hidden />}<span className="relative">{badge}</span></span>}
    </button>
  );
}
function MenuRow({ onClick, icon, label }: { onClick: () => void; icon: React.ReactNode; label: string }) {
  return <button type="button" onClick={onClick} className="ms-press flex items-center gap-3 rounded-2xl bg-white/[.06] p-3.5 text-left text-[14px] font-black ring-1 ring-white/10">{icon}{label}</button>;
}

function HouseMap({ act, held, solved, seen, hot, floor, onRoom }: { act: number; held: (id: string) => boolean; solved: Set<string>; seen: string[]; hot: Room[]; floor: 1 | 2; onRoom: (r: Room) => void }) {
  const stateOf = (r: Room): RoomState => {
    if (r.act > act) return 'later';
    if (hot.includes(r)) return 'hot';
    const locked = !!r.key && !held(r.key);
    if (locked && r.key && sayAll(LOCK2)[r.key] && !solved.has(r.key)) return 'door';
    const spots = visibleSpots(r, held);
    if (spots.some((x) => !solved.has(x.lock))) return 'new';
    if (locked) return 'locked';
    return spots.length ? 'done' : 'empty';
  };
  const rooms = sayAll(EPISODE2).rooms.filter((r) => !r.hidden || (!!r.key && held(r.key)));
  return (
    <div className="mx-auto w-full max-w-[520px] py-3">
      <FloorPlan key={floor} rooms={rooms} stateOf={stateOf} visited={(r) => seen.includes(`room:${r.id}`)} floor={floor} onRoom={onRoom} />
    </div>
  );
}

/** A spot's seen key (save.seen). */
const spotKey = (r: Room, x: { id: string }) => `spot:${r.id}:${x.id}`;
/** The one strong mark for what just became available. */
function NewTag({ className }: { className?: string }) {
  return <span className={`inline-block shrink-0 rounded-full bg-[#ff5a4e] px-1.5 py-px text-[9.5px] font-black leading-[15px] tracking-[0.08em] text-white shadow-[0_2px_8px_rgba(255,90,78,.5)] ${className ?? ''}`}>NEW</span>;
}

/** The spots of a room the player can see now (a locked room shows only what can be seen through its door). */
function visibleSpots(room: Room, held: (id: string) => boolean) {
  const locked = !!room.key && !held(room.key);
  return locked ? (room.spots ?? []).filter((s) => (s.door && (s.needs ?? []).every(held)) || (!s.needs?.length && room.peek)) : (room.spots ?? []).filter((s) => (s.needs ?? []).every(held));
}

// ── A room: its picture with the things in it to tap (each marked once looked at), like EP.1's study ──────────────
function RoomView({ room, held, solved, seen, fresh: visit, onSeen, onSpot, onObject, onDoor, guide, early }: { room: Room; held: (id: string) => boolean; solved: Set<string>; onSpot: (lock: LockId) => void; onObject: (obj: string) => void; onDoor: (lock: LockId) => void;
  /** Before the body is looked at: only one or two things in the room glow (the body, where it is), the rest dimmed. */
  early?: boolean;
  /** What the player has seen (spot keys); onSeen records the spots shown here, which stay NEW (fresh) this visit. */
  seen: Set<string>; fresh: string[]; onSeen: (keys: string[]) => void;
  /** The first room of a run: say once that the picture has things to tap. */
  guide?: boolean }) {
  const locked = !!room.key && !held(room.key);
  // a door that is itself a code lock (박비서 방's door lock), not a key
  const doorLock = locked && room.key && sayAll(LOCK2)[room.key] ? (room.key as LockId) : null;
  const spots = visibleSpots(room, held);
  // spots that turned up since the player last stood here: NEW for this visit (then recorded as seen)
  const unseen = spots.filter((x) => !solved.has(x.lock) && !seen.has(spotKey(room, x))).map((x) => spotKey(room, x));
  useEffect(() => { if (unseen.length) onSeen(unseen); }, [unseen.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const isNew = (x: { id: string; lock: LockId }) => !solved.has(x.lock) && (visit.includes(spotKey(room, x)) || unseen.includes(spotKey(room, x)));
  const objects = (room.scene ?? []).map((o) => ({ o, spots: spots.filter((s) => s.at === o.id) })).filter((x) => x.spots.length);
  // the spots on the outside of a shut code-lock door sit with the lock, above the room's picture
  const atDoor = doorLock ? spots.filter((s) => s.door) : [];
  const loose = spots.filter((s) => !atDoor.includes(s) && (!s.at || !(room.scene ?? []).some((o) => o.id === s.at)));
  const tall = room.bg === 'intro' || room.bg === 'ending';
  // what there is to look at here, as far as the run has got: the things in the picture, and the loose spots
  const all = [...objects.map(({ spots: ss }) => ss.every((x) => solved.has(x.lock))), ...loose.map((x) => solved.has(x.lock))];
  const found = all.filter(Boolean).length;
  // owner's playtest: the body was the 25th place opened. Until it is looked at, a room lights one or two things (the
  // body where it is, else the first two still to see); the others stay where they are, tappable but dimmed.
  const lit = (() => {
    if (!early) return null;
    const body = objects.find((x) => x.spots.some((sp) => sp.lock === 'look-wound'));
    if (body) return new Set([`o:${body.o.id}`]);
    return new Set([...objects.filter((x) => x.spots.some((sp) => !solved.has(sp.lock))).map((x) => `o:${x.o.id}`), ...loose.filter((x) => !solved.has(x.lock)).map((x) => `s:${x.id}`)].slice(0, 2));
  })();
  const dimmed = (key: string, done: boolean) => !!lit && !done && !lit.has(key);
  return (
    <div className="mx-auto w-full max-w-[520px] py-3">
      <div className="flex items-baseline justify-between gap-2 px-1"><p className="text-[19px] font-black">{room.name}</p></div>
      {!locked && all.length > 0 && <div className="mt-1.5 flex items-center gap-2 rounded-xl bg-black/35 px-3 py-2 ring-1 ring-[#ffe29a]/25" role="status" aria-label={say('살펴본 곳 {0}/{1}', found, all.length)}>
        <Search size={14} className="shrink-0 text-[#ffe29a]" />
        <p className="min-w-0 flex-1 text-[12px] font-black leading-snug text-[#ffe29a]">{found < all.length ? say('사진 속 ✦ 표시를 눌러 살펴보세요') : say('이 방은 다 살펴봤다')}<span className="block text-[10.5px] font-bold text-white/50">{found < all.length ? say('새 단서가 생기면 살펴볼 곳이 늘기도 해요') : say('새 단서가 생기면 다시 와 보세요')}</span></p>
        <span className="flex shrink-0 items-center gap-1" aria-hidden>{all.map((d, i) => <span key={i} className={`h-2 w-2 rounded-full ${d ? 'bg-[#8ff0c0]' : 'bg-white/20'}`} />)}</span>
        <span className="shrink-0 font-mono text-[13px] font-black">{found}/{all.length}</span>
      </div>}
      <p className="mt-1 px-1 text-[12.5px] font-bold leading-6 text-white/65">{doorLock ? say('문에 숫자 도어락이 달려 있다. {0} 번호의 실마리는 이 집 안 어딘가에 있다.{1}', sayAll(LOCK2)[doorLock].prompt.replace(/^.*·\s*/, ''), atDoor.length ? say(' 문 앞부터 살펴보자.') : '') : locked ? (room.peek ? say('문이 잠겨 있다. 틈으로 안이 조금 보인다.') : say('문이 잠겨 있다. 열쇠가 있어야 들어갈 수 있다.')) : room.line ?? ''}</p>
      {/* a door with a code lock: the lock first, where it is seen, not under the shut room's picture */}
      {doorLock && <button type="button" onClick={() => onDoor(doorLock)} className="ms-press ms-hot-glow mt-2.5 flex w-full items-center gap-3 rounded-2xl bg-white/[.1] p-3.5 text-left ring-1 ring-[#d4b06a]/60"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#d4b06a]/25 text-[#ffe29a]"><KeyRound size={15} /></span><span className="min-w-0 flex-1"><b className="block text-[14px]">{sayAll(LOCK2)[doorLock].title}</b><span className="block text-[11.5px] font-bold text-white/55">{sayX('{0} · 눌러서 번호 넣기', sayAll(LOCK2)[doorLock].prompt)}</span></span><ChevronRight size={16} className="text-white/45" /></button>}
      {atDoor.length > 0 && <div className="mt-2 grid gap-2">{atDoor.map((x) => <SpotRow key={x.id} spot={x} done={solved.has(x.lock)} onTap={() => onSpot(x.lock)} />)}</div>}
      <div className="ms-fade relative mt-2.5 w-full overflow-hidden rounded-[22px] bg-black ring-1 ring-white/10" style={{ aspectRatio: tall ? '9 / 16' : '2 / 3' }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ */}
        {room.bg && <img src={`${MANSION_ART}/bg/${room.bg}.webp`} alt="" className={`absolute inset-0 h-full w-full object-cover ${locked && !room.peek ? 'opacity-40 blur-[2px]' : ''}`} />}
        {objects.map(({ o, spots: ss }) => {
          const done = ss.every((x) => solved.has(x.lock));
          const lock = ss.some((x) => sayAll(LOCK2)[x.lock]?.kind !== 'look' && !solved.has(x.lock));
          const dim = dimmed(`o:${o.id}`, done);
          // NEW: something here just turned up (a pulse and a tag); still to do: a calm gold ring; done: a check
          const fresh = !dim && ss.some(isNew);
          return <button key={o.id} type="button" onClick={() => onObject(o.id)} aria-label={`${o.label}${done ? say(' · 살펴봤다') : fresh ? say(' · 새로 살펴볼 것') : ''}`}
            className={`ms-press absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center ${fresh ? 'z-10' : ''} ${dim ? 'opacity-45' : ''}`} style={{ left: `${o.x}%`, top: `${o.y}%` }}>
            {fresh && <NewTag className="mb-0.5" />}
            <span className={`relative grid h-10 w-10 place-items-center rounded-full ring-2 ${done ? 'bg-[#1f7a4d]/60 ring-[#8ff0c0]/70' : fresh ? 'ms-twinkle bg-black/45 ring-[#ff8a5e]' : 'bg-black/45 ring-[#ffe29a]/80'}`}>
              {!done && !dim && (guide || fresh) && <span className={`ms-ping absolute inset-0 rounded-full ring-2 ${fresh ? 'ring-[#ff8a5e]' : 'ring-[#ffe29a]'}`} aria-hidden />}
              {done ? <Check size={15} className="text-[#d9ffe9]" /> : lock ? <Lock size={14} className="text-[#ffe29a]" /> : <span className="text-[17px] leading-none text-[#ffe29a] drop-shadow-[0_0_4px_rgba(255,226,154,.9)]">✦</span>}
            </span>
            <span className={`mt-0.5 whitespace-nowrap rounded-full px-1.5 py-px text-[10px] font-black shadow ${done ? 'bg-black/55 text-white/65' : fresh ? 'bg-[#f9f2e4] text-[#1d160f]' : 'bg-[#1d160f]/80 text-[#ffe29a]'}`}>{o.label}</span>
          </button>;
        })}
        {guide && found < all.length && objects.length > 0 && <p className="ms-fade-up pointer-events-none absolute inset-x-3 bottom-3 rounded-2xl bg-[#f9f2e4] px-3.5 py-2.5 text-center text-[12.5px] font-black leading-snug text-[#2b2118] shadow-xl ring-2 ring-[#e0a43a]">{say('반짝이는 ✦ 표시가 살펴볼 수 있는 물건이에요. 눌러서 가까이 보고, 찾은 것은 증거함에 들어가요.')}</p>}
      </div>
      {loose.length > 0 && <div className="mt-3 grid gap-2">
        {loose.map((x) => { const dim = dimmed(`s:${x.id}`, solved.has(x.lock)); return <SpotRow key={x.id} spot={x} done={solved.has(x.lock)} fresh={!dim && isNew(x)} dim={dim} onTap={() => onSpot(x.lock)} />; })}
      </div>}
      {!locked && !spots.length && <p className="mt-3 rounded-2xl bg-white/[.04] p-3.5 text-[12.5px] font-bold text-white/45">{say('지금은 더 살펴볼 곳이 없다.')}</p>}
    </div>
  );
}

/** The line under the goal. A line of checks from the seed ("…: 도련님의 말 ☐ · 안가정부의 말 ☑", what a coming call
 *  waits on) is drawn as boxes; any other line as it is. */
function GoalSub({ text }: { text: string }) {
  if (!/[☐☑]/.test(text)) return <p className="mt-0.5 line-clamp-2 text-[11px] font-bold text-white/55">{text}</p>;
  const [head, rest] = text.includes(':') ? [text.slice(0, text.indexOf(':')), text.slice(text.indexOf(':') + 1)] : ['', text];
  const items = rest.split('·').map((x) => x.trim()).filter(Boolean);
  return <p className="ms-fade-up mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-black text-white/70" role="status" aria-label={text}>
    {head && <span className="text-white/55">{head}</span>}
    {items.map((x) => { const on = x.endsWith('☑'); const label = x.replace(/[☐☑]\s*$/, '').trim();
      return <span key={x} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ring-1 ${on ? 'bg-[#1f7a4d]/35 text-[#bff5d8] ring-[#8ff0c0]/40' : 'bg-white/[.06] ring-white/15'}`}>
        <span className={`grid h-3 w-3 place-items-center rounded-[3px] ring-1 ${on ? 'bg-[#8ff0c0] ring-[#8ff0c0]' : 'ring-white/50'}`}>{on && <Check size={9} strokeWidth={4} className="text-[#0f2a1c]" />}</span>{label}</span>; })}
  </p>;
}

/** The cards found with a lock (its case, its lid, the request), summary in sight: owner 12/12, a lock's clue sat in a
 *  card the player had to go and reopen. */
function NearCards({ cards, onCard }: { cards: Clue[]; onCard: (c: Clue) => void }) {
  return <div className="mt-3 grid gap-1.5">
    <p className="text-[11px] font-black text-white/45">{say('곁에 있는 단서')}</p>
    {cards.map((c) => <button key={c.id} type="button" onClick={() => { play('tap'); onCard(c); }}
      className="ms-press flex w-full items-start gap-2 rounded-xl bg-[#f6eedd] px-3 py-2 text-left text-[#33271d] ring-1 ring-[#d4b06a]/40">
      <span className="min-w-0 flex-1"><b className="block text-[12.5px]">{c.title}</b><span className="block text-[12px] font-bold leading-snug text-[#33271d]/80">{c.summary}</span></span>
      <ChevronRight size={14} className="mt-0.5 shrink-0 text-[#7a6a54]" />
    </button>)}
  </div>;
}

/** Stuck on a code lock: after three wrong tries or 40 seconds, a line that points at the goal and the hint. */
function StuckNudge({ wrongs, free, hand, camera, onHint }: { wrongs: number; free: boolean; hand?: boolean; camera?: boolean; onHint: () => void }) {
  const [late, setLate] = useState(false);
  // a hand puzzle (a board to fill) takes longer than a code: the line comes after 90 seconds
  useEffect(() => { const t = window.setTimeout(() => setLate(true), hand ? 90_000 : 40_000); return () => window.clearTimeout(t); }, [hand]);
  if (wrongs < 3 && !late) return null;
  return <div className="ms-fade-up mt-3 flex items-center gap-2 rounded-2xl bg-[#f9f2e4] px-3 py-2.5 text-[#2b2118] ring-2 ring-[#e0a43a]">
    <Lightbulb size={16} className="shrink-0 text-[#b07a12]" />
    <p className="min-w-0 flex-1 text-[12.5px] font-black leading-snug">{camera ? say('막혔나요? 이형사가 부탁한 세 가지를 하나씩 찍어 보세요. 사진 한 장에 한 가지예요.') : hand ? say('막혔나요? 「규칙」으로 수첩 쪽을 펴 보세요. 첫 수는 힌트 ①이 알려 줘요.') : say('막혔나요? 화면 위 목표 줄을 다시 읽어 보세요. 번호가 어디서 오는지 힌트 ①이 알려 줘요.')}</p>
    <button type="button" onClick={onHint} className="ms-press shrink-0 rounded-xl bg-[#2b2118] px-3 py-2 text-[12px] font-black text-[#ffe29a]">{sayX('힌트{0}', free && <span className="ml-1 text-[#8ff0c0]">{say('① 무료')}</span>)}</button>
  </div>;
}

// ── A timed absence (WatchShow.away): its countdown, the cut-in that opens it and the return that ends it. Every word
// on them comes from the episode's data; only the buttons are the game's own. ──────────────────────────────────
const mmss = (ms: number) => { const t = Math.ceil(ms / 1000); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

/** The countdown, styled like the story clock: red in the last five minutes, beating in the last one. */
function AwayClock({ show, left }: { show: AwayShow; left: number }) {
  const hot = left <= 5 * 60_000, last = left <= 60_000;
  return <span role="timer" aria-label={`${show.label} ${mmss(left)}`} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-black ring-1 shadow-[0_6px_18px_rgba(0,0,0,.35)] ${hot ? 'bg-[#4a1414]/90 text-[#ffb4a8] ring-[#ff6b5a]/60' : 'bg-[#15110d]/85 text-[#f3ece0] ring-white/15'} ${last && left > 0 ? 'ms-blink' : ''}`}>
    <Hourglass size={13} className={hot ? 'text-[#ff8a7a]' : 'text-[#ffd98a]'} />{show.label}<b className="font-mono text-[13px] tabular-nums">{mmss(left)}</b>
  </span>;
}

/** The moment an absence begins: what is open now, for how long, and where to go first. */
function AwayCutIn({ show, card, left, onPhones, onRoom, onCard, onClose }: { show: AwayShow; card?: Clue; left: number; onPhones: () => void; onRoom?: () => void; onCard: (c: Clue) => void; onClose: () => void }) {
  return <div className="ms-cutin fixed inset-0 z-[113] flex flex-col items-center justify-center overflow-y-auto bg-[#07050a]/95 px-6 py-8 text-center">
    <span className="ms-cutin-strip mb-5 h-px w-40 bg-[#b8292c]" />
    <p className="ms-cutin-line break-keep text-[25px] font-black leading-snug text-[#fff1e6] [text-shadow:0_0_24px_rgba(184,41,44,.6)]">{show.title}</p>
    <p className="ms-fade-up mt-3 max-w-[340px] break-keep text-[14.5px] font-bold leading-relaxed text-white/80 [animation-delay:1.1s]">{show.goal}</p>
    <div className="ms-fade-up mt-5 flex flex-col items-center [animation-delay:1.4s]">
      <span className="text-[11px] font-black tracking-[0.2em] text-[#ffd98a]">{show.label}</span>
      <span className="font-mono text-[40px] font-black tabular-nums leading-none text-white">{mmss(left)}</span>
    </div>
    {card && <div className="ms-fade-up mt-5 w-[150px] text-left [animation-delay:1.6s]"><ClueTile clue={card} no={0} fresh onOpen={() => onCard(card)} /></div>}
    <div className="ms-fade-up mt-6 grid w-full max-w-[340px] gap-2 [animation-delay:1.8s]">
      <button type="button" onClick={onPhones} className="ms-press flex items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-[#1d160f]" style={{ background: GOLD }}><Smartphone size={17} />{say('휴대폰 보관함 보기')}</button>
      {onRoom && <button type="button" onClick={onRoom} className="ms-press flex items-center justify-center gap-2 rounded-2xl bg-white/10 py-3 text-[14px] font-black ring-1 ring-white/20"><KeyRound size={15} />{show.room ? sayAll(ROOM2)[show.room]?.name : ''}</button>}
      <button type="button" onClick={onClose} className="ms-press py-2 text-[12px] font-black text-white/45">{say('닫고 둘러보기')}</button>
    </div>
  </div>;
}

/** The absence ends: the person comes back (in the scene style of the moves). Done in time it is free; after the
 *  countdown the usual +30 s of a late move. */
function AwayReturn({ ev, late, onDone }: { ev: WatchView; late: boolean; onDone: (late: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const who = ev.show.from;
  useEffect(() => { play(late ? 'wrong' : 'open'); buzz(late ? [60, 40, 60] : 20); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="fixed inset-0 z-[112] flex items-center justify-center bg-black/70 p-5 backdrop-blur-[2px]">
    <div className="ms-zoom-in w-full max-w-[360px] rounded-3xl bg-[#231a14] p-4 text-[#f3ece0] shadow-[0_20px_60px_rgba(0,0,0,.6)] ring-2 ring-[#d4b06a]/70">
      <p className="flex items-center gap-1.5 text-[12px] font-black text-[#ffd98a]"><Eye size={15} />{ev.show.title}</p>
      <div className="mt-2.5 space-y-2">{ev.show.lines.map((l) => l.startsWith('(')
        ? <p key={l} className="ms-fade-up text-[13px] font-bold italic leading-snug text-white/60">{l}</p>
        : <div key={l} className="ms-fade-up flex items-end gap-1.5">{who && <Portrait id={who} size={28} />}<p className="max-w-[82%] rounded-2xl rounded-bl-md bg-white/10 px-3 py-2 text-[13.5px] font-bold leading-snug">{l}</p></div>)}
      </div>
      {(late ? ev.show.late : ev.show.ok) && <p className={`mt-3 text-[13px] font-bold leading-relaxed ${late ? 'text-[#ffd98a]' : 'text-[#8ff0c0]'}`}>{late ? ev.show.late : ev.show.ok}</p>}
      <button type="button" disabled={busy} onClick={() => { setBusy(true); onDone(late); }} className={`ms-press mt-3 w-full rounded-2xl py-3.5 text-[14px] font-black ${late ? 'bg-white/12 ring-1 ring-white/20' : 'text-[#1d160f]'}`} style={late ? undefined : { background: GOLD }}>{late ? say('계속 · +30초') : say('계속')}</button>
    </div>
  </div>;
}

/** The goal line heard as a thought: the player has stayed on a statement goal without talking to that person. */
function ThoughtNudge({ text, who, onTalk, onClose }: { text: string; who: CharId; onTalk: () => void; onClose: () => void }) {
  useEffect(() => { const t = window.setTimeout(onClose, 14_000); return () => window.clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="ms-fade-up fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),10px)+80px)] z-[60] flex justify-center px-3">
    <div className="flex w-full max-w-[460px] items-center gap-2.5 rounded-2xl bg-[#f9f2e4] p-2.5 text-[#2b2118] shadow-[0_14px_40px_rgba(0,0,0,.5)] ring-2 ring-[#e0a43a]">
      <span className="shrink-0 overflow-hidden rounded-full ring-2 ring-[#e0a43a]/60"><Portrait id={who} size={40} /></span>
      <p className="min-w-0 flex-1 text-[12.5px] font-black italic leading-snug">{text}</p>
      <button type="button" onClick={onTalk} className="ms-press shrink-0 rounded-xl bg-[#2b2118] px-3 py-2 text-[12px] font-black text-[#ffe29a]">{say('심문하기')}</button>
      <button type="button" onClick={onClose} aria-label={say('닫기')} className="ms-press grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#2b2118]/50"><X size={15} /></button>
    </div>
  </div>;
}

function SpotRow({ spot, done, fresh, dim, onTap }: { spot: NonNullable<Room['spots']>[number]; done: boolean; fresh?: boolean; dim?: boolean; onTap: () => void }) {
  const code = sayAll(LOCK2)[spot.lock]?.kind !== 'look';
  return <button type="button" onClick={onTap} className={`ms-press relative flex items-center gap-3 rounded-2xl p-3.5 text-left ring-1 ${dim ? 'opacity-50' : ''} ${done ? 'bg-white/[.04] ring-white/10' : fresh ? 'ms-hot-glow bg-white/[.1] ring-[#ff8a5e]/70' : 'bg-white/[.08] ring-[#d4b06a]/35'}`}>
    {fresh && <NewTag className="absolute -top-1.5 left-3" />}
    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${done ? 'bg-[#1f7a4d]/40 text-[#8ff0c0]' : code ? 'bg-[#d4b06a]/20 text-[#ffe29a]' : 'bg-white/10 text-white/80'}`}>{done ? <Check size={16} /> : code ? <Lock size={15} /> : <Search size={15} />}</span>
    <span className="min-w-0 flex-1"><b className="block text-[14px]">{spot.label}</b><span className="block text-[11.5px] font-bold text-white/50">{done ? (code ? say('열었다 · 다시 보기') : say('살펴봤다 · 다시 보기')) : code ? sayAll(LOCK2)[spot.lock]?.prompt : say('살펴보기')}</span></span>
    <ChevronRight size={16} className="text-white/35" />
  </button>;
}

// ── A thing in a room, up close, as EP.1's desk: its own picture or drawing (tap it to look), and its lock or puzzle
// right there under it. A second look (once something new is known) is a small button under the picture. An opened
// lock with something inside to show (the phone box: a tile per phone) shows it here, and the picture steps back.
function ObjectView({ room, obj, held, heldArt, solved, onSpot, lockUI, inside }: { room: Room; obj: string; held: (id: string) => boolean; heldArt: (code: string) => string | null; solved: Set<string>; onSpot: (lock: LockId) => void; lockUI: (id: LockId) => React.ReactNode;
  inside?: Partial<Record<LockId, React.ReactNode>> }) {
  const o = room.scene?.find((x) => x.id === obj);
  const spots = visibleSpots(room, held).filter((s) => s.at === obj);
  if (!o) return null;
  const looks = spots.filter((x) => sayAll(LOCK2)[x.lock]?.kind === 'look');
  const codes = spots.filter((x) => sayAll(LOCK2)[x.lock]?.kind !== 'look');
  const first = looks.find((x) => !solved.has(x.lock)) ?? looks[0];
  const more = looks.filter((x) => x !== looks[0]);
  const fresh = first && !solved.has(first.lock);
  const shown = codes.some((x) => solved.has(x.lock) && inside?.[x.lock]);
  return <div className="grid gap-3">
    <ObjectArt room={room} obj={o} heldArt={heldArt} onTap={first ? () => onSpot(first.lock) : undefined} compact={shown}
      label={first ? (solved.has(first.lock) ? say('다시 보기') : say('눌러서 살펴보기')) : o.label} />
    {fresh && <button type="button" onClick={() => onSpot(first.lock)} className="ms-press ms-hot-glow flex items-center justify-center gap-2 rounded-2xl bg-[#d4b06a] py-3.5 text-[15px] font-black text-[#1d160f]"><Search size={17} />{first.label && first.label !== say('살펴보기') ? first.label : say('{0} 살펴보기', o.label)}</button>}
    {spots.length > 1 && <p className="text-center text-[11.5px] font-black text-white/55">{sayX('이 물건에서 살펴본 것 {0}/{1}', spots.filter((x) => solved.has(x.lock)).length, spots.length)}</p>}
    {/* a look that still waits on clues (the 명제 바둑 board): how many of them the player has, as lamps */}
    {looks.filter((x) => !solved.has(x.lock)).map((x) => {
      const need = (sayAll(LOCK2)[x.lock]?.requires ?? []).filter((r) => !(x.needs ?? []).includes(r));
      const have = need.filter(held).length;
      if (!need.length || have === need.length) return null;
      return <p key={`dark-${x.id}`} className="flex items-center gap-2 rounded-2xl bg-white/[.05] px-3 py-2.5 text-[12.5px] font-bold text-white/70 ring-1 ring-white/10">
        <span className="flex gap-1" aria-hidden>{need.map((r, i) => <span key={r} className={`h-2.5 w-2.5 rounded-full ${i < have ? 'bg-[#ffd86b] shadow-[0_0_6px_#ffd86b]' : 'bg-white/15'}`} />)}</span>
        <span>{sayX('{0} · 아직 단서가 모자라다 {1}/{2}', x.label, have, need.length)}</span>
      </p>;
    })}
    {more.length > 0 && <div className="flex flex-wrap gap-1.5">{more.map((x) => {
      const done = solved.has(x.lock);
      return <button key={x.id} type="button" onClick={() => onSpot(x.lock)} className={`ms-press inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-black ring-1 ${done ? 'bg-white/[.05] text-white/60 ring-white/10' : 'bg-[#d4b06a]/15 text-[#ffe29a] ring-[#d4b06a]/50'}`}>
        {done ? <Check size={12} /> : <Search size={12} />}{x.label}</button>;
    })}</div>}
    {codes.map((x) => solved.has(x.lock)
      ? inside?.[x.lock] ? <section key={x.id}><p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-black text-[#8ff0c0]"><Check size={13} />{sayX('{0} · 열었다', x.label)}</p>{inside[x.lock]}</section>
        : <SpotRow key={x.id} spot={x} done onTap={() => onSpot(x.lock)} />
      : <section key={x.id} className="rounded-2xl bg-white/[.04] p-3 ring-1 ring-[#d4b06a]/25">
        <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-black text-[#ffe29a]"><Lock size={13} />{x.label}</p>
        {lockUI(x.lock)}
      </section>)}
    {!spots.length && <p className="text-[12.5px] font-bold text-white/45">{say('지금은 더 살펴볼 것이 없다.')}</p>}
  </div>;
}

// ── The phone box and the phones in it ───────────────────────────────────────────────────────────────────────────
/** People whose phone picture is painted (public/puzzle-mansion/ev/phone-<id>.webp, square). Until a person's picture is
 *  there a phone drawn in their colour stands in: add the id here once its webp is in public/. */
const PHONE_PICS: Phone[] = ['choi', 'kim', 'park', 'son', 'ahn'];
type PhoneState = 'open' | 'locked' | 'shut' | 'free' | 'empty';
const PHONE_STATE: Record<PhoneState, { label: string; cls: string }> = {
  open: { label: '열림', cls: 'bg-[#1f7a4d] text-[#d9ffe9]' }, free: { label: '잠금 없음', cls: 'bg-[#1f7a4d] text-[#d9ffe9]' },
  locked: { label: '잠김', cls: 'bg-[#d4b06a] text-[#1d160f]' }, shut: { label: '잠김', cls: 'bg-black/70 text-white/70 ring-1 ring-white/20' },
  empty: { label: '빈 칸', cls: 'bg-black/70 text-white/60 ring-1 ring-white/20' },
};

/** A phone lying in its compartment: the painted picture, or a phone drawn in the owner's colour (the 가정부's is a
 *  closed folder phone). Dark screen, no text. */
function PhoneArt({ who, open }: { who: Phone | null; open?: boolean }) {
  if (who && PHONE_PICS.includes(who)) {
    // eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/
    return <img src={`${MANSION_ART}/ev/phone-${who}.webp`} alt="" draggable={false} className="h-full w-full object-cover" />;
  }
  const color = who ? sayAll(EPISODE2).characters.find((c) => c.id === who)?.color ?? '#6b4a2a' : '#6b4a2a';
  const tilt = who === 'son' ? -9 : who === 'park' ? 3 : who === 'kim' ? 0 : -3;
  return <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
    <defs>
      <linearGradient id="pm-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a301a" /><stop offset="1" stopColor="#1c120a" /></linearGradient>
      <radialGradient id="pm-lamp" cx="0.2" cy="0.1" r="0.9"><stop offset="0" stopColor="#ffd98a" stopOpacity=".28" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
      <linearGradient id="pm-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a3340" /><stop offset=".45" stopColor="#0c0f13" /><stop offset="1" stopColor="#07090b" /></linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#pm-wood)" />
    {[18, 41, 63, 84].map((y) => <path key={y} d={`M0 ${y} C 30 ${y - 3}, 60 ${y + 4}, 100 ${y - 1}`} stroke="#000" strokeOpacity=".18" strokeWidth=".8" fill="none" />)}
    <rect width="100" height="100" fill="url(#pm-lamp)" />
    {!who ? <rect x="31" y="14" width="38" height="72" rx="7" fill="none" stroke="#d4b06a" strokeOpacity=".25" strokeDasharray="3 3" />
      : who === 'ahn' ? <g transform="rotate(-6 50 52)">
        <ellipse cx="51" cy="86" rx="20" ry="4" fill="#000" opacity=".35" />
        <rect x="27" y="62" width="30" height="16" rx="3" fill="#efe6d2" transform="rotate(8 42 70)" />
        <rect x="35" y="20" width="30" height="62" rx="9" fill="#d8c7a4" stroke="#9c8a68" strokeWidth="1" />
        <line x1="35.5" y1="50" x2="64.5" y2="50" stroke="#8d7b5a" strokeWidth="1.4" />
        <rect x="43" y="28" width="14" height="10" rx="2.5" fill="#15181c" />
        <circle cx="50" cy="44" r="1.6" fill="#8d7b5a" />
        <path d="M37 76 q -6 8 -2 16" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <circle cx="35.5" cy="92" r="3.2" fill={color} />
      </g>
      : <g transform={`rotate(${tilt} 50 50)`}>
        <ellipse cx="51" cy="88" rx="22" ry="4" fill="#000" opacity=".35" />
        {who === 'choi' && <rect x="9" y="12" width="22" height="76" rx="5" fill={color} opacity=".85" stroke="#000" strokeOpacity=".3" />}
        <rect x="30" y="11" width="40" height="78" rx="8" fill={color} stroke="#000" strokeOpacity=".35" strokeWidth="1" />
        {who === 'kim' && <rect x="30.8" y="11.8" width="38.4" height="76.4" rx="7.4" fill="none" stroke="#d7dde4" strokeOpacity=".7" strokeWidth=".9" />}
        <rect x="33.5" y="15" width="33" height="70" rx="5" fill="url(#pm-glass)" />
        <path d="M36 20 L52 20 L38 46 Z" fill="#fff" opacity=".07" />
        {open && <rect x="33.5" y="15" width="33" height="70" rx="5" fill="#ffd98a" opacity=".16" />}
        {who === 'son' && <path d="M63 16 l3 0 l0 4 z" fill="#fff" opacity=".35" />}
        {who === 'son' && <path d="M69 70 q 12 6 10 22" stroke="#111" strokeWidth="2.2" fill="none" strokeLinecap="round" />}
      </g>}
  </svg>;
}

/** The opened phone box: a picture tile per compartment, its owner and whether the phone is open. Shown in the locker's
 *  close-up once it is open, and in the 「휴대폰 보관함」 sheet. */
function PhoneBox({ solved, held, cards, onPhone, onLock, onLook, onCard }: { solved: Set<string>; held: (id: string) => boolean; cards: Map<string, Clue>; onPhone: (who: Phone) => void; onLock: (id: LockId) => void; onLook: (id: LockId) => void; onCard: (c: Clue) => void }) {
  const parkReady = (sayAll(LOCK2)['park-phone']?.requires ?? []).every(held);
  // owner 12/12: the first tap on her phone shows the phone and its case (the card with the lock's clue), then the lock
  const parkLooked = solved.has('look-park-case');
  const choiReady = (sayAll(LOCK2)['choi-phone']?.requires ?? []).every(held);
  const kimInHand = held('kim-phone-grab');
  const doors = sayAll(EPISODE2).phonebox;
  const tour = cards.get('tour-2');
  type Tile = { slot: number; who: Phone | null; owner: CharId; name: string; state: PhoneState; sub: string; onTap: (() => void) | null; mark: React.ReactNode };
  const tiles: Tile[] = [
    { slot: 1, who: 'choi', owner: 'choi', name: say('최회장'), state: solved.has('choi-phone') ? 'open' : choiReady ? 'locked' : 'shut',
      sub: solved.has('choi-phone') ? say('눌러서 보기') : choiReady ? say('결합 잠금 · 합을 모두 찾고 결!') : say('카드 아홉 장 잠금 · 아직 풀 수 없다'),
      onTap: solved.has('choi-phone') ? () => onPhone('choi') : choiReady ? () => onLock('choi-phone') : null, mark: doors[0].icon },
    kimInHand
      ? { slot: 2, who: 'kim', owner: 'kim', name: say('김변호사'), state: solved.has('kim-phone') ? 'open' : 'locked', sub: solved.has('kim-phone') ? say('눌러서 보기 · 거실 탁자에서') : say('네 자리 잠금 · 거실 탁자에서 집어 왔다'),
        onTap: () => (solved.has('kim-phone') ? onPhone('kim') : onLock('kim-phone')), mark: doors[1].icon }
      : { slot: 2, who: null, owner: 'kim', name: say('김변호사'), state: 'empty', sub: say('비어 있다'), onTap: null, mark: doors[1].icon },
    { slot: 3, who: 'park', owner: 'park', name: say('박비서'), state: solved.has('park-phone') ? 'open' : parkReady ? 'locked' : 'shut',
      sub: solved.has('park-phone') ? say('눌러서 보기') : parkReady ? (parkLooked ? say('여섯 자리 잠금') : say('눌러서 폰과 케이스 살펴보기')) : say('여섯 자리 잠금 · 아직 단서가 없다'),
      onTap: solved.has('park-phone') ? () => onPhone('park') : parkReady ? () => (parkLooked ? onLock('park-phone') : onLook('look-park-case')) : null, mark: doors[2].icon },
    { slot: 4, who: 'son', owner: 'son', name: say('최도련님'), state: solved.has('son-phone') ? 'open' : 'locked', sub: solved.has('son-phone') ? say('눌러서 보기') : say('패턴 잠금'),
      onTap: () => (solved.has('son-phone') ? onPhone('son') : onLock('son-phone')), mark: <StarPicture path={sayAll(EPISODE2).starPattern} size={16} /> },
    { slot: 5, who: 'ahn', owner: 'ahn', name: say('안가정부'), state: 'free', sub: say('폴더폰 · 눌러서 보기'), onTap: () => onPhone('ahn'), mark: doors[4].icon },
  ];
  return <div className="grid gap-2">
    <div className="grid grid-cols-3 gap-2">
      {tiles.map((t) => <button key={t.slot} type="button" disabled={!t.onTap} onClick={() => t.onTap?.()} aria-label={say('{0}번 칸 · {1} · {2}', t.slot, t.name, sayAll(PHONE_STATE)[t.state].label)}
        className={`ms-press flex min-w-0 flex-col overflow-hidden rounded-2xl text-left ring-1 disabled:cursor-default ${t.state === 'open' || t.state === 'free' ? 'bg-white/[.07] ring-[#8ff0c0]/25' : t.state === 'locked' ? 'bg-white/[.07] ring-[#d4b06a]/45' : 'bg-white/[.03] ring-white/10'}`}>
        <span className={`relative block aspect-square w-full ${t.state === 'shut' || t.state === 'empty' ? 'opacity-70' : ''}`}>
          <PhoneArt who={t.who} open={t.state === 'open' || t.state === 'free'} />
          <span className="absolute left-1.5 top-1.5 inline-flex h-6 items-center gap-1 rounded-full bg-black/65 px-1.5 text-[11px] font-black text-white/85 ring-1 ring-white/15">{t.slot}<span className="grid h-4 place-items-center text-[12px] leading-none">{t.mark}</span></span>
          <span className={`absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-black ${sayAll(PHONE_STATE)[t.state].cls}`}>
            {t.state === 'open' || t.state === 'free' ? <Check size={10} strokeWidth={3} /> : t.state === 'empty' ? null : <Lock size={10} strokeWidth={3} />}{sayAll(PHONE_STATE)[t.state].label}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5 px-2 pt-1.5"><span className="shrink-0 overflow-hidden rounded-full"><Portrait id={t.owner} size={20} /></span><b className="truncate text-[13px]">{t.name}</b></span>
        <span className="line-clamp-2 px-2 pb-2 pt-0.5 text-[10.5px] font-bold leading-[1.35] text-white/55">{t.sub}</span>
      </button>)}
      {/* the 6th door: the guest's own compartment (the 「손님」 card in it) */}
      <button type="button" disabled={!tour} onClick={() => { if (tour) onCard(tour); }} aria-label={say('6번 칸 · 손님 칸')}
        className="ms-press flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white/[.03] text-left ring-1 ring-white/10 disabled:cursor-default">
        <span className="relative grid aspect-square w-full place-items-center" style={{ background: 'linear-gradient(135deg,#4a301a,#1c120a)' }}>
          <span className="text-[34px] opacity-80">{doors[5].icon}</span>
          <span className="absolute left-1.5 top-1.5 inline-flex h-6 items-center rounded-full bg-black/65 px-2 text-[11px] font-black text-white/85 ring-1 ring-white/15">6</span>
        </span>
        <span className="px-2 pt-1.5 text-[13px] font-black">{say('손님 칸')}</span>
        <span className="line-clamp-2 px-2 pb-2 pt-0.5 text-[10.5px] font-bold leading-[1.35] text-white/55">{tour ? tour.title : say('비어 있다')}</span>
      </button>
    </div>
    {!kimInHand && <p className="rounded-xl bg-white/[.04] px-3 py-2 text-[11.5px] font-bold leading-relaxed text-white/55">{say('2번 칸이 비어 있다. 안가정부: “변호사님이 아침에 신고하신다고 꺼내 가셨어요.”')}</p>}
  </div>;
}

function PhoneScreen({ cards, trash = [], onRecover, fresh, onCard, album }: { cards: Clue[]; trash?: { lock: string; label: string; t: string; done: boolean }[]; onRecover?: (lock: string) => void; fresh: string[]; onCard: (c: Clue) => void;
  /** The chairman's shared album: the dinner photo to compare with the hall now (틀린 그림 찾기). */
  album?: { label: string; done: boolean; onOpen: () => void } }) {
  const press = useRef<number | null>(null);
  return <div className="rounded-[26px] bg-[#0f1216] p-3 ring-1 ring-white/10">
    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-black text-white/50"><Smartphone size={12} />09:00</p>
    <div className="grid grid-cols-2 gap-2">{cards.map((c, i) => <ClueTile key={c.id} clue={c} no={i + 1} fresh={fresh.includes(c.id)} onOpen={() => onCard(c)} />)}</div>
    {album && !album.done && <button type="button" onClick={() => { play('tap'); album.onOpen(); }} className="ms-press mt-3 flex w-full items-center justify-between rounded-2xl bg-white/[.06] px-3 py-3 text-left text-[13px] font-black ring-1 ring-white/10">
      <span className="truncate">{album.label}</span><ChevronRight size={16} className="text-white/40" /></button>}
    {trash.length > 0 && <section className="mt-3 rounded-2xl bg-white/[.04] p-2.5 ring-1 ring-white/10">
      <p className="text-[11.5px] font-black text-white/60">{sayX('휴지통 · 30일 보관함 {0}', <span className="font-bold text-white/40">{say('· 길게 눌러 복구')}</span>)}</p>
      <div className="mt-2 grid gap-1.5">{trash.map((x) => <button key={x.lock} type="button" disabled={x.done}
        onPointerDown={() => { press.current = window.setTimeout(() => { press.current = null; buzz(30); onRecover?.(x.lock); }, 550); }}
        onPointerUp={() => { if (press.current) { window.clearTimeout(press.current); press.current = null; } }} onPointerLeave={() => { if (press.current) { window.clearTimeout(press.current); press.current = null; } }}
        onContextMenu={(e) => e.preventDefault()}
        className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2.5 text-left text-[12.5px] font-bold text-white/70 select-none disabled:opacity-45"><span className="truncate">{x.label}</span><span className="ml-2 shrink-0 font-mono text-[11px] text-white/40">{x.done ? say('복구됨') : x.t}</span></button>)}</div>
    </section>}
  </div>;
}

// ── 「회장의 퍼즐 수첩」 ──────────────────────────────────────────────────────────────────────────────────────────────
function Rulebook({ focus, act = 1 }: { focus?: number; act?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (focus) ref.current?.querySelector(`[data-page="${focus}"]`)?.scrollIntoView({ block: 'start' }); }, [focus]);
  return <div ref={ref} className="space-y-2">
    {sayAll(EPISODE2).rulebook.filter((p) => (p.act ?? 1) <= act || p.page === focus).map((p) => (
      <section key={p.page} data-page={p.page} className={`rounded-2xl bg-[#f6eedd] p-3.5 font-serif text-[#33271d] ${focus === p.page ? 'ring-2 ring-[#d4b06a]' : ''}`}>
        <p className="flex items-baseline justify-between"><b className="text-[15px]">{p.title}</b><span className="font-mono text-[11px] font-bold text-[#7a6a54]">{sayX('{0}쪽', p.page)}</span></p>
        <p className="mt-1 text-[13px] font-bold">{p.goal}</p>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[12.5px] leading-6">{p.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        {p.mistake && <p className="mt-1.5 text-[12px] font-bold text-[#8a3a2a]">{sayX('자주 하는 실수 · {0}', p.mistake)}</p>}
        {p.note && <p className="mt-1.5 text-right text-[12px] italic text-[#5a4030]">— {p.note}</p>}
      </section>
    ))}
  </div>;
}

// ── 사건 해설: the whole case, page by page, after every ending (and again from the result) ─────────────────────
function ExplainViewer({ pages, onDone }: { pages: NonNullable<Ending['explain']>; onDone: () => void }) {
  const [i, setI] = useState(0);
  const p = pages[i];
  const next = () => { play('flip'); if (i + 1 < pages.length) setI(i + 1); else onDone(); };
  return <div className="fixed inset-0 z-[94] flex flex-col bg-[#15110d] text-[#f3ece0]">
    <div key={i} className="ms-fade absolute inset-0"><SceneBg bg={p.bg} /></div>
    <div className="relative z-10 flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),14px)]">
      <p className="text-[11px] font-black tracking-[0.3em] text-[#ffd98a]">{sayX('사건 해설 · {0} / {1}', i + 1, pages.length)}</p>
      <button type="button" onClick={onDone} className="ms-press rounded-full bg-black/40 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/20">{say('건너뛰기')}</button>
    </div>
    <button type="button" onClick={next} className="relative z-10 mt-auto w-full p-4 pb-[max(env(safe-area-inset-bottom),18px)] text-left" aria-label={say('다음 쪽')}>
      <div key={i} className="ms-fade-up mx-auto max-w-[560px] rounded-3xl bg-[#1b1510]/92 p-5 ring-1 ring-[#d4b06a]/30">
        <p className="text-[20px] font-black leading-snug">{p.title}</p>
        <div className="mt-2.5 space-y-2">{p.lines.map((l, k) => <p key={k} className={`break-keep text-[14.5px] font-bold leading-7 ${i === pages.length - 1 && k === p.lines.length - 1 ? 'mt-3 text-[13px] text-[#ffd98a]' : 'text-white/85'}`}>{l}</p>)}</div>
        <p className="mt-3 text-right text-[11.5px] font-bold text-white/45">{i + 1 < pages.length ? say('눌러서 다음 쪽') : say('눌러서 마치기')} ▸</p>
      </div>
    </button>
  </div>;
}

// ── The result after the ending: score, time, grade, the ending shelf ────────────────────────────────────────
function ResultView({ result, onReplay, onExit, onExplain }: { result: MsResult; onReplay: () => void; onExit: () => void; onExplain?: () => void }) {
  const g = result.grade;
  // the 퍼즐 저택 icons (pm-*) are granted on the server as the run finishes: the site's "새 아이콘" popup brings them
  // (the ranking keys follow within 5 minutes)
  useEffect(() => { if ((result.icons ?? []).some((i) => i.startsWith('pm-'))) checkNewIcons(1800); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="fixed inset-0 z-[93] flex flex-col items-center overflow-y-auto bg-[#15110d]/95 p-6">
    <div className="ms-zoom-in my-auto w-full max-w-[380px] shrink-0 rounded-3xl bg-[#231a14] p-5 text-center ring-1 ring-white/10">
      <p className="text-[11px] font-black tracking-[0.24em] text-[#d4b06a]">{result.script?.sub}</p>
      <p className="mt-1 text-[24px] font-black">{sayX('「{0}」', result.script?.title)}</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-left">
        <div className="rounded-2xl bg-white/[.06] p-3"><p className="text-[11px] font-black text-white/50">{say('등급')}</p><p className="font-mono text-[22px] font-black text-[#ffd98a]">{g?.grade ?? '-'}</p></div>
        <div className="rounded-2xl bg-white/[.06] p-3"><p className="text-[11px] font-black text-white/50">{say('점수')}</p><p className="font-mono text-[22px] font-black">{result.score}</p></div>
        <div className="rounded-2xl bg-white/[.06] p-3"><p className="text-[11px] font-black text-white/50">{say('기록')}</p><p className="font-mono text-[22px] font-black">{clock(result.time_ms)}</p></div>
      </div>
      {g?.next && g.need.length > 0 && <p className="mt-2 text-[11.5px] font-bold text-white/55">{sayX('{0}등급까지: {1}', g.next, g.need.map((n) => (n === 'bonus' ? say('별 상자 열기') : sayAll(GRADE_NEED)[n])).join(' · '))}</p>}
      {result.collection && <div className="mt-4 text-left"><p className="mb-1.5 text-[11px] font-black tracking-[0.2em] text-white/45">{sayX('엔딩 {0} / {1}', result.collection.seen, result.collection.total)}</p>
        <EndingShelf collection={result.collection} current={result.ending} fresh={result.first_ending} /></div>}
      {onExplain && <button type="button" onClick={onExplain} className="ms-press mt-4 w-full rounded-2xl bg-white/[.08] py-3 text-[13.5px] font-black ring-1 ring-[#d4b06a]/40">{say('사건 해설 다시 보기')}</button>}
      {/* short of TRUE: what the report missed, as a direction; the solution stays shut until TRUE */}
      {!onExplain && result.ending !== 'true' && <div className="mt-4 rounded-2xl bg-white/[.06] p-3.5 text-left ring-1 ring-white/10">
        {result.script?.missed && <><p className="text-[11px] font-black tracking-[0.2em] text-[#ffd98a]">{say('놓친 것')}</p>
          <p className="mt-1 text-[13.5px] font-bold leading-relaxed text-white/85">{result.script.missed}</p></>}
        <p className={`${result.script?.missed ? 'mt-2' : ''} text-[11.5px] font-bold text-white/50`}>{say('사건 해설은 TRUE END를 보면 열려요. 다시 수사해서 진실에 닿아 보세요.')}</p>
      </div>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onExit} className="ms-press flex-1 rounded-2xl bg-white/10 py-3 text-[14px] font-black">{say('나가기')}</button>
        <button type="button" onClick={onReplay} className="ms-press flex-1 rounded-2xl py-3 text-[14px] font-black text-[#1d160f]" style={{ background: GOLD }}>{say('다시 수사하기')}</button>
      </div>
    </div>
    {/* the review ask (stars, a line, share), as on EP.1's result: it opens once by itself for a finished member */}
    <ResultReview ending={result.ending} grade={g?.grade} />
    <PushSlot ending={result.ending} />
  </div>;
}
