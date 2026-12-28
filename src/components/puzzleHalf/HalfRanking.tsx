"use client";

// 오늘의 하프: the ranking card of the lobby, in three tabs. 오늘: the day so far, with yesterday's first three. 누적: the
// points of every day added up (1st to 10th of a day get 10 to 1, given when the day is settled). 지난 기록: any day that is
// over, with the points each place got. The last two are asked for when their tab is first opened (…_half_points.sql).
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { ChevronLeft, ChevronRight, Crown, Loader2, Trophy } from 'lucide-react';
import { Stone } from '@/components/StoneAvatar';
import { halfDayBoard, halfPoints, type HalfDayBoard, type HalfLobby, type HalfPoints, type HalfPointsRow, type HalfRow } from '@/lib/halfApi';
import { accOf, dayLabel, fmtSecs } from '@/lib/half/share';
import type { HalfT } from './HalfControls';

export const TOP = ['#ffd84a', '#dfe6f2', '#e8a06a'];
const LI = 'flex h-11 items-center gap-2 rounded-xl px-2.5', tone = (me: boolean) => (me ? 'bg-[#3f8cff] text-white' : 'bg-white/[.05]');
const Place = ({ n }: { n: number }) => <span className="w-6 shrink-0 text-center font-mono text-[13px] font-black" style={{ color: TOP[n - 1] ?? 'rgba(255,255,255,.55)' }}>{n}</span>;
/** The points a place of a day is worth: 1st 10 … 10th 1, 0 below. */
export const pointsOf = (rank: number) => Math.max(0, 11 - rank);

export function Rows({ rows, tag, points }: { rows: HalfRow[]; tag?: (r: HalfRow) => string | null; points?: (n: number) => string }) {
  return (
    <ol className="mt-2.5 space-y-1">{rows.map((r, i) => (
      <li key={`${r.rank}-${i}`} className={`${LI} ${tone(r.me)}`}>
        <Place n={r.rank} />
        {r.stone && r.name && <Stone name={r.name} size={26} stone={r.stone} />}
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold">{r.name ?? '—'}</span>
        {points && !!r.points && <span className="shrink-0 rounded-full bg-[#ffd84a] px-2 py-[3px] font-mono text-[11.5px] font-black leading-none text-[#1c1228]" data-half-day-points={r.points}>{points(r.points)}</span>}
        <span className="shrink-0 text-right leading-none"><span className="block font-mono text-[14.5px] font-black tabular-nums">{accOf(r.acc)}</span><span className="mt-1 block font-mono text-[10px] font-bold text-white/50">{tag?.(r) ?? fmtSecs(r.ms)}</span></span>
      </li>))}</ol>
  );
}

function PointRows({ rows, t }: { rows: HalfPointsRow[]; t: HalfT }) {
  return (
    <ol className="mt-2.5 space-y-1">{rows.map((r) => (
      <li key={r.rank} className={`${LI} ${tone(r.me)}`} data-half-points-row={r.rank}>
        <Place n={r.rank} />
        {r.stone && r.name && <Stone name={r.name} size={26} stone={r.stone} />}
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold">{r.name ?? '—'}</span>
        <span className="shrink-0 text-right leading-none"><span className="block font-mono text-[15px] font-black tabular-nums">{t('ptsN', { n: r.points })}</span><span className="mt-1 flex items-center justify-end gap-1 text-[10px] font-bold text-white/55">{r.wins > 0 && <><Crown size={9} fill="currentColor" className={r.me ? '' : 'text-[#ffd84a]'} />{t('winsN', { n: r.wins })} · </>}{t('daysIn', { n: r.days })}</span></span>
      </li>))}</ol>
  );
}

function shift(day: string, by: number) { const x = new Date(`${day}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + by); return x.toISOString().slice(0, 10); }
const Empty = ({ children }: { children: ReactNode }) => <p className="mt-3 break-keep rounded-2xl bg-white/[.05] px-4 py-7 text-center text-[13px] font-bold text-white/55">{children}</p>;
const Wait = () => <Loader2 size={22} className="mx-auto my-14 animate-spin text-white/45" />;

type Tab = 'today' | 'total' | 'days';
export default function HalfRanking({ lobby, t }: { lobby: HalfLobby | null; t: HalfT }) {
  const en = useLocale() === 'en', me = lobby?.me ?? null;
  const [tab, setTab] = useState<Tab>('today');
  const first = lobby?.opensOn ?? null, last = lobby ? shift(lobby.day, -1) : null, past = !!lobby?.past && !!first && !!last && first <= last;
  const mineNow = me?.over && me.rank ? pointsOf(me.rank) : 0;

  return (
    <section className="rounded-[24px] border border-white/[.08] bg-white/[.05] p-4" data-half-ranking={tab}>
      <h2 className="flex items-baseline justify-between text-[15px] font-black"><span className="flex items-center gap-1.5"><Trophy size={16} className="text-[#ffd84a]" />{t('dailyRanking')}</span>{tab === 'today' && lobby && <span className="text-[12px] font-bold text-white/45">{t('playersN', { n: lobby.players })}</span>}</h2>
      {past && (
        <div role="tablist" aria-label={t('dailyRanking')} className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-black/25 p-1">
          {(['today', 'total', 'days'] as const).map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} data-half-tab={k} onClick={() => setTab(k)} className={`h-10 rounded-xl text-[13px] font-black transition ${tab === k ? 'bg-[#ffd84a] text-[#1c1228]' : 'text-white/65'}`}>{t(`tab.${k}`)}</button>)}
        </div>)}

      {tab === 'today' && <>
        {lobby?.ranking.length ? <Rows rows={lobby.ranking} /> : <Empty>{t(lobby && !lobby.open ? 'noRankingYet' : 'noRanking')}</Empty>}
        {me?.over && me.rank && me.rank > 20 && <div className="mt-1 border-t border-dashed border-white/15 pt-1"><Rows rows={[{ rank: me.rank, name: t('me'), stone: null, err: me.err, acc: me.acc ?? 0, ms: me.ms, me: true }]} /></div>}
        {!!lobby?.yesterday.length && <div className="mt-3 border-t border-white/10 pt-2.5"><p className="text-[12px] font-black text-white/55">{t('yesterday')}</p><Rows rows={lobby.yesterday} /></div>}
        <p className="mt-2.5 break-keep text-[11.5px] leading-[17px] text-white/45">{t('rankNote')}</p>
      </>}
      {tab === 'total' && lobby && <Total key={lobby.day} t={t} en={en} mineNow={mineNow} />}
      {tab === 'days' && first && last && <Days key={last} t={t} en={en} first={first} last={last} />}
    </section>
  );
}

function Total({ t, en, mineNow }: { t: HalfT; en: boolean; mineNow: number }) {
  const [v, setV] = useState<HalfPoints | 'wait' | 'fail'>('wait');
  const load = useCallback(() => { void halfPoints().then((r) => setV(r.data ?? 'fail')); }, []);
  useEffect(load, [load]);
  if (v === 'wait') return <Wait />;
  if (v === 'fail') return <Again t={t} on={() => { setV('wait'); load(); }} />;
  return (
    <div data-half-total>
      {v.last && <p className="mt-3 text-[12px] font-bold text-white/55">{t('totalUntil', { date: dayLabel(v.last, en), n: v.days })}</p>}
      {v.ranking.length ? <PointRows rows={v.ranking} t={t} /> : <Empty>{t('noTotal')}</Empty>}
      {v.me && v.me.rank > 20 && <div className="mt-1 border-t border-dashed border-white/15 pt-1"><PointRows t={t} rows={[v.me]} /></div>}
      {mineNow > 0 && <p className="mt-2.5 break-keep rounded-xl bg-[#ffd84a]/15 px-3 py-2 text-[12.5px] font-black leading-[18px] text-[#ffd84a]" data-half-pending={mineNow}>{t('pointsPending', { n: mineNow })}</p>}
      <p className="mt-2.5 break-keep text-[11.5px] leading-[17px] text-white/45">{t('totalNote')}</p>
    </div>
  );
}

function Days({ t, en, first, last }: { t: HalfT; en: boolean; first: string; last: string }) {
  const [day, setDay] = useState(last), [boards, setBoards] = useState<Record<string, HalfDayBoard | 'fail'>>({});
  const v = boards[day];
  useEffect(() => {
    if (v) return;
    let live = true;
    void halfDayBoard(day).then((r) => { if (live) setBoards((b) => ({ ...b, [day]: r.data ?? 'fail' })); });
    return () => { live = false; };
  }, [day, v]);
  const step = (by: number, label: string, off: boolean, icon: ReactNode) => <button type="button" aria-label={label} disabled={off} onClick={() => setDay((d) => shift(d, by))} data-half-day-step={by} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 transition active:scale-95 disabled:opacity-25">{icon}</button>;
  return (
    <div data-half-days={day}>
      <div className="mt-3 flex items-center gap-2">
        {step(-1, t('dayBefore'), day <= first, <ChevronLeft size={18} />)}
        <p className="min-w-0 flex-1 text-center" aria-live="polite"><span className="block text-[15px] font-black leading-[19px]">{dayLabel(day, en)}</span>{v && v !== 'fail' && <span className="block text-[11.5px] font-bold leading-[15px] text-white/50">{t('playersN', { n: v.players })}</span>}</p>
        {step(1, t('dayAfter'), day >= last, <ChevronRight size={18} />)}
      </div>
      {!v ? <Wait /> : v === 'fail' ? <Again t={t} on={() => setBoards((b) => { const c = { ...b }; delete c[day]; return c; })} /> : <>
        {v.ranking.length ? <Rows rows={v.ranking} points={(n) => t('plusPts', { n })} /> : <Empty>{t('noDay')}</Empty>}
        {v.me && v.me.rank > 20 && <div className="mt-1 border-t border-dashed border-white/15 pt-1"><Rows rows={[v.me]} /></div>}
        {!v.settled && <p className="mt-2.5 break-keep text-[11.5px] font-bold leading-[17px] text-[#ffd84a]">{t('notSettled')}</p>}
      </>}
    </div>
  );
}

const Again = ({ t, on }: { t: HalfT; on: () => void }) => <div className="py-9 text-center"><p className="text-[13px] font-bold text-white/65">{t('errNetwork')}</p><button type="button" onClick={on} className="mt-3 rounded-full bg-white/10 px-5 py-2.5 text-[13px] font-black">{t('retry')}</button></div>;
