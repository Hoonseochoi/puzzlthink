"use client";

// 3개의 문's result: how far the run got, its odds in everyday terms, the player's records and places, sharing, and
// the day / all-time rankings. The ad sits under the ranking, well away from the buttons.
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { BookOpen, Check, Crown, Link2, RotateCcw, Share2 } from 'lucide-react';
import { Link } from '@/i18n/routing';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import StoneAvatar from '@/components/StoneAvatar';
import KakaoShareButton from '@/components/ui/KakaoShareButton';
import SocialShareButtons from '@/components/ui/SocialShareButtons';
import { MomentCard } from '@/components/MomentShare';
import {
  type TdFinal, type TdMe, type TdRanking, beaten, coinStreak, fmtOneIn, fmtPercent, nextGoal, oneIn, tdMe, tdRanking, topPercent,
} from '@/lib/threeDoors';
import { noteTdPassed } from '@/lib/tdColumnPopup';
import { HellStoneArt, PutStone, TdRoom, type DoorTheme } from './TdArt';
import { TdCurseStone } from './TdIcons';
import { TD_CSS } from './tdStyle';
import { tdCopy } from './copy';

export function shareUrlFor(locale: string, run: string) {
  return `${typeof window === 'undefined' ? 'https://puzzlthink.com' : window.location.origin}/${locale === 'en' ? 'en' : 'ko'}/three-doors/r/${run}`;
}

export default function TdResult({ final, theme, onAgain }: { final: TdFinal; theme: DoorTheme; onAgain: () => void }) {
  const locale = useLocale();
  const en = locale === 'en';
  const c = tdCopy(en);
  const { user } = useAuth();
  const [me, setMe] = useState<TdMe | null>(null);
  const [copied, setCopied] = useState(false);
  const n = final.rooms;
  const x = fmtOneIn(oneIn(n), en);
  const pct = fmtPercent(topPercent(n));
  const coins = coinStreak(n);
  const beat = beaten(n);
  const goal = nextGoal(n);
  const url = shareUrlFor(locale, final.run);
  const uid = user?.id ?? null;
  useEffect(() => { if (uid && final.recorded && n > 0) noteTdPassed(uid); }, [uid, final.recorded, n]); // the column popup's one question, answered
  const newBest = final.recorded && n > 0 && (final.bestBefore === null || n > final.bestBefore);

  useEffect(() => { if (user) void tdMe().then((r) => setMe(r.data ?? null)); }, [user, final.run]);

  const nativeShare = async () => {
    const data = { title: c.shareTitle(n, x), text: c.shareText(n, x, pct), url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
    } catch { return; }
    void copy();
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${c.shareText(n, x, pct)} ${url}`); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* not allowed */ }
  };

  return (
    <div className="td-stage relative min-h-[calc(100svh-56px)] text-white" style={{ '--td-light': '#ff2448' } as React.CSSProperties}>
      <style>{TD_CSS}</style>
      <div className="absolute inset-0 opacity-40"><TdRoom theme={theme} /></div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#2a0610]/70 via-[#07060a]/85 to-[#07060a]" />
      <div className="relative mx-auto max-w-lg px-4 pb-10 pt-6">
        {/* headline */}
        <div className="text-center">
          <div className="td-big mx-auto flex w-fit items-end gap-1">
            <HellStoneArt size={78} />
          </div>
          <p className="mt-1 text-[13px] font-black tracking-[0.04em] text-[#ff6b80]">{c.hellTitle}</p>
          <p className="td-big mt-3 text-[64px] font-black leading-none tracking-[-0.05em] drop-shadow-[0_4px_24px_rgba(255,210,90,.35)]" style={{ animationDelay: '.1s' }}>
            {n}<span className="ml-1 text-[22px] tracking-[-0.02em] text-white/70">{en ? (n === 1 ? 'room' : 'rooms') : '번째 방'}</span>
          </p>
          <p className="mt-2 text-[17px] font-black">{c.resultRooms(n)}</p>
          <p className="mt-0.5 text-xs font-bold text-white/55">{c.resultLead(n)}</p>
          {final.curse && n === 0 && (final.curse.earned || !final.curse.have || final.curse.n >= 2) && (
            <div className={`td-big mx-auto mt-3 flex w-fit max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-left ${final.curse.earned ? 'border-[#ff3355]/70 bg-[#ff3355]/20' : 'border-[#ff3355]/30 bg-black/40'}`} style={{ animationDelay: '.25s' }}>
              <TdCurseStone id="tdres" name={c.curseName} size={final.curse.earned ? 30 : 22} />
              <span className={`break-keep text-[12px] font-black leading-tight ${final.curse.earned ? 'text-[#ffd6dc]' : 'text-[#ff9aa8]'}`}>
                {final.curse.earned ? c.curseEarned : final.curse.have ? c.curseHave(final.curse.n) : c.curseStreak(final.curse.n, final.curse.need - final.curse.n)}
              </span>
              {!final.curse.have && (
                <span className="flex shrink-0 gap-0.5" aria-hidden>
                  {Array.from({ length: final.curse.need }, (_, k) => <span key={k} className={`h-1.5 w-1.5 rounded-full ${k < final.curse!.n ? 'bg-[#ff3355]' : 'bg-white/15'}`} />)}
                </span>
              )}
            </div>
          )}
          {newBest && <p className="td-big mx-auto mt-3 w-fit rounded-full bg-[#ffd25e] px-3 py-1 text-xs font-black text-[#3a2600]" style={{ animationDelay: '.3s' }}>{c.newBest}</p>}
        </div>

        {/* odds */}
        {n > 0 && (
          <div className="mt-5 overflow-hidden rounded-[22px] border border-[#ffd25e]/30 bg-black/45 shadow-[0_0_40px_rgba(255,200,80,.12)] backdrop-blur">
            <div className="grid grid-cols-2 divide-x divide-white/10 text-center">
              <div className="px-3 py-3.5">
                <p className="text-[10px] font-bold text-white/50">{c.oddsLabel}</p>
                <p className={`${c.oneIn(x).length > 8 ? 'text-[22px]' : 'text-[28px]'} break-all font-black leading-tight text-[#ffe27a]`}>{c.oneIn(x)}</p>
              </div>
              <div className="px-3 py-3.5">
                <p className="text-[10px] font-bold text-white/50">{c.topLabel}</p>
                <p className={`${pct.length > 6 ? 'text-[20px]' : 'text-[28px]'} break-all font-black leading-tight text-white`}>{pct}%</p>
              </div>
            </div>
            <ul className="space-y-1.5 border-t border-white/10 px-4 py-3 text-[13px] font-bold leading-snug text-white/85">
              {coins >= 1 && <li className="flex gap-2"><span aria-hidden>🪙</span>{c.coin(coins)}</li>}
              {beat && <li className="flex gap-2"><span aria-hidden>🎰</span>{c.beat(beat[en ? 'en' : 'ko'], fmtOneIn(beat.x, en))}</li>}
              {goal && <li className="flex gap-2 text-white/55"><span aria-hidden>🚪</span>{c.next(goal.m[en ? 'en' : 'ko'], goal.rooms)}</li>}
            </ul>
            {/* 읽을거리 (운과 확률 articles): the card's last line, away from both ads. */}
            <nav data-play-hide="articles" aria-label={c.readsLabel} className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 border-t border-white/10 px-4 py-2.5 text-[11.5px] font-bold text-white/55">
              <BookOpen size={13} className="text-[#ffd25e]" />
              <Link href="/game-theory/three-doors-odds" className="underline decoration-white/25 underline-offset-4 hover:text-white">{c.readsOdds}</Link>
              <span className="text-white/25">·</span>
              <Link href="/game-theory/monty-hall-problem" className="underline decoration-white/25 underline-offset-4 hover:text-white">{c.readsMonty}</Link>
            </nav>
          </div>
        )}

        {/* what the doors hid */}
        <div className="mt-4 flex items-end justify-center gap-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`flex flex-col items-center gap-1 ${i === final.picked ? '' : 'opacity-70'}`}>
              {i === final.hell ? <HellStoneArt size={i === final.picked ? 46 : 36} /> : <PutStone size={36} />}
              <span className={`text-[10px] font-black ${i === final.picked ? 'text-[#ff6b80]' : 'text-white/40'}`}>{i === final.picked ? (en ? 'your pick' : '내 선택') : `${i + 1}`}</span>
            </div>
          ))}
        </div>

        {/* the result's one medium banner in 다시 도전's place, 다시 도전 under it (owner, 12/20) */}
        <ResultAd placement="puzzle" className="mt-1" />

        {/* again + share */}
        <button type="button" onClick={onAgain} autoFocus
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ffd25e] py-4 text-[17px] font-black text-[#2a1c00] shadow-[0_8px_30px_rgba(255,200,80,.35)] transition active:scale-[.98]">
          <RotateCcw size={19} />{c.again}
        </button>
        <GuideNudge path="/three-doors" lost={n === 0} className="mt-3" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <KakaoShareButton className="min-h-[44px] !gap-1 !px-1 whitespace-nowrap max-[379px]:!text-[11px] [&>svg]:shrink-0" label={c.kakao} get={() => ({ title: c.shareTitle(n, x), description: c.shareText(n, x, pct), imageUrl: `/api/three-doors/${final.run}?l=${en ? 'en' : 'ko'}`, url, buttonTitle: c.shareButton, kind: 'play' })} />
          <SocialShareButtons inline url={url} text={c.shareTitle(n, x)} buttonClassName="min-h-[44px] !gap-1 !px-1 whitespace-nowrap max-[379px]:!text-[11px] [&>svg]:shrink-0" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => void nativeShare()} className="flex items-center justify-center gap-1.5 rounded-[10px] bg-white/10 px-3 py-2.5 text-xs font-black ring-1 ring-white/15 active:scale-[.98]"><Share2 size={15} />{c.share}</button>
          <button type="button" onClick={() => void copy()} className="flex items-center justify-center gap-1.5 rounded-[10px] bg-white/10 px-3 py-2.5 text-xs font-black ring-1 ring-white/15 active:scale-[.98]">{copied ? <Check size={15} /> : <Link2 size={15} />}{copied ? c.copied : c.copy}</button>
        </div>
        <GameReviews game="three_doors" className="mt-4" />
        {/* 「SNS에 공유해 주세요!」 below the ad and the buttons (MomentShare): a new best */}
        {newBest && <MomentCard className="mt-4" moment={{ kind: 'record', game: 'three-doors', url, text: `${c.shareTitle(n, x)} · ${c.newBest}` }} />}

        {/* records */}
        {user ? (
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[[c.best, me?.best ? c.rooms(me.best) : '—'], [c.rankDay, me?.rankDay ? `#${me.rankDay}` : '—'], [c.rankAll, me?.rankAll ? `#${me.rankAll}` : '—']].map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-2.5">
                <p className="text-[10px] font-bold text-white/50">{k}</p>
                <p className="mt-0.5 text-[15px] font-black">{v}</p>
              </div>
            ))}
            {!final.ranked && me && <p className="col-span-3 text-[11px] font-bold text-white/50">{c.capped(me.cap)}</p>}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 text-center">
            <p className="text-xs font-bold text-white/70">{c.guest}</p>
            <div className="mt-2.5 flex justify-center"><AuthButton source="other" /></div>
          </div>
        )}

        {/* the ranking (after the records, as before). Its old second unit at the very end went: one ad per screen. */}
        <TdRankingBoard className="mt-8" highlight={final.run} />
      </div>
    </div>
  );
}

/** Today's and the all-time ranking (best run per player; ties: who reached the room first). */
export function TdRankingBoard({ className = '', highlight }: { className?: string; highlight?: string }) {
  const en = useLocale() === 'en';
  const c = tdCopy(en);
  const [period, setPeriod] = useState<'day' | 'all'>('day');
  const [data, setData] = useState<Record<string, TdRanking | null>>({});
  useEffect(() => {
    let alive = true;
    void tdRanking(period, 20).then((r) => { if (alive) setData((d) => ({ ...d, [period]: r.data ?? { rows: [], total: 0, me: null } })); });
    return () => { alive = false; };
  }, [period, highlight]);
  const board = data[period];
  return (
    <section className={`rounded-[22px] border border-white/10 bg-black/40 p-4 backdrop-blur ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-[15px] font-black"><Crown size={16} className="text-[#ffd25e]" />{c.ranking}</h2>
        <div role="tablist" className="flex rounded-full bg-white/[0.06] p-0.5">
          {(['day', 'all'] as const).map((p) => (
            <button key={p} type="button" role="tab" aria-selected={period === p} onClick={() => setPeriod(p)}
              className={`rounded-full px-3 py-1 text-[11px] font-black ${period === p ? 'bg-[#ffd25e] text-[#2a1c00]' : 'text-white/60'}`}>{p === 'day' ? c.day : c.all}</button>
          ))}
        </div>
      </div>
      {!board ? <div className="mt-3 h-40 animate-pulse rounded-2xl bg-white/[0.04]" /> : board.rows.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-white/[0.04] px-4 py-6 text-center text-xs font-bold text-white/50">{c.rankEmpty}</p>
      ) : (
        <ol className="mt-3 space-y-1">
          {board.rows.map((r) => (
            <li key={r.rank} className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] ${board.me?.rank === r.rank ? 'bg-[#ffd25e]/15 ring-1 ring-[#ffd25e]/50' : r.rank <= 3 ? 'bg-white/[0.07]' : ''}`}>
              <span className="w-6 text-center font-mono text-xs font-black" style={{ color: r.rank === 1 ? '#ffd25e' : r.rank === 2 ? '#dfe3ea' : r.rank === 3 ? '#e09a5c' : 'rgba(255,255,255,.5)' }}>{r.rank === 1 ? <Crown size={15} className="mx-auto" /> : r.rank}</span>
              <StoneAvatar name={r.nickname ?? 'Player'} size={24} />
              <span className="min-w-0 flex-1 truncate font-bold">{r.nickname ?? (en ? 'Player' : '플레이어')}</span>
              <span className="font-mono text-xs font-black text-[#ffe27a]">{c.rooms(r.rooms)}</span>
            </li>
          ))}
          {board.me && board.me.rank > board.rows.length && (
            <li className="mt-2 flex items-center gap-2.5 rounded-xl bg-[#ffd25e]/15 px-2.5 py-2 text-[13px] ring-1 ring-[#ffd25e]/50">
              <span className="w-6 text-center font-mono text-xs font-black">{board.me.rank}</span>
              <span className="min-w-0 flex-1 truncate font-bold">{c.me}</span>
              <span className="font-mono text-xs font-black text-[#ffe27a]">{c.rooms(board.me.rooms)}</span>
            </li>
          )}
        </ol>
      )}
      <p className="mt-3 text-[10.5px] font-bold leading-relaxed text-white/40">{c.rankNote}</p>
    </section>
  );
}

