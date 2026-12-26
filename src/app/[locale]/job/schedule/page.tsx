// /ko/job/schedule: published 2027 dates with their sources, how the last rounds ran, and what is not announced yet.
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import AdBand from '@/components/AdBand';
import JsonLd from '@/components/JsonLd';
import DDay from '@/components/job/DDay';
import { Crumbs, Prose, Unofficial } from '@/components/job/Shell';
import { AGENCIES, alioUrl, CHECKED, COMPANIES, EVENTS, SAMSUNG, dayKo } from '@/content/job/schedule';
import { JOB_NAME, JOB_PATH, SCHEDULE_PATH, jobMetadata, koOnly, readPath } from '@/content/job/paths';
import { SITE_URL, breadcrumbJsonLd, thumbImages } from '@/lib/seo';

const TITLE = '2027 상반기 GSAT 일정 · 공기업 필기 일정 정리 | 취업띵크';
const DESC = '2027 상반기 GSAT 일정은 아직 발표 전이에요. 2027년에 발표된 공공기관 필기, PSAT, 국가직 공채 날짜를 출처와 함께 모았고, 삼성 공채와 대형 공기업은 최근 회차가 언제였는지 보여 드려요.';

export async function generateMetadata(): Promise<Metadata> {
  return jobMetadata({ path: SCHEDULE_PATH, title: TITLE, description: DESC, keywords: ['2027 GSAT 일정', '2027 상반기 GSAT 일정', '2027 공기업 필기 일정', '2027 공기업 채용 일정', '삼성 공채 일정', '2027 PSAT 일정'] });
}

const H2 = 'break-keep text-[22px] font-black tracking-[-0.04em] sm:text-[26px]';
const TH = 'whitespace-nowrap px-3 py-2.5 text-left text-[12px] font-black', TD = 'border-t border-black/10 px-3 py-2.5 align-top';
const Box = ({ children }: { children: React.ReactNode }) => <div className="mt-4 overflow-x-auto rounded-2xl border border-black/10 bg-white"><table className="w-full border-collapse text-[13.5px] tabular-nums">{children}</table></div>;
const Src = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-black/25 underline-offset-4">{children}</a>;

export default async function JobSchedulePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  koOnly(locale, SCHEDULE_PATH);
  setRequestLocale(locale);
  return (
    <main className="min-h-screen bg-[#eaf0fb] px-4 pb-24 pt-5 text-[#14203a] sm:px-5 sm:pt-8">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Article', headline: '2027 상반기 GSAT 일정과 공기업 필기 일정', description: DESC, inLanguage: 'ko', url: `${SITE_URL}/ko${SCHEDULE_PATH}`, image: thumbImages('ko', SCHEDULE_PATH), datePublished: CHECKED, dateModified: CHECKED, author: { '@type': 'Organization', name: 'PUZZLTHINK' }, publisher: { '@type': 'Organization', name: 'PUZZLTHINK', url: SITE_URL } },
        breadcrumbJsonLd('ko', [{ name: 'PUZZLTHINK', path: '' }, { name: JOB_NAME, path: JOB_PATH }, { name: '채용 일정', path: SCHEDULE_PATH }]),
      ] }} />
      <div className="mx-auto max-w-3xl">
        <Crumbs here="채용 일정" />
        <h1 className="mt-4 break-keep text-[30px] font-black leading-tight tracking-[-0.05em] sm:text-[38px]">2027 상반기 GSAT 일정과 공기업 필기 일정</h1>
        <p className="mt-2 break-keep text-[14.5px] leading-[1.8] text-black/70">2027 상반기 GSAT 일정은 {CHECKED} 기준으로 아직 발표되지 않았고, 공기업 필기는 날짜가 나온 곳부터 적었어요. 회사나 기관이 발표한 날짜를 출처와 함께 실었어요. 기사에서 옮긴 날짜는 따로 표시했어요. 예상 날짜는 적지 않고, 발표 전인 곳은 지난 회차가 언제였는지만 보여 드려요.</p>
        <p className="mt-2 text-[13px] font-black">확인일 {CHECKED}</p>

        <section className="mt-9">
          <h2 className={H2}>발표된 2027년 일정</h2>
          <ul className="mt-4 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white px-4">
            {EVENTS.map((e) => (
              <li key={`${e.from}${e.what}`} className="grid grid-cols-[1fr_auto] gap-x-3 py-3.5">
                <div>
                  <p className="text-[13px] font-black text-[#2349b3]">{dayKo(e.from)}{e.to && ` ~ ${dayKo(e.to)}`}</p>
                  <p className="mt-0.5 break-keep text-[15.5px] font-black">{e.what}</p>
                  <p className="mt-0.5 break-keep text-[13px] leading-[1.7] text-black/60">{e.note} <Src href={e.url}>출처: {e.src}</Src>{e.also && <>, <Src href={e.also.url}>{e.also.src}</Src></>}</p>
                </div>
                <DDay from={e.from} to={e.to} />
              </li>
            ))}
          </ul>
          <p className="mt-3 break-keep text-[13.5px] leading-[1.8] text-black/70">날짜 없이 달만 나온 것도 있어요. <b>서울시 공공기관 상반기 통합채용</b>은 3월 접수, 4월 필기로 예고됐고 23개 기관이 150~200명을 뽑을 계획이에요. 인원과 일정은 바뀔 수 있어요. <Src href="https://www.seoul.go.kr/news/news_employ.do?nttNo=468016">출처: 서울시</Src></p>
        </section>

        <section className="mt-12">
          <h2 className={H2}>삼성 공채: 2027년 상반기는 발표 전이에요</h2>
          <p className="mt-2 break-keep text-[14.5px] leading-[1.9] text-black/75">확인일 기준으로 2027년 상반기 공고는 없어요. 최근 여섯 번은 아래와 같았어요. 접수는 모두 8일 동안 열렸고, GSAT는 4월이나 10월의 넷째 토요일과 그다음 날에 치러졌어요. 지금까지 그랬다는 뜻이고, 다음에도 그렇다는 약속은 아니에요.</p>
          <Box>
            <thead><tr className="bg-black/[0.04]"><th className={TH}>회차</th><th className={TH}>접수</th><th className={TH}>GSAT</th><th className={TH}>면접</th></tr></thead>
            <tbody>{SAMSUNG.map(([r, a, g, i, u1, u2]) => <tr key={r}><th className={`${TD} whitespace-nowrap text-left font-black`}>{r}</th><td className={TD}><Src href={u1}>{a}</Src></td><td className={TD}><Src href={u2}>{g}</Src></td><td className={TD}>{i}</td></tr>)}</tbody>
          </Box>
          <p className="mt-2 text-[12.5px] text-black/55">날짜를 누르면 삼성전자 뉴스룸의 발표 글로 이어져요.</p>
        </section>

        <AdBand className="pb-14 pt-20" />

        <section>
          <h2 className={H2}>대형 공공기관의 2026년 필기 날짜</h2>
          <p className="mt-2 break-keep text-[14.5px] leading-[1.9] text-black/75">아래 여덟 기관의 2027년 필기 날짜는 아직 찾지 못했어요. 2026년에는 상반기가 3월 말에서 5월 중순, 하반기가 9월 초에서 10월 말에 몰려 있었어요. 다른 기관과 같은 날 겹치기도 해요. 2026년 9월 19일에는 근로복지공단, 한국석유공사, 서울시 통합채용의 필기가 함께 있었어요. 공고가 나오면 날짜부터 견줘 보세요.</p>
          <Box>
            <thead><tr className="bg-black/[0.04]"><th className={TH}>기관</th><th className={TH}>상반기</th><th className={TH}>하반기</th></tr></thead>
            <tbody>{AGENCIES.map(([n, a, ai, b, bi]) => <tr key={n}><th className={`${TD} break-keep text-left font-black`}>{n}</th><td className={`${TD} whitespace-nowrap`}>{ai ? <Src href={alioUrl(ai)}>{a}</Src> : a}</td><td className={`${TD} whitespace-nowrap`}><Src href={alioUrl(bi)}>{b}</Src></td></tr>)}</tbody>
          </Box>
          <p className="mt-2 break-keep text-[12.5px] leading-[1.7] text-black/55">날짜를 누르면 잡알리오의 공고로 이어져요. 날짜는 그 공고에 첨부된 공고문에 적힌 예정일이에요. 모두 지난 날짜이니 시기를 가늠하는 데만 쓰세요. 나중에 바뀌었는지는 확인하지 않았고, 인천국제공항공사는 상반기 공고를 찾지 못했어요.</p>
        </section>

        <section className="mt-12">
          <h2 className={H2}>다른 기업의 2026년 하반기 접수</h2>
          <Box>
            <thead><tr className="bg-black/[0.04]"><th className={TH}>기업</th><th className={TH}>시험</th><th className={TH}>접수</th><th className={TH}>메모</th></tr></thead>
            <tbody>{COMPANIES.map(([n, t, d, memo, u]) => <tr key={n}><th className={`${TD} whitespace-nowrap text-left font-black`}><Src href={u}>{n}</Src></th><td className={`${TD} whitespace-nowrap`}>{t}</td><td className={`${TD} whitespace-nowrap`}>{d}</td><td className={`${TD} min-w-44 break-keep leading-[1.6] text-black/65`}>{memo}</td></tr>)}</tbody>
          </Box>
        </section>

        <AdBand className="pb-10 pt-24" />
        <section className="mt-12">
          <h2 className={`mb-3 ${H2}`}>일정을 놓치지 않으려면</h2>
          <Prose items={[
            '**공공기관은 잡알리오를 먼저 보세요.** [잡알리오](https://job.alio.go.kr)에는 공공기관 채용 공고가 모이고, 첨부된 공고문에 필기 과목과 시간까지 적혀 있어요. 관심 기관은 채용 누리집의 알림도 함께 켜 두세요.',
            '**접수 시작일보다 마감 시각을 적으세요.** 마감은 오전 10시나 오후 3시처럼 자정이 아닌 곳이 많아요. 달력에는 마감 전날을 ‘마감’으로 적어 두면 안전해요.',
            '**필기 과목 이름이 바뀌었는지 확인하세요.** 2026년에 직업기초능력이 직업공통능력으로 바뀌면서, 새 표준으로 내는 기관과 예전 표준을 쓰는 기관이 섞여 있어요. [바뀐 NCS 정리](/job/read/ncs-guide)에서 어느 기관이 무엇을 쓰는지 볼 수 있어요.',
          ]} />
          <Link href={readPath('study-plan')} className="mt-6 inline-flex h-12 items-center rounded-2xl bg-[#14203a] px-5 text-[14.5px] font-black text-white">시험까지 남은 날로 계획 짜기</Link>
        </section>
        <Unofficial className="mt-10 border-t border-black/10 pt-5" />
      </div>
    </main>
  );
}
