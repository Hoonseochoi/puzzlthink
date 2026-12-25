import { countPromo } from '@/lib/promoEvents';

export type HomeSection = 'hero' | 'daily' | 'quick' | 'chart' | 'shows' | 'new' | 'original' | 'puzzle' | 'versus' | 'now' | 'all' | 'search' | 'me';

/** Counts a tap on the home by section and target ('home-daily-puzzle-cube'): names of places and games only, never a person. */
export function homeClick(section: HomeSection, target: string) {
  const slug = target.toLowerCase().replace(/^\//, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'home';
  countPromo('banner_click', `home-${section}-${slug}`.slice(0, 40), false);
}
