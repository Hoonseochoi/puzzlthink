// Every mock exam's paper, by the mock's id (mocks.ts holds what is said about it).
import { paper as gsat1 } from './gsat-1';
import { paper as gsat2 } from './gsat-2';
import { paper as gsat3 } from './gsat-3';
import { paper as gsat4 } from './gsat-4';
import { paper as gsat5 } from './gsat-5';
import { paper as ncs1 } from './ncs-1';
import { paper as ncs2 } from './ncs-2';
import { paper as ncs3 } from './ncs-3';
import { paper as ncs4 } from './ncs-4';
import { paper as ncs5 } from './ncs-5';
import type { Paper } from './build';

export const PAPERS: Record<string, Paper> = { 'gsat-1': gsat1, 'gsat-2': gsat2, 'gsat-3': gsat3, 'gsat-4': gsat4, 'gsat-5': gsat5, 'ncs-1': ncs1, 'ncs-2': ncs2, 'ncs-3': ncs3, 'ncs-4': ncs4, 'ncs-5': ncs5 };
