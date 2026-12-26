import { ncsVerbalMock as document } from '../questions/ncsVerbal';
import { ncsDataMock as data, ncsMathMock as math } from '../questions/ncsMath';
import { ncsProblemMock as problem } from '../questions/ncsProblem';
import { ncsPaper } from './build';

export const paper = ncsPaper({ document, math, data, problem });
