// Specs for more and round2–5 ncsMath, ncsData (see ../numbers.ts for the kinds of spec and the helpers).
import { C, T, colOf, down, names, rowOf, sum, top, up, type NumSpec } from '../numbers.ts';
import type { JobQ } from '../../../src/content/job/types';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const won = (x: number) => `${Math.round(x).toLocaleString('en-US')}원`;
const X = (q: JobQ) => q.charts![0].x;
const low = (n: string[], v: number[]) => top(n, v.map((x) => -x));
/** Each value minus the one before it. */
const steps = (a: number[]) => a.slice(1).map((x, i) => x - a[i]);
const gap = (a: number[], b: number[]) => a.map((x, i) => Math.abs(x - b[i]));
const plus = (a: number[], b: number[]) => a.map((x, i) => x + b[i]);
/** column a ÷ column b, row by row. */
const per = (q: JobQ, a: string, b: string) => names(q).map((n) => T(q, n, a) / T(q, n, b));
/** The first whole number (from 0) that fits. */
const first = (fit: (n: number) => boolean) => { for (let n = 0; n < 100000; n++) if (fit(n)) return n; return NaN; };
/** The only whole number below 100,000 that fits. */
const one = (fit: (n: number) => boolean) => { const a = Array.from({ length: 100000 }, (_, n) => n).filter(fit); return a.length === 1 ? a[0] : NaN; };
const frac = (a: number, b: number) => { const g = (x: number, y: number): number => (y ? g(y, x % y) : x); return `${a / g(a, b)}/${b / g(a, b)}`; };
/** 수열: makes every term by the rule (i from 0); NaN when a printed term differs. The '?' must be the last one. */
const seq = (f: (i: number, prev: number) => number): NumSpec => ({ value: (q) => {
  const s = q.series!; let x = NaN;
  for (let i = 0; i < s.length; i++) { x = f(i, x); if (i < s.length - 1 ? s[i] !== String(x) : s[i] !== '?') return NaN; }
  return x;
} });

export const NCS_MATH: Record<string, NumSpec> = {
  // ── more: 응용수리 ──
  'nc-13': seq((i, p) => (i ? p - 2 ** i : 90)),
  'nc-14': { value: () => (640 * 52) / 80 },
  'nc-15': { text: () => won((35000 / 100) * 900 * 1.01) },
  'nc-16': { value: () => { let v = 0, t = 0; while (v < 120) { t++; v += 120 / 40 - (t <= 30 ? 120 / 60 : 0); } return v === 120 ? t : NaN; } },
  'nc-17': { text: () => { const d = first((n) => n > 0 && n % 12 === 0 && n % 15 === 0); const t = new Date(Date.UTC(2025, 2, 2 + d)); return `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일`; } },
  'nc-18': { value: () => { const now = new Set<number>(); for (let m = 0; m < 360; m += 6) now.add(m); let n = 0; for (let m = 0; m < 360; m += 8) if (now.has(m)) n++; return n; } },
  'nc-19': { value: () => one((x) => 36 * 5 - 50 + x === 34 * 5) },
  'nc-20': { value: () => { const area = 2 * (5 + 4) * 2.5 - 5; return first((n) => n * 12 >= area * 2); } },
  'nc-21': { value: () => { const cost = (n: number) => 300000 + 9000 * n + 6000 * Math.min(n, 50) + 4000 * Math.max(0, n - 50); return first((n) => cost(n + 1) > 1200000); } },
  'nc-22': { text: () => { let hit = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 4; c++) if (+(a < 1) + +(b < 2) + +(c < 3) >= 2) hit++; return frac(hit, 24); } },
  'nc-23': { value: () => one((d) => d > 0 && near(d / 3 / 80 + (d * 2) / 3 / 60 - d / 80, 15 / 60)) },

  // ── round 2: 응용수리 ──
  'nm2-m-1': seq((i, p) => (i ? (i % 2 ? p / 2 : p + 8) : 48)),
  'nm2-m-2': { text: () => won((1200 + ((150 - 60) / 10) * 300) * 0.5) },
  'nm2-m-3': { value: () => 180 * one((t) => 180 * t === 60 * (t + 8)) },
  'nm2-m-4': { text: () => { let hit = 0, all = 0; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { all++; if (j === i + 1) hit++; } return frac(hit, all); } },
  'nm2-m-5': { value: () => one((x) => 95 + 81 * 3 + x === 82 * 5) },
  'nm2-m-6': { value: () => { let n = 0; for (let x = 0; x < 1200; x += 50) for (let y = 0; y < 900; y += 50) if (x >= 100 && x + 50 <= 1100 && y >= 100 && y + 50 <= 800) n++; return n; } },
  // ── round 3 ──
  'nm3-m-1': seq((i, p) => (i ? (i % 3 === 1 ? p + 3 : i % 3 === 2 ? p * 2 : p - 4) : 5)),
  'nm3-m-2': { text: () => won(500 * first((n) => n + Math.floor(n / 10) >= 132)) },
  'nm3-m-3': { value: () => first((t) => 25 * t + 35 * Math.max(0, t - 8) >= 1100) },
  'nm3-m-4': { value: () => { let n = 0; for (const lead of 'ABCDE') for (const vice of 'ABCDE') if (lead !== vice && lead !== 'A') n++; return n; } },
  'nm3-m-5': { value: () => { const p = [12, 8, 15], each = p.map((x) => (840 * x) / sum(p)); return Math.max(...each) - Math.min(...each); } },
  'nm3-m-6': { value: () => { let n = Infinity; for (let s = 1; s <= 60; s++) if (60 % s === 0 && 36 % s === 0) n = Math.min(n, (2 * (60 + 36)) / s); return n; } },
  // ── round 4 ──
  'nm4-m-1': seq((i) => (i % 2 ? 40 - 4 * ((i - 1) / 2) : 3 * 2 ** (i / 2))),
  'nm4-m-2': { value: () => Math.round(800 * 1.15) * 0.75 },
  'nm4-m-3': { value: () => one((w) => near((350 * 0.12) / (350 + w), 0.07)) },
  'nm4-m-4': { text: () => { let hit = 0, all = 0; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if (i !== j) { all++; if (i < 4 !== j < 4) hit++; } return frac(hit, all); } },
  'nm4-m-5': { value: () => first((x) => (234 * 5 + x) / 6 >= 240) },
  'nm4-m-6': { value: () => first((n) => 20000 + 300 * n < 12000 + 800 * n) },
  // ── round 5 ──
  'nm5-m-1': seq((i, p) => (i ? p * i : 3)),
  'nm5-m-2': { value: () => (300 * 1500) / 1250 },
  'nm5-m-3': { value: () => one((m) => m > 0 && near(m / 1000 / 4 - 6 / 60, m / 1000 / 6 + 4 / 60)) / 1000 },
  'nm5-m-4': { value: () => { let n = 0; const d = [0, 2, 5, 7]; for (const a of d) for (const b of d) for (const c of d) if (a !== 0 && a !== b && b !== c && a !== c && (100 * a + 10 * b + c) % 5 === 0) n++; return n; } },
  'nm5-m-5': { value: () => one((x) => x <= 120 && 77 * x + 57 * (120 - x) === 62 * 120) },
  'nm5-m-6': { value: () => { let n = 0; for (let x = 0; x < 20; x++) for (let y = 0; y < 14; y++) if (!(x === 8 || x === 9) && !(y === 5 || y === 6)) n++; return n; } },

  // ── more: 자료해석 ──
  'nd-07': { text: (q) => low(names(q), per(q, '한 묶음 값(원)', '한 묶음(권)')) },
  'nd-08': { value: (q) => Math.max(...gap(C(q, '2024년'), C(q, '2025년'))) * 100 },
  'nd-09': { ask: 'wrong', s: {
    '벤치 1개당 하루 이용객이 가장 적은 공원은 D이다.': (q) => low(names(q), per(q, '하루 이용객(명)', '벤치(개)')) === 'D',
    '하루 이용객 1명당 면적이 가장 넓은 공원은 B이다.': (q) => top(names(q), per(q, '면적(천 m²)', '하루 이용객(명)')) === 'B',
    'A와 D는 하루 이용객 1명당 면적이 같다.': (q) => { const p = per(q, '면적(천 m²)', '하루 이용객(명)'); return near(p[0], p[3]); },
    '면적이 가장 넓은 공원은 하루 이용객 1명당 면적이 가장 좁다.': (q) => top(names(q), colOf(q, '면적(천 m²)')) === low(names(q), per(q, '면적(천 m²)', '하루 이용객(명)')),
    '벤치 1개당 면적이 600m²인 공원은 세 곳이다.': (q) => per(q, '면적(천 m²)', '벤치(개)').filter((x) => near(x * 1000, 600)).length === 3 } },
  'nd-10': { lines: {
    '2025년 전자책 대출 권수는 2021년보다 60% 늘었다.': (q) => near(C(q, '전자책')[4] / C(q, '전자책')[0], 1.6),
    '종이책과 전자책의 대출 권수 차이는 해마다 줄었다.': (q) => down(gap(C(q, '종이책'), C(q, '전자책'))),
    '종이책과 전자책의 대출 권수 합계가 전년보다 가장 많이 늘어난 해는 2025년이다.': (q) => top(X(q).slice(1), steps(plus(C(q, '종이책'), C(q, '전자책')))) === '2025' } },
  'nd-11': { text: (q) => won(3 * (T(q, '팀원', '일비(하루)') + T(q, '팀원', '식비(하루)')) + 2 * Math.min(80000, T(q, '팀원', '숙박비 상한(하룻밤)'))) },
  'nd-12': { text: (q) => top(names(q), names(q).map((n) => T(q, n, '상담(건)') * T(q, n, '해결률(%)'))) },
  'nd-13': { ask: 'right', s: {
    '2025년 등본의 온라인 비율은 2022년보다 26%p 높다.': (q) => C(q, '등본')[3] - C(q, '등본')[0] === 26,
    '2025년 납세 증명의 온라인 비율은 2022년보다 14% 높아졌다.': (q) => near(C(q, '납세 증명')[3] / C(q, '납세 증명')[0], 1.14),
    '등본의 온라인 비율은 2023년부터 납세 증명보다 높았다.': (q) => C(q, '등본').every((x, i) => i < 1 || x > C(q, '납세 증명')[i]),
    '두 서류의 온라인 비율 차이가 가장 작은 해는 2022년이다.': (q) => low(X(q), gap(C(q, '등본'), C(q, '납세 증명'))) === '2022',
    '등본의 온라인 비율이 전년보다 가장 크게 높아진 해는 2025년이다.': (q) => top(X(q).slice(1), steps(C(q, '등본'))) === '2025' } },
  'nd-14': { value: (q) => { // both ways round the table must agree
    const second = T(q, '계', '2기') - T(q, '외국어', '2기') - T(q, '공예', '2기'), a = T(q, '컴퓨터', '1기') + second + T(q, '컴퓨터', '3기');
    const craft = T(q, '계', '1기') - T(q, '컴퓨터', '1기') - T(q, '외국어', '1기') + T(q, '공예', '2기') + T(q, '공예', '3기');
    return a === T(q, '계', '계') - T(q, '외국어', '계') - craft && T(q, '컴퓨터', '3기') + T(q, '외국어', '3기') + T(q, '공예', '3기') === T(q, '계', '3기') ? a : NaN; } },
  'nd-15': { lines: (() => { const cut = (q: JobQ) => names(q).map((n) => (1 - T(q, n, '2025 사용량(권)') / T(q, n, '2024 사용량(권)')) * 100); return {
    '목표를 이룬 부서는 기획부뿐이다.': (q: JobQ) => names(q).filter((_, i) => cut(q)[i] >= colOf(q, '2025 목표 감축률(%)')[i] - 1e-9).join() === '기획부',
    '실제 감축률이 가장 높은 부서는 감사부이다.': (q: JobQ) => top(names(q), cut(q)) === '감사부',
    '네 부서의 전체 사용량은 2024년보다 9% 넘게 줄었다.': (q: JobQ) => sum(colOf(q, '2025 사용량(권)')) < sum(colOf(q, '2024 사용량(권)')) * 0.91 }; })() },
  'nd-16': { lines: (() => {
    const m = (q: JobQ) => q.tables![0].rows.map((r) => r.slice(1).map((x) => (x === '–' ? 0 : Number(x))));
    const out = (q: JobQ) => m(q).map(sum), into = (q: JobQ) => m(q).map((_, i) => sum(m(q).map((r) => r[i]))); return {
    '네 구 사이의 이사만 볼 때, 들어온 사람이 나간 사람보다 많은 구는 세 곳이다.': (q: JobQ) => into(q).filter((x, i) => x > out(q)[i]).length === 3,
    '두 구 사이를 양쪽으로 오간 사람을 합하면 동구와 서구 사이가 가장 많다.': (q: JobQ) => { const n: string[] = [], v: number[] = []; m(q).forEach((r, i) => r.forEach((x, j) => { if (i < j) { n.push(names(q)[i] + names(q)[j]); v.push(x + m(q)[j][i]); } })); return top(n, v) === '동구서구'; },
    '네 구 사이의 이사만 볼 때, 서구는 들어온 사람과 나간 사람의 수가 같다.': (q: JobQ) => into(q)[1] === out(q)[1] }; })() },
  'nd-17': { text: (q) => { const rate = (y: string) => sum(names(q).map((n) => T(q, n, `${y} 신청자(명)`) * T(q, n, `${y} 수료율(%)`))) / sum(colOf(q, `${y} 신청자(명)`)); const d = Math.round((rate('2025') - rate('2024')) * 1e6) / 1e6; return d === 0 ? '변화가 없다.' : `${Math.abs(d)}%p ${d < 0 ? '낮' : '높'}아졌다.`; } },

  // ── round 2: 자료해석 ──
  'nm2-d-1': { text: (q) => won((T(q, '미술관', '2025 입장료 수입(백만 원)') * 1e6) / (T(q, '미술관', '2025 관람객(천 명)') * 1e3)) },
  'nm2-d-2': { ask: 'wrong', s: {
    '네 전시관의 관람객 합계는 2025년에 2024년보다 10% 늘었다.': (q) => near(sum(colOf(q, '2025 관람객(천 명)')) / sum(colOf(q, '2024 관람객(천 명)')), 1.1),
    '2025년 관람객이 2024년보다 줄어든 전시관은 한 곳이다.': (q) => per(q, '2025 관람객(천 명)', '2024 관람객(천 명)').filter((x) => x < 1).length === 1,
    '역사관과 미술관은 2024년 대비 2025년 관람객 증가율이 같다.': (q) => { const p = per(q, '2025 관람객(천 명)', '2024 관람객(천 명)'); return near(p[0], p[2]); },
    '2025년 입장료 수입이 가장 많은 전시관은 2025년 관람객도 가장 많다.': (q) => top(names(q), colOf(q, '2025 입장료 수입(백만 원)')) === top(names(q), colOf(q, '2025 관람객(천 명)')),
    '2025년 관람객 1명당 입장료 수입은 역사관과 자연관이 같다.': (q) => { const p = per(q, '2025 입장료 수입(백만 원)', '2025 관람객(천 명)'); return near(p[0], p[3]); } } },
  'nm2-d-3': { ask: 'right', s: (() => { const all = (q: JobQ) => plus(C(q, '평일'), C(q, '주말')); return {
    '평일과 주말의 대여 건수 차이는 5월에 가장 작다.': (q: JobQ) => low(X(q), gap(C(q, '평일'), C(q, '주말'))) === '5월',
    '주말 대여 건수는 달마다 늘었다.': (q: JobQ) => up(C(q, '주말')),
    '5월의 전체 대여 건수는 3월보다 30% 많다.': (q: JobQ) => near(all(q)[2] / all(q)[0], 1.3),
    '6월의 전체 대여 건수는 4월보다 적다.': (q: JobQ) => all(q)[3] < all(q)[1],
    '평일 대여 건수가 전달보다 가장 많이 늘어난 달은 5월이다.': (q: JobQ) => top(X(q).slice(1), steps(C(q, '평일'))) === '5월' }; })() },
  'nm2-d-4': { text: (q) => { const share = (m: string) => { const i = X(q).indexOf(m); return (C(q, '주말')[i] / (C(q, '평일')[i] + C(q, '주말')[i])) * 100; }; const d = Math.round((share('5월') - share('3월')) * 1e6) / 1e6; return d === 0 ? '서로 같다.' : `${Math.abs(d)}%p ${d < 0 ? '낮다' : '높다'}.`; } },
  // ── round 3 ──
  'nm3-d-1': { text: (q) => top(X(q), C(q, '당일 해결').map((x, i) => x / C(q, '접수')[i])) },
  'nm3-d-2': { ask: 'wrong', s: {
    '접수 건수가 전 분기보다 가장 많이 늘어난 분기는 2분기이다.': (q) => top(X(q).slice(1), steps(C(q, '접수'))) === '2분기',
    '접수된 날에 해결하지 못한 문의는 3분기가 가장 적다.': (q) => low(X(q), gap(C(q, '접수'), C(q, '당일 해결'))) === '3분기',
    '4분기의 당일 해결 건수는 1분기보다 50% 많다.': (q) => near(C(q, '당일 해결')[3] / C(q, '당일 해결')[0], 1.5),
    '접수된 문의 가운데 당일에 해결한 비율은 1분기와 4분기가 같다.': (q) => near(C(q, '당일 해결')[0] / C(q, '접수')[0], C(q, '당일 해결')[3] / C(q, '접수')[3]),
    '네 분기 동안 접수된 문의는 모두 2,500건보다 적다.': (q) => sum(C(q, '접수')) < 2500 } },
  'nm3-d-3': { text: (q) => top(names(q), per(q, '달린 거리(km)', '쓴 연료(L)')) },
  'nm3-d-4': { lines: (() => { const solo = (q: JobQ, y: string) => names(q).map((n) => (T(q, n, `${y} 가구(천 가구)`) * T(q, n, `${y} 1인 가구(%)`)) / 100); return {
    '2025년 1인 가구 수가 가장 많은 지역은 동부이다.': (q: JobQ) => top(names(q), solo(q, '2025')) === '동부',
    '서부는 전체 가구 수가 줄었지만 1인 가구 수는 늘었다.': (q: JobQ) => T(q, '서부', '2025 가구(천 가구)') < T(q, '서부', '2020 가구(천 가구)') && solo(q, '2025')[1] > solo(q, '2020')[1],
    '세 지역 모두 1인 가구의 비율이 5%p 이상 높아졌다.': (q: JobQ) => names(q).every((n) => T(q, n, '2025 1인 가구(%)') - T(q, n, '2020 1인 가구(%)') >= 5) }; })() },
  // ── round 4 ──
  'nm4-d-1': { text: (q) => top(names(q), per(q, '2025', '2024')) },
  'nm4-d-2': { ask: 'wrong', s: {
    '다섯 품목을 1kg씩 모두 산 금액은 2024년이 2023년보다 적다.': (q) => sum(colOf(q, '2024')) < sum(colOf(q, '2023')),
    '양파와 배추는 2024년과 2025년의 전년 대비 가격 변화율이 각각 서로 같다.': (q) => { const [a, b] = [rowOf(q, '양파'), rowOf(q, '배추')]; return near(a[1] / a[0], b[1] / b[0]) && near(a[2] / a[1], b[2] / b[1]); },
    '2024년에 전년보다 가격이 내린 품목은 두 개이다.': (q) => names(q).filter((n) => T(q, n, '2024') < T(q, n, '2023')).length === 2,
    '2025년에 당근 1kg은 배추 3kg보다 비싸다.': (q) => T(q, '당근', '2025') > 3 * T(q, '배추', '2025'),
    '다섯 품목 모두 2025년 가격이 2023년보다 높다.': (q) => names(q).every((n) => T(q, n, '2025') > T(q, n, '2023')) } },
  'nm4-d-3': { ask: 'right', s: {
    '경쟁률이 가장 높은 강좌는 코딩이다.': (q) => top(X(q), C(q, '신청자').map((x, i) => x / C(q, '정원')[i])) === '코딩',
    '신청자가 정원보다 적은 강좌는 두 개이다.': (q) => C(q, '신청자').filter((x, i) => x < C(q, '정원')[i]).length === 2,
    '신청자가 가장 많은 강좌는 요가이다.': (q) => top(X(q), C(q, '신청자')) === '요가',
    '정원을 넘은 신청자의 수가 가장 많은 강좌는 요가이다.': (q) => top(X(q), C(q, '신청자').map((x, i) => x - C(q, '정원')[i])) === '요가',
    '다섯 강좌의 신청자 합계는 정원 합계의 1.5배를 넘는다.': (q) => sum(C(q, '신청자')) > 1.5 * sum(C(q, '정원')) } },
  'nm4-d-4': { value: (q) => { const wait = (k: number) => sum(C(q, '신청자').map((x, i) => Math.max(0, x - C(q, '정원')[i] * k))); return Math.round(wait(1) - wait(1.2)); } },
  // ── round 5 ──
  'nm5-d-1': { value: (q) => (C(q, '가 시')[X(q).indexOf('2025')] * 3 * 30) / 1000 },
  'nm5-d-2': { ask: 'wrong', s: {
    '2025년 가 시의 1인당 사용량은 2021년보다 20% 줄었다.': (q) => near(C(q, '가 시')[4] / C(q, '가 시')[0], 0.8),
    '나 시의 1인당 사용량은 해마다 늘었다.': (q) => up(C(q, '나 시')),
    '나 시의 1인당 사용량이 가 시보다 많아진 것은 2024년부터이다.': (q) => C(q, '나 시').every((x, i) => x > C(q, '가 시')[i] === i >= X(q).indexOf('2024')),
    '두 도시의 1인당 사용량 차이가 가장 큰 해는 2021년이다.': (q) => top(X(q), gap(C(q, '가 시'), C(q, '나 시'))) === '2021',
    '가 시의 1인당 사용량이 전년보다 가장 많이 줄어든 해는 2025년이다.': (q) => low(X(q).slice(1), steps(C(q, '가 시'))) === '2025' } },
  'nm5-d-3': { value: (q) => { const p = per(q, '처리(건)', '직원(명)'); return Math.max(...p) - Math.min(...p); } },
  'nm5-d-4': { lines: {
    '직원 1명당 오류 건수가 가장 많은 지사는 남부이다.': (q) => top(names(q), per(q, '오류(건)', '직원(명)')) === '남부',
    '남부와 북부의 오류율은 같다.': (q) => near(T(q, '남부', '오류(건)') / T(q, '남부', '처리(건)'), T(q, '북부', '오류(건)') / T(q, '북부', '처리(건)')),
    '네 지사 전체의 오류율은 0.5%보다 높다.': (q) => sum(colOf(q, '오류(건)')) / sum(colOf(q, '처리(건)')) > 0.005 } },
};
