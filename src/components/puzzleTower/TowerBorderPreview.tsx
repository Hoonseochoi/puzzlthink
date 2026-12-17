"use client";

import { Stone } from '../StoneAvatar';

/**
 * A 퍼즐의 탑 border tier shown on a stone, for the tower page's rewards list. Its own file because StoneAvatar
 * imports TowerBorder (a stone inside TowerBorder.tsx would be an import cycle). The supporter cover is switched off
 * so the border itself shows; `name` (and `stone`) pick the icon inside — the player's own, or a plain stone.
 */
export function TowerBorderPreview({ tier, size, name, stone }: { tier: number; size: number; name: string; stone?: string | null }) {
  return <Stone name={name} size={size} stone={stone} cover={false} border={tier} />;
}
