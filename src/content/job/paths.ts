// Paths and metadata of 취업띵크. The section is Korean only: /en/job… sends the reader to the Korean page, and the pages
// name no English alternate.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SITE_URL, pageMetadata } from '@/lib/seo';

export const JOB_PATH = '/job';
export const JOB_NAME = '취업띵크';
export const JOB_UPDATED = '2026-12-26';
/** /job/gsat */
export const examPath = (exam: string) => `${JOB_PATH}/${exam}`;
/** /job/gsat/condition; `set` is exam/type (JobSetId). */
export const setPath = (set: string) => `${JOB_PATH}/${set}`;
export const mockPath = (id: string) => `${JOB_PATH}/mock/${id}`;
export const readPath = (slug: string) => `${JOB_PATH}/read/${slug}`;
export const SCHEDULE_PATH = `${JOB_PATH}/schedule`;

export const MOCKS_PATH = `${JOB_PATH}/mock`;
/** An ItemList of pages of the section. */
export const itemList = (items: { name: string; path: string }[]) => ({ '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, url: `${SITE_URL}/ko${x.path}` })) });

export function koOnly(locale: string, path: string) {
  if (locale !== 'ko') redirect(`/ko${path}`);
}

export function jobMetadata(o: { path: string; title: string; description: string; keywords?: string[]; noIndex?: boolean | 'follow' }): Metadata {
  const m = pageMetadata({ locale: 'ko', ...o });
  const url = `${SITE_URL}/ko${o.path}`;
  return { ...m, alternates: { canonical: url, languages: { ko: url } }, openGraph: { ...m.openGraph, alternateLocale: [] } };
}
