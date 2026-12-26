import { q as math } from '../questions/round2/math';
import { q as data } from '../questions/round2/data';
import { q as syllogism } from '../questions/round2/syllogism';
import { q as condition } from '../questions/round2/condition';
import { q as figure } from '../questions/round2/figure';
import { q as code } from '../questions/round2/code';
import { q as verbal } from '../questions/round2/verbal';
import { gsatPaper } from './build';

export const paper = gsatPaper({ math, data, syllogism, condition, figure, code, verbal });
