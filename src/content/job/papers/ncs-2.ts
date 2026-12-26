import { q as document } from '../questions/round2/document';
import { q as math } from '../questions/round2/ncsMath';
import { q as data } from '../questions/round2/ncsData';
import { q as problem } from '../questions/round2/problem';
import { ncsPaper } from './build';

export const paper = ncsPaper({ document, math, data, problem });
