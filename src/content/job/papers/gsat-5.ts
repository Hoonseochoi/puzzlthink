import { q as math } from '../questions/round5/math';
import { q as data } from '../questions/round5/data';
import { q as syllogism } from '../questions/round5/syllogism';
import { q as condition } from '../questions/round5/condition';
import { q as figure } from '../questions/round5/figure';
import { q as code } from '../questions/round5/code';
import { q as verbal } from '../questions/round5/verbal';
import { gsatPaper } from './build';

export const paper = gsatPaper({ math, data, syllogism, condition, figure, code, verbal });
