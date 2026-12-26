// 자주 묻는 질문 of the 취업띵크 pages. The same text is shown on the page (components/job/Faq.tsx) and given to search engines
// as FAQPage, so answers are plain text: one direct sentence first, then the detail. `src` is the source of a fact about
// the real exam, read on CHECKED (schedule.ts).
import { ALL_QUESTIONS } from './index';
import { REF } from './articles/refs';
import { MOCKS } from './mocks';
import { SAMSUNG } from './schedule';
import type { JobMock } from './types';

export type JobFaq = { q: string; a: string; src?: { title: string; url?: string }[]; more?: { name: string; href: string } };

const [last] = SAMSUNG.slice(-1), [spring] = SAMSUNG.slice(-2);
const pdf = (id: string) => { const p = MOCKS.find((m) => m.id === id)!.pdf; return `${p.pages}쪽`; };

export const HUB_FAQ: JobFaq[] = [
  { q: '취업띵크는 무료인가요, 가입해야 하나요?', a: `무료이고 가입하지 않아도 돼요. GSAT와 NCS 문제 ${ALL_QUESTIONS.length}개, 해설, 화면에서 푸는 모의고사를 모두 그냥 쓸 수 있어요. 로그인은 모의고사를 인쇄하거나 PDF로 받을 때, 랭킹에 이름을 올릴 때만 필요하고 그것도 무료예요.` },
  { q: '취업띵크 문제는 기출문제인가요?', a: '아니요, 기출 유형을 본뜬 창작 문제예요. 실제 시험이나 시중 교재의 문제를 옮겨 오지 않았고, 표와 그래프의 수치도 문제를 위해 새로 만들었어요. 모든 문제에 정답과 해설이 있어요.' },
  { q: 'GSAT와 NCS는 무엇이 다른가요?', a: 'GSAT는 삼성 공채에서 보는 온라인 시험이고, NCS는 공공기관 필기시험에서 보는 직업기초능력평가예요. GSAT는 수리와 추리를 보고, NCS는 의사소통·수리·문제해결을 업무 장면으로 물어요. 자료해석과 응용수리는 두 시험에 모두 나와요.', src: [REF.sec, REF.moel], more: { name: 'GSAT와 NCS 차이 자세히 보기', href: '/job/read/gsat-vs-ncs' } },
  { q: '인적성검사 공부는 무엇부터 시작하면 되나요?', a: '모의고사 한 회를 먼저 풀고, 틀리거나 오래 걸린 유형부터 연습하면 돼요. 취업띵크 모의고사는 끝나면 유형마다 맞은 수와 쓴 시간을 보여 줘서 순서를 정하기 쉬워요.', more: { name: '2주 계획과 4주 계획', href: '/job/read/study-plan' } },
];

export const EXAM_FAQ: Record<string, JobFaq[]> = {
  gsat: [
    { q: 'GSAT는 몇 문항 몇 분인가요?', a: 'GSAT는 수리 20문항 30분, 추리 30문항 30분으로 모두 50문항 60분으로 알려져 있어요. 문항 수는 2022년, 시간은 2020년 언론 기사 기준이고, 삼성의 공개 채용 안내에는 문항 수와 시간이 적혀 있지 않아요.', src: [REF.newdaily, REF.news2day, REF.process] },
    { q: 'GSAT 문제 유형에는 무엇이 있나요?', a: 'GSAT 문제 유형은 수리의 응용수리와 자료해석, 추리의 명제·조건추리·도형추리·도식추리·단어유추·논리추론으로 나뉘어요. 영역이 수리와 추리라는 것은 삼성전자 안내이고, 세부 유형은 수험생 자료를 따른 구분이에요.', src: [REF.sec, REF.linkareer] },
    { q: 'GSAT에서 계산기를 쓸 수 있나요?', a: '쓸 수 없다고 생각하고 준비하세요. 2020년 응시자 안내를 전한 기사의 허용 물품은 컴퓨터, 필기구, 풀이 용지, 휴대전화 거치대이고 계산기는 없어요. 다만 계산기를 금지한다는 삼성의 공개 문장은 찾지 못했어요.', src: [REF.desk2020], more: { name: 'GSAT 준비물과 당일 체크리스트', href: '/job/read/test-day' } },
    { q: 'GSAT는 틀리면 감점되나요?', a: '확인되지 않았어요. 응시자 사이에는 감점된다는 이야기가 있지만, 삼성이 지금의 온라인 GSAT에 감점이 있다고 밝힌 자료는 찾지 못했어요. 응시 안내문을 읽고 정하는 것이 가장 안전해요.', src: [REF.penalty] },
    { q: '2027년 상반기 GSAT는 언제인가요?', a: `2026년 12월 26일 기준으로 아직 발표되지 않았어요. 참고로 ${spring[0]} GSAT는 ${spring[2].replace('/', '월 ').replace('~', '일과 ')}일, ${last[0]} GSAT는 ${last[2].replace('/', '월 ').replace('~', '일과 ')}일에 치러졌어요.`, src: [{ title: '삼성전자 뉴스룸, 2026년 상반기 GSAT 실시', url: spring[5] }, REF.swtest], more: { name: '채용 일정 모두 보기', href: '/job/schedule' } },
  ],
  ncs: [
    { q: 'NCS는 몇 문항 몇 분인가요?', a: '기관마다 달라요. 2026년 공고 기준으로 한국철도공사는 NCS 30문항에 전공과 철도법령을 더해 70분, 국민건강보험공단은 NCS 60문항 60분, 한국토지주택공사 5급은 NCS 40문항 60분이에요.', src: [REF.korail, REF.nhis, REF.lh], more: { name: '기관별 문항 수와 시간 비교', href: '/job/read/ncs-shapes' } },
    { q: 'NCS 모듈형과 PSAT형은 무엇이 다른가요?', a: '모듈형은 NCS 이론과 개념을 묻고, PSAT형은 자료를 읽고 추리하게 하는 문제예요. 둘이 섞인 것을 피듈형이라고 불러요. 수험생과 수험 자료에서 쓰는 말이고, 공식 정의는 찾지 못했어요.', src: [REF.styles], more: { name: '예시 문제로 보는 세 유형의 차이', href: '/job/read/ncs-styles' } },
    { q: 'NCS 영역은 몇 개인가요?', a: '2026년 4월 28일 고용노동부 개편으로 10개 영역에서 7개 영역으로 줄었고, 이름도 직업기초능력에서 직업공통능력으로 바뀌었어요. 채용 시험에서는 새 기준과 예전 기준을 쓰는 기관이 섞여 있어서, 지원할 기관의 공고를 봐야 해요.', src: [REF.moel], more: { name: 'NCS 직업공통능력 개편 정리', href: '/job/read/ncs-guide' } },
    { q: 'NCS에 과락이 있나요?', a: '과락을 두는 기관이 많아요. 국민건강보험공단의 2026년 하반기 공고는 과목마다 40% 이상, 전체 60% 이상을 요구해요. 기준은 기관마다 다르니 공고에서 확인하세요.', src: [REF.nhis] },
  ],
};

/** 제1회 answers what people ask about the exam's mock at all; the later rounds only what differs. */
const FIRST: Record<string, JobFaq[]> = {
  gsat: [
    { q: 'GSAT 모의고사가 정말 무료인가요?', a: '네, 가입도 결제도 없이 화면에서 50문항을 풀고 해설까지 볼 수 있어요. 인쇄와 PDF 내려받기도 무료이고, 로그인 후 이용할 수 있어요. 로그인하고 처음 응시하면 점수가 랭킹에 올라가요.' },
    { q: 'GSAT 모의고사를 PDF로 내려받을 수 있나요?', a: `네, 로그인 후 무료로 받을 수 있어요. ‘PDF 내려받기’를 누르면 문제지, OMR 답안지, 정답과 해설이 한 파일(A4 ${pdf('gsat-1')})로 저장돼요. 필요한 부분만 뽑고 싶으면 ‘A4로 인쇄하기’에서 고를 수 있어요.` },
    { q: '실제 GSAT와 문항 수와 시간이 같나요?', a: '알려진 구성에 맞췄어요. 수리 20문항 30분, 추리 30문항 30분은 언론 기사 기준이고, 삼성의 공개 안내에는 숫자가 없어요. 문제는 기출 유형을 본뜬 창작 문제예요.', src: [REF.newdaily, REF.news2day] },
    { q: '휴대폰으로도 풀 수 있나요?', a: '네, 휴대폰에서도 풀 수 있고 화면의 메모지에 계산할 수 있어요. 실제 GSAT는 컴퓨터로 보니, 실전처럼 재 보려면 PC와 종이를 권해요.', src: [REF.process] },
  ],
  ncs: [
    { q: 'NCS 모의고사를 인쇄해서 풀 수 있나요?', a: `네, 로그인 후 무료로 인쇄할 수 있어요. 문제지와 OMR 답안지, 정답과 해설이 PDF 한 파일(A4 ${pdf('ncs-1')})이고, 화면에서 푸는 것은 로그인 없이도 돼요.` },
    { q: '어느 기관의 NCS에 맞춘 모의고사인가요?', a: '한국철도공사 2026년 공고의 NCS 30문항에 맞췄고, 특정 기관의 문제를 옮긴 것은 아니에요. 의사소통, 수리, 문제해결만 담아서 이 세 영역을 보는 기관이라면 두루 연습할 수 있어요.', src: [REF.korail] },
    { q: '왜 30문항에 30분인가요?', a: '1문항에 1분인 기관이 많기 때문이에요. 2026년 공고에서 국민건강보험공단은 NCS 60문항 60분, 국민연금공단 6급은 60문항 60분이에요.', src: [REF.nhis, REF.nps] },
    { q: '모듈형인가요, PSAT형인가요?', a: '자료를 읽고 푸는 PSAT형에 가까워요. 이론을 외워야만 풀 수 있는 문제는 넣지 않았어요.', more: { name: '모듈형, PSAT형, 피듈형의 차이', href: '/job/read/ncs-styles' } },
  ],
};

export function mockFaq(m: JobMock): JobFaq[] {
  if (m.round === 1) return FIRST[m.exam];
  const name = m.exam.toUpperCase(), of = MOCKS.filter((x) => x.exam === m.exam).length;
  return [
    { q: `${name} 모의고사 ${m.round}회는 다른 회차와 문제가 겹치나요?`, a: `아니요, ${of}개 회차의 문제가 모두 달라요. 유형별 연습문제와도 겹치지 않아요. 유형마다 문항 수와 난이도의 비율은 같게 맞췄어요. 난이도는 취업띵크가 정한 것이라, 회차끼리 견준 점수는 참고로만 봐 주세요.` },
    { q: `${m.round}회부터 풀어도 되나요?`, a: '네, 순서는 상관없어요. 다만 회차마다 처음 응시한 기록이 랭킹에 올라가니, 시간을 낼 수 있을 때 시작하는 게 좋아요.' },
    { q: `${name} 모의고사 ${m.round}회도 PDF가 있나요?`, a: `네, 로그인 후 무료로 받을 수 있어요. 문제지, OMR 답안지, 정답과 해설이 한 파일(A4 ${pdf(m.id)})이에요.` },
  ];
}
