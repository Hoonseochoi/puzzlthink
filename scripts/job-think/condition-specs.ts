// The conditions of every 조건추리 question as tests, next to their exact text (see ./condition.ts).
import { type CondSpec, type St, adj, countTrue, free, is, one, order, places, ring, subsets } from './condition.ts';

const two = (a: string[], b: string[]) => () => order(a)().flatMap((x) => order(b)().map((y) => ({ ...x, ...y })));
const R6 = ring(6);
const round = (names: string[]) => () => order(names)().filter((s) => s[names[0]] === 1);
/** 참말/거짓말: `says[i](who)` for each speaker; exactly `liars` of them lie. */
const talk = (names: string[], lines: Record<string, (w: string) => boolean>, liars: number): CondSpec => {
  const says = Object.values(lines);
  return {
    space: one(names), given: Object.fromEntries(Object.keys(lines).map((k) => [k, () => true])),
    extra: ({ who }: St) => countTrue(says.map((f) => !f(who))) === liars, ask: 'must', choices: is(names, (s, n) => s.who === n), whole: true,
    // the memo board: 말/열쇠 rows for one culprit, or a row per statement against every culprit
    cell: ({ who }, row, col) => { const i = names.indexOf(col); if (row === '말') return says[i](who); if (row.endsWith(' 말')) return says[names.indexOf(row.slice(0, -2))](col); return who === col; },
  };
};
const teams = (names: string[]) => () => free(names, 3)().filter((s) => [1, 2, 3].every((t) => Object.values(s).filter((x) => x === t).length === 2));
const days = () => free(['월', '화', '수', '목', '금'], 3)().map((s) => ({ d: ['월', '화', '수', '목', '금'].map((x) => 'ABC'[s[x] - 1]) }));
const seq = (s: St, text: string) => text.split(' – ').every((n, i) => s[n] === i + 1);

export const COND: Record<string, CondSpec> = {
  'cond-01': { space: order(['민재', '서연', '도윤', '하은', '지호']), ask: 'must', given: { '서연은 도윤보다 먼저 발표한다.': (s) => s.서연 < s.도윤, '민재는 세 번째로 발표한다.': (s) => s.민재 === 3, '하은은 민재 바로 다음에 발표한다.': (s) => s.하은 === s.민재 + 1, '지호는 첫 번째도 마지막도 아니다.': (s) => s.지호 !== 1 && s.지호 !== 5 }, choices: is(['도윤', '서연', '지호', '하은', '민재'], (s, n) => s[n] === 5) },
  'cond-02': { space: order(['회계', '인사', '개발', '영업', '홍보']), ask: 'must', given: { '개발팀은 인사팀보다 두 층 위에 있다.': (s) => s.개발 === s.인사 + 2, '영업팀은 홍보팀 바로 아래층에 있다.': (s) => s.영업 === s.홍보 - 1 },
    choices: { '회계팀은 인사팀보다 위층에 있다.': (s) => s.회계 > s.인사, '개발팀은 5층에 있다.': (s) => s.개발 === 5, '홍보팀은 회계팀보다 위층에 있다.': (s) => s.홍보 > s.회계, '영업팀은 1층에 있다.': (s) => s.영업 === 1, '인사팀은 홍보팀보다 아래층에 있다.': (s) => s.인사 < s.홍보 } },
  'cond-03': { space: round([...'ABCDEF']), ask: 'must', given: { 'A와 D는 마주 보고 앉았다.': (s) => R6.across(s.A, s.D), 'B는 A와 이웃해 앉았다.': (s) => R6.next(s.B, s.A), 'F는 D와 이웃해 앉았다.': (s) => R6.next(s.F, s.D), 'C와 E는 이웃해 앉지 않았다.': (s) => !R6.next(s.C, s.E) }, choices: is(['B', 'A', 'C', 'D', 'E'], (s, n) => R6.across(s.F, s[n])) },
  'cond-04': { space: order(['가람', '나리', '다온', '라희', '마루', '바다']), extra: (s) => s.라희 === s.가람 + 3, ask: 'must', given: { '가람은 앞줄 가운데에 앉았다.': (s) => s.가람 === 2, '나리의 바로 뒤에는 다온이 앉았다.': (s) => s.나리 <= 3 && s.다온 === s.나리 + 3, '라희와 마루는 같은 줄에 앉았다.': (s) => (s.라희 <= 3) === (s.마루 <= 3) }, choices: is(['마루', '나리', '다온', '라희', '가람'], (s, n) => s.바다 <= 3 && s[n] === s.바다 + 3) },
  'cond-05': { space: two(['유진', '태오', '소미', '현우'], ['부산', '대전', '광주', '제주']), ask: 'must', given: { '유진은 수요일에 떠난다.': (s) => s.유진 === 3, '부산으로 가는 사람은 대전으로 가는 사람보다 하루 먼저 떠난다.': (s) => s.부산 === s.대전 - 1, '태오는 부산으로 가지 않고, 월요일에 떠나지 않는다.': (s) => s.태오 !== s.부산 && s.태오 !== 1, '제주로 가는 사람은 목요일에 떠난다.': (s) => s.제주 === 4, '소미는 광주로 간다.': (s) => s.소미 === s.광주 },
    choices: Object.fromEntries(['화요일, 부산', '월요일, 부산', '화요일, 대전', '목요일, 제주', '월요일, 광주'].map((c) => [c, (s: St) => s.현우 === '월화수목'.indexOf(c[0]) + 1 && s[c.slice(-2)] === s.현우])) },
  'cond-06': talk(['가은', '나훈', '다인', '라온', '마리'], { '가은: “나는 열쇠가 없어.”': (w) => w !== '가은', '나훈: “다인이가 열쇠를 가지고 있어.”': (w) => w === '다인', '다인: “나훈이의 말은 거짓이야.”': (w) => w !== '다인', '라온: “마리는 열쇠가 없어.”': (w) => w !== '마리', '마리: “열쇠는 가은이나 라온이에게 있어.”': (w) => w === '가은' || w === '라온' }, 1),
  'cond-07': talk(['가은', '나훈', '다인', '라온', '마리'], { '가은: “라온이가 먹었어.”': (w) => w === '라온', '나훈: “가은이와 마리 중 한 명이 먹었어.”': (w) => w === '가은' || w === '마리', '다인: “가은이의 말은 거짓이고, 마리는 먹지 않았어.”': (w) => w !== '라온' && w !== '마리', '라온: “나훈이가 먹었어.”': (w) => w === '나훈', '마리: “나훈이는 먹지 않았어.”': (w) => w !== '나훈' }, 2),
  'cond-08': { space: order([...'ABCDEF']), ask: 'false', given: { 'E는 B보다, B는 D보다 먼저 들어왔다.': (s) => s.E < s.B && s.B < s.D, 'C는 F 바로 다음에 들어왔다.': (s) => s.C === s.F + 1, 'A는 1등도 6등도 아니다.': (s) => s.A !== 1 && s.A !== 6, 'D는 F보다 먼저 들어왔다.': (s) => s.D < s.F },
    choices: { 'D와 F 사이에 두 명이 들어왔다.': (s) => Math.abs(s.D - s.F) === 3, 'A는 2등이다.': (s) => s.A === 2, 'B는 3등이다.': (s) => s.B === 3, 'A는 D보다 나중에 들어왔다.': (s) => s.A > s.D, 'D 바로 다음에 F가 들어왔다.': (s) => s.F === s.D + 1 } },
  'cond-09': { space: subsets([...'ABCDEFG']), extra: (s) => countTrue(Object.values(s)) === 4, ask: 'count', given: { 'A와 B를 함께 뽑지 않는다.': (s) => !(s.A && s.B), 'C와 D 중 한 명만 뽑는다.': (s) => s.C !== s.D, 'E와 F 중 한 명만 뽑는다.': (s) => s.E !== s.F, 'G를 뽑으면 C도 뽑는다.': (s) => !s.G || s.C, 'B를 뽑으면 E도 뽑는다.': (s) => !s.B || s.E } },
  'cond-10': { space: two(['윤', '강', '배', '한'], ['빨강', '파랑', '노랑', '초록']), ask: 'must', given: { '파란 사물함은 빨간 사물함 바로 오른쪽에 있다.': (s) => s.파랑 === s.빨강 + 1, '강 씨의 사물함은 맨 왼쪽이나 맨 오른쪽이다.': (s) => s.강 === 1 || s.강 === 4, '한 씨의 사물함은 노란색이다.': (s) => s.한 === s.노랑, '윤 씨의 사물함은 한 씨의 사물함보다 왼쪽에 있다.': (s) => s.윤 < s.한, '초록 사물함은 3번이 아니고, 강 씨의 것도 아니다.': (s) => s.초록 !== 3 && s.초록 !== s.강 },
    choices: { '한 씨의 사물함은 배 씨의 사물함 바로 왼쪽에 있다.': (s) => s.한 === s.배 - 1, '강 씨의 사물함은 파란색이다.': (s) => s.강 === s.파랑, '윤 씨의 사물함은 초록색이다.': (s) => s.윤 === s.초록, '배 씨의 사물함은 4번이다.': (s) => s.배 === 4, '초록 사물함은 1번이다.': (s) => s.초록 === 1 } },

  'gm1-cond-1': { space: order(['윤아', '재하', '태민', '시우', '보라']), ask: 'must', given: { '윤아는 세 번째로 면접을 본다.': (s) => s.윤아 === 3, '태민은 재하 바로 다음에 면접을 본다.': (s) => s.태민 === s.재하 + 1, '시우는 보라보다 나중에, 재하보다 먼저 면접을 본다.': (s) => s.보라 < s.시우 && s.시우 < s.재하 }, choices: is(['재하', '윤아', '태민', '시우', '보라'], (s, n) => s[n] === 4) },
  'gm1-cond-2': { space: teams(['가람', '나리', '다온', '라희', '마루', '바다']), ask: 'must', given: { '가람은 제작팀이다.': (s) => s.가람 === 2, '라희와 마루는 같은 팀이다.': (s) => s.라희 === s.마루, '바다는 홍보팀이 아니고, 가람과 다른 팀이다.': (s) => s.바다 !== 3 && s.바다 !== s.가람 },
    choices: { '라희는 홍보팀이다.': (s) => s.라희 === 3, '나리는 제작팀이다.': (s) => s.나리 === 2, '다온은 기획팀이다.': (s) => s.다온 === 1, '가람과 나리는 같은 팀이다.': (s) => s.가람 === s.나리, '바다와 다온은 다른 팀이다.': (s) => s.바다 !== s.다온 } },
  'gm1-cond-3': talk([...'ABCDE'], { 'A: “B가 마지막으로 퇴근했어.”': (w) => w === 'B', 'B: “나는 마지막으로 퇴근하지 않았어.”': (w) => w !== 'B', 'C: “나는 마지막으로 퇴근하지 않았어.”': (w) => w !== 'C', 'D: “A가 마지막으로 퇴근했어.”': (w) => w === 'A' }, 3),
  'gm1-cond-4': { space: round([...'ABCDEF']), ask: 'must', given: { 'A와 C는 마주 보고 앉았다.': (s) => R6.across(s.A, s.C), 'B와 C는 이웃해 앉지 않았다.': (s) => !R6.next(s.B, s.C), 'D와 E는 이웃해 앉았다.': (s) => R6.next(s.D, s.E) },
    choices: { 'F는 C와 이웃해 앉았다.': (s) => R6.next(s.F, s.C), 'D는 A와 이웃해 앉았다.': (s) => R6.next(s.D, s.A), 'E는 C와 이웃해 앉았다.': (s) => R6.next(s.E, s.C), 'B와 D는 마주 보고 앉았다.': (s) => R6.across(s.B, s.D), 'E와 F는 마주 보고 앉았다.': (s) => R6.across(s.E, s.F) } },
  'gm1-cond-5': { space: places(['총무', '법무', '구매', '연구', '품질'], 6), ask: 'must', given: { '연구팀은 품질팀보다 세 층 위에 있다.': (s) => s.연구 === s.품질 + 3, '법무팀은 총무팀 바로 위층에 있다.': (s) => s.법무 === s.총무 + 1, '구매팀은 연구팀보다 위층에 있다.': (s) => s.구매 > s.연구, '총무팀은 1층이 아니고, 구매팀은 6층이 아니다.': (s) => s.총무 !== 1 && s.구매 !== 6 }, choices: is(['6층', '2층', '3층', '4층', '5층'], (s, n) => !Object.values(s).includes(parseInt(n, 10))) },
  'gm1-cond-6': { space: order(['하늘', '지우', '민호', '세라', '동건']), ask: 'must', given: { '하늘은 엑셀 교육도 발표 교육도 듣지 않는다.': (s) => s.하늘 > 2, '지우는 영어 교육이나 회계 교육을 듣는다.': (s) => s.지우 >= 4, '동건은 엑셀 교육이나 영어 교육을 듣는다.': (s) => s.동건 === 1 || s.동건 === 4, '민호는 발표 교육을 듣지 않는다.': (s) => s.민호 !== 2 },
    choices: { '세라는 발표 교육을 듣는다.': (s) => s.세라 === 2, '하늘은 보안 교육을 듣는다.': (s) => s.하늘 === 3, '지우는 회계 교육을 듣는다.': (s) => s.지우 === 5, '민호는 영어 교육을 듣지 않는다.': (s) => s.민호 !== 4, '동건은 엑셀 교육을 듣는다.': (s) => s.동건 === 1 } },
  'gm1-cond-7': { space: subsets([...'ABCDEF']), extra: (s) => countTrue(Object.values(s)) === 3, ask: 'must', given: { 'A와 B 중 적어도 한 명은 간다.': (s) => s.A || s.B, 'C가 가면 D도 간다.': (s) => !s.C || s.D, 'A가 가면 E도 간다.': (s) => !s.A || s.E, 'B와 D는 함께 가지 않는다.': (s) => !(s.B && s.D), 'F가 가면 C도 간다.': (s) => !s.F || s.C } },
  'gm1-cond-8': { space: order(['서울', '부산', '대구', '광주', '인천']), ask: 'can', given: { '서울은 부산보다 순위가 높다.': (s) => s.서울 < s.부산, '대구와 광주는 순위가 서로 붙어 있다.': (s) => adj(s.대구, s.광주), '인천은 1위도 5위도 아니다.': (s) => s.인천 !== 1 && s.인천 !== 5, '부산은 대구보다 순위가 높다.': (s) => s.부산 < s.대구 }, choices: is(['서울 – 부산 – 인천 – 대구 – 광주', '서울 – 부산 – 대구 – 인천 – 광주', '인천 – 서울 – 부산 – 광주 – 대구', '서울 – 대구 – 광주 – 인천 – 부산', '부산 – 서울 – 인천 – 광주 – 대구'], seq) },
  'gm1-cond-9': { space: days, extra: ({ d }: St) => ['A', 'B', 'C'].map((x) => d.filter((y: string) => y === x).length).join('') === '221', ask: 'must', given: { '같은 사람이 이틀 연속으로 당번을 서지 않는다.': ({ d }) => d.every((x: string, i: number) => !i || x !== d[i - 1]), 'C는 수요일이나 목요일에 당번을 선다.': ({ d }) => d[2] === 'C' || d[3] === 'C', '금요일 당번은 B이다.': ({ d }) => d[4] === 'B', '월요일 당번은 B가 아니다.': ({ d }) => d[0] !== 'B' },
    choices: { '화요일 당번은 B이다.': ({ d }) => d[1] === 'B', '수요일 당번은 C이다.': ({ d }) => d[2] === 'C', '목요일 당번은 A이다.': ({ d }) => d[3] === 'A', 'C 다음 날 당번은 A이다.': ({ d }) => d[d.indexOf('C') + 1] === 'A', '수요일 당번은 A이다.': ({ d }) => d[2] === 'A' } },
  'gm1-cond-10': { space: places(['김', '이', '박', '최', '정', '한'], 8), ask: 'must', given: { '김 씨는 2번 자리에 앉았다.': (s) => s.김 === 2, '이 씨는 박 씨의 바로 뒤에 앉았다.': (s) => s.박 <= 4 && s.이 === s.박 + 4, '최 씨와 정 씨는 같은 줄에서 옆으로 나란히 앉았다.': (s) => adj(s.최, s.정) && (s.최 <= 4) === (s.정 <= 4), '한 씨는 8번 자리에 앉았다.': (s) => s.한 === 8, '1번과 4번 자리에는 모두 사람이 앉았다.': (s) => [1, 4].every((x) => Object.values(s).includes(x)) }, choices: is(['6번, 7번', '3번, 4번', '1번, 4번', '3번, 7번', '5번, 6번'], (s, n) => n.match(/\d/g)!.every((x) => !Object.values(s).includes(+x))) },
  'gm1-cond-11': talk(['가영', '나래', '다빈', '라원', '마음'], { '가영: “당첨자는 나 아니면 다빈이야.”': (w) => w === '가영' || w === '다빈', '나래: “가영이의 말은 거짓이야.”': (w) => !(w === '가영' || w === '다빈'), '다빈: “라원이가 당첨됐어.”': (w) => w === '라원', '라원: “다빈이는 당첨되지 않았어.”': (w) => w !== '다빈', '마음: “라원이의 말은 거짓이야.”': (w) => w === '다빈' }, 2),
};
// "반드시 가는 사람을 모두 고른 것": the choice must be exactly the people who are in every arrangement.
COND['gm1-cond-7'].choices = (() => {
  const c = COND['gm1-cond-7'];
  const sols = c.space().filter((s) => c.extra!(s) && Object.values(c.given).every((f) => f(s)));
  const all = [...'ABCDEF'].filter((n) => sols.every((s) => s[n])).join(', ');
  return Object.fromEntries(['A, E', 'A', 'E', 'A, D, E', 'A, B, E'].map((x) => [x, () => x === all]));
})();

COND['cond-05'].cell = (s, r, c) => ('월화수목'.includes(c) ? s[r] === '월화수목'.indexOf(c) + 1 : s[r] === s[c]);
COND['cond-10'].cell = (s, r, c) => s[r] === parseInt(c, 10);
COND['cond-09'].cell = (s, _r, c) => s[c];
