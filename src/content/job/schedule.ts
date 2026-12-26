// 취업띵크 일정: dates published by a company, an agency or a notice (or, where the memo says so, reported by a newspaper), each with its source. Read again on CHECKED;
// nothing here is a forecast. Unannounced dates stay unannounced.
export const CHECKED = '2026-12-26';

/** `also`: a second page, for what the first one does not show (the separate 공채 application of a PSAT round). */
export type JobEvent = { from: string; to?: string; what: string; who: string; kind: '공공기관' | '공무원' | '행사'; note?: string; url: string; src: string; also?: { url: string; src: string } };

// The card news carries every date (PSAT and 9급 applications, 7급 2차); the press release carries the substitute-score rule.
const CARD = { url: 'https://www.korea.kr/multi/visualNewsView.do?newsId=148975475', src: '정책브리핑 카드뉴스' };
const MPM = { url: 'https://www.mpm.go.kr/mpm/comm/newsPress/newsPressRelease/?cntId=4360&mode=view', src: '인사혁신처 보도자료' };
export const alioUrl = (idx: number) => `https://job.alio.go.kr/recruitview.do?idx=${idx}`;
const alio = (idx: number) => ({ url: alioUrl(idx), src: '잡알리오 공고' });
export const EVENTS: JobEvent[] = [
  { from: '2026-12-29', to: '2027-01-06', what: '한국남동발전 신입 채용 접수', who: '한국남동발전', kind: '공공기관', note: '마감은 1월 6일 오전 10시예요. 사무 직군의 필기 과목은 새 표준인 직업공통능력 이름을 따라요.', ...alio(308291) },
  { from: '2027-01-16', what: '한전원자력연료 필기시험', who: '한전원자력연료', kind: '공공기관', note: '접수는 끝났어요.', ...alio(307733) },
  { from: '2027-01-18', to: '2027-01-22', what: 'PSAT 심화 원서 접수', who: '인사혁신처', kind: '공무원', note: '5급 공채 1차를 대신하는 시험이에요. 5급 공채 원서는 3월 4일~8일에 따로 내야 하고, 영어·한국사 대체 성적은 그 마감일까지 발표된 것만 인정돼요.', ...CARD, also: MPM },
  { from: '2027-01-19', to: '2027-01-21', what: '2027 공공기관 채용정보박람회', who: '재정경제부', kind: '행사', note: '서울 양재 aT센터, 10시~18시. 마지막 날은 17시까지예요.', url: 'https://www.publicjob.kr/expo/expo_01', src: '박람회 누리집' },
  { from: '2027-01-25', to: '2027-01-29', what: '국가직 9급 공채 원서 접수', who: '인사혁신처', kind: '공무원', ...CARD },
  { from: '2027-02-13', what: '한국남동발전 신입 필기시험', who: '한국남동발전', kind: '공공기관', note: '사무 50문항 60분, 기술 55문항 60분.', ...alio(308291) },
  { from: '2027-02-27', what: 'PSAT 심화 시험', who: '인사혁신처', kind: '공무원', ...CARD },
  { from: '2027-03-27', what: '국가직 9급 공채 필기시험', who: '인사혁신처', kind: '공무원', ...CARD },
  { from: '2027-05-17', to: '2027-05-21', what: 'PSAT 기본 원서 접수', who: '인사혁신처', kind: '공무원', note: '7급 공채 1차를 대신하는 시험이에요. 7급 공채 원서는 7월 12일~16일에 따로 내야 하고, 영어·한국사 대체 성적은 그 마감일까지 발표된 것만 인정돼요.', ...CARD, also: MPM },
  { from: '2027-07-10', what: 'PSAT 기본 시험', who: '인사혁신처', kind: '공무원', ...CARD },
  { from: '2027-10-02', what: '국가직 7급 공채 2차 필기시험', who: '인사혁신처', kind: '공무원', ...CARD },
];

const room = (path: string) => `https://news.samsung.com/kr/${path}`;
/** 삼성 공채, the last six rounds: [회차, 접수, GSAT, 면접, 접수 글, 시험 글]. */
export const SAMSUNG: [string, string, string, string, string, string][] = [
  ['2024 상반기', '3/11~3/18', '4/27~28', '5월', room('삼성-2024년-상반기-공채-실시'), room('삼성-2024년-상반기-삼성직무적성검사gsat실시')],
  ['2024 하반기', '9/4~9/11', '10/26~27', '11월', room('삼성-2024년-하반기-신입사원-공채-실시'), room('삼성-2024년-하반기-삼성직무적성검사gsat-실시')],
  ['2025 상반기', '3/10~3/17', '4/26~27', '5월', room('삼성-2025년-상반기-공채-실시'), room('삼성-2025년-상반기-삼성직무적성검사gsat실시')],
  ['2025 하반기', '8/27~9/3', '10/25~26', '11월', room('삼성-2025년-하반기-공채-실시'), room('삼성-2025년-하반기-삼성직무적성검사gsat-실시')],
  ['2026 상반기', '3/10~3/17', '4/25~26', '5월', room('삼성-2026년-상반기-공채-실시'), room('삼성-2026년-상반기-삼성직무적성검사gsat실시')],
  ['2026 하반기', '9/8~9/15', '10/24~25', '11월', room('삼성-2026년-하반기-공채-실시'), room('삼성-2026년-하반기-삼성직무적성검사gsat-실시')],
];

/** 2026 written tests of large agencies: [기관, 상반기, its notice, 하반기, its notice]. Each date was read in the notice attached to
 *  that 잡알리오 page. '-' where no notice was found. */
export const AGENCIES: [string, string, number, string, number][] = [
  ['한국철도공사', '3/28(토)', 297210, '9/12(토)', 303642],
  ['국민건강보험공단', '4/4(토)', 297077, '10/24(토)', 305006],
  ['한국전력공사', '4/11(토)', 297941, '10/17(토)', 304551],
  ['한국수력원자력', '4/18(토)', 305493, '9/5(토)', 302968],
  ['국민연금공단', '5/2(토)', 297933, '10/31(토)', 304656],
  ['근로복지공단', '5/9(토)', 298455, '9/19(토)', 303549],
  ['한국토지주택공사', '5/17(일)', 299031, '10/25(일)', 304958],
  ['인천국제공항공사', '-', 0, '10/4(일)', 304492],
];

/** Other companies in the second half of 2026: [이름, 시험, 접수, 메모, 주소]. */
export const COMPANIES: [string, string, string, string, string][] = [
  ['SK하이닉스', 'SKCT', '8/20~26', '접수 날짜는 신문 기사 기준이에요.', 'https://www.khan.co.kr/article/202607300836001'],
  ['포스코그룹', 'PAT', '9/1~16', '마감은 9/16 오후 3시였어요. 인적성검사(PAT)를 보는지는 계열사 공고에서 확인하세요.', 'https://newsroom.posco.com/kr/포스코그룹-트리플-코어-위한-미래-인재-확보-나선다/'],
  ['롯데캐피탈', 'L-TAB', '9/1~21', '롯데는 계열사마다 날짜가 달라요. 이 공고의 시험은 10/19~24 사이였어요.', 'https://recruit.lotte.co.kr/apply/announcement/detail/21932192'],
  ['CJ그룹', '테스트 전형', '9/16~30', '상반기 접수는 3/18~4/1이었어요(신문 기사 기준).', 'https://cjnews.cj.net/cj-2026년-하반기-신입사원-공개-채용-시작/'],
];

const DAY = '일월화수목금토';
/** '2027-01-19' → '1월 19일(화)'. */
export const dayKo = (d: string) => { const [y, m, n] = d.split('-').map(Number); return `${m}월 ${n}일(${DAY[new Date(Date.UTC(y, m - 1, n)).getUTCDay()]})`; };
