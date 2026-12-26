import { q as math } from '../questions/round3/math';
import { q as data } from '../questions/round3/data';
import { q as syllogism } from '../questions/round3/syllogism';
import { q as condition } from '../questions/round3/condition';
import { q as figure } from '../questions/round3/figure';
import { q as code } from '../questions/round3/code';
import { q as verbal } from '../questions/round3/verbal';
import { gsatPaper } from './build';

export const paper = gsatPaper({ math, data, syllogism, condition, figure, code, verbal });
