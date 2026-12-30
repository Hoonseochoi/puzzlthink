"use client";

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight, Crown } from 'lucide-react';
import { getSupabase } from '@/lib/supabase';
import { CERT_GAMES } from '@/lib/hardClear';
import { kstMonthDay, piecePeriodBounds } from '@/lib/pieceWallet';
import { type RaceStory, type StoryLine, type WeekStory, raceRecords, tellRace } from '@/lib/pieceStory';
import { Piece } from './Piece';
import { Meander, Pieces } from './PieceArena';
import { CARD, NOTE, QUIET, Stage } from './records/kit';
import { Stone } from './StoneAvatar';

const FIRST = 6; // week cards before 「지난 주 더 보기」

/** 역대 경쟁전: the records over every finished week, the line of champions, and a story for each week, newest first. */
export default function PieceHistory({ tabs, onOpenWeek }: { tabs: ReactNode; onOpenWeek: (week: number) => void }) {
  const t = useTranslations('PieceRace');
  const [story, setStory] = useState<RaceStory | null | 'error'>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    let alive = true;
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.rpc('piece_race_story').then(({ data }) => { if (alive) setStory(data && Array.isArray((data as RaceStory).weeks) ? (data as RaceStory) : 'error'); });
    return () => { alive = false; };
  }, []);
  const told = useMemo(() => (story && story !== 'error' ? { weeks: tellRace(story).reverse(), records: raceRecords(story), names: new Map(story.players.map((p) => [p.who, p.nickname])) } : null), [story]);

  return (
    <>
      <Stage skin="piece" icon={<Piece size={15} />} title={t('pastTitle')} control={tabs} line={t('pastDesc')}>
        <Meander className="mt-3 text-[#ffd76a]/25" />
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          {!told ? <p className="py-10 text-center text-[13px] font-bold leading-[19px] text-white/75">{story === 'error' ? t('pastError') : '…'}</p>
            : !told.weeks.length ? <p className="py-10 text-center text-[13px] font-bold leading-[19px] text-white/75">{t('pastEmpty')}</p>
            : <><Records told={told} /><Line weeks={told.weeks} names={told.names} /></>}
        </div>
      </Stage>
      {told && (
        <ol className="mt-3 space-y-3">
          {told.weeks.slice(0, all ? undefined : FIRST).map((w) => <WeekCard key={w.week} story={w} names={told.names} onOpen={() => onOpenWeek(w.week)} />)}
        </ol>
      )}
      {told && !all && told.weeks.length > FIRST && <button type="button" onClick={() => setAll(true)} className={`mt-3 ${QUIET}`}><ChevronDown size={15} aria-hidden />{t('olderWeeks')}</button>}
      {told && <p className={`mt-4 px-1 ${NOTE}`}>{t('capNote')}</p>}
    </>
  );
}

function Records({ told: { records: r } }: { told: { records: ReturnType<typeof raceRecords> } }) {
  const t = useTranslations('PieceRace');
  const names = (x: { names: string[] } | null) => (!x ? t('none') : x.names.length > 2 ? t('many', { a: x.names[0], n: x.names.length - 1 }) : x.names.join(', '));
  const tiles = [
    { label: t('recTitles'), big: names(r.titles), sub: r.titles ? t('times', { n: r.titles.n }) : '' },
    { label: t('recPodiums'), big: names(r.podiums), sub: r.podiums ? t('times', { n: r.podiums.n }) : '' },
    { label: t('recHigh'), big: r.high ? r.high.name ?? t('hidden') : t('none'), sub: r.high ? `${t('pieces', { n: r.high.n })} · ${t('inWeek', { w: r.high.week })}` : '' },
    { label: t('recClose'), big: r.close ? t('versus', { a: r.close.first ?? t('hidden'), b: r.close.second ?? t('hidden') }) : t('none'), sub: r.close ? `${t('pieces', { n: r.close.n })} · ${t('inWeek', { w: r.close.week })}` : '' },
  ];
  return (
      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((x) => (
          <div key={x.label} className="min-w-0 rounded-[16px] bg-black/30 px-3 py-2.5">
            <dt className="text-[12px] font-extrabold leading-4 text-[#ffd76a]">{x.label}</dt>
            <dd className="mt-1 truncate text-[15px] font-black leading-5 tracking-[-0.03em]" title={x.big}>{x.big}</dd>
            <dd className="text-[12px] font-bold leading-4 tabular-nums text-white/75">{x.sub}</dd>
          </div>
        ))}
      </dl>
  );
}

/** Every champion in a row, the newest on the left, in the stone they won. */
function Line({ weeks, names }: { weeks: WeekStory[]; names: Map<number, string> }) {
  const t = useTranslations('PieceRace');
  return (
    <div className="mt-2 rounded-[16px] bg-black/30 pb-3 pt-2.5">
      <h3 className="flex items-center gap-1.5 px-3 text-[12px] font-extrabold leading-4 text-[#ffd76a]"><Crown size={14} />{t('line')}</h3>
      <ol className="mt-2 flex overflow-x-auto px-2 [scrollbar-width:none]">
        {weeks.map((w) => {
          const champion = w.top.find((r) => r.rank === 1), name = (champion && champion.who !== null && names.get(champion.who)) || t('hidden');
          return (
            <li key={w.week} className="mx-auto flex w-[74px] shrink-0 flex-col items-center px-1">
              <Stone name={name} icon={`w${w.week}-1`} size={46} />
              <b className="mt-1 w-full truncate text-center text-[12px] font-black leading-4">{name}</b>
              <span className="text-[11px] font-black leading-4 tabular-nums text-white/75">{t('weekTitle', { n: w.week })}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** A length of time in words: 「8초」, 「11분 53초」, 「36시간」. */
function useTime() {
  const t = useTranslations('PieceRace');
  return (ms: number) => {
    const s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60);
    if (h >= 24) return t('dur.h', { h });
    if (h) return m % 60 ? t('dur.hm', { h, m: m % 60 }) : t('dur.h', { h });
    if (m >= 15 || (m && !(s % 60))) return t('dur.m', { m });
    return m ? t('dur.ms', { m, s: s % 60 }) : t('dur.s', { s });
  };
}

function Sentence({ line }: { line: StoryLine }) {
  const t = useTranslations('PieceRace');
  const en = useLocale() === 'en';
  const time = useTime();
  const games = (line.games ?? []).map((g) => CERT_GAMES[g]?.[en ? 'en' : 'ko'] ?? g).join(', ');
  return t.rich(`story.${line.id}.${line.variant}`, { ...line.values, time: line.ms === undefined ? '' : time(line.ms), games, hi: (x) => <b key={String(x)} className="font-black text-[#17201e]">{x}</b> });
}

function WeekCard({ story: { week, top, head, lines }, names, onOpen }: { story: WeekStory; names: Map<number, string>; onOpen: () => void }) {
  const t = useTranslations('PieceRace');
  const { starts, ends } = piecePeriodBounds(week);
  const to = kstMonthDay(ends - 1);
  return (
    <li className={`p-4 sm:p-5 ${CARD}`}>
      <div className="flex items-baseline gap-2">
        <b className="text-[19px] font-black leading-6 tracking-[-0.04em]">{t('weekTitle', { n: week })}</b>
        <span className="text-[12px] font-bold leading-4 tabular-nums text-black/60">{Number.isFinite(starts) ? t('dates', { from: kstMonthDay(starts), to }) : t('datesFirst', { to })}</span>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-[270px_minmax(0,1fr)] sm:items-center sm:gap-6">
        <ol className="grid grid-cols-3 items-end gap-1 rounded-[16px] bg-[#f3f0e8]/70 px-1.5 py-3">
          {([2, 1, 3] as const).map((place) => {
            const row = top.find((r) => r.rank === place);
            if (!row) return <li key={place} aria-hidden />;
            const name = (row.who !== null && names.get(row.who)) || t('hidden');
            return (
              <li key={place} className="flex min-w-0 flex-col items-center text-center">
                <Stone name={name} icon={`w${week}-${place}`} size={place === 1 ? 64 : 50} />
                <b className="mt-1.5 w-full truncate text-[13px] font-black leading-[19px] tracking-[-0.03em]">{name}</b>
                <span className="flex items-center gap-1.5 text-[12px] font-black leading-4"><span className="text-black/60">{t('rankN', { n: place })}</span><Pieces n={row.pieces} size={8} /></span>
              </li>
            );
          })}
        </ol>
        <div className="min-w-0">
          <h3 className="break-keep text-[19px] font-black leading-6 tracking-[-0.04em] [overflow-wrap:anywhere]"><Sentence line={head} /></h3>
          <p className="mt-1.5 break-keep text-[13px] font-medium leading-[21px] text-black/65 [overflow-wrap:anywhere]">{lines.map((l) => <span key={l.id}><Sentence line={l} /> </span>)}</p>
          <button type="button" onClick={onOpen} className="mt-3 inline-flex min-h-11 items-center gap-1 rounded-full bg-black/[.06] px-4 text-[13px] font-black transition hover:bg-black/10 active:scale-[.98]">{t('openWeek', { n: week })}<ChevronRight size={15} aria-hidden /></button>
        </div>
      </div>
    </li>
  );
}
