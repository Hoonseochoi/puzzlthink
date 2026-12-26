import { q as math } from '../questions/round4/math';
import { q as data } from '../questions/round4/data';
import { q as syllogism } from '../questions/round4/syllogism';
import { q as condition } from '../questions/round4/condition';
import { q as figure } from '../questions/round4/figure';
import { q as code } from '../questions/round4/code';
import { q as verbal } from '../questions/round4/verbal';
import { gsatPaper } from './build';

export const paper = gsatPaper({ math, data, syllogism, condition, figure, code, verbal });
