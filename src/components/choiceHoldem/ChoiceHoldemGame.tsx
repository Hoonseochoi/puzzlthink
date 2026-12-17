"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, GraduationCap, History, Shuffle, Volume2, VolumeX, X } from 'lucide-react';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import { type ChAction, type ChSeat, type ChState, CH_CATS, chHand, chStep, chView, newChoiceHoldem } from '@/lib/choiceHoldem';
import { CH_PERSONAS, type ChLevel, type ChPersonaId, chAiDecide, isChPersona, personasOf } from '@/lib/choiceHoldemAi';
import { setRoomPlaying } from '@/lib/roomChat';
import LanguageSwitcher from '../LanguageSwitcher';
import GameHeader from '../ui/GameHeader';
import type { PersonaSay } from '../ui/AiPersona';
import { BTN, MODAL, MODAL_BACKDROP, MODAL_CLOSE, PANEL_TITLE, SHELL } from '../ui/gameUi';
import { ChCard, type Mood, PersonaStone } from './ChArt';
import ChoiceHoldemResult, { useChReport } from './ChoiceHoldemResult';
import ChoiceHoldemTable from './ChoiceHoldemTable';
import { ChTutorial, useChTutorial } from './ChoiceHoldemTutorial';
import { CH_ROOT_STYLE, type ChCopy, chCopy } from './copy';
import { personaCopy, talkLine, type Strength, type TalkEvent } from './personas';
import { chSoundOn, playAllIn, playLose, playWin, setChSound } from './sound';
import DockGameAd from '@/components/DockGameAd';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';

const SAVE_KEY = 'puzzlthink_choice_holdem_match';
const ODDS_KEY = 'puzzlthink_choice_holdem_odds';
const AI: ChSeat = 1;
const ME: ChSeat = 0;

type Saved = { s: ChState; persona: ChPersonaId; level: ChLevel; gid: string };

function readLevel(): ChLevel {
  if (typeof window === 'undefined') return 'hard';
  return new URLSearchParams(window.location.search).get('difficulty') === 'normal' ? 'normal' : 'hard';
}
/** A fresh match against `persona`, `first` opening as 선. */
function newMatch(persona: ChPersonaId, first: ChSeat, level: ChLevel): Saved {
  const seed = Math.floor(Math.random() * 2 ** 31);
  return { s: newChoiceHoldem(seed, first), persona, level, gid: `${seed.toString(36)}-${Date.now().toString(36)}` };
}
function loadSaved(level: ChLevel): Saved | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved;
    if (!saved?.s || saved.s.phase === 'over' || saved.level !== level || !isChPersona(saved.persona)) return null;
    return saved;
  } catch { return null; }
}
/** A random pick (the coin toss and the random opponent): outside render. */
const randomIndex = (n: number) => Math.floor(Math.random() * n);
const strengthOf = (eq: number): Strength => (eq > 0.68 ? 'strong' : eq < 0.42 ? 'weak' : 'mid');

/** 초이스 홀덤 against the AI, all in this browser (the match is kept across reloads). */
export default function ChoiceHoldemGame() {
  const locale = useLocale();
  const en = locale === 'en';
  const t = chCopy(locale);
  // 퍼즐의 탑: a floor plays at its own level, starts at once, never resumes or saves a match, and shows no odds or tutorial.
  const tower = useTowerPlay();
  const inTower = !!tower;
  const towerOver = !!tower?.over;
  const [level] = useState<ChLevel>(() => (tower ? (tower.level === 'normal' ? 'normal' : 'hard') : readLevel()));
  const [match, setMatch] = useState<Saved | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [say, setSay] = useState<PersonaSay>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [thinking, setThinking] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [handsOpen, setHandsOpen] = useState(false);
  const [resultClosed, setResultClosed] = useState(false);
  const [oddsOn, setOddsOn] = useState(true);
  const [sound, setSound] = useState(true);
  const tutorial = useChTutorial();
  const tutorialOpen = tutorial.open && !inTower;
  const sayKey = useRef(0);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- read this browser's saved match and settings once */
    // The tower's floor: a fresh match against a random regular of the level, 선 by coin toss (no picker screen).
    setMatch(inTower ? newMatch(randomPersona(level), randomIndex(2) as ChSeat, level) : loadSaved(level));
    setLoaded(true);
    try { setOddsOn(localStorage.getItem(ODDS_KEY) !== '0'); } catch { /* optional */ }
    setSound(chSoundOn());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [level, inTower]);
  useEffect(() => { setRoomPlaying(true); return () => setRoomPlaying(false); }, []);
  useEffect(() => {
    if (!match || inTower) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(match)); } catch { /* optional */ }
  }, [match, inTower]);

  const speak = useCallback((persona: ChPersonaId, event: TalkEvent, strength: Strength) => {
    const line = talkLine(persona, locale, event, strength, Math.random);
    if (line) { sayKey.current += 1; setSay({ text: line, key: sayKey.current }); }
  }, [locale]);

  const start = (persona: ChPersonaId, first: ChSeat) => {
    setMatch(newMatch(persona, first, level));
    setResultClosed(false);
    setMood('idle');
    window.setTimeout(() => speak(persona, 'hello', 'mid'), 500);
  };
  const leave = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* optional */ } setMatch(null); setSay(null); setHandsOpen(false); };

  const s = match?.s ?? null;
  const persona = match?.persona ?? 'sem';

  const apply = useCallback((seat: ChSeat, a: ChAction) => {
    setMatch((m) => {
      if (!m) return m;
      const next = chStep(m.s, seat, a);
      return next ? { ...m, s: next } : m;
    });
  }, []);

  // The AI's turn: think a moment (longer at the split and after a deal, so the cards are seen first), then move.
  useEffect(() => {
    if (!s || s.toAct !== AI || s.phase === 'over' || towerOver) { setThinking(false); return; } // eslint-disable-line react-hooks/set-state-in-effect -- thinking follows the turn
    setThinking(true);
    const fresh = s.events.length <= 1;
    const base = s.phase === 'split' || s.phase === 'choose' ? 1500 : 850;
    const delay = base + (fresh ? 1300 : 0) + Math.random() * 700;
    const id = window.setTimeout(() => {
      const v = chView(s, AI);
      const d = chAiDecide(v, persona);
      const next = chStep(s, AI, d.action) ?? chStep(s, AI, { t: 'call' });
      if (!next) return;
      setThinking(false);
      const st = strengthOf(d.equity);
      const ev = next.events[next.events.length - 1];
      if (d.action.t === 'split') speak(persona, 'split', st);
      else if (d.action.t === 'take') speak(persona, 'take', st);
      else if (ev?.t === 'bet') {
        speak(persona, ev.act === 'allin' ? 'allin' : ev.act, st);
        if (ev.act === 'allin') playAllIn();
        setMood(ev.act === 'fold' ? 'sad' : 'idle');
      } else if (next.phase === 'folded') { speak(persona, 'fold', st); setMood('sad'); }
      setMatch((m) => (m && m.s === s ? { ...m, s: next } : m));
    }, delay);
    return () => window.clearTimeout(id);
  }, [s, persona, speak, towerOver]);

  // The end of a round: the AI reacts, sounds.
  const lastRound = s?.log[s.log.length - 1];
  const lastKey = lastRound ? `${match?.gid}-${lastRound.round}` : '';
  const reacted = useRef('');
  useEffect(() => {
    if (!lastRound || !lastKey || reacted.current === lastKey || !s || (s.phase !== 'showdown' && s.phase !== 'folded' && s.phase !== 'over')) return;
    reacted.current = lastKey;
    const delay = lastRound.end === 'fold' ? 300 : 1900;
    const id = window.setTimeout(() => {
      if (lastRound.end === 'carry') { speak(persona, 'carry', 'mid'); setMood('think'); return; }
      const aiWon = lastRound.winner === AI;
      if (lastRound.end === 'show' || lastRound.folder === ME) speak(persona, aiWon ? 'win' : 'lose', 'mid');
      setMood(aiWon ? 'happy' : 'sad');
      if (aiWon) playLose(); else playWin();
    }, delay);
    return () => window.clearTimeout(id);
  }, [lastKey, lastRound, s, persona, speak]);

  // A human action on my turn.
  const onAction = (a: ChAction) => {
    if (!s || towerOver) return;
    if (a.t === 'next') { apply(ME, a); setMood('idle'); return; }
    if (a.t === 'raise' && a.to === Math.min(s.chips[0] + s.bet[0], s.chips[1] + s.bet[1])) playAllIn();
    apply(ME, a);
  };

  useChReport(match, ME);
  // 퍼즐의 탑: the floor's outcome, once, with both stacks (me/opp chips) for a margin challenge.
  const towerReported = useRef(false);
  useEffect(() => {
    if (!tower || towerReported.current || tower.over || !match || match.s.phase !== 'over') return;
    towerReported.current = true;
    const { s: end } = match;
    tower.report({ result: end.winner === ME ? 'win' : 'loss', me: end.chips[ME], opp: end.chips[AI], detail: { rounds: end.round, persona: match.persona, end: end.endReason, level: match.level } });
  }, [tower, match]);
  const over = s?.phase === 'over';
  const [resultReady, setResultReady] = useState(false);
  useEffect(() => {
    if (!over) { setResultReady(false); return; } // eslint-disable-line react-hooks/set-state-in-effect -- the result waits for the last showdown
    const id = window.setTimeout(() => setResultReady(true), 2600);
    return () => window.clearTimeout(id);
  }, [over]);

  const toggleOdds = () => setOddsOn((on) => { try { localStorage.setItem(ODDS_KEY, on ? '0' : '1'); } catch { /* optional */ } return !on; });
  const toggleSound = () => setSound((on) => { setChSound(!on); return !on; });
  const p = CH_PERSONAS[persona];
  const subtitle = match ? `${en ? p.nameEn : p.name} · ${t.level[match.level]}` : t.level[level];

  return (
    <>
    <div className={SHELL} style={CH_ROOT_STYLE}>
      <GameHeader me={0} ai={match ? (en ? p.nameEn : p.name) : true} backHref="/choice-holdem" backLabel={t.back} title={t.title} titleClass="font-black !text-[15px] !tracking-[0.02em] min-[400px]:!text-lg sm:!text-xl" subtitle={subtitle}>
        <button type="button" onClick={() => setRulesOpen(true)} className={BTN} aria-label={t.rules}><BookOpen size={14} /><span className="hidden sm:inline">{t.rules}</span></button>
        <button type="button" onClick={tutorial.show} className={BTN} aria-label={t.tutorial}><GraduationCap size={14} /><span className="hidden sm:inline">{t.tutorial}</span></button>
        {match && <button type="button" onClick={() => setHandsOpen(true)} className={BTN} aria-label={t.hands}><History size={14} /><span className="hidden sm:inline">{t.hands}</span></button>}
        <button type="button" onClick={toggleSound} className={BTN} aria-label={sound ? 'mute' : 'sound'}>{sound ? <Volume2 size={14} /> : <VolumeX size={14} />}</button>
        <GameUpdates game="choice_holdem" /><BugReport /><LanguageSwitcher compact dark />
      </GameHeader>
      <main className="relative z-10 px-3 py-3 sm:px-5 sm:py-5">
        {loaded && !match && <OpponentPicker level={level} t={t} locale={locale} onStart={start} />}
        {s && <ChoiceHoldemTable s={s} me={ME} persona={persona} t={t} locale={locale} onAction={onAction} say={say} mood={mood} thinking={thinking} oddsOn={oddsOn} onOdds={toggleOdds} noOdds={inTower} hold={rulesOpen || handsOpen || tutorialOpen} />}
        {over && resultReady && resultClosed && (
          <div className={`mx-auto mt-3 grid max-w-[480px] gap-2 ${inTower ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <button type="button" onClick={() => setResultClosed(false)} className={`${BTN} py-3`}>{t.won} / {t.lost}</button>
            {/* A tower floor is played once: no again. */}
            {!inTower && <button type="button" onClick={leave} className="rounded-md bg-(--accent) py-3 text-xs font-black text-(--accent-ink)">{t.again}</button>}
          </div>
        )}
      </main>
      {match && over && resultReady && !resultClosed && (
        <ChoiceHoldemResult match={match} me={ME} t={t} locale={locale} onAgain={inTower ? undefined : () => { leave(); start(randomPersona(match.level), Math.random() < 0.5 ? 0 : 1); }} onOther={inTower ? undefined : leave} onHands={() => setHandsOpen(true)} onClose={() => setResultClosed(true)} />
      )}
      {rulesOpen && <ChoiceHoldemRules t={t} locale={locale} onClose={() => setRulesOpen(false)} />}
      {handsOpen && match && <HandsLog s={match.s} me={ME} persona={match.persona} t={t} locale={locale} onClose={() => setHandsOpen(false)} />}
      {tutorialOpen && <ChTutorial locale={locale} onClose={tutorial.close} />}
    </div>
    <DockGameAd />
    </>
  );
}

/** A random regular of this level (owner 12/02: no choosing the AI, every match draws one). */
const randomPersona = (level: ChLevel) => { const list = personasOf(level); return list[randomIndex(list.length)]; };

/** Before a match: who starts as 선, then start. The opponent is drawn at random from the level's regulars. */
function OpponentPicker({ level, t, locale, onStart }: { level: ChLevel; t: ChCopy; locale: string; onStart: (p: ChPersonaId, first: ChSeat) => void }) {
  const en = locale === 'en';
  const [first, setFirst] = useState<'random' | 'me' | 'ai'>('random');
  const [coin, setCoin] = useState<{ persona: ChPersonaId; first: ChSeat } | null>(null);
  const go = () => {
    const persona = randomPersona(level);
    const f: ChSeat = first === 'me' ? 0 : first === 'ai' ? 1 : (randomIndex(2) as ChSeat);
    setCoin({ persona, first: f }); window.setTimeout(() => onStart(persona, f), 1500);
  };
  return (
    <div className="mx-auto max-w-[480px]">
      <p className={PANEL_TITLE}>{t.level[level]}</p>
      <div className="mt-2 flex items-center gap-3 rounded-[14px] border border-white/10 bg-white/[0.03] p-3">
        <Shuffle size={18} className="shrink-0 text-(--accent)" />
        <span className="break-keep text-[12.5px] font-bold leading-snug text-white/70">{t.randomOpponent}</span>
      </div>
      <p className={`${PANEL_TITLE} mt-4`}>{t.firstPick}</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {([['random', t.firstRandom], ['me', t.firstMe], ['ai', t.firstAi]] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setFirst(k)} className={`h-10 rounded-md text-xs font-black ${first === k ? 'bg-(--accent) text-(--accent-ink)' : 'border border-white/10 bg-white/[0.03] text-white/60'}`}>{label}</button>
        ))}
      </div>
      <div className="mt-4 space-y-1.5 rounded-[14px] border border-white/10 bg-black/30 p-3 text-[12px] leading-relaxed text-white/60">
        {t.story.map((line) => <p key={line} className="break-keep">{line}</p>)}
      </div>
      <button type="button" onClick={go} disabled={!!coin} className="mt-4 h-14 w-full rounded-[14px] bg-(--accent) text-base font-black text-(--accent-ink) shadow-[0_0_22px_var(--accent-glow)] disabled:opacity-60">{t.start}</button>
      <AnimatePresence>
        {coin && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[80] grid place-items-center bg-black/70">
            <div className="text-center">
              <motion.div initial={{ rotateY: 0 }} animate={{ rotateY: 1080 }} transition={{ duration: 1.1, ease: 'easeOut' }} className="mx-auto w-fit"><PersonaStone id={coin.persona} size={96} mood="happy" /></motion.div>
              <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-4 text-lg font-black text-white">{t.coin(coin.first === 0 ? t.you : en ? CH_PERSONAS[coin.persona].nameEn : CH_PERSONAS[coin.persona].name)}</motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Hand ladder with a small example each. */
export function HandLadder({ t }: { t: ChCopy }) {
  const examples: Record<string, number[]> = { four: [4, 4, 4, 4, 1], full: [5, 5, 5, 2, 2], straight: [1, 2, 3, 4, 5], triple: [3, 3, 3, 5, 1], twoPair: [5, 5, 2, 2, 4], pair: [4, 4, 1, 3, 5] };
  return (
    <ol className="mt-2 space-y-1.5">
      {CH_CATS.map((cat, i) => (
        <li key={cat} className="flex items-center gap-2 rounded-[10px] border border-white/10 bg-white/[0.03] px-2 py-1.5">
          <span className="w-4 font-mono text-[11px] font-black text-(--accent)">{i + 1}</span>
          <span className="w-[72px] shrink-0 text-[12px] font-black text-white">{t.cat[cat]}</span>
          <span className="flex gap-0.5">{examples[cat].map((v, k) => <ChCard key={k} v={v} size="xs" />)}</span>
        </li>
      ))}
    </ol>
  );
}

/** The rules sheet: story, flow, hands with examples, ties, the split, site choices, the regulars. */
export function ChoiceHoldemRules({ t, locale, onClose }: { t: ChCopy; locale: string; onClose: () => void }) {
  const en = locale === 'en';
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${MODAL} max-h-[88vh] max-w-md overflow-y-auto text-left text-white`} onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className={PANEL_TITLE}>{t.rules}</p>
        <div className="mt-3 space-y-1.5 text-[12px] italic leading-relaxed text-white/55">{t.story.map((l) => <p key={l} className="break-keep">{l}</p>)}</div>
        <ol className="mt-4 space-y-2.5 text-[13px] leading-relaxed text-white/75">{t.quick.map((line, i) => <li key={i} className="flex gap-3"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{line}</span></li>)}</ol>
        <p className={`${PANEL_TITLE} mt-5`}>{t.ladderTitle}</p>
        <HandLadder t={t} />
        <p className="mt-1.5 break-keep text-[11px] text-white/45">{t.ladderNote}</p>
        <p className={`${PANEL_TITLE} mt-5`}>{t.tieTitle}</p>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-white/65">{t.ties.map((l) => <li key={l} className="break-keep">· {l}</li>)}</ul>
        <p className={`${PANEL_TITLE} mt-5`}>{t.cutTitle}</p>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-white/65">{t.cut.map((l) => <li key={l} className="break-keep">· {l}</li>)}</ul>
        <p className={`${PANEL_TITLE} mt-5`}>{t.siteTitle}</p>
        <ul className="mt-2 space-y-1.5 text-[12px] leading-relaxed text-white/55">{t.site.map((l) => <li key={l} className="break-keep">· {l}</li>)}</ul>
        <p className={`${PANEL_TITLE} mt-5`}>{t.personasTitle}</p>
        <ul className="mt-2 grid grid-cols-1 gap-1">
          {(Object.keys(CH_PERSONAS) as ChPersonaId[]).map((id) => (
            <li key={id} className="flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[11px]">
              <PersonaStone id={id} size={24} />
              <b className="w-12 shrink-0" style={{ color: CH_PERSONAS[id].color }}>{en ? CH_PERSONAS[id].nameEn : CH_PERSONAS[id].name}</b>
              <span className="shrink-0 text-white/45">{t.level[CH_PERSONAS[id].level]}</span>
              <span className="truncate text-white/55">{personaCopy(id, locale).blurb}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-white/40">{t.personaNote}</p>
      </div>
    </div>
  );
}

/** 패보기: every finished round — shared cards, both hands where they were shown, the split and the result. */
function HandsLog({ s, me, persona, t, locale, onClose }: { s: ChState; me: ChSeat; persona: ChPersonaId; t: ChCopy; locale: string; onClose: () => void }) {
  const en = locale === 'en';
  const name = en ? CH_PERSONAS[persona].nameEn : CH_PERSONAS[persona].name;
  const rounds = useMemo(() => [...chView(s, me).log].reverse(), [s, me]);
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${MODAL} max-h-[88vh] max-w-md overflow-y-auto text-left text-white`} onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
        <p className={PANEL_TITLE}>{t.handsTitle}</p>
        {!rounds.length && <p className="mt-4 text-sm text-white/50">{t.handsEmpty}</p>}
        <ul className="mt-3 space-y-2">
          {rounds.map((r) => {
            const opp = me === 0 ? 1 : 0;
            const shown = r.end !== 'fold';
            const mine = chHand(r.priv[me].length === 2 ? r.priv[me] : [...r.priv[me], r.priv[me][0]], r.shared);
            const won = r.winner === me;
            // What I put in this round (ante + bets); a won pot nets the rest, a carried one nets nothing yet.
            const put = r.ante + r.events.reduce((x, e) => x + (e.t === 'bet' && e.seat === me ? e.amount : 0), 0);
            const net = r.end === 'carry' ? 0 : won ? r.pot - put : -put;
            const taker = r.first === me ? name : t.you;
            return (
              <li key={r.round} className="rounded-[12px] border border-white/10 bg-white/[0.03] p-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-white/60">{t.round(r.round)} · {t.first} {r.first === me ? t.you : name}</span>
                  <span className={r.end === 'carry' ? 'text-[#ffd36b]' : won ? 'text-(--accent)' : 'text-[#ff8a96]'}>{r.end === 'carry' ? `${t.oddsTie} ${r.pot}` : `${net >= 0 ? '+' : '−'}${Math.abs(net)}`}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="flex gap-0.5">{r.shared.map((v, i) => <ChCard key={i} v={v} size="xs" />)}</span>
                  <span className="text-[10px] text-white/35">|</span>
                  <span className="flex items-center gap-0.5"><span className="mr-0.5 text-[10px] text-white/45">{t.you}</span>{r.priv[me].map((v, i) => <ChCard key={i} v={v} size="xs" />)}</span>
                  <span className="flex items-center gap-0.5"><span className="mr-0.5 text-[10px] text-white/45">{name}</span>{shown ? r.priv[opp].map((v, i) => <ChCard key={i} v={v} size="xs" />) : <span className="text-[10px] text-white/35">{t.hidden}</span>}</span>
                </div>
                <p className="mt-1 text-[10.5px] text-white/45">
                  {r.split ? `${t.faceUp} ${r.split.up} · ${t.faceDown} ${r.split.down || '?'} — ${r.took === 'up' ? t.tookUp(taker, r.split.up) : t.tookDown(taker)}` : t.noShow}
                  {shown && r.hands ? ` · ${t.handName(r.hands[me].cat, r.hands[me].nums)} vs ${t.handName(r.hands[opp].cat, r.hands[opp].nums)}` : r.priv[me].length === 2 ? ` · ${t.handName(mine.cat, mine.nums)}` : ''}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
