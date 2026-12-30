"use client";

/**
 * 기록실's one set of parts (12/31): every tab and board of /records is made of these, so they read as one product with
 * the home. Rules: paper page, white cards with a hairline ring, ink text never lighter than black/55, no text under 11px,
 * everything tappable at least 44px tall, coral only for "me" and the chosen tab. A ranking is always
 * Stage (name, week, podium, my place) → RankList → notes.
 */
import { type ReactNode, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';
import RegionTag from '../RegionTag';
import { Stone } from '../StoneAvatar';

export const CARD = 'rounded-[24px] bg-white ring-1 ring-black/[.07]';
export const NOTE = 'break-keep text-[12px] font-bold leading-[18px] text-black/60';
/** The page's quiet button: 더 보기 and the like. */
export const QUIET = 'mx-auto flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white px-5 text-[13px] font-extrabold text-black/70 ring-1 ring-black/10 transition hover:text-black active:scale-[.98] disabled:opacity-50';
/** The one main action of a section. */
export const PRIMARY = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#17201e] px-5 text-[13.5px] font-black text-white transition hover:bg-black active:scale-[.98]';

/** A section: its name, a quiet note, and at most one link on the right. */
export function Section({ id, title, note, action, children, className = 'mt-8 lg:mt-11' }: { id?: string; title: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={className}>
      <div className="flex min-h-6 items-baseline gap-2">
        <h2 className="min-w-0 break-keep text-[19px] font-black leading-6 tracking-[-0.05em] lg:text-[23px] lg:leading-7">{title}</h2>
        {action && <span className="ml-auto shrink-0">{action}</span>}
      </div>
      {note && <p className={`mt-1 ${NOTE}`}>{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Two to five choices of the same rank, one row, equal widths. `dark`: on a Stage. */
export function Segmented<T extends string | number>({ items, value, onChange, label, dark = false, className = '' }: { items: { id: T; label: ReactNode }[]; value: T; onChange: (id: T) => void; label: string; dark?: boolean; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={`grid auto-cols-fr grid-flow-col gap-1 rounded-full p-1 ${dark ? 'bg-black/30' : 'bg-black/[.06]'} ${className}`}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button key={it.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(it.id)}
            className={`relative min-h-9 whitespace-nowrap rounded-full px-3 text-[12.5px] font-black tracking-[-0.02em] transition after:absolute after:-inset-y-1 after:inset-x-0 ${on ? 'bg-white text-[#17201e] shadow-[0_1px_4px_rgba(23,32,30,.18)]' : dark ? 'text-white/75 hover:text-white' : 'text-black/60 hover:text-black'}`}>
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/** One number and what it is. */
export function StatTile({ label, value, sub, className = '' }: { label: ReactNode; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 p-4 ${CARD} ${className}`}>
      <p className="text-[12px] font-extrabold leading-4 text-black/60">{label}</p>
      <p className="mt-1.5 break-keep text-[22px] font-black leading-[26px] tracking-[-0.04em] tabular-nums">{value}</p>
      {sub && <p className="mt-1 break-keep text-[12px] font-bold leading-4 text-black/60">{sub}</p>}
    </div>
  );
}

/** Nothing here yet: why, and the one thing to do about it. */
export function EmptyState({ text, action, className = '' }: { text: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col items-start gap-3.5 p-5 ${CARD} ${className}`}>
      <p className="break-keep text-[14px] font-bold leading-[21px] text-black/70">{text}</p>
      {action}
    </div>
  );
}

/** A grey stand-in as tall as what is coming. */
export const Skeleton = ({ className = 'h-14' }: { className?: string }) => <div aria-hidden className={`animate-pulse rounded-[16px] bg-black/[.07] motion-reduce:animate-none ${className}`} />;
export const SkeletonRows = ({ n = 4, className = 'h-14' }: { n?: number; className?: string }) => <div className="space-y-1.5">{Array.from({ length: n }, (_, i) => <Skeleton key={i} className={className} />)}</div>;

/** Something to read when wanted (how points work, past weeks): closed, one tap. */
export function Fold({ title, children, open = false, className = '' }: { title: ReactNode; children: ReactNode; open?: boolean; className?: string }) {
  return (
    <details open={open} className={`group ${CARD} ${className}`}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-[14px] font-black tracking-[-0.03em] [&::-webkit-details-marker]:hidden">{title}<ChevronDown size={17} aria-hidden className="ml-auto shrink-0 text-black/45 transition group-open:rotate-180" /></summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

export type StageSkin = 'piece' | 'puzzle' | 'black' | 'total';
const SKIN: Record<StageSkin, { bg: string; title: string; steps: Record<1 | 2 | 3, string>; ink: string; off: string }> = {
  piece: { bg: 'bg-[radial-gradient(110%_75%_at_50%_0%,#7d5a16_0%,#3d2b0d_55%,#241a0a_100%)]', title: 'text-[#ffe9b0]', steps: { 1: 'from-[#ffe08a] to-[#d99a26]', 2: 'from-[#f3f5f9] to-[#a3abba]', 3: 'from-[#f6cda4] to-[#b97740]' }, ink: 'text-[#2a1a04]', off: 'ring-offset-[#3d2b0d]' },
  puzzle: { bg: 'bg-[radial-gradient(110%_75%_at_50%_0%,#7a46e8_0%,#3a1a86_55%,#1d0c48_100%)]', title: 'text-white', steps: { 1: 'from-[#e3ccff] to-[#9a62ff]', 2: 'from-[#cdb4f7] to-[#7c48de]', 3: 'from-[#b698ea] to-[#6735c6]' }, ink: 'text-[#1d0c48]', off: 'ring-offset-[#3a1a86]' },
  black: { bg: 'bg-[radial-gradient(110%_75%_at_50%_0%,#4a0a1a_0%,#17070d_55%,#07060a_100%)]', title: 'text-[#ff8ea0]', steps: { 1: 'from-[#ff3355] to-[#8a0d24]', 2: 'from-[#c21c5b] to-[#54092e]', 3: 'from-[#8c1a38] to-[#3a0a18]' }, ink: 'text-white', off: 'ring-offset-[#17070d]' },
  total: { bg: 'bg-[radial-gradient(110%_75%_at_50%_0%,#5a4215_0%,#241a0d_55%,#14100a_100%)]', title: 'text-[#ffe9b0]', steps: { 1: 'from-[#ffe08a] to-[#c98f22]', 2: 'from-[#f3f5f9] to-[#a3abba]', 3: 'from-[#f6cda4] to-[#b97740]' }, ink: 'text-[#2a1a04]', off: 'ring-offset-[#241a0d]' },
};

/** The top of a ranking: its name, the week on the right, one line about it, then a Podium and MyPlace as children. */
export function Stage({ skin, icon, title, control, line, children, className = '' }: { skin: StageSkin; icon?: ReactNode; title: ReactNode; control?: ReactNode; line?: ReactNode; children: ReactNode; className?: string }) {
  const s = SKIN[skin];
  return (
    <section data-stage={skin} className={`overflow-hidden rounded-[24px] text-white ${s.bg} ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 pt-4 sm:px-5">
        <h2 className={`flex items-center gap-2 text-[19px] font-black leading-6 tracking-[-0.05em] lg:text-[23px] lg:leading-7 ${s.title}`}>{icon}{title}</h2>
        {control}
      </div>
      {line && <p className="mt-1.5 break-keep px-4 text-[12px] font-bold leading-[17px] text-white/75 sm:px-5">{line}</p>}
      {children}
    </section>
  );
}

export type PodiumRow = { rank: number; nickname: string; me?: boolean; value: ReactNode; /** a profile icon to show instead of the player's own */ icon?: string; under?: ReactNode };
/** 2nd · 1st · 3rd on steps. The first three rows, in order; about 190px tall with or without data. */
export function Podium({ skin, rows, onPick, open }: { skin: StageSkin; rows: PodiumRow[] | null; onPick?: (rank: number) => void; open?: number | null }) {
  const s = SKIN[skin];
  return (
    <ol className="mx-auto mt-4 grid min-h-[188px] max-w-lg grid-cols-3 items-end gap-1.5 px-4 sm:gap-3">
      {([2, 1, 3] as const).map((place) => {
        const row = rows?.[place - 1];
        const step = `mt-2 flex w-full flex-col items-center justify-center rounded-t-[14px] bg-gradient-to-b shadow-[inset_0_1.5px_0_rgba(255,255,255,.45)] ${s.steps[place]} ${s.ink} ${place === 1 ? 'h-[76px]' : place === 2 ? 'h-[60px]' : 'h-[50px]'} ${row ? '' : 'opacity-30'}`;
        const body = <>
          {row ? <span className={`rounded-full ${row.me ? `ring-2 ring-[#ff6b4a] ring-offset-2 ${s.off}` : ''}`}><Stone name={row.nickname} icon={row.icon} size={place === 1 ? 64 : 50} /></span>
            : <span className={`rounded-full bg-white/10 ${place === 1 ? 'h-16 w-16' : 'h-[50px] w-[50px]'}`} />}
          <b className="mt-1.5 block h-5 w-full truncate px-0.5 text-[13px] font-black leading-5 tracking-[-0.03em] lg:text-[15px]">{row?.nickname}</b>
          {row?.under}
          <span className={step}><span className="text-[20px] font-black leading-6">{place}</span>{row && <span className="text-[13px] font-black leading-[18px] tabular-nums">{row.value}</span>}</span>
        </>;
        const box = 'flex w-full min-w-0 flex-col items-center text-center';
        return <li key={place} className="min-w-0">{row && onPick ? <button type="button" aria-expanded={open === row.rank} onClick={() => onPick(row.rank)} className={`${box} transition active:scale-[.98]`}>{body}</button> : <div className={box}>{body}</div>}</li>;
      })}
    </ol>
  );
}

/** Right under the podium, always in the same place: my rank, my points and what is next. `children` = the signed-out or not-yet line. */
export function MyPlace({ rank, name, value, hint, children }: { rank?: number | null; name?: string; value?: ReactNode; hint?: ReactNode; children?: ReactNode }) {
  const t = useTranslations('Records');
  return (
    <div data-my-place className="flex min-h-[60px] items-center gap-3 bg-[#fff0eb] px-4 py-2.5 text-[#17201e] sm:px-5">
      {rank && name ? <>
        <span className="min-w-9 shrink-0 text-center text-[22px] font-black leading-[26px] tracking-[-0.04em] tabular-nums text-[#c8401f]">{rank}</span>
        <Stone name={name} size={34} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5"><b className="min-w-0 truncate text-[15px] font-extrabold leading-5">{name}</b><MeTag label={t('me')} /></span>
          {hint && <span className="block break-keep text-[12px] font-bold leading-4 text-black/60">{hint}</span>}
        </span>
        <b className="shrink-0 text-[15px] font-black tabular-nums">{value}</b>
      </> : <span className="break-keep text-[13px] font-bold leading-[19px] text-black/70">{children}</span>}
    </div>
  );
}
export const MeTag = ({ label }: { label: string }) => <span className="shrink-0 rounded-full bg-[#c8401f] px-1.5 text-[11px] font-black leading-4 text-white">{label}</span>;

/** One place on a ranking. With `detail` the row opens under itself. `move` = today's change (RankMove). */
export function RankRow({ rank, name, me = false, value, sub, move, detail, region = true }: { rank: number; name: string; me?: boolean; value: ReactNode; sub?: ReactNode; move?: ReactNode; detail?: () => ReactNode; region?: boolean }) {
  const t = useTranslations('Records');
  const [open, setOpen] = useState(false);
  const line = <>
    <span className="flex w-9 shrink-0 flex-col items-center"><span className="text-[15px] font-black leading-5 tabular-nums text-black/65">{rank}</span>{move}</span>
    <Stone name={name} size={34} />
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-1.5"><b className="min-w-0 truncate text-[15px] font-extrabold leading-5 tracking-[-0.02em]">{name}</b>{region && <RegionTag name={name} light />}{me && <MeTag label={t('me')} />}</span>
      {sub && <span className="mt-0.5 block text-[12px] font-bold leading-4 text-black/60">{sub}</span>}
    </span>
    <span className="shrink-0 text-[15px] font-black tabular-nums">{value}</span>
  </>;
  const box = 'flex min-h-14 w-full items-center gap-2.5 px-3 py-2 text-left sm:px-4';
  return (
    <li className={me ? 'bg-[#fff0eb] shadow-[inset_3px_0_0_#ff6b4a]' : ''}>
      {detail ? <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`${box} transition hover:bg-black/[.025]`}>{line}<ChevronDown size={16} aria-hidden className={`shrink-0 text-black/45 transition ${open ? 'rotate-180' : ''}`} /></button> : <div className={box}>{line}</div>}
      {detail && open && <div className="px-3 pb-3 sm:px-4">{detail()}</div>}
    </li>
  );
}

/** Rows in one card, the first `first` of them, the rest with one tap. */
export function RankList<T>({ rows, first = 7, render, more, className = 'mt-3' }: { rows: T[]; first?: number; render: (row: T, i: number) => ReactNode; more: (n: number) => ReactNode; className?: string }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, first);
  return (
    <div className={className}>
      <ol className={`divide-y divide-black/[.06] overflow-hidden ${CARD}`}>{shown.map(render)}</ol>
      {shown.length < rows.length && <button type="button" onClick={() => setAll(true)} className={`mt-3 ${QUIET}`}><ChevronDown size={15} aria-hidden />{more(rows.length - shown.length)}</button>}
    </div>
  );
}
