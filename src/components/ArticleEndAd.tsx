import AdSlot from '@/components/AdSlot';

/**
 * The display ad at the very end of an article, after its own related lists (the `inline` unit). It took the place of a
 * multiplex grid on 2026-12-30, which Google mostly left empty. A display ad draws taps where a grid does not, so it
 * keeps about 150px clear of the links above it and of whatever follows.
 */
export default function ArticleEndAd({ tone = 'dark', className = '' }: { tone?: 'light' | 'dark'; className?: string }) {
  return <AdSlot placement="inline" tone={tone} className={`pb-16 pt-[150px] ${className}`} />;
}
