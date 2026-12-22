// 퍼즐띵크 큐브's columns beyond its guide (큐브 맞추는 법 is the guide, src/content/guides/puzzle-cube.tsx):
// /puzzle-cube/formulas and /puzzle-cube/kinds. Same copy shape and page layout as a guide (GuidePage's `column`).
import type { GuideCopy } from '@/content/guides/types';
import * as formulas from './formulas';
import * as kinds from './kinds';

export type CubeColumn = { slug: 'formulas' | 'kinds'; label: { ko: string; en: string }; updated: string; ko: GuideCopy; en: GuideCopy };
export const CUBE_ARTICLES: CubeColumn[] = [
  { slug: 'formulas', label: formulas.label, updated: formulas.updated, ko: formulas.ko, en: formulas.en },
  { slug: 'kinds', label: kinds.label, updated: kinds.updated, ko: kinds.ko, en: kinds.en },
];
export const cubeArticle = (slug: string) => CUBE_ARTICLES.find((a) => a.slug === slug) ?? null;
export const cubeArticlePath = (slug: string) => `/puzzle-cube/${slug}`;
