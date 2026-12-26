// Pieces of an exam's block, used on the section's front (/job) and on the exam's own page: all read from its data.
import { Link } from '@/i18n/routing';
import { practiceOf } from '@/content/job';
import { paceOf, type JobExam } from '@/content/job/exams';
import { setOf, typesOf } from '@/content/job/info';
import type { JobArticle } from '@/content/job/types';
import { readPath, setPath } from '@/content/job/paths';
import DDay from './DDay';
import TypeCard from './TypeCard';

export const H2 = 'text-[22px] font-black tracking-[-0.045em] sm:text-[27px]';

export const Facts = ({ e }: { e: JobExam }) => (
  <div>
    <dl className="grid grid-cols-2 gap-x-5 border-t border-(--line) sm:grid-cols-4">
      {e.facts.map(([k, v]) => <div key={k} className="border-b border-(--line) py-2.5 sm:border-b-0"><dt className="text-[12px] font-bold text-(--sub)">{k}</dt><dd className="mt-0.5 break-keep text-[14.5px] font-black leading-[1.4]">{v}</dd></div>)}
    </dl>
    <p className="mt-2 break-keep text-[12px] font-bold leading-[1.6] text-(--sub)">{e.factNote}</p>
  </div>
);

/** The exam's sets as short links, area by area. */
export const TypeLinks = ({ e }: { e: JobExam }) => (
  <dl className="space-y-3">
    {e.areas.map((a) => (
      <div key={a.name} className="sm:flex sm:items-start sm:gap-4">
        <dt className="shrink-0 pb-1.5 text-[13px] font-black text-(--hot) sm:w-[76px] sm:pt-3">{a.name}</dt>
        <dd><ul className="flex flex-wrap gap-2">
          {typesOf(e.id).filter((t) => t.area === a.name).map((t) => <li key={t.id}><Link href={setPath(setOf(t))} className="flex min-h-11 items-center gap-1.5 rounded-xl border border-(--line) px-3.5 text-[14px] font-black hover:border-(--hot)">{t.name}<span className="text-[12px] font-bold text-(--sub)">{practiceOf(setOf(t)).length}</span></Link></li>)}
        </ul></dd>
      </div>
    ))}
  </dl>
);

/** The exam's sets as picture cards, area by area. */
export const TypeGrid = ({ e }: { e: JobExam }) => (
  <>
    {e.areas.map((a) => (
      <section key={a.name} aria-labelledby={`area-${a.name}`} className="mt-7 first:mt-4">
        <h3 id={`area-${a.name}`} className="text-[18px] font-black tracking-[-0.03em] text-(--hot)">{a.name}</h3>
        <p className="break-keep text-[13px] font-bold text-(--sub)">{a.note}</p>
        <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {typesOf(e.id).filter((t) => t.area === a.name).map((t) => { const p = paceOf(e.id, t.id); return <li key={t.id}><TypeCard set={setOf(t)} name={t.name} short={t.short} count={p.n} sec={p.sec} /></li>; })}
        </ul>
      </section>
    ))}
  </>
);

export const Reads = ({ list, tags = false }: { list: JobArticle[]; tags?: boolean }) => (
  <ul className="grid gap-x-10 sm:grid-cols-2">
    {list.map((a) => (
      <li key={a.slug} className="border-t border-[#14203a]/15">
        <Link href={readPath(a.slug)} className="group block py-4">
          {tags && <span className="text-[12px] font-black text-[#2349b3]">{a.tag}</span>}
          <b className="block break-keep text-[16.5px] font-black leading-[1.4] tracking-[-0.03em] group-hover:underline">{a.title}</b>
          <span className="mt-1 block break-keep text-[13px] leading-[1.65] text-[#14203a]/70">{a.summary}</span>
        </Link>
      </li>
    ))}
  </ul>
);

export const Dates = ({ e }: { e: JobExam }) => (
  <>
    <p className="break-keep text-[13.5px] font-bold leading-[1.7] text-[#14203a]/70">{e.dates.note}</p>
    <ul className="mt-3 divide-y divide-[#14203a]/12 border-y border-[#14203a]/12">
      {e.dates.rows.map((r) => (
        <li key={`${r.when}${r.what}`} className="flex items-center gap-3 py-3 text-[14px]">
          <b className="w-[86px] shrink-0 font-black tabular-nums">{r.when}</b>
          <span className="min-w-0 flex-1 break-keep font-bold leading-[1.5]">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline decoration-[#14203a]/25 underline-offset-4">{r.what}</a> : r.what}</span>
          {r.from && <DDay from={r.from} to={r.to} />}
        </li>
      ))}
    </ul>
  </>
);
