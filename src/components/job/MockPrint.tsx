// The printed 「PUZZLTHINK 모의고사」: question paper, OMR answer sheet, answers with explanations. A4. On screen it is a
// preview of the same sheets; PrintBar picks which parts go to the printer.
import type { JobMock, JobQ } from '@/content/job/types';
import QuestionBody, { MARKS, rich } from './QuestionBody';
import { FigureView } from './figures';
import PrintBar from './PrintBar';

type Printed = Pick<JobMock, 'id' | 'exam' | 'round' | 'sections'>;
const HEAD = (m: Printed) => `PUZZLTHINK 모의고사 제${m.round}회`;
const CSS = (m: Printed) => `
.jp{background:#fff;color:#111;font-size:10.2pt;line-height:1.62}
.jp *{word-break:keep-all;overflow-wrap:break-word}
.jp .jp-cols{columns:2;column-gap:9mm;column-rule:.3mm solid #999}
.jp .jp-q{break-inside:avoid;padding-bottom:6mm}
.jp .jp-ask{font-weight:800;margin-bottom:1.6mm}
.jp .jp-body>div{font-size:9.6pt!important;line-height:1.6!important}
.jp .jp-body>div>*+*{margin-top:1.8mm}
.jp .jp-body figure,.jp .jp-body ul,.jp .jp-body .rounded-2xl{border:.25mm solid #777!important;border-radius:0!important;padding:2mm!important;background:#fff!important}
.jp .jp-body table{font-size:8.4pt!important}.jp .jp-body th,.jp .jp-body td{padding:.7mm .8mm!important}
.jp .jp-body thead th{background:#f1f1f1!important}
.jp .jp-ch li{display:flex;gap:1.6mm;margin-top:.7mm}
.jp-sheet{width:210mm;max-width:100%;margin:0 auto 24px;padding:12mm;background:#fff;box-shadow:0 2px 16px rgba(0,0,0,.12)}
@media (max-width:760px){.jp-sheet{padding:18px}.jp .jp-cols{columns:1}}
@media print{
  @page{size:A4;margin:15mm 11mm 14mm;@top-left{content:"${HEAD(m)}";font:700 8pt sans-serif}@top-right{content:"${m.exam.toUpperCase()}형 · 취업띵크";font:8pt sans-serif}@bottom-center{content:counter(page);font:8pt sans-serif}@bottom-right{content:"puzzlthink.com/job";font:7.5pt sans-serif;color:#777}}
  html,body{background:#fff!important;padding:0!important;margin:0!important}
  body *:not(:has(.jp)):not(.jp):not(.jp *){display:none!important}
  body :has(.jp){display:block!important;padding:0!important;margin:0!important;background:none!important;min-height:0!important;max-width:none!important}
  .jp-sheet{width:auto;margin:0;padding:0;box-shadow:none;break-before:page}
  .jp-sheet.jp-first{break-before:auto}
  .jp .jp-cols{columns:2}
  .jp[data-paper="off"] .jp-paper,.jp[data-omr="off"] .jp-omr,.jp[data-key="off"] .jp-key{display:none!important}
  .jp *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}`;

function Question({ q, no }: { q: JobQ; no: number }) {
  return (
    <div className="jp-q">
      <p className="jp-ask">{no}. {q.ask}</p>
      <div className="jp-body"><QuestionBody q={q} uid={`p-${q.id}`} /></div>
      {q.figs
        ? <div className="mt-[2mm] grid grid-cols-5 gap-[1.5mm] text-center">{q.figs.map((f, i) => <span key={i}><FigureView fig={f} className="w-full" />{MARKS[i]}</span>)}</div>
        : <ol className="jp-ch mt-[1.6mm]">{q.choices.map((c, i) => <li key={i}><span>{MARKS[i]}</span><span>{c}</span></li>)}</ol>}
    </div>
  );
}

function Title({ m, part }: { m: Printed; part: string }) {
  return (
    <div className="mb-[6mm] border-y-[.8mm] border-[#111] py-[3mm] text-center">
      <p className="text-[8.5pt] font-bold tracking-[.12em]">{m.exam.toUpperCase()}형 · 취업띵크</p>
      <p className="text-[19pt] font-black tracking-[-.04em]">{HEAD(m)}</p>
      <p className="mt-[.5mm] text-[10pt] font-bold">{part}</p>
    </div>
  );
}

export default function MockPrint({ mock }: { mock: Printed }) {
  return (
    <div className="jp" data-paper="on" data-omr="on" data-key="on">
      <style dangerouslySetInnerHTML={{ __html: CSS(mock) }} />
      <PrintBar mock={mock.id} />
      {mock.sections.map((s, k) => (
        <section key={s.name} className={`jp-sheet jp-paper ${k ? '' : 'jp-first'}`}>
          <Title m={mock} part={`${s.name} · ${s.questions.length}문항 · ${s.minutes}분`} />
          {k === 0 && (
            <div className="mb-[6mm] grid grid-cols-[1fr_auto] gap-[6mm] text-[9.2pt] leading-[1.6]">
              <ul className="list-disc pl-[5mm]"><li>{mock.sections.length > 1 ? '영역마다 시간을 따로 재고, 앞 영역으로 돌아가지 마세요.' : `시계를 ${s.minutes}분에 맞추고 시작하세요.`}</li><li>답은 맨 뒤 답안지에 옮겨 적으세요. 옮기는 시간도 시험 시간이에요.</li><li>특정 회사나 기관과 관계없는 비공식 연습 시험이에요. 자료의 수치는 문제를 위해 만든 가상의 값이에요.</li></ul>
              <table className="border-collapse self-start text-[9pt]"><tbody>{['이름', '날짜', '점수'].map((t) => <tr key={t}><th className="border border-[#555] px-[2.5mm] py-[1mm] font-bold">{t}</th><td className="w-[34mm] border border-[#555]" /></tr>)}</tbody></table>
            </div>
          )}
          <div className="jp-cols">{s.questions.map((q, i) => <Question key={q.id} q={q} no={i + 1} />)}</div>
        </section>
      ))}

      <section className="jp-sheet jp-omr">
        <Title m={mock} part="답안지" />
        <div className="mb-[5mm] flex flex-wrap items-center gap-[7mm] text-[9.5pt] font-bold"><span>이름 ________________</span><span>날짜 ________________</span><span className="flex items-center gap-[1.5mm]">바르게 칠하기 <i className="inline-block h-[5mm] w-[3.2mm] rounded-full bg-[#111]" /></span></div>
        <div className="flex flex-wrap gap-x-[9mm] gap-y-[7mm]">
          {mock.sections.map((s) => (
            <div key={s.name} className="break-inside-avoid">
              <p className="mb-[2mm] text-[10.5pt] font-black">{s.name}</p>
              <div className="flex items-start gap-[6mm]">
                {Array.from({ length: Math.ceil(s.questions.length / 15) }, (_, c) => (
                  <table key={c} className="border-collapse text-[9pt]"><tbody>
                    {s.questions.slice(c * 15, c * 15 + 15).map((q, i) => (
                      <tr key={q.id} className={(i + 1) % 5 === 0 ? 'border-b-[.4mm] border-[#111]' : 'border-b border-[#bbb]'}>
                        <th className="w-[8mm] bg-[#f1f1f1] py-[1.2mm] text-center font-black">{c * 15 + i + 1}</th>
                        {Array.from({ length: q.figs?.length ?? q.choices.length }, (_, k) => <td key={k} className="px-[1mm] py-[1.2mm]"><span className="mx-auto flex h-[5.2mm] w-[3.5mm] items-center justify-center rounded-full border border-[#333] text-[7pt] leading-none">{k + 1}</span></td>)}
                      </tr>
                    ))}
                  </tbody></table>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="jp-sheet jp-key">
        <Title m={mock} part="정답과 해설" />
        {mock.sections.map((s) => (
          <div key={s.name} className="mb-[6mm]">
            <p className="mb-[2mm] text-[11pt] font-black">{s.name} 정답</p>
            <div className="grid grid-cols-10 border-l border-t border-[#555] text-center text-[9.2pt]">{s.questions.map((q, i) => <span key={q.id} className="border-b border-r border-[#555] py-[1mm]"><b className="mr-[1mm] text-[8pt] text-[#666]">{i + 1}</b>{MARKS[q.answer]}</span>)}</div>
          </div>
        ))}
        {mock.sections.map((s) => (
          <div key={s.name} className="mb-[4mm]">
            <p className="mb-[2mm] break-after-avoid border-b-[.5mm] border-[#111] pb-[1mm] text-[11pt] font-black">{s.name} 해설</p>
            <div className="jp-cols text-[9.2pt] leading-[1.6]">{s.questions.map((q, i) => <div key={q.id} className="break-inside-avoid pb-[3.5mm]"><p className="font-black">{i + 1}. 정답 {MARKS[q.answer]}</p>{q.why.map((w, n) => <p key={n}>{rich(w)}</p>)}</div>)}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
