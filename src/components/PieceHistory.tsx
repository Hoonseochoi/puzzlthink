"use client";

import { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, ChevronRight, Crown } from 'lucide-react';
import { getSupabase } from '@/lib/supabase';
import { CERT_GAMES } from '@/lib/hardClear';
import { kstMonthDay, piecePeriodBounds } from '@/lib/pieceWallet';
import { type RaceStory, type StoryLine, type WeekStory, raceRecords, tellRace } from '@/lib/pieceStory';
import { Piece, PieceCount } from './Piece';
import { GoldPanel } from './PieceArena';
import { Stone } from './StoneAvatar';

const FIRST = 6; // week cards before 「지난 주 더 보기」

/** 역대 경쟁전: the records over every finished week, the line of champions, and a story for each week, newest first. */
export default function PieceHistory({ onOpenWeek }: { onOpenWeek: (week: number) => void }) {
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
      <GoldPanel>
        <div className="px-4 pb-5 pt-5 text-center sm:px-6">
          <h2 className="text-[26px] font-black leading-tight tracking-[-0.04em] sm:text-[32px]">{t('pastTitle')}</h2>
          <p className="mx-auto mt-1 max-w-md break-keep text-[12.5px] font-bold leading-5 text-[#5a3a06]">{t('pastDesc')}</p>
          {!told ? <p className="py-10 text-sm font-bold text-[#5a3a06]">{story === 'error' ? t('pastError') : '…'}</p>
            : !told.weeks.length ? <p className="py-10 text-sm font-bold text-[#5a3a06]">{t('pastEmpty')}</p>
            : <><Records told={told} /><Line weeks={told.weeks} names={told.names} /></>}
        </div>
      </GoldPanel>
      {told && (
        <ol className="mt-4 space-y-4">
          {told.weeks.slice(0, all ? undefined : FIRST).map((w) => <WeekCard key={w.week} story={w} names={told.names} onOpen={() => onOpenWeek(w.week)} />)}
        </ol>
      )}
      {told && !all && told.weeks.length > FIRST && (
        <button type="button" onClick={() => setAll(true)} className="mx-auto mt-4 flex min-h-11 items-center gap-1.5 rounded-full border border-[#c98a1c]/50 bg-white px-5 text-[13px] font-black text-[#6b4406] hover:bg-[#fff8e6]">{t('olderWeeks')}<ChevronDown size={15} /></button>
      )}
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
    <>
      <dl className="mx-auto mt-4 grid max-w-2xl grid-cols-2 gap-2 text-left sm:grid-cols-4">
        {tiles.map((x) => (
          <div key={x.label} className="min-w-0 rounded-2xl bg-[#2b1a04] px-3 py-2.5 text-white">
            <dt className="text-[11px] font-black text-[#ffd76a]">{x.label}</dt>
            <dd className="mt-0.5 truncate text-[14px] font-black tracking-[-0.02em]" title={x.big}>{x.big}</dd>
            <dd className="text-[11.5px] font-bold text-white/70">{x.sub}</dd>
          </div>
        ))}
      </dl>
      <p className="mx-auto mt-2 max-w-2xl break-keep text-left text-[11px] font-bold leading-4 text-[#5a3a06] sm:text-center">{t('capNote')}</p>
    </>
  );
}

/** Every champion in a row, the newest on the left, in the stone they won. */
function Line({ weeks, names }: { weeks: WeekStory[]; names: Map<number, string> }) {
  const t = useTranslations('PieceRace');
  return (
    <div className="mx-auto mt-4 max-w-2xl rounded-2xl bg-white/45 pb-3 pt-2.5">
      <h3 className="flex items-center justify-center gap-1.5 text-[12.5px] font-black"><Crown size={14} />{t('line')}</h3>
      <ol className="mt-1.5 flex overflow-x-auto px-2 [scrollbar-width:none]">
        {weeks.map((w) => {
          const champion = w.top.find((r) => r.rank === 1), name = (champion && champion.who !== null && names.get(champion.who)) || t('hidden');
          return (
            <li key={w.week} className="mx-auto flex w-[74px] shrink-0 flex-col items-center px-1">
              <Stone name={name} icon={`w${w.week}-1`} size={46} />
              <b className="mt-1 w-full truncate text-[11.5px] font-black">{name}</b>
              <span className="font-mono text-[10.5px] font-black text-[#7a5210]">{w.week}W</span>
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
    <li className="overflow-hidden rounded-[24px] border border-[#dcb45a]/55 bg-white">
      <div className="flex items-center gap-2.5 border-b border-[#dcb45a]/35 bg-[#fff6dc] px-4 py-2 text-[#5a3a06]">
        <b className="font-mono text-[17px] font-black">{week}W</b>
        <span className="text-[12px] font-bold">{Number.isFinite(starts) ? t('dates', { from: kstMonthDay(starts), to }) : t('datesFirst', { to })}</span>
        <Piece size={11} />
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-[250px_minmax(0,1fr)] sm:items-center sm:gap-6 sm:p-5">
        <ol className="grid grid-cols-3 items-end gap-1">
          {([2, 1, 3] as const).map((place) => {
            const row = top.find((r) => r.rank === place);
            if (!row) return <li key={place} aria-hidden />;
            const name = (row.who !== null && names.get(row.who)) || t('hidden');
            return (
              <li key={place} style={{ order: { 2: 0, 1: 1, 3: 2 }[place] }} className="flex min-w-0 flex-col items-center text-center">
                <Stone name={name} icon={`w${week}-${place}`} size={place === 1 ? 72 : 52} />
                <b className="mt-1.5 w-full truncate text-[12.5px] font-black tracking-[-0.02em]">{name}</b>
                <span className="flex items-center gap-1.5 text-[12.5px]"><span className="font-black text-black/55">{t('rankN', { n: place })}</span><PieceCount n={row.pieces} size={9} /></span>
              </li>
            );
          })}
        </ol>
        <div className="min-w-0">
          <h3 className="break-keep text-[18px] font-black leading-[25px] tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[20px]"><Sentence line={head} /></h3>
          <p className="mt-1.5 break-keep text-[13.5px] font-medium leading-[23px] text-black/70 [overflow-wrap:anywhere]">{lines.map((l) => <span key={l.id}><Sentence line={l} /> </span>)}</p>
          <button type="button" onClick={onOpen} className="mt-3 inline-flex min-h-10 items-center gap-1 rounded-full border border-black/15 px-4 text-[12.5px] font-black hover:bg-black/[0.04]">{t('openWeek', { n: week })}<ChevronRight size={14} /></button>
        </div>
      </div>
    </li>
  );
}
