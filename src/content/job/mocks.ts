import { PAPERS } from './papers';
import type { JobExamId, JobMock, MockCard } from './types';

const FIRST: JobMock[] = [
  {
    id: 'gsat-1', exam: 'gsat', round: 1, title: 'GSAT 무료 모의고사 제1회',
    meta: {
      title: 'GSAT 무료 모의고사 — 50문항 60분, 온라인·PDF 제1회 | 취업띵크',
      description: '가입 없이 푸는 GSAT 무료 모의고사예요. 수리 20문항 30분, 추리 30문항 30분을 온라인으로 풀면 바로 채점하고 약한 유형을 알려 줘요. 인쇄용 문제지와 해설 PDF는 로그인 후 무료로 받아요.',
      keywords: ['GSAT 무료 모의고사', 'GSAT 모의고사 무료', 'GSAT 온라인 모의고사', 'GSAT 모의고사 PDF', 'GSAT 모의고사 CBT', '삼성 직무적성검사 모의고사'],
    },
    lead: '가입 없이 바로 푸는 GSAT 무료 모의고사예요. 수리 20문항 30분, 추리 30문항 30분, 모두 50문항 60분이에요.',
    pdf: { file: 'gsat-mock-1.pdf', name: 'GSAT 무료 모의고사 제1회 (취업띵크).pdf', pages: 17, kb: 811, of: '89a0a32d77' },
    samples: ['data-02', 'cond-01', 'fig-01'],
    shape: [
      '삼성은 직무적성검사가 수리력과 추리력으로 이루어진다고 안내하지만, 문항 수와 시간은 공개 페이지에 적어 두지 않아요. 이 모의고사의 **수리 20문항, 추리 30문항, 모두 60분**은 시험을 치른 사람을 취재한 기사들이 전하는 모양을 따랐어요.',
      '영역 안의 유형 구성(응용수리 2·자료해석 18, 명제 3·조건추리 11·도형추리 3·도식추리 4·단어 유추 2·논리추론 7)은 수험생 커뮤니티에 정리된 최근 구성을 참고했어요. 회사가 확인한 값이 아니고, 시험 때마다 달라질 수 있어요.',
      '50문항은 모두 취업띵크가 새로 만들었어요. 자료해석의 표와 그래프는 문제를 위해 지어낸 값이에요.',
    ],
    refs: [
      { title: '삼성 채용 안내 — 채용 절차와 직무적성검사', url: 'https://www.samsungcareers.com/guide/process', note: '온라인 시행, 예비소집' },
      { title: '뉴데일리경제, 2022-05-15 GSAT 시행 기사', url: 'https://biz.newdaily.co.kr/site/data/html/2022/05/15/2022051500030.html', note: '수리 20문항, 추리 30문항' },
      { title: '뉴스투데이, 2020-10-30 온라인 GSAT 기사', url: 'https://www.news2day.co.kr/article/20201030163225', note: '영역마다 30분' },
      { title: '링커리어 커뮤니티, GSAT 유형 정리 글', url: 'https://community.linkareer.com/employment_data/6498397', note: '유형별 문항 수. 수험생 자료이며 공식 값이 아님' },
    ],
    sections: PAPERS['gsat-1'],
  },
  {
    id: 'ncs-1', exam: 'ncs', round: 1, title: 'NCS 무료 모의고사 제1회',
    meta: {
      title: 'NCS 무료 모의고사 — 30문항 30분, 온라인·PDF 제1회 | 취업띵크',
      description: '가입 없이 푸는 NCS 무료 모의고사예요. 의사소통 10, 수리 10, 문제해결 10문항을 30분에 온라인으로 풀면 바로 채점하고 약한 유형을 알려 줘요. 인쇄용 문제지와 해설 PDF는 로그인 후 무료로 받아요.',
      keywords: ['NCS 무료 모의고사', 'NCS 모의고사 무료', 'NCS 모의고사 PDF', 'NCS 문제 무료', '직업기초능력평가 모의고사', '공기업 NCS 모의고사'],
    },
    lead: '가입 없이 바로 푸는 NCS 무료 모의고사예요. 의사소통 10, 수리 10, 문제해결 10문항이 한 시험지에 이어지고 모두 30문항 30분이에요.',
    pdf: { file: 'ncs-mock-1.pdf', name: 'NCS 무료 모의고사 제1회 (취업띵크).pdf', pages: 10, kb: 541, of: '8f894faaf9' },
    samples: ['nv-01', 'np-01', 'np-03'],
    shape: [
      'NCS 필기는 기관마다 문항 수와 시간이 달라서 ‘표준 모양’이 없어요. 이 모의고사는 한국철도공사가 2026년 공고에서 밝힌 **NCS 30문항**을 본떴어요. 실제 시험은 여기에 전공 30문항과 철도법령 10문항을 더해 모두 70분이에요.',
      '30분은 1문항에 1분이라는 뜻이에요. 국민건강보험공단(60문항 60분), 국민연금공단 6급(60문항 60분), 서울시 공공기관 통합채용(50문항 50분)의 2026년 공고가 모두 이 속도예요.',
      '거의 모든 기관이 보는 의사소통·수리·문제해결만 담았어요. 지원할 기관이 자원관리나 정보·기술 영역을 본다면 공고를 보고 따로 준비해야 해요. 30문항은 모두 취업띵크가 새로 만들었어요.',
    ],
    refs: [
      { title: '한국철도공사 2026년 채용 공고 (잡알리오)', url: 'https://job.alio.go.kr/recruitview.do?idx=303642', note: 'NCS 30, 전공 30, 철도법령 10, 70분' },
      { title: '국민건강보험공단 2026년 채용 공고 (잡알리오)', url: 'https://job.alio.go.kr/recruitview.do?idx=305006', note: 'NCS 60문항 60분' },
      { title: '국민연금공단 2026년 채용 공고 (잡알리오)', url: 'https://job.alio.go.kr/recruitview.do?idx=304656', note: '6급 NCS 60문항 60분' },
    ],
    sections: PAPERS['ncs-1'],
  },
];
/** What only this round has. `topics` is what its questions are about, `samples` come from the practice sets. */
type Later = { round: number; topics: string; samples: string[]; pdf: { pages: number; kb: number; of: string } };
const LATER: Record<JobExamId, Later[]> = {
  gsat: [
    { round: 2, topics: '자료해석은 태양광 발전량과 웨이퍼 수율, 데이터 센터 용량을, 논리추론은 플래시 메모리와 선인장의 기공, 터치 화면을 다뤄요.', samples: ['syl-13', 'cond-12', 'data-12'], pdf: { pages: 19, kb: 889, of: '0d61cf41d0' } },
    { round: 3, topics: '자료해석은 공항 이용객과 공유 자전거, 화물차 연료를, 논리추론은 해시 함수와 지진파, 인덕션을 다뤄요.', samples: ['code-11', 'math-12', 'verb-14'], pdf: { pages: 20, kb: 862, of: '855780c424' } },
    { round: 4, topics: '자료해석은 진료 대기 시간과 전기차 충전소, 섬 관광객을, 논리추론은 감광액과 철근 콘크리트, 하프시코드를 다뤄요.', samples: ['fig-13', 'cond-14', 'data-14'], pdf: { pages: 19, kb: 882, of: '926c8ab93b' } },
    { round: 5, topics: '자료해석은 호텔 객실과 앱 이용 시간, 누적 강수량을, 논리추론은 양자점과 파일 압축, 박쥐의 메아리를 다뤄요.', samples: ['verb-12', 'data-16', 'fig-17'], pdf: { pages: 19, kb: 875, of: '35428ac9e4' } },
  ],
  ncs: [
    { round: 2, topics: '의사소통은 공용 차량 규정과 압력솥, 장난감 나눔터를, 문제해결은 운송 번호와 행사장 취소 수수료를 다뤄요.', samples: ['nv-11', 'nd-07', 'np-11'], pdf: { pages: 12, kb: 572, of: '16e58c3009' } },
    { round: 3, topics: '의사소통은 방문증 규정과 온돌, 지하철 노선도를, 문제해결은 통근비 지원과 카메라 대여 요금을 다뤄요.', samples: ['nv-13', 'nc-14', 'np-13'], pdf: { pages: 12, kb: 542, of: 'b6226f9748' } },
    { round: 4, topics: '의사소통은 휴양림 안내문과 결로, 여행 가방의 바퀴를, 문제해결은 결재 단계와 공항 가는 길을 다뤄요.', samples: ['nv-12', 'nd-09', 'np-12'], pdf: { pages: 11, kb: 550, of: '6bade942c9' } },
    { round: 5, topics: '의사소통은 동호회 지원 규정과 염화칼슘, 우표를, 문제해결은 휴가 규정과 차량 공유 요금을 다뤄요.', samples: ['nv-15', 'nc-16', 'np-15'], pdf: { pages: 12, kb: 581, of: '6616f010e5' } },
  ],
};
/** Rounds 2 and on: the same shape as round 1, whose page holds the reasons for it. */
const later = (first: JobMock, { round, topics, samples, pdf }: Later): JobMock => {
  const id = `${first.exam}-${round}`, name = first.exam.toUpperCase(), gsat = first.exam === 'gsat', title = `${name} 무료 모의고사 제${round}회`;
  const size = gsat ? '수리 20문항 30분, 추리 30문항 30분' : '의사소통 10, 수리 10, 문제해결 10문항을 30분';
  return {
    id, exam: first.exam, round, title, topics, samples, refs: first.refs, sections: PAPERS[id],
    meta: {
      title: `${name} 모의고사 ${round}회 — ${gsat ? '수리 20·추리 30문항' : '30문항 30분'} 무료 풀이와 해설 | 취업띵크`,
      description: `${name} 무료 모의고사 제${round}회예요. ${size}${gsat ? '을' : '에'} 가입 없이 온라인으로 풀고 바로 채점해요. ${topics} 문제지와 해설 PDF는 로그인 후 무료예요.`,
      keywords: [`${name} 모의고사 ${round}회`, `${name} 무료 모의고사`, `${name} 온라인 모의고사`, `${name} 모의고사 PDF`],
    },
    lead: gsat ? `${size}, 모두 50문항 60분이에요. 다른 회차와 겹치는 문제는 없어요.` : '의사소통 10, 수리 10, 문제해결 10문항이 한 시험지에 이어지고 모두 30문항 30분이에요. 다른 회차와 겹치는 문제는 없어요.',
    pdf: { file: `${first.exam}-mock-${round}.pdf`, name: `${title} (취업띵크).pdf`, ...pdf },
    shape: gsat ? [
      '제1회와 같은 모양이에요. 유형별 문항 수(응용수리 2·자료해석 18, 명제 3·조건추리 11·도형추리 3·도식추리 4·단어 유추 2·논리추론 7)와 난이도의 비율을 회차마다 똑같이 맞췄어요. 난이도는 취업띵크가 정한 것이라, 회차끼리 견준 점수는 참고로만 봐 주세요.',
      '문항 수와 시간은 회사가 공개한 값이 아니라 언론 기사와 수험생 자료가 전하는 구성이에요. 근거는 [제1회 안내](/job/mock/gsat-1)에 자세히 적었어요. 50문항은 모두 취업띵크가 새로 만든 창작 문제이고, 표와 그래프의 수치는 지어낸 값이에요.',
    ] : [
      '제1회와 같은 모양이에요. 한국철도공사 2026년 공고의 NCS 30문항을 본떴고, 1문항에 1분꼴이에요. 회차마다 난이도의 비율도 똑같이 맞췄어요. 난이도는 취업띵크가 정한 것이라, 회차끼리 견준 점수는 참고로만 봐 주세요.',
      '기관마다 문항 수와 시간, 보는 영역이 달라요. 근거로 삼은 공고는 [제1회 안내](/job/mock/ncs-1)와 아래 자료에 있어요. 30문항은 모두 취업띵크가 새로 만든 창작 문제예요.',
    ],
  };
};
export const MOCKS: JobMock[] = FIRST.flatMap((m) => [m, ...LATER[m.exam].map((x) => later(m, x))]);
export const mockCard = (m: JobMock): MockCard => ({
  id: m.id, exam: m.exam, round: m.round, title: m.title, pdf: m.pdf,
  n: m.sections.reduce((k, s) => k + s.questions.length, 0), minutes: m.sections.reduce((k, s) => k + s.minutes, 0), sections: m.sections.map((s) => `${s.name} ${s.questions.length}`),
});
export const mockById = (id: string) => MOCKS.find((m) => m.id === id);
