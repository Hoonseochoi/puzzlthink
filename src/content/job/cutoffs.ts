// GSAT pass lines people talk about, by job. Samsung publishes none: these are estimates a community site put together
// from applicants' own scores and results, so every screen that shows them says so and links the source.
// Only the rows whose score matches the page's own formula are here (read 2026-12-27); two rows that did not were left out.
export const GSAT_CUTS: { job: string; cut: number }[] = [
  { job: '삼성디스플레이 영업마케팅', cut: 36.25 },
  { job: '삼성전자 DS 설비기술', cut: 36.5 },
  { job: '삼성전자 DS 공정기술', cut: 37.25 },
  { job: '삼성전자 DS 생산관리', cut: 37.5 },
  { job: '삼성전자 DX 기구개발', cut: 37.5 },
  { job: '삼성전자 DS 회로설계', cut: 40.25 },
  { job: '삼성전자 DX 재무', cut: 43.25 },
  { job: '삼성전자 DX 제품서비스마케팅', cut: 44.5 },
  { job: '삼성전자 DX B2B 영업', cut: 45.5 },
];
export const GSAT_CUT_SOURCE = { title: '링커리어 커뮤니티, 2026-10-01 GSAT 커트라인 글', url: 'https://community.linkareer.com/employment_data/6575809', season: '2025년 하반기' };

/** The score those estimates are in: a quarter point off for a wrong answer, nothing for a blank. */
export const gsatScore = (right: number, wrong: number) => right - wrong * 0.25;
