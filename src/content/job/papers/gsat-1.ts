import { syllogismMock as syllogism } from '../questions/syllogism';
import { conditionMock as condition } from '../questions/condition';
import { figureMock as figure } from '../questions/figure';
import { codesMock as code } from '../questions/code';
import { verbalMock as verbal } from '../questions/verbal';
import { mathMock as math } from '../questions/math';
import { dataMock as data } from '../questions/data';
import { gsatPaper } from './build';

export const paper = gsatPaper({ math, data, syllogism, condition, figure, code, verbal });
