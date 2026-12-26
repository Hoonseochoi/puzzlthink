// The exams of 취업띵크. Everything an exam's block on /job and its own page (/job/<id>) show comes from here and from its
// sets in info.ts, so a new exam (SKCT, PSAT …) is an entry in this list, not new code. The look is ours: no company's
// logo, mark or colours.
import { JOB_ARTICLES } from './articles';
import { practiceOf } from './index';
import { setOf, typesOf } from './info';
import { MOCKS } from './mocks';
import { AGENCIES, EVENTS, SAMSUNG, dayKo } from './schedule';
import type { JobExamId } from './types';

export type JobLook = {
  /** The page behind the exam's block, its text, dimmed text, the lit colour and the text on it, cards and lines. */
  bg: string; ink: string; sub: string; hot: string; onHot: string; card: string; cardInk: string; line: string;
  /** The pattern on the background: chalk marks on a blackboard, or the ruled lines and tab of a paper file. */
  ground: 'chalk' | 'file';
  /** The emblem: rows of cells. # filled, . empty, ? the blank to fill in, @ our stone. */
  mark: { shape: 'square' | 'bubble'; rows: string[] };
};
export type JobExam = {
  id: JobExamId;
  name: string;
  full: string;
  /** The rest of the H1 after the name: 'GSAT 문제 유형과 연습문제'. */
  head: string;
  /** What this test is, in one line. */
  what: string;
  about: string[];
  facts: [string, string][];
  factNote: string;
  look: JobLook;
  /** Areas in page order; the sets of each come from info.ts (`area`). */
  areas: { name: string; note: string }[];
  mocks: string[];
  /** Article slugs, the most useful first. */
  reads: string[];
  dates: { note: string; rows: { when: string; what: string; from?: string; to?: string; url?: string }[] };
  meta: { title: string; description: string; keywords: string[] };
};

const samsung = SAMSUNG.slice(-2).reverse();

export const EXAMS: JobExam[] = [
  {
    id: 'gsat', name: 'GSAT', full: '삼성직무적성검사', head: '문제 유형과 연습문제',
    what: 'GSAT는 삼성 공채에서 서류 다음에 보는 온라인 시험이에요. 문제 유형은 수리와 추리 두 영역으로 나뉘어요.',
    about: ['한 문제에 1분 남짓이라, 모르는 유형을 만나면 읽다가 시간이 끝나요. 유형마다 푸는 순서를 먼저 익히고, 익숙해지면 모의고사로 60분을 재 보세요.'],
    facts: [['영역', '수리 · 추리'], ['문항', '50문항'], ['시간', '60분'], ['방식', '집에서 온라인']],
    factNote: '영역과 온라인 시행은 삼성 채용 안내, 문항 수와 시간은 응시자를 취재한 기사 기준이에요.',
    look: { bg: '#17306f', ink: '#f2f6ff', sub: 'rgba(242,246,255,.76)', hot: '#ffd45e', onHot: '#14203a', card: '#f8faff', cardInk: '#14203a', line: 'rgba(242,246,255,.24)', ground: 'chalk', mark: { shape: 'square', rows: ['#.#', '.@.', '#.?'] } },
    areas: [
      { name: '추리', note: '조건을 맞추고 규칙을 찾는 영역. 문항이 더 많아요.' },
      { name: '수리', note: '계산기 없이 표와 식을 다루는 영역이에요.' },
    ],
    mocks: ['gsat-1'],
    reads: ['gsat-guide', 'gsat-reasoning', 'condition-drawing', 'gsat-math'],
    dates: {
      note: '2027년 상반기 일정은 아직 발표되지 않았어요. 아래는 지난 두 번의 일정이에요.',
      rows: samsung.map(([round, apply, test, , , url]) => ({ when: test, what: `${round} GSAT (지원서 접수 ${apply})`, url })),
    },
    meta: {
      title: 'GSAT 문제 유형별 연습문제 — 추리·수리 무료 풀이 | 취업띵크',
      description: `GSAT 문제 유형을 조건추리, 명제, 도형추리, 도식추리, 자료해석, 응용수리로 나눠 연습문제 ${typesOf('gsat').reduce((n, t) => n + practiceOf(setOf(t)).length, 0)}개와 해설을 무료로 풀어요. 50문항 60분 모의고사도 있고, 인쇄용 PDF는 로그인 후 무료예요.`,
      keywords: ['GSAT 문제 유형', 'GSAT 연습문제', 'GSAT 유형별 문제', 'GSAT 추리 문제', 'GSAT 수리 문제', '삼성직무적성검사 문제'],
    },
  },
  {
    id: 'ncs', name: 'NCS', full: '직업기초능력평가', head: '연습문제와 직업기초능력 유형',
    what: 'NCS는 공공기관 필기시험에서 보는 직업기초능력평가예요. 의사소통, 수리, 문제해결을 업무 장면으로 물어요.',
    about: ['문항 수와 시간, 보는 영역이 기관마다 달라요. 거의 모든 기관이 보는 세 영역을 먼저 끝내고, 지원할 기관의 공고에서 나머지를 확인하세요.'],
    facts: [['중심 영역', '의사소통 · 수리 · 문제해결'], ['문항과 시간', '기관마다 달라요'], ['속도', '1문항에 1분인 곳이 많아요'], ['예', '한국철도공사 NCS 30문항']],
    factNote: '2026년에 나온 기관별 채용 공고를 견줘 정리했어요. 지원하는 기관의 공고가 언제나 우선이에요.',
    look: { bg: '#b9dcf0', ink: '#0d2940', sub: 'rgba(13,41,64,.78)', hot: '#0a5486', onHot: '#ffffff', card: '#fbfdff', cardInk: '#0d2940', line: 'rgba(13,41,64,.2)', ground: 'file', mark: { shape: 'bubble', rows: ['.#..', '..@.', '#...'] } },
    areas: [
      { name: '의사소통', note: '문서를 바르게 읽고 쓰는 영역이에요.' },
      { name: '수리', note: '업무에 나오는 계산과 작은 표를 다뤄요.' },
      { name: '문제해결', note: '규정과 표로 결정을 내리는 영역이에요.' },
    ],
    mocks: ['ncs-1'],
    reads: ['ncs-guide', 'ncs-shapes', 'ncs-styles', 'ncs-areas'],
    dates: {
      note: '발표된 날짜만 적었어요. 큰 기관의 2027년 필기 날짜는 아직 나오지 않은 곳이 많아요.',
      rows: [
        ...EVENTS.filter((e) => e.kind === '공공기관').map((e) => ({ when: dayKo(e.from), what: e.what, from: e.from, to: e.to, url: e.url })),
        ...AGENCIES.slice(0, 2).map(([who, a, b]) => ({ when: '2026년 기준', what: `${who} 필기 ${a}, ${b}` })),
      ],
    },
    meta: {
      title: 'NCS 연습문제 — 직업기초능력 문제 무료 풀이와 해설 | 취업띵크',
      description: `NCS 연습문제를 의사소통, 수리, 문제해결로 나눠 직업기초능력 문제 ${typesOf('ncs').reduce((n, t) => n + practiceOf(setOf(t)).length, 0)}개와 해설을 무료로 풀어요. 30문항 30분 모의고사도 있고, 인쇄용 PDF는 로그인 후 무료예요.`,
      keywords: ['NCS 연습문제', '직업기초능력 문제', 'NCS 문제 무료', 'NCS 문제 예시', '직업기초능력평가', '공기업 NCS 문제'],
    },
  },
];
export const examById = (id: string) => EXAMS.find((e) => e.id === id);
export const examMocks = (e: JobExam) => e.mocks.map((id) => MOCKS.find((m) => m.id === id)!);
export const examReads = (e: JobExam) => e.reads.map((slug) => JOB_ARTICLES.find((a) => a.slug === slug)!);
/** Names of an exam's sets by format, for the mock's report. */
export const typeNames = (exam: JobExamId) => Object.fromEntries(typesOf(exam).map((t) => [t.id, t.name]));
/** What a set asks of the reader: how many, how fast, how hard. */
export const paceOf = (exam: JobExamId, type: string) => {
  const qs = practiceOf(`${exam}/${type}` as Parameters<typeof practiceOf>[0]);
  return { n: qs.length, sec: Math.round(qs.reduce((s, q) => s + q.sec, 0) / Math.max(1, qs.length)), level: [1, 2, 3].map((l) => qs.filter((q) => q.level === l).length) };
};
