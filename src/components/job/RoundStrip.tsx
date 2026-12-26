import { Link } from '@/i18n/routing';
import { mockPath } from '@/content/job/paths';

/** 1회 – 5회 of one exam as links, the one being read filled in. */
export default function RoundStrip({ rounds, here, name }: { rounds: { id: string; round: number }[]; here: string; name: string }) {
  return (
    <nav aria-label={`${name} 모의고사 회차`} className="mb-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${rounds.length}, minmax(0, 1fr))` }}>
      {rounds.map((r) => (
        <Link key={r.id} href={mockPath(r.id)} aria-current={r.id === here ? 'page' : undefined} className={`flex h-12 items-center justify-center rounded-xl text-[15px] font-black tracking-[-0.03em] ${r.id === here ? 'bg-[#14203a] text-white' : 'bg-white text-[#14203a]/75 ring-1 ring-black/10'}`}>{r.round}회</Link>
      ))}
    </nav>
  );
}
