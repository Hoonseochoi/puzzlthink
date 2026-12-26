// 자주 묻는 질문 at the foot of a 취업띵크 page. The page gives the same items to faqJsonLd, so the two always match.
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { JobFaq } from '@/content/job/faq';
import { CHECKED } from '@/content/job/schedule';

export default function Faq({ items, className = '' }: { items: JobFaq[]; className?: string }) {
  return (
    <section aria-labelledby="job-faq" className={className}>
      <h2 id="job-faq" className="text-[22px] font-black tracking-[-0.045em] sm:text-[27px]">자주 묻는 질문</h2>
      <div className="mt-3 max-w-3xl divide-y divide-[#14203a]/12 border-y border-[#14203a]/12">
        {items.map((f) => (
          <div key={f.q} className="py-4">
            <h3 className="break-keep text-[16px] font-black leading-[1.5] tracking-[-0.03em]">{f.q}</h3>
            <p className="mt-1.5 break-keep text-[14.5px] leading-[1.8] text-[#14203a]/80">{f.a}</p>
            {f.src && <p className="mt-1.5 break-keep text-[12px] leading-[1.7] text-[#14203a]/60">출처: {f.src.map((s, i) => <span key={s.title}>{i > 0 && ', '}{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline decoration-black/25 underline-offset-4">{s.title}</a> : s.title}</span>)} (확인일 {CHECKED})</p>}
            {f.more && <Link href={f.more.href} className="mt-1 inline-flex min-h-11 items-center gap-1 text-[13.5px] font-black text-[#2349b3]">{f.more.name}<ArrowRight size={14} /></Link>}
          </div>
        ))}
      </div>
    </section>
  );
}
