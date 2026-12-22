/** 83450 → "1:23.45", 9120 → "9.12". */
export function fmtCube(ms: number, digits = 2) {
  const t = Math.max(0, Math.floor(ms)), m = Math.floor(t / 60000), s = Math.floor(t / 1000) % 60, f = digits ? `.${String(Math.floor((t % 1000) / 10 ** (3 - digits))).padStart(digits, '0')}` : '';
  return m ? `${m}:${String(s).padStart(2, '0')}${f}` : `${s}${f}`;
}
