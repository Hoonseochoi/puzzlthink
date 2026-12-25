// 「암호 쪽지」 in English: the same two rules as hangulCipher.ts, on the 26 letters. Capitals stay capitals; everything
// that is not a letter stays. The notes come coded from the server; the setting that reads them is checked there.
import type { CipherSetting } from './hangulCipher';

const A = 97, N = 26;
const at = (c: string, f: (i: number) => number) => {
  const low = c.toLowerCase(), i = low.charCodeAt(0) - A;
  if (i < 0 || i >= N) return c;
  const out = String.fromCharCode(A + ((f(i) % N) + N) % N);
  return c === low ? out : out.toUpperCase();
};

/** Read a coded line with a setting (A↔Z in the mirror; n steps back for a push). */
export const decodeLatin = (text: string, s: CipherSetting) => text.replace(/[a-z]/gi, (c) => at(c, (i) => (s.mode === 'mirror' ? N - 1 - i : i - s.n)));
/** The code a setting sends to the server. */
export const latinCode = (s: CipherSetting) => (s.mode === 'mirror' ? 'mirror' : `shift${s.n}`);
