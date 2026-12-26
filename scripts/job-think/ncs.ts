// NCS 수리 · 문제해결: keys computed again by formula, search or simulation, from the tables where there is one.
import { C, T, colOf, down, names, sum, top, type NumSpec } from './numbers.ts';
import { ok, perms, same } from './lib.ts';
import type { JobQ } from '../../src/content/job/types';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const S = (q: JobQ, row: string, col: string, t = 0) => String(q.tables![t].rows.find((r) => r[0] === row)![q.tables![t].head.indexOf(col)]);
const min = (n: string[], v: number[]) => top(n, v.map((x) => -x));
const won = (x: number) => `${Math.round(x).toLocaleString('en-US')}원`;
/** The one arrangement of `items` that fits; NaN-like 'none/many' otherwise. */
const only = (n: number, fit: (p: number[]) => boolean) => { const a = perms(n).filter(fit); return a.length === 1 ? a[0] : null; };

export const NCS: Record<string, NumSpec> = {
  'nc-01': { value: () => 5 + sum([2, 4, 6, 8, 10, 12]) },
  'nc-02': { text: () => won(9000 * 32 * 0.9 + 8000) },
  'nc-03': { text: () => won(500 * 1400 - 80 * 1360) },
  'nc-04': { value: () => (79 * 40 - 75 * 12 - 81 * 20) / 8 },
  'nc-05': { ask: 'wrong', s: {
    '전체 접수 건수는 분기마다 꾸준히 줄었다.': (q) => down(all(q)), '전화 접수는 분기마다 줄었다.': (q) => down(C(q, '전화')), '온라인 접수가 전화 접수보다 많아진 것은 3분기부터이다.': (q) => C(q, '온라인').findIndex((x, i) => x > C(q, '전화')[i]) === 2,
    '4분기 온라인 접수는 1분기보다 200건 많다.': (q) => C(q, '온라인')[3] - C(q, '온라인')[0] === 200, '3분기 전체 접수 건수는 780건이다.': (q) => all(q)[2] === 780 } },
  'nc-06': { value: () => Math.round((87 - 85 * 0.6) / 0.4) },
  'nc-07': { value: () => 240 / 8 + 1 + 240 / 8 },
  'nc-08': { lines: {
    '만족 비율이 가장 높은 시설은 공연장이다.': (q) => top(names(q), names(q).map((n) => T(q, n, '만족(명)') / T(q, n, '조사 인원(명)'))) === '공연장', '체육관과 수영장의 만족 비율은 같다.': (q) => near(T(q, '체육관', '만족(명)') / T(q, '체육관', '조사 인원(명)'), T(q, '수영장', '만족(명)') / T(q, '수영장', '조사 인원(명)')),
    '‘보통’이라고 답한 사람은 도서관이 가장 많다.': (q) => top(names(q), names(q).map((n) => T(q, n, '조사 인원(명)') - T(q, n, '만족(명)') - T(q, n, '불만족(명)'))) === '도서관' } },
  'nc-09': { value: () => Math.round(5 * (120 * 0.98 + 80 * 0.99)) },
  'nc-10': { text: (q) => {
    const bill = (k: number) => { const [a, b, c] = q.tables![0].rows; const base = k <= 200 ? a[1] : k <= 400 ? b[1] : c[1]; return Number(base) + Math.min(k, 200) * +a[2] + Math.max(0, Math.min(k, 400) - 200) * +b[2] + Math.max(0, k - 400) * +c[2]; };
    const off = (s: string, x: number) => (s === '없음' ? x : s.includes('%') ? x * (1 - parseInt(s.split(' ').at(-1)!) / 100) : x - 20000);
    return min(names(q, 1), names(q, 1).map((n) => off(S(q, n, '할인', 1), bill(T(q, n, '사용량(kWh)', 1))))); } },
  'nc-11': { text: () => won(2400000 * 1.1 * 0.7) },
  'nc-12': { value: () => { let n = Infinity; for (let s = 1; s <= 132; s++) if (180 % s === 0 && 132 % s === 0) n = Math.min(n, (180 / s) * (132 / s)); return n; } },
  'nd-01': { text: (q) => `${((T(q, '사용량', '2022') - T(q, '사용량', '2025')) * 1000).toLocaleString('en-US')}kWh` },
  'nd-02': { text: (q) => names(q).filter((n) => 600 * T(q, n, '2025') < 500 * T(q, n, '2024')).join() || '없다' },
  'nd-03': { ask: 'wrong', s: {
    '2025년 월요일 방문객은 2024년보다 12% 늘었다.': (q) => near(C(q, '2025년')[0] / C(q, '2024년')[0], 1.12), '다섯 요일을 평균한 방문객은 2025년이 2024년보다 5명 많다.': (q) => near((sum(C(q, '2025년')) - sum(C(q, '2024년'))) / 5, 5), '2025년 방문객이 2024년보다 줄어든 요일은 화요일뿐이다.': (q) => q.charts![0].x.filter((_, i) => C(q, '2025년')[i] < C(q, '2024년')[i]).join() === '화',
    '두 해 모두 월요일 방문객이 가장 많다.': (q) => ['2024년', '2025년'].every((n) => top(q.charts![0].x, C(q, n)) === '월'), '2025년 월요일과 금요일 방문객을 더하면 다섯 요일 합계의 45%를 넘는다.': (q) => (C(q, '2025년')[0] + C(q, '2025년')[4]) / sum(C(q, '2025년')) > 0.45 } },
  'nd-04': { text: (q) => { const rate = (p: number) => Number(q.tables![0].rows[p >= 90 ? 0 : p >= 80 ? 1 : p >= 70 ? 2 : 3][1]); return top(names(q, 1), names(q, 1).map((n) => T(q, n, '기본급(만 원)', 1) * rate(T(q, n, '점수(점)', 1)))); } },
  'nd-05': { lines: {
    '책이 가장 많은 학교는 C이다.': (q) => top(names(q), names(q).map((n) => books(q, n))) === 'C', 'B와 D의 책 수는 같다.': (q) => books(q, 'B') === books(q, 'D'), '사서 1명당 책 수가 가장 많은 학교는 C이다.': (q) => top(names(q), names(q).map((n) => books(q, n) / (T(q, n, '학생(명)') / T(q, n, '사서 1명당 학생(명)')))) === 'C' } },
  'nd-06': { text: (q) => `${top(['2022', '2023', '2024', '2025'], C(q, '신청').slice(1).map((x, i) => x / C(q, '신청')[i]))}년` },
  'nm1-m-1': { value: () => { let x = 3; for (let i = 0; i < 6; i++) x = i % 2 ? x * 2 : x + 1; return x; } },
  'nm1-m-2': { text: () => won(50000 - 50000 * 0.8 * 0.9) },
  'nm1-m-3': { value: () => Math.round(2.5 / (1 / 60 + 1 / 90)) },
  'nm1-m-4': { text: () => { let g = 0, n = 0; for (let i = 1; i < 10; i++) for (let j = i + 1; j < 10; j++) { n++; if ((i + j) % 2 === 0) g++; } return near(g / n, 4 / 9) ? '4/9' : `${g}/${n}`; } },
  'nm1-m-5': { value: () => (38 * 30 - 40 * 18) / 12 },
  'nm1-m-6': { text: (q) => names(q).filter((n) => T(q, n, '2025 집행') / T(q, n, '2025 예산') < T(q, n, '2024 집행') / T(q, n, '2024 예산')).join() },
  'nm1-m-7': { ask: 'wrong', s: {
    '네 기관의 예산을 합한 금액은 2025년이 2024년보다 50억 원 많다.': (q) => sum(colOf(q, '2025 예산')) - sum(colOf(q, '2024 예산')) === 50, '2024년에 집행하지 않은 금액이 가장 큰 기관은 C이다.': (q) => top(names(q), names(q).map((n) => T(q, n, '2024 예산') - T(q, n, '2024 집행'))) === 'C', '2025년 집행액은 네 기관 모두 2024년보다 많다.': (q) => names(q).every((n) => T(q, n, '2025 집행') > T(q, n, '2024 집행')),
    'C의 2025년 예산은 2024년보다 줄었다.': (q) => T(q, 'C', '2025 예산') < T(q, 'C', '2024 예산'), '2025년 네 기관의 집행액 합계는 800억 원을 넘는다.': (q) => sum(colOf(q, '2025 집행')) > 800 } },
  'nm1-m-8': { ask: 'right', s: {
    '두 노선의 이용객 차이는 2025년에 가장 작다.': (q) => min(q.charts![0].x, C(q, '1호선').map((x, i) => Math.abs(x - C(q, '2호선')[i]))) === '2025', '2호선 이용객은 해마다 줄었다.': (q) => down(C(q, '2호선')), '2025년 1호선 이용객은 2021년보다 27% 늘었다.': (q) => near(C(q, '1호선')[4] / C(q, '1호선')[0], 1.27),
    '1호선 이용객이 전년보다 가장 많이 늘어난 해는 2022년이다.': (q) => top(['2022', '2023', '2024', '2025'], C(q, '1호선').slice(1).map((x, i) => x - C(q, '1호선')[i])) === '2022', '두 노선 이용객의 합은 2021년이 가장 크다.': (q) => top(q.charts![0].x, C(q, '1호선').map((x, i) => x + C(q, '2호선')[i])) === '2021' } },
  'nm1-m-9': { value: (q) => Math.round((C(q, '1호선')[4] * 1.1 + C(q, '2호선')[4] * 0.95) * 1000) },
  'nm1-m-10': { value: () => Math.round(4 + (1 - 4 * (1 / 12 + 1 / 20 + 1 / 30)) / (1 / 20 + 1 / 30)) },

  'np-01': { text: (q) => { const n = names(q).filter((x) => ['가격(40%)', '품질(40%)', '납기(20%)'].every((c) => T(q, x, c) >= 60)); return top(n, n.map((x) => T(q, x, '가격(40%)') * 0.4 + T(q, x, '품질(40%)') * 0.4 + T(q, x, '납기(20%)') * 0.2)); } },
  'np-02': { text: (q) => names(q).filter((n) => { const age = T(q, n, '나이(만)'), army = Math.min(2, parseInt(S(q, n, '군 복무')) || 0), home = S(q, n, '주거'); return age >= 19 && age <= 34 + army && parseInt(S(q, n, '이사 후')) < 6 && parseInt(S(q, n, '월 소득')) <= 280 && home !== '자기 집' && (home.includes('1억') || home.includes('천만')); }).join() },
  'np-03': { text: () => { const busy = [[9, 10.5], [14, 15], [11, 12], [16, 24], [13, 14], [0, 11], [12, 13]]; for (let t = 9; t <= 17; t += 0.5) if (busy.every(([a, b]) => t + 1 <= a || t >= b)) return `${Math.floor(t)}시${t % 1 ? ' 30분' : ''}`; return ''; } },
  'np-04': { value: (q) => { const d: Record<string, number> = { A: 0 }; for (let k = 0; k < 9; k++) for (const [e, w] of q.tables![0].rows) { const [x, y] = String(e).split(' – '); for (const [u, v] of [[x, y], [y, x]]) if (u in d && !(d[v] <= d[u] + +w)) d[v] = d[u] + +w; } return d.E; } },
  'np-05': { text: (q) => { const h = 6, f: Record<string, (x: number) => number> = { 햇살: (x) => x * h, 바람: (x) => x * h * 0.8, 구름: (x) => x * h + 5000, 노을: (x) => x * (h - 1), 새벽: (x) => (x + 3000) * h }; return won(Math.min(...names(q).filter((n) => T(q, n, '정원(명)') >= 6).map((n) => f[n](T(q, n, '1시간 요금(원)'))))); } },
  'np-07': { ask: 'right', s: (() => { const P = perms(5).filter(([a, b, c, d, e]) => a < 2 && b === d + 1 && c !== 4 && e === 1); const all5 = (f: (p: number[]) => boolean) => () => P.length > 0 && P.every(f); return {
    '라 팀은 목요일에 받는다.': all5((p) => p[3] === 3), '나 팀은 목요일에 받는다.': all5((p) => p[1] === 3), '다 팀은 월요일에 받는다.': all5((p) => p[2] === 0), '가 팀은 화요일에 받는다.': all5((p) => p[0] === 1), '다 팀은 나 팀보다 늦게 받는다.': all5((p) => p[2] > p[1]) }; })() },
  'np-08': { text: () => won(59800 * 2 + 2 * Math.min(85000, 80000) + 3 * 20000 + 3 * 24000 - 8000) },
  'np-10': { value: (q) => { const end: Record<string, number> = {}; for (const [n, d, p] of q.tables![0].rows) end[String(n)[0]] = +d + Math.max(0, ...(p === '없음' ? [] : String(p).split(', ').map((x) => end[x]))); return Math.max(...Object.values(end)); } },
  'nm1-p-1': { text: (q) => { const n = names(q).filter((x) => T(q, x, '정원(명)') >= 50 && T(q, x, '본사에서 거리(km)') <= 80 && S(q, x, '식당') === '있음'); return min(n, n.map((x) => T(q, x, '하루 대관료(만 원)'))); } },
  'nm1-p-2': { text: (q) => { const n = names(q).filter((x) => T(q, x, '정원(명)') >= 50); return min(n, n.map((x) => 3 * T(q, x, '하루 대관료(만 원)') + 2 * 0.5 * T(q, x, '본사에서 거리(km)') + (S(q, x, '식당') === '없음' ? 50 * 3 * 2 : 0))); } },
  'nm1-p-3': { ask: 'right', s: (() => { const W: boolean[][] = []; for (let m = 0; m < 32; m++) { const w = [0, 1, 2, 3, 4].map((i) => !!(m & (1 << i))); const [j, h, d, r, s] = w; if ((!j || h) && (!h || !d) && d !== r && (s || j) && !r) W.push(w); } const every = (f: (w: boolean[]) => boolean) => () => W.length > 0 && W.every(f); return {
    '소라가 간다.': every((w) => w[4]), '지수가 간다.': every((w) => w[0]), '현우가 간다.': every((w) => w[1]), '다은이 가지 않는다.': every((w) => !w[2]), '출장을 가는 사람은 한 명이다.': every((w) => w.filter(Boolean).length === 1) }; })() },
  'nm1-p-4': { text: () => won(Math.min(15000, Math.ceil((14 * 60 + 5 - 620 - 30) / 10) * 500) / 2) },
  'nm1-p-5': { text: (q) => { const n = names(q).filter((x) => T(q, x, '근무 연수(년)') >= 4); const v = (x: string) => T(q, x, '실적') * 0.5 + T(q, x, '교육') * 0.2 + T(q, x, '평판') * 0.3 - (S(q, x, '징계') === '있음' ? 5 : 0); const win = [...n].sort((a, b) => (near(v(a), v(b)) ? T(q, b, '실적') - T(q, a, '실적') : v(b) - v(a))).slice(0, 2); return names(q).filter((x) => win.includes(x)).join(', '); } },
  'nm1-p-6': { value: () => { for (let t = 9; t <= 17; t++) if ([0, 2, 5].every((d) => t - d >= 9 && t - d + 1 <= 18)) return t; return NaN; } },
  'nm1-p-7': { text: (q) => { const p = only(5, ([a, b, c, d]) => a !== 4 && b === a - 2 && c === d + 1); return p ? q.choices[p.indexOf(1)] : 'not one'; } },
  'nm1-p-8': { text: () => { let best = Infinity; for (let a = 0; a <= 25; a++) for (let b = 0; b <= 5; b++) for (let c = 0; c <= 3; c++) if (a + 5 * b + 10 * c >= 23) best = Math.min(best, a * 22000 + b * 100000 + c * 185000); return won(best); } },
  'nm1-p-9': { ask: 'right', s: (() => { const back = (days: number) => { const h = days * 4; return h === 0 ? 24 : h < 12 ? 16 : h < 18 ? 12 : 0; }; return {
    '2일차 교육을 마친 뒤 그만두면 16만 원을 돌려받는다.': () => back(2) === 16, '4일차 교육을 마친 뒤 그만두면 돌려받을 돈이 없다.': () => back(4) === 0, '교육 전날 그만두면 16만 원을 돌려받는다.': () => back(0) === 16, '5일차 교육을 마친 뒤 그만두면 12만 원을 돌려받는다.': () => back(5) === 12, '1일차 교육을 마친 뒤 그만두면 12만 원을 돌려받는다.': () => back(1) === 12 }; })() },
  'nm1-p-10': { text: (q) => [0, 1, 2, 3, 4].filter((w) => [w === 1, w !== 1, w !== 2, w !== 0 && w !== 2, w === 3].filter(Boolean).length === 1).map((i) => q.choices[i]).join() },
};
function books(q: JobQ, n: string) { return T(q, n, '학생(명)') * T(q, n, '학생 1명당 책(권)'); }
function all(q: JobQ) { return C(q, '전화').map((x, i) => x + C(q, '온라인')[i]); }

/** 문단 배열 (key = the finished board) and questions with no computable key, which are solved blind by separate readers instead. */
export function checkReading(qs: JobQ[]) {
  for (const q of qs) {
    if (q.board?.kind !== 'slots' || !q.board.done) { ok(q.id, true, ''); continue; }
    ok(q.id, q.choices[q.answer] === q.board.done.join(' - '), 'board and key differ');
    ok(q.id, q.choices.every((c) => same(c.split(' - '), q.passage!.map((p) => p.slice(0, 3)))), 'a choice does not hold every paragraph');
  }
}
/** The grid of np-03 against its text, hour by hour. */
export function checkGrid(q: JobQ) {
  const busy = [[[9, 10.5], [14, 15]], [[11, 12], [16, 24]], [[13, 14], [0, 11]]];
  const b = q.board; if (b?.kind !== 'grid') return ok(q.id, false, 'no grid');
  ok(q.id, b.done === busy.map((p) => b.cols.map((h) => (p.some(([x, y]) => +h < y && +h + 1 > x) ? 'X' : 'O')).join('')).join(''), 'grid');
}
