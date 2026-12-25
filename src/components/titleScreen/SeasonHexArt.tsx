"use client";

import type { CSSProperties, ReactNode } from 'react';
import { useSeason } from '@/lib/useSeason';

type Look = { cell: string; edge: string; num: string; glow: string; line: string; frame: string; bg: string; cells: [string, string, string]; grid: string; halo: string; bulbs: string[] };
const LOOK: Record<'christmas' | 'galaxy' | 'classic', Look> = {
  christmas: {
    cell: '#f4efe2', edge: '#1f6b47', num: '#d7263d', glow: '#ff7d8c', line: '#1f8a5a',
    frame: 'linear-gradient(to bottom right, #ff7d8c, #d7263d, #1f6b47)', bg: '#0f2a22', cells: ['#fffaf0', '#eef5f3', '#fdf3e3'], grid: '#dbe6dc', halo: 'none', bulbs: ['#ff4d5e', '#ffc23d', '#46b4ff', '#ff86c8', '#7be07f'],
  },
  galaxy: {
    cell: '#2a1360', edge: '#b18aff', num: '#ffdf96', glow: '#ff3fd2', line: '#ffd3fb',
    frame: 'linear-gradient(to bottom right, #ff7ad9, #6a2be8, #1f9fd0)', bg: '#0c0428', cells: ['#2a1360', '#210e4d', '#34196f'], grid: '#4b3389', halo: '#8a1f9a', bulbs: ['#ffcf4d', '#ff7ad9', '#58dcff', '#b18aff', '#5fecb0'],
  },
  classic: {
    cell: '#eef6fb', edge: '#7f9bb5', num: '#21405e', glow: '#9ad8ff', line: '#1d4f91',
    frame: 'linear-gradient(to bottom right, #c9ecff, #3f8fcf)', bg: '#0f1a26', cells: ['#eef6fb', '#e3eff8', '#f6fafd'], grid: '#cfe0ee', halo: 'none', bulbs: [],
  },
};

/**
 * 육각 슬리더링크's title art and home card in the season's colours: only the colours are the browser's; the drawings
 * (LogicScenes, LogicPreview; `card` = with the home card's frame) take them from CSS variables and stay out of the browser's code.
 */
export default function SeasonHexArt({ card = false, children }: { card?: boolean; children: ReactNode }) {
  const k = LOOK[useSeason() ?? 'classic'];
  const vars: Record<string, string> = {
    '--hx-cell': k.cell, '--hx-edge': k.edge, '--hx-num': k.num, '--hx-glow': k.glow, '--hx-line': k.line, '--hx-bg': k.bg, '--hx-grid': k.grid, '--hx-halo': k.halo,
    '--hx-bulbs': k.bulbs.length ? 'inline' : 'none',
    ...Object.fromEntries([...k.cells.map((c, i) => [`--hx-c${i}`, c]), ...k.bulbs.map((c, i) => [`--hx-b${i}`, c])]),
  };
  if (!card) return <div className="contents" style={vars as CSSProperties}>{children}</div>;
  return <div className="w-full -rotate-2 rounded-xl p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl" style={{ ...vars, background: k.frame } as CSSProperties}>{children}</div>;
}
