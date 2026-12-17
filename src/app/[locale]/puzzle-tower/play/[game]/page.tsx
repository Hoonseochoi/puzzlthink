import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import TowerShell from '@/components/puzzleTower/TowerShell';
import { TOWER_GAME_ELEMENT } from '@/components/puzzleTower/towerGames';
import { TOWER_SLUGS } from '@/lib/puzzleTower/floors';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; game: string }> }): Promise<Metadata> {
  const { locale, game } = await params;
  const en = locale === 'en';
  return pageMetadata({ locale, path: `/puzzle-tower/play/${game}`, title: en ? 'Puzzle Tower — floor' : '퍼즐의 탑 — 도전', description: en ? 'A floor of the Puzzle Tower.' : '퍼즐의 탑 한 층 도전.', noIndex: true });
}

/** One 퍼즐의 탑 floor: the floor's game (by its route) inside the tower's shell. */
export default async function TowerFloorPage({ params }: { params: Promise<{ locale: string; game: string }> }) {
  const { locale, game } = await params;
  setRequestLocale(locale);
  if (!TOWER_SLUGS.includes(game)) notFound();
  const el = TOWER_GAME_ELEMENT[game];
  return <TowerShell slug={game}>{el ? el() : null}</TowerShell>;
}
