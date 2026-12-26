// Specs for more/math and round2–3 math, data (see ../numbers.ts for the kinds of spec and the helpers).
import { C, T, colOf, down, names, rowOf, sum, top, up, type NumSpec } from '../numbers.ts';
import { perms, tuples } from '../lib.ts';
import type { JobQ } from '../../../src/content/job/types';

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const frac = (a: number, b: number) => { const g = (x: number, y: number): number => (y ? g(y, x % y) : x); return `${a / g(a, b)}/${b / g(a, b)}`; };
/** The only x of the range that fits. */
const only = (from: number, to: number, f: (x: number) => boolean, step = 1) => { const hit: number[] = []; for (let x = from; x <= to; x += step) if (f(x)) hit.push(x); return hit.length === 1 ? hit[0] : NaN; };
const diff = (a: number[]) => a.slice(1).map((x, i) => x - a[i]);
const chart = (q: JobQ) => q.charts![0];
const yr = (q: JobQ, s: string, x: string) => C(q, s)[chart(q).x.indexOf(x)];
const add = (a: number[], b: number[]) => a.map((x, i) => x + b[i]);
/** The one x whose value is the k-th largest. */
const topX = (q: JobQ, v: number[], k = 1) => top(chart(q).x, v, k);
/** Next terms of a row that keeps the same ratio / the same step; NaN if it does not. */
const ratioOn = (r: number[], n: number) => (r.slice(2).every((x, i) => near(x / r[i + 1], r[1] / r[0])) ? r.at(-1)! * (r[1] / r[0]) ** n : NaN);
const stepOn = (r: number[], n: number) => (new Set(diff(r)).size === 1 ? r.at(-1)! + n * (r[1] - r[0]) : NaN);

const good = (q: JobQ, n: string, y = T(q, n, '수율(%)')) => (T(q, n, '투입 웨이퍼(장)') * T(q, n, '웨이퍼 1장당 칩(개)') * y) / 100;
const net = (q: JobQ, n: string) => T(q, n, '전입') - T(q, n, '전출') + T(q, n, '출생') - T(q, n, '사망');
const pop = (q: JobQ, n: string) => T(q, n, '2024년 말 인구');
const reused = (q: JobQ) => rowOf(q, '발생량').map((x, i) => (x * C(q, '재활용률')[i]) / 100);
const done = (q: JobQ) => C(q, '수료자').map((x, i) => x / C(q, '신청자')[i]);
const per = (q: JobQ, n: string, y: string) => T(q, n, `${y} 매출액(억 원)`) / T(q, n, `${y} 점포(개)`);
const crop = (q: JobQ, n: string, y: string) => T(q, n, `${y} 면적(ha)`) * T(q, n, `${y} 1ha당 생산량(톤)`);
const perBike = (q: JobQ) => C(q, '대여 건수').map((x, i) => (x * 1000) / rowOf(q, '운영 대수')[i]);
const push = (q: JobQ, n: string) => ((T(q, n, '2025') - T(q, n, '2024')) * T(q, n, '가중치(%)')) / 100;
const ab = (q: JobQ, n: string) => rowOf(q, n);

export const GSAT23: Record<string, NumSpec> = {
  'math-11': { value: () => only(0, 100, (t) => 34 + t === 3 * (8 + t)) },
  'math-12': { value: () => { let best = NaN; for (let n = 1; n <= 100; n++) if (100 % n === 4 && 75 % n === 3) best = n; return best; } },
  'math-13': { value: () => only(0, 470, (w) => near((500 * 0.06 + 20) / (500 - w + 20), 0.125)) },
  'math-14': { value: () => only(0, 200, (n) => 84 * n + 64 * (200 - n) === 72 * 200) },
  'math-15': { value: () => { for (let river = 1; river < 100; river++) for (let ship = river + 1; ship < 100; ship++) if ((ship - river) * 5 === 45 && (ship + river) * 3 === 45) return 45 / river; return NaN; } },
  'math-16': { value: () => only(0, 200, (n) => (200 - n) * 7000 + n * 5600 - 200 * 5000 === 330000) },
  'math-17': { text: () => { const t = tuples(2, 6).map((x) => x.map((v) => v + 1)).filter((x) => sum(x) >= 8); return frac(t.filter((x) => x.includes(6)).length, t.length); } },
  'math-18': { value: () => perms(5).filter((p) => p.indexOf(0) < p.indexOf(1) && p[0] !== 2 && p[4] !== 2).length },
  'math-19': { value: () => { let w = 0, h = 0; while (w < 60) { w += 60 / 10 + 60 / 15 - (h < 8 ? 60 / 12 : 0); h++; } return w === 60 ? h : NaN; } },
  'math-20': { value: () => { for (let a = 1; a < 100; a++) for (let b = 1; b < a; b++) if ((a + b) * 9 === 360 && (a - b) * 45 === 360) return a; return NaN; } },
  'gm2-math-1': { value: () => only(0, 160, (y) => (160 - y) * 9000 + y * 6000 === 1230000) },
  'gm2-math-2': { text: () => { const team = [0, 0, 0, 0, 1, 1, 1, 2, 2]; let hit = 0, all = 0; for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) for (let c = b + 1; c < 9; c++) { all++; if (new Set([team[a], team[b], team[c]]).size === 3) hit++; } return frac(hit, all); } },
  'gm3-math-1': { value: () => { const k = only(1, 1000, (x) => near(3 * x * 1.2 + 2 * x * 0.9, 1080)); return Math.round(3 * k * 1.2); } },
  'gm3-math-2': { value: () => tuples(5, 3).filter((t) => t[0] === 0 && t.every((x, i) => !i || x !== t[i - 1]) && new Set(t).size === 3).length },

  // ── round 2 ──
  'gm2-data-1': { ask: 'wrong', s: {
    '풍력 발전량이 전년보다 가장 많이 늘어난 해는 2024년이다.': (q) => top(chart(q).x.slice(1), diff(C(q, '풍력'))) === '2024', '태양광 발전량은 해마다 늘었다.': (q) => up(C(q, '태양광')), '2025년 태양광 발전량은 2021년의 2.25배이다.': (q) => near(yr(q, '태양광', '2025') / yr(q, '태양광', '2021'), 2.25),
    '태양광과 풍력 발전량의 합은 해마다 늘었다.': (q) => up(add(C(q, '태양광'), C(q, '풍력'))), '2023년 태양광 발전량은 같은 해 풍력 발전량의 2배를 넘는다.': (q) => yr(q, '태양광', '2023') > 2 * yr(q, '풍력', '2023') } },
  'gm2-data-2': { text: (q) => `${topX(q, C(q, '태양광').map((x, i) => x / (x + C(q, '풍력')[i])))}년` },
  'gm2-data-3': { ask: 'right', s: (() => { const m = '회원(명)', u = '한 달 총이용(회)', f = '회원 1명당 월 이용료(만 원)'; return {
    '회원 1명당 한 달 이용 횟수는 헬스장과 배드민턴장이 같다.': (q: JobQ) => near(T(q, '헬스장', u) / T(q, '헬스장', m), T(q, '배드민턴장', u) / T(q, '배드민턴장', m)),
    '회원이 많은 시설일수록 회원 1명당 월 이용료가 비싸다.': (q: JobQ) => up([...names(q)].sort((a, b) => T(q, a, m) - T(q, b, m)).map((n) => T(q, n, f))),
    '한 달 이용료 수입이 가장 많은 시설은 수영장이다.': (q: JobQ) => top(names(q), names(q).map((n) => T(q, n, m) * T(q, n, f))) === '수영장', '네 시설의 회원을 모두 더하면 헬스장 회원이 그 절반을 넘는다.': (q: JobQ) => T(q, '헬스장', m) > sum(colOf(q, m)) / 2, '한 달 총이용 횟수는 배드민턴장이 탁구장의 2배보다 적다.': (q: JobQ) => T(q, '배드민턴장', u) < 2 * T(q, '탁구장', u) }; })() },
  'gm2-data-4': { value: (q) => { const m = (n: string) => T(q, n, '회원(명)'), f = (n: string) => T(q, n, '회원 1명당 월 이용료(만 원)'); return Math.round((m('수영장') * 1.2 * (f('수영장') - 0.5) + m('탁구장') * 0.9 * (f('탁구장') + 0.5) - m('수영장') * f('수영장') - m('탁구장') * f('탁구장')) * 1e6) / 1e6; } },
  'gm2-data-5': { text: (q) => top(names(q), names(q).map((n) => good(q, n)), 2) },
  'gm2-data-6': { value: (q) => good(q, 'B', 90) - good(q, 'B') },
  'gm2-data-7': { text: (q) => names(q).map((n) => pop(q, n) + net(q, n)).join(', ') },
  'gm2-data-8': { lines: {
    '2025년 한 해 동안 인구 증가율이 가장 높은 지역은 나이다.': (q) => top(names(q), names(q).map((n) => net(q, n) / pop(q, n))) === '나', '다섯 지역의 인구를 모두 더하면 2025년 말이 2024년 말보다 많다.': (q) => sum(names(q).map((n) => net(q, n))) > 0,
    '사망자가 출생아보다 많은 지역은 모두 2025년에 인구가 줄었다.': (q) => names(q).filter((n) => T(q, n, '사망') > T(q, n, '출생')).every((n) => net(q, n) < 0), '라의 2025년 말 인구는 2024년 말보다 2% 적다.': (q) => near(net(q, '라') / pop(q, '라'), -0.02) } },
  'gm2-data-9': { value: (q) => { const left = rowOf(q, '발생량').map((x, i) => x - reused(q)[i]); return (left[0] - left[4]) / 10; } },
  'gm2-data-10': { ask: 'right', s: {
    '재활용량은 2023년과 2024년이 같다.': (q) => near(reused(q)[2], reused(q)[3]), '재활용률은 해마다 5%p씩 높아졌다.': (q) => diff(C(q, '재활용률')).every((x) => x === 5), '발생량은 2022년부터 해마다 전년보다 줄었다.': (q) => down(rowOf(q, '발생량')),
    '2025년 발생량은 2021년보다 25% 적다.': (q) => near(T(q, '발생량', '2025') / T(q, '발생량', '2021'), 0.75), '재활용률이 높아진 해에는 재활용량도 늘었다.': (q) => { const d = diff(reused(q)); return diff(C(q, '재활용률')).every((x, i) => x <= 0 || d[i] > 1e-9); } } },
  'gm2-data-11': { ask: 'wrong', s: {
    '수료하지 못한 신청자가 두 번째로 많은 강좌는 C이다.': (q) => topX(q, C(q, '신청자').map((x, i) => x - C(q, '수료자')[i]), 2) === 'C', '수료율이 가장 높은 강좌는 B이다.': (q) => topX(q, done(q)) === 'B', 'A와 C의 수료율은 같다.': (q) => near(done(q)[0], done(q)[2]),
    '다섯 강좌를 합친 수료율은 75%이다.': (q) => near(sum(C(q, '수료자')) / sum(C(q, '신청자')), 0.75), '신청자가 가장 많은 강좌의 수료율이 가장 낮다.': (q) => topX(q, C(q, '신청자')) === topX(q, done(q).map((x) => -x)) } },
  'gm2-data-12': { value: (q) => { const i = chart(q).x.indexOf('D'), need = sum(C(q, '신청자')) * 0.8 - sum(C(q, '수료자')); return ((C(q, '수료자')[i] + need) / C(q, '신청자')[i]) * 100; } },
  'gm2-data-13': { value: (q) => (sum(colOf(q, '비율(%)')) === 100 ? (T(q, '로그인', '건수(건)') / T(q, '로그인', '비율(%)')) * T(q, '결제', '비율(%)') : NaN) },
  'gm2-data-14': { text: (q) => { const r = rowOf(q, '운영 대수'); return diff(r).map((x, i) => Math.round((x / r[i]) * 1e6) / 1e4).join(', '); } },
  'gm2-data-15': { lines: {
    '무역 수지가 가장 큰 분기는 2분기이다.': (q) => topX(q, C(q, '수출액').map((x, i) => x - C(q, '수입액')[i])) === '2분기', '수출액이 전 분기보다 줄어든 분기에 수입액은 전 분기보다 늘었다.': (q) => { const d = diff(C(q, '수입액')); return diff(C(q, '수출액')).every((x, i) => x >= 0 || d[i] > 0); },
    '네 분기를 합친 수출액은 수입액보다 10% 넘게 많다.': (q) => sum(C(q, '수출액')) > 1.1 * sum(C(q, '수입액')) } },
  'gm2-data-16': { value: (q) => ratioOn(rowOf(q, '저장 용량'), 2) - stepOn(rowOf(q, '사용량'), 2) },
  'gm2-data-17': { text: (q) => top(names(q), names(q).map((n) => (T(q, n, '전기(MWh)') * 0.5 + T(q, n, '가스(천 m³)') * 2) / T(q, n, '연면적(천 m²)'))) },
  'gm2-data-18': { ask: 'wrong', s: (() => { const A = (q: JobQ) => C(q, 'A 서비스'), B = (q: JobQ) => C(q, 'B 서비스'), later = (q: JobQ) => chart(q).x.slice(1); return {
    'B 서비스 이용자가 전월보다 가장 많이 늘어난 달은 6월이다.': (q: JobQ) => top(later(q), diff(B(q))) === '6월', 'B 서비스 이용자가 A 서비스보다 많은 달은 한 달뿐이다.': (q: JobQ) => B(q).filter((x, i) => x > A(q)[i]).length === 1, '두 서비스의 이용자 수 차이는 1월과 2월이 같다.': (q: JobQ) => Math.abs(A(q)[0] - B(q)[0]) === Math.abs(A(q)[1] - B(q)[1]),
    '6월의 B 서비스 이용자는 1월의 2배를 넘는다.': (q: JobQ) => yr(q, 'B 서비스', '6월') > 2 * yr(q, 'B 서비스', '1월'), 'A 서비스 이용자의 전월 대비 증가율은 2월이 가장 높다.': (q: JobQ) => top(later(q), diff(A(q)).map((x, i) => x / A(q)[i])) === '2월' }; })() },

  // ── round 3 ──
  'gm3-data-1': { ask: 'right', s: {
    '편의점의 점포당 매출액은 2025년이 2024년보다 많다.': (q) => per(q, '편의점', '2025') > per(q, '편의점', '2024'), '네 업태 모두 2025년 점포 수가 2024년보다 많다.': (q) => names(q).every((n) => T(q, n, '2025 점포(개)') > T(q, n, '2024 점포(개)')),
    '매출액이 가장 많이 늘어난 업태는 대형 마트이다.': (q) => top(names(q), names(q).map((n) => T(q, n, '2025 매출액(억 원)') - T(q, n, '2024 매출액(억 원)'))) === '대형 마트', '슈퍼마켓의 점포당 매출액은 2025년이 2024년보다 적다.': (q) => per(q, '슈퍼마켓', '2025') < per(q, '슈퍼마켓', '2024') - 1e-9, '전문점의 2025년 매출액은 2024년보다 5% 늘었다.': (q) => near(T(q, '전문점', '2025 매출액(억 원)') / T(q, '전문점', '2024 매출액(억 원)'), 1.05) } },
  'gm3-data-2': { text: (q) => { const s = (n: string, y: string) => T(q, n, `${y} 매출액(억 원)`) / sum(colOf(q, `${y} 매출액(억 원)`)); return names(q).filter((n) => s(n, '2025') > s(n, '2024') + 1e-9).join(', '); } },
  'gm3-data-3': { ask: 'wrong', s: {
    '2025년 전체 이용객은 2021년의 2배보다 적다.': (q) => { const t = add(C(q, '국내선'), C(q, '국제선')); return t[4] < 2 * t[0]; }, '국내선 이용객이 전년보다 줄어든 해는 한 해뿐이다.': (q) => diff(C(q, '국내선')).filter((x) => x < 0).length === 1, '국제선 이용객이 국내선보다 많은 해는 2025년뿐이다.': (q) => chart(q).x.filter((_, i) => C(q, '국제선')[i] > C(q, '국내선')[i]).join() === '2025',
    '2024년 국제선 이용객은 2022년의 2배이다.': (q) => yr(q, '국제선', '2024') === 2 * yr(q, '국제선', '2022'), '국제선 이용객이 전년보다 가장 많이 늘어난 해는 2023년이다.': (q) => top(chart(q).x.slice(1), diff(C(q, '국제선'))) === '2023' } },
  'gm3-data-4': { value: (q) => Math.round(((yr(q, '국내선', '2025') + yr(q, '국제선', '2025')) * 1.1 * 0.56 - yr(q, '국제선', '2025')) * 1e6) / 1e6 },
  'gm3-data-5': { value: (q) => T(q, 'C', '학생(명)') / (T(q, 'A', '학생(명)') / T(q, 'A', '교원(명)')) - T(q, 'C', '교원(명)') },
  'gm3-data-6': { ask: 'wrong', s: (() => { const r = (q: JobQ, a: string, b: string) => names(q).map((n) => T(q, n, a) / T(q, n, b)); return {
    '학교 1개당 학급 수는 A 지역이 가장 많다.': (q: JobQ) => top(names(q), r(q, '학급(개)', '학교(개)')) === 'A', '학교 1개당 학생 수는 C 지역이 가장 많다.': (q: JobQ) => top(names(q), r(q, '학생(명)', '학교(개)')) === 'C', '학급당 학생 수는 A 지역이 B 지역보다 많다.': (q: JobQ) => r(q, '학생(명)', '학급(개)')[0] > r(q, '학생(명)', '학급(개)')[1],
    '학생이 가장 많은 지역은 교원도 가장 많다.': (q: JobQ) => top(names(q), colOf(q, '학생(명)')) === top(names(q), colOf(q, '교원(명)')), '교원 1명당 학생 수는 D 지역이 가장 적다.': (q: JobQ) => top(names(q), r(q, '학생(명)', '교원(명)').map((x) => -x)) === 'D' }; })() },
  'gm3-data-7': { text: (q) => { const d = names(q).map((n) => crop(q, n, '2025') - crop(q, n, '2024')); return `${top(names(q), d)}, ${Math.max(...d)}톤`; } },
  'gm3-data-8': { lines: {
    '2025년 생산량의 전년 대비 증가율은 당근이 가장 높다.': (q) => top(names(q), names(q).map((n) => crop(q, n, '2025') / crop(q, n, '2024'))) === '당근', '1ha당 생산량이 줄어든 작물은 모두 생산량도 줄었다.': (q) => names(q).filter((n) => T(q, n, '2025 1ha당 생산량(톤)') < T(q, n, '2024 1ha당 생산량(톤)')).every((n) => crop(q, n, '2025') < crop(q, n, '2024')),
    '네 작물의 생산량 합계는 2025년에 4% 넘게 늘었다.': (q) => sum(names(q).map((n) => crop(q, n, '2025'))) > 1.04 * sum(names(q).map((n) => crop(q, n, '2024'))), '양파의 1ha당 생산량은 2025년에 10% 넘게 늘었다.': (q) => T(q, '양파', '2025 1ha당 생산량(톤)') > 1.1 * T(q, '양파', '2024 1ha당 생산량(톤)') } },
  'gm3-data-9': { text: (q) => `${topX(q, perBike(q))}, ${Math.max(...perBike(q))}건` },
  'gm3-data-10': { ask: 'right', s: {
    '4월의 대여 건수는 3월보다 40% 많다.': (q) => near(yr(q, '대여 건수', '4월') / yr(q, '대여 건수', '3월'), 1.4), '3월과 7월은 자전거 1대당 대여 건수가 다르다.': (q) => !near(perBike(q)[0], perBike(q)[4]), '대여 건수가 전월보다 가장 많이 줄어든 달은 6월이다.': (q) => top(chart(q).x.slice(1), diff(C(q, '대여 건수')).map((x) => -x)) === '6월',
    '다섯 달의 월평균 대여 건수는 8만 건보다 적다.': (q) => sum(C(q, '대여 건수')) / 5 < 80, '6월의 자전거 1대당 대여 건수는 5월보다 10% 적다.': (q) => near(perBike(q)[3] / perBike(q)[2], 0.9) } },
  'gm3-data-11': { value: (q) => (sum(colOf(q, '가중치(%)')) === 100 ? Math.round(sum(names(q).map((n) => push(q, n))) * 1e6) / 1e6 : NaN) },
  'gm3-data-12': { lines: {
    '2025년 에너지비 가격은 2024년보다 25% 내렸다.': (q) => near(T(q, '에너지비', '2025') / T(q, '에너지비', '2024'), 0.75), '2025년에 종합 지수를 가장 크게 끌어올린 항목은 지수가 가장 많이 오른 운송비이다.': (q) => top(names(q), names(q).map((n) => push(q, n))) === '운송비' && top(names(q), names(q).map((n) => T(q, n, '2025') - T(q, n, '2024'))) === '운송비',
    '2025년 원재료비 지수만 2만큼 더 높았다면 2025년 종합 지수는 1만큼 더 높았을 것이다.': (q) => near((2 * T(q, '원재료비', '가중치(%)')) / 100, 1), '2023년부터 2025년까지의 가격 상승률은 원재료비와 인건비가 같다.': (q) => T(q, '원재료비', '2025') === T(q, '인건비', '2025') } },
  'gm3-data-13': { value: (q) => (yr(q, '평일', 'D') * 100 * 5000 + yr(q, '주말', 'D') * 100 * 8000) / 10000 },
  'gm3-data-14': { text: (q) => { const t = add(C(q, '평일'), C(q, '주말')); return t.map((x) => Math.round((x / sum(t)) * 1e6) / 1e4).join(', '); } },
  'gm3-data-15': { lines: {
    '2일 안에 배송된 비율은 B 업체가 A 업체보다 높다.': (q) => (ab(q, 'B')[0] + ab(q, 'B')[1]) / sum(ab(q, 'B')) > (ab(q, 'A')[0] + ab(q, 'A')[1]) / sum(ab(q, 'A')), '두 업체를 합친 배송에서 3일 걸린 배송은 20%를 넘는다.': (q) => sum(colOf(q, '3일')) > 0.2 * (sum(ab(q, 'A')) + sum(ab(q, 'B'))), '4일 이상 걸린 배송의 비율은 두 업체가 같다.': (q) => near(ab(q, 'A')[3] / sum(ab(q, 'A')), ab(q, 'B')[3] / sum(ab(q, 'B'))) } },
  'gm3-data-16': { text: (q) => { const d = Math.round(sum(names(q).map((n) => { const now = T(q, n, '2025년 판매량(대)'); return now - now / (1 + T(q, n, '전년 대비 증가율(%)') / 100); })) * 1e6) / 1e6; return `${Math.abs(d)}대 ${d < 0 ? '줄었다' : '늘었다'}.`; } },
  'gm3-data-17': { text: (q) => top(names(q), names(q).map((n) => -T(q, n, '운행 거리(km)') / T(q, n, '연비(km/L)') / T(q, n, '적재량(톤)')), 2) },
  'gm3-data-18': { value: (q) => Math.round((C(q, '사용량')[2] - ratioOn(C(q, '사용량'), 2)) * 1e6) / 1e6 },
};
