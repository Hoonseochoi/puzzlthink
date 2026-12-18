"use client";

// 주차장 뺏기: the lot list — 새로운 맵 by level (today's new lots left), the lot you hold for 30 minutes, the lots you
// lost, and every lot as a card with a small neon picture of its board, its owner's stone and the count to beat.
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Clock, Crown, Flame, Loader2, Lock, MapPin, Sparkles, Swords, Timer, X } from 'lucide-react';
import { Stone } from '@/components/StoneAvatar';
import { LEVELS, parse, type Level } from '@/lib/parking';
import { fmtClock, type ParkFilter, type ParkLobby, type ParkLot, type ParkLost } from '@/lib/parkingApi';
import { NEON, flatOf, neonOf } from './VehicleArt';

const FILTERS: ParkFilter[] = ['all', 'steal', 'free', 'mine', 'special'];
const LEVEL_TONE: Record<Level, { c: string; bg: string }> = {
  easy: { c: '#7bffcf', bg: 'rgba(123,255,207,0.12)' },
  normal: { c: '#3ee8ff', bg: 'rgba(62,232,255,0.12)' },
  hard: { c: '#ff6bd6', bg: 'rgba(255,107,214,0.13)' },
};
export const levelTone = (lv: Level, special = false) => (special ? { c: '#fff36b', bg: 'rgba(255,243,107,0.14)' } : LEVEL_TONE[lv]);

/** A lot's board as a small neon picture (no art, no motion: lists can hold many). */
export function MiniLot({ board, special = false, size = '100%' }: { board: string; special?: boolean; size?: string | number }) {
  const vs = parse(board) ?? [];
  const gid = special ? 'pkm-holo' : 'pkm-hyper';
  return (
    <svg viewBox="-6 -6 112 102" width={size} aria-hidden className="block">
      <defs>
        <linearGradient id="pkm-hyper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#ffd6e8" /></linearGradient>
        <linearGradient id="pkm-holo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5ef1ff" /><stop offset="0.35" stopColor="#ff6bf0" /><stop offset="0.7" stopColor="#fff36b" /><stop offset="1" stopColor="#7bff9e" /></linearGradient>
      </defs>
      <rect x="-5" y="-5" width="100" height="100" rx="7" fill="#070910" stroke="#243049" strokeWidth="1" />
      <rect x="0" y="0" width="90" height="90" rx="3" fill="#0e1322" />
      {[15, 30, 45, 60, 75].map((x) => <line key={x} x1={x} y1="1" x2={x} y2="89" stroke={NEON.cyan} strokeOpacity="0.13" strokeWidth="0.6" />)}
      {[15, 30, 45, 60, 75].map((y) => <line key={`h${y}`} x1="1" y1={y} x2="89" y2={y} stroke={NEON.magenta} strokeOpacity="0.08" strokeWidth="0.6" />)}
      <rect x="0" y="30" width="104" height="15" fill={NEON.yellow} opacity="0.06" />
      <path d="M92 31 v13" stroke={NEON.magenta} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M96 34.5 l3 3 l-3 3" fill="none" stroke={NEON.yellow} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      {Array.from(board).map((ch, i) => ch === '#' && (
        <rect key={i} x={(i % 6) * 15 + 2.5} y={Math.floor(i / 6) * 15 + 2.5} width="10" height="10" rx="2" fill="#1a2030" stroke={NEON.yellow} strokeOpacity="0.55" strokeWidth="0.8" />
      ))}
      {vs.map((v) => {
        const x = (v.horiz ? v.pos : v.lane) * 15 + 1.6, y = (v.horiz ? v.lane : v.pos) * 15 + 1.6;
        const w = (v.horiz ? v.len : 1) * 15 - 3.2, h = (v.horiz ? 1 : v.len) * 15 - 3.2;
        const hyper = v.id === 'a';
        return (
          <g key={v.id}>
            {hyper && <rect x={x - 1.5} y={y - 1.5} width={w + 3} height={h + 3} rx="5" fill="#ff7ab8" opacity="0.28" />}
            <rect x={x} y={y} width={w} height={h} rx={v.len === 1 ? 5 : 3.5} fill={hyper ? `url(#${gid})` : flatOf(v.id)}
              stroke={hyper ? '#ffd9bd' : neonOf(v.id)} strokeOpacity={hyper ? 1 : 0.7} strokeWidth={hyper ? 1.1 : 0.8} />
          </g>
        );
      })}
    </svg>
  );
}

/** "Remaining time" of a claim, ticking every second; calls onEnd once when it reaches zero. */
export function useCountdown(expiresAt: string | null, skew: number, onEnd?: () => void) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!expiresAt) { setLeft(null); return; } // eslint-disable-line react-hooks/set-state-in-effect
    const end = new Date(expiresAt).getTime();
    let fired = false;
    const tick = () => {
      const ms = end - (Date.now() + skew);
      setLeft(Math.max(0, ms));
      if (ms <= 0 && !fired) { fired = true; onEnd?.(); }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt, skew]); // eslint-disable-line react-hooks/exhaustive-deps
  return left;
}

type Props = {
  lobby: ParkLobby | null; lots: ParkLot[] | null; total: number; filter: ParkFilter; signedIn: boolean; busy: Level | 'claim' | null; skew: number;
  lostNew: ParkLost[];
  onFilter: (f: ParkFilter) => void; onNew: (lv: Level) => void; onOpen: (lot: ParkLot) => void; onResume: () => void; onDrop: () => void;
  onLostSeen: () => void; onTakeBack: (lot: number) => void; onMore: (() => void) | null; signIn: React.ReactNode;
};

export default function ParkingLobby({ lobby, lots, total, filter, signedIn, busy, skew, lostNew, onFilter, onNew, onOpen, onResume, onDrop, onLostSeen, onTakeBack, onMore, signIn }: Props) {
  const t = useTranslations('Parking');
  const claimLeft = useCountdown(lobby?.claim?.expiresAt ?? null, skew);
  const allSold = !!lobby && LEVELS.every((lv) => lobby.left[lv] <= 0);
  const lvName = (lv: Level) => t(`level.${lv}`);

  return (
    <div className="space-y-3">
      {/* lots I lost */}
      {lostNew.length > 0 && (
        <section className="pk-shake rounded-[20px] border border-[#ff2d55]/45 bg-[linear-gradient(135deg,rgba(255,45,85,0.18),rgba(20,10,20,0.9))] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[14px] font-black text-[#ff8aa3]"><Flame size={15} />{t('lostTitle', { n: lostNew.length })}</h2>
            <button type="button" onClick={onLostSeen} aria-label={t('close')} className="rounded-lg p-1 text-white/50 hover:text-white"><X size={16} /></button>
          </div>
          <ul className="mt-2 space-y-1.5">
            {lostNew.slice(0, 4).map((l) => (
              <li key={`${l.lot}-${l.at}`} className="flex items-center gap-2 rounded-xl bg-black/30 px-2.5 py-2">
                <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-white/85">{t('lostItem', { lot: l.lot, level: lvName(l.level), name: l.taker, n: l.moves })}</span>
                <span className="shrink-0 font-mono text-[11px] font-black text-[#ff8aa3]">−{l.points}{t('pt')}</span>
                <button type="button" onClick={() => onTakeBack(l.lot)} className="shrink-0 rounded-lg bg-[#ff2d55] px-2.5 py-1 text-[11.5px] font-black text-white active:scale-95">{t('takeBack')}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* the lot I hold for 30 minutes */}
      {lobby?.claim && (
        <section className={`flex items-center gap-3 rounded-[20px] border p-3 ${lobby.claim.special ? 'pk-sp-card border-transparent' : 'border-[#3ee8ff]/40 bg-[#3ee8ff]/[0.07]'}`}>
          <div className="w-[64px] shrink-0"><MiniLot board={lobby.claim.board} special={lobby.claim.special} /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black text-[#3ee8ff]">{t('claimTitle')}</p>
            <p className="truncate text-[14px] font-black text-white">#{lobby.claim.id} · {lvName(lobby.claim.level)} {lobby.claim.special && <span className="text-[#fff36b]">✦ {t('special')}</span>}</p>
            <p className={`flex items-center gap-1 font-mono text-[13px] font-black ${claimLeft !== null && claimLeft < 300_000 ? 'pk-countdown-low text-[#ff5c7a]' : 'text-white/80'}`}><Timer size={13} />{claimLeft === null ? '—' : fmtClock(claimLeft)}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-1.5">
            <button type="button" onClick={onResume} className="rounded-xl bg-[#3ee8ff] px-3 py-2 text-[12.5px] font-black text-[#04131a] active:scale-95">{t('resume')}</button>
            <button type="button" onClick={onDrop} className="rounded-xl border border-white/15 px-3 py-1.5 text-[11.5px] font-bold text-white/60 active:scale-95">{t('drop')}</button>
          </div>
        </section>
      )}

      {/* 새로운 맵 */}
      <section className="rounded-[22px] border border-white/10 bg-[#0c0f18]/90 p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-[15px] font-black text-white"><MapPin size={15} className="text-[#ffd23e]" />{t('newTitle')}</h2>
          <span className="text-[10.5px] font-bold text-white/45">{t('newRule')}</span>
        </div>
        <p className="mt-0.5 text-[11.5px] font-bold leading-5 text-white/55">{t('newDesc')}</p>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {LEVELS.map((lv) => {
            const left = lobby?.left[lv] ?? null;
            const sold = left !== null && left <= 0;
            const tone = levelTone(lv);
            return (
              <button key={lv} type="button" data-level={lv} disabled={!lobby || sold || !!busy || !!lobby?.claim} onClick={() => onNew(lv)}
                className="group relative overflow-hidden rounded-2xl border px-2 pb-2.5 pt-2 text-left transition active:scale-[0.97] disabled:active:scale-100"
                style={{ borderColor: sold ? 'rgba(255,255,255,0.08)' : `${tone.c}66`, background: sold ? 'rgba(255,255,255,0.03)' : tone.bg }}>
                <span className="flex items-center justify-between">
                  <span className="text-[14px] font-black" style={{ color: sold ? 'rgba(255,255,255,0.35)' : tone.c }}>{lvName(lv)}</span>
                  <span className="rounded-full bg-black/40 px-1.5 py-0.5 font-mono text-[10px] font-black text-white/80">{t('ptN', { n: lv === 'easy' ? 1 : lv === 'normal' ? 2 : 3 })}</span>
                </span>
                <span className="mt-1.5 block font-mono text-[11px] font-bold text-white/60">{busy === lv ? <Loader2 size={12} className="animate-spin" /> : sold ? t('soldOut') : left === null ? '—' : t('leftN', { n: left })}</span>
                <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${((left ?? 0) / 10) * 100}%`, background: tone.c }} />
                </span>
                {lv === 'hard' && !sold && <Sparkles size={12} className="pk-sparkle absolute right-1.5 top-7 text-[#fff36b]" />}
              </button>
            );
          })}
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-[#fff36b]/85"><Sparkles size={12} />
          {lobby?.special?.owned ? t('specialOwned', { name: lobby.special.holder ?? '' }) : lobby?.special ? t('specialHidden') : t('specialHint')}
        </p>
        {allSold && (
          <button type="button" onClick={() => onFilter('steal')} className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#ff2d55] py-2.5 text-[13px] font-black text-white active:scale-[0.98]">
            <Swords size={15} />{t('soldOutCta')}
          </button>
        )}
        {!signedIn && <div className="mt-2.5">{signIn}</div>}
      </section>

      {/* a lot worth stealing */}
      {filter === 'all' && lobby?.pick && (
        <button type="button" onClick={() => onOpen(lobby.pick!)} className="flex w-full items-center gap-3 rounded-[20px] border border-[#ffd23e]/35 bg-[linear-gradient(120deg,rgba(255,210,62,0.12),rgba(12,15,24,0.9))] p-3 text-left active:scale-[0.99]">
          <div className="w-[58px] shrink-0"><MiniLot board={lobby.pick.board} special={lobby.pick.special} /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-black text-[#ffd23e]">{t('pickTitle')}</p>
            <p className="truncate text-[13px] font-black text-white">{t('pickLead', { name: lobby.pick.holder ?? '', n: lobby.pick.holderMoves ?? 0, min: lobby.pick.min })}</p>
          </div>
          <span className="shrink-0 rounded-xl bg-[#ffd23e] px-3 py-2 text-[12px] font-black text-[#1d1606]">{t('cardSteal', { n: Math.max(1, (lobby.pick.holderMoves ?? 1) - 1) })}</span>
        </button>
      )}

      {/* filters */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
        {FILTERS.map((f) => {
          const on = f === filter;
          const n = lobby?.counts[f];
          return (
            <button key={f} type="button" role="tab" aria-selected={on} onClick={() => onFilter(f)}
              className={`flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-[12px] font-black transition ${on ? 'border-transparent bg-white text-[#0b0c10]' : 'border-white/12 bg-white/[0.04] text-white/65'}`}>
              {f === 'special' && <Sparkles size={12} className={on ? 'text-[#b04cff]' : 'text-[#fff36b]'} />}{t(`f_${f}`)}
              {n !== undefined && <span className={`font-mono text-[10.5px] ${on ? 'text-black/50' : 'text-white/40'}`}>{n}</span>}
            </button>
          );
        })}
      </div>

      {/* the lots */}
      {lots === null ? (
        <div className="flex h-40 items-center justify-center"><Loader2 className="animate-spin text-white/40" /></div>
      ) : !lots.length ? (
        <p className="rounded-2xl border border-dashed border-white/12 px-4 py-8 text-center text-[12.5px] font-bold text-white/45">{t(`empty_${filter}`)}</p>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {lots.map((lot, i) => <li key={lot.id} className="pk-rise" style={{ animationDelay: `${Math.min(i, 12) * 0.03}s` }}><LotCard lot={lot} onOpen={onOpen} /></li>)}
          </ul>
          {onMore && <button type="button" onClick={onMore} className="w-full rounded-2xl border border-white/12 py-2.5 text-[12.5px] font-black text-white/65">{t('more', { n: total - lots.length })}</button>}
        </>
      )}
    </div>
  );
}

/** One lot in the list. */
export function LotCard({ lot, onOpen }: { lot: ParkLot; onOpen: (lot: ParkLot) => void }) {
  const t = useTranslations('Parking');
  const tone = levelTone(lot.level, lot.special);
  const state = lot.locked ? 'locked' : lot.mine ? 'mine' : lot.myClaim ? 'claim' : lot.claimed ? 'claimed' : !lot.holder ? 'free' : 'steal';
  const cta = state === 'locked' ? t('cardLocked') : state === 'mine' ? t('cardMine') : state === 'claim' ? t('resume') : state === 'claimed' ? t('cardClaimed')
    : state === 'free' ? t('cardFree') : t('cardSteal', { n: Math.max(1, (lot.holderMoves ?? 1) - 1) });
  return (
    <button type="button" data-lot={lot.id} onClick={() => onOpen(lot)} disabled={state === 'claimed'}
      className={`group relative flex w-full flex-col overflow-hidden rounded-[18px] border p-2 text-left transition hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 ${lot.special ? 'pk-sp-card border-transparent' : lot.mine ? 'border-[#ffd23e]/50 bg-[#141208]' : 'border-white/10 bg-[#0c0f18]'}`}>
      <div className="relative">
        <MiniLot board={lot.board} special={lot.special} />
        <span className="absolute left-1 top-1 flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-black backdrop-blur" style={{ color: tone.c, background: 'rgba(0,0,0,0.6)' }}>
          {lot.special && <Sparkles size={10} />}{lot.special ? t('special') : t(`level.${lot.level}`)} · {t('ptN', { n: lot.points })}
        </span>
        {lot.locked && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#ffd23e] text-[#1d1606]"><Lock size={11} strokeWidth={2.8} /></span>}
        {lot.special && <><Sparkles size={13} className="pk-sparkle absolute bottom-2 right-2 text-[#fff36b]" /><Sparkles size={9} className="pk-sparkle absolute left-3 top-8 text-[#5ef1ff]" style={{ animationDelay: '.6s' }} /></>}
        <span className="absolute bottom-1 left-1 rounded-md bg-black/60 px-1 font-mono text-[9.5px] font-bold text-white/55">#{lot.id}</span>
      </div>
      <div className="mt-1.5 flex min-h-[26px] items-center gap-1.5">
        {lot.holder ? <Stone name={lot.holder} size={22} stone={lot.stone} /> : <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-dashed border-white/25 text-[10px] text-white/35">?</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11.5px] font-black text-white/90">{lot.holder ?? t('holderNone')}</span>
          <span className="block font-mono text-[10px] font-bold text-white/45">
            {lot.holderMoves !== null ? <><Crown size={9} className="mr-0.5 inline text-[#ffd23e]" />{t('movesN', { n: lot.holderMoves })} · </> : null}{t('minN', { n: lot.min })}
            {lot.takeovers > 0 && <> · <Swords size={9} className="inline" />{lot.takeovers}</>}
          </span>
        </span>
      </div>
      <span className={`mt-1.5 flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11.5px] font-black ${state === 'steal' ? 'bg-[#ff2d55] text-white' : state === 'free' || state === 'claim' ? 'bg-[#3ee8ff] text-[#04131a]' : state === 'mine' ? 'bg-[#ffd23e]/20 text-[#ffd23e]' : 'bg-white/[0.06] text-white/55'}`}>
        {state === 'steal' && <Swords size={12} />}{state === 'locked' && <Lock size={11} />}{state === 'claimed' && <Clock size={11} />}{cta}
      </span>
    </button>
  );
}
