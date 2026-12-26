import { q as document } from '../questions/round5/document';
import { q as math } from '../questions/round5/ncsMath';
import { q as data } from '../questions/round5/ncsData';
import { q as problem } from '../questions/round5/problem';
import { ncsPaper } from './build';

export const paper = ncsPaper({ document, math, data, problem });
