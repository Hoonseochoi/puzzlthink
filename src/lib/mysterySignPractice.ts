// 미스터리 사인 practice rules: made up for the tutorial, the practice puzzles and the guide. They are public on
// purpose and are NOT in the real pool (the private rule factory rejects anything that is one of these or agrees with
// one of them on more than 1 in 5 random hints). Never add one of them to the real rules.

export type PracticeRule = {
  id: 'double' | 'tens' | 'odd' | 'twice';
  fn: (a: number, b: number) => string;
  name: { ko: string; en: string };
  /** How the rule shows itself, for the reveal after a practice puzzle. */
  tell: { ko: string; en: string };
};

export const PRACTICE_RULES: PracticeRule[] = [
  {
    id: 'double', fn: (a, b) => String(2 * a + b),
    name: { ko: '앞 수 두 배 + 뒤 수', en: 'Front doubled, plus the back' },
    tell: { ko: '앞에 1, 10을 넣어 보면 결과가 2씩, 20씩 늘어요. 앞/뒤를 바꾸면 결과가 달라져 순서가 중요하다는 것도 보여요.', en: 'Put 1, then 10 in front: the result grows by 2, then by 20. Swapping sides changes it, so order matters.' },
  },
  {
    id: 'tens', fn: (a, b) => String(Math.floor((a + 5) / 10) * 10 + Math.floor((b + 5) / 10) * 10),
    name: { ko: '각각 10 단위로 반올림해 더하기', en: 'Each rounded to tens, then added' },
    tell: { ko: '답이 늘 10의 배수예요. 4와 5를 넣어 보면 0과 10으로 갈려 반올림이라는 게 드러나요.', en: 'Answers are always multiples of ten. Try 4 and then 5: they round to 0 and 10.' },
  },
  {
    id: 'odd', fn: (a, b) => String([...`${a}${b}`].filter((d) => '13579'.includes(d)).length),
    name: { ko: '홀수 숫자 세기', en: 'Count the odd digits' },
    tell: { ko: '결과가 아주 작고, 큰 수를 넣어도 커지지 않아요. 2, 4, 6을 넣으면 그 수는 세지 않아요. 무엇을 "세는" 규칙이에요.', en: 'Results stay tiny however big the numbers. Put in 2, 4 or 6 and nothing is counted: a counting rule.' },
  },
  {
    id: 'twice', fn: (a, b) => (a === b ? '0' : String(Math.abs(a - b)).repeat(2)),
    name: { ko: '두 수의 차를 두 번 쓰기', en: 'The difference, written twice' },
    tell: { ko: '결과가 1212, 4545처럼 같은 덩어리가 두 번 나와요. 덩어리만 보면 두 수의 차예요.', en: 'Results come out as 1212 or 4545: one chunk twice. The chunk is the difference.' },
  },
];

export const practiceRule = (id: PracticeRule['id']) => PRACTICE_RULES.find((r) => r.id === id)!;

/** A fresh practice puzzle: two different numbers 10–99 whose answer is not 0. */
export function practiceProblem(rule: PracticeRule, rng: () => number = Math.random) {
  for (;;) {
    const a = 10 + Math.floor(rng() * 90);
    const b = 10 + Math.floor(rng() * 90);
    if (a !== b && rule.fn(a, b) !== '0') return { a, b, answer: rule.fn(a, b) };
  }
}
