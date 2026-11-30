// 「암호 쪽지」 (퍼즐 크라임 EP.2, rulebook page 11): a Hangul cipher on consonants only. Vowels stay; the 14 basic
// consonants (ㄱ…ㅎ, in order) change in both the first sound and the final; double consonants and double finals stay.
//   거울 (mirror): fold the order in half, ㄱ↔ㅎ · ㄴ↔ㅍ · ㄷ↔ㅌ · … (coding and decoding are the same)
//   밀기 n (shift): written n steps forward in the order; read by going n steps back
// The rule is public (it is the puzzle); which setting opens each note is checked on the server.
const BASE = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'];
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

export type CipherSetting = { mode: 'mirror' } | { mode: 'shift'; n: number };

const mapper = (s: CipherSetting, decode: boolean) => (c: string) => {
  const i = BASE.indexOf(c);
  if (i < 0) return c;
  if (s.mode === 'mirror') return BASE[13 - i];
  const n = ((decode ? -s.n : s.n) % 14 + 14) % 14;
  return BASE[(i + n) % 14];
};

function apply(text: string, f: (c: string) => string) {
  return [...text].map((ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return BASE.includes(ch) ? f(ch) : ch;
    const cho = Math.floor(code / 588), jung = Math.floor((code % 588) / 28), jong = code % 28;
    const c2 = CHO.indexOf(f(CHO[cho])), j2 = jong ? JONG.indexOf(f(JONG[jong])) : 0;
    return String.fromCharCode(0xac00 + c2 * 588 + jung * 28 + j2);
  }).join('');
}

/** Read a coded line with a setting (what the player sees when the dials are set). */
export const decodeHangul = (text: string, s: CipherSetting) => apply(text, mapper(s, true));
/** Write a line in code (the story's notes were made this way). */
export const encodeHangul = (text: string, s: CipherSetting) => apply(text, mapper(s, false));
/** The code a setting sends to the server ("거울", or "밀기" and the steps, e.g. "밀기3"). */
export const settingCode = (s: CipherSetting) => (s.mode === 'mirror' ? '거울' : `밀기${s.n}`);
