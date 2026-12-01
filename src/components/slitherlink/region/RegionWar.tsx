"use client";

import { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Castle, ChevronRight, Crown, Flag, Loader2, Megaphone, Play, RefreshCw, Swords, Trophy, Users } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { refreshRegionTags } from '@/components/RegionTag';
import Shards from '@/components/WallGoShards';
import GameHeader from '@/components/ui/GameHeader';
import { BTN, BTN_ACCENT, MAIN, PANEL, PANEL_TITLE, SHELL, STAGE, accentVars, fog } from '@/components/ui/gameUi';
import { formatClock } from '@/lib/slitherlink';
import { type ReplayStep, resumeRun } from '@/lib/slitherChallenge';
import {
  type Cell, type CellLog, type News, type RegionRun, type RegionState, type TeamId, SIZE, TEAMS, THRONE, attackable, cellLabel, fetchCell, fetchMyRun,
  fetchState, gapText, seasonLabel, setTeam, startCell, teamName, teamOf, tierKey,
} from '@/lib/regionWar';
import RegionPlay from './RegionPlay';

const ACCENT = '#8f7cff';
type MyRun = RegionRun & { elapsed: number; paused: boolean; moves: number };

/** "3분 전" style, from the server's clock. */
function ago(at: string, now: string, t: ReturnType<typeof useTranslations>) {
  const s = Math.max(0, Math.round((new Date(now).getTime() - new Date(at).getTime()) / 1000));
  return s < 60 ? t('agoNow') : s < 3600 ? t('agoMin', { n: Math.floor(s / 60) }) : s < 86400 ? t('agoHour', { n: Math.floor(s / 3600) }) : t('agoDay', { n: Math.floor(s / 86400) });
}

/**
 * 슬리더링크 「지역전」: an 11×11 map, each cell a fixed board for the week. Solve a cell next to your region's land faster
 * than its record and it becomes your region's. The server decides every capture (20271217500000_slither_region_war.sql).
 */
export default function RegionWar() {
  const t = useTranslations('RegionWar');
  const locale = useLocale();
  const { user, ready, configured } = useAuth();
  const [state, setState] = useState<RegionState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tick, setTick] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [log, setLog] = useState<{ idx: number; rows: CellLog[] } | null>(null);
  const [run, setRun] = useState<RegionRun | null>(null);
  const [restore, setRestore] = useState<{ steps: ReplayStep[]; elapsed: number } | undefined>(undefined);
  const [myRun, setMyRun] = useState<MyRun | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [pick, setPick] = useState<TeamId | null>(null);
  const [suggest, setSuggest] = useState<TeamId | null>(null);
  const [saving, setSaving] = useState(false);
  const [mvpTeam, setMvpTeam] = useState<TeamId | null>(null);
  const [newsAt, setNewsAt] = useState(0);
  const [clock, setClock] = useState(() => Date.now());

  // The map, now and every 30 s while the page is in view (not while a board is being solved).
  useEffect(() => {
    let alive = true;
    fetchState().then(({ data }) => { if (!alive) return; if (data) { setState(data); setLoadError(false); } else setLoadError(true); });
    return () => { alive = false; };
  }, [tick, user?.id]);
  useEffect(() => {
    if (run) return;
    const id = window.setInterval(() => { if (!document.hidden) setTick((n) => n + 1); }, 30_000);
    return () => window.clearInterval(id);
  }, [run]);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetchMyRun().then(({ data }) => { if (alive) setMyRun(data ?? null); });
    return () => { alive = false; };
  }, [user, tick]);
  // The news line turns every 4 s; the season clock every 30 s.
  useEffect(() => { const id = window.setInterval(() => { setNewsAt((n) => n + 1); setClock(Date.now()); }, 4000); return () => window.clearInterval(id); }, []);
  // A suggestion for the region picker, from the connection (nothing is stored).
  const needPick = !!user && !!state && !state.me.region;
  useEffect(() => {
    if (!needPick && !picking) return;
    let alive = true;
    fetch('/api/region-hint').then((r) => r.json()).then((j: { team: TeamId | null }) => { if (alive && j.team) { setSuggest(j.team); setPick((p) => p ?? j.team); } }).catch(() => {});
    return () => { alive = false; };
  }, [needPick, picking]);
  // One cell's story when it is picked.
  useEffect(() => {
    if (sel === null) return;
    let alive = true;
    fetchCell(sel).then(({ data }) => { if (alive) setLog({ idx: sel, rows: data ?? [] }); });
    return () => { alive = false; };
  }, [sel, tick]);

  const myTeam = state?.me.team ?? state?.me.region ?? null;
  const canTry = useMemo(() => attackable(state?.cells ?? [], myTeam), [state, myTeam]);
  const cell: Cell | null = state && sel !== null ? state.cells[sel] ?? null : null;
  const leftMs = state ? new Date(state.season.ends_at).getTime() - clock : 0;
  const shownMvp = mvpTeam ?? state?.me.team ?? state?.teams[0]?.team ?? null;

  const chooseTeam = async () => {
    if (!pick || saving) return;
    setSaving(true); setError(null);
    const { error: err } = await setTeam(pick);
    setSaving(false);
    if (err) { setError(err.includes('locked') ? t('errLocked') : t('errGeneric')); return; }
    setPicking(false); refreshRegionTags(); setTick((n) => n + 1);
  };

  const start = async (idx: number) => {
    setStarting(true); setError(null);
    const { data, error: err } = await startCell(idx);
    setStarting(false);
    if (!data) {
      const key = ['tried', 'not_adjacent', 'home', 'season_over', 'no_team', 'sign_in'].find((k) => err?.includes(k));
      setError(t(key ? `err_${key}` : 'errGeneric')); setTick((n) => n + 1); return;
    }
    setRestore(undefined); setRun(data); setMyRun(null);
    window.scrollTo({ top: 0 });
  };
  const carryOn = async () => {
    if (!myRun) return;
    setStarting(true); setError(null);
    const { data } = await resumeRun(myRun.run);
    setStarting(false);
    if (!data) { setMyRun(null); setError(t('errGeneric')); setTick((n) => n + 1); return; }
    setRestore({ steps: data.steps ?? [], elapsed: data.elapsed });
    setRun({ ...myRun, seed: data.seed, dots: data.dots });
    setSel(myRun.idx); setMyRun(null);
    window.scrollTo({ top: 0 });
  };

  const newsLine = (n: News) => {
    const name = n.name ?? t('hiddenName');
    const team = teamName(n.team, locale);
    if (n.kind === 'capture') return t('newsCapture', { team, name, cell: cellLabel(n.idx), prev: teamName(n.prev_team, locale), gap: gapText((n.prev_ms ?? n.ms) - n.ms, locale) });
    if (n.kind === 'defend') return t('newsDefend', { team, name, cell: cellLabel(n.idx), gap: gapText((n.prev_ms ?? n.ms) - n.ms, locale) });
    return t('newsClaim', { team, name, cell: cellLabel(n.idx), time: formatClock(n.ms) });
  };
  const news = state?.news ?? [];
  const headline = news.length ? news[newsAt % Math.min(news.length, 5)] : null;

  const reason = (c: Cell): { ok: boolean; text: string } => {
    if (c.home) return { ok: false, text: t('whyHome', { team: teamName(c.home, locale) }) };
    if (!user) return { ok: false, text: t('whyGuest') };
    if (!myTeam) return { ok: false, text: t('whyNoTeam') };
    if (c.tried) return { ok: false, text: t('whyTried') };
    if (!canTry.has(c.idx)) return { ok: false, text: t('whyFar') };
    if (c.owner === myTeam) return { ok: true, text: c.ms !== null ? t('goDefend', { time: formatClock(c.ms) }) : t('goClaim') };
    return { ok: true, text: c.ms !== null ? t('goCapture', { time: formatClock(c.ms) }) : t('goClaim') };
  };

  return (
    <div className={SHELL} style={{ ...accentVars(ACCENT), backgroundImage: fog('143, 124, 255') }}>
      <Shards tint="#2a2450" />
      <GameHeader backHref="/slitherlink" backLabel={t('back')} title={t('title')} subtitle={t('subtitle')}>
        <GameUpdates game="slitherlink" /><BugReport /><LanguageSwitcher compact dark />
      </GameHeader>

      <main className={MAIN}>
        <section className={STAGE}>
          {run ? (
            <RegionPlay key={run.run} run={run} restore={restore} onExit={() => { setRun(null); setRestore(undefined); setTick((n) => n + 1); }} />
          ) : (
            <>
              {/* season + the news line */}
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-white/55">
                <span className="font-mono">{state ? t('season', { from: seasonLabel(state.season.id), left: leftMs > 86_400_000 ? t('leftDays', { d: Math.floor(leftMs / 86_400_000), h: Math.floor((leftMs % 86_400_000) / 3_600_000) }) : t('leftHours', { h: Math.max(0, Math.floor(leftMs / 3_600_000)), m: Math.max(0, Math.floor((leftMs % 3_600_000) / 60_000)) }) }) : '…'}</span>
                <button type="button" onClick={() => setTick((n) => n + 1)} aria-label={t('refresh')} className="rounded-md p-1 text-white/45 hover:text-(--accent)"><RefreshCw size={13} /></button>
              </div>
              <div className="mt-2 flex min-h-9 items-center gap-2 overflow-hidden rounded-lg border border-white/10 bg-black/35 px-2.5 py-1.5" aria-live="polite">
                <Megaphone size={14} className="shrink-0 text-(--accent)" />
                {headline ? <p key={`${headline.at}-${headline.idx}`} className="rw-news min-w-0 flex-1 truncate text-[12px] font-bold" title={newsLine(headline)}>
                  <i className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: teamOf(headline.team)?.color }} />{newsLine(headline)}
                  <span className="ml-1.5 font-mono text-[10px] font-normal text-white/35">{state && ago(headline.at, state.now, t)}</span></p>
                  : <p className="text-[12px] text-white/40">{t('newsEmpty')}</p>}
              </div>

              {/* me: sign in, pick a region, or my region */}
              <div className="mt-3">
                {ready && configured && !user ? (
                  <div className="rounded-[12px] border border-(--accent)/30 bg-(--accent)/[.06] p-3 text-center">
                    <p className="break-keep text-xs font-bold leading-5 text-white/70">{t('guestNote')}</p>
                    <div className="mt-2 flex justify-center"><AuthButton source="slitherlink" /></div>
                  </div>
                ) : user && state && (!state.me.region || picking) ? (
                  <div className="rounded-[12px] border border-(--accent)/40 bg-(--accent)/[.07] p-3" data-testid="rw-picker">
                    <p className="text-sm font-black">{t('pickTitle')}</p>
                    <p className="mt-0.5 break-keep text-[11px] leading-4 text-white/55">{t('pickDesc')}</p>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      {TEAMS.map((tm) => (
                        <button key={tm.id} type="button" onClick={() => setPick(tm.id)} aria-pressed={pick === tm.id}
                          className={`relative flex min-h-11 items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[11.5px] font-black leading-tight ring-1 transition ${pick === tm.id ? 'bg-white/12 ring-2' : 'bg-black/30 ring-white/10 hover:bg-white/5'}`}
                          style={pick === tm.id ? { boxShadow: `inset 0 0 0 2px ${tm.color}` } : undefined}>
                          <i className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: tm.color }} />
                          <span className="break-keep">{locale === 'en' ? tm.en : tm.ko}</span>
                          {suggest === tm.id && <span className="absolute -right-1 -top-1.5 rounded-full bg-(--accent) px-1.5 text-[9px] font-black text-white">{t('suggested')}</span>}
                        </button>
                      ))}
                    </div>
                    <button type="button" disabled={!pick || saving} onClick={chooseTeam} className={`${BTN_ACCENT} mt-2.5 w-full py-3 text-sm`}>
                      {saving ? <Loader2 size={15} className="animate-spin" /> : <Flag size={15} />}{pick ? t('pickGo', { team: teamName(pick, locale) }) : t('pickNone')}
                    </button>
                    <p className="mt-1.5 break-keep text-[10.5px] leading-4 text-white/40">{t('pickNote')}</p>
                    {picking && <button type="button" onClick={() => setPicking(false)} className="mt-1 text-[11px] font-bold text-white/45 underline">{t('pickCancel')}</button>}
                  </div>
                ) : user && state && myTeam ? (
                  <div className="flex items-center gap-2.5 rounded-[12px] border border-white/10 bg-black/30 px-3 py-2.5">
                    <i className="h-7 w-7 shrink-0 rounded-md ring-2 ring-white/80" style={{ background: teamOf(myTeam)?.color }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-black">{t('myTeam', { team: teamName(myTeam, locale) })}</p>
                      <p className="text-[11px] text-white/50">{state.me.team ? t('myCaptures', { n: state.me.captures }) : t('nextSeasonSame')}</p>
                    </div>
                    {!state.me.team && <button type="button" onClick={() => { setPick(myTeam); setPicking(true); }} className={`${BTN} shrink-0 !px-2 !py-1.5 text-[11px]`}>{t('change')}</button>}
                  </div>
                ) : null}
              </div>

              {myRun && (
                <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-(--accent)/40 bg-(--accent)/[.08] px-3 py-2.5" data-testid="rw-resume">
                  <Swords size={16} className="shrink-0 text-(--accent)" />
                  <p className="min-w-0 flex-1 text-xs font-bold"><b className="font-black">{t('resumeTitle', { cell: cellLabel(myRun.idx) })}</b><span className="ml-1 font-mono text-white/50">{formatClock(myRun.elapsed)}</span></p>
                  <button type="button" disabled={starting} onClick={carryOn} className={`${BTN_ACCENT} shrink-0 !px-3 !py-1.5`}>{starting ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}{t('resume')}</button>
                </div>
              )}
              {error && <p className="mt-2 text-center text-xs font-bold text-[#ff8f8f]">{error}</p>}

              {/* the map */}
              <div className="mx-auto mt-3 w-full max-w-[520px]">
                {!state ? (
                  <div className="flex aspect-square items-center justify-center rounded-xl bg-black/30 text-xs text-white/45">
                    {loadError ? t('loadError') : <><Loader2 size={14} className="mr-2 animate-spin" />{t('loading')}</>}
                  </div>
                ) : (
                  <div className="grid gap-[3px] rounded-xl bg-black/45 p-[5px] ring-1 ring-white/10" style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }} role="grid" aria-label={t('mapLabel')}>
                    {state.cells.map((c) => {
                      const team = teamOf(c.owner);
                      const mine = !!myTeam && c.owner === myTeam;
                      const open = canTry.has(c.idx) && !c.tried && !!user;
                      const bg = team ? (c.home ? team.color : `${team.color}c4`) : c.idx === THRONE ? '#3b3016' : c.dots >= 12 ? '#262238' : '#1b1b26';
                      return (
                        <button key={c.idx} type="button" onClick={() => setSel(c.idx === sel ? null : c.idx)} aria-pressed={sel === c.idx}
                          aria-label={`${cellLabel(c.idx)} ${team ? teamName(team.id, locale) : t('empty')}`}
                          className={`relative flex aspect-square items-center justify-center rounded-[4px] transition ${sel === c.idx ? 'z-10 scale-110 shadow-[0_0_0_2px_#fff,0_0_16px_rgba(255,255,255,.5)]' : ''}`}
                          style={{
                            background: bg,
                            boxShadow: sel === c.idx ? undefined : mine ? 'inset 0 0 0 2px rgba(255,255,255,.9)' : c.idx === THRONE ? 'inset 0 0 0 1.5px #ffd36b' : undefined,
                            outline: open && !mine && sel !== c.idx ? '1.5px dashed rgba(255,255,255,.55)' : undefined, outlineOffset: -3,
                          }}>
                          {c.home ? <Castle size={13} className="text-black/70" strokeWidth={2.6} />
                            : c.idx === THRONE ? <Crown size={14} className={team ? 'text-white drop-shadow' : 'text-[#ffd36b]'} strokeWidth={2.4} />
                              : c.mine ? <i className="h-1.5 w-1.5 rounded-full bg-white shadow" /> : null}
                          {c.tried && !c.mine && !c.home && <i className="absolute bottom-[2px] right-[2px] h-1 w-1 rounded-full bg-black/60" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-white/45">
                  <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-[2px] ring-2 ring-white/90" />{t('legendMine')}</span>
                  <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-[2px] outline-dashed outline-1 outline-white/60" />{t('legendOpen')}</span>
                  <span className="flex items-center gap-1"><Castle size={10} />{t('legendHome')}</span>
                  <span className="flex items-center gap-1"><Crown size={10} className="text-[#ffd36b]" />{t('legendThrone')}</span>
                </p>
              </div>

              {/* the picked cell */}
              {cell && state && (() => {
                const team = teamOf(cell.owner);
                const why = reason(cell);
                return (
                  <div className="mx-auto mt-3 max-w-[520px] rounded-[12px] border border-white/12 bg-[#17161f] p-3" data-testid="rw-cell">
                    <div className="flex items-start gap-2.5">
                      <i className="mt-0.5 h-9 w-9 shrink-0 rounded-md" style={{ background: team?.color ?? '#2a2838', boxShadow: cell.idx === THRONE ? 'inset 0 0 0 2px #ffd36b' : undefined }} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black">{cell.idx === THRONE ? t('throneName') : t('cellName', { cell: cellLabel(cell.idx) })}
                          {!cell.home && <span className="ml-1.5 text-[11px] font-bold text-white/45">{cell.dots - 1}×{cell.dots - 1} · {t(tierKey(cell.dots))}{cell.score > 1 ? ` · ${t('points', { n: cell.score })}` : ''}</span>}</p>
                        <p className="mt-0.5 text-xs font-bold" style={{ color: team?.color ?? 'rgba(255,255,255,.55)' }}>{cell.home ? t('homeOf', { team: teamName(cell.home, locale) }) : team ? teamName(team.id, locale) : t('empty')}</p>
                        {!cell.home && <p className="mt-0.5 text-[11.5px] text-white/60">{cell.ms !== null ? t('record', { time: formatClock(cell.ms), name: cell.holder ?? t('hiddenName') }) : t('noRecord')}</p>}
                      </div>
                    </div>
                    {why.ok ? (
                      <button type="button" disabled={starting} onClick={() => start(cell.idx)} className={`${BTN_ACCENT} mt-3 w-full py-3 text-sm`}>
                        {starting ? <Loader2 size={15} className="animate-spin" /> : <Swords size={15} />}{why.text}
                      </button>
                    ) : <p className="mt-2.5 break-keep rounded-md bg-black/30 px-2.5 py-2 text-center text-[11.5px] font-bold text-white/55">{why.text}</p>}
                    {!cell.home && <p className="mt-1.5 text-center text-[10.5px] text-white/35">{t('oneTry')}</p>}
                    {log?.idx === cell.idx && log.rows.length > 0 && (
                      <ol className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
                        {log.rows.map((row, i) => (
                          <li key={i} className="flex items-center gap-1.5 text-[11px]">
                            <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: teamOf(row.team)?.color }} />
                            <span className="min-w-0 flex-1 truncate"><b>{row.name ?? t('hiddenName')}</b> <span className="text-white/45">{t(`kind_${row.kind}`)}</span></span>
                            <span className="font-mono text-white/70">{formatClock(row.ms)}</span>
                            <span className="w-12 text-right font-mono text-[10px] text-white/35">{ago(row.at, state.now, t)}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </section>

        <aside className="flex flex-col gap-4" data-focus-hide={run ? '' : undefined}>
          {/* region standings */}
          <section className={PANEL}>
            <div className="flex items-center justify-between"><p className={PANEL_TITLE}>{t('standings')}</p><Trophy size={14} className="text-(--accent)" /></div>
            {!state ? <p className="mt-3 text-xs text-white/45">{t('loading')}</p> : (
              <ol className="mt-3 space-y-1">{state.teams.map((s, i) => {
                const tm = teamOf(s.team);
                return (
                  <li key={s.team} className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs ${s.team === myTeam ? 'bg-(--accent)/20 font-black' : 'bg-black/25'}`}>
                    <span className="w-4 font-mono text-white/45">{i + 1}</span>
                    <i className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: tm?.color }} />
                    <span className="min-w-0 flex-1 truncate">{teamName(s.team, locale)}</span>
                    <span className="flex items-center gap-0.5 text-[10px] text-white/40"><Users size={10} />{s.members}</span>
                    <span className="w-12 text-right font-mono font-black">{t('points', { n: s.score })}</span>
                  </li>
                );
              })}</ol>
            )}
            <p className="mt-2 break-keep text-[10.5px] leading-4 text-white/40">{t('standingsNote')}</p>
          </section>

          {/* each region's MVPs */}
          {state && (
            <section className={PANEL}>
              <p className={PANEL_TITLE}>{t('mvpTitle')}</p>
              <div className="mt-2.5 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
                {TEAMS.map((tm) => (
                  <button key={tm.id} type="button" onClick={() => setMvpTeam(tm.id)} aria-pressed={shownMvp === tm.id}
                    className={`shrink-0 rounded-full px-2 py-1 text-[10.5px] font-black ring-1 ${shownMvp === tm.id ? 'text-black' : 'text-white/60 ring-white/15'}`}
                    style={shownMvp === tm.id ? { background: tm.color, boxShadow: 'none' } : undefined}>{locale === 'en' ? tm.short.en : tm.short.ko}</button>
                ))}
              </div>
              {(() => {
                const rows = state.mvp.filter((m) => m.team === shownMvp);
                return rows.length ? <ol className="mt-2 space-y-1">{rows.map((m, i) => (
                  <li key={i} className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs ${m.me ? 'bg-(--accent)/20 font-black' : 'bg-black/25'}`}>
                    {i === 0 ? <Crown size={13} className="text-[#ffcf3f]" /> : <span className="w-[13px] text-center font-mono text-white/45">{i + 1}</span>}
                    <span className="min-w-0 flex-1 truncate">{m.name ?? t('hiddenName')}</span>
                    <span className="font-mono">{t('cellsN', { n: m.n })}</span>
                  </li>
                ))}</ol> : <p className="mt-2 text-xs text-white/40">{t('mvpEmpty')}</p>;
              })()}
              <p className="mt-2 break-keep text-[10.5px] leading-4 text-white/40">{t('mvpNote')}</p>
            </section>
          )}

          {/* last season */}
          {state?.last && (
            <section className={PANEL}>
              <p className={PANEL_TITLE}>{t('lastTitle', { from: seasonLabel(state.last.season) })}</p>
              <p className="mt-2 flex items-center gap-2 text-sm font-black">
                <Trophy size={15} className="text-[#ffcf3f]" />{state.last.winner ? t('lastWinner', { team: teamName(state.last.winner, locale) }) : t('lastNoWinner')}
              </p>
              {state.last.throne && <p className="mt-1 text-xs text-white/60">{t('lastThrone', { name: state.last.throne, team: teamName(state.last.throne_team, locale) })}</p>}
              {state.last.kings.length > 0 && <ul className="mt-2 grid grid-cols-2 gap-1">{state.last.kings.map((k) => (
                <li key={k.team} className="flex min-w-0 items-center gap-1.5 rounded bg-black/25 px-2 py-1 text-[11px]"><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: teamOf(k.team)?.color }} /><span className="truncate font-bold">{k.name ?? t('hiddenName')}</span></li>
              ))}</ul>}
            </section>
          )}

          {/* rules */}
          <section className="rounded-[14px] border border-(--accent)/25 bg-(--accent)/[.05] p-4">
            <p className={PANEL_TITLE}>{t('rulesTitle')}</p>
            <ol className="mt-3 space-y-2.5 text-xs leading-5 text-white/60">{(['rule1', 'rule2', 'rule3', 'rule4', 'rule5'] as const).map((key, i) => <li key={key} className="flex gap-2.5"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{t(key)}</span></li>)}</ol>
            <Link href="/icons" className="mt-3 flex items-center justify-between rounded-md bg-black/30 px-3 py-2 text-xs font-black text-white/70 hover:text-white">{t('iconsLink')}<ChevronRight size={14} /></Link>
          </section>
        </aside>
      </main>
      <style>{`.rw-news{animation:rw-news .45s ease-out}@keyframes rw-news{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.rw-news{animation:none}}`}</style>
    </div>
  );
}
