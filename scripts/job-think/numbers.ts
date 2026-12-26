// 수열 · 응용수리 · 자료해석: every key is computed again, from a formula (or by counting) and from the table in the question.
import { ok, same, tuples } from './lib.ts';
import type { JobQ } from '../../src/content/job/types';

/** What a question's choices must satisfy. */
export type NumSpec =
  /** The number in the right choice; every other choice must hold a different number. */
  | { value: (q: JobQ) => number }
  /** The exact text of the right choice. */
  | { text: (q: JobQ) => string }
  /** Statement choices: which are true. right: one true choice; wrong: one false choice. */
  | { ask: 'right' | 'wrong'; s: Record<string, (q: JobQ) => boolean> }
  /** ㄱㄴㄷ lines: which are true; the right choice must name exactly those. */
  | { lines: Record<string, (q: JobQ) => boolean> };

export const numOf = (s: string) => Number(s.replace(/,/g, '').match(/-?\d+(\.\d+)?/)?.[0]);
export function checkNumbers(qs: JobQ[], specs: Record<string, NumSpec>, strict = true) {
  for (const q of qs) {
    const s = specs[q.id];
    if (!s) { if (strict) ok(q.id, false, 'no spec'); continue; }
    if ('value' in s) {
      const v = s.value(q);
      const good = q.choices.filter((c) => Math.abs(numOf(c) - v) < 1e-9);
      ok(q.id, good.length === 1 && good[0] === q.choices[q.answer], `value is ${v}`);
    } else if ('text' in s) {
      ok(q.id, q.choices[q.answer] === s.text(q), `answer is ${s.text(q)}`);
    } else if ('lines' in s) {
      ok(q.id, same(Object.keys(s.lines), q.lines ?? []), 'line text differs from the spec');
      const t = q.lines!.map((l, i) => (s.lines[l]?.(q) ? 'ㄱㄴㄷㄹㅁ'[i] : '')).filter(Boolean).join(', ');
      ok(q.id, q.choices[q.answer] === t, `true lines: ${t}`);
    } else {
      ok(q.id, same(Object.keys(s.s), q.choices), 'choice text differs from the spec');
      const good = q.choices.filter((c) => s.s[c]?.(q) === (s.ask === 'right'));
      ok(q.id, good.length === 1 && good[0] === q.choices[q.answer], `right: ${good.join(' / ') || 'none'}`);
    }
  }
}

// ── reading the question's own tables and charts ──
export const T = (q: JobQ, row: string, col: string, t = 0): number => { const tb = q.tables![t]; return Number(tb.rows.find((r) => r[0] === row)![tb.head.indexOf(col)]); };
export const rowOf = (q: JobQ, row: string, t = 0) => q.tables![t].rows.find((r) => r[0] === row)!.slice(1).map(Number);
export const colOf = (q: JobQ, col: string, t = 0) => { const tb = q.tables![t], i = tb.head.indexOf(col); return tb.rows.map((r) => Number(r[i])); };
export const names = (q: JobQ, t = 0) => q.tables![t].rows.map((r) => String(r[0]));
export const C = (q: JobQ, name: string) => q.charts![0].series.find((s) => s.name === name)!.v;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const at = (a: number[], best = Math.max(...a)) => a.indexOf(best);
/** The name with the largest value (checked to be the only one). */
export const top = (n: string[], v: number[], place = 1) => { const s = [...v].sort((a, b) => b - a); if (s[place - 1] - s[place] < 1e-9 || (place > 1 && s[place - 2] - s[place - 1] < 1e-9)) return 'tie'; return n[v.indexOf(s[place - 1])]; };
export const up = (a: number[]) => a.every((x, i) => !i || x > a[i - 1]);
export const down = (a: number[]) => a.every((x, i) => !i || x < a[i - 1]);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const frac = (a: number, b: number) => { const g = (x: number, y: number): number => (y ? g(y, x % y) : x); return `${a / g(a, b)}/${b / g(a, b)}`; };
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', JA = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ';

/** 수열: the i-th term (from 0) by the rule; every printed term must match. */
export const SEQ: Record<string, (i: number) => string> = {
  'seq-01': (i) => String(3 + i * (i + 1)), 'seq-02': (i) => { let x = 2; for (let k = 0; k < i; k++) x = k % 2 ? x - 1 : x * 3; return String(x); }, 'seq-03': (i) => String(i % 2 ? 20 - 3 * ((i - 1) / 2) : 4 + 3 * (i / 2)),
  'seq-04': (i) => { let [a, b] = [1, 3]; for (let k = 0; k < i; k++) [a, b] = [b, a + b]; return String(a); }, 'seq-05': (i) => `${2 * i + 1}/${2 ** (i + 1)}`, 'seq-06': (i) => AZ[1 + sum(Array.from({ length: i }, (_, k) => k + 2))],
  'seq-07': (i) => JA[Math.floor(i / 2) + (i % 2 ? 2 : 0)], 'seq-08': (i) => { let x = 2; for (let k = 0; k < i; k++) x += 3 ** k; return String(x); },
  'seq-10': (i) => `${AZ[sum(Array.from({ length: i + 1 }, (_, k) => k + 1)) - 1]}${3 * 2 ** i}`,
  'seq-11': (i) => { let x = 7; for (let k = 0; k < i; k++) x = k % 2 ? x - 4 : x * 2; return String(x); }, 'seq-12': (i) => AZ[2 + 3 * i], 'seq-13': (i) => { let x = 2; for (let k = 1; k <= i; k++) x *= k; return String(x); },
  'seq-14': (i) => String(i % 2 ? ((i + 1) / 2) ** 2 : 3 * 2 ** (i / 2)), 'seq-15': (i) => JA[13 - (i * (i + 1)) / 2], 'seq-16': (i) => String(5 + sum(Array.from({ length: i }, (_, k) => (k + 1) ** 2))),
  'seq-17': (i) => { let x = 64; for (let k = 0; k < i; k++) x *= k % 2 ? 1.5 : 0.5; return String(x); }, 'seq-19': (i) => frac(i + 1, 2 ** (i + 1)), 'seq-20': (i) => { let x = 1; for (let k = 2; k <= i + 1; k++) x *= k; return `${AZ[25 - (i * (i + 3)) / 2]}${x}`; },
};
/** Threes with one rule: the third number from the first two. */
const TRIPLE: Record<string, (a: number, b: number) => number> = { 'seq-09': (a, b) => a * b + 1, 'seq-18': (a, b) => a * a - b * b };
export function checkSequence(qs: JobQ[]) {
  for (const q of qs) {
    const g = TRIPLE[q.id];
    if (g) {
      const rows = q.series!.map((s) => s.split(' '));
      ok(q.id, rows.slice(0, -1).every(([a, b, c]) => g(+a, +b) === +c), 'rule');
      ok(q.id, +q.choices[q.answer] === g(+rows.at(-1)![0], +rows.at(-1)![1]), 'answer');
      continue;
    }
    const f = SEQ[q.id];
    if (!f) { ok(q.id, false, 'no rule'); continue; }
    q.series!.forEach((t, i) => (t === '?' ? ok(q.id, q.choices[q.answer] === f(i), `answer is ${f(i)}`) : ok(q.id, t === f(i), `term ${i + 1} is ${f(i)}`)));
  }
}

export const NUMS: Record<string, NumSpec> = {
  'math-01': { value: () => { for (let m = 0; m <= 500; m++) if (near(m * 1.1 + (500 - m) * 0.95, 520)) return Math.round(m * 1.1); return NaN; } },
  'math-02': { value: () => { let left = 1, day = 0; while (left > 1e-9) { day++; left -= 1 / 10 + (day <= 3 ? 1 / 15 : 0); } return day; } },
  'math-03': { value: () => { for (let x = 1; x < 1000; x++) if (near((300 * 0.08 + x * 0.2) / (300 + x), 0.12)) return x; return NaN; } },
  'math-04': { value: () => (420 - 180) / ((720 + 180) / 45) },
  'math-05': { text: () => { let bad = 0, all = 0; for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { all++; if (i < 3 || j < 3) bad++; } return frac(bad, all); } },
  'math-06': { value: () => tuples(7, 2).filter((t) => sum(t) === 3 && sum(t.slice(4)) >= 1).length },
  'math-07': { value: () => { for (let c = 100; c < 100000; c += 100) if (near(c * 1.4 * 0.85 - c, 3800) || Math.abs(c * 1.4 * 0.85 - c - 3800) < 1e-6) return c; return NaN; } },
  'math-08': { value: () => { for (let n = 4; n < 200; n++) if (4 * n + 7 === 5 * (n - 4) + 2) return 4 * n + 7; return NaN; } },
  'math-09': { text: () => frac(400 * 3, 600 * 1 + 400 * 3) },
  'math-10': { value: () => { let n = 0; for (let t = 0; t <= 540; t++) if (t % 12 === 0 && t % 18 === 0 && t % 30 === 0) n++; return n; } },
  'gm1-math-1': { value: () => { for (let a = 0; a <= 800; a++) if (near(a * 1.2 + (800 - a) * 0.9, 840)) return Math.round((800 - a) * 0.9); return NaN; } },
  'gm1-math-2': { text: () => { let same2 = 0, all = 0; for (const t of tuples(6, 2)) if (sum(t) === 3) { all++; if (t[0] === t[1]) same2++; } return frac(same2, all); } },

  'data-01': { ask: 'wrong', s: {
    'C 사업장의 2025년 사용량은 2022년보다 늘었지만, 증가율은 30% 이하이다.': (q) => T(q, 'C', '2025') / T(q, 'C', '2022') <= 1.3, 'A 사업장의 사용량은 해마다 늘었다.': (q) => up(rowOf(q, 'A')), 'B 사업장의 사용량은 해마다 줄었다.': (q) => down(rowOf(q, 'B')),
    'A 사업장의 2025년 사용량은 2024년보다 7.5% 늘었다.': (q) => near(T(q, 'A', '2025') / T(q, 'A', '2024'), 1.075), '2025년 전체 사용량에서 B 사업장이 차지하는 비율은 30%를 넘는다.': (q) => T(q, 'B', '2025') / sum(colOf(q, '2025')) > 0.3 } },
  'data-02': { text: (q) => top(q.tables![0].head.slice(1), rowOf(q, '구매자').map((x, i) => x / rowOf(q, '방문자')[i])) },
  'data-03': { lines: {
    '이용자 수는 20대가 가장 많다.': (q) => top(names(q), users(q)) === '20대', '응답자 전체의 이용률은 60%를 넘는다.': (q) => sum(users(q)) / sum(colOf(q, '응답자(명)')) > 0.6, '40대와 50대 이상 이용자를 합하면 30대 이용자보다 적다.': (q) => users(q)[2] + users(q)[3] < users(q)[1],
    '응답자 전체의 이용률은 네 연령대 이용률의 평균과 같다.': (q) => near(sum(users(q)) / sum(colOf(q, '응답자(명)')) * 100, sum(colOf(q, '이용률(%)')) / 4) } },
  'data-04': { ask: 'right', s: (() => { const lv = (q: JobQ) => { const o = [100]; for (const g of C(q, '증가율')) o.push(o.at(-1)! * (1 + g / 100)); return o; }; return {
    '2020년부터 2025년까지 매출액이 가장 큰 해는 2024년이다.': (q: JobQ) => at(lv(q)) === 4, '매출액이 가장 큰 해는 2021년이다.': (q: JobQ) => at(lv(q)) === 1, '2023년 매출액은 2022년보다 적다.': (q: JobQ) => lv(q)[3] < lv(q)[2], '2025년 매출액은 2020년보다 적다.': (q: JobQ) => lv(q)[5] < lv(q)[0], '매출액이 전년보다 줄어든 해는 네 해이다.': (q: JobQ) => C(q, '증가율').filter((x) => x < 0).length === 4 }; })() },
  'data-05': { value: (q) => Math.round(T(q, '연구', '집행액') / (T(q, '연구', '집행률(%)') / 100) + T(q, '홍보', '예산') * T(q, '홍보', '집행률(%)') / 100) },
  'data-06': { lines: { 'A의 2025년 가격은 2020년의 1.25배이다.': (q) => near(T(q, 'A', '2025') / T(q, 'A', '2020'), 1.25), '2025년에 A의 가격은 B의 가격보다 높다.': () => false /* base prices are not given */, 'C의 2025년 가격은 2023년보다 10% 높다.': (q) => near(T(q, 'C', '2025') / T(q, 'C', '2023'), 1.1) } },
  'data-07': { text: (q) => top(names(q), names(q).map((n) => T(q, n, '면적(km²)') * T(q, n, '인구 밀도(명/km²)') * T(q, n, '65세 이상 비율(%)'))) },
  'data-08': { lines: (() => { const v = (q: JobQ, n: string, y: string) => T(q, n, y, 1) * T(q, '총수출액', y); const d = (q: JobQ) => names(q, 1).map((n) => v(q, n, '2025') - v(q, n, '2024')); return {
    '반도체 수출액은 2025년에 줄었다.': (q: JobQ) => v(q, '반도체', '2025') < v(q, '반도체', '2024'), '자동차 수출액은 2025년에 30% 넘게 늘었다.': (q: JobQ) => v(q, '자동차', '2025') / v(q, '자동차', '2024') > 1.3, '화학 수출액은 2025년에 줄었다.': (q: JobQ) => v(q, '화학', '2025') < v(q, '화학', '2024'), '수출액이 가장 많이 늘어난 것은 기타이다.': (q: JobQ) => top(names(q, 1), d(q)) === '기타' }; })() },
  'data-09': { text: (q) => { let s = 120; const st = C(q, '입고').map((x, i) => (s += x - C(q, '출고')[i])); return `${st[3]}개, ${q.charts![0].x[at(st, Math.min(...st))]}`; } },
  'data-10': { text: (q) => top(names(q), names(q).map((n) => T(q, n, '매출액(억 원)') * T(q, n, '영업이익률(%)')), 2) },

  'gm1-data-1': { ask: 'wrong', s: {
    '2025년 불량품 수가 가장 많은 공장은 C이다.': (q) => top(names(q), bad(q, '2025')) === 'C', '2025년 생산량이 2024년보다 줄어든 공장은 한 곳이다.': (q) => names(q).filter((n) => T(q, n, '2025 생산량(천 개)') < T(q, n, '2024 생산량(천 개)')).length === 1, 'A 공장의 2025년 생산량은 2024년보다 25% 늘었다.': (q) => near(T(q, 'A', '2025 생산량(천 개)') / T(q, 'A', '2024 생산량(천 개)'), 1.25),
    '2024년 불량률이 가장 높은 공장은 C이다.': (q) => top(names(q), colOf(q, '2024 불량률(%)')) === 'C', '2025년에 불량률이 2024년보다 높아진 공장은 D뿐이다.': (q) => names(q).filter((n) => T(q, n, '2025 불량률(%)') > T(q, n, '2024 불량률(%)')).join() === 'D' } },
  'gm1-data-2': { text: (q) => { const d = Math.round((sum(bad(q, '2025')) - sum(bad(q, '2024'))) * 1000); return d === 0 ? '변화가 없다.' : `${Math.abs(d).toLocaleString('en-US')}개 ${d < 0 ? '줄었다' : '늘었다'}.`; } },
  'gm1-data-3': { ask: 'right', s: {
    '전체 채용 인원에서 연구직이 차지하는 비율은 2025년이 2022년보다 높다.': (q) => T(q, '연구직', '2025') / sum(colOf(q, '2025')) > T(q, '연구직', '2022') / sum(colOf(q, '2022')), '전체 채용 인원은 2024년에 전년보다 줄었다.': (q) => sum(colOf(q, '2024')) < sum(colOf(q, '2023')),
    '사무직 채용이 전년보다 가장 많이 줄어든 해는 2023년이다.': (q) => { const r = rowOf(q, '사무직'), d = r.slice(1).map((x, i) => r[i] - x); return top(['2023', '2024', '2025'], d) === '2023'; }, '생산직 채용은 해마다 같은 수만큼 늘었다.': (q) => { const r = rowOf(q, '생산직'); return new Set(r.slice(1).map((x, i) => x - r[i])).size === 1; }, '2025년 연구직 채용은 2022년의 2배이다.': (q) => T(q, '연구직', '2025') === 2 * T(q, '연구직', '2022') } },
  'gm1-data-4': { value: (q) => { const next = names(q).map((n) => 2 * T(q, n, '2025') - T(q, n, '2024')); return Math.round((next[1] / sum(next)) * 100); } },
  'gm1-data-5': { text: (q) => `${top(q.charts![0].x, profit(q).map((p, i) => p / C(q, '매출액')[i]))}년` },
  'gm1-data-6': { ask: 'wrong', s: {
    '매출액이 전년보다 가장 많이 늘어난 해에 비용은 전년보다 줄었다.': (q) => { const s = C(q, '매출액'), c = C(q, '비용'), d = s.slice(1).map((x, i) => x - s[i]), i = at(d) + 1; return c[i] < c[i - 1]; }, '매출액은 해마다 늘었다.': (q) => up(C(q, '매출액')), '2025년 매출액은 2021년의 1.5배이다.': (q) => near(C(q, '매출액')[4] / C(q, '매출액')[0], 1.5), '이익은 2024년에 가장 크다.': (q) => top(q.charts![0].x, profit(q)) === '2024', '2023년 이익은 2022년보다 적다.': (q) => profit(q)[2] < profit(q)[1] } },
  'gm1-data-7': { text: (q) => names(q).map((n) => [n, T(q, n, '운임 수입(억 원)') / T(q, n, '화물량(천 톤)')] as const).sort((a, b) => b[1] - a[1]).map(([n]) => n).join(' – ') },
  'gm1-data-8': { lines: (() => { const tk = (q: JobQ, n: string) => T(q, n, '화물량(천 톤)') * T(q, n, '평균 운송 거리(km)'); return {
    '톤킬로는 도로와 철도가 같다.': (q: JobQ) => tk(q, '도로') === tk(q, '철도'), '전체 톤킬로에서 해운이 차지하는 비율은 60%를 넘는다.': (q: JobQ) => tk(q, '해운') / sum(names(q).map((n) => tk(q, n))) > 0.6, '톤킬로당 운임 수입은 철도가 해운보다 많다.': (q: JobQ) => T(q, '철도', '운임 수입(억 원)') / tk(q, '철도') > T(q, '해운', '운임 수입(억 원)') / tk(q, '해운') }; })() },
  'gm1-data-9': { value: (q) => 400 + sum(rowOf(q, '신규 가입')) - sum(rowOf(q, '해지')) },
  'gm1-data-10': { text: (q) => { let s = 400; const hit: string[] = []; rowOf(q, '해지').forEach((x, i) => { if (x / s > 0.1) hit.push(`${i + 1}분기`); s += rowOf(q, '신규 가입')[i] - x; }); return hit.join(', '); } },
  'gm1-data-11': { ask: 'wrong', s: (() => { const r = (q: JobQ, n: string, y: string) => T(q, n, `${y} 연구개발비`) / T(q, n, `${y} 매출액`); return {
    '2025년에 매출액 대비 연구개발비 비율이 가장 높은 회사는 나이다.': (q: JobQ) => top(names(q), names(q).map((n) => r(q, n, '2025'))) === '나', '네 회사 모두 2025년 매출액이 2024년보다 늘었다.': (q: JobQ) => names(q).every((n) => T(q, n, '2025 매출액') > T(q, n, '2024 매출액')), '2025년 연구개발비가 2024년보다 줄어든 회사는 한 곳이다.': (q: JobQ) => names(q).filter((n) => T(q, n, '2025 연구개발비') < T(q, n, '2024 연구개발비')).length === 1,
    '가의 매출액 대비 연구개발비 비율은 2025년이 2024년보다 1%p 높다.': (q: JobQ) => near(r(q, '가', '2025') - r(q, '가', '2024'), 0.01), '다의 2025년 매출액은 2024년보다 10% 늘었다.': (q: JobQ) => near(T(q, '다', '2025 매출액') / T(q, '다', '2024 매출액'), 1.1) }; })() },
  'gm1-data-12': { text: (q) => names(q).filter((n) => T(q, n, '2025 연구개발비') / T(q, n, '2024 연구개발비') > T(q, n, '2025 매출액') / T(q, n, '2024 매출액')).join(', ') },
  'gm1-data-13': { value: (q) => Math.round(((200 * T(q, '전체', '평균 점수(점)') - 60 * T(q, '강남', '평균 점수(점)') - 40 * T(q, '종로', '평균 점수(점)')) / 100) * 10) / 10 },
  'gm1-data-14': { text: (q) => { const r = rowOf(q, '등록 대수'); return r.slice(1).map((x, i) => x - r[i]).join(', '); } },
  'gm1-data-15': { lines: (() => { const n = (q: JobQ, r: string, c: string) => (T(q, r, c) * T(q, r, '응답자(명)')) / 100; return {
    '자가용으로 통근하는 응답자는 공장이 본사의 3배보다 많다.': (q: JobQ) => n(q, '공장', '자가용') > 3 * n(q, '본사', '자가용'), '전체 응답자 가운데 대중교통으로 통근하는 비율은 45%이다.': (q: JobQ) => near((n(q, '본사', '대중교통') + n(q, '공장', '대중교통')) / 1000, 0.45), '자전거·도보로 통근하는 응답자 수는 본사와 공장이 같다.': (q: JobQ) => near(n(q, '본사', '자전거·도보'), n(q, '공장', '자전거·도보')) }; })() },
  'gm1-data-16': { value: (q) => { let [a, b] = [T(q, 'A', '2025'), T(q, 'B', '2025')], y = 2025; const [da, db] = [a - T(q, 'A', '2024'), b - T(q, 'B', '2024')]; while (b <= a) { a += da; b += db; y++; } return y; } },
  'gm1-data-17': { text: (q) => top(names(q), names(q).map((n) => (T(q, n, '2024 생산액(억 원)') * (1 + T(q, n, '생산액 증가율(%)') / 100)) / (T(q, n, '2024 인원(명)') * (1 + T(q, n, '인원 증가율(%)') / 100)))) },
  'gm1-data-18': { ask: 'wrong', s: (() => { const d = (q: JobQ) => C(q, '가 시').map((x, i) => Math.abs(x - C(q, '나 시')[i])), span = (a: number[]) => Math.max(...a) - Math.min(...a); return {
    '두 도시의 기온 차가 가장 큰 달은 7월이다.': (q: JobQ) => top(q.charts![0].x, d(q)) === '7월', '가 시의 기온이 나 시보다 높은 달은 두 달이다.': (q: JobQ) => C(q, '가 시').filter((x, i) => x > C(q, '나 시')[i]).length === 2, '가장 더운 달과 가장 추운 달의 기온 차는 가 시가 나 시보다 크다.': (q: JobQ) => span(C(q, '가 시')) > span(C(q, '나 시')), '3월에서 5월 사이에 가 시의 기온은 12℃ 올랐다.': (q: JobQ) => C(q, '가 시')[2] - C(q, '가 시')[1] === 12, '나 시의 기온이 가장 낮은 달은 1월이다.': (q: JobQ) => at(C(q, '나 시'), Math.min(...C(q, '나 시'))) === 0 }; })() },
};
function users(q: JobQ) { return names(q).map((n) => (T(q, n, '응답자(명)') * T(q, n, '이용률(%)')) / 100); }
function bad(q: JobQ, y: string) { return names(q).map((n) => (T(q, n, `${y} 생산량(천 개)`) * T(q, n, `${y} 불량률(%)`)) / 100); }
function profit(q: JobQ) { return C(q, '매출액').map((x, i) => x - C(q, '비용')[i]); }
