// /ko/job/mock: every mock exam of 취업띵크 on one page. A new 회차 is an entry in mocks.ts and in its exam's `mocks`.
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import { ExamGround, lookVars } from '@/components/job/ExamArt';
import { H2, TypeLinks } from '@/components/job/ExamParts';
import MockEntry from '@/components/job/MockEntry';
import { Crumbs, Prose, Unofficial } from '@/components/job/Shell';
import { EXAMS, examById, examMocks } from '@/content/job/exams';
import { MOCKS, mockCard } from '@/content/job/mocks';
import { JOB_NAME, JOB_PATH, JOB_UPDATED, MOCKS_PATH, itemList, jobMetadata, koOnly, mockPath } from '@/content/job/paths';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

const COUNT = EXAMS.map((e) => `${e.name} ${examMocks(e).length}회`).join(', ');
const TITLE = `인적성 무료 모의고사 모음 — ${COUNT}, 온라인 풀이와 PDF | 취업띵크`;
const DESC = `인적성 무료 모의고사 ${COUNT}를 한곳에 모았어요. GSAT 50문항 60분, NCS 30문항 30분을 가입 없이 온라인으로 풀고 바로 채점해요. 문제지와 OMR 답안지, 해설 PDF는 로그인 후 무료로 받아요.`;

export async function generateMetadata(): Promise<Metadata> {
  return jobMetadata({ path: MOCKS_PATH, title: TITLE, description: DESC, keywords: ['인적성 무료 모의고사', '인적성 모의고사 PDF', '인적성 모의고사 사이트', '온라인 모의고사 무료', 'GSAT NCS 모의고사'] });
}

const TH = 'whitespace-nowrap px-3 py-2.5 text-left text-[12px] font-black', TD = 'border-t border-black/10 px-3 py-3 align-top';

export default async function JobMocksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  koOnly(locale, MOCKS_PATH);
  setRequestLocale(locale);
  return (
    <main className="min-h-screen bg-[#eaf0fb] px-4 pb-20 pt-5 text-[#14203a] sm:px-6 sm:pt-8">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: '인적성 무료 모의고사 모음', description: DESC, inLanguage: 'ko', url: `${SITE_URL}/ko${MOCKS_PATH}`, image: thumbImages('ko', MOCKS_PATH), isAccessibleForFree: true, dateModified: JOB_UPDATED,
          mainEntity: itemList(MOCKS.map((m) => ({ name: m.title, path: mockPath(m.id) }))) },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: '무료 모의고사', path: MOCKS_PATH }]),
      ] }} />
      <div className="mx-auto max-w-5xl">
        <Crumbs here="무료 모의고사" />
        <h1 className="mt-4 break-keep text-[30px] font-black leading-tight tracking-[-0.05em] sm:text-[42px]">인적성 무료 모의고사 모음</h1>
        <p className="mt-2 max-w-2xl break-keep text-[14.5px] font-bold leading-[1.7] text-[#14203a]/75">취업띵크의 인적성 무료 모의고사는 {COUNT}예요. GSAT는 한 회에 50문항 60분, NCS는 30문항 30분이고 회차끼리 겹치는 문제는 없어요. 가입 없이 온라인으로 풀면 바로 채점하고, 로그인하면 무료로 인쇄하거나 PDF로 받아 종이로 풀 수 있어요. 모두 기출 유형을 본뜬 창작 문제예요.</p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-black/10 bg-white">
          <table className="w-full border-collapse text-[13.5px]">
            <thead><tr className="bg-black/[0.04]"><th className={TH}>모의고사</th><th className={TH}>문항과 시간</th><th className={TH}>구성</th></tr></thead>
            <tbody>{MOCKS.map((m) => {
              const count = (names: string[]) => m.sections.flatMap((s) => s.questions).filter((q) => names.includes(q.type)).length;
              const e = examById(m.exam)!, n = m.sections.reduce((k, s) => k + s.questions.length, 0), min = m.sections.reduce((k, s) => k + s.minutes, 0);
              const parts = m.sections.length > 1 ? m.sections.map((s) => `${s.name} ${s.questions.length}`) : [`의사소통 ${count(['document'])}`, `수리 ${count(['math', 'data'])}`, `문제해결 ${count(['problem'])}`];
              return <tr key={m.id}><th className={`${TD} break-keep text-left font-black`}><Link href={mockPath(m.id)} className="underline decoration-black/25 underline-offset-4">{e.name} 제{m.round}회</Link></th><td className={`${TD} whitespace-nowrap font-bold`}>{n}문항 {min}분</td><td className={`${TD} break-keep leading-[1.7]`}>{parts.join(', ')}</td></tr>;
            })}</tbody>
          </table>
        </div>

        {EXAMS.map((e) => (
          <section key={e.id} aria-labelledby={`mocks-${e.id}`} style={lookVars(e.look)} className="relative mt-6 overflow-hidden rounded-[22px]">
            <ExamGround look={e.look} uid={`mk-${e.id}`} />
            <div className="relative p-4 sm:p-7">
              <h2 id={`mocks-${e.id}`} className={`${H2} mb-3`}>{e.name} 무료 모의고사</h2>
              <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
                <div><MockEntry mocks={examMocks(e).map(mockCard)} name={e.name} /></div>
                <div><h3 className="mb-2 text-[16px] font-black tracking-[-0.03em]">약한 유형만 따로 연습하기</h3><TypeLinks e={e} /></div>
              </div>
            </div>
          </section>
        ))}
        <AdBand className="pb-14 pt-36" />
        <section aria-labelledby="mocks-how" className="max-w-3xl">
          <h2 id="mocks-how" className={`${H2} mb-3`}>모의고사를 고르고 쓰는 법</h2>
          <Prose items={[
            '**지원할 곳이 삼성이면 GSAT, 공공기관이면 NCS를 고르세요.** 둘 다 준비한다면 [GSAT와 NCS의 차이](/job/read/gsat-vs-ncs)에서 겹치는 유형부터 보면 시간을 아낄 수 있어요.',
            '**1회는 공부를 시작하는 날, 5회는 시험 일주일 전에 푸는 것**을 권해요. 첫 번째는 약한 유형을 찾는 용도라 점수가 낮아도 괜찮아요. 나머지 회차는 한 주에 한 번씩, 틀린 유형을 연습한 다음에 푸세요. 회차마다 난이도를 비슷하게 맞춰 두어서 점수가 오르는지 견줄 수 있어요.',
            '**온라인으로 풀면** 영역마다 시계가 흐르고, 끝나면 유형별로 맞은 수와 쓴 시간이 나와요. **종이로 풀면** 답안지에 옮겨 적는 시간까지 연습할 수 있어서 시험장에서 보는 NCS에 잘 맞아요.',
            '틀린 문제는 [오답노트 쓰는 법](/job/read/wrong-answers)대로 까닭을 한 줄만 적고, 같은 유형의 연습문제로 돌아가세요.',
          ]} />
          <Link href={JOB_PATH} className="mt-6 inline-flex h-12 items-center gap-2 rounded-2xl border-2 border-[#14203a] px-5 text-[15px] font-black">인적성검사 무료 문제 보기<ArrowRight size={16} /></Link>
        </section>
        <Unofficial className="mt-10 border-t border-black/10 pt-5" />
      </div>
    </main>
  );
}
