// /ko/job: 취업띵크, the front of the aptitude-test section: one question to try, the mock exams, the practice sets by
// exam, the reading room and the calendar. Korean only (koOnly).
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, CalendarDays, Printer } from 'lucide-react';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import JobMark from '@/components/job/JobMark';
import EmbedQuestion from '@/components/job/EmbedQuestion';
import TypeCard from '@/components/job/TypeCard';
import DDay from '@/components/job/DDay';
import { Unofficial } from '@/components/job/Shell';
import { ALL_QUESTIONS, PRACTICE, questionById } from '@/content/job';
import { JOB_ARTICLES } from '@/content/job/articles';
import { JOB_TYPES, typeInfo } from '@/content/job/info';
import { MOCKS } from '@/content/job/mocks';
import { JOB_NAME, JOB_PATH, SCHEDULE_PATH, jobMetadata, koOnly, mockPath, practicePath, readPath } from '@/content/job/paths';
import { EVENTS, dayKo } from '@/content/job/schedule';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

type Params = { params: Promise<{ locale: string }> };
const TITLE = '취업띵크 — GSAT · NCS 무료 연습문제와 인쇄용 모의고사 | PUZZLTHINK';
const DESC = `직접 만든 GSAT·NCS 문제 ${ALL_QUESTIONS.length}개를 퍼즐처럼 풀어요. 조건추리는 판에 놓고, 도형추리는 채워 보고, 도식추리는 규칙을 시험해요. A4로 뽑는 모의고사와 채용 일정까지 가입 없이 무료예요.`;

export async function generateMetadata(): Promise<Metadata> {
  return jobMetadata({ path: JOB_PATH, title: TITLE, description: DESC, keywords: ['GSAT 연습문제', 'NCS 연습문제', 'GSAT 무료 모의고사', 'NCS 무료 모의고사', '인적성 문제', '적성검사 연습', 'GSAT 추리', '취업띵크'] });
}

const GROUPS = [
  { title: 'GSAT 추리', ids: ['condition', 'syllogism', 'figure', 'code', 'verbal'] },
  { title: 'GSAT 수리', ids: ['data', 'math'] },
  { title: 'NCS', ids: ['ncs-problem', 'ncs-math', 'ncs-verbal'] },
  { title: '여러 시험에 두루', ids: ['sequence'] },
];
const H2 = 'text-[22px] font-black tracking-[-0.04em] sm:text-[26px]';

export default async function JobHome({ params }: Params) {
  const { locale } = await params;
  koOnly(locale, JOB_PATH);
  setRequestLocale(locale);
  const taste = questionById('fig-03') ?? PRACTICE.figure[0];
  return (
    <main className="min-h-screen bg-[#f3f0e8] px-4 pb-24 pt-5 text-[#17201e] sm:px-5 sm:pt-8">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', name: JOB_NAME, description: DESC, inLanguage: 'ko', url: `${SITE_URL}/ko${JOB_PATH}`, image: thumbImages('ko', JOB_PATH), isAccessibleForFree: true,
          hasPart: [...MOCKS.map((m) => ({ '@type': 'Quiz', name: m.title, url: `${SITE_URL}/ko${mockPath(m.id)}` })), ...JOB_TYPES.map((t) => ({ '@type': 'Quiz', name: `${t.name} 연습문제`, url: `${SITE_URL}/ko${practicePath(t.id)}` }))] },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }]),
      ] }} />
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center gap-3.5">
          <JobMark size={60} uid="job-hero" className="shrink-0" />
          <div>
            <h1 className="text-[32px] font-black leading-none tracking-[-0.05em] sm:text-[42px]">취업띵크</h1>
            <p className="mt-1.5 break-keep text-[14px] font-bold leading-[1.5] text-black/60 sm:text-[15.5px]">GSAT와 NCS를 퍼즐처럼. 새로 만든 문제 {ALL_QUESTIONS.length}개, 해설까지 모두 무료예요.</p>
          </div>
        </header>

        <div className="mt-7 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-10">
          <section aria-labelledby="job-taste">
            <h2 id="job-taste" className={H2}>한 문제 풀어 볼까요?</h2>
            <div className="mt-3"><EmbedQuestion q={taste} setName={typeInfo(taste.type)!.name} /></div>
          </section>
          <section aria-labelledby="job-mock">
            <h2 id="job-mock" className={H2}>PUZZLTHINK 모의고사</h2>
            <p className="mt-1 break-keep text-[13.5px] font-bold text-black/60">시간을 재며 풀면 점수와 약한 유형을 알려 줘요.</p>
            <ul className="mt-3 space-y-3">
              {MOCKS.map((m) => (
                <li key={m.id} className="overflow-hidden rounded-[20px] border-2 border-[#17201e] bg-white">
                  <Link href={mockPath(m.id)} className="block p-4 pb-3 hover:bg-black/[0.02]">
                    <span className="flex items-baseline justify-between border-b-2 border-[#17201e] pb-2"><b className="text-[21px] font-black tracking-[-0.04em]">{m.exam}형</b><span className="text-[13px] font-black">제{m.round}회</span></span>
                    <span className="mt-2.5 block text-[13.5px] font-bold leading-[1.7]">{m.sections.map((s) => `${s.name} ${s.questions.length}문항 ${s.minutes}분`).join(' · ')}</span>
                    <span className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-black text-[#c4421d]">시험 보러 가기<ArrowRight size={15} /></span>
                  </Link>
                  <Link href={`${mockPath(m.id)}/print`} className="flex h-11 items-center gap-2 border-t border-black/10 px-4 text-[13px] font-black text-black/65 hover:text-black"><Printer size={15} />A4로 인쇄하기</Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="job-sets" className="mt-14">
          <h2 id="job-sets" className={H2}>유형별 연습</h2>
          <p className="mt-1 break-keep text-[13.5px] font-bold text-black/60">종이에 그리던 것을 화면에서 그대로 해 봐요. 푼 기록은 이 브라우저에만 남아요.</p>
          {GROUPS.map((g) => (
            <div key={g.title} className="mt-5">
              <h3 className="text-[15px] font-black">{g.title}</h3>
              <ul className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {g.ids.map((id) => { const t = typeInfo(id)!; return <li key={id}><TypeCard id={t.id} name={t.name} short={t.short} count={PRACTICE[t.id].length} /></li>; })}
              </ul>
            </div>
          ))}
        </section>

        <AdBand className="pb-24 pt-40" />

        <section aria-labelledby="job-read">
          <h2 id="job-read" className={H2}>수험 글</h2>
          <p className="mt-1 break-keep text-[13.5px] font-bold text-black/60">글마다 바로 풀어 보는 문제가 들어 있어요.</p>
          <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
            {JOB_ARTICLES.map((a) => (
              <li key={a.slug} className="border-t border-black/15">
                <Link href={readPath(a.slug)} className="group block py-4">
                  <span className="text-[11.5px] font-black text-[#c4421d]">{a.tag}</span>
                  <b className="mt-0.5 block break-keep text-[16.5px] font-black leading-[1.4] tracking-[-0.03em] group-hover:underline">{a.title}</b>
                  <span className="mt-1 block break-keep text-[13px] leading-[1.65] text-black/60">{a.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="job-days" className="mt-12 rounded-[22px] bg-[#17201e] p-5 text-white sm:p-7">
          <h2 id="job-days" className={`flex items-center gap-2 ${H2}`}><CalendarDays size={22} className="text-[#ff7a55]" />2027년 채용 일정</h2>
          <ul className="mt-4 divide-y divide-white/10">
            {EVENTS.slice(0, 6).map((e) => (
              <li key={`${e.from}${e.what}`} className="flex items-center gap-3 py-2.5 text-[13.5px] font-bold"><span className="w-[92px] shrink-0 text-white/60">{dayKo(e.from)}</span><span className="min-w-0 flex-1 break-keep">{e.what}</span><DDay from={e.from} to={e.to} /></li>
            ))}
          </ul>
          <Link href={SCHEDULE_PATH} className="mt-4 inline-flex h-11 items-center gap-2 rounded-2xl bg-[#ff7a55] px-4 text-[14px] font-black text-[#17201e]">일정 모두 보기<ArrowRight size={16} /></Link>
        </section>

        <Unofficial className="mt-10 border-t border-black/10 pt-5" />
      </div>
    </main>
  );
}
