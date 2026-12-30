"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronDown, History } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { MATCH_PAGE, type GameRow, type MatchKind, type MatchRow, fetchMatchSummary, fetchMatches } from '@/lib/matchRecords';
import type { GameId } from '@/lib/stats';
import AuthButton from '../AuthButton';
import { useAuth } from '../AuthProvider';
import { MoreButton, catalogOf } from './cards';
import { CARD, EmptyState, PRIMARY, QUIET, Section, SkeletonRows } from './kit';
import { useMatchText } from './matchText';
import RecordRead from './RecordRead';

const TONE = { win: 'bg-[#1f9d63] text-white', loss: 'bg-black/[.08] text-black/70', draw: 'bg-[#e8a33c] text-[#2a1a04]' } as const;
const KINDS: MatchKind[] = ['ai', 'open', 'friend'];

/** 복기: my recent games by day, each with its way into the move-by-move replay. */
export default function ReplayTab() {
  const t = useTranslations('Records');
  const { user, ready } = useAuth();
  return (
    <Section title={t('mtRecent')} note={t('mtReplayNote')} className="mt-6">
      {!ready ? <SkeletonRows n={6} className="h-16" /> : user ? <Mine key={user.id} /> : <EmptyState text={t('mtSignIn')} action={<AuthButton source="records" />} />}
    </Section>
  );
}

function Mine() {
  const t = useTranslations('Records');
  const { gameName, kindName } = useMatchText();
  const [games, setGames] = useState<GameRow[]>([]);
  const [game, setGame] = useState<GameId | null>(null);
  const [kind, setKind] = useState<MatchKind | null>(null);
  const [list, setList] = useState<{ key: string; rows: MatchRow[]; more: boolean; failed: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const key = `${game}|${kind}`;
  const load = useCallback(() => {
    fetchMatches({ game, kind }).then((rows) => setList({ key, rows, more: rows.length === MATCH_PAGE, failed: false }), () => setList({ key, rows: [], more: false, failed: true }));
  }, [game, kind, key]);
  useEffect(() => { let live = true; fetchMatches({ game, kind }).then((rows) => { if (live) setList({ key, rows, more: rows.length === MATCH_PAGE, failed: false }); }, () => { if (live) setList({ key, rows: [], more: false, failed: true }); }); return () => { live = false; }; }, [game, kind, key]);
  useEffect(() => { let live = true; fetchMatchSummary().then((s) => { if (live) setGames(s.games); }, () => {}); return () => { live = false; }; }, []);

  const shown = list?.key === key ? list : null;
  const more = () => {
    if (!shown || busy) return;
    setBusy(true);
    fetchMatches({ game, kind }, shown.rows.at(-1)).then((rows) => setList((now) => (now?.key === key ? { ...now, rows: [...now.rows, ...rows], more: rows.length === MATCH_PAGE } : now)), () => {}).finally(() => setBusy(false));
  };
  const options = useMemo(() => games.map((g) => ({ id: g.game, name: gameName(g.game) })).sort((a, b) => a.name.localeCompare(b.name)), [games, gameName]);
  const lost = shown?.rows.filter((r) => r.result === 'loss').map((r) => r.game) ?? [];
  const pick = (value: string, set: (v: string) => void, label: string, all: string, items: { id: string; name: string }[]) => (
    <span className="relative min-w-0 flex-1 sm:max-w-[220px]">
      <select value={value} onChange={(e) => set(e.target.value)} aria-label={label} className="min-h-11 w-full appearance-none truncate rounded-full bg-white pl-4 pr-9 text-[13px] font-extrabold ring-1 ring-black/10"><option value="">{all}</option>{items.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
      <ChevronDown size={15} aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-black/50" />
    </span>
  );

  if (shown && !shown.rows.length && !shown.failed && !game && !kind) return <EmptyState text={t('mtEmpty')} action={<Link href="/games" className={PRIMARY}>{t('mtFindGame')}</Link>} />;
  return (
    <>
      <div className="flex gap-2">
        {pick(game ?? '', (v) => setGame((v || null) as GameId | null), t('mtFilterGame'), t('mtFilterAllGames'), options)}
        {pick(kind ?? '', (v) => setKind((v || null) as MatchKind | null), t('mtFilterKind'), t('mtFilterAllKinds'), KINDS.map((k) => ({ id: k, name: kindName(k, null) })))}
      </div>
      <div className="mt-3">
        {!shown ? <SkeletonRows n={6} className="h-16" />
          : !shown.rows.length ? <EmptyState text={t(shown.failed ? 'mtFailed' : 'mtNone')} action={shown.failed && <button type="button" onClick={load} className={`${QUIET} !mx-0`}>{t('mtRetry')}</button>} />
            : <Days rows={shown.rows} />}
      </div>
      {shown?.more && <MoreButton onClick={more}>{t('mtMore')}</MoreButton>}
      {shown && <RecordRead paths={lost.map((g) => catalogOf(g)?.href ?? '')} moment="records" lead={(p) => { const g = lost.find((x) => catalogOf(x)?.href === p); return g ? gameName(g) : ''; }} />}
    </>
  );
}

function Days({ rows }: { rows: MatchRow[] }) {
  const en = useLocale() === 'en';
  const days = useMemo(() => {
    const out: { day: string; rows: MatchRow[] }[] = [];
    for (const r of rows) {
      const day = new Date(r.at).toLocaleDateString(en ? 'en-US' : 'ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
      if (out.at(-1)?.day !== day) out.push({ day, rows: [] });
      out.at(-1)!.rows.push(r);
    }
    return out;
  }, [rows, en]);
  return (
    <div className="space-y-4" data-testid="mt-list">
      {days.map((d) => (
        <section key={d.day}>
          <h3 className="mb-1.5 px-1 text-[13px] font-extrabold leading-[18px] text-black/65">{d.day}</h3>
          <ul className={`divide-y divide-black/[.06] overflow-hidden ${CARD}`}>{d.rows.map((r) => <MatchLine key={r.id} row={r} />)}</ul>
        </section>
      ))}
    </div>
  );
}

function MatchLine({ row }: { row: MatchRow }) {
  const t = useTranslations('Records');
  const en = useLocale() === 'en';
  const { gameName, kindName, resultName, detailLine } = useMatchText();
  const d = row.detail, level = typeof d.difficulty === 'string' ? d.difficulty : typeof d.level === 'string' ? d.level : null;
  const time = new Date(row.at).toLocaleTimeString(en ? 'en-US' : 'ko-KR', { hour: 'numeric', minute: '2-digit' });
  return (
    <li className="flex min-h-16 items-center gap-3 px-3.5 py-2.5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[13px] font-black ${TONE[row.result]}`}>{resultName(row.game, row.result)}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-black leading-5 tracking-[-0.03em]">{gameName(row.game)}</p>
        <p className="truncate text-[12px] font-bold leading-[17px] text-black/60">{[kindName(row.kind, level), detailLine(d), time].filter(Boolean).join(' · ')}</p>
      </div>
      {row.replay && <Link href={`/replay?id=${row.id}`} prefetch={false} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#17201e] px-4 text-[13px] font-black text-white transition hover:bg-black active:scale-95"><History size={14} aria-hidden />{t('mtReplay')}</Link>}
    </li>
  );
}
