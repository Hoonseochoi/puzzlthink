// 퍼즐스테이지: what a run sends to the server to be scored again there, and a chart as the server keeps it
// (supabase/migrations/20280101005100_stage_rank.sql). Times are whole numbers of 0.01 ms, on the song's clock.
import type { Note, NoteKind } from './chart';
import type { Judge } from './play';
import { barSeconds, notesOf, type Diff, type Song } from './songs';

/** 랭킹과 인기차트를 켜는 스위치. 마이그레이션과 채보, 비공개 기준값이 서버에 올라간 다음에 켜요. 꺼져 있으면 서버를 전혀 부르지 않아요. */
export const RANK_ON: boolean = true;

export const JUDGES: readonly Judge[] = ['perfect', 'great', 'good', 'miss'];
export const KINDS: readonly NoteKind[] = ['tap', 'hold', 'flick', 'slide'];
export const cs = (sec: number) => Math.round(sec * 100_000);

export type Proof = {
  /** every judgement in the order it fell, four numbers each: note × 2 (+1 = the end of a hold), JUDGES, when, how far off */
  hits: number[];
  /** every press: down, up (-1 = never seen), lane, and then "when, lane" for each time the finger changed lanes */
  keys: number[][];
  /** where the song was paused */
  pauses: number[];
};

export type ChartData = { at: number[]; lane: number[]; kind: number[]; fin: number[]; dest: number[]; bar: number; starts: number; ends: number; ver: string };
const cache = new Map<string, ChartData>();
/** A chart as the server has it. `ver` changes with any note. The ranking carries on over a new version (20280101015000), each record as it was scored on its own chart. */
export function chartData(song: Song, diff: Diff): ChartData {
  const key = `${song.id}:${diff}`, had = cache.get(key);
  if (had) return had;
  const notes: Note[] = notesOf(song, diff);
  const d = {
    at: notes.map((n) => cs(n.t)), lane: notes.map((n) => n.lane), kind: notes.map((n) => KINDS.indexOf(n.kind)),
    fin: notes.map((n) => (n.end ? cs(n.end) : 0)), dest: notes.map((n) => n.toLane ?? -1),
    bar: cs(barSeconds(song)), starts: cs(song.from ?? 0), ends: cs(song.until),
  };
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(d)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
  const out = { ...d, ver: (h >>> 0).toString(16).padStart(8, '0') };
  cache.set(key, out);
  return out;
}
