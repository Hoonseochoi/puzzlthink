'use client';
// 대결 방 (/puzzle-stage/room/1234): 대기실 → 둘이 같은 무대 → 결과. 방의 규칙은 src/lib/stage/duel.ts, 점수는 방을 거치지 않고 useDuelLive 로 주고받아요.
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, WifiOff } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { exitFocus } from '@/components/focus/focusStore';
import { usePresenceAlerts } from '@/hooks/usePresenceAlerts';
import { useStageDuelRoom } from '@/hooks/useStageDuelRoom';
import { useRouter } from '@/i18n/routing';
import { COUNTDOWN_MS, type DuelOut } from '@/lib/stage/duel';
import { DUEL_PARAM } from '@/lib/stage/duelShare';
import { RANK_ON } from '@/lib/stage/rank';
import type { Reward } from '@/lib/stage/rewards';
import { STAGE_PATH } from '@/lib/stage/share';
import { PRACTICE, SHELF, audioUrl, hasMoves, songById, type Diff, type Song } from '@/lib/stage/songs';
import { stageDone, stageDuelJoin, stageDuelTold, stageFinish, stageStart, type DuelTold } from '@/lib/stageApi';
import { reportGame } from '@/lib/stats';
import StageDuelLobby from './StageDuelLobby';
import StageDuelResult from './StageDuelResult';
import StagePlay from './StagePlay';
import { SideAd, StageFloor } from './StageShell';
import { loadTrack, unlock } from './stageAudio';
import { getTouch, hasTouch, keepBest, keepWin, knowsPlay, setDiff, setKnowsPlay, setSong, setTouch } from './stageStore';
import { forgetAsked } from './useAsked';
import { useDuelLive } from './useDuelLive';

/** 내가 들어간 대결. `at`: 내 시계로 노래가 시작하는 때. 방장의 시계를 믿지 않고, 시작 소식을 들은 때부터 재요. */
type Game = { sid: string; duel: string; at: number; song: Song; diff: Diff; names: readonly [string, string] };
type Sent = { sid: string; out: DuelOut | null; /** null: 그만뒀어요 */ won: Reward[]; told: Promise<DuelTold | null> | null };

export default function StageDuelRoom({ code }: { code: string }) {
  const t = useTranslations('PuzzleStage'), router = useRouter(), { user } = useAuth(), member = !!user;
  const [defaultName] = useState(() => `${t('duelGuest')} ${Math.floor(1000 + Math.random() * 9000)}`);
  const { status, state, peers, hostOnline, me, mySeat, dispatch, rename } = useStageDuelRoom(code, defaultName);
  usePresenceAlerts(peers, me?.id, status === 'online'); // 친구가 들어오면 진동과 탭 제목으로 알려요. 누가 있는지는 카드에 바로 보여서 알림 글은 띄우지 않아요
  const [game, setGame] = useState<Game | null>(null), [sent, setSent] = useState<Sent | null>(null), [seen, setSeen] = useState(''), [busy, setBusy] = useState(false), [drill, setDrill] = useState(false), [late, setLate] = useState(false), [failed, setFailed] = useState(false);
  const ticket = useRef<Promise<string | null> | null>(null), waited = useRef(false);
  const live = useDuelLive(state?.phase === 'playing' ? game?.duel ?? null : null, me?.id);
  useEffect(() => { const id = window.setTimeout(() => setLate(true), 6000); return () => window.clearTimeout(id); }, []);

  // 둘 다 준비되면 시작해요. 대기실을 못 보고 바로 치는 중인 방을 만났으면 새로고침한 거예요: 그 판은 나간 것으로 해요
  const sid = state?.sid, phase = state?.phase;
  useEffect(() => {
    if (!state || mySeat === null) return;
    if (state.phase !== 'playing') { waited.current = true; return; }
    if (game?.sid === state.sid || sent?.sid === state.sid) return;
    const song = songById(state.song);
    if (!waited.current || !song) { setSent({ sid: state.sid, out: null, won: [], told: null }); return; }
    setDrill(false); setBusy(false);
    setGame({ sid: state.sid, duel: state.duel, at: Date.now() + COUNTDOWN_MS, song, diff: state.diff, names: [state.seats[mySeat]?.name ?? '', state.seats[1 - mySeat]?.name ?? ''] });
    window.scrollTo(0, 0);
  }, [state, mySeat, game, sent]);

  // 내 결과를 방에 알려요. 한 번 보낸 것이 길에서 없어질 수 있어서, 방이 받을 때까지 다시 보내요
  const owed = state?.phase === 'playing' && mySeat !== null && sent?.sid === state.sid && !state.ends[mySeat];
  useEffect(() => {
    if (!owed || !sent) return;
    const tell = () => dispatch(sent.out ? { t: 'done', sid: sent.sid, out: sent.out } : { t: 'quit', sid: sent.sid });
    tell(); const id = window.setInterval(tell, 1500);
    return () => window.clearInterval(id);
  }, [owed, sent, dispatch]);

  // 결과가 나오면 판 하나로 적어요 (친구 대전)
  const last = state?.last ?? null, seat = last && me ? last.ids.indexOf(me.id) : -1, mine = !!last && seat >= 0 && last.sid === (sent?.sid ?? game?.sid), result = mine && seen !== last.sid && phase !== 'playing' ? last : null;
  useEffect(() => {
    if (!result) return;
    exitFocus(); window.scrollTo(0, 0);
    const e = result.ends[seat];
    void reportGame(`stage-duel-${result.sid}-${seat}`, 'puzzle_stage', 'friend', result.win === null ? 'draw' : result.win === seat ? 'win' : 'loss', { kind: result.song, level: result.diff, ...(e === 'left' ? {} : { rank: e.grade, score: e.score }) });
  }, [result, seat]);

  const song = songById(state?.song ?? '') ?? SHELF[0], diff = state?.diff ?? 'normal', friend = state && mySeat !== null && state.seats[1 - mySeat] ? peers.find((p) => p.id === state.seats[1 - mySeat]!.id) ?? null : null;
  const ready = async (on: boolean) => {
    if (!on) { dispatch({ t: 'ready', on, song: song.id, diff, secs: song.until }); return; }
    if (busy) return;
    // 누른 순간에 소리를 열고, 노래를 다 받은 다음에 준비됐다고 알려요: 시작한 뒤에 기다리는 일이 없게
    setBusy(true); setFailed(false);
    try { await unlock(); await loadTrack(audioUrl(song)); setSong(song.id); setDiff(diff); dispatch({ t: 'ready', on, song: song.id, diff, secs: song.until }); } catch { setFailed(true); } finally { setBusy(false); }
  };
  const back = () => router.push(`${STAGE_PATH}?${DUEL_PARAM}=1`);

  const shell = (body: React.ReactNode, screen = 'duel') => (
    <>
      <StageFloor song={song}>{body}</StageFloor>
      <SideAd key="side" screen={screen} />
    </>);
  const message = (title: string, sub: string, wait = false) => shell(
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col items-center justify-center px-5 py-10 text-center" role="status">
      {wait ? <Loader2 size={34} className="animate-spin text-(--main)" aria-hidden /> : <WifiOff size={34} className="text-(--sub)" aria-hidden />}
      <h1 className="mt-4 text-pretty text-2xl font-black">{title}</h1>{sub && <p className="mt-2 text-pretty text-[15px] leading-relaxed text-(--sub)">{sub}</p>}
      {!wait && <button type="button" onClick={back} className="mt-6 h-14 w-full rounded-2xl bg-(--main) text-lg font-black text-white">{t('duelBack')}</button>}
    </div>);

  const now = state && phase === 'playing' && mySeat !== null && game?.sid === sid && sent?.sid !== sid ? game : null;
  if (now) return (
    <>
      <StagePlay key={now.sid} song={now.song} diff={now.diff} duel={{ line: live, at: now.at, names: now.names, gone: state?.ends[1 - (mySeat ?? 0)] === 'left' }}
        onBegin={() => { const go = RANK_ON ? stageStart(now.song, now.diff) : null; ticket.current = go; if (member) void go?.then((run) => { if (run) return stageDuelJoin(now.duel, run); }); }}
        onQuit={() => setSent({ sid: now.sid, out: null, won: [], told: null })}
        onEnd={(o, _, __, proof) => {
          const run = ticket.current; ticket.current = null;
          void run?.then((id) => { if (id) void stageDone(id); });
          const told = run && member ? run.then((id) => (id ? stageFinish(id, proof) : null)).then((v) => { forgetAsked(); return v && stageDuelTold(now.duel); }) : null;
          keepBest(`${now.song.id}:${now.diff}`, { score: o.score, acc: o.acc, grade: o.grade });
          setSent({ sid: now.sid, out: { score: o.score, acc: o.acc, grade: o.grade, combo: o.maxCombo, tally: o.tally }, won: keepWin(now.song.id, now.diff, o.grade), told });
        }} />
      <SideAd key="side" screen="play" />
    </>);
  if (drill) return <><StagePlay key="practice" song={PRACTICE} diff="easy" onQuit={() => setDrill(false)} onSkip={() => { setKnowsPlay(); setDrill(false); }} onEnd={(_, __, drift) => { setKnowsPlay(); if (drift !== null && !hasTouch()) setTouch(getTouch() + drift); setDrill(false); }} /><SideAd key="side" screen="practice" /></>;

  if (status === 'unconfigured' || (status === 'error' && !state)) return message(t('duelNoLine'), '');
  if (!state || !me) return late ? message(t('duelNoRoom'), t('duelNoRoomSub')) : message(t('duelConnecting'), '', true);
  if (mySeat === null) return state.seats.every(Boolean) ? message(t('duelFull'), t('duelFullSub')) : message(t('duelConnecting'), '', true);
  if (phase === 'playing') return message(t(sent?.out ? 'duelWaitEnd' : 'duelWaitPlay'), t(sent?.out ? 'duelWaitEndSub' : 'duelWaitPlaySub'), true);
  if (result) {
    const other = result.ids[1 - seat];
    return shell(<StageDuelResult last={result} seat={seat} song={songById(result.song) ?? song} tally={[state.wins[me.id] ?? 0, state.wins[other] ?? 0]} here={friend?.id === other} friendReady={!!friend && state.ready.includes(friend.id)}
      told={sent?.sid === result.sid ? sent.told : null} won={sent?.sid === result.sid ? sent.won : []} onStudio={() => router.push(STAGE_PATH)}
      onSongs={() => { setSeen(result.sid); window.scrollTo(0, 0); }} onAgain={() => { setSeen(result.sid); window.scrollTo(0, 0); if (friend && state.song === result.song && state.diff === result.diff) void ready(true); }} />, 'result');
  }
  return shell(<>
    {(failed || !hostOnline) && <p role="status" className="bg-[#ffe9a8] px-5 py-2.5 text-center text-sm font-black text-[#3a2500]">{t(failed ? 'failed' : 'duelHostAway')}</p>}
    <StageDuelLobby code={code} state={state} me={me} friend={friend} member={member} song={song} busy={busy} knows={knowsPlay(hasMoves(song, diff))} onPick={(s, d) => dispatch({ t: 'pick', song: s.id, diff: d })} onReady={(on) => void ready(on)} onRename={rename} onPractice={() => { void unlock(); setDrill(true); }} />
  </>);
}
