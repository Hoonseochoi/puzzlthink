"use client";

// The rankings of the lobby. OxRanking has three tabs: 오늘, the day so far with yesterday's first three; 누적, the points of every
// day added up (1st to 10th of a day get 10 to 1, given when the day is closed); 지난 기록, any day that is over, with the points
// each place got. The last two are asked for when their tab is first opened (…_ox_points.sql). OxSoloRows: accuracy plus the bonus.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { ChevronLeft, ChevronRight, Crown, Loader2, Trophy } from 'lucide-react';
import { Stone } from '@/components/StoneAvatar';
import { TOTAL, fmtSecs, pointsOf } from '@/lib/ox/rules';
import { accText, dayBefore, dayLabel } from '@/lib/ox/share';
import { oxDayBoard, oxPoints, type OxDayBoard, type OxLobby, type OxPoints, type OxPointsRow, type OxRow, type OxSoloMe, type OxSoloRow } from '@/lib/oxApi';
import type { OxT } from './OxRun';

/** Rows of today's ranking shown; my own place comes under them when it is further down. */
export const ROWS = 10;
/** … of the other two tabs: all the server sends. */
const LONG = 20;
const TOP = ['#ffd45e', '#dfe6f2', '#e8a06a'];

type Line = { rank: number; name: string | null; stone: string | null; me: boolean };
function Row({ r, main, sub, under, tag }: { r: Line; main: string; sub: ReactNode; under?: string; tag?: ReactNode }) {
  return (
    <li className={`flex h-11 items-center gap-2 rounded-xl px-2.5 ${r.me ? 'bg-[#2f57ff] text-white' : 'bg-white/[.05]'}`} data-ox-row={r.rank}>
      <span className="w-6 shrink-0 text-center font-mono text-[13px] font-black" style={{ color: TOP[r.rank - 1] ?? 'rgba(255,255,255,.55)' }}>{r.rank}</span>
      {r.stone && r.name && <Stone name={r.name} size={26} stone={r.stone} />}
      <span className="min-w-0 flex-1 leading-none"><span className="block truncate text-[13.5px] font-extrabold leading-[17px]">{r.name ?? '—'}</span>{under && <span className="mt-0.5 block truncate text-[10px] font-bold text-white/55">{under}</span>}</span>
      {tag}
      <span className="shrink-0 text-right leading-none"><span className="block font-mono text-[14.5px] font-black tabular-nums">{main}</span><span className="mt-1 flex items-center justify-end gap-1 text-[10px] font-bold text-white/55">{sub}</span></span>
    </li>);
}
const List = ({ children }: { children: ReactNode }) => <ol className="mt-2.5 space-y-1">{children}</ol>;
/** My own row, under the others. */
const Mine = ({ children }: { children: ReactNode }) => <div className="mt-1 border-t border-dashed border-white/15 pt-1">{children}</div>;

export function OxRows({ rows, tag, t }: { rows: OxRow[]; tag?: (r: OxRow) => string | null; t: OxT }) {
  return <List>{rows.map((r, i) => <Row key={`${r.rank}-${i}`} r={r} main={`${r.score}/${TOTAL}`} sub={tag?.(r) ?? (r.ms < 60_000 ? t('secs', { n: fmtSecs(r.ms) }) : fmtSecs(r.ms))}
    tag={!!r.points && <span className="shrink-0 rounded-full bg-[#ffd45e] px-2 py-[3px] font-mono text-[11.5px] font-black leading-none text-[#1a1206]" data-ox-day-points={r.points}>{t('plusPts', { n: r.points })}</span>} />)}</List>;
}
export function OxSoloRows({ rows, t }: { rows: OxSoloRow[]; t: OxT }) {
  return <List>{rows.map((r, i) => <Row key={`${r.rank}-${i}`} r={r} main={accText(r.total)} under={t('nQuestions', { n: r.n })} sub={t('soloSum', { acc: accText(r.acc), bonus: accText(r.bonus) })} />)}</List>;
}
/** My own solo row, when it is not among the ones shown. */
export const OxSoloMine = ({ me, t }: { me: OxSoloMe; t: OxT }) => <Mine><OxSoloRows t={t} rows={[{ rank: me.rank ?? 0, name: t('me'), stone: null, acc: me.acc ?? 0, bonus: me.bonus, total: me.total ?? 0, n: me.n, me: true }]} /></Mine>;
const PointRows = ({ rows, t }: { rows: OxPointsRow[]; t: OxT }) => (
  <List>{rows.map((r) => <Row key={r.rank} r={r} main={t('ptsN', { n: r.points })} sub={<>{r.wins > 0 && <><Crown size={9} fill="currentColor" className={r.me ? '' : 'text-[#ffd45e]'} aria-hidden />{t('winsN', { n: r.wins })} · </>}{t('daysIn', { n: r.days })}</>} />)}</List>);

const Empty = ({ children }: { children: ReactNode }) => <p className="ox-none-yet">{children}</p>;
const Wait = () => <Loader2 size={22} className="mx-auto my-14 animate-spin text-white/45" />;
const Again = ({ t, on }: { t: OxT; on: () => void }) => <div className="py-9 text-center"><p className="text-[13px] font-bold text-white/65">{t('errNetwork')}</p><button type="button" onClick={on} className="mt-3 rounded-full bg-white/10 px-5 py-2.5 text-[13px] font-black">{t('retry')}</button></div>;

type Tab = 'today' | 'total' | 'days';
export default function OxRanking({ lobby, t }: { lobby: OxLobby | null; t: OxT }) {
  const en = useLocale() === 'en', me = lobby?.me ?? null, [picked, setTab] = useState<Tab>('today');
  const first = lobby?.opensOn ?? null, last = lobby ? dayBefore(lobby.day) : null, past = !!lobby?.open && !!first && !!last && first <= last;
  const tabs: Tab[] = !lobby?.open ? [] : past ? ['today', 'total', 'days'] : ['today', 'total'], tab = tabs.includes(picked) ? picked : 'today';

  return (
    <section className="ox-panel" data-ox-ranking={tab}>
      <h2 className="ox-title"><Trophy size={16} className="text-[#ffd45e]" />{t('dailyRanking')}{tab === 'today' && lobby && <small>{t('playersN', { n: lobby.players })}</small>}</h2>
      {tabs.length > 0 && (
        <div role="tablist" aria-label={t('dailyRanking')} className="mt-3 flex gap-1 rounded-2xl bg-black/25 p-1">
          {tabs.map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} data-ox-tab={k} onClick={() => setTab(k)} className={`h-10 min-w-0 flex-1 rounded-xl text-[13px] font-black transition ${tab === k ? 'bg-[#ffd45e] text-[#1a1206]' : 'text-white/65'}`}>{t(`tab.${k}`)}</button>)}
        </div>)}

      {tab === 'today' && <>
        {lobby?.ranking.length ? <OxRows t={t} rows={lobby.ranking.slice(0, ROWS)} /> : <Empty>{t(lobby && !lobby.open ? 'noRankingYet' : 'noRanking')}</Empty>}
        {me?.over && me.rank && me.rank > ROWS && <Mine><OxRows t={t} rows={[{ rank: me.rank, name: t('me'), stone: null, score: me.score, ms: me.ms, me: true }]} /></Mine>}
        {!!lobby?.yesterday.length && <div className="mt-3 border-t border-white/10 pt-2.5"><p className="text-[12px] font-black text-white/55">{t('yesterday')}</p><OxRows t={t} rows={lobby.yesterday} /></div>}
        <p className="ox-foot">{t('rankNote')}</p>
      </>}
      {tab === 'total' && lobby && <Total key={lobby.day} t={t} en={en} mineNow={me?.over && me.rank ? pointsOf(me.rank, me.score) : 0} />}
      {tab === 'days' && first && last && <Days key={last} t={t} en={en} first={first} last={last} />}
    </section>
  );
}

function Total({ t, en, mineNow }: { t: OxT; en: boolean; mineNow: number }) {
  const [v, setV] = useState<OxPoints | 'wait' | 'fail'>('wait');
  const load = useCallback(() => { void oxPoints().then((r) => setV(r.data ?? 'fail')); }, []);
  useEffect(load, [load]);
  if (v === 'wait') return <Wait />;
  if (v === 'fail') return <Again t={t} on={() => { setV('wait'); load(); }} />;
  return (
    <div data-ox-total>
      {v.last && <p className="mt-3 text-[12px] font-bold text-white/55">{t('totalUntil', { date: dayLabel(v.last, en), n: v.days })}</p>}
      {v.ranking.length ? <PointRows rows={v.ranking} t={t} /> : <Empty>{t('noTotal')}</Empty>}
      {v.me && v.me.rank > LONG && <Mine><PointRows t={t} rows={[v.me]} /></Mine>}
      {mineNow > 0 && <p className="mt-2.5 break-keep rounded-xl bg-[#ffd45e]/15 px-3 py-2 text-[12.5px] font-black leading-[18px] text-[#ffd45e]" data-ox-pending={mineNow}>{t('pointsPending', { n: mineNow })}</p>}
      <p className="ox-foot">{t('totalNote')}</p>
    </div>
  );
}

function Days({ t, en, first, last }: { t: OxT; en: boolean; first: string; last: string }) {
  const [day, setDay] = useState(last), [boards, setBoards] = useState<Record<string, OxDayBoard | 'fail'>>({});
  const v = boards[day];
  useEffect(() => {
    if (v) return;
    let live = true;
    void oxDayBoard(day).then((r) => { if (live) setBoards((b) => ({ ...b, [day]: r.data ?? 'fail' })); });
    return () => { live = false; };
  }, [day, v]);
  const step = (back: number, label: string, off: boolean, icon: ReactNode) => <button type="button" aria-label={label} disabled={off} onClick={() => setDay((d) => dayBefore(d, back))} data-ox-day-step={-back} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 transition active:scale-95 disabled:opacity-25">{icon}</button>;
  return (
    <div data-ox-days={day}>
      <div className="mt-3 flex items-center gap-2">
        {step(1, t('dayBefore'), day <= first, <ChevronLeft size={18} />)}
        <p className="min-w-0 flex-1 text-center" aria-live="polite"><span className="block text-[15px] font-black leading-[19px]">{dayLabel(day, en)}</span>{v && v !== 'fail' && <span className="block text-[11.5px] font-bold leading-[15px] text-white/50">{t('playersN', { n: v.players })}</span>}</p>
        {step(-1, t('dayAfter'), day >= last, <ChevronRight size={18} />)}
      </div>
      {!v ? <Wait /> : v === 'fail' ? <Again t={t} on={() => setBoards((b) => { const c = { ...b }; delete c[day]; return c; })} /> : <>
        {v.ranking.length ? <OxRows t={t} rows={v.ranking} /> : <Empty>{t('noDay')}</Empty>}
        {v.me && v.me.rank > LONG && <Mine><OxRows t={t} rows={[v.me]} /></Mine>}
        {!v.settled && v.ranking.length > 0 && <p className="mt-2.5 break-keep text-[11.5px] font-bold leading-[17px] text-[#ffd45e]">{t('notSettled')}</p>}
      </>}
    </div>
  );
}
