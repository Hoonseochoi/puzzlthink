"use client";

import { useCallback, useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { motion } from 'framer-motion';
import { BookOpen, Check, Copy, Crown, Loader2, Share2, ShieldCheck, Trophy, UserRound, WifiOff, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import { usePresenceAlerts } from '@/hooks/usePresenceAlerts';
import { useChoiceHoldemRoom } from '@/hooks/useChoiceHoldemRoom';
import { useEndReveal } from '@/hooks/useEndReveal';
import { CM_MAX, cmPlaces } from '@/lib/choiceHoldemMulti';
import { type ChRoom, type ChRoomAction, chPeople } from '@/lib/choiceHoldemRoom';
import { reportGame } from '@/lib/stats';
import LanguageSwitcher from '../LanguageSwitcher';
import ResultActions from '../ResultActions';
import RoomAlerts from '../RoomAlerts';
import GameHeader from '../ui/GameHeader';
import { EndRevealBanner } from '../ui/EndReveal';
import { roomPlayers } from '@/components/ui/PlayerStrip';
import { KakaoInviteButton } from '@/components/ui/KakaoShareButton';
import { Stone } from '@/components/StoneAvatar';
import { BTN, BTN_ACCENT, INPUT, KICKER, MODAL, MODAL_BACKDROP, MODAL_CLOSE, NOTE, PANEL, PANEL_TITLE, RESULT_PRIMARY, SHELL, STAGE, STEEL_TEXT, WELL } from '../ui/gameUi';
import { ChoiceHoldemRules } from './ChoiceHoldemGame';
import ChMultiTable from './ChMultiTable';
import { CH_ACCENT, CH_ROOT_STYLE, chCopy } from './copy';
import { type ChRoomCopy, chRoomCopy } from './roomCopy';
import { useChHostRelay, useChSeat } from './useChServer';
import DockGameAd from '@/components/DockGameAd';
import RoomLobbyAd from '@/components/RoomLobbyAd';

/** Records my place once the match is over: 1st is a win, anything else a loss (an open room is marked by reportGame). */
function useChRoomReport(room: ChRoom | null, mySeat: number | null) {
  const g = room?.game;
  const over = room?.phase === 'finished' && !!g && g.phase === 'over';
  const place = over && g && mySeat !== null ? cmPlaces(g)[mySeat] : 0;
  const gid = room?.gid;
  const players = g?.n ?? 0;
  const rounds = g?.round ?? 0;
  useEffect(() => {
    if (!over || !gid || mySeat === null || !place) return;
    reportGame(`choice_holdem-friend-${gid}-${mySeat}`, 'choice_holdem', 'friend', place === 1 ? 'win' : 'loss', { place, players, rounds }, { revealDelayMs: 2400 });
  }, [over, gid, mySeat, place, players, rounds]);
}

/** A 초이스 홀덤 room with friends (2–4 people), or an open room. The cards are on the server (useChServer). */
export default function ChRoomView({ code }: { code: string }) {
  const locale = useLocale();
  const t = chCopy(locale);
  const rt = chRoomCopy(locale);
  const [defaultName] = useState(() => `${rt.guest} ${Math.floor(1000 + Math.random() * 9000)}`);
  const { status, state, peers, hostOnline, me, mySeat, dispatch, rename } = useChoiceHoldemRoom(code, defaultName);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [waitedLong, setWaitedLong] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [closedKey, setClosedKey] = useState<string | null>(null);
  const alerts = usePresenceAlerts(peers, me?.id, status === 'online');
  useChHostRelay(state, !!me?.isHost, dispatch);
  const seat = useChSeat(state, mySeat);
  const { lay, pick } = seat;
  useChRoomReport(state, mySeat);
  const onAction = useCallback((a: ChRoomAction) => dispatch(a), [dispatch]);

  useEffect(() => {
    const timer = window.setTimeout(() => setShareUrl(`${window.location.origin}/${locale}/choice-holdem/room/${code}`), 0);
    const late = window.setTimeout(() => setWaitedLong(true), 6000);
    return () => { window.clearTimeout(timer); window.clearTimeout(late); };
  }, [code, locale]);

  const online = new Set(peers.map((peer) => peer.id));
  const copyLink = async () => { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } };
  const shareLink = async () => { if (navigator.share) { try { await navigator.share({ title: `PUZZLTHINK ${t.title}`, text: rt.shareText, url: shareUrl }); return; } catch { /* cancelled */ } } copyLink(); };
  const notice = status === 'unconfigured' ? rt.unconfigured : status === 'error' ? rt.connectionError : !state && waitedLong ? rt.roomNotFound : state && !me?.isHost && !hostOnline ? rt.hostOffline : null;
  const finished = state?.phase === 'finished';
  const resultKey = state && finished ? `ch-${state.gid}` : null;
  const reveal = useEndReveal(resultKey, 2400, state?.holdUntil ?? 0);
  const places = state?.game && finished ? cmPlaces(state.game) : null;
  const nameOf = (s: number) => (s === mySeat ? t.you : state?.seats[s]?.name ?? `P${s + 1}`);

  return (
    <>
    <div className={SHELL} style={CH_ROOT_STYLE}>
      <RoomAlerts alerts={alerts} accent={CH_ACCENT} joinText={rt.joined} leaveText={rt.left2} />
      <GameHeader players={roomPlayers(state)} me={mySeat} backHref="/choice-holdem" backLabel={t.back} title={t.title} titleClass="font-black !text-[15px] min-[400px]:!text-lg sm:!text-xl" subtitle={<span className="font-mono">{rt.online} · {code}</span>}>
        <button type="button" onClick={() => setRulesOpen(true)} className={BTN} aria-label={t.rules}><BookOpen size={14} /><span className="hidden sm:inline">{t.rules}</span></button>
        <GameUpdates game="choice_holdem" /><BugReport /><LanguageSwitcher compact dark />
      </GameHeader>
      {notice && <p className="relative z-10 mx-auto mt-3 flex max-w-[1180px] items-center gap-2 px-4 text-xs text-[#ff948d]"><WifiOff size={14} />{notice}</p>}
      {state?.phase === 'playing' && seat.problem && <p className="relative z-10 mx-auto mt-3 flex max-w-[560px] items-center gap-2 px-4 text-xs font-bold text-[#ff948d]"><WifiOff size={14} />{rt.seatProblem[seat.problem]}</p>}

      {!state ? (
        <main className="relative z-10 flex min-h-[65vh] items-center justify-center px-4">
          {!notice ? <p className="flex items-center gap-2 text-sm text-white/45"><Loader2 size={16} className="animate-spin" />{rt.connecting}</p> : <Link href="/choice-holdem" className={`px-4 py-2.5 text-sm ${BTN_ACCENT}`}>{rt.backToEntry}</Link>}
        </main>
      ) : state.phase === 'lobby' ? (
        <ChRoomLobby state={state} code={code} me={me} mySeat={mySeat} online={online} rt={rt} copied={copied} onCopy={copyLink} onShare={shareLink}
          nameDraft={nameDraft} setNameDraft={setNameDraft} onRename={() => { rename(nameDraft); setNameDraft(''); }} dispatch={dispatch} />
      ) : (
        <main className="relative z-10 px-2.5 py-2.5 sm:px-5 sm:py-5">
          {state.game ? <ChMultiTable room={state} mySeat={mySeat} cards={seat.cards} splitCards={seat.splitCards} onAction={onAction} onLay={(up) => { void lay(up); }} onPick={(i) => { void pick(i); }} pending={seat.pending} t={t} rt={rt} locale={locale} />
            : <p className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-white/45"><Loader2 size={16} className="animate-spin" />{rt.dealing}</p>}
          {finished && reveal.showResult && closedKey === resultKey && (
            <div className="mx-auto mt-3 max-w-[520px]"><button type="button" onClick={() => setClosedKey(null)} className={`${BTN} w-full py-3`}><Trophy size={14} />{rt.showResult}</button></div>
          )}
        </main>
      )}
      {state && finished && places && <EndRevealBanner show={reveal.revealing} text={mySeat !== null && places[mySeat] === 1 ? rt.youWin : rt.winnerIs(nameOf(places.indexOf(1)))} color={CH_ACCENT} onSkip={reveal.skip} />}
      {finished && state?.game && places && reveal.showResult && closedKey !== resultKey && (
        <div className={`${MODAL_BACKDROP} !z-[80]`}>
          <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`${MODAL} max-h-[92vh] max-w-md overflow-y-auto text-white`}>
            <button type="button" onClick={() => setClosedKey(resultKey)} aria-label={t.close} className={MODAL_CLOSE}><X size={16} /></button>
            <p className={KICKER}>{t.title} · {rt.online} · {t.rounds(state.game.round)}</p>
            <h2 className={`mt-2 text-4xl font-black ${mySeat !== null && places[mySeat] === 1 ? 'text-(--accent)' : STEEL_TEXT}`}>{mySeat === null ? rt.winnerIs(nameOf(places.indexOf(1))) : places[mySeat] === 1 ? rt.youWin : rt.youPlace(places[mySeat])}</h2>
            <ol className="mt-4 space-y-1.5">
              {places.map((p, s) => ({ p, s })).sort((a, b) => a.p - b.p).map(({ p, s }) => (
                <li key={s} className={`flex items-center gap-3 rounded-[10px] border px-3 py-2.5 ${s === mySeat ? 'border-(--accent)/50 bg-(--accent)/[0.08]' : 'border-white/10 bg-white/[0.03]'}`}>
                  <span className="w-8 font-mono text-sm font-black text-white/50">{rt.place(p)}</span>
                  <Stone name={state.seats[s]?.name ?? '?'} size={26} />
                  <span className="min-w-0 flex-1 truncate text-sm font-black">{nameOf(s)}</span>
                  <span className="font-mono text-xs font-black text-[#ffd36b]">{state.game!.players[s].chips}</span>
                </li>
              ))}
            </ol>
            <ResultActions won={mySeat === null ? undefined : places[mySeat] === 1} onAgain={me?.isHost ? () => dispatch({ t: 'start' }) : undefined} waitingLabel={rt.rematchWait} gamePath="/choice-holdem" primaryClass={RESULT_PRIMARY} />
          </motion.div>
        </div>
      )}
      {rulesOpen && <ChoiceHoldemRules t={t} locale={locale} onClose={() => setRulesOpen(false)} />}
    </div>
    {/* the waiting room has its own ad (RoomLobbyAd) */}
    {state?.phase !== 'lobby' && <DockGameAd />}
    </>
  );
}

export function ChRoomLobby({ state, code, me, mySeat, online, rt, copied, onCopy, onShare, nameDraft, setNameDraft, onRename, dispatch }: {
  state: ChRoom; code: string; me: { id: string; name: string; isHost: boolean } | null; mySeat: number | null; online: Set<string>;
  rt: ChRoomCopy; copied: boolean; onCopy: () => void; onShare: () => void;
  nameDraft: string; setNameDraft: (v: string) => void; onRename: () => void; dispatch: (a: ChRoomAction) => void;
}) {
  const host = !!me?.isHost;
  const canStart = chPeople(state) >= 2;
  return (
    <main className="relative z-10 mx-auto grid w-full max-w-[960px] gap-4 px-3 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-8">
      <section className={STAGE}>
        <p className={KICKER}>{rt.lobby}</p>
        <h1 className="mt-1 text-xl font-extrabold tracking-tight text-[#eef1f7] sm:text-2xl">{rt.lobbyTitle}</h1>
        <div className={`mt-4 border-(--accent)/30 p-4 sm:p-5 ${WELL}`}>
          <p className={PANEL_TITLE}>{rt.inviteTitle}</p>
          <p className="mt-2 text-xs leading-5 text-white/50">{rt.inviteDesc}</p>
          <div className="mt-3 rounded-md border border-white/10 bg-[#0b0b0e] p-3"><p className="text-[9px] font-black tracking-widest text-white/25">INVITE CODE</p><p className="mt-1 font-mono text-3xl font-black tracking-[.25em] text-(--accent)">{code}</p></div>
          <div className="mt-2 grid grid-cols-2 gap-2"><button type="button" onClick={onCopy} className={`py-2.5 ${BTN}`}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? rt.copied : rt.copy}</button><button type="button" onClick={onShare} className={`py-2.5 ${BTN_ACCENT}`}><Share2 size={14} />{rt.share}</button></div>
          <KakaoInviteButton code={code} host={me?.name} />
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {state.seats.slice(0, CM_MAX).map((seat, i) => (
            <li key={i} data-chat-seat={seat?.id} className={`flex min-w-0 items-center gap-2 rounded-[10px] border px-3 py-2.5 ${seat ? 'border-white/15 bg-white/[.04]' : 'border-dashed border-white/10 text-white/30'}`}>
              {seat ? <Stone name={seat.name} size={22} /> : <UserRound size={13} className="opacity-40" />}
              <span className="min-w-0 flex-1 truncate text-[12px] font-bold">{seat ? (seat.id === me?.id ? `${seat.name} (${rt.you})` : seat.name) : rt.emptySeat}</span>
              {i === 0 && <Crown size={11} className="text-[#ffd36b]" />}
              {seat && <i className={`h-1.5 w-1.5 rounded-full ${online.has(seat.id) ? 'bg-[#3ddc97]' : 'bg-white/20'}`} />}
            </li>
          ))}
        </ul>
        <form onSubmit={(event) => { event.preventDefault(); onRename(); }} className="mt-4 flex gap-2"><input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} maxLength={16} placeholder={me?.name ?? ''} aria-label={rt.nickname} className={INPUT} /><button className={`px-4 ${BTN}`}>{rt.rename}</button></form>
        {host
          ? <button type="button" onClick={() => dispatch({ t: 'start' })} disabled={!canStart} className={`mt-4 w-full py-3.5 text-sm ${BTN_ACCENT} disabled:opacity-40`}>{canStart ? rt.start : rt.needTwo}</button>
          : <p className="mt-4 text-center text-sm text-white/40">{mySeat === null ? rt.roomFull : rt.waitingHost}</p>}
      </section>
      <RoomLobbyAd grid />
      <aside className="space-y-4">
        <section className={PANEL}>
          <p className={`${PANEL_TITLE} flex items-center gap-1.5`}><ShieldCheck size={11} />{rt.fairTitle}</p>
          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-white/60">{rt.fair.map((line) => <li key={line} className="break-keep">· {line}</li>)}</ul>
        </section>
        <section data-focus-hide className={NOTE}>
          <p className={PANEL_TITLE}>{rt.multiTitle}</p>
          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-white/60">{rt.multi.map((line) => <li key={line} className="break-keep">· {line}</li>)}</ul>
        </section>
      </aside>
    </main>
  );
}
