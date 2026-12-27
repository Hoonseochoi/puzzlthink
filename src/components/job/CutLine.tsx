// On a finished GSAT mock: which jobs' estimated pass lines this score reaches, and how far the next one is.
import { Check } from 'lucide-react';
import { GSAT_CUTS, GSAT_CUT_SOURCE, gsatScore } from '@/content/job/cutoffs';

// the list sits in a phone's width: 「삼성전자 DS 설비기술」 is 「DS 설비기술」 there, the line above it says whose DS
const short = (job: string) => job.replace('삼성전자 ', '').replace('삼성디스플레이', '디스플레이');
const pt = (n: number) => `${Number(n.toFixed(2))}점`;

export default function CutLine({ right, wrong }: { right: number; wrong: number }) {
  const score = gsatScore(right, wrong);
  const over = GSAT_CUTS.filter((c) => score >= c.cut), next = GSAT_CUTS.find((c) => score < c.cut);
  const top = over.at(-1);
  return (
    <section data-cut-line className="mt-4 rounded-2xl bg-[#eaf0fb] p-4 sm:p-5">
      <p className="text-[12px] font-black text-[#2349b3]">추정 합격선과 비교하면 · 환산 {pt(score)}</p>
      <h3 className="mt-1 break-keep text-[19px] font-black leading-[1.4] tracking-[-0.03em]">
        {!next ? '아홉 직무의 추정 합격선을 모두 넘었어요!' : top ? <>{top.job} 추정 합격선이에요!</> : <>첫 추정 합격선까지 {pt(next.cut - score)} 남았어요</>}
      </h3>
      {next && <p className="mt-1 break-keep text-[13px] font-bold leading-[1.6] text-black/60">{top ? <>다음은 {next.job}, {pt(next.cut - score)} 남았어요. </> : <>가장 가까운 곳은 {next.job}이에요. </>}비워 둔 문제로 치면 {Math.ceil(next.cut - score)}개를 더 맞히면 돼요.</p>}
      <ul className="mt-3 divide-y divide-black/10 rounded-xl bg-white px-3">
        {GSAT_CUTS.map((c) => {
          const ok = score >= c.cut;
          return (
            <li key={c.job} className="flex items-center gap-2.5 py-2 text-[13px]">
              <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-[#0c7a5f] text-white' : 'border-2 border-black/15'}`}>{ok && <Check size={12} strokeWidth={3.5} />}</span>
              <span className={`min-w-0 flex-1 break-keep ${ok ? 'font-black' : 'font-bold text-black/55'}`}>{short(c.job)}</span>
              <span className="shrink-0 tabular-nums font-bold text-black/50">{c.cut}</span>
              <span className={`w-[72px] shrink-0 text-right tabular-nums font-black ${ok ? 'text-[#0c7a5f]' : 'text-black/60'}`}>{ok ? '넘었어요' : `−${pt(c.cut - score)}`}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 break-keep text-[11.5px] font-bold leading-[1.65] text-black/55">
        DS와 DX는 삼성전자예요. 삼성은 합격 점수를 공개하지 않아요. 이 숫자는 응시자들이 올린 점수와 결과를 모은 {GSAT_CUT_SOURCE.season} 추정치예요(<a href={GSAT_CUT_SOURCE.url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2">출처: 링커리어</a>). 환산 점수는 틀린 문제마다 0.25점을 뺀 값인데, 이 감점도 공식 규정이 아니라 응시자들의 추정이에요. 모의고사와 실제 시험은 난이도가 다르니 연습의 눈금으로만 봐 주세요.
      </p>
    </section>
  );
}
