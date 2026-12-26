// Sources used by more than one article (read 2026-12-26).
import type { GTReference } from '@/content/game-theory/types';

const r = (title: string, url: string, note?: string): GTReference => ({ title, url, note });
const alio = (name: string, idx: number, note: string) => r(`${name} 채용 공고 (잡알리오)`, `https://job.alio.go.kr/recruitview.do?idx=${idx}`, note);

export const REF = {
  process: r('삼성 채용 안내, 채용 절차', 'https://www.samsungcareers.com/guide/process', '온라인 시행, 예비소집, 소프트웨어 직군의 역량테스트. 풀이 용지와 계산기 언급은 없음'),
  faq: r('삼성 채용 안내, 자주 묻는 질문', 'https://www.samsungcareers.com/guide/faq', '응시 환경, 부정행위 처리'),
  sec: r('삼성전자, 채용 절차 안내', 'https://www.samsung.com/sec/about-us/careers/hiring-process-information/kr/', '직무적성검사의 영역과 대상 직군'),
  newdaily: r('뉴데일리경제, 2022-05-15 GSAT 시행 기사', 'https://biz.newdaily.co.kr/site/data/html/2022/05/15/2022051500030.html', '수리 20문항, 추리 30문항'),
  news2day: r('뉴스투데이, 2020-10-30 온라인 GSAT 기사', 'https://www.news2day.co.kr/article/20201030163225', '30분씩 두 영역'),
  news1: r('뉴스1, 2026-04-26 GSAT 응시자 취재 기사', 'https://m.news.nate.com/view/20260426n09197', '수리 30분, 자료해석과 조건추리'),
  dailian: r('데일리안, 2020년 온라인 GSAT 준비 기사', 'https://www.dailian.co.kr/news/view/893063/', '문제풀이 용지가 든 응시자 꾸러미, 책상 위에 둘 수 있는 물건'),
  desk2020: r('뉴스투데이, 2020-05-28 첫 온라인 GSAT 기사', 'https://news2day.co.kr/article/20200527153515', '응시자 매뉴얼의 허용 물품, 예비소집과 같은 장소에서 응시'),
  linkareer: r('링커리어 커뮤니티, GSAT 유형 정리 글', 'https://community.linkareer.com/employment_data/6498397', '유형별 문항 수, 풀이 용지 직접 인쇄, 감점 이야기. 수험생 자료이며 공식 값이 아님'),
  penalty: r('링커리어 커뮤니티, GSAT 감점 정리 글', 'https://community.linkareer.com/employment_data/6643948', '감점은 공식 규정이 아니라 응시자들의 추정이라고 설명'),
  swtest: r('삼성전자 뉴스룸, 2026년 하반기 GSAT 실시', 'https://news.samsung.com/kr/삼성-2026년-하반기-삼성직무적성검사gsat-실시', '소프트웨어 역량테스트는 수원과 잠실에서 현장 시험'),
  moel: r('고용노동부, 2026-04-28 직업공통능력 개편 보도자료', 'https://www.moel.go.kr/news/enews/report/enewsView.do?news_seq=19314', '10개 영역에서 7개 영역으로'),
  korail: alio('한국철도공사 2026년 하반기', 303642, '문항 수, 시간, 필기 날짜'),
  kepco: alio('한국전력공사 2026년 하반기', 304551, '문항 수, 시간'),
  nhis: alio('국민건강보험공단 2026년 하반기', 305006, '문항 수, 시간, 과락 기준'),
  khnp: alio('한국수력원자력 2026년 제3차', 302968, '문항 수. 시간은 공고에 없음'),
  lh: alio('한국토지주택공사 2026년 하반기', 304958, '문항 수, 시간'),
  iiac: alio('인천국제공항공사 2026년', 304492, '예전 직업기초능력 기준으로 출제한다는 안내'),
  nps: alio('국민연금공단 2026년 하반기', 304656, '문항 수, 시간'),
  comwel: alio('근로복지공단 2026년 2차', 303549, '문항 수. 시간은 공고에 없음'),
  koen: alio('한국남동발전 2027년 신입', 308291, '새 영역 이름, 문항 수, 시간'),
  ewp: alio('한국동서발전 2027년 상반기', 307149, '직업공통능력평가 50문항 60분'),
  knf: alio('한전원자력연료 2026년 하반기', 307733, '직업공통능력평가 70문항'),
  seoul: r('서울시, 2027년 상반기 공공기관 통합채용 예고', 'https://www.seoul.go.kr/news/news_employ.do?nttNo=468016', '개편 전 영역에서 출제, 4지 선다형, 50문항 50분'),
  metro: r('서울교통공사 2026년 하반기 채용 누리집', 'https://seoulmetro.incruit.com/hire/viewhire.asp?projectid=108', 'NCS 40, 직무수행 40문항, 90분'),
  styles: r('링커리어 커뮤니티, 2026-10-12 NCS 공부법 글', 'https://community.linkareer.com/employment_data/6613653', '모듈형, PSAT형, 피듈형의 뜻. 수험 자료이며 공식 정의가 아님'),
  psat: r('인사혁신처, 2027년 국가공무원 시험 일정 보도자료', 'https://www.mpm.go.kr/mpm/comm/newsPress/newsPressRelease/?cntId=4360&mode=view', 'PSAT가 쓰이는 시험'),
  skct: r('SK하이닉스 채용 안내', 'https://talent.skhynix.com/hub/ko/apply/process', 'SKCT의 구성'),
};
