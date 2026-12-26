// One paper at a time, for the browser: each is a chunk of its own.
import type { Paper } from './build';

export const loadPaper: Record<string, () => Promise<{ paper: Paper }>> = {
  'gsat-1': () => import('./gsat-1'),
  'gsat-2': () => import('./gsat-2'),
  'gsat-3': () => import('./gsat-3'),
  'gsat-4': () => import('./gsat-4'),
  'gsat-5': () => import('./gsat-5'),
  'ncs-1': () => import('./ncs-1'),
  'ncs-2': () => import('./ncs-2'),
  'ncs-3': () => import('./ncs-3'),
  'ncs-4': () => import('./ncs-4'),
  'ncs-5': () => import('./ncs-5'),
};
