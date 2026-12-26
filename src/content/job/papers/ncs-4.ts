import { q as document } from '../questions/round4/document';
import { q as math } from '../questions/round4/ncsMath';
import { q as data } from '../questions/round4/ncsData';
import { q as problem } from '../questions/round4/problem';
import { ncsPaper } from './build';

export const paper = ncsPaper({ document, math, data, problem });
