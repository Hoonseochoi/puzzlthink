"use client";

// 퍼즐띵크 큐브 — the lobby. The cube itself opens over the whole window:
//   챌린지: one of the numbered cubes against the clock (CubeChallenge); the server deals it and replays every turn. The
//           ranking lasts three days (KST), then 1st gets an icon and the top 10 / top 5 a cube design for the next three.
//   연습: any cube, with GUIDE ON the whole beginner method step by step (CubePractice).
//   튜토리얼: the touch zones, tried one by one (CubeTutorial).
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ChevronDown, CircleHelp, Clock3, Crown, GraduationCap, Hourglass, Loader2, Music2, Settings2, Sparkles, Timer, Trophy, Volume2, VolumeX } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameBackLink from '@/components/ui/GameBackLink';
import { Stone } from '@/components/StoneAvatar';
import { requestGameFullscreen, useFocusPlay } from '@/components/focus/focusStore';
import { dropLayer, pushLayer } from '@/lib/backStack';
import { CUBE_TUTORIAL_KEY, DEFAULT_SETTINGS, cubeLobby, fmtCube, readSettings, saveSettings, type CubeLobby, type CubeRow, type CubeSettings } from '@/lib/cubeApi';
import { applied, parseMoves, solvedCube } from '@/lib/cube/engine';
import type { DesignId } from '@/lib/cube/designs';
import CubeChallenge from './CubeChallenge';
import CubePractice from './CubePractice';
import CubeTutorial from './CubeTutorial';
import { CbIconStone } from './CubeIcons';
import { CubePicture, seenCube } from './CubeArt';
import { ColumnLinks, HelpSheet, SettingsSheet } from './CubeSheets';
import { TRACK, useCubeMusic } from './cubeMusic';
import { cubeBuzzOn, cubeSoundOn, setCubeBuzz, setCubeSound, wakeCubeSound } from './cubeSound';

type Screen = 'lobby' | 'challenge' | 'practice' | 'tutorial';
const SOLVED = seenCube(solvedCube());
const HERO = seenCube(applied(solvedCube(), parseMoves("R U R' U'")));
const screenOf = (m: string | null): Screen => (m === 'challenge' || m === 'practice' || m === 'tutorial' ? m : 'lobby');
const day = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

export default function CubeGame() {
  const t = useTranslations('PuzzleCube');
  const en = useLocale() === 'en';
  const params = useSearchParams();
  const { user, ready: authReady } = useAuth();
  const [screen, setScreen] = useState<Screen>('lobby');
  const [guideOn, setGuideOn] = useState(true);
  const [settings, setSettings] = useState<CubeSettings>(DEFAULT_SETTINGS);
  const [sound, setSound] = useState(true);
  const [buzzOn, setBuzzOn] = useState(true);
  const [panel, setPanel] = useState<'help' | 'settings' | null>(null);
  const [lobby, setLobby] = useState<CubeLobby | null>(null);
  const [failed, setFailed] = useState(false);
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(0);
  const music = useCubeMusic(screen !== 'lobby');
  useFocusPlay(false, false); // the lobby is not a game in progress; CubeChallenge says when one is

  const open = useCallback((s: Screen) => {
    setPanel(null); setScreen(s);
    // sound is set up on this tap, not on the first turn (it costs a phone up to 0.2 s, once)
    if (s !== 'lobby') { requestGameFullscreen(); wakeCubeSound(); }
    const u = new URL(window.location.href);
    if (s === 'lobby') u.searchParams.delete('mode'); else u.searchParams.set('mode', s);
    window.history.replaceState(null, '', u);
  }, []);
  const toLobby = useCallback(() => { open('lobby'); }, [open]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- what this browser kept, read once */
    setSettings(readSettings()); setSound(cubeSoundOn()); setBuzzOn(cubeBuzzOn());
    let seen = true;
    try { seen = !!localStorage.getItem(CUBE_TUTORIAL_KEY); } catch { /* private mode: straight in */ }
    // the first visit starts with the touch zones, whatever was asked for: its last sheet leads on to both modes
    const first = seen ? screenOf(params.get('mode')) : 'tutorial';
    setScreen(first);
    if (first !== 'lobby') wakeCubeSound(); // no tap before the first turn here: set up now, the first touch lets it sound
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the system back closes the practice or the tutorial first (a challenge asks before leaving: CubeChallenge)
  useEffect(() => {
    if (screen !== 'practice' && screen !== 'tutorial') return;
    const id = pushLayer(() => setScreen('lobby'));
    return () => dropLayer(id);
  }, [screen]);

  const load = useCallback(async () => {
    const r = await cubeLobby();
    if (r.data) { setLobby(r.data); setSkew(r.data.now - Date.now()); setNow(r.data.now); setFailed(false); } else setFailed(true);
  }, []);
  useEffect(() => { if (authReady && screen === 'lobby') void load(); }, [authReady, user?.id, screen, load]); // eslint-disable-line react-hooks/set-state-in-effect -- the lobby's own data
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now() + skew), 20_000);
    return () => window.clearInterval(id);
  }, [skew]);
  // the period turned over while the page was open
  useEffect(() => { if (lobby && now > lobby.closesAt && screen === 'lobby') { const id = window.setTimeout(() => void load(), 1500); return () => window.clearTimeout(id); } }, [now, lobby, screen, load]);

  const change = (s: CubeSettings) => { setSettings(s); saveSettings(s); };
  const allowed: DesignId[] = lobby?.designs ?? ['basic'];
  const worn: CubeSettings = allowed.includes(settings.design) ? settings : { ...settings, design: 'basic' };
  const left = lobby ? Math.max(0, lobby.closesAt - now) : 0;
  const leftText = lobby ? span(left, t) : null;
  const top = lobby ? (lobby.ranking.length ? lobby.ranking : lobby.last).slice(0, 3) : [];
  const icon = (label: string, on: () => void, node: ReactNode, pressed?: boolean, cls = 'grid') => (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={on} className={`pc-btn ${cls} h-9 w-9 place-items-center rounded-xl`}>{node}</button>
  );

  return (
    <div className="pc-screen min-h-[100dvh] bg-[linear-gradient(#eaf1f6,#d5e1ea)] pb-16 text-[#1b2436]">
      <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-2 border-b border-[#1b2436]/10 bg-[#eaf1f6]/90 px-3 py-2 backdrop-blur md:px-6">
        <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
          <GameBackLink href="/puzzle-cube" className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#1b2436]/60 hover:text-[#1b2436]"><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink>
          <span className="h-5 w-px shrink-0 bg-[#1b2436]/15" />
          <h1 className="min-w-0 truncate text-[18px] font-black tracking-[-0.04em]">{t('title')}</h1>
        </div>
        <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {icon(t('help'), () => setPanel('help'), <CircleHelp size={17} />)}
          <GameUpdates game="puzzle_cube" /><BugReport dark={false} />
          {/* a narrow phone has room for the music only: both switches are in the settings too */}
          {icon(t('music'), music.toggle, <Music2 size={16} className={music.on ? 'text-[#1668e8]' : 'opacity-35'} />, music.on, 'hidden min-[340px]:grid')}
          {icon(t('sound'), () => { const v = !sound; setSound(v); setCubeSound(v); }, sound ? <Volume2 size={16} /> : <VolumeX size={16} className="opacity-45" />, sound, 'hidden min-[420px]:grid')}
          {icon(t('settings'), () => setPanel('settings'), <Settings2 size={16} />)}
          <LanguageSwitcher compact />
        </div>
      </header>

      <main className="mx-auto grid max-w-[1040px] gap-4 px-4 pt-4 md:grid-cols-[1.05fr_1fr] md:grid-rows-[auto_1fr] md:gap-5 md:pt-7">
        <div className="space-y-4">
          {/* the challenge */}
          <section className="overflow-hidden rounded-[26px] bg-[#13294a] text-white shadow-[0_18px_44px_rgba(19,41,74,.28)]" data-cube-lobby>
            <div className="px-5 pt-5"><p className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[11.5px] font-black"><Hourglass size={12} className="text-[#ffd21a]" />{lobby ? <>{day(lobby.starts)}–{day(lobby.ends)} · {t('left', { time: leftText ?? '' })}</> : '…'}</p></div>
            <div className="flex items-center gap-1 px-5">
              <div className="min-w-0 flex-1">
                <h2 className="mt-2.5 break-keep text-[26px] font-black leading-[1.12] tracking-[-0.045em]">{t('lobbyTitle')}</h2>
                <p className="mt-2 break-keep text-[13px] font-medium leading-[20px] text-white/70">{t('lobbyLead', { n: lobby?.cubes || 100 })}</p>
              </div>
              <CubePicture seen={HERO} gid="pchero" design={worn.design} className="pc-float block h-auto w-[132px] shrink-0 sm:w-[172px]" />
            </div>
            {lobby?.me && (
              <dl className="mx-5 mt-4 grid grid-cols-3 gap-1.5 text-center">
                {[[t('myRank'), t('rankN', { n: lobby.me.rank })], [t('myTime'), fmtCube(lobby.me.ms)], [t('mySolves'), String(lobby.me.solves)]].map(([k, v]) => <div key={k} className="rounded-xl bg-white/10 px-1 py-2"><dt className="text-[11px] font-bold text-white/60">{k}</dt><dd className="mt-0.5 font-mono text-[18px] font-black">{v}</dd></div>)}
              </dl>
            )}
            {/* a phone shows the ranking far below: its top three here, or the closed period's while nobody is on the new one */}
            {(!lobby || !!top.length) && (
              <button type="button" disabled={!lobby} onClick={() => document.getElementById('cube-ranking')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} data-cube-top className="mx-5 mt-4 block min-h-[118px] w-[calc(100%-2.5rem)] rounded-2xl bg-white/10 px-3.5 py-2.5 text-left md:hidden">
                {lobby && <>
                  <span className="flex items-center justify-between text-[12px] font-black text-white/75"><span className="flex items-center gap-1.5"><Trophy size={13} className="text-[#ffd21a]" />{lobby.ranking.length ? t('ranking') : t('lastPeriod')}</span><ChevronDown size={15} /></span>
                  {top.map((r) => <span key={r.rank} className="mt-1 flex h-6 items-center gap-2 text-[13px] font-bold"><span className="w-5 shrink-0 text-center">{MEDALS[r.rank - 1] ?? r.rank}</span><span className="min-w-0 flex-1 truncate">{r.name ?? '—'}</span><span className="shrink-0 font-mono font-black tabular-nums">{fmtCube(r.ms)}</span></span>)}
                </>}
              </button>
            )}
            <div className="p-5 pt-4">
              {authReady && !user ? (
                <div className="rounded-2xl bg-white/10 p-3.5"><p className="mb-2.5 break-keep text-[12.5px] font-bold leading-[18px] text-white/80">{t('signInLead')}</p><AuthButton full source="puzzle_cube" /></div>
              ) : (
                <button type="button" onClick={() => open('challenge')} disabled={!!lobby && !lobby.ready} data-cube-start className="pc-cta flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black disabled:opacity-45"><Timer size={19} />{lobby && !lobby.ready ? t('soon') : t('start')}</button>
              )}
            </div>
          </section>

          {/* practice and the tutorial */}
          <section className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => { setGuideOn(true); open('practice'); }} data-cube-practice className="col-span-2 flex items-center gap-3 rounded-[22px] bg-white p-3.5 text-left shadow-[0_8px_26px_rgba(27,36,54,.09)] transition active:scale-[.985]">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#e8337a] text-white"><Sparkles size={22} /></span>
              <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-[16px] font-black tracking-[-0.02em]">{t('practice')}<span className="rounded-full bg-[#e8337a]/12 px-2 py-0.5 text-[10.5px] text-[#c41c5f]">GUIDE ON</span></span><span className="mt-0.5 block break-keep text-[12.5px] leading-[18px] text-[#1b2436]/65">{t('practiceLead')}</span></span>
            </button>
            <button type="button" onClick={() => { setGuideOn(false); open('practice'); }} className="flex items-center justify-center gap-2 rounded-[18px] bg-white py-3.5 text-[13.5px] font-black shadow-[0_6px_18px_rgba(27,36,54,.07)]"><Clock3 size={16} className="text-[#12a150]" />{t('freePlay')}</button>
            <button type="button" onClick={() => open('tutorial')} className="flex items-center justify-center gap-2 rounded-[18px] bg-white py-3.5 text-[13.5px] font-black shadow-[0_6px_18px_rgba(27,36,54,.07)]"><GraduationCap size={17} className="text-[#1668e8]" />{t('tutorial')}</button>
          </section>

          {/* what a period gives */}
          <section className="rounded-[22px] bg-white p-4 shadow-[0_8px_26px_rgba(27,36,54,.08)]">
            <h2 className="flex items-center gap-1.5 text-[15px] font-black"><Crown size={16} className="text-[#e0a013]" />{t('rewards')}</h2>
            <p className="mt-1 break-keep text-[12.5px] leading-[18px] text-[#1b2436]/65">{t('rewardsLead')}</p>
            <ul className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Prize pic={<CbIconStone id="pcrk" name={t('prize.king')} size={62} tier="king" />} title={t('prizeRank.first')} sub={t('prize.king')} />
              <Prize pic={<CubePicture seen={SOLVED} gid="pcr5" design="celadon" className="h-[62px] w-[58px]" />} title={t('prizeRank.five')} sub={t('designName.celadon')} mine={allowed.includes('celadon')} />
              <Prize pic={<CubePicture seen={SOLVED} gid="pcr10" design="starlight" className="h-[62px] w-[58px]" />} title={t('prizeRank.ten')} sub={t('designName.starlight')} mine={allowed.includes('starlight')} />
            </ul>
            <p className="mt-2.5 flex items-center gap-2.5 rounded-xl bg-[#f1f5f8] px-3 py-2 text-[12.5px] font-bold leading-[17px]"><CbIconStone id="pcrc" name={t('prize.clear')} size={34} tier="clear" /><span className="min-w-0 break-keep">{t('prizeClear')}</span></p>
            {allowed.length > 1 && <button type="button" onClick={() => setPanel('settings')} className="mt-2.5 w-full rounded-xl bg-[#ffd21a] px-3 py-2.5 text-[13px] font-black">{t('designMine', { time: leftText ?? '' })}</button>}
          </section>
        </div>

        <div className="space-y-4 md:col-start-2 md:row-span-2 md:row-start-1">
          <section id="cube-ranking" className="scroll-mt-16 rounded-[22px] bg-white p-4 shadow-[0_8px_26px_rgba(27,36,54,.08)]">
            <h2 className="flex items-baseline justify-between"><span className="flex items-center gap-1.5 text-[15px] font-black"><Trophy size={16} className="text-[#1668e8]" />{t('ranking')}</span>{lobby && <span className="text-[12px] font-bold text-[#1b2436]/50">{t('playersN', { n: lobby.players })}</span>}</h2>
            {!lobby ? <p className="grid place-items-center py-12 text-[13px] font-bold text-[#1b2436]/55">{failed ? <button type="button" onClick={() => void load()} className="pc-btn rounded-full px-4 py-2.5">{t('retry')}</button> : <Loader2 size={20} className="animate-spin" />}</p>
              : lobby.ranking.length ? <Rows rows={lobby.ranking.slice(0, 20)} /> : <p className="mt-3 break-keep rounded-xl bg-[#f1f5f8] px-4 py-8 text-center text-[13px] font-bold text-[#1b2436]/60">{t('noRanking', { date: day(lobby.starts) })}</p>}
            {lobby?.me && lobby.me.rank > 20 && <div className="mt-1 border-t border-dashed border-[#1b2436]/15 pt-1"><Rows rows={[{ rank: lobby.me.rank, name: lobby.ranking.find((r) => r.me)?.name ?? t('me'), stone: null, ms: lobby.me.ms, no: lobby.me.no, me: true }]} /></div>}
            <p className="mt-2.5 break-keep text-[11.5px] leading-[17px] text-[#1b2436]/50">{t('rankingNote')}</p>
          </section>

          {!!lobby?.last.length && (
            <section className="rounded-[22px] bg-white p-4 shadow-[0_8px_26px_rgba(27,36,54,.08)]">
              <h2 className="text-[15px] font-black">{t('lastPeriod')}</h2>
              <p className="mt-1 text-[12px] font-bold text-[#1b2436]/55">{t('lastLead', { time: leftText ?? '' })}</p>
              <Rows rows={lobby.last.slice(0, 10)} />
            </section>
          )}

        </div>

        <div className="space-y-4 md:col-start-1">
          {!!lobby?.runs.length && (
            <section className="rounded-[22px] bg-white p-4 shadow-[0_8px_26px_rgba(27,36,54,.08)]">
              <h2 className="flex items-baseline justify-between text-[15px] font-black">{t('myRuns')}{lobby.best && <span className="text-[12px] font-bold text-[#1b2436]/55">{t('allBest', { time: fmtCube(lobby.best.ms) })} · {t('solvedN', { n: lobby.solved, all: lobby.cubes })}</span>}</h2>
              <ul className="mt-2.5 grid grid-cols-3 gap-1.5">
                {lobby.runs.slice(0, 9).map((r, i) => <li key={i} className="rounded-xl bg-[#f1f5f8] px-1.5 py-2 text-center"><span className="block font-mono text-[11px] font-black text-[#1b2436]/50">#{r.no}</span><span className={`block font-mono text-[14.5px] font-black ${r.ended === 'solved' ? '' : 'text-[#1b2436]/40'}`}>{r.ended === 'solved' && r.ms !== null ? fmtCube(r.ms) : 'DNF'}</span>{r.flag && r.ended === 'solved' && <span className="block text-[10px] font-bold text-[#b45309]">{t('checkingRun')}</span>}</li>)}
              </ul>
            </section>
          )}

          <section className="rounded-[22px] bg-white p-4 shadow-[0_8px_26px_rgba(27,36,54,.08)]"><h2 className="mb-2.5 text-[15px] font-black">{t('columns')}</h2><ColumnLinks t={t} /></section>
          <p className="px-1 text-center text-[11px] font-bold text-[#1b2436]/45">{t('musicCredit', { name: TRACK.name })}</p>
        </div>
      </main>

      {screen === 'challenge' && <CubeChallenge t={t} settings={worn} onClose={toLobby} onPractice={() => { setGuideOn(true); open('practice'); }} />}
      {screen === 'practice' && <CubePractice t={t} settings={worn} guideOn={guideOn} onClose={toLobby} onHelp={() => setPanel('help')} onSettings={() => setPanel('settings')} blocked={!!panel} onChallenge={() => open('challenge')} />}
      {screen === 'tutorial' && <CubeTutorial t={t} settings={worn} onClose={toLobby} onPractice={() => { setGuideOn(true); open('practice'); }} onChallenge={() => open('challenge')} />}
      {panel === 'help' && <HelpSheet t={t} onClose={() => setPanel(null)} onTutorial={() => open('tutorial')} />}
      {panel === 'settings' && (
        <SettingsSheet t={t} settings={worn} set={change} allowed={allowed} until={leftText} sound={sound} setSound={(v) => { setSound(v); setCubeSound(v); }}
          buzzOn={buzzOn} setBuzz={(v) => { setBuzzOn(v); setCubeBuzz(v); }} music={music} onClose={() => setPanel(null)} />
      )}
      <span className="sr-only">{en ? 'Puzzlthink Cube' : '퍼즐띵크 큐브'}</span>
    </div>
  );
}

/** 187200000 → "2일 4시간", 5400000 → "1시간 30분". */
function span(ms: number, t: (k: 'spanDays' | 'spanHours' | 'spanMinutes', v: Record<string, number>) => string) {
  const m = Math.ceil(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? t('spanDays', { d, h }) : h ? t('spanHours', { h, m: m % 60 }) : t('spanMinutes', { m });
}

function Prize({ pic, title, sub, mine }: { pic: ReactNode; title: string; sub: string; mine?: boolean }) {
  return <li className={`flex flex-col items-center rounded-2xl px-1 pb-2.5 pt-3 ${mine ? 'bg-[#fff4c2] ring-2 ring-[#ffd21a]' : 'bg-[#f1f5f8]'}`}><span className="grid h-[66px] place-items-center">{pic}</span><span className="mt-1.5 text-[12.5px] font-black">{title}</span><span className="break-keep text-[11px] font-bold leading-[15px] text-[#1b2436]/60">{sub}</span></li>;
}

const MEDALS = ['🥇', '🥈', '🥉'];
function Rows({ rows }: { rows: CubeRow[] }) {
  return (
    <ol className="mt-2.5 space-y-1">
      {rows.map((r, i) => (
        <li key={`${r.rank}-${i}`} className={`flex h-11 items-center gap-2 rounded-xl px-2.5 ${r.me ? 'bg-[#1668e8] text-white' : 'bg-[#f1f5f8]'}`}>
          <span className="w-7 shrink-0 text-center font-mono text-[13px] font-black">{MEDALS[r.rank - 1] ?? r.rank}</span>
          {r.name && <Stone name={r.name} size={26} stone={r.stone} />}
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold">{r.name ?? '—'}</span>
          <span className={`shrink-0 font-mono text-[11px] font-bold ${r.me ? 'text-white/70' : 'text-[#1b2436]/45'}`}>#{r.no}</span>
          <span className="shrink-0 font-mono text-[15px] font-black tabular-nums">{fmtCube(r.ms)}</span>
        </li>
      ))}
    </ol>
  );
}
