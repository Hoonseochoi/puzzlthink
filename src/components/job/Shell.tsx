// Pieces the 취업띵크 pages share: the light page head, the breadcrumb and the "unofficial" line.
import { Link } from '@/i18n/routing';
import { richText } from '@/components/game-theory/GTBlocks';
import type { GTReference } from '@/content/game-theory/types';

/** `up`: the page between the section's front and this one (an exam). */
export function Crumbs({ here, up, dark = false }: { here: string; up?: { name: string; href: string }; dark?: boolean }) {
  return (
    <nav aria-label="breadcrumb" className={`flex flex-wrap items-center gap-1.5 text-xs font-bold ${dark ? 'text-white/50' : 'text-black/55'}`}>
      <Link href="/" className="hover:underline">PUZZLTHINK</Link><span>/</span><Link href="/job" className="hover:underline">취업띵크</Link><span>/</span>
      {up && <><Link href={up.href} className="hover:underline">{up.name}</Link><span>/</span></>}
      <span className={dark ? 'text-white/70' : 'text-black/75'}>{here}</span>
    </nav>
  );
}

export const UNOFFICIAL = '취업띵크는 PUZZLTHINK가 만든 비공식 연습 공간이에요. 삼성을 비롯한 어떤 회사, 한국산업인력공단을 비롯한 어떤 기관과도 관계가 없고, 문제는 모두 새로 만들었어요. 시험의 구성과 일정은 지원하는 곳의 공고가 언제나 우선이에요.';

export const Unofficial = ({ dark = false, className = '' }: { dark?: boolean; className?: string }) => <p className={`break-keep text-[12.5px] leading-[1.8] ${dark ? 'text-white/50' : 'text-black/55'} ${className}`}>{UNOFFICIAL}</p>;

export function Refs({ refs }: { refs: GTReference[] }) {
  return (
    <ul className="space-y-1.5 text-[13px] leading-[1.7] text-black/65">
      {refs.map((r) => <li key={r.title} className="break-keep">{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#14203a] underline decoration-black/25 underline-offset-4">{r.title}</a> : <b>{r.title}</b>}{r.note && ` — ${r.note}`}</li>)}
    </ul>
  );
}

export const Prose = ({ items }: { items: string[] }) => <div className="space-y-3 text-[14.5px] leading-[1.9] text-[#14203a]/80 [&_b]:!text-[#14203a] [&_strong]:!text-[#14203a]" style={{ '--accent': '#2349b3' } as React.CSSProperties}>{items.map((t, i) => <p key={i} className="break-keep">{richText(t)}</p>)}</div>;
