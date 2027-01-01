"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import RoomAgain from '@/components/RoomAgain';
import { Check, Copy, Crown, EyeOff, GraduationCap, Loader2, Lock, Megaphone, RotateCcw, Share2, ShieldCheck, SkipForward, Swords, Timer, Trophy, Users, WifiOff, X, Zap } from 'lucide-react';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import PlayAreaAd from '@/components/PlayAreaAd';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import RoomAlerts from '@/components/RoomAlerts';
import Shards from '@/components/WallGoShards';
import GameHeader from '@/components/ui/GameHeader';
import { roomPlayers } from '@/components/ui/PlayerStrip';
import InviteCode from '@/components/ui/InviteCode';
import { BTN, BTN_ACCENT, CHIP, HEADING, INPUT, KICKER, MAIN, PANEL, PANEL_TITLE, SHELL, STAGE, playerRow, seg } from '@/components/ui/gameUi';
import { type MsnRoomHook, useMysterySignRoom } from '@/hooks/useMysterySignRoom';
import { usePresenceAlerts } from '@/hooks/usePresenceAlerts';
import { Link } from '@/i18n/routing';
import { MSN_MAX_HINTS, isProblemNumber, msnMatchAnswers, msnMatchCheck, msnMatchChecks, msnMatchClose, msnMatchHint, msnMatchNew, validAnswer, validNumber } from '@/lib/mysterySign';
import {
  MSN_BUZZ_OPTIONS, MSN_ITEMS, MSN_MAX_PLAYERS, MSN_MIN_PLAYERS, MSN_ROUND_OPTIONS, type MsnItem, type MsnRoom, type MsnRoomHint,
  canBuzz, isCaller, msnRanking, pairOf, problemOf, stepRequests,
} from '@/lib/mysterySignRoom';
import { reportGame } from '@/lib/stats';
import type { MarkMood } from './MysterySignMark';
import MsnPracticeTutorial from './MsnPracticeTutorial';
import { HintList, type HintRow, LevelPips, NumberPad, ProblemCard, Sparks, Stamp, useDigitKeys } from './MsnParts';
import { MSN_ACCENT, MSN_ROOT_STYLE, type MsnCopy, msnCopy } from './copy';

const ITEM_ICON: Record<MsnItem, typeof Zap> = { double: Zap, secret: EyeOff, safe: ShieldCheck };
const vibrate = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* optional */ } };

export default function MysterySignRoomView({ code }: { code: string }) {
  const c = msnCopy(useLocale());
  const [defaultName] = useState(() => `${c.guest} ${Math.floor(1000 + Math.random() * 9000)}`);
  const room = useMysterySignRoom(code, defaultName);
  return <RoomScreen code={code} room={room} c={c} />;
}

function RoomScreen({ code, room, c }: { code: string; room: MsnRoomHook; c: MsnCopy }) {
  const locale = useLocale();
  const { status, peers, hostOnline, me, mySeat, dispatch, rename } = room;
  const state = room.state as MsnRoom | null;
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [waitedLong, setWaitedLong] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [typed, setTyped] = useState('');
  const [sent, setSent] = useState<{ key: string; text: string; ok: boolean | null } | null>(null);
  // Numbers this browser picked, by round·step: guests do not get picks back, and SECRET hides them in the hints.
  const [myPicks, setMyPicks] = useState<Record<string, number>>({});
  const [tutorial, setTutorial] = useState(false);
  const alerts = usePresenceAlerts(peers, me?.id, status === 'online');

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 250);
    const slow = window.setTimeout(() => setWaitedLong(true), 6000);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the share link needs window.location
    setShareUrl(`${window.location.origin}/${locale}/mystery-sign/room/${code}`);
    return () => { window.clearInterval(tick); window.clearTimeout(slow); };
  }, [code, locale]);

  const phase = state?.phase;
  const isHost = !!me?.isHost;
  const stepKey = state ? `${state.sid}-${state.index}-${state.step}` : '';
  const answerKey = state ? `${state.sid}-${state.index}-${state.hints.length}-${state.buzzer}` : '';
  useEffect(() => { setTyped(''); }, [stepKey, phase]); // eslint-disable-line react-hooks/set-state-in-effect -- a new step or phase clears the keypad

  // ---- host relay: the server works out hints, confirms answers, closes rounds, gives the answers at the end
  const busyRef = useRef('');
  const [again, setAgain] = useState(0); // asks the server once more after a hint did not come
  useEffect(() => {
    if (!isHost || !state || (!state.match && phase !== 'deal')) return;
    const key = `${phase}-${stepKey}-${state.buzzer}-${state.hints.length}`;
    if (busyRef.current === key) return;
    if (phase === 'deal') {
      busyRef.current = key;
      (async () => {
        const res = await msnMatchNew(state.rounds, state.players.length);
        if (res.data?.match && res.data.problems) dispatch({ t: 'dealt', match: res.data.match, problems: res.data.problems });
        else dispatch({ t: 'abort', reason: res.data?.error === 'not_ready' ? 'not_ready' : 'offline' });
      })();
    } else if (phase === 'fetch') {
      busyRef.current = key;
      (async () => {
        const list: { x: number; y: number; c: string; by: [number, number] }[] = [];
        let at = 0;
        let over = false; // the server gives no more hints for this round
        for (const req of stepRequests(state)) {
          const res = await Promise.race([msnMatchHint(state.match, state.index, req.x, req.y), new Promise<null>((r) => window.setTimeout(() => r(null), 8000))]);
          if (res?.data?.c !== undefined) { list.push({ x: req.x, y: req.y, c: res.data.c, by: req.by }); at = res.data.n ?? at; }
          else if (res?.data?.error && ['closed', 'full', 'round', 'missing'].includes(res.data.error)) { over = true; break; }
        }
        if (list.length) { dispatch({ t: 'hints', list, at }); return; }
        if (over) {
          const { data } = await msnMatchChecks(state.match, state.index);
          if (data) { dispatch({ t: 'settle', seat: data.find((k) => k.ok)?.seat ?? null }); return; }
        }
        window.setTimeout(() => { if (busyRef.current === key) { busyRef.current = ''; setAgain((n) => n + 1); } }, 1500);
      })();
    } else if (phase === 'judge' && state.buzzer !== null) {
      busyRef.current = key;
      const seat = state.buzzer;
      (async () => {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const res = await msnMatchChecks(state.match, state.index);
          const mine = (res.data ?? []).find((k) => k.seat === seat && k.at === (state.at || state.hints.length));
          if (mine) { dispatch({ t: 'verdict', ok: !!mine.ok }); return; }
          await new Promise((r) => window.setTimeout(r, 900));
        }
        dispatch({ t: 'verdict', ok: false });
      })();
    } else if (phase === 'reveal' && state.solvedBy === null) {
      busyRef.current = key;
      void msnMatchClose(state.match, state.index);
    } else if (phase === 'finished' && !state.answers.length) {
      busyRef.current = key;
      (async () => {
        for (let r = 0; r < state.rounds; r += 1) await msnMatchClose(state.match, r);
        const res = await msnMatchAnswers(state.match);
        if (res.data) dispatch({ t: 'answers', list: res.data });
      })();
    }
  }, [isHost, state, phase, stepKey, dispatch, again]);

  // Record each finished game once per player.
  useEffect(() => {
    if (!state || state.phase !== 'finished' || mySeat === null || !state.players.includes(mySeat)) return;
    const ranking = msnRanking(state);
    const top = state.scores[ranking[0]];
    const tied = ranking.filter((s) => state.scores[s] === top).length;
    const result = state.scores[mySeat] !== top ? 'loss' : tied === 1 ? 'win' : 'draw';
    reportGame(`mystery_sign-friend-${state.sid}`, 'mystery_sign', 'friend', result,
      { rank: ranking.indexOf(mySeat) + 1, players: state.players.length, score: state.scores[mySeat], rounds: state.log.length });
  }, [state, mySeat]);

  // A buzz, a right or a wrong answer: a short buzz on phones.
  const flashAt = state?.flash?.at ?? 0;
  useEffect(() => { if (flashAt) vibrate(state?.flash?.t === 'right' ? [40, 40, 90] : 160); }, [flashAt]); // eslint-disable-line react-hooks/exhaustive-deps
  const buzzerSeat = state?.buzzer ?? null;
  useEffect(() => { if (buzzerSeat !== null) vibrate(60); }, [buzzerSeat]);

  const startGame = () => { if (state && isHost) dispatch({ t: 'start' }); };
  const starting = phase === 'deal';
  const startError = state?.notice === 'not_ready' ? c.notReady : state?.notice === 'offline' ? c.offline : null;

  const pair = state ? pairOf(state, mySeat) : null;
  const picking = !!state && phase === 'pick' && isCaller(state, mySeat) && state.picks[mySeat!] === null;
  const answering = !!state && phase === 'answer' && state.buzzer === mySeat;
  const typing = picking || answering;
  const onDigit = useCallback((d: string) => setTyped((t) => (picking ? (t === '' && d === '0' ? t : (t + d).slice(0, 6)) : (t === '0' ? d : t + d).slice(0, 12))), [picking]);
  const onBack = useCallback(() => setTyped((t) => t.slice(0, -1)), []);
  const submitPick = useCallback(() => {
    if (!state || !picking || !validNumber(typed)) return;
    const p = problemOf(state);
    if (p && isProblemNumber(p, Number(typed))) return;
    setMyPicks((m) => ({ ...m, [`${state.sid}-${state.index}-${state.step}`]: Number(typed) }));
    dispatch({ t: 'pick', n: Number(typed) });
    setTyped('');
  }, [state, picking, typed, dispatch]);
  const submitAnswer = useCallback(async () => {
    if (!state || !answering || !validAnswer(typed) || mySeat === null || sent?.key === answerKey) return;
    const text = typed;
    setSent({ key: answerKey, text, ok: null });
    const res = await msnMatchCheck(state.match, state.index, mySeat, text);
    setSent({ key: answerKey, text, ok: res.data?.ok ?? false });
    dispatch({ t: 'answered' });
  }, [state, answering, typed, mySeat, sent, answerKey, dispatch]);
  useDigitKeys(typing, onDigit, onBack, picking ? submitPick : submitAnswer);

  const copyLink = async () => { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } };
  const shareLink = async () => { if (navigator.share) { try { await navigator.share({ title: c.title, text: c.roomShareText, url: shareUrl }); return; } catch { /* cancelled */ } } copyLink(); };

  const notice = status === 'unconfigured' ? c.unconfigured : status === 'error' ? c.connectionError : !state && waitedLong ? c.roomNotFound : state && !isHost && !hostOnline ? c.hostOffline : null;
  const name = (seat: number | null) => (seat === null ? '' : state?.seats[seat]?.name ?? c.emptySeat);
  const seated = state ? state.seats.filter(Boolean).length : 0;
  const inGame = !!state && mySeat !== null && state.players.includes(mySeat);
  const left = state ? Math.max(0, state.phaseEnd - now) : 0;
  const problem = state ? problemOf(state) : null;
  const givenNum = picking && !!problem && validNumber(typed) && isProblemNumber(problem, Number(typed));
  const ranking = state ? msnRanking(state) : [];

  /** A room hint as a row: my own numbers glow (and come back from memory where SECRET hid them). */
  const toRow = useCallback((h: MsnRoomHint, round: number, i: number, sid: string): HintRow => {
    const mine = mySeat === null ? null : h.by[0] === mySeat ? 'x' : h.by[1] === mySeat ? 'y' : null;
    const own = myPicks[`${sid}-${round}-${h.step}`];
    const x = h.x ?? (mine === 'x' && own !== undefined ? own : null);
    const y = h.y ?? (mine === 'y' && own !== undefined ? own : null);
    return {
      key: `${round}-${i}`, x, y, c: h.c, mine,
      tag: <span className="block max-w-[74px] truncate text-right font-sans text-[9px] font-bold text-white/35">{name(h.by[0])}·{name(h.by[1])}</span>,
    };
  }, [mySeat, myPicks, state?.seats]); // eslint-disable-line react-hooks/exhaustive-deps -- name() reads the seats
  const rows = useMemo(() => (state ? state.hints.map((h, i) => toRow(h, state.index, i, state.sid)).reverse() : []), [state, toRow]);
  const flash = state?.flash && now - state.flash.at < 1800 ? state.flash : null;
  const mood: MarkMood = flash?.t === 'right' ? 'right' : flash?.t === 'wrong' ? 'wrong' : phase === 'buzz' ? 'zap' : 'idle';
  const timerTone = left < 6000 ? 'bg-[#ff5a6e]/20 text-[#ff9baa]' : 'bg-white/10 text-white/80';
  const timed = phase === 'items' || phase === 'pick' || phase === 'buzz' || phase === 'answer';

  return (
    <div className={SHELL} style={MSN_ROOT_STYLE}>
      <Shards tint="#2a1430" />
      <RoomAlerts alerts={alerts} accent={MSN_ACCENT} joinText={c.joined} leaveText={c.left} />
      <GameHeader players={roomPlayers(state)} me={mySeat} backHref="/mystery-sign" backLabel={c.back} title={c.title} titleClass="font-black" subtitle={`ONLINE · ${seated}/${MSN_MAX_PLAYERS} · ${code.toUpperCase()}`}>
        <GameUpdates game="mystery_sign" /><BugReport /><LanguageSwitcher compact dark />
        <button type="button" onClick={() => setTutorial(true)} className={BTN} aria-label={c.tutorial}><GraduationCap size={14} /><span className="hidden sm:inline">{c.tutorial}</span></button>
      </GameHeader>
      {tutorial && <MsnPracticeTutorial onClose={() => setTutorial(false)} />}
      {notice && <div className="relative z-10 mx-auto mt-4 flex max-w-[1180px] items-center gap-2 px-4 text-xs text-[#ffc2b5]"><WifiOff size={14} />{notice}</div>}

      {!state ? (
        <main className="relative z-10 flex min-h-[60vh] items-center justify-center px-4">
          {!notice ? <p className="flex items-center gap-2 text-sm text-white/50"><Loader2 size={16} className="animate-spin" />{c.connecting}</p> : <Link href="/mystery-sign" className={`px-4 py-2.5 text-sm ${BTN_ACCENT}`}>{c.backToGame}</Link>}
        </main>
      ) : (
        <main className={MAIN}>
          <section className={STAGE}>
            {(phase === 'lobby' || phase === 'deal') && (
              <div className="mx-auto max-w-[480px] space-y-4 py-2">
                <div><p className={KICKER}>LOBBY</p><h1 className={`mt-1 ${HEADING}`}>{c.lobbyTitle}</h1></div>
                <div className={PANEL}>
                  <p className={PANEL_TITLE}>{c.inviteTitle}</p>
                  <p className="mt-2 text-sm text-white/55">{c.inviteDesc}</p>
                  <InviteCode code={code} host={me?.name} url={shareUrl} />
                  <div className="mt-4 flex items-center gap-2 rounded-md border border-white/10 bg-[#0b0b0e] p-2">
                    <span className="min-w-0 flex-1 truncate px-2 font-mono text-xs text-white/70">{shareUrl}</span>
                    <button onClick={copyLink} className={`shrink-0 ${BTN}`}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? c.copied : c.copy}</button>
                    <button onClick={shareLink} className={`shrink-0 ${BTN_ACCENT}`}><Share2 size={14} />{c.shareRoom}</button>
                  </div>
                </div>
                <div className={PANEL}>
                  <p className={PANEL_TITLE}>{c.roundCount}</p>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">{MSN_ROUND_OPTIONS.map((n) => <button key={n} disabled={!isHost} onClick={() => dispatch({ t: 'config', rounds: n })} className={`py-2 ${seg(state.rounds === n)} disabled:cursor-default`}>{c.rounds(n)}</button>)}</div>
                  <p className={`${PANEL_TITLE} mt-4`}>{c.buzzTime}</p>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">{MSN_BUZZ_OPTIONS.map((s) => <button key={s} disabled={!isHost} onClick={() => dispatch({ t: 'config', buzzSec: s })} className={`py-2 ${seg(state.buzzSec === s)} disabled:cursor-default`}>{c.seconds(s)}</button>)}</div>
                  {!isHost && <p className="mt-2 text-[11px] text-white/40">{c.hostSets}</p>}
                </div>
                <form onSubmit={(e) => { e.preventDefault(); rename(nameDraft); setNameDraft(''); }} className="flex items-center gap-2">
                  <input value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} maxLength={16} placeholder={me?.name ?? ''} aria-label={c.nickname} className={INPUT} />
                  <button type="submit" className={`shrink-0 px-4 py-2.5 ${BTN}`}>{c.rename}</button>
                </form>
                {startError && <p className="rounded-md bg-[#ff5a6e]/10 px-3 py-2 text-xs font-bold text-[#ffb0ba]">{startError}</p>}
                {isHost ? (
                  <button onClick={startGame} disabled={seated < MSN_MIN_PLAYERS || starting} className={`flex w-full items-center justify-center gap-2 rounded-md py-3.5 text-sm font-extrabold ${seated >= MSN_MIN_PLAYERS ? 'bg-(--accent) text-(--accent-ink) hover:brightness-110' : 'cursor-not-allowed border border-dashed border-white/20 text-white/40'}`}>
                    {starting ? <Loader2 size={16} className="animate-spin" /> : seated >= MSN_MIN_PLAYERS ? <Swords size={16} /> : <Lock size={15} />}{starting ? c.starting : seated >= MSN_MIN_PLAYERS ? c.start(seated) : c.needPlayers}
                  </button>
                ) : <p className="text-center text-sm text-white/50">{mySeat === null ? c.roomFull : c.waitingHost}</p>}
              </div>
            )}

            {phase !== 'lobby' && phase !== 'finished' && problem && (
              <div className="mx-auto max-w-[460px]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><p className={KICKER}>{c.roundKicker(state.index + 1, state.rounds)}</p><LevelPips level={problem.level} label={c.levels[problem.level]} /></div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-white/[.06] px-2 py-1 font-mono text-[11px] font-black text-white/60">{c.hintCount(state.hints.length, MSN_MAX_HINTS)}</span>
                    {timed && <span className={`flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-black ${timerTone}`}><Timer size={12} />{Math.ceil(left / 1000)}</span>}
                  </div>
                </div>
                <div className="relative">
                  <ProblemCard a={problem.a} b={problem.b} mood={mood} moodKey={`${state.index}-${state.hints.length}-${flash?.at ?? 0}`} shake={flash?.t === 'wrong'} />
                  {flash?.t === 'right' && <><Sparks /><Stamp tone="right">{c.rightBy(name(flash.seat))}</Stamp></>}
                  {flash?.t === 'wrong' && <Stamp tone="wrong">{c.wrongBy(name(flash.seat))}{flash.delta ? ` ${flash.delta}` : ''}</Stamp>}
                </div>
                {phase === 'answer' && state.buzzer !== null && state.buzzer !== mySeat && (
                  <div className="msn-anim mt-2 animate-[msn-banner_1.8s_ease-out_both] rounded-[12px] border border-[#ff5a6e]/60 bg-[#ff5a6e]/15 py-2 text-center text-base font-black text-[#ffb0ba] shadow-[0_0_24px_rgba(255,90,110,.35)]"><Megaphone size={16} className="mr-1.5 inline" />{c.buzzed(name(state.buzzer))}</div>
                )}

                <div className={`mt-2 overflow-y-auto pr-0.5 ${typing ? 'max-h-[17svh]' : 'max-h-[26svh]'} sm:max-h-[30svh]`}>
                  <HintList rows={rows} empty={c.noHints} freshKey={phase === 'buzz' ? rows[0]?.key : undefined} hiddenLabel={c.hidden} />
                </div>

                {/* the action dock */}
                <div className="mt-2 rounded-[14px] border border-white/10 bg-black/40 p-2">
                  {!inGame && <p className="py-4 text-center text-sm text-white/50">{c.spectating}</p>}

                  {inGame && phase === 'items' && mySeat !== null && (
                    <div>
                      <p className="text-sm font-black">{c.itemsTitle}</p>
                      <p className="mt-0.5 text-[11px] text-white/45">{c.itemsDesc}</p>
                      <div className="mt-2 grid gap-1.5">
                        {MSN_ITEMS.map((k) => {
                          const used = state.used[mySeat][k];
                          const on = state.on[mySeat][k];
                          const ready = state.ready.includes(mySeat);
                          const Icon = ITEM_ICON[k];
                          return (
                            <button key={k} type="button" disabled={used || ready} onClick={() => dispatch({ t: 'item', item: k, on: !on })}
                              className={`flex items-center gap-2.5 rounded-[10px] border px-3 py-2.5 text-left transition active:scale-[.98] disabled:opacity-35 ${on ? 'border-(--accent) bg-(--accent)/15 shadow-[0_0_16px_var(--accent-glow)]' : 'border-white/12 bg-white/[.04]'}`}>
                              <Icon size={18} className={on ? 'text-(--accent)' : 'text-white/60'} />
                              <span className="min-w-0 flex-1"><span className="block text-sm font-black">{c.itemNames[k]}</span><span className="block text-[11px] text-white/50">{used ? c.itemUsed : c.itemDescs[k]}</span></span>
                              <span className={`flex h-5 w-5 items-center justify-center rounded-md border ${on ? 'border-(--accent) bg-(--accent) text-(--accent-ink)' : 'border-white/25'}`}>{on && <Check size={13} />}</span>
                            </button>
                          );
                        })}
                      </div>
                      {state.ready.includes(mySeat)
                        ? <p className="mt-2 text-center text-xs font-bold text-white/50">{c.readyWait}</p>
                        : <button type="button" onClick={() => dispatch({ t: 'ready' })} className={`${BTN_ACCENT} mt-2 w-full py-3 text-sm`}><Check size={15} />{c.ready}</button>}
                    </div>
                  )}

                  {inGame && phase === 'pick' && (
                    picking && pair ? (
                      <div>
                        <p className="mb-1 text-center text-[11px] font-bold text-white/55">{pair.front ? c.pickFront(name(pair.partner)) : c.pickBack(name(pair.partner))}</p>
                        <div className="mb-2 flex h-12 items-center justify-center gap-2 rounded-md border border-(--accent)/40 bg-black/50 font-mono text-2xl font-black">
                          {pair.front ? <><span className={typed ? 'text-(--accent)' : 'text-white/25'}>{typed || '?'}</span><span className="text-white/30">✦</span><span className="text-base text-white/35">{name(pair.partner)}</span></>
                            : <><span className="text-base text-white/35">{name(pair.partner)}</span><span className="text-white/30">✦</span><span className={typed ? 'text-(--accent)' : 'text-white/25'}>{typed || '?'}</span></>}
                        </div>
                        {givenNum && <p className="mb-1.5 break-keep text-center text-[11px] font-bold text-[#ffb0ba]">{c.givenNumber}</p>}
                        <NumberPad onDigit={onDigit} onBack={onBack} onEnter={submitPick} canEnter={validNumber(typed) && !givenNum} enterLabel={c.call} />
                      </div>
                    ) : (
                      <div className="py-3 text-center">
                        {isCaller(state, mySeat) && <p className="mb-1 text-sm font-black text-(--accent)"><Check size={14} className="mr-1 inline" />{c.picked}{myPicks[stepKey] !== undefined ? ` · ${myPicks[stepKey]}` : ''}</p>}
                        <p className="text-xs text-white/50">{c.pickWait(state.callers.flat().filter((s) => state.picks[s] === null).map((s) => name(s)).join(', ') || '…')}</p>
                        <div className="mt-2 flex flex-wrap justify-center gap-1.5">{state.callers.map(([f, b], i) => (
                          <span key={i} className={CHIP}>{name(f)}{state.picks[f] !== null && <Check size={11} className="text-[#5dffa8]" />} ✦ {name(b)}{state.picks[b] !== null && <Check size={11} className="text-[#5dffa8]" />}</span>
                        ))}</div>
                      </div>
                    )
                  )}

                  {inGame && phase === 'fetch' && <p className="flex items-center justify-center gap-2 py-5 text-sm text-white/55"><Loader2 size={15} className="animate-spin" />{c.fetching}</p>}

                  {inGame && phase === 'buzz' && mySeat !== null && (
                    <div className="flex flex-col items-center py-1">
                      {canBuzz(state, mySeat) && !state.passed.includes(mySeat) ? (
                        <>
                          <button type="button" onClick={() => dispatch({ t: 'buzz' })}
                            className="msn-anim flex h-[118px] w-[118px] flex-col items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff9aa8,#e0263f_58%,#8a0f22)] text-xl font-black tracking-widest text-white transition active:translate-y-[6px] active:shadow-[0_3px_0_#6d0f1f] animate-[msn-buzz-pulse_1.6s_ease-in-out_infinite]">
                            <Megaphone size={30} />{c.buzzer}
                          </button>
                          <p className="mt-3 text-[11px] text-white/45">{c.buzzHint}</p>
                          <button type="button" onClick={() => dispatch({ t: 'pass' })} className={`${BTN} mt-2 w-full py-2.5`}><SkipForward size={14} />{c.pass}</button>
                        </>
                      ) : <p className="py-5 text-center text-sm text-white/50">{state.out.includes(mySeat) ? c.outThisHint : c.passed}</p>}
                    </div>
                  )}

                  {inGame && phase === 'answer' && (answering ? (
                    <div>
                      <p className="mb-1 text-center text-sm font-black text-[#62f3ff]">{c.answerNow}</p>
                      <div className="mb-2 flex h-12 items-center justify-center rounded-md border border-[#62f3ff]/40 bg-black/50 font-mono text-2xl font-black">
                        <span className={typed ? 'text-[#62f3ff] [text-shadow:0_0_10px_rgba(98,243,255,.5)]' : 'text-base text-white/25'}>{(sent?.key === answerKey ? sent.text : typed) || c.typeAnswer}</span>
                      </div>
                      {sent?.key === answerKey
                        ? <p className="flex items-center justify-center gap-2 py-3 text-sm text-white/55"><Loader2 size={15} className="animate-spin" />{c.sending}</p>
                        : <NumberPad onDigit={onDigit} onBack={onBack} onEnter={submitAnswer} canEnter={validAnswer(typed)} enterLabel={c.answer} tone="cyan" />}
                    </div>
                  ) : <p className="py-5 text-center text-sm text-white/50">{c.buzzed(name(state.buzzer))}</p>)}

                  {inGame && phase === 'judge' && <p className="flex items-center justify-center gap-2 py-5 text-sm text-white/55"><Loader2 size={15} className="animate-spin" />{c.judging(name(state.buzzer))}</p>}

                  {phase === 'reveal' && (
                    <div className="py-3 text-center">
                      <p className={`text-lg font-black ${state.solvedBy !== null ? 'text-[#5dffa8]' : 'text-white/60'}`}>
                        {state.solvedBy !== null ? c.solvedBy(name(state.solvedBy), state.log.at(-1)?.points[state.solvedBy] ?? 1) : c.noOneSolved}
                      </p>
                      <p className="mt-1 text-[11px] text-white/40">{c.nextRound}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {phase === 'finished' && (
              <div className="mx-auto max-w-md py-4">
                <Trophy size={34} className="mx-auto text-[#ffcf3f]" />
                <p className={`${KICKER} mt-2 text-center`}>RESULT</p>
                <h1 className={`mt-1 text-center ${HEADING}`}>{c.finished}</h1>
                <ol className="mt-4 space-y-2">{ranking.map((seat) => {
                  const rank = ranking.findIndex((s) => state.scores[s] === state.scores[seat]) + 1;
                  return (
                    <li key={seat} className={`flex items-center gap-3 rounded-[10px] border px-3 py-2.5 ${rank === 1 ? 'border-[#ffcf3f]/50 bg-[#ffcf3f]/10' : 'border-white/10 bg-black/30'}`}>
                      <span className="w-6 text-center font-mono text-sm font-black text-(--accent)">{rank}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-black">{name(seat)}{seat === mySeat ? ` (${c.me})` : ''}</span>
                      <span className="font-mono text-sm font-black">{c.points(state.scores[seat])}</span>
                    </li>
                  );
                })}</ol>
                <p className={`${PANEL_TITLE} mt-5`}>{c.problems}</p>
                <ul className="mt-2 space-y-2">{state.log.map((l, i) => (
                  <li key={i} className="rounded-[10px] border border-white/10 bg-black/30 p-2">
                    <div className="flex items-center gap-2 px-1">
                      <span className="font-mono text-[10px] text-white/35">R{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate font-mono text-sm font-black">{l.a} <span className="text-(--accent)">✦</span> {l.b} = <span className="text-[#5dffa8]">{state.answers.length ? state.answers[i] ?? '?' : '…'}</span></span>
                      <LevelPips level={l.level} />
                    </div>
                    <p className="mt-1 px-1 text-[11px] text-white/50">{l.solvedBy !== null ? c.solvedBy(name(l.solvedBy), l.points[l.solvedBy]) : c.noOneSolved}{l.wrong.length ? ` · ✗ ${l.wrong.map((s) => name(s)).join(', ')}` : ''}</p>
                    <details className="mt-1"><summary className="cursor-pointer px-1 text-[11px] text-white/40">{c.hintsTitle} {l.hints.length}</summary>
                      <div className="mt-1"><HintList rows={l.hints.map((h, k) => toRow(h, i, k, state.sid)).reverse()} empty="—" hiddenLabel={c.hidden} /></div>
                    </details>
                  </li>
                ))}</ul>
                {!state.answers.length && <p className="mt-2 text-center text-[11px] text-white/35">{c.answersLoading}</p>}
                <p className="mt-3 text-center text-[11px] text-white/35">{c.noRulesShown}</p>
                {/* the result's ad in 다시 하기's place, 다시 하기 under it (owner, 12/20) */}
                <ResultAd className="mt-1" />
                <RoomAgain onAgain={isHost ? startGame : undefined} busy={starting}>{isHost ? <button onClick={startGame} disabled={starting} className={`${BTN_ACCENT} w-full py-3`}>{starting ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}{c.rematch}</button> : <p className="text-center text-xs text-white/45">{c.rematchWait}</p>}</RoomAgain>
                {startError && <p className="mt-2 text-center text-xs text-[#ffb0ba]">{startError}</p>}
                <GuideNudge path="/mystery-sign" lost={mySeat !== null && state.players.includes(mySeat) && state.scores[mySeat] !== state.scores[ranking[0]]} className="mt-2" />
                <GameReviews game="mystery_sign" className="mt-4" />
              </div>
            )}
          </section>
          {(phase === 'lobby' || phase === 'deal' || (phase !== 'finished' && problem)) && <PlayAreaAd grid />}

          <aside className="flex flex-col gap-4">
            <section className={PANEL}>
              <div className="mb-3 flex items-center justify-between"><h2 className={PANEL_TITLE}>{c.players}</h2><span className={CHIP}><Users size={12} />{seated}/{MSN_MAX_PLAYERS}</span></div>
              <div className="space-y-2">
                {state.seats.map((seat, i) => {
                  if (!seat && phase !== 'lobby') return null;
                  const active = (phase === 'answer' || phase === 'judge') && state.buzzer === i;
                  const on = MSN_ITEMS.filter((k) => state.on[i]?.[k]);
                  return (
                    <div key={i} data-chat-seat={seat?.id} className={`${playerRow(active || isCaller(state, i) && phase === 'pick')} ${seat ? '' : 'opacity-40'}`}>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-mono text-sm font-black ${active ? 'bg-[#ff5a6e] text-white' : 'bg-white/10 text-white/60'}`}>{active ? <Megaphone size={15} /> : i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 truncate text-sm font-extrabold">{seat ? name(i) : c.emptySeat}{seat?.id === me?.id ? ` (${c.me})` : ''}{i === 0 && <Crown size={12} className="shrink-0 text-[#f2c14e]" />}</p>
                        {phase !== 'lobby' && (on.length > 0 || state.out.includes(i)) && (
                          <p className="mt-0.5 flex flex-wrap gap-1">
                            {on.map((k) => <span key={k} className="rounded bg-(--accent)/20 px-1.5 text-[9px] font-black text-(--accent)">{c.itemNames[k]}</span>)}
                            {state.out.includes(i) && <span className="rounded bg-[#ff5a6e]/15 px-1.5 text-[9px] font-black text-[#ff8d9b]"><X size={9} className="inline" /></span>}
                          </p>
                        )}
                      </div>
                      {phase !== 'lobby' && seat && <span className="font-mono text-lg font-black text-(--accent)">{state.scores[i]}</span>}
                    </div>
                  );
                })}
              </div>
            </section>
            <section className="rounded-[14px] border border-(--accent)/25 bg-(--accent)/[.05] p-4">
              <p className={PANEL_TITLE}>{c.rulesTitle}</p>
              <ol className="mt-3 space-y-2.5 text-xs leading-5 text-white/60">{c.roomRules.map((line, i) => <li key={line} className="flex gap-2.5"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{line}</span></li>)}</ol>
            </section>
          </aside>
        </main>
      )}
    </div>
  );
}
