// The 개발 blog frame for /devlog and its articles: support banner, post list (BlogShell), page.
import type { ReactNode } from 'react';
import BlogShell, { type BlogGroup } from '@/components/devlog/BlogShell';
import { DEVLOG_ACCENT } from '@/components/devlog/DevlogPage';
import { DEVLOG_CATEGORIES, devlogByCategory, devlogLocale } from '@/content/devlog';
import { GAMES } from '@/lib/gameCatalog';

export default async function DevlogLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = devlogLocale(locale);
  const groups: BlogGroup[] = DEVLOG_CATEGORIES.map((c) => ({
    id: c.id,
    label: c[loc],
    items: devlogByCategory(c.id).map((a) => {
      const game = GAMES.find((g) => g.id === a.games[0]);
      return { slug: a.slug, title: a[loc].title, date: a.published, accent: game?.color && game.color !== '#2b2b31' ? game.color : DEVLOG_ACCENT };
    }),
  })).filter((g) => g.items.length > 0);
  return <BlogShell groups={groups} locale={loc}>{children}</BlogShell>;
}
