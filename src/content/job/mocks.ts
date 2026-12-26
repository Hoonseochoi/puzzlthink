import { mockOf } from './index';
import type { JobMock } from './types';

export const MOCKS: JobMock[] = [
  {
    id: 'gsat-1', exam: 'gsat', round: 1, title: 'GSAT 무료 모의고사 제1회',
    meta: {
      title: 'GSAT 무료 모의고사 — 50문항 60분, 온라인·PDF 제1회 | 취업띵크',
      description: '가입 없이 푸는 GSAT 무료 모의고사예요. 수리 20문항 30분, 추리 30문항 30분을 온라인으로 풀면 바로 채점하고 약한 유형을 알려 줘요. 문제지, OMR 답안지, 해설 PDF도 무료예요.',
      keywords: ['GSAT 무료 모의고사', 'GSAT 모의고사 무료', 'GSAT 온라인 모의고사', 'GSAT 모의고사 PDF', 'GSAT 모의고사 CBT', '삼성 직무적성검사 모의고사'],
    },
    lead: '가입 없이 바로 푸는 GSAT 무료 모의고사예요. 수리 20문항 30분, 추리 30문항 30분, 모두 50문항 60분이에요.',
    pdf: { file: '/job-pdf/gsat-mock-1.pdf', name: 'GSAT 무료 모의고사 제1회 (취업띵크).pdf', pages: 17, kb: 782, of: '89a0a32d77' },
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
    sections: [
      { name: '수리', minutes: 30, questions: [...mockOf('gsat/math'), ...mockOf('gsat/data')] },
      { name: '추리', minutes: 30, questions: [...mockOf('gsat/syllogism'), ...mockOf('gsat/condition'), ...mockOf('gsat/figure'), ...mockOf('gsat/code'), ...mockOf('gsat/verbal')] },
    ],
  },
  {
    id: 'ncs-1', exam: 'ncs', round: 1, title: 'NCS 무료 모의고사 제1회',
    meta: {
      title: 'NCS 무료 모의고사 — 30문항 30분, 온라인·PDF 제1회 | 취업띵크',
      description: '가입 없이 푸는 NCS 무료 모의고사예요. 의사소통 10, 수리 10, 문제해결 10문항을 30분에 온라인으로 풀면 바로 채점하고 약한 유형을 알려 줘요. 문제지, OMR 답안지, 해설 PDF도 무료예요.',
      keywords: ['NCS 무료 모의고사', 'NCS 모의고사 무료', 'NCS 모의고사 PDF', 'NCS 문제 무료', '직업기초능력평가 모의고사', '공기업 NCS 모의고사'],
    },
    lead: '가입 없이 바로 푸는 NCS 무료 모의고사예요. 의사소통 10, 수리 10, 문제해결 10문항이 한 시험지에 이어지고 모두 30문항 30분이에요.',
    pdf: { file: '/job-pdf/ncs-mock-1.pdf', name: 'NCS 무료 모의고사 제1회 (취업띵크).pdf', pages: 10, kb: 505, of: '8f894faaf9' },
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
    sections: [{ name: '직업기초능력', minutes: 30, questions: [...mockOf('ncs/document'), ...mockOf('ncs/math'), ...mockOf('ncs/data'), ...mockOf('ncs/problem')] }],
  },
];
export const mockById = (id: string) => MOCKS.find((m) => m.id === id);
