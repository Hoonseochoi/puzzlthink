import { countPromo } from '@/lib/promoEvents';

export type HomeSection = 'hero' | 'daily' | 'quick' | 'update' | 'chart' | 'shows' | 'new' | 'original' | 'puzzle' | 'versus' | 'now' | 'all' | 'search' | 'me' | 'job' | 'lab' | 'rank';

/** Counts a tap on the home by section and target ('home-daily-puzzle-cube'): names of places and games only, never a person. */
export function homeClick(section: HomeSection, target: string) {
  tap('home', section, target);
}

export type MenuSection = 'open' | 'search' | 'me' | 'main' | 'history' | 'icons' | 'guide' | 'recent' | 'daily' | 'kind' | 'all' | 'place' | 'foot';
/** The same for the phone menu ('menu-place-records'). */
export const menuClick = (section: MenuSection, target = '') => tap('menu', section, target);

function tap(where: string, section: string, target: string) {
  const slug = target.toLowerCase().replace(/^\//, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'home';
  countPromo('banner_click', `${where}-${section}-${slug}`.slice(0, 40), false);
}
