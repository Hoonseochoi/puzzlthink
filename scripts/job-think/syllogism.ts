// 명제: each premise and choice is written once more as a formula next to its exact text; every model is checked.
//   A = 모두, E = 아무도 ~않다, I = 어떤 ~이다. Terms: letters, ~ for not, & and |.
import { ok, same, tuples } from './lib.ts';
import type { JobQ } from '../../src/content/job/types';

export type F = [('A' | 'E' | 'I'), string, string];
const lit = (t: string, w: Record<string, boolean>): boolean =>
  t.includes('|') ? t.split('|').some((x) => lit(x, w)) : t.includes('&') ? t.split('&').every((x) => lit(x, w)) : t[0] === '~' ? !w[t.slice(1)] : w[t];
const letters = (fs: F[]) => [...new Set(fs.flatMap(([, a, b]) => `${a} ${b}`.match(/[a-z]/g)!))];

/** Whether premises entail f. `imp`: every subject of a 모두 statement is taken to exist, as the tests do. */
function entails(prem: F[], f: F, imp: boolean): boolean {
  const L = letters([...prem, f]);
  const types = tuples(L.length, 2).map((t) => Object.fromEntries(L.map((l, i) => [l, !!t[i]])));
  const allowed = types.filter((w) => prem.every(([k, a, b]) => (k === 'A' ? !lit(a, w) || lit(b, w) : k === 'E' ? !(lit(a, w) && lit(b, w)) : true)));
  const exist: ((w: Record<string, boolean>) => boolean)[] = [
    ...prem.filter(([k]) => k === 'I').map(([, a, b]) => (w: Record<string, boolean>) => lit(a, w) && lit(b, w)),
    ...(imp ? prem.filter(([k]) => k !== 'I').map(([, a]) => (w: Record<string, boolean>) => lit(a, w)) : []),
  ];
  if (exist.some((e) => !allowed.some(e))) return true; // inconsistent premises: caught by `consistent`
  const [k, a, b] = f;
  if (k === 'I') return exist.some((e) => allowed.filter(e).every((w) => lit(a, w) && lit(b, w)));
  return allowed.every((w) => (k === 'A' ? !lit(a, w) || lit(b, w) : !(lit(a, w) && lit(b, w))));
}
const not = ([k, a, b]: F): F => (k === 'A' ? ['I', a, `~${b}`] : k === 'E' ? ['I', a, b] : ['E', a, b]);
const consistent = (prem: F[], imp: boolean) => {
  const L = letters(prem);
  const types = tuples(L.length, 2).map((t) => Object.fromEntries(L.map((l, i) => [l, !!t[i]])));
  const allowed = types.filter((w) => prem.every(([k, a, b]) => (k === 'A' ? !lit(a, w) || lit(b, w) : k === 'E' ? !(lit(a, w) && lit(b, w)) : true)));
  return prem.every(([k, a, b]) => k === 'I' ? allowed.some((w) => lit(a, w) && lit(b, w)) : !imp || allowed.some((w) => lit(a, w)));
};

export type Spec = { goal: 'must' | 'missing' | 'false'; given: Record<string, F>; choices: Record<string, F>; flip?: F[] };
const S: Record<string, Spec> = {
  'syl-01': { goal: 'must', given: { '새벽 배송을 하는 기사는 모두 야간 운전 교육을 받았다.': ['A', 'd', 'n'], '야간 운전 교육을 받은 사람은 모두 안전모를 받았다.': ['A', 'n', 'h'] },
    choices: { '새벽 배송을 하는 기사는 모두 안전모를 받았다.': ['A', 'd', 'h'], '안전모를 받은 사람은 모두 새벽 배송을 하는 기사이다.': ['A', 'h', 'd'], '안전모를 받지 않은 사람 중에 새벽 배송을 하는 기사가 있다.': ['I', '~h', 'd'], '야간 운전 교육을 받지 않은 사람은 모두 안전모를 받지 않았다.': ['A', '~n', '~h'], '새벽 배송을 하지 않는 사람은 모두 안전모를 받지 않았다.': ['A', '~d', '~h'] } },
  'syl-02': { goal: 'missing', given: { '인턴은 모두 사내 메신저를 쓴다.': ['A', 'i', 'm'], '결론: 사내 메신저를 쓰는 어떤 사람은 재택근무를 한다.': ['I', 'm', 'w'] },
    choices: { '어떤 인턴은 재택근무를 한다.': ['I', 'i', 'w'], '어떤 인턴은 재택근무를 하지 않는다.': ['I', 'i', '~w'], '인턴은 모두 재택근무를 하지 않는다.': ['A', 'i', '~w'], '재택근무를 하는 사람은 모두 사내 메신저를 쓰지 않는다.': ['A', 'w', '~m'], '재택근무를 하는 어떤 사람은 인턴이 아니다.': ['I', 'w', '~i'] } },
  'syl-03': { goal: 'must', given: { '커피를 마시는 사람은 아침을 거르지 않는다.': ['A', 'c', '~s'], '운동을 하지 않는 사람은 아침을 거른다.': ['A', '~e', 's'], '운동을 하는 사람은 일찍 잔다.': ['A', 'e', 'z'] },
    choices: { '커피를 마시는 사람은 일찍 잔다.': ['A', 'c', 'z'], '일찍 자는 사람은 운동을 한다.': ['A', 'z', 'e'], '아침을 거르는 사람은 일찍 자지 않는다.': ['A', 's', '~z'], '운동을 하는 사람은 커피를 마신다.': ['A', 'e', 'c'], '일찍 자지 않는 사람은 커피를 마신다.': ['A', '~z', 'c'] } },
  'syl-04': { goal: 'must', given: { '보고서를 미리 쓰는 사람은 회의에 늦지 않는다.': ['A', 'r', '~l'], '회의에 늦는 사람은 알람을 하나만 맞춘다.': ['A', 'l', 'o'], '알람을 하나만 맞추는 사람은 아침을 먹지 않는다.': ['A', 'o', '~b'], '보고서를 미리 쓰지 않는 사람은 야근을 한다.': ['A', '~r', 'w'] },
    choices: { '회의에 늦는 사람은 야근을 한다.': ['A', 'l', 'w'], '야근을 하는 사람은 회의에 늦는다.': ['A', 'w', 'l'], '아침을 먹지 않는 사람은 알람을 하나만 맞춘다.': ['A', '~b', 'o'], '알람을 하나만 맞추는 사람은 보고서를 미리 쓰지 않는다.': ['A', 'o', '~r'], '보고서를 미리 쓰는 사람은 아침을 먹는다.': ['A', 'r', 'b'] } },
  'syl-05': { goal: 'missing', given: { '어떤 신입 사원은 코딩을 할 줄 안다.': ['I', 'n', 'c'], '결론: 어떤 신입 사원은 데이터팀에 배치된다.': ['I', 'n', 'd'] },
    choices: { '코딩을 할 줄 아는 사람은 모두 데이터팀에 배치된다.': ['A', 'c', 'd'], '데이터팀에 배치되는 사람은 모두 코딩을 할 줄 안다.': ['A', 'd', 'c'], '코딩을 할 줄 아는 어떤 사람은 데이터팀에 배치된다.': ['I', 'c', 'd'], '코딩을 할 줄 모르는 사람은 모두 데이터팀에 배치되지 않는다.': ['A', '~c', '~d'], '코딩을 할 줄 모르는 어떤 사람은 데이터팀에 배치된다.': ['I', '~c', 'd'] } },
  'syl-06': { goal: 'must', given: { '텀블러를 쓰는 사람은 모두 일회용 컵을 쓰지 않는다.': ['A', 't', '~d'], '어떤 사원은 일회용 컵을 쓴다.': ['I', 's', 'd'] },
    choices: { '어떤 사원은 텀블러를 쓰지 않는다.': ['I', 's', '~t'], '어떤 사원은 텀블러를 쓴다.': ['I', 's', 't'], '사원은 모두 텀블러를 쓰지 않는다.': ['A', 's', '~t'], '텀블러를 쓰지 않는 사람은 모두 일회용 컵을 쓴다.': ['A', '~t', 'd'], '일회용 컵을 쓰는 사람은 모두 사원이다.': ['A', 'd', 's'] } },
  'syl-07': { goal: 'must', given: { '연구원은 모두 보안 서약서를 썼다.': ['A', 'r', 's'], '연구원은 모두 실험실 출입증이 있다.': ['A', 'r', 'p'] },
    choices: { '보안 서약서를 쓴 어떤 사람은 실험실 출입증이 있다.': ['I', 's', 'p'], '보안 서약서를 쓴 사람은 모두 실험실 출입증이 있다.': ['A', 's', 'p'], '실험실 출입증이 있는 사람은 모두 연구원이다.': ['A', 'p', 'r'], '보안 서약서를 쓰지 않은 사람은 모두 실험실 출입증이 없다.': ['A', '~s', '~p'], '실험실 출입증이 있는 어떤 사람은 보안 서약서를 쓰지 않았다.': ['I', 'p', '~s'] } },
  'syl-10': { goal: 'missing', given: { '마케팅팀 직원은 모두 발표를 잘한다.': ['A', 'm', 'p'], '결론: 엑셀을 할 줄 모르는 사람은 모두 마케팅팀 직원이 아니다.': ['A', '~x', '~m'] },
    choices: { '엑셀을 할 줄 모르는 사람은 모두 발표를 잘하지 못한다.': ['A', '~x', '~p'], '엑셀을 할 줄 아는 사람은 모두 발표를 잘한다.': ['A', 'x', 'p'], '발표를 잘하는 어떤 사람은 엑셀을 할 줄 안다.': ['I', 'p', 'x'], '발표를 잘하지 못하는 사람은 모두 엑셀을 할 줄 모른다.': ['A', '~p', '~x'], '마케팅팀 직원이 아닌 사람은 모두 엑셀을 할 줄 모른다.': ['A', '~m', '~x'] } },
  'syl-11': { goal: 'false', given: { '영어 회화가 가능한 사람은 모두 해외 출장을 간다.': ['A', 'e', 't'], '재무팀 직원은 아무도 해외 출장을 가지 않는다.': ['E', 'f', 't'], '어떤 재무팀 직원은 회계 자격증이 있다.': ['I', 'f', 'c'] },
    choices: { '어떤 재무팀 직원은 영어 회화가 가능하다.': ['I', 'f', 'e'], '회계 자격증이 있는 어떤 사람은 영어 회화가 가능하지 않다.': ['I', 'c', '~e'], '회계 자격증이 있는 어떤 사람은 해외 출장을 간다.': ['I', 'c', 't'], '해외 출장을 가는 사람은 모두 영어 회화가 가능하다.': ['A', 't', 'e'], '회계 자격증이 있는 사람은 모두 재무팀 직원이다.': ['A', 'c', 'f'] } },
  'gm1-syl-1': { goal: 'missing', given: { '디자이너는 모두 색 이름을 잘 외운다.': ['A', 'd', 'c'], '결론: 색 이름을 잘 외우는 어떤 사람은 야행성이다.': ['I', 'c', 'n'] },
    choices: { '야행성인 어떤 사람은 디자이너이다.': ['I', 'n', 'd'], '야행성인 어떤 사람은 디자이너가 아니다.': ['I', 'n', '~d'], '디자이너는 모두 야행성이 아니다.': ['A', 'd', '~n'], '색 이름을 잘 외우지 못하는 사람은 모두 야행성이다.': ['A', '~c', 'n'], '야행성인 사람은 모두 색 이름을 잘 외우지 못한다.': ['A', 'n', '~c'] } },
  'gm1-syl-2': { goal: 'must', given: { '운전면허가 있는 사람은 모두 지도를 잘 본다.': ['A', 'l', 'm'], '길을 자주 잃는 사람은 모두 지도를 잘 보지 못한다.': ['A', 'w', '~m'] },
    choices: { '길을 자주 잃는 사람은 모두 운전면허가 없다.': ['A', 'w', '~l'], '운전면허가 없는 사람은 모두 길을 자주 잃는다.': ['A', '~l', 'w'], '지도를 잘 보는 사람은 모두 운전면허가 있다.': ['A', 'm', 'l'], '길을 자주 잃지 않는 사람은 모두 지도를 잘 본다.': ['A', '~w', 'm'], '운전면허가 있는 어떤 사람은 길을 자주 잃는다.': ['I', 'l', 'w'] } },
  'gm1-syl-3': { goal: 'must', given: { '어떤 왼손잡이는 피아노를 친다.': ['I', 'l', 'p'], '피아노를 치는 사람은 모두 악보를 읽는다.': ['A', 'p', 's'] },
    choices: { '악보를 읽는 어떤 사람은 왼손잡이다.': ['I', 's', 'l'], '악보를 읽는 사람은 모두 피아노를 친다.': ['A', 's', 'p'], '왼손잡이는 모두 악보를 읽는다.': ['A', 'l', 's'], '어떤 왼손잡이는 악보를 읽지 못한다.': ['I', 'l', '~s'], '악보를 읽지 못하는 사람은 모두 왼손잡이가 아니다.': ['A', '~s', '~l'] } },
};

/** Statements about one case (no 모두/어떤): given as functions of the facts. */
type B = Record<string, boolean>;
export type Bool = { vars: string; given: Record<string, (w: B) => boolean>; extra?: (w: B) => boolean; choices: Record<string, (w: B) => boolean> };
const BOOL: Record<string, Bool> = {
  'syl-08': { vars: 'abcde', given: { 'A팀이 참가하면 B팀도 참가한다.': (w) => !w.a || w.b, 'C팀이 참가하면 B팀은 참가하지 않는다.': (w) => !w.c || !w.b, 'A팀과 D팀 중 적어도 한 팀은 참가한다.': (w) => w.a || w.d, 'D팀이 참가하면 E팀도 참가한다.': (w) => !w.d || w.e }, extra: (w) => w.c,
    choices: Object.fromEntries(['C, D, E', 'C, D', 'C, E', 'A, C, D, E', 'B, C, D, E'].map((c) => [c, (w: B) => [...'abcde'].every((x) => w[x] === c.toLowerCase().includes(x))])) },
  'syl-09': { vars: 'pbis', given: { '기획안이 통과되고 예산이 남으면 인턴을 뽑는다.': (w) => !(w.p && w.b) || w.i, '인턴을 뽑으면 사무실 자리를 늘린다.': (w) => !w.i || w.s, '예산이 남았다.': (w) => w.b, '사무실 자리를 늘리지 않았다.': (w) => !w.s },
    choices: { '기획안이 통과되지 않았다.': (w) => !w.p, '기획안이 통과되었다.': (w) => w.p, '인턴을 뽑았다.': (w) => w.i, '기획안이 통과되었지만 인턴을 뽑지 않았다.': (w) => w.p && !w.i, '인턴을 뽑지 않았거나 예산이 남지 않았다면 자리를 늘렸다.': (w) => !(!w.i || !w.b) || w.s } },
};

export function checkSyllogism(qs: JobQ[], more: Record<string, Spec> = {}, moreBool: Record<string, Bool> = {}) {
  for (const q of qs) {
    const s = S[q.id] ?? more[q.id], b = BOOL[q.id] ?? moreBool[q.id];
    if (!s && !b) { ok(q.id, false, 'no spec'); continue; }
    ok(q.id, same(Object.keys((s ?? b).given), q.given!), 'given text differs from the spec');
    ok(q.id, same(Object.keys((s ?? b).choices), q.choices), 'choice text differs from the spec');
    if (b) {
      const V = [...b.vars];
      const worlds = tuples(V.length, 2).map((t) => Object.fromEntries(V.map((v, i) => [v, !!t[i]]))).filter((w) => Object.values(b.given).every((f) => f(w)) && (b.extra?.(w) ?? true));
      ok(q.id, worlds.length > 0, 'no world');
      const good = q.choices.filter((c) => worlds.every((w) => b.choices[c](w)));
      ok(q.id, good.length === 1 && good[0] === q.choices[q.answer], `valid: ${good.join(' / ')}`);
      continue;
    }
    for (const imp of [true, false]) {
      let good: string[];
      if (s.goal === 'missing') {
        const [p1, concl] = q.given!.map((g) => s.given[g]);
        ok(q.id, !entails([p1], concl, imp), 'conclusion already follows');
        good = q.choices.filter((c) => consistent([p1, s.choices[c]], imp) && entails([p1, s.choices[c]], concl, imp));
      } else {
        const prem = q.given!.map((g) => s.given[g]);
        ok(q.id, consistent(prem, imp), 'premises contradict');
        good = q.choices.filter((c) => entails(prem, s.goal === 'must' ? s.choices[c] : not(s.choices[c]), imp));
      }
      // 어떤-conclusions from two 모두 need the subject to exist; without that nothing may follow, but never another choice.
      ok(q.id, imp ? good.length === 1 && good[0] === q.choices[q.answer] : good.every((g) => g === q.choices[q.answer]), `valid (imp=${imp}): ${good.join(' / ') || 'none'}`);
    }
  }
}
