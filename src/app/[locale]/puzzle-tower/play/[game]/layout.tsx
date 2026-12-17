import RouteMessages from '@/i18n/RouteMessages';
import { TOWER_SLUGS } from '@/lib/puzzleTower/floors';

// A 퍼즐의 탑 floor page sends its game's messages: those of the game's own route (src/i18n/routeNamespaces.ts), on top
// of the tower's (the puzzle-tower layout above).
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string; game: string }> }) {
  const { locale, game } = await params;
  if (!TOWER_SLUGS.includes(game)) return children;
  return <RouteMessages route={game} locale={locale}>{children}</RouteMessages>;
}
