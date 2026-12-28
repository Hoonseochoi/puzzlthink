// 퍼즐스테이지의 음반 선반. 곡은 오너가 계속 만들어 주시니, 음반 한 장을 더하는 건 이 두 가지면 끝이에요.
//   1. public/audio/puzzle-stage/<id>.m4a 에 파일을 넣고
//   2. charts/<id>.ts 에 채보를 쓰고 여기 SONGS 에 한 줄 더해요.
import { compile, type Chart, type Note } from './chart';
import { weightOfASecond } from './charts/weight-of-a-second';

export const DIFFS = ['easy', 'normal', 'hard'] as const;
export type Diff = (typeof DIFFS)[number];
export const DIFF_KO: Record<Diff, string> = { easy: '쉬움', normal: '중간', hard: '어려움' };
export const DIFF_EN: Record<Diff, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

export type Song = {
  id: string;
  /** 음반 번호 (선반에 찍혀요) */
  no: number;
  ko: { title: string; genre: string };
  en: { title: string; genre: string };
  bpm: number;
  /** 첫 마디 첫 박이 몇 초에 오는지 (파일 첫 샘플 기준) */
  offset: number;
  /** 소리가 끝나는 때 (초): 결과 화면이 여기서 떠요 */
  until: number;
  /** 파일 전체 길이 (초) */
  length: number;
  /** AI 생성 표기 */
  made: string;
  /** 자켓 색 — 선반·무대 배경·스킨 바탕에 쓰여요 */
  art: { deep: string; mid: string; glow: string; ink: string };
  /** 시험판에는 중간만 있어요 */
  charts: Partial<Record<Diff, Chart>>;
};

export const SONGS: readonly Song[] = [
  {
    id: 'weight-of-a-second',
    no: 1,
    ko: { title: '두 번째 초', genre: '신스팝' },
    en: { title: 'The Weight of a Second', genre: 'Synth-pop' },
    bpm: 132,
    offset: 0.0565,
    until: 178.9,
    length: 181.81,
    made: 'Google Gemini',
    art: { deep: '#2a1150', mid: '#7b3fd4', glow: '#ff6fae', ink: '#fff0fb' },
    charts: weightOfASecond,
  },
];

export const songById = (id: string) => SONGS.find((s) => s.id === id) ?? null;
export const audioUrl = (song: Song) => `/audio/puzzle-stage/${song.id}.m4a`;

/** Notes of one album at one difficulty, compiled once. No chart yet = an empty list. */
const cache = new Map<string, Note[]>();
export function notesOf(song: Song, diff: Diff): Note[] {
  const key = `${song.id}:${diff}`, chart = song.charts[diff];
  let n = cache.get(key);
  if (!n) { n = chart ? compile(chart, song.bpm, song.offset) : []; cache.set(key, n); }
  return n;
}
/** One bar, in seconds (the fever lasts a number of bars). */
export const barSeconds = (song: Song) => (60 / song.bpm) * 4;
