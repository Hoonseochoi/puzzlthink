// The Christmas "cute" numerals for 육각 슬리더링크: 슬리더링크's 0–3 plus 4–6 in the same hand (a hex clue goes up to 6).
// Stroke paths centred on (0, 0), about 0.44 tall in square-cell units, drawn with DIGIT_PEN; kept apart from the
// engine so the home card can draw them without loading the solver.
import { CUTE_DIGITS } from './slitherDigits';

export const HEX_DIGITS: Record<number, string> = {
  ...CUTE_DIGITS,
  4: 'M0.065 0.215L0.065 -0.215L-0.155 0.075L0.165 0.075',
  5: 'M0.125 -0.215L-0.085 -0.215L-0.11 -0.02C-0.01 -0.07 0.15 -0.045 0.148 0.085C0.145 0.235 -0.06 0.255 -0.14 0.165',
  6: 'M0.105 -0.205C-0.05 -0.245 -0.16 -0.1 -0.148 0.06C-0.138 0.2 -0.035 0.225 0.015 0.222C0.12 0.212 0.155 0.135 0.15 0.072C0.145 -0.02 0.07 -0.06 0 -0.055C-0.08 -0.05 -0.142 0 -0.148 0.06',
};
