// 퍼즐 크라임 (Puzzle Crime): PUZZLTHINK ORIGINAL's mobile-web escape / deduction series. One place for the series name, its
// episodes and the art under public/puzzle-crime, used by /puzzle-crime, the /originals hero and the home originals row.
// Who may play is not decided here: the play button asks the database (puzzle_crime_open(), see PuzzleCrimePlay).

export const PUZZLE_CRIME_PATH = '/puzzle-crime';
export const PUZZLE_CRIME_ART = '/puzzle-crime';

export const PUZZLE_CRIME_NAME = { ko: '퍼즐 크라임', en: 'Puzzle Crime' } as const;

export interface PuzzleCrimeSuspect { id: 'doha' | 'jaemin' | 'mikyung' | 'haneul' | 'no'; ko: string; en: string; roleKo: string; roleEn: string }

export interface PuzzleCrimeEpisode {
  no: number;
  /** Route of the playable page, or null while the episode is still being written. */
  href: '/missing-study' | null;
  ko: { title: string; logline: string };
  en: { title: string; logline: string };
  minutes: string;
  /** People in the case file (the missing person first). */
  cast: PuzzleCrimeSuspect[];
}

export const PUZZLE_CRIME_EPISODES: readonly PuzzleCrimeEpisode[] = [
  {
    no: 1,
    href: '/missing-study',
    ko: {
      title: '사라진 퍼즐 작가의 서재',
      logline: '비 오는 밤, 바닷가 집에서 퍼즐 작가 윤도하가 사라졌다. 남은 건 잠긴 서재와 잠긴 휴대폰. 실종일까, 사고일까, 누군가의 짓일까.',
    },
    en: {
      title: "The Missing Puzzle Maker's Study",
      logline: 'On a rainy night, puzzle author Yun Doha vanished from his house by the sea. All that is left is a locked study and a locked phone. Did he leave, fall, or did someone make him disappear?',
    },
    minutes: '30–40',
    cast: [
      { id: 'doha', ko: '윤도하', en: 'Yun Doha', roleKo: '퍼즐 작가 · 실종', roleEn: 'Puzzle author · missing' },
      { id: 'jaemin', ko: '윤재민', en: 'Yun Jaemin', roleKo: '조카', roleEn: 'Nephew' },
      { id: 'mikyung', ko: '서미경', en: 'Seo Mikyung', roleKo: '편집장', roleEn: 'Editor-in-chief' },
      { id: 'haneul', ko: '강하늘', en: 'Kang Haneul', roleKo: '제자', roleEn: 'Protégée' },
      { id: 'no', ko: '노 씨', en: 'Mr. No', roleKo: '관리인', roleEn: 'Caretaker' },
    ],
  },
];

export const castArt = (id: PuzzleCrimeSuspect['id']) => `${PUZZLE_CRIME_ART}/${id}.webp`;
