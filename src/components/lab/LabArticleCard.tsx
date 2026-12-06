// One article in the 게임 연구소 magazine: category tag (and series), title, one-line lead, date and reading time.
// No hooks, so the server-rendered /lab page draws it directly. Share/like/comment live on the article pages
// themselves (a separate footer), never on these cards.
import { Clock } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { LabArticle } from '@/content/lab';

export const labDate = (day: string | undefined) => (day ? day.replace(/-/g, '.') : '');

export default function LabArticleCard({ article, tag, minutesLabel, className = '' }: {
  article: LabArticle; tag: string; minutesLabel: (n: number) => string; className?: string;
}) {
  const a = article;
  return (
    <article className={`h-full ${className}`} style={{ ['--card' as string]: a.color }}>
      <Link href={a.path} className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-black/[0.07] bg-white shadow-[0_6px_20px_rgba(30,38,36,.04)] transition hover:-translate-y-0.5 hover:border-black/15 hover:shadow-[0_12px_30px_rgba(30,38,36,.09)]">
        <span className="h-1.5 w-full bg-(--card)" />
        <span className="flex flex-1 flex-col p-4">
          <span className="flex min-w-0 items-center gap-1.5 text-[10.5px] font-black">
            <span className="shrink-0 rounded-full bg-(--card)/12 px-2 py-0.5 text-[#17201e]">{tag}</span>
            {a.series && <span className="min-w-0 truncate text-black/40">{a.series.title}</span>}
          </span>
          <b className="mt-2.5 line-clamp-2 break-keep text-[16px] font-black leading-[1.35] tracking-[-0.03em] text-[#17201e] group-hover:underline group-hover:decoration-(--card) group-hover:decoration-2 group-hover:underline-offset-4">{a.title}</b>
          <span className="mt-1.5 line-clamp-2 break-keep text-[13px] leading-[1.55] text-black/55">{a.lead}</span>
          <span className="mt-auto flex items-center gap-2 pt-3 font-mono text-[11px] font-bold text-black/35">
            {a.date && <time dateTime={a.date}>{labDate(a.date)}</time>}
            {a.date && <span aria-hidden="true">·</span>}
            <span className="flex items-center gap-1"><Clock size={11} />{minutesLabel(a.minutes)}</span>
          </span>
        </span>
      </Link>
    </article>
  );
}
