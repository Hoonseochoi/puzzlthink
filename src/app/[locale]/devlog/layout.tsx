// The 개발 blog frame for /devlog and its articles: support banner, post list (BlogShell), page.
import type { ReactNode } from 'react';
import BlogShell, { type BlogGroup } from '@/components/devlog/BlogShell';
import { DEVLOG_ACCENT } from '@/components/devlog/DevlogPage';
import { DEVLOG_CATEGORIES, devlogByCategory, devlogLocale } from '@/content/devlog';
import { GAMES } from '@/lib/gameCatalog';
import { contentNow } from '@/lib/publishAt';
import RouteMessages from '@/i18n/RouteMessages';

export default async function DevlogLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = devlogLocale(locale);
  // Read per render: prerendered articles carry the list as of the build, per-request pages the live one.
  const now = contentNow();
  const groups: BlogGroup[] = DEVLOG_CATEGORIES.map((c) => ({
    id: c.id,
    label: c[loc],
    items: devlogByCategory(c.id, now).map((a) => {
      const game = GAMES.find((g) => g.id === a.games[0]);
      return { slug: a.slug, title: a[loc].title, date: a.published, accent: game?.color && game.color !== '#2b2b31' ? game.color : DEVLOG_ACCENT };
    }),
  })).filter((g) => g.items.length > 0);
  return <RouteMessages route="devlog" locale={locale}><BlogShell groups={groups} locale={loc}>{children}</BlogShell></RouteMessages>;
}
