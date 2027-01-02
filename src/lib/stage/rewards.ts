// 퍼즐스테이지의 보상: 무엇을 하면 무엇이 열리는지는 이 표에서만 정해요. 작업실, 결과 화면, 여는 방법 글이 모두 이 표를 읽어요.
// 뼈대는 「돌 개수 × 등급」이에요. 돌이 더 많은 채보, 더 높은 등급이면 아래 것도 같이 열려요. 돈으로 여는 것은 없어요.
// 아이콘(slot 'icon')은 계정에 남는 것이라 서버가 확인한 판으로만 줘요. 조건을 고치면 scripts/stage/check.ts 가 알려 주는 대로 서버 쪽 표도 고쳐요.
import { GRADES, type Grade } from './play';
import { ratingOf } from './level';
import { DIFFS, SONGS, notesOf, songById, type Diff, type Song } from './songs';

export type Slot = 'skin' | 'note' | 'pad' | 'count' | 'icon';
/** 쳐 본 무대 하나와 거기서 받은 가장 높은 등급. 지금은 이 기기의 기록에서, 순위가 생기면 계정의 기록에서도 와요. */
export type Win = { song: string; diff: Diff; grade: Grade };
export type Need =
  /** 돌이 이만큼 이상인 채보에서 이 등급 이상 */
  | { stones: number; grade: Grade }
  /** 이 음반 어려움에서 이 등급 이상 */
  | { song: string; grade: Grade }
  /** 이 등급 이상 받은 무대가 이만큼 (음반과 난이도를 따로 세요) */
  | { stages: number; grade: Grade }
  /** 어려움에서 이 등급 이상 받은 음반이 이만큼 */
  | { hard: number; grade: Grade };
export type Reward = { slot: Slot; id: string; /** 없으면 처음부터 고를 수 있어요 */ need?: Need };

/** 음반마다 하나씩 생기는 무대 스킨의 이름표 */
export const albumSkin = (songId: string) => `art-${songId}`;
export const songOfSkin = (id: string): Song | null => (id.startsWith('art-') ? songById(id.slice(4)) : null);
export const albumIcon = (songId: string) => `st-${songId}`;

export const REWARDS: readonly Reward[] = [
  { slot: 'skin', id: 'album' },
  { slot: 'note', id: 'stone' },
  { slot: 'pad', id: 'glass' },
  { slot: 'count', id: 'plain' },
  // 돌 2개
  { slot: 'note', id: 'puzzle', need: { stones: 2, grade: 'B' } },
  { slot: 'icon', id: 'st-debut', need: { stones: 2, grade: 'B' } },
  { slot: 'pad', id: 'goban', need: { stones: 2, grade: 'A' } },
  // 돌 3개
  { slot: 'note', id: 'face', need: { stones: 3, grade: 'B' } },
  { slot: 'pad', id: 'piano', need: { stones: 3, grade: 'A' } },
  { slot: 'skin', id: 'starry', need: { stones: 3, grade: 'S' } },
  // 꾸준히
  { slot: 'skin', id: 'aurora', need: { stages: 6, grade: 'B' } },
  // 돌 4개
  { slot: 'pad', id: 'drum', need: { stones: 4, grade: 'B' } },
  { slot: 'note', id: 'lp', need: { stones: 4, grade: 'A' } },
  { slot: 'skin', id: 'city', need: { stones: 4, grade: 'S' } },
  // 돌 5개
  { slot: 'note', id: 'gem', need: { stones: 5, grade: 'B' } },
  { slot: 'icon', id: 'st-5b', need: { stones: 5, grade: 'B' } },
  { slot: 'skin', id: 'crystal', need: { stones: 5, grade: 'A' } },
  { slot: 'pad', id: 'wave', need: { stones: 5, grade: 'A' } },
  { slot: 'icon', id: 'st-5a', need: { stones: 5, grade: 'A' } },
  { slot: 'skin', id: 'royal', need: { stones: 5, grade: 'S' } },
  { slot: 'note', id: 'royal', need: { stones: 5, grade: 'S' } },
  { slot: 'pad', id: 'royal', need: { stones: 5, grade: 'S' } },
  { slot: 'icon', id: 'st-5s', need: { stones: 5, grade: 'S' } },
  // 특수 세트: 어려움 A 이상 음반 수. 노트 · 노트패드 · 글자가 한 벌로 같이 열리고, 낄 때는 따로 섞을 수 있어요
  ...([['star', 1], ['porcelain', 3], ['lava', 5], ['prism', 10]] as const).flatMap(([id, hard]) => (['note', 'pad', 'count'] as const).map((slot): Reward => ({ slot, id, need: { hard, grade: 'A' } }))),
  // 음반마다: 음반이 늘면 저절로 늘어요
  ...SONGS.flatMap((s): Reward[] => [
    { slot: 'skin', id: albumSkin(s.id), need: { song: s.id, grade: 'A' } },
    { slot: 'icon', id: albumIcon(s.id), need: { song: s.id, grade: 'A' } },
  ]),
];

export const keyOf = (r: Pick<Reward, 'slot' | 'id'>) => `${r.slot}:${r.id}`;
export const reaches = (got: Grade, need: Grade) => GRADES.indexOf(got) <= GRADES.indexOf(need);
export const stonesOf = (song: string, diff: Diff) => { const s = songById(song); return s ? ratingOf(notesOf(s, diff)) : 0; };

export function meets(need: Need | undefined, wins: readonly Win[]): boolean {
  if (!need) return true;
  const good = wins.filter((w) => reaches(w.grade, need.grade));
  if ('stones' in need) return good.some((w) => stonesOf(w.song, w.diff) >= need.stones);
  if ('hard' in need) return hardsOf(wins, need.grade) >= need.hard;
  if ('song' in need) return good.some((w) => w.song === need.song && w.diff === 'hard');
  return new Set(good.map((w) => `${w.song}:${w.diff}`)).size >= need.stages;
}
/** 어려움에서 이 등급 이상 받은 음반 수 */
export const hardsOf = (wins: readonly Win[], grade: Grade) => new Set(wins.filter((w) => w.diff === 'hard' && reaches(w.grade, grade)).map((w) => w.song)).size;
/** 이 기록으로 열리는 것 전부 (이름표로). */
export const openedBy = (wins: readonly Win[]) => new Set(REWARDS.filter((r) => meets(r.need, wins)).map(keyOf));

/** 무대 수가 조건인 보상이 음반 수로 닿을 수 있는지까지 보는 표 검사 (scripts/stage/check.ts). */
export function tableBreaks(): string[] {
  const out: string[] = [], seen = new Set<string>(), top = Math.max(...SONGS.flatMap((s) => DIFFS.map((d) => stonesOf(s.id, d))));
  for (const r of REWARDS) {
    if (seen.has(keyOf(r))) out.push(`${keyOf(r)} 가 두 번 있어요`);
    seen.add(keyOf(r));
    if (r.need && 'stones' in r.need && r.need.stones > top) out.push(`${keyOf(r)}: 돌 ${r.need.stones}개짜리 채보가 없어요`);
    if (r.need && 'stages' in r.need && r.need.stages > SONGS.length * DIFFS.length) out.push(`${keyOf(r)}: 무대가 ${r.need.stages}곳이 안 돼요`);
    if (r.need && 'hard' in r.need && r.need.hard > SONGS.length) out.push(`${keyOf(r)}: 음반이 ${r.need.hard}장이 안 돼요`);
  }
  return out;
}
