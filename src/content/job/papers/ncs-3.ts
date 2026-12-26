import { q as document } from '../questions/round3/document';
import { q as math } from '../questions/round3/ncsMath';
import { q as data } from '../questions/round3/ncsData';
import { q as problem } from '../questions/round3/problem';
import { ncsPaper } from './build';

export const paper = ncsPaper({ document, math, data, problem });
