"use client";

import BugReport from '@/components/BugReport';
import StoneIconToggle from '@/components/StoneIconToggle';
import InviteCode from '@/components/ui/InviteCode';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Check, Copy, Crown, Eye, Loader2, Lock, Play, Share2, WifiOff } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { type Direction, type PieceKind, type PlayerId, type Variant, getBreakOptions, getMoveOptions, getTerritory, kindsToPlace, modesOf } from '@/lib/wallgo';
import type { LogEntry } from '@/lib/wallgoRoom';
import { useWallGo2Room, useWallGoRoom } from '@/hooks/useWallGoRoom';
import { DUEL_RULES, SOLO_RULES, WALL_PRIMARY, WallRules } from './WallGoGame';
import { useGameCounter, useReplayFrames, useReplayPlayer } from '@/hooks/useReplayFrames';
import { ReplayButton } from './ui/ReplayBar';
import { usePresenceAlerts } from '@/hooks/usePresenceAlerts';
import RoomAlerts from './RoomAlerts';
import { reportGame } from '@/lib/stats';
import { encodeWallGo } from '@/lib/replay/encode';
import { takeSeq, useSeqLog } from '@/lib/replay/log';
import LanguageSwitcher from './LanguageSwitcher';
import GameMusic from '@/components/gameMusic';
import ResultActions from './ResultActions';
import { RoomPieces } from './PieceStone';
import WallPiece from './wallgo/WallPiece';
import WallResult from './wallgo/WallResult';
import WallTable, { WallPage, WallTools } from './wallgo/WallTable';
import { LookCard, useWallLook } from './wallgo/look';
import { accentOf, groundOf } from './wallgoTheme';
import GameUpdates from '@/components/GameUpdates';
import PlayAreaAd from '@/components/PlayAreaAd';
import PlayerStrip, { roomPlayers } from './ui/PlayerStrip';
import { useChatStatus } from '@/hooks/useChatStatus';

export default function WallGoRoom({ code, variant = 1 }: { code: string; variant?: Variant }) {
  const t = useTranslations('WallGoOnline');
  const old = useWallLook() === 'old';
  const tw = useTranslations('WallGo');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const v2 = variant === 2;
  const GAME = v2 ? 'wallgo2' : 'wallgo';
  const PATH = v2 ? '/wallgo-2' : '/wallgo';
  const tv = (key: string) => (v2 && tw.has(`v2${key[0].toUpperCase()}${key.slice(1)}`) ? tw(`v2${key[0].toUpperCase()}${key.slice(1)}`) : tw(key));
  const [defaultName] = useState(() => `${t('guest')} ${Math.floor(1000 + Math.random() * 9000)}`);
  // The page always renders one variant, so the same hook runs on every render.
  const useRoom = v2 ? useWallGo2Room : useWallGoRoom;
  const { status, state, peers, hostOnline, me, mySeat, dispatch, rename } = useRoom(code, defaultName);
  const [placeKind, setPlaceKind] = useState<PieceKind>('circle');
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [pendingBreak, setPendingBreak] = useState<string | null>(null); // wall picked to knock down before moving
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [waitedLong, setWaitedLong] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const alerts = usePresenceAlerts(peers, me?.id, status === 'online');
  const [replaying, setReplaying] = useState(false);
  // 복기: a snapshot per placement, move and wall, as this browser saw them.
  const gameNo = useGameCounter(state?.phase, 'placement');
  const inGame = state && state.phase !== 'lobby' ? state : null;
  const frames = useReplayFrames(inGame ? `${state!.sid}-${gameNo}` : null,
    inGame ? { pieces: inGame.pieces, walls: inGame.walls, breaks: inGame.breaks, log: inGame.log[0] as LogEntry | undefined } : null,
    inGame ? `${inGame.pieces.map((p) => `${p.id}${p.row}${p.col}`).join('')}|${inGame.walls.length}` : '');
  const showReplay = replaying && state?.phase === 'finished';
  const replay = useReplayPlayer(Math.max(0, frames.length - 1), showReplay);
  const frame = showReplay ? frames[replay.at] : null;

  // The same steps kept through a refresh, for 복기 in 기록실.
  const logKey = inGame ? `${GAME}-${code}` : null;
  useSeqLog(logKey, inGame ? `${inGame.pieces.map((p) => `${p.player}${p.row}${p.col}`).join()}|${inGame.walls.join()}` : '', inGame && { pieces: inGame.pieces, walls: inGame.walls },
    !!inGame && !inGame.walls.length && inGame.pieces.length === modesOf(inGame.variant ?? variant)[inGame.mode].fixedPieces.length);

  // Report a finished game once, when the room moves into "finished".
  const prevPhase = useRef<string | null>(null);
  useEffect(() => {
    const phase = state?.phase ?? null;
    if (phase === 'finished' && prevPhase.current && prevPhase.current !== 'finished' && mySeat !== null && state) {
      reportGame(`${GAME}-friend-${crypto.randomUUID()}`, GAME, 'friend', (state.winners ?? [state.winner]).includes(mySeat) ? ((state.winners?.length ?? 1) > 1 ? 'draw' : 'win') : 'loss', { players: state.seats.length },
        { moves: encodeWallGo(takeSeq(`${GAME}-${code}`), { mode: state.mode, me: mySeat, winners: state.winners ?? (state.winner === null ? [] : [state.winner]), fixed: modesOf(state.variant ?? variant)[state.mode].fixedPieces.length }) });
    }
    prevPhase.current = phase;
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    const slow = window.setTimeout(() => setWaitedLong(true), 6000);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the share link needs window.location
    setShareUrl(`${window.location.origin}/${locale}${PATH}/room/${code}`);
    return () => { window.clearInterval(timer); window.clearTimeout(slow); };
  }, [code, locale, PATH]);

  const mode = state ? modesOf(state.variant ?? variant)[state.mode] : null;
  const walls = useMemo(() => new Set(state?.walls ?? []), [state?.walls]);
  const scoring = state?.phase === 'playing' || state?.phase === 'finished';
  // Territory only means something once every piece is on the board.
  const territory = useMemo(() => getTerritory(scoring ? state!.pieces : [], walls, mode?.totalPieces ?? 6), [scoring, state, walls, mode?.totalPieces]);
  const frameWalls = useMemo(() => new Set(frame?.walls ?? []), [frame]);
  const myTurn = !!state && mySeat !== null && state.current === mySeat && (state.phase === 'placement' || state.phase === 'playing');
  const myMoves = useMemo(() => (
    state && mode && myTurn && state.phase === 'playing' && state.step === 'move'
      ? getMoveOptions(state.pieces, walls, mySeat!, mode.wallBreak && state.breaks[mySeat!], mode.variant) : []
  ), [state, mode, myTurn, walls, mySeat]);
  const selectedPiece = state?.pieces.find((piece) => piece.id === selectedPieceId);
  // Walls next to the selected piece that it may knock down (3-player, once per game).
  const breakOptions = !v2 && selectedPiece && mode?.wallBreak && state?.breaks[mySeat!] ? getBreakOptions(walls, selectedPiece).filter((option) => myMoves.some((move) => move.pieceId === selectedPiece.id && move.brokenWall === option.key)) : [];
  const activeBreak = breakOptions.some((option) => option.key === pendingBreak) ? pendingBreak : null;
  const selectedMoves = !selectedPieceId ? [] : v2
    ? myMoves.filter((move) => move.pieceId === selectedPieceId)
      .sort((a, b) => Number(!!a.brokenWall) - Number(!!b.brokenWall))
      .filter((move, i, list) => list.findIndex((other) => other.to.row === move.to.row && other.to.col === move.to.col) === i)
    : myMoves.filter((move) => move.pieceId === selectedPieceId && (move.brokenWall ?? null) === activeBreak);
  const myKindsLeft = state && mode && mySeat !== null && state.phase === 'placement' ? kindsToPlace(mode, state.pieces, mySeat) : [];
  const myKind: PieceKind | undefined = myKindsLeft.length ? (myKindsLeft.includes(placeKind) ? placeKind : myKindsLeft[0]) : undefined;
  const winners = state?.winners?.length ? state.winners : state?.winner !== null && state?.winner !== undefined ? [state.winner] : [];
  const online = new Set(peers.map((peer) => peer.id));
  const names = state ? state.seats.map((seat, i) => seat ? (seat.id === me?.id ? `${seat.name} (${t('me')})` : seat.name) : t('emptySeat', { n: i + 1 })) : [];
  const plainName = (seat?: PlayerId) => (seat === undefined || !state ? '' : state.seats[seat]?.name ?? t('emptySeat', { n: seat + 1 }));
  const seconds = state ? Math.max(0, Math.ceil((state.deadline - now) / 1000)) : 0;

  const handleCellClick = (row: number, col: number) => {
    if (!state || !myTurn) return;
    if (state.phase === 'placement') { dispatch({ t: 'place', row, col, ...(myKind ? { kind: myKind } : {}) }); return; }
    const piece = state.pieces.find((item) => item.row === row && item.col === col);
    // Before the wall goes down, tapping one of my pieces takes the move back and picks that piece instead.
    if (state.step === 'wall') { if (piece?.player === mySeat && state.undo) { dispatch({ t: 'undo' }); setSelectedPieceId(state.undo.pieces.find((item) => item.row === row && item.col === col)?.id ?? piece.id); setPendingBreak(null); } return; }
    const move = selectedMoves.find((option) => option.to.row === row && option.to.col === col);
    // Tapping another of my pieces selects it; tapping the selected piece again means "stay here".
    if (piece?.player === mySeat && !(move && piece.id === selectedPieceId)) { setSelectedPieceId(piece.id); setPendingBreak(null); return; }
    if (move) { dispatch({ t: 'move', pieceId: move.pieceId, row, col, breakWall: move.brokenWall }); setSelectedPieceId(null); setPendingBreak(null); }
  };
  const placeWall = (direction: Direction) => dispatch({ t: 'wall', direction });

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* Clipboard may be blocked. */ }
  };
  const shareLink = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'PUZZLTHINK WALLGO', text: t('shareText'), url: shareUrl }); return; } catch { /* Cancelled. */ } }
    copyLink();
  };

  const logLine = (entry: LogEntry) => t(entry.k, { player: plainName(entry.s), cell: entry.cell ?? '', direction: entry.dir ? tw(entry.dir) : '' });
  const instruction = !state ? '' : state.phase === 'lobby' ? t('lobbyTitle')
    : state.phase === 'finished' ? (winners.length > 1 ? tw('coWin', { players: winners.map((p) => plainName(p)).join(' · ') }) : t('winnerTitle', { player: plainName(state.winner ?? undefined) }))
      : !myTurn ? t('waitingFor', { player: plainName(state.current) })
        : state.phase === 'placement' ? tw('placement') : state.step === 'move' ? (selectedPieceId ? tw(selectedMoves.some((move) => move.distance === 0) ? 'chooseMoveStay' : 'chooseMove') : tw('selectPiece')) : tw('placeWall');
  const full = !!state && state.seats.every(Boolean);

  const notice = status === 'unconfigured' ? t('unconfigured') : status === 'error' ? t('connectionError')
    : !state && waitedLong ? t('roomNotFound') : state && !me?.isHost && !hostOnline ? t('hostOffline') : null;
  // The room chat's status line: my move / whose move, the score, the last move.
  const over = state?.phase === 'finished';
  useChatStatus(state && state.phase !== 'lobby' ? {
    mine: myTurn,
    who: myTurn || over ? null : plainName(state.current),
    text: myTurn || over ? instruction : null,
    score: scoring && mode ? mode.players.map((p) => `${p === mySeat ? t('me') : plainName(p)} ${territory.scores[p]}`).join(' : ') : null,
    last: !over && state.log[0] ? logLine(state.log[0]) : null,
  } : null);

  const running = state?.phase === 'placement' || state?.phase === 'playing';
  const say = !state ? '' : over ? tw('nowOver') : !myTurn ? tw('nowWait', { player: plainName(state.current) })
    : state.phase === 'placement' ? tw('nowPlace') : state.step === 'wall' ? tw('nowWall') : tw(selectedPieceId ? 'nowGo' : 'nowPick');
  const title = winners.length > 1 ? tw('coWin', { players: winners.map((p) => plainName(p)).join(' · ') }) : winners[0] === mySeat ? tw('youWin') : t('winnerTitle', { player: plainName(winners[0]) });

  return (
    <RoomPieces seats={state?.seats} me={mySeat}><WallPage variant={variant}>
      <RoomAlerts alerts={alerts} accent={accentOf(variant, old ? 'old' : 'new')} joinText={(name) => t('joined', { name })} leaveText={(name) => t('left', { name })} />
      <header className="wgl-head">
        <Link href={PATH} className="wgl-back" aria-label={tc(GAME)}><ArrowLeft size={17} /></Link>
        <strong className="wgl-name">{tc(GAME)}</strong>
        <span className="wgl-sub hidden sm:inline">{mode ? `${mode.id === 'two' ? '1:1' : '1:1:1'} · ` : ''}{code.toUpperCase()}</span>
        <div className="wgl-tools"><GameMusic game={GAME} playing={running} dark={old} /><WallTools /><GameUpdates game={GAME} /><BugReport dark={old} /><StoneIconToggle tight dark={old} /><LanguageSwitcher compact /></div>
      </header>
      <PlayerStrip players={roomPlayers(state)} me={mySeat} tone={old ? 'dark' : 'light'} />

      {notice && <div className="wgl-notice"><WifiOff size={15} className="shrink-0" />{notice}</div>}

      {!state || !mode ? (
        <main className="wgl-main place-items-center py-40">
          {notice ? <Link href={PATH} className="wgl-btn" data-main="">{t('backToGame')}</Link> : <p className="wgl-notice"><Loader2 size={16} className="animate-spin" />{t('connecting')}</p>}
        </main>
      ) : (
        <main className="wgl-main">
          {state.phase === 'lobby' ? (
            <section className="wgl-stage wgl-lobby">
              <h2 className="wgl-big">{t('lobbyTitle')}</h2>
              <div className="wgl-card">
                <h2>{t('inviteTitle')}</h2>
                <p className="wgl-hint">{t('inviteDesc', { count: mode.players.length - 1 })}</p>
                <InviteCode code={code} host={me?.name} url={shareUrl} tone={old ? 'dark' : 'light'} />
                <div className="wgl-row mt-3">
                  <span className="wgl-field-in">{shareUrl}</span>
                  <button type="button" onClick={copyLink} className="wgl-btn">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? t('copied') : t('copy')}</button>
                  <button type="button" onClick={shareLink} className="wgl-btn" data-main=""><Share2 size={14} />{t('share')}</button>
                </div>
              </div>
              <form onSubmit={(event) => { event.preventDefault(); rename(nameDraft); setNameDraft(''); }} className="wgl-row">
                <input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} maxLength={16} placeholder={me?.name ?? ''} aria-label={t('nickname')} className="wgl-field-in" />
                <button type="submit" className="wgl-btn">{t('changeName')}</button>
              </form>
              {me?.isHost ? <>
                <button type="button" onClick={() => dispatch({ t: 'start' })} disabled={!full} className="wgl-btn" data-main="" data-wide="">
                  {full ? <Play size={16} fill="currentColor" /> : <Lock size={15} />}{full ? t('start') : t('waitingPlayers', { count: state.seats.filter((seat) => !seat).length })}
                </button>
                {!full && <p className="text-center text-[12px] font-bold text-(--dim)">{t('startLockedHint')}</p>}
              </> : <p className="text-center text-sm font-extrabold text-(--dim)">{mySeat === null ? t('roomFull') : t('waitingHost')}</p>}
            </section>
          ) : (
            <div className="min-w-0">
              <WallTable
                variant={variant} mode={mode} phase={state.phase} gameKey={`${state.sid}-${gameNo}`} names={state.seats.map((seat, i) => seat?.name ?? t('emptySeat', { n: i + 1 }))} me={mySeat} say={say}
                pieces={frame?.pieces ?? state.pieces} walls={frame ? frameWalls : walls} breaks={frame?.breaks ?? state.breaks} current={state.current} seconds={seconds} clock={running}
                selected={selectedPieceId} moves={selectedMoves} movable={[...new Set(myMoves.map((move) => move.pieceId))]} wallPiece={myTurn && state.step === 'wall' ? state.moved : null}
                breakOptions={myTurn && state.step === 'move' ? breakOptions : []} pendingBreak={activeBreak} kindsLeft={v2 && myTurn ? myKindsLeft : []} kind={myKind} onKind={setPlaceKind}
                onCell={handleCellClick} onWall={placeWall} onBreak={(key) => setPendingBreak((current) => (current === key ? null : key))}
                frames={frames} replay={showReplay ? replay : null} caption={replay.at === 0 || !frame?.log ? tc('replayStart') : logLine(frame.log)} onReplayClose={() => setReplaying(false)}
              />
              {mySeat === null && <p className="wgl-notice"><Eye size={15} />{t('spectating')}</p>}
            </div>
          )}
          <PlayAreaAd grid tone={old ? 'dark' : 'light'} bar={groundOf(variant, old ? 'old' : 'new')} />

          <aside className="wgl-side">
            <section className="wgl-card">
              <h2>{tw('players')} {state.seats.filter(Boolean).length}/{state.seats.length}</h2>
              <ul className="wgl-people">
                {state.seats.map((seat, index) => {
                  const player = index as PlayerId, here = !!seat && online.has(seat.id);
                  return (
                    <li key={index} data-chat-seat={seat?.id} data-empty={seat ? undefined : ''}>
                      <WallPiece variant={variant} player={player} />
                      <div className="min-w-0">
                        <b><span>{names[index]}</span>{index === 0 && <Crown size={13} className="shrink-0" aria-label={t('host')} />}</b>
                        <small>{state.phase === 'lobby' ? (seat ? t('ready') : t('waiting')) : tw('areaPieces', { area: territory.scores[player], pieces: state.pieces.filter((piece) => piece.player === player).length, total: mode.totalPieces / mode.players.length })}</small>
                      </div>
                      {seat && <i className="wgl-dot" data-on={here ? '' : undefined} role="img" aria-label={here ? t('online') : t('offline')} />}
                    </li>
                  );
                })}
              </ul>
            </section>
            <LookCard />
            <section className="wgl-card"><h2>{tw('howToPlay')}</h2><WallRules keys={mode.id === 'two' ? DUEL_RULES : SOLO_RULES} word={tv} /></section>
            {state.log.length > 0 && <section className="wgl-card wgl-log"><h2>{tw('matchLog')}</h2><ul>{state.log.slice(0, 6).map((entry, index) => <li key={`${state.v}-${index}`}>{logLine(entry)}</li>)}</ul></section>}
          </aside>
        </main>
      )}

      {state && mode && state.phase === 'finished' && winners.length > 0 && (
        <WallResult variant={variant} mode={mode} gameKey={`${state.sid}-${gameNo}`} winners={winners} names={names} title={title}
          frames={frames} replay={replay} replaying={showReplay} setReplaying={setReplaying}>
          {(openReplay) => <ResultActions replay={frames.length > 1 && <ReplayButton onClick={openReplay} />} won={mySeat === null ? undefined : winners.includes(mySeat)} onAgain={me?.isHost ? () => dispatch({ t: 'start' }) : undefined} waitingLabel={t('rematchWait')} gamePath={PATH} primaryClass={WALL_PRIMARY} />}
        </WallResult>
      )}
    </WallPage></RoomPieces>
  );
}
