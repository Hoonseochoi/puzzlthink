"use client";

// 퍼즐 스너그 챌린지 lobby: a strip of days (30 maps open a day and never close), the chosen day's 30 maps as a star
// chart (5 × 6 worlds joined by faint constellation lines), the chosen map's card (owner, time to beat, my run), maps
// lost lately, that day's 블랙홀 owners and a steal / free / mine search over every day.
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, CalendarDays, ChevronDown, ChevronRight, Crown, Flame, Lock, Play, Search, Swords, Timer, Trophy, Users } from 'lucide-react';
import SlideList from '@/components/stealMaps/SlideList';
import { Link } from '@/i18n/routing';
import { Stone } from '@/components/StoneAvatar';
import { fmtMs } from '@/lib/snug';
import {
  snugDayMaps, snugDays, snugList, snugMap, whenLabel,
  type SnugDay, type SnugDayMaps, type SnugFilter, type SnugLobby as Lobby, type SnugMap,
} from '@/lib/snugApi';

const PAGE = 30;
/** '2026-12-22' → '12/22'. */
const dayLabel = (day: string) => day.slice(5).replace('-', '/');

type T = ReturnType<typeof useTranslations<'PuzzleSnug'>>;

/** How a map stands for me: drives its look and its button. */
export function mapState(m: SnugMap): 'open' | 'mine' | 'free' | 'steal' | 'cleared' | 'failed' {
  if (m.myResult === 'open') return 'open';
  if (m.mine) return 'mine';
  if (m.tried) return m.myResult === 'clear' ? 'cleared' : 'failed';
  return m.holder ? 'steal' : 'free';
}

/** A world on the chart: a glowing star when free, a planet with its owner's stone when owned, gold when mine. */
function World({ m, size = 50, on }: { m: SnugMap; size?: number; on: boolean }) {
  const st = mapState(m);
  const hole = m.hole;
  const body = hole ? ['#3a2a5c', '#120a22', '#000'] : st === 'mine' ? ['#fff2c2', '#ffc43d', '#8a5200'] : st === 'free' ? ['#ffffff', '#cfd8ff', '#6f7bd8']
    : st === 'steal' ? ['#e2d8ff', '#8f78ff', '#2b1f78'] : st === 'open' ? ['#d6fbff', '#45d6f5', '#0b4a66'] : ['#9aa0c0', '#4a4f72', '#1a1d33'];
  const id = `psw${m.id}`;
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} className={`block overflow-visible ${st === 'free' ? 'ps-star-pulse' : ''}`} aria-hidden>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="80%"><stop offset="0%" stopColor={body[0]} /><stop offset="50%" stopColor={body[1]} /><stop offset="100%" stopColor={body[2]} /></radialGradient>
      </defs>
      {(st === 'free' || st === 'mine' || on) && <circle cx="30" cy="30" r="27" fill={st === 'mine' ? '#ffc43d' : st === 'free' ? '#bfc9ff' : '#b49bff'} opacity={on ? 0.35 : 0.2} />}
      {hole ? (
        <g>
          <circle cx="30" cy="30" r="20" fill={`url(#${id})`} stroke="#120f1c" strokeWidth="1.6" />
          <path d="M30 30 m-3 0 a3 3 0 1 1 6 0 a8 7 0 1 1 -14 1 a13 12 0 1 1 25 -2" fill="none" stroke="#c9a6ff" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
          <ellipse cx="30" cy="30" rx="26" ry="7" fill="none" stroke="#ff9ad6" strokeWidth="1.6" transform="rotate(-18 30 30)" opacity=".7" />
        </g>
      ) : (
        <g>
          <circle cx="30" cy="31.5" r="19" fill="rgba(0,0,0,.35)" />
          <circle cx="30" cy="30" r="19" fill={`url(#${id})`} stroke="#120f1c" strokeWidth="1.6" />
          {st === 'steal' && <ellipse cx="30" cy="31" rx="25" ry="6.5" fill="none" stroke="#d9ccff" strokeWidth="1.5" transform="rotate(-16 30 30)" opacity=".7" />}
          {st === 'free' && <path d="M30 18 l2.6 8.4 8.4 2.6 -8.4 2.6 -2.6 8.4 -2.6 -8.4 -8.4 -2.6 8.4 -2.6z" fill="#ffffff" opacity=".9" />}
          <ellipse cx="23" cy="21" rx="6" ry="3" fill="#fff" opacity=".55" transform="rotate(-28 23 21)" />
        </g>
      )}
      {st === 'open' && <circle cx="30" cy="30" r="25" fill="none" stroke="#45d6f5" strokeWidth="2" strokeDasharray="5 4" className="ps-spin-slow" style={{ transformOrigin: '30px 30px' }} />}
    </svg>
  );
}

export default function SnugLobby({ t, lobby, signedIn, busy, selected, onSelect, onStart, signIn }: {
  t: T; lobby: Lobby | null; signedIn: boolean; busy: boolean; selected: number | null;
  onSelect: (id: number | null) => void; onStart: (m: SnugMap) => void; signIn: React.ReactNode;
}) {
  const [filter, setFilter] = useState<SnugFilter>('steal');
  const [older, setOlder] = useState<{ total: number; maps: SnugMap[] } | null>(null);
  const [moreBusy, setMoreBusy] = useState(false);
  /** The day on the chart: null = today (the lobby's own maps). */
  const [day, setDay] = useState<string | null>(null);
  const [days, setDays] = useState<SnugDay[] | null>(null);
  const [dayMaps, setDayMaps] = useState<SnugDayMaps | null>(null);
  const [dayErr, setDayErr] = useState(false);
  /** A chosen map found in none of the lists (an open run on a day not shown): fetched on its own. */
  const [extra, setExtra] = useState<SnugMap | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const stamp = lobby?.now; // a new lobby (after a run, a sign-in) refreshes everything below

  useEffect(() => {
    let live = true;
    void snugList(filter, 0, PAGE).then((r) => { if (live) setOlder(r.data ?? { total: 0, maps: [] }); });
    return () => { live = false; };
  }, [filter, stamp, signedIn]);
  useEffect(() => {
    if (!stamp) return;
    let live = true;
    void snugDays().then((r) => { if (live && r.data) setDays(r.data); });
    return () => { live = false; };
  }, [stamp, signedIn]);
  const past = day && lobby && day !== lobby.day ? day : null;
  useEffect(() => {
    if (!past) return;
    let live = true;
    void snugDayMaps(past).then((r) => {
      if (!live) return;
      setDayErr(!r.data);
      setDayMaps(r.data && r.data.day === past ? r.data : null);
    });
    return () => { live = false; };
  }, [past, stamp, signedIn]);

  const shownMaps = past ? (dayMaps?.day === past ? dayMaps.maps : null) : lobby?.maps ?? null;
  const found = (selected === null ? null
    : lobby?.maps.find((m) => m.id === selected) ?? shownMaps?.find((m) => m.id === selected) ?? older?.maps.find((m) => m.id === selected)) ?? null;
  useEffect(() => {
    if (selected === null || found) return;
    let live = true;
    void snugMap(selected).then((r) => { if (live && r.data) setExtra(r.data.map); });
    return () => { live = false; };
  }, [selected, found]);

  // a map from a link (?map=) is on screen as soon as its card is there
  const [linked] = useState(selected);
  const linkUp = !!lobby && linked !== null && selected === linked && (!!found || extra?.id === selected);
  useEffect(() => {
    if (!linkUp) return;
    const id = window.setTimeout(() => cardRef.current?.scrollIntoView({ block: 'center' }), 250);
    return () => window.clearTimeout(id);
  }, [linkUp]);

  if (!lobby) return <div className="flex aspect-square items-center justify-center rounded-[28px] border border-white/10 bg-[#0a0d2c]/70"><div className="ps-orbit-loader" /></div>;
  const sel = found ?? (extra && extra.id === selected ? extra : null);
  const maps = shownMaps ?? [];
  const isToday = !past;
  // the strip: today first (even before the index has it), then every earlier day
  const strip: SnugDay[] = [
    days?.find((d) => d.day === lobby.day) ?? { day: lobby.day, maps: lobby.maps.length, free: lobby.free, mine: lobby.maps.filter((m) => m.mine).length, holes: lobby.holes.length },
    ...(days ?? []).filter((d) => d.day < lobby.day),
  ];
  const free = isToday ? lobby.free : dayMaps?.day === past ? dayMaps.free : null;
  const holes = isToday ? lobby.holes : dayMaps?.day === past ? dayMaps.holes : [];
  const pickDay = (d: string) => { setDay(d === lobby.day ? null : d); onSelect(null); };
  const choose = (id: number) => {
    onSelect(id);
    window.setTimeout(() => cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  };
  const loadMore = async () => {
    if (!older || moreBusy) return;
    setMoreBusy(true);
    const r = await snugList(filter, older.maps.length, PAGE);
    setMoreBusy(false);
    if (r.data) {
      const seen = new Set(older.maps.map((m) => m.id));
      setOlder({ total: r.data.total, maps: [...older.maps, ...r.data.maps.filter((m) => !seen.has(m.id))] });
    }
  };
  const cols = 5;
  const pos = (i: number) => ({ x: (i % cols) * 20 + 10 + ((Math.floor(i / cols) % 2) ? 3 : -3), y: Math.floor(i / cols) * 16.6 + 8.3 });

  return (
    <div className="space-y-3">
      {signIn}
      {/* The guide's 「어디부터 손대나」 section, straight from the lobby: which cell you fill first is most of the
          difficulty, so it is worth one line above the maps. Drop the NEW badge once it is no longer new. */}
      <Link href="/puzzle-snug/guide#order"
        className="flex items-center gap-2.5 rounded-[20px] border border-[#b49bff]/35 bg-[linear-gradient(135deg,rgba(180,155,255,0.2),rgba(10,13,44,0.8))] px-3.5 py-3 transition active:scale-[0.99]">
        <BookOpen size={18} className="shrink-0 text-[#d9ccff]" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="shrink-0 rounded-full bg-[#ff4d5e] px-1.5 py-[3px] text-[9px] font-black leading-none tracking-[0.08em] text-white">NEW</span>
            <span className="min-w-0 truncate text-[13px] font-black text-white">{t('guideNewTitle')}</span>
          </span>
          <span className="mt-0.5 block break-keep text-[11px] leading-4 text-white/55">{t('guideNewBody')}</span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-white/40" />
      </Link>
      <section className="rounded-[24px] border border-white/10 bg-[#0a0d2c]/75 p-3 sm:p-4">
        {/* the days: newest first, sideways */}
        <div className="-mx-3 mb-3 sm:-mx-4">
          <p className="mb-1.5 flex items-center gap-1.5 px-3 text-[11px] font-black tracking-[0.06em] text-[#b49bff] sm:px-4"><CalendarDays size={12} />{t('dayStrip')}</p>
          <div className="ps-days flex snap-x gap-1.5 overflow-x-auto px-3 pb-1 sm:px-4" role="tablist" aria-label={t('dayStrip')} data-snug-days>
            {strip.map((d) => {
              const on = d.day === (past ?? lobby.day);
              return (
                <button key={d.day} type="button" role="tab" aria-selected={on} onClick={() => pickDay(d.day)}
                  className={`flex min-w-[68px] shrink-0 snap-start flex-col items-center rounded-2xl border px-2.5 py-1.5 transition active:scale-95 ${on ? 'border-transparent bg-[#b49bff] text-[#140f33] shadow-[0_0_18px_rgba(180,155,255,0.35)]' : 'border-white/12 bg-white/[0.03] text-white/80'}`}>
                  <span className="text-[13px] font-black leading-4">{d.day === lobby.day ? t('dayToday') : dayLabel(d.day)}</span>
                  <span className={`mt-0.5 text-[10px] font-bold leading-3 ${on ? 'text-[#140f33]/70' : d.free ? 'text-[#cfd8ff]/75' : 'text-white/35'}`}>{t('dayFreeShort', { n: d.free })}</span>
                  {signedIn && d.mine > 0 && <span className={`mt-0.5 flex items-center gap-0.5 text-[10px] font-black leading-3 ${on ? 'text-[#5a3a00]' : 'text-[#ffd76a]'}`}><Crown size={9} />{t('dayMineShort', { n: d.mine })}</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-black tracking-[-0.03em] text-white">{isToday ? t('todayTitle') : t('dayTitle', { day: dayLabel(past ?? '') })}</h2>
          {free !== null && <p className="text-[11.5px] font-bold text-white/55">{t('todayFree', { n: free })}</p>}
        </div>
        {!isToday && <p className="mb-1 text-[11px] leading-4 text-white/45">{t('dayNote')}</p>}
        {/* the chart */}
        {!shownMaps ? (
          <div className="flex aspect-square w-full items-center justify-center">{dayErr ? <p className="text-[12px] text-white/45">{t('dayEmpty')}</p> : <div className="ps-orbit-loader" />}</div>
        ) : (
        <div className="relative mx-auto aspect-[1/1] w-full max-w-[460px]">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
            {maps.map((m, i) => i + 1 < maps.length && (i + 1) % cols !== 0 && (() => { const a = pos(i), b = pos(i + 1); return <line key={`h${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#8f7dff" strokeWidth=".25" strokeDasharray="1 1.2" opacity=".5" />; })())}
            {maps.map((m, i) => i + cols < maps.length && i % 2 === 0 && (() => { const a = pos(i), b = pos(i + cols); return <line key={`v${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#8f7dff" strokeWidth=".25" strokeDasharray="1 1.2" opacity=".35" />; })())}
          </svg>
          {maps.map((m, i) => {
            const p = pos(i);
            const st = mapState(m);
            const on = m.id === selected;
            return (
              <button key={m.id} type="button" onClick={() => onSelect(on ? null : m.id)} aria-pressed={on}
                aria-label={t('mapAria', { slot: m.slot, state: t(`state.${st}`) })}
                className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-2xl px-0.5 pb-0.5 transition active:scale-95 ${on ? 'bg-white/10 ring-1 ring-[#b49bff]' : ''}`}
                style={{ left: `${p.x}%`, top: `${p.y}%`, width: '19%' }}>
                <span className="relative">
                  <World m={m} size={44} on={on} />
                  {m.holder && !m.hole && <span className="absolute -bottom-0.5 -right-1"><Stone name={m.holder} size={17} stone={m.stone} /></span>}
                  {st === 'mine' && <Crown size={13} className="absolute -top-1 left-1/2 -translate-x-1/2 fill-[#ffd23e] text-[#7a4a00]" />}
                </span>
                <span className="mt-[-2px] font-mono text-[9.5px] font-black leading-3 text-white/75">#{m.slot}</span>
                <span className={`font-mono text-[9px] font-bold leading-3 ${m.holderMs ? 'text-[#cfc4ff]' : 'text-white/35'}`}>{m.holderMs ? fmtMs(m.holderMs) : t('noOwnerShort')}</span>
              </button>
            );
          })}
        </div>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10.5px] font-bold text-white/55">
          <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-[#dfe5ff]" />{t('legendFree')}</span>
          <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-[#8f78ff]" />{t('legendSteal')}</span>
          <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-[#ffc43d]" />{t('legendMine')}</span>
          <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-[#4a4f72]" />{t('legendTried')}</span>
        </div>
      </section>

      <div ref={cardRef} className="scroll-mt-20">{sel && <MapCard t={t} m={sel} signedIn={signedIn} busy={busy} onStart={onStart} onClose={() => onSelect(null)} />}</div>

      {lobby.lost.length > 0 && (
        <section className="rounded-[20px] border border-[#ff5c7a]/30 bg-[#2a0d1f]/60 p-3.5">
          <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-black text-[#ff9db0]"><Swords size={14} />{t('lostTitle')}</h3>
          <ul className="space-y-1.5">
            {lobby.lost.slice(0, 5).map((l) => (
              <li key={`${l.map}-${l.at}`} className="flex items-center gap-2 text-[12px] text-white/75">
                <span className="font-mono font-black text-white">#{l.slot}</span>
                <span className="min-w-0 flex-1 truncate">{t('lostLine', { name: l.taker, time: fmtMs(l.ms) })}</span>
                <span className="text-[10.5px] text-white/40">{whenLabel(l.at)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-4 text-white/45">{t('lostNote')}</p>
        </section>
      )}

      {holes.length > 0 && (
        <section className="ps-hole-card rounded-[20px] p-3.5">
          <h3 className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-[#e6d2ff]"><Flame size={14} />{isToday ? t('holesToday') : t('holesDay', { day: dayLabel(past ?? '') })}</h3>
          <ul className="space-y-1">
            {holes.map((h) => <li key={h.map} className="flex items-center gap-2 text-[12px] text-white/80"><span className="font-mono font-black">#{h.slot}</span><span className="min-w-0 flex-1 truncate">{h.holder}</span><span className="font-mono text-[#d9c6ff]">{fmtMs(h.ms)}</span></li>)}
          </ul>
        </section>
      )}

      <section className="rounded-[20px] border border-white/10 bg-[#0a0d2c]/75 p-3.5">
        <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-black text-white"><Search size={13} className="text-[#b49bff]" />{t('olderTitle')}</h3>
        <div className="mb-2.5 flex gap-1.5">
          {(['steal', 'free', 'mine'] as SnugFilter[]).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`rounded-full border px-3 py-1 text-[11.5px] font-black transition ${filter === f ? 'border-transparent bg-[#b49bff] text-[#140f33]' : 'border-white/12 text-white/65'}`}>{t(`filter.${f}`)}</button>
          ))}
        </div>
        {filter === 'steal' && <p className="mb-1 break-keep text-[11px] leading-4 text-white/45">{t('stealNote')}</p>}
        {!older ? <p className="py-4 text-center text-[12px] text-white/40">…</p> : older.maps.length === 0 ? <p className="py-4 text-center text-[12px] text-white/45">{filter === 'steal' ? t('stealEmpty') : t('olderEmpty')}</p> : (
          <SlideList name={`snug-${filter}`} order={older.maps.map((m) => m.id).join()} className="divide-y divide-white/[0.06]">
            {older.maps.map((m) => (
              <li key={m.id} data-map={m.id}>
                <button type="button" onClick={() => choose(m.id)} className="flex w-full items-center gap-2.5 py-2 text-left">
                  <World m={m} size={30} on={m.id === selected} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-black text-white">{t('mapNo', { day: m.day.slice(5).replace('-', '/'), slot: m.slot })}</span>
                    <span className="block truncate text-[11px] text-white/50">{m.holder ? t('ownerLine', { name: m.holder, time: fmtMs(m.holderMs ?? 0) }) : t('noOwner')}</span>
                  </span>
                  {m.holder && <Stone name={m.holder} size={22} stone={m.stone} />}
                </button>
              </li>
            ))}
          </SlideList>
        )}
        {older && older.maps.length > 0 && (
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
            <span className="font-mono text-[11px] font-bold text-white/40">{t('shownOf', { n: older.maps.length, total: older.total })}</span>
            {older.maps.length < older.total && (
              <button type="button" onClick={() => void loadMore()} disabled={moreBusy}
                className="flex items-center gap-1 rounded-full border border-white/15 px-3.5 py-1.5 text-[12px] font-black text-white/80 transition active:scale-95 disabled:opacity-50">
                <ChevronDown size={14} />{t('more')}
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/** The chosen map: who owns it, the time to beat, my run, and the one button. */
function MapCard({ t, m, signedIn, busy, onStart, onClose }: { t: T; m: SnugMap; signedIn: boolean; busy: boolean; onStart: (m: SnugMap) => void; onClose: () => void }) {
  const st = mapState(m);
  const can = signedIn && (st === 'free' || st === 'steal' || st === 'open');
  return (
    <section className="ps-rise rounded-[22px] border border-[#b49bff]/35 bg-[#120f3e]/90 p-4 shadow-[0_0_40px_rgba(140,110,255,0.18)]">
      <div className="flex items-start gap-3">
        <World m={m} size={56} on />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black tracking-[0.08em] text-[#b49bff]">{m.hole ? t('holeName') : t('mapKicker')}</p>
          <h3 className="text-[19px] font-black tracking-[-0.03em] text-white">{t('mapNo', { day: m.day.slice(5).replace('-', '/'), slot: m.slot })}{m.shape ? ` · ${t(`shape.${m.shape}`)}` : ''}</h3>
          <p className="mt-0.5 text-[12px] text-white/60">{m.hole ? t('pts', { n: 3 }) : t('pts', { n: 1 })}{m.loose ? ` · ${t('piecesN', { n: m.loose })}` : ''}</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-full px-2 py-1 text-[12px] font-bold text-white/45 hover:text-white">✕</button>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-1 py-2">
          <dt className="flex items-center justify-center gap-1 text-[10px] font-bold text-white/50"><Crown size={10} />{t('owner')}</dt>
          <dd className="mt-0.5 flex items-center justify-center gap-1 truncate text-[12.5px] font-black text-white">{m.holder ? <><Stone name={m.holder} size={16} stone={m.stone} /><span className="truncate">{m.holder}</span></> : t('noOwnerShort')}</dd>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-1 py-2">
          <dt className="flex items-center justify-center gap-1 text-[10px] font-bold text-white/50"><Timer size={10} />{t('toBeat')}</dt>
          <dd className="mt-0.5 font-mono text-[15px] font-black text-[#d9ccff]">{m.holderMs ? fmtMs(m.holderMs) : '—'}</dd>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-1 py-2">
          <dt className="flex items-center justify-center gap-1 text-[10px] font-bold text-white/50"><Users size={10} />{t('tries')}</dt>
          <dd className="mt-0.5 font-mono text-[15px] font-black text-white">{m.attempts}<span className="text-[11px] text-white/45"> · {t('stealsN', { n: m.takeovers })}</span></dd>
        </div>
      </dl>
      {st === 'cleared' || st === 'failed' ? (
        <p className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] py-2.5 text-[12.5px] font-bold text-white/65"><Lock size={13} />{st === 'cleared' ? t('triedClear', { time: fmtMs(m.myMs ?? 0) }) : t('triedFail')}</p>
      ) : st === 'mine' ? (
        <p className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-[#ffc43d]/12 py-2.5 text-[12.5px] font-black text-[#ffd76a]"><Trophy size={13} />{t('yoursNote')}</p>
      ) : (
        <>
          <button type="button" disabled={!can || busy} onClick={() => onStart(m)}
            className="ps-cta mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-[#140f33] transition active:scale-[0.98] disabled:opacity-40">
            <Play size={17} className="fill-current" />{st === 'open' ? t('resume') : st === 'steal' ? t('startSteal') : t('startClaim')}
          </button>
          <p className="mt-2 text-center text-[11px] leading-4 text-white/50">{st === 'open' ? t('resumeNote') : t('onceNote')}</p>
        </>
      )}
    </section>
  );
}
