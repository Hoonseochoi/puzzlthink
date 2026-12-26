// Specs for more and round2–5 problem (see ../numbers.ts for the kinds of spec and the helpers).
import { T, names, rowOf, sum, top, type NumSpec } from '../numbers.ts';
import { perms, tuples } from '../lib.ts';
import type { JobQ } from '../../../src/content/job/types';

const EPS = 1e-6;
const near = (a: number, b: number) => Math.abs(a - b) < EPS;
/** The cell as text. */
const S = (q: JobQ, row: string, col: string, t = 0) => String(q.tables![t].rows.find((r) => r[0] === row)![q.tables![t].head.indexOf(col)]);
const won = (x: number) => `${Math.round(x).toLocaleString('en-US')}원`;
const min = (n: string[], v: number[]) => top(n, v.map((x) => -x));
/** Names by score, high first; equal scores by the second value. */
const rank = (n: string[], v: (x: string) => number, tie: (x: string) => number = () => 0) => [...n].sort((a, b) => (near(v(a), v(b)) ? tie(b) - tie(a) : v(b) - v(a)));
const one = <X,>(a: X[], say: (x: X) => string) => { const s = [...new Set(a.map(say))]; return s.length === 1 ? s[0] : `${s.length} answers`; };
/** The answer, unless the finished board of the question is another one. */
const board = (q: JobQ, done: string | string[], answer: string) => (JSON.stringify(q.board?.done) === JSON.stringify(done) ? answer : `the board should be ${done}`);
const clock = (m: number) => `${Math.floor(m / 60)}시${m % 60 ? ` ${m % 60}분` : ''}`;
/** Every subset of a list. */
const subsets = <X,>(a: X[]) => tuples(a.length, 2).map((t) => a.filter((_, i) => t[i]));
/** The largest number in a list of lengths of runs of `x`. */
const run = (a: unknown[], x: unknown) => { let n = 0, best = 0; for (const y of a) { n = y === x ? n + 1 : 0; best = Math.max(best, n); } return best; };
/** Travel times both ways from a table of '가 – 나' rows. */
const roads = (q: JobQ, t = 0) => { const d: Record<string, number> = {}; for (const [e, w] of q.tables![t].rows) { const [a, b] = String(e).split(' – '); d[a + b] = d[b + a] = +w; } return d; };
/** 명제: sets of kinds of people that may exist, and whether a statement holds in each. Bit i of a kind = property i. */
const worlds = (n: number, fit: (kinds: number[]) => boolean) => { const out: number[][] = [], k = 1 << n; for (let m = 1; m < 2 ** k; m++) { const w: number[] = []; for (let i = 0; i < k; i++) if (Math.floor(m / 2 ** i) % 2) w.push(i); if (fit(w)) out.push(w); } return out; };
const has = (k: number, i: number) => !!(k & (1 << i));
const RANKS = ['팀장', '부장', '본부장', '부사장', '사장'];
const date = (m: number, d: number) => new Date(Date.UTC(2026, m - 1, d));
const plus = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);
const weekend = (d: Date) => d.getUTCDay() % 6 === 0;
const md = (d: Date) => `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;

export const NCS_PROBLEM: Record<string, NumSpec> = {
  'np-11': { text: (q) => names(q).filter((n) => T(q, n, '창고에 있는 수량') + T(q, n, '들어올 수량') < T(q, n, '기준 수량')).join() },
  'np-12': { text: (q) => rank(names(q), (n) => { const w = S(q, n, '가점 대상'); return T(q, n, '기술 점수') * 0.6 + T(q, n, '가격 점수') * 0.4 + Math.max(w.includes('친환경') ? 3 : 0, w.includes('지역') ? 2 : 0) - 1.5 * T(q, n, '계약을 어긴 일(번)'); }, (n) => T(q, n, '기술 점수'))[0] },
  'np-13': { text: (q) => { const n = ['서준', '예린', '민규', '하람']; const fit = perms(4).filter(([s, y, m, h]) => (y === 0) !== (s === 2) && (y === 1) !== (m === 3) && (h === 1) !== (m === 0)); if (fit.length !== 1) return `${fit.length} fit`; const o = [0, 1, 2, 3].map((i) => n[fit[0].indexOf(i)]); return board(q, o, o.join(' – ')); } },
  'np-14': { text: () => { const t = 22 * 60 + 40 + (11 * 60 + 50) + 150 + (4 * 60 + 15) - 7 * 60; return `5월 ${3 + Math.floor(t / 1440)}일 ${clock(t % 1440)}`; } },
  'np-15': { text: (q) => {
    const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
    const fit = tuples(5, 6).map((t) => [0, 1, 2, 3].map((p) => t.map((x) => pairs[x].includes(p)))).filter((g) => {
      const c = g.map((r) => r.filter(Boolean).length);
      return c.join() === '3,2,3,2' && run(g[0], true) < 2 && !g[1][2] && !g[1][3] && g[1].every((x, d) => !(x && g[2][d])) && run(g[2], true) < 3;
    });
    if (fit.length !== 1) return `${fit.length} fit`;
    const b = q.board!; const rows = b.kind === 'grid' ? b.rows : [];
    return board(q, fit[0].map((r) => r.map((x) => (x ? 'O' : 'X')).join('')).join(''), rows.filter((_, i) => fit[0][i][1]).join(', ')); } },
  'np-16': { text: (q) => { const size = q.tables![0].rows; const fee = names(q, 1).map((n) => { const s = T(q, n, '가로(cm)', 1) + T(q, n, '세로(cm)', 1) + T(q, n, '높이(cm)', 1), w = T(q, n, '무게(kg)', 1); return +size.find((r) => s <= parseInt(String(r[1])) && w <= parseInt(String(r[2])))![3]; }); return won(sum(fee) * (fee.length >= 3 ? 0.9 : 1) + 3000 * fee.length); } },
  'np-17': { ask: 'right', s: (() => { // 0 재택, 1 화상, 2 보안 교육, 3 외근
    const W = worlds(4, (w) => w.every((k) => (!has(k, 0) || has(k, 1)) && (has(k, 2) || !has(k, 1)) && (!has(k, 3) || !has(k, 2)))); const all = (f: (w: number[]) => boolean) => () => W.length > 0 && W.every(f); return {
      '외근이 잦은 직원은 모두 재택근무를 하지 않는다.': all((w) => w.every((k) => !has(k, 3) || !has(k, 0))), '보안 교육을 받은 직원은 모두 재택근무를 한다.': all((w) => w.every((k) => !has(k, 2) || has(k, 0))), '화상 회의에 참여하지 않는 직원은 모두 외근이 잦다.': all((w) => w.every((k) => has(k, 1) || has(k, 3))),
      '재택근무를 하지 않는 직원은 모두 보안 교육을 받지 않았다.': all((w) => w.every((k) => has(k, 0) || !has(k, 2))), '화상 회의에 참여하는 직원 가운데 외근이 잦은 사람이 있다.': all((w) => w.some((k) => has(k, 1) && has(k, 3))) }; })() },
  'np-18': { value: (q) => { const d = roads(q), n = ['가', '나', '다', '라']; return Math.min(...perms(4).filter((p) => p[3] === 3).map((p) => { const r = ['본사', ...p.map((i) => n[i]), '본사']; return sum(r.slice(1).map((x, i) => d[r[i] + x])); })); } },
  'np-19': { text: (q) => {
    const M = names(q, 1), R = names(q); const m = (x: string, c: string) => T(q, x, c, 1);
    const fit = tuples(M.length, R.length).filter((t) => M.every((x, i) => m(x, '참석(명)') <= T(q, R[t[i]], '정원(명)') && (S(q, x, '화상', 1) !== '화상 회의' || S(q, R[t[i]], '화상 장비') === '있음') && M.every((y, j) => j <= i || t[i] !== t[j] || m(x, '끝(시)') <= m(y, '시작(시)') || m(y, '끝(시)') <= m(x, '시작(시)'))));
    return fit.length === 1 ? board(q, fit[0].map((r) => R.map((_, i) => (i === r ? 'O' : 'X')).join('')).join(''), M.filter((_, i) => fit[0][i] === 2).join(', ')) : `${fit.length} fit`; } },
  'np-20': { value: (q) => { const v = (n: string, m: number) => 3 * T(q, n, '서류') + 4 * T(q, n, '필기') + 3 * m; for (let m = 1; m <= 100; m++) if (names(q).slice(1).every((n) => { const a = v('하린', m), b = v(n, T(q, n, '면접')); return a > b || (a === b && T(q, '하린', '필기') > T(q, n, '필기')); })) return m; return NaN; } },

  'nm2-p-1': { text: () => { const two = (x: number) => String(x).padStart(2, '0'), kg = 15, cold = true, frail = true; return `${two(11)}${two(5)}-20-${cold ? 'C' : frail ? 'F' : 'G'}${kg < 5 ? 1 : kg < 15 ? 2 : 3}`; } },
  'nm2-p-2': { text: (q) => { const n = names(q); const pt = (c: string, dir: number) => (x: string) => 5 - n.filter((y) => dir * T(q, y, c) > dir * T(q, x, c)).length; const f = [pt('가격(만 원)', -1), pt('소음(dB)', -1), pt('사용 면적(㎡)', 1), pt('만족도(점)', 1)]; return rank(n, (x) => sum(f.map((g) => g(x))), (x) => -T(q, x, '가격(만 원)'))[0]; } },
  'nm2-p-3': { value: (q) => names(q).filter((n) => S(q, n, '올해 지원') === '없음' && (S(q, n, '해외 근무') === '예정' || (T(q, n, '입사 후(개월)') >= (S(q, n, '고용') === '계약직' ? 24 : 12) && T(q, n, '이수율(%)') >= 80))).length },
  'nm2-p-4': { value: () => { const before = (date(10, 12).getTime() - date(9, 27).getTime()) / 864e5; return 240 * 0.7 - 240 * (before >= 30 ? 0 : before >= 15 ? 0.1 : before >= 7 ? 0.3 : 0.5); } },
  'nm2-p-5': { text: (q) => { const n = names(q), p = n.map((x) => T(q, x, '한 대 요금(원)')), c = n.map((x) => T(q, x, '정원(명)')); return won(Math.min(...tuples(3, 7).filter((t) => sum(t.map((k, i) => k * c[i])) >= 62).map(([a, b, v]) => (a * p[0] + b * p[1]) * (a + b >= 2 ? 0.9 : 1) + v * p[2]))); } },
  'nm2-p-6': { text: (q) => { const m = (s: string) => { const [h, x] = s.split(':').map(Number); return h * 60 + x; }; let best = Infinity; for (let s = 550; s < 800; s++) if (s % 20 === 0) for (const n of names(q)) if (m(S(q, n, '중앙역 출발')) >= s + 25 + 8) for (let b = m(S(q, n, '연수원역 도착')) + 5; b < 900; b++) if (b % 60 === 5 || b % 60 === 35) best = Math.min(best, b + 20); return clock(best); } },
  'nm2-p-7': { text: () => { const n = ['공구', '전선', '페인트', '장갑', '전구', '테이프']; /* places 0–2 above, 3–5 below */ return one(perms(6).filter(([g, w, p, v, l, t]) => l + 3 === p && Math.floor(g / 3) === Math.floor(v / 3) && Math.abs(g - v) === 1 && w % 3 === 0 && t > 2 && v + 3 !== w), (p) => n[p.indexOf(1)]); } },
  'nm2-p-8': { text: () => { const n = ['태린', '주안', '서윤', '은우', '다현']; return one(tuples(5, 2).filter(([t, j, s, e, d]) => !!t === !j && !!j === (s === e) && !!s === !!t && !!e === !!d && !!d === (t + j + s + e + d === 1)), (w) => n.filter((_, i) => w[i]).join(', ')); } },
  'nm2-p-9': { value: (q) => { let k = 0; while (names(q).every((p) => (k + 1) * (T(q, p, '책상 1개') + 2 * T(q, p, '의자 1개')) <= T(q, p, '창고 재고') * (p === '나사' ? 0.95 : 1) + EPS)) k++; return k; } },
  'nm2-p-10': { text: (q) => { const no = (n: string) => S(q, n, '7월').split(', ').map((x) => parseInt(x)); const ok3: number[] = []; for (let s = 6; s + 2 <= 17; s++) { const d = [s, s + 1, s + 2]; if (d.some((x) => (x - 6) % 7 > 4)) continue; const miss = (n: string) => d.filter((x) => no(n).includes(x)).length; if (!miss('강사') && !miss('강의실') && ['A', 'B', 'C', 'D'].every((x) => 3 - miss(`직원 ${x}`) >= 2)) ok3.push(s); } return one(ok3, (s) => `7월 ${s}일`); } },

  'nm3-p-1': { text: (q) => { let i = 0; for (let d = date(4, 1); ; d = plus(d, 1)) { if (weekend(d) || md(d) === '4월 10일') continue; if (md(d) === '4월 20일') return ['한결', '누리', '세준', '이든', '아린'][i % 5]; i++; if (i > 99) return q.id; } } },
  'nm3-p-2': { text: (q) => rank(names(q), (n) => sum(rowOf(q, n).sort((a, b) => a - b).slice(1, 4)) / 3, (n) => sum(rowOf(q, n)))[0] },
  'nm3-p-3': { text: (q) => won(sum(names(q).map((n) => { const km = T(q, n, '편도 거리(km)'); let x = km < 10 ? 0 : km < 30 ? 50000 : 90000; if (S(q, n, '이용 수단') === '대중교통') x *= 1.2; if (T(q, n, '출근(일)') < 15) x /= 2; return Math.min(x, 100000); }))) },
  'nm3-p-4': { text: () => { let fee = 0; for (let d = 3; d <= 8; d++) fee += d - 3 < 3 ? 12000 : 9000; return won(fee + (10 - 8) * 18000); } },
  'nm3-p-5': { text: (q) => { const shop = ['동쪽 가게', '서쪽 가게']; let best = Infinity; for (const a of [0, 1, 2, 3, 4]) for (const b of [0, 1, 2]) for (const c of [0, 1]) { const buy = [[a, b, c], [4 - a, 2 - b, 1 - c]]; best = Math.min(best, sum(buy.map((k, s) => { const v = sum(k.map((x, i) => x * T(q, names(q)[i], shop[s]))); return sum(k) === 0 ? 0 : v + (v >= 300000 ? 0 : 25000); }))); } return won(best); } },
  'nm3-p-6': { text: (q) => { const leave = (n: string) => { const [d, h, m] = S(q, n, '서울 출발(서울 시각)').match(/\d+/g)!.slice(1).map(Number); return d * 1440 + h * 60 + m; }; const long = (n: string) => { const [h, m] = S(q, n, '걸리는 시간').match(/\d+/g)!.map(Number); return h * 60 + m; }; const ok2 = names(q).filter((n) => leave(n) + long(n) - 480 <= 12 * 1440 + 11 * 60); return top(ok2, ok2.map(leave)); } },
  'nm3-p-7': { text: (q) => { const fit = subsets(names(q)).filter((s) => { const h = (x: string) => s.includes(x); return sum(s.map((x) => T(q, x, '비용(억 원)'))) <= 10 && (!h('A') || h('B')) && !(h('C') && h('D')) && (!h('E') || h('C')); }).map((s) => s.join(', ')); return top(fit, fit.map((s) => sum(s.split(', ').filter(Boolean).map((x) => T(q, x, '기대 효과(점)'))))); } },
  'nm3-p-8': { value: () => { const fit = Array.from({ length: 10 }, (_, x) => x).filter((x) => (5 + 3 * x + 2 + 3 * 8 + 3) % 10 === 6); return fit.length === 1 ? fit[0] : NaN; } },
  'nm3-p-9': { text: (q) => { const by = (w: number) => rank(names(q), (n) => w * T(q, n, '필기') + (1 - w) * T(q, n, '면접')); const a = by(0.5), b = by(0.3); return names(q).filter((n) => b.indexOf(n) < a.indexOf(n)).join(', '); } },
  'nm3-p-10': { value: (q) => { const n = names(q); return Math.min(...perms(4).flatMap((p) => perms(4).map((r) => { const cut: number[] = []; let t = 0; for (const i of p) cut[i] = t += T(q, n[i], '절단'); let e = 0; for (const i of r) e = Math.max(e, cut[i]) + T(q, n[i], '포장'); return e; }))); } },

  'nm4-p-1': { text: (q) => { const x = 500; const r = q.tables![0].rows.find((_, i, a) => x < [100, 500, 2000, Infinity][i] && (i === 0 || x >= [100, 500, 2000][i - 1]) && a.length === 4)!; return RANKS[RANKS.indexOf(String(r[2])) + 1]; } },
  'nm4-p-2': { text: (q) => { const s = (n: string) => T(q, n, '실적(점)') + T(q, n, '인력(점)') + T(q, n, '계획(점)'); const left = rank(names(q).filter((n) => T(q, n, '제안 금액(만 원)') >= 5000 * 0.8).filter((n) => s(n) >= 70), s).slice(0, 3); return min(left, left.map((n) => T(q, n, '제안 금액(만 원)'))); } },
  'nm4-p-3': { text: (q) => won(Math.min(...subsets(names(q)).filter((s) => sum(s.map((x) => T(q, x, '시간'))) >= 20 && s.some((x) => S(q, x, '분야') === '안전')).map((s) => sum(s.map((x) => T(q, x, '수강료(원)')))))) },
  'nm4-p-4': { text: () => { const off = (d: Date) => weekend(d) || md(d) === '3월 11일'; const next = (d: Date) => { do d = plus(d, 1); while (off(d)); return d; }; let d = next(date(3, 5)); for (let i = 0; i < 7; i++) d = next(d); return md(d); } },
  'nm4-p-5': { value: (q) => { const r = q.tables![0].rows, leg = (s: string) => r.filter((x) => x[1] === s).map((x) => [+x[2], +x[3]]); const way = [...leg('본사 → 공항'), ...leg('본사 → 환승 센터').flatMap(([t, w]) => leg('환승 센터 → 공항').map(([u, v]) => [t + 5 + u, w + v]))]; return Math.min(...way.filter(([, w]) => w <= 15000).map(([t]) => t)); } },
  'nm4-p-6': { text: () => { const n = ['볼펜', '가위', '풀', '자', '테이프']; /* p[box] = what is in it */ return one(perms(5).filter((p) => p.every((x, i) => x !== i) && p[1] === 2 && p[0] !== 3 && p[0] !== 4 && p[3] !== 4), (p) => n[p.indexOf(3)]); } },
  'nm4-p-7': { ask: 'right', s: (() => { // 0 단련실, 1 8시 전, 2 기숙사, 3 구내식당
    const W = worlds(4, (w) => w.every((k) => (!has(k, 0) || has(k, 1)) && (!has(k, 2) || has(k, 3))) && w.some((k) => has(k, 2) && !has(k, 1))); const all = (f: (w: number[]) => boolean) => () => W.length > 0 && W.every(f); return {
      '구내식당을 이용하는 직원 가운데 체력 단련실을 이용하지 않는 사람이 있다.': all((w) => w.some((k) => has(k, 3) && !has(k, 0))), '기숙사에 사는 직원 가운데 체력 단련실을 이용하는 사람은 아무도 없다.': all((w) => !w.some((k) => has(k, 2) && has(k, 0))), '구내식당을 이용하는 직원은 모두 기숙사에 산다.': all((w) => w.every((k) => !has(k, 3) || has(k, 2))),
      '구내식당을 이용하는 직원 가운데 체력 단련실을 이용하는 사람이 있다.': all((w) => w.some((k) => has(k, 3) && has(k, 0))), '8시 전에 출근하면서 기숙사에 살지 않는 직원은 모두 체력 단련실을 이용한다.': all((w) => w.every((k) => !(has(k, 1) && !has(k, 2)) || has(k, 0))) }; })() },
  'nm4-p-8': { text: () => { let last = 0; for (let order = 1; order <= 30; order++) { let ok2 = true, stock = 900; for (let d = 1; d <= order + 5; d++) { if (d === order + 5) stock += 1e6; stock -= 60; if (stock < 120) ok2 = false; } if (ok2) last = order; } return `6월 ${last}일`; } },
  'nm4-p-9': { text: (q) => q.tables![0].rows.filter(([, ...d]) => d.every((x, i) => !(x === '야간' && d[i + 1] === '주간')) && run(d, '야간') < 3 && d.filter((x) => x === '휴무').length >= 2 && d.includes('야간')).map((r) => r[0]).join() },
  'nm4-p-10': { value: (q) => { const r = q.tables![0].rows; let best = Infinity; for (const p of perms(r.length)) { const end: Record<string, number> = {}, free = [0, 0]; let good = true; for (const i of p) { const [n, d, b] = r[i]; const pre = b === '없음' ? [] : String(b).split(', '); if (pre.some((x) => !(x in end))) { good = false; break; } const ready = Math.max(0, ...pre.map((x) => end[x])); free.sort((a, c) => a - c); /* the later-free person who can still start on time, else the first free */ const w = free[1] <= ready ? 1 : 0; end[String(n)] = free[w] = Math.max(free[w], ready) + +d; } if (good) best = Math.min(best, Math.max(...Object.values(end))); } return best; } },

  'nm5-p-1': { text: (q) => { const p: Record<string, number> = { 상: 3, 중: 2, 하: 1 }; const v = (n: string) => ['보안', '편의성', '가격', '사후 지원'].map((c) => S(q, n, c)); const n = names(q).filter((x) => !v(x).includes('하')); return top(n, n.map((x) => sum(v(x).map((g) => p[g])) + p[v(x)[0]])); } },
  'nm5-p-2': { ask: 'right', s: (() => { const days = (y: number) => (y < 1 ? 0 : Math.min(16, 12 + Math.floor((y - 1) / 3))); return {
    '근속 8년인 직원에게 한 해에 주는 휴가는 14일이다.': () => days(8) === 14, '근속 3년인 직원에게 한 해에 주는 휴가는 13일이다.': () => days(3) === 13, '한 해에 지각을 여섯 번 하면 휴가에서 2일을 뺀다.': () => Math.floor(6 / 3) * 0.5 === 2,
    '지난해에서 넘긴 휴가를 올해 4월 1일에 쓸 수 있다.': () => date(4, 1) <= date(3, 31), '휴가를 금요일 하루만 쓰려면 그 전주 금요일까지 신청해야 한다.': () => (1 >= 3 ? 7 : 1) === 7 }; })() },
  'nm5-p-3': { text: (q) => min(names(q), names(q).map((n) => T(q, n, '기본요금(원)') + Math.ceil(Math.max(0, 205 - 60 * T(q, n, '기본 시간(시간)')) / 10) * T(q, n, '초과 요금(10분, 원)') + 50 * T(q, n, '거리 요금(1km, 원)'))) },
  'nm5-p-4': { text: () => { const n = ['규리', '단우', '로희', '산하', '예준']; return one(tuples(5, 2).filter((w) => { const [g, d, , s, y] = w; const says = [!d, !!s, !y, !!g, !s]; return sum(w) === 2 && says.every((x, i) => x === !w[i]); }), (w) => n.filter((_, i) => w[i]).join(', ')); } },
  'nm5-p-5': { text: (q) => { const d = roads(q), n = names(q, 1); return clock(Math.min(...perms(3).map((p) => { let t = 13 * 60, at = '회사'; for (const i of p) { t += d[at + n[i]]; if (n[i] === '인쇄소') t = Math.max(t, 15 * 60); t += T(q, n[i], '시간', 1); at = n[i]; } return t + d[at + '회사']; }))); } },
  'nm5-p-6': { text: () => { const late = [0, 8, 17], n = ['서울', '프라하', '시애틀']; let t = 14, left = 30, who = 0; for (;;) { const h = (((t - late[who]) % 24) + 24) % 24; if (h < 9 || h >= 18) return 'gap'; const can = 18 - h; if (left <= can) { const e = t + left - late[who]; return `${n[who]}, ${'월화수목'[Math.floor(e / 24)]}요일 ${e % 24}시`; } left -= can; t += can; who = (who + 1) % 3; } } },
  'nm5-p-7': { text: (q) => { const P = names(q), E = names(q, 1); return one(perms(5).filter((p) => P.every((x, i) => S(q, x, '할 수 있는 언어').split(', ').includes(S(q, E[p[i]], '언어', 1)) && S(q, x, '안 되는 요일') !== S(q, E[p[i]], '요일', 1))), (p) => P[p.indexOf(E.indexOf('영어 발표'))]); } },
  'nm5-p-8': { text: (q) => { const lots = names(q).map((c) => ({ c, p: c.split('-') })).filter((x) => x.p[0] === 'J').sort((a, b) => +a.p[1] - +b.p[1] || +a.p[2] - +b.p[2]); let need = 100; for (const { c, p } of lots) { if (need <= +p[3]) return `${c}, ${+p[3] - need}병`; need -= +p[3]; } return 'short'; } },
  'nm5-p-9': { value: (q) => { const need = names(q).map((n) => T(q, n, '필요한 직원')); return Math.min(...tuples(4, 7).filter(([a, b, c, d]) => [a, a + b, b + c, c + d, d].every((x, i) => x >= need[i])).map(sum)); } },
  'nm5-p-10': { ask: 'right', s: (() => {
    type G = [string, string, number, number]; const n = ['영업부', '생산부', '연구부', '재무부'];
    const first = (g: G[]) => { const t = n.map((x) => { let p = 0, gf = 0, ga = 0; for (const [a, b, i, j] of g) { if (a !== x && b !== x) continue; const [f, s] = a === x ? [i, j] : [j, i]; gf += f; ga += s; p += f > s ? 3 : f === s ? 1 : 0; } return p * 1e6 + (gf - ga + 500) * 1e3 + gf; }); return top(n, t); };
    const all = (when: (a: number, b: number, c: number, d: number) => boolean, who: string, some = false) => (q: JobQ) => { const past = q.tables![0].rows.map((r) => [...String(r[0]).split(' : '), ...String(r[1]).split(' : ').map(Number)] as G); let hit = 0, tot = 0; for (const [a, b, c, d] of tuples(4, 9)) if (when(a, b, c, d)) { tot++; if (first([...past, ['영업부', '재무부', a, b], ['생산부', '연구부', c, d]]) === who) hit++; } return some ? hit > 0 : tot > 0 && hit === tot; }; return {
      '생산부와 연구부가 비기고 영업부가 이기면 영업부가 1위이다.': all((a, b, c, d) => c === d && a > b, '영업부'), '연구부는 생산부와 비기기만 해도 반드시 1위이다.': all((a, b, c, d) => c === d, '연구부'), '재무부는 영업부를 큰 점수 차로 이기면 1위를 할 수 있다.': all((a, b) => b > a, '재무부', true),
      '영업부와 생산부가 모두 이기면 반드시 생산부가 1위이다.': all((a, b, c, d) => a > b && c > d, '생산부'), '영업부가 재무부에 지면 반드시 생산부가 1위이다.': all((a, b) => a < b, '생산부') }; })() },
};
