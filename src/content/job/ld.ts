// Structured data of the questions a page shows in full: schema.org Question nodes for a Quiz's hasPart.
import type { JobQ, JobTable } from './types';

const plain = (t: string) => t.replace(/\*\*/g, '');
const tableText = (t: JobTable) => [`${t.caption ?? '표'}${t.unit ? ` (단위: ${t.unit})` : ''}`, t.head.join(' | '), ...t.rows.map((r) => r.join(' | ')), t.note ? `※ ${t.note}` : ''].filter(Boolean).join('\n');

/** Everything the reader gets before the choices, as text. Drawings are named, not described. */
function stem(q: JobQ) {
  const flow = (f: { from: string; ops: string[]; to: string }) => [f.from, ...f.ops, f.to].join(' → ');
  return [
    q.ask, q.intro, ...(q.passage ?? []), ...(q.given ?? []).map((g) => `· ${g}`), ...(q.tables ?? []).map(tableText),
    ...(q.charts ?? []).map((c) => [`${c.caption ?? '그래프'}${c.unit ? ` (단위: ${c.unit})` : ''}`, ...c.series.map((s) => `${s.name}: ${c.x.map((x, i) => `${x} ${s.v[i]}`).join(', ')}`)].join('\n')),
    q.matrix && '3×3으로 놓인 도형 여덟 개의 규칙을 찾아 마지막 칸을 채우는 그림 문제예요.',
    ...(q.code ? [...q.code.flows, q.code.ask].map(flow) : []), q.series?.join(', '), ...(q.lines ?? []).map((l, i) => `${'ㄱㄴㄷㄹㅁ'[i]}. ${l}`),
  ].filter(Boolean).map((t) => plain(t as string)).join('\n');
}

export function questionLd(q: JobQ) {
  const options = q.figs ? q.figs.map((_, i) => `${i + 1}번 그림`) : q.choices;
  const node = (text: string, i: number) => ({ '@type': 'Answer', position: i + 1, text });
  return {
    '@type': 'Question', eduQuestionType: 'Multiple choice', inLanguage: 'ko', name: q.ask, text: stem(q),
    suggestedAnswer: options.map(node).filter((_, i) => i !== q.answer),
    acceptedAnswer: { ...node(options[q.answer], q.answer), answerExplanation: { '@type': 'Comment', text: q.why.map(plain).join(' ') } },
  };
}
