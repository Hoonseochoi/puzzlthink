// Specs for more/data and round4–5 math, data (see ../numbers.ts for the kinds of spec and the helpers).
import { C, T, colOf, down, names, rowOf, sum, top, up, type NumSpec } from '../numbers.ts';
import { perms, tuples } from '../lib.ts';
import type { JobQ } from '../../../src/content/job/types';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const over = (a: number, b: number) => a - b > 1e-9;
const avg = (a: number[]) => sum(a) / a.length;
const diff = (a: number[]) => a.slice(1).map((x, i) => x - a[i]);
const minus = (a: number[], b: number[]) => a.map((x, i) => x - b[i]);
const mul = (a: number[], b: number[]) => a.map((x, i) => x * b[i]);
const div = (a: number[], b: number[]) => a.map((x, i) => x / b[i]);
const neg = (a: number[]) => a.map((x) => -x);
const X = (q: JobQ) => q.charts![0].x;
/** Wherever `a` is larger, `b` is larger too ('…일수록'). */
const together = (a: number[], b: number[]) => a.every((x, i) => a.every((y, j) => !(x > y) || b[i] > b[j]));
const span = (a: number[]) => Math.max(...a) - Math.min(...a);
const whole = (x: number) => { if (Math.abs(x - Math.round(x)) > 1e-6) throw new Error(`not whole: ${x}`); return Math.round(x); };
/** The value to `d` places; refuses one that does not end there. */
const exact = (x: number, d = 1) => { const k = 10 ** d; if (Math.abs(x * k - Math.round(x * k)) > 1e-6) throw new Error(`not exact: ${x}`); return Math.round(x * k) / k; };
const frac = (a: number, b: number) => { const g = (x: number, y: number): number => (y ? g(y, x % y) : x); return `${a / g(a, b)}/${b / g(a, b)}`; };

// materials used by more than one spec
const recycle = (q: JobQ, n: string) => sum(rowOf(q, n));
const guests = (q: JobQ) => C(q, '당일 방문객').map((x, i) => x + C(q, '숙박객')[i]);
const perPlug = (q: JobQ) => mul(colOf(q, '1대당 하루 충전 횟수(회)'), colOf(q, '1회 평균 충전량(kWh)'));
const perPlace = (q: JobQ) => mul(perPlug(q), colOf(q, '충전기 수(대)'));
const hall = (q: JobQ, n: string) => C(q, n).map((x) => (x / 100) * T(q, '이용자', n));
const sold = (q: JobQ, n: string) => C(q, n).map((x) => (x / 100) * T(q, '객실 수', n));
const finish = (q: JobQ) => div(colOf(q, '수료자(명)'), colOf(q, '신청자(명)'));
const paid = (q: JobQ) => mul(colOf(q, '이용자(만 명)'), colOf(q, '유료 이용자 비율(%)')).map((x) => x / 100);
const income = (q: JobQ) => mul(paid(q), colOf(q, '유료 이용자 1인당 요금(원)'));
const month = (q: JobQ) => { const v = C(q, '누적 강수량'); return [v[0], ...diff(v)]; };
const running = (q: JobQ) => div(C(q, '가동 시간'), C(q, '계획 시간'));
const made = (q: JobQ) => mul(C(q, '가동 시간'), rowOf(q, '생산량'));

export const GSAT45: Record<string, NumSpec> = {
  // ── practice ──
  'data-11': { ask: 'wrong', s: {
    '나 양식장의 2025년 출하량은 2023년보다 20% 줄었다.': (q) => near(T(q, '나', '2025') / T(q, '나', '2023'), 0.8),
    '가 양식장의 2024년 출하량은 2023년보다 10% 늘었다.': (q) => near(T(q, '가', '2024') / T(q, '가', '2023'), 1.1),
    '네 양식장의 출하량 합은 해마다 늘었다.': (q) => up(['2023', '2024', '2025'].map((y) => sum(colOf(q, y)))),
    '다 양식장의 출하량은 해마다 30톤씩 늘었다.': (q) => diff(rowOf(q, '다')).every((x) => x === 30),
    '2025년 출하량은 가 양식장이 라 양식장보다 30% 넘게 많다.': (q) => over(T(q, '가', '2025'), T(q, '라', '2025') * 1.3) } },
  'data-12': { value: (q) => { const v = C(q, '접수량'); return v.filter((x) => x > avg(v)).length; } },
  'data-13': { lines: {
    '등록률은 요가가 가장 높다.': (q) => top(names(q), div(colOf(q, '등록(명)'), colOf(q, '정원(명)'))) === '요가',
    '빈자리가 가장 많은 프로그램은 배드민턴이다.': (q) => top(names(q), minus(colOf(q, '정원(명)'), colOf(q, '등록(명)'))) === '배드민턴',
    '네 프로그램을 합친 등록률은 85%를 넘는다.': (q) => over(sum(colOf(q, '등록(명)')) / sum(colOf(q, '정원(명)')), 0.85),
    '한 달 수강료 수입은 수영이 나머지 세 프로그램의 합보다 많다.': (q) => { const r = mul(colOf(q, '등록(명)'), colOf(q, '월 수강료(만 원)')); return r[0] > r[1] + r[2] + r[3]; } } },
  'data-14': { value: (q) => { const at = (y: string) => C(q, '지수')[X(q).indexOf(y)]; return whole(((at('2025') - at('2021')) * 45) / at('2023')); } },
  'data-15': { value: (q) => { const n = rowOf(q, '평가 수'), s = sum(n.map((x, i) => x * (5 - i))); return exact((s + 30 * 5) / (sum(n) + 30)); } },
  'data-16': { value: (q) => whole((sum(rowOf(q, '거리(km)')) / 40) * 60 - sum(rowOf(q, '걸린 시간(분)').slice(0, 4))) },
  'data-17': { ask: 'right', s: {
    '다섯 달의 강수량 합은 올해가 평년보다 10mm 적다.': (q) => sum(C(q, '평년')) - sum(C(q, '올해')) === 10,
    '올해 강수량이 평년보다 많은 달은 두 달이다.': (q) => minus(C(q, '올해'), C(q, '평년')).filter((x) => x > 0).length === 2,
    '올해 6월 강수량은 평년보다 20% 많다.': (q) => near(C(q, '올해')[2] / C(q, '평년')[2], 1.2),
    '평년 대비 올해 강수량의 비율이 가장 낮은 달은 7월이다.': (q) => top(X(q), neg(div(C(q, '올해'), C(q, '평년')))) === '7월',
    '8월 강수량은 평년과 올해 모두 7월보다 적다.': (q) => ['평년', '올해'].every((n) => C(q, n)[4] < C(q, n)[3]) } },
  'data-18': { text: (q) => top(names(q), mul(colOf(q, '이용자 수').map((x) => 1 + x / 100), colOf(q, '1인당 이용 시간').map((x) => 1 + x / 100)), 2) },
  'data-19': { value: (q) => { const f = (n: string, c: string) => T(q, n, c), r = (n: string) => f(n, '재활용률(%)'), w = (n: string) => f(n, '반입량(톤)'); for (let x = 1; x < 5000; x++) if (near((w('A') * r('A') + x * r('B') + w('C') * r('C')) / (w('A') + x + w('C')), r('전체'))) return x; return NaN; } },
  'data-20': { lines: {
    '연면적이 넓은 건물일수록 용적률이 높다.': (q) => together(colOf(q, '연면적'), div(colOf(q, '연면적'), colOf(q, '대지 면적'))),
    'A와 D는 건폐율이 같지만 용적률은 다르다.': (q) => { const a = div(colOf(q, '건축 면적'), colOf(q, '대지 면적')), b = div(colOf(q, '연면적'), colOf(q, '대지 면적')); return near(a[0], a[3]) && !near(b[0], b[3]); },
    '모든 층의 바닥 면적이 건축 면적과 같다면, B와 C의 층수는 같다.': (q) => { const f = div(colOf(q, '연면적'), colOf(q, '건축 면적')).map(whole); return f[1] === f[2]; },
    'C의 용적률이 B와 같아지려면 C의 연면적이 30㎡ 늘어나야 한다.': (q) => near((T(q, 'C', '연면적') + 30) / T(q, 'C', '대지 면적'), T(q, 'B', '연면적') / T(q, 'B', '대지 면적')) } },

  // ── round 4 ──
  'gm4-math-1': { value: () => { const list = 5000 * 1.3; return whole(150 * list + 50 * list * 0.8 - 200 * 5000); } },
  'gm4-math-2': { value: () => perms(5).filter((p) => p.indexOf(0) < p.indexOf(1) && ![0, 4].includes(p.indexOf(2))).length },
  'gm4-data-1': { ask: 'wrong', s: {
    '수거량 중 종이의 비율은 A구가 B구보다 낮다.': (q) => T(q, 'A', '종이') / recycle(q, 'A') < T(q, 'B', '종이') / recycle(q, 'B'),
    '네 구 모두 종이를 가장 많이 수거했다.': (q) => names(q).every((n) => top(['종이', '플라스틱', '캔·고철', '유리'], rowOf(q, n)) === '종이'),
    'D구의 전체 수거량은 C구의 2배이다.': (q) => recycle(q, 'D') === 2 * recycle(q, 'C'),
    '네 구의 캔·고철 수거량을 모두 합하면 180톤이다.': (q) => sum(colOf(q, '캔·고철')) === 180,
    '플라스틱을 많이 수거한 구일수록 종이도 많이 수거했다.': (q) => together(colOf(q, '플라스틱'), colOf(q, '종이')) } },
  'gm4-data-2': { value: (q) => { for (let x = 1; x < 1000; x++) if (near((T(q, 'C', '플라스틱') + x) / (recycle(q, 'C') + x), 0.4)) return x; return NaN; } },
  'gm4-data-3': { ask: 'right', s: {
    '대기 시간이 가장 많이 줄어든 진료과는 소아과이다.': (q) => top(X(q), minus(C(q, '2024년'), C(q, '2025년'))) === '소아과',
    '모든 진료과의 대기 시간이 10% 이상 줄었다.': (q) => div(C(q, '2025년'), C(q, '2024년')).every((x) => x <= 0.9 + 1e-9),
    '내과와 안과는 대기 시간이 줄어든 비율이 같다.': (q) => { const r = div(C(q, '2025년'), C(q, '2024년')); return near(r[0], r[2]); },
    '2025년에 대기 시간이 두 번째로 긴 진료과는 소아과이다.': (q) => top(X(q), C(q, '2025년'), 2) === '소아과',
    '2025년에 환자 수가 많은 진료과일수록 대기 시간이 길다.': (q) => together(rowOf(q, '환자 수'), C(q, '2025년')) } },
  'gm4-data-4': { value: (q) => exact(sum(mul(rowOf(q, '환자 수'), C(q, '2025년'))) / sum(rowOf(q, '환자 수'))) },
  'gm4-data-5': { value: (q) => { const s = (i: number) => C(q, '당일 방문객')[i] * 5 + C(q, '숙박객')[i] * 12; return s(4) - s(0); } },
  'gm4-data-6': { ask: 'wrong', s: {
    '숙박객이 전년보다 가장 많이 늘어난 해는 2023년이다.': (q) => top(X(q).slice(1), diff(C(q, '숙박객'))) === '2023',
    '당일 방문객이 전년보다 줄어든 해는 2025년뿐이다.': (q) => X(q).slice(1).filter((_, i) => diff(C(q, '당일 방문객'))[i] < 0).join() === '2025',
    '전체 관광객은 해마다 20만 명씩 늘었다.': (q) => diff(guests(q)).every((x) => x === 20),
    '2024년 당일 방문객 수는 같은 해 숙박객 수의 1.5배이다.': (q) => near(C(q, '당일 방문객')[3] / C(q, '숙박객')[3], 1.5),
    '2025년 전체 관광객의 절반이 숙박객이다.': (q) => near(C(q, '숙박객')[4] / guests(q)[4], 0.5) } },
  'gm4-data-7': { text: (q) => `${top(names(q), perPlace(q))}, ${top(names(q), perPlug(q))}` },
  'gm4-data-8': { lines: {
    '하루 충전 요금 수입은 D가 가장 많다.': (q) => top(names(q), mul(perPlace(q), colOf(q, '요금(원/kWh)'))) === 'D',
    '충전 1회당 평균 요금은 D가 가장 비싸다.': (q) => top(names(q), mul(colOf(q, '1회 평균 충전량(kWh)'), colOf(q, '요금(원/kWh)'))) === 'D',
    '다른 조건이 그대로일 때 C의 1대당 하루 충전 횟수가 1회 늘면, C의 하루 충전량은 30% 넘게 늘어난다.': (q) => { const n = T(q, 'C', '1대당 하루 충전 횟수(회)'); return over((n + 1) / n, 1.3); } } },
  'gm4-data-9': { text: (q) => div(rowOf(q, '응대한 전화'), rowOf(q, '걸려 온 전화')).map((x) => whole(x * 100)).join(', ') },
  'gm4-data-10': { value: (q) => whole(sum(rowOf(q, '걸려 온 전화')) * 0.9 - sum(rowOf(q, '응대한 전화'))) },
  'gm4-data-11': { ask: 'wrong', s: {
    '공연장 이용자가 전년보다 가장 많이 늘어난 해는 2025년이다.': (q) => top(X(q).slice(1), diff(hall(q, '공연장'))) === '2025',
    '2022년 이용자는 공연장이 도서관보다 30만 명 적다.': (q) => near(hall(q, '도서관')[1] - hall(q, '공연장')[1], 30),
    '2024년 공연장 이용자는 2023년보다 25% 늘었다.': (q) => near(hall(q, '공연장')[3] / hall(q, '공연장')[2], 1.25),
    '2024년에 지수는 공연장이 높지만 이용자는 도서관이 많다.': (q) => C(q, '공연장')[3] > C(q, '도서관')[3] && hall(q, '도서관')[3] > hall(q, '공연장')[3],
    '도서관 이용자의 전년 대비 증가율은 해마다 낮아졌다.': (q) => { const v = hall(q, '도서관'); return down(diff(v).map((x, i) => x / v[i])); } } },
  'gm4-data-12': { value: (q) => { const base = sum(rowOf(q, '이용자')), lib = hall(q, '도서관')[4] * 1.1; return exact(((base * 1.5 - lib) / T(q, '이용자', '공연장')) * 100); } },
  'gm4-data-13': { text: (q) => top(names(q), div(colOf(q, '전용 면적'), colOf(q, '임대 면적')), 2) },
  'gm4-data-14': { value: (q) => { let v = 567; for (const g of C(q, '증가율').slice(1).reverse()) v /= 1 + g / 100; return whole(v); } },
  'gm4-data-15': { lines: {
    '비 온 날 하루의 평균 강수량은 나가 가장 많다.': (q) => top(names(q), div(colOf(q, '강수량(mm)'), colOf(q, '비 온 날(일)'))) === '나',
    '비 온 날이 많은 관측소일수록 강수량도 많다.': (q) => together(colOf(q, '비 온 날(일)'), colOf(q, '강수량(mm)')),
    '네 관측소 강수량의 평균은 170mm보다 적다.': (q) => avg(colOf(q, '강수량(mm)')) < 170,
    '다의 강수량은 라보다 35% 넘게 많다.': (q) => over(T(q, '다', '강수량(mm)'), 1.35 * T(q, '라', '강수량(mm)')) } },
  'gm4-data-16': { value: (q) => { const a = rowOf(q, '가'), b = rowOf(q, '나'); if (!near(a[1] / a[0], a[2] / a[1]) || b[1] - b[0] !== b[2] - b[1]) throw new Error('not constant'); return whole(Math.abs(a[2] * (a[2] / a[1]) ** 2 - (b[2] + 2 * (b[2] - b[1])))); } },
  'gm4-data-17': { text: (q) => { const p = (y: string) => mul(colOf(q, `${y} 가동률(%)`), colOf(q, `${y} 시간당 생산량(개)`)), [a, b] = [p('2024'), p('2025')]; return names(q).filter((_, i) => b[i] < a[i]).join(', '); } },
  'gm4-data-18': { ask: 'wrong', s: {
    '두 선수가 함께 직전 대회보다 멀리 뛴 대회는 두 번이다.': (q) => { const [a, b] = ['가 선수', '나 선수'].map((n) => diff(C(q, n))); return a.filter((x, i) => x > 0 && b[i] > 0).length === 2; },
    '가 선수가 나 선수보다 멀리 뛴 대회는 세 번이다.': (q) => minus(C(q, '가 선수'), C(q, '나 선수')).filter((x) => x > 0).length === 3,
    '여섯 대회 기록의 평균은 나 선수가 가 선수보다 높다.': (q) => avg(C(q, '나 선수')) > avg(C(q, '가 선수')),
    '가장 좋은 기록은 가 선수가 나 선수보다 1cm 길다.': (q) => Math.max(...C(q, '가 선수')) - Math.max(...C(q, '나 선수')) === 1,
    '가장 좋은 기록과 가장 나쁜 기록의 차는 가 선수가 더 크다.': (q) => span(C(q, '가 선수')) > span(C(q, '나 선수')) } },

  // ── round 5 ──
  'gm5-math-1': { value: () => whole(((400 * 0.12 + 80 * 0.05) / (400 - 80 + 80)) * 100) },
  'gm5-math-2': { text: () => { const win = [1, 2, 3], of = [2, 3, 4]; let n = 0; for (const t of tuples(3, 2)) if (sum(t) === 2) n += t.reduce((p, hit, i) => p * (hit ? win[i] : of[i] - win[i]), 1); return frac(n, 24); } },
  'gm5-data-1': { ask: 'right', s: {
    '네 작물의 재배 면적 합은 40ha 늘었다.': (q) => sum(colOf(q, '2025 면적(ha)')) - sum(colOf(q, '2024 면적(ha)')) === 40,
    '재배 면적이 늘어난 작물은 세 가지이다.': (q) => minus(colOf(q, '2025 면적(ha)'), colOf(q, '2024 면적(ha)')).filter((x) => x > 0).length === 3,
    '네 작물 모두 수확량이 2024년보다 늘었다.': (q) => minus(colOf(q, '2025 수확량(톤)'), colOf(q, '2024 수확량(톤)')).every((x) => x > 0),
    '2025년 배추의 재배 면적은 2024년보다 20% 늘었다.': (q) => near(T(q, '배추', '2025 면적(ha)') / T(q, '배추', '2024 면적(ha)'), 1.2),
    '2025년에 수확량이 가장 많은 작물은 양파이다.': (q) => top(names(q), colOf(q, '2025 수확량(톤)')) === '양파' } },
  'gm5-data-2': { text: (q) => { const d = whole(sum(names(q).map((n) => (T(q, n, '2024 수확량(톤)') / T(q, n, '2024 면적(ha)')) * T(q, n, '2025 면적(ha)') - T(q, n, '2025 수확량(톤)')))); return `${Math.abs(d).toLocaleString('en-US')}톤 ${d > 0 ? '많았다' : '적었다'}.`; } },
  'gm5-data-3': { ask: 'right', s: {
    '3분기 하루 평균 판매 객실은 나 호텔이 60실 더 많다.': (q) => near(sold(q, '나 호텔')[2] - sold(q, '가 호텔')[2], 60),
    '모든 분기에 가 호텔이 나 호텔보다 객실을 많이 판매했다.': (q) => minus(sold(q, '가 호텔'), sold(q, '나 호텔')).every((x) => x > 0),
    '1분기에서 2분기 사이에 가동률은 가 호텔이 더 많이 올랐다.': (q) => diff(C(q, '가 호텔'))[0] > diff(C(q, '나 호텔'))[0],
    '두 호텔의 가동률 차는 모든 분기에 10%p로 같다.': (q) => minus(C(q, '가 호텔'), C(q, '나 호텔')).every((x) => Math.abs(x) === 10),
    '4분기에 나 호텔의 빈 객실은 하루 평균 180실이다.': (q) => near(T(q, '객실 수', '나 호텔') - sold(q, '나 호텔')[3], 180) } },
  'gm5-data-4': { value: (q) => whole(90 * (sum(sold(q, '나 호텔')) - sum(sold(q, '가 호텔')))) },
  'gm5-data-5': { text: (q) => top(names(q), neg(div(colOf(q, '교육비(만 원)'), colOf(q, '수료자(명)')))) },
  'gm5-data-6': { ask: 'wrong', s: {
    '수료하지 못한 사람이 가장 적은 과정은 안전이다.': (q) => top(names(q), minus(colOf(q, '수료자(명)'), colOf(q, '신청자(명)'))) === '안전',
    '안전 과정과 리더십 과정의 수료율은 같다.': (q) => { const r = finish(q), n = names(q); return near(r[n.indexOf('안전')], r[n.indexOf('리더십')]); },
    '교육비가 가장 많이 든 과정은 코딩이다.': (q) => top(names(q), colOf(q, '교육비(만 원)')) === '코딩',
    '다섯 과정의 수료자를 모두 더하면 800명이 넘는다.': (q) => sum(colOf(q, '수료자(명)')) > 800,
    '코딩 과정은 신청자의 4분의 1이 수료하지 못했다.': (q) => near(1 - finish(q)[names(q).indexOf('코딩')], 0.25) } },
  'gm5-data-7': { value: (q) => { const h = mul(colOf(q, '이용자(만 명)'), colOf(q, '1인당 이용 시간(시간)')); return whole((h[names(q).indexOf('음악')] / sum(h)) * 100); } },
  'gm5-data-8': { lines: {
    '유료 이용자 수는 동영상 앱이 가장 많다.': (q) => top(names(q), paid(q)) === '동영상',
    '네 앱의 유료 이용자 수를 더하면 네 앱의 이용자 수를 더한 값의 10%를 넘는다.': (q) => over(sum(paid(q)) / sum(colOf(q, '이용자(만 명)')), 0.1),
    '월간 요금 수입은 음악 앱이 동영상 앱보다 30% 넘게 많다.': (q) => over(income(q)[1] / income(q)[0], 1.3),
    '요금 수입을 전체 이용자 수로 나눈 값은 웹툰 앱이 동영상 앱보다 적다.': (q) => { const r = div(income(q), colOf(q, '이용자(만 명)')); return r[2] < r[0]; } } },
  'gm5-data-9': { ask: 'right', s: {
    '3월 이후 한 달 강수량이 전달보다 줄어든 달은 5월뿐이다.': (q) => { const m = month(q); return X(q).filter((_, i) => i >= 2 && m[i] < m[i - 1]).join() === '5월'; },
    '한 달 강수량이 가장 적은 달은 1월이다.': (q) => top(X(q), neg(month(q))) === '1월',
    '4월 한 달 강수량은 3월의 2배이다.': (q) => month(q)[3] === 2 * month(q)[2],
    '1월부터 3월까지 내린 비는 모두 195mm이다.': (q) => sum(month(q).slice(0, 3)) === 195,
    '6월 한 달 동안 내린 비는 400mm이다.': (q) => month(q)[5] === 400 } },
  'gm5-data-10': { value: (q) => whole((C(q, '누적 강수량')[5] + month(q)[5] * 1.25) / 0.48) },
  'gm5-data-11': { ask: 'wrong', s: {
    '계획 시간 가운데 멈춰 있던 시간은 D 라인이 가장 길다.': (q) => { const d = minus(C(q, '계획 시간'), C(q, '가동 시간')); return d[3] === Math.max(...d); },
    'A 라인과 E 라인의 가동률은 같다.': (q) => near(running(q)[0], running(q)[4]),
    '다섯 라인을 합친 가동률은 87%를 넘는다.': (q) => over(sum(C(q, '가동 시간')) / sum(C(q, '계획 시간')), 0.87),
    'D 라인의 가동 시간은 E 라인의 3배를 넘는다.': (q) => C(q, '가동 시간')[3] > 3 * C(q, '가동 시간')[4],
    '가동률이 가장 높은 라인의 생산량이 가장 적다.': (q) => top(X(q), running(q)) === top(X(q), neg(made(q))) } },
  'gm5-data-12': { value: (q) => { const goal = running(q)[3]; return whole(sum(C(q, '계획 시간').map((p, i) => (p * goal - C(q, '가동 시간')[i]) * rowOf(q, '생산량')[i]))); } },
  'gm5-data-13': { value: (q) => { const all = ['A', 'C', 'D'].map((n) => T(q, n, '접수량(개)') / T(q, n, '구성비(%)')); if (!all.every((x) => near(x, all[0])) || sum(colOf(q, '구성비(%)')) !== 100) throw new Error('shares do not fit'); return whole(all[0] * T(q, 'B', '구성비(%)')); } },
  'gm5-data-14': { text: (q) => { const v = C(q, '충전기'); return v.slice(1).map((x) => whole((x / v[0]) * 100)).join(', '); } },
  'gm5-data-15': { lines: (() => { const area = (q: JobQ) => colOf(q, '사무실 면적(천 ㎡)'), empty = (q: JobQ) => mul(area(q), colOf(q, '공실률(%)')).map((x) => x / 100); return {
    '공실률이 높은 지역일수록 빈 사무실 면적도 넓다.': (q: JobQ) => together(colOf(q, '공실률(%)'), empty(q)),
    '네 지역을 합친 공실률은 8%보다 낮다.': (q: JobQ) => over(0.08, sum(empty(q)) / sum(area(q))),
    '다 지역의 빈 사무실만 절반으로 줄면, 네 지역을 합친 공실률은 7%보다 낮아진다.': (q: JobQ) => over(0.07, (sum(empty(q)) - empty(q)[2] / 2) / sum(area(q))),
    '빈 사무실 면적은 가 지역이 나 지역의 1.5배이다.': (q: JobQ) => near(empty(q)[0] / empty(q)[1], 1.5) }; })() },
  'gm5-data-16': { value: (q) => { const a = rowOf(q, '발생량'), b = rowOf(q, '재활용량'); if (a[2] - a[1] !== a[1] - a[0] || b[2] - b[1] !== b[1] - b[0]) throw new Error('not constant'); let [x, y, year] = [a[2], b[2], 2025]; while (y / x <= 0.75) { x += a[2] - a[1]; y += b[2] - b[1]; year++; } return year; } },
  'gm5-data-17': { value: (q) => { const fresh = (y: string) => { const t = (c: string) => T(q, y, c), all = t('전체 직원(명)'); for (let n = 0; n <= all; n++) if (near(n * t('신입 이수율(%)') + (all - n) * t('경력 이수율(%)'), all * t('전체 이수율(%)'))) return n; return NaN; }; return fresh('2025') - fresh('2024'); } },
  'gm5-data-18': { ask: 'wrong', s: {
    '3쿼터가 끝났을 때 나 팀이 앞서 있었다.': (q) => sum(C(q, '나 팀').slice(0, 3)) > sum(C(q, '가 팀').slice(0, 3)),
    '나 팀이 2점 차로 이겼다.': (q) => sum(C(q, '나 팀')) - sum(C(q, '가 팀')) === 2,
    '가 팀은 1·2쿼터 득점의 합이 3·4쿼터보다 1점 많다.': (q) => { const v = C(q, '가 팀'); return v[0] + v[1] - v[2] - v[3] === 1; },
    '두 팀 득점의 합이 가장 큰 쿼터는 4쿼터이다.': (q) => top(X(q), C(q, '가 팀').map((x, i) => x + C(q, '나 팀')[i])) === '4쿼터',
    '득점이 가장 많은 쿼터와 가장 적은 쿼터의 차는 나 팀이 더 크다.': (q) => span(C(q, '나 팀')) > span(C(q, '가 팀')) } },
};
