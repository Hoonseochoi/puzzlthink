// The reading room of 취업띵크, in the order the section home lists it.
import type { JobArticle } from '../types';
import { GSAT_ARTICLES } from './gsat';
import { NCS_ARTICLES } from './ncs';
import { STUDY_ARTICLES } from './study';

export const JOB_ARTICLES: JobArticle[] = [...GSAT_ARTICLES, ...NCS_ARTICLES, ...STUDY_ARTICLES];
export const articleBySlug = (slug: string) => JOB_ARTICLES.find((a) => a.slug === slug);
