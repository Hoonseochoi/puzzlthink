// Questions with their answers as plain page text, each folded in its own closed <details>: to look through a set at once,
// and for search engines, which cannot press the player's buttons. Server-rendered, no state.
import type { JobQ } from '@/content/job/types';
import QuestionBody, { MARKS, rich } from './QuestionBody';
import { FigureView } from './figures';

export default function AllQuestions({ questions, uid }: { questions: JobQ[]; uid: string }) {
  return (
    <ol className="mt-4 space-y-2">
      {questions.map((q, k) => (
        <li key={q.id}>
          <details className="group rounded-2xl border border-black/10 bg-white">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <b className="w-6 shrink-0 font-mono text-[14px] text-[#2349b3]">{k + 1}</b>
              <h4 className="min-w-0 flex-1 break-keep text-[14px] font-bold leading-[1.5]">{q.ask}</h4>
              <span className="shrink-0 text-[12px] font-bold text-black/55 group-open:hidden">펼치기</span>
              <span className="hidden shrink-0 text-[12px] font-bold text-black/55 group-open:inline">접기</span>
            </summary>
            <div className="border-t border-black/10 p-4">
              <QuestionBody q={q} uid={`${uid}-${q.id}`} />
              {q.figs
                ? <ol className="mt-3 grid max-w-sm grid-cols-5 gap-1.5">{q.figs.map((f, n) => <li key={n} className="rounded-lg border border-black/10 p-1 text-center text-[12px] font-black"><FigureView fig={f} className="w-full" />{MARKS[n]}</li>)}</ol>
                : <ol className="mt-3 space-y-1 text-[13.5px] leading-[1.65]">{q.choices.map((c, n) => <li key={n} className="break-keep px-1">{MARKS[n]} {c}</li>)}</ol>}
              <div className="mt-3 space-y-2 border-t border-dashed border-black/20 pt-3 text-[13.5px] leading-[1.8]">
                <p className="font-black text-[#0c7a5f]">정답 {MARKS[q.answer]}{!q.figs && ` ${q.choices[q.answer]}`}</p>
                {q.why.map((w, n) => <p key={n} className="break-keep">{n === 0 && <b className="font-black">해설 </b>}{rich(w)}</p>)}
                {q.tip && <p className="break-keep text-[#14203a]/75"><b className="font-black">풀이 팁 </b>{rich(q.tip)}</p>}
              </div>
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}
