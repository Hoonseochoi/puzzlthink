// 이 브라우저에 남기는 것: 박자 조절 값, 고른 난이도, 치는 소리와 진동, 내 최고 기록, 연 보상과 고른 꾸미기.
import type { AccountBest } from '@/lib/stage/account';
import { GRADES, gradeOf, type Grade } from '@/lib/stage/play';
import { REWARDS, keyOf, openedBy, reaches, type Reward, type Win } from '@/lib/stage/rewards';
import { DIFFS, SHELF, SONGS, type Diff } from '@/lib/stage/songs';
import { PLAIN, type Look } from './stageDraw';
import { isNoteId } from './stageNotes';
import { isPadId } from './stagePads';
import { isCountId } from './stageCounts';
import { isSkinId } from './stageSkins';

const P = 'puzzlthink_stage_';
const read = (k: string) => { try { return localStorage.getItem(P + k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(P + k, v); } catch { /* 비공개 창 */ } };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 박자 조절 (ms): 친 때에서 이만큼 빼고 판정해요. 늦게 들어오는 기기일수록 커요. */
export function getTouch(): number { const v = Number(read('touch') ?? 0); return Number.isFinite(v) ? v : 0; }
export const TOUCH_MIN = -100, TOUCH_MAX = 350;
export const setTouch = (ms: number) => { const v = Math.round(clamp(ms, TOUCH_MIN, TOUCH_MAX)); write('touch', String(v)); return v; };

/** 15초 연습을 했거나 건너뛰었는지. 예전에 하신 분은 새 돌(튕김돌·흐름돌)이 나오는 채보를 처음 열 때만 한 번 더 보여요. */
export const knowsPlay = (moves: boolean) => read('practice') === '2' || (!moves && (read('practice') !== null || read('touch') !== null));
export const setKnowsPlay = () => write('practice', '2');
/** 박자를 한 번이라도 맞췄는지: 새 돌을 익히러 온 연습은 그 값을 건드리지 않아요. */
export const hasTouch = () => read('touch') !== null;

export function getDiff(): Diff { const v = read('diff') as Diff; return DIFFS.includes(v) ? v : 'normal'; }
export const setDiff = (d: Diff) => write('diff', d);

/** 마지막으로 고른 음반 */
export const getSong = () => read('song');
export const setSong = (id: string) => write('song', id);
/** 새 음반이 나온 뒤 처음 온 것인지: 그때 한 번만, 전에 고른 음반 대신 맨 앞의 새 음반에서 시작해요. */
export const sawNewest = () => read('newest') === SHELF[0].id;
export const setSawNewest = () => write('newest', SHELF[0].id);

export const getTick = () => read('tick') !== '0';
export const setTick = (on: boolean) => write('tick', on ? '1' : '0');

/** 웹 진동이 있는 기기인지 (아이폰 브라우저에는 없어요). */
export const canBuzz = () => 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches;
export const getBuzz = () => read('buzz') !== '0';
export const setBuzz = (on: boolean) => write('buzz', on ? '1' : '0');

export type Best = { score: number; acc: number; grade: Grade };
export function getBest(key: string): Best | null { try { return JSON.parse(read(`best_${key}`) ?? 'null') as Best | null; } catch { return null; } }
/** 더 높으면 남기고 true. */
export function keepBest(key: string, b: Best): boolean { const old = getBest(key); if (b.score <= (old?.score ?? 0)) return false; write(`best_${key}`, JSON.stringify(b)); return true; }
/** 등급 규칙이 바뀌기 전에 남긴 기록: 서버에 같은 판이 있으면 (점수가 같으면) 다시 매긴 정확도와 등급으로 고쳐요. */
export function mendBests(bests: readonly AccountBest[]) {
  for (const { song, diff, score, acc } of bests) { const key = `${song}:${diff}`, had = getBest(key), now = acc / 10000; if (had?.score === score && Math.abs(had.acc - now) > 0.0001) write(`best_${key}`, JSON.stringify({ score, acc: now, grade: gradeOf(now) })); }
}

// ─── 보상과 꾸미기 ───────────────────────────────────────────────────────────────
// 열림은 이 기기의 기록으로 봐요. 순위가 열리면 계정의 기록을 setAccountWins 로 넣어 주면 둘을 합쳐서 봐요.
// 한 번 열린 것은 이름표로 남겨 둬요: 나중에 채보를 다듬어 돌 개수가 바뀌어도 다시 잠기지 않아요.
// 아이콘은 여기서 주지 않아요. 계정에 남는 것이라 서버가 확인한 판으로만 줘요.
const listOf = (k: string): unknown[] => { try { const v = JSON.parse(read(k) ?? '[]') as unknown; return Array.isArray(v) ? v : []; } catch { return []; } };
const topOf = (key: string): Grade | null => { const v = read(`top_${key}`) as Grade; return GRADES.includes(v) ? v : null; };
let account: readonly Win[] = [];
/** 계정에 남은 최고 등급들 (순위가 생기면 서버에서 받아 와요). */
export const setAccountWins = (wins: readonly Win[]) => { account = wins; };
/** 계정에 남은 보상의 이름표들. 아이콘은 이것으로만 가진 것으로 봐요 (이 기기의 기록으로는 정하지 않아요). */
let earned: ReadonlySet<string> = new Set();
export const setAccountRewards = (keys: readonly string[]) => { earned = new Set(keys); };
export const hasReward = (r: Pick<Reward, 'slot' | 'id'>, opened: ReadonlySet<string>) => (r.slot === 'icon' ? earned : opened).has(keyOf(r));
/** 무대마다 가장 높은 등급. 점수가 낮아도 등급이 더 높은 판이 있을 수 있어서 최고 기록과 따로 남겨요. */
export function getWins(): Win[] {
  const here = SONGS.flatMap((s) => DIFFS.flatMap((diff): Win[] => { const key = `${s.id}:${diff}`, best = getBest(key)?.grade, top = topOf(key), grade = best && top ? (reaches(top, best) ? top : best) : top ?? best; return grade ? [{ song: s.id, diff, grade }] : []; }));
  return [...here, ...account];
}
export const getOpened = () => new Set([...listOf('open').filter((v) => typeof v === 'string'), ...earned, ...openedBy(getWins())]);
/** 한 판의 등급을 남기고, 이 판으로 새로 열린 것을 돌려줘요. 최고 기록을 고치기 전에 불러요. */
export function keepWin(song: string, diff: Diff, grade: Grade): Reward[] {
  const key = `${song}:${diff}`, before = getOpened(), top = topOf(key);
  if (!top || !reaches(top, grade)) write(`top_${key}`, grade);
  const after = new Set([...before, ...getOpened()]);
  write('open', JSON.stringify([...after]));
  return REWARDS.filter((r) => r.slot !== 'icon' && after.has(keyOf(r)) && !before.has(keyOf(r)));
}

/** 고른 꾸미기. 없어졌거나 잠긴 것을 가리키면 기본으로 돌아가요. */
export function getLook(): Look {
  let v: Partial<Look> = {}; try { v = (JSON.parse(read('look') ?? '{}') ?? {}) as Partial<Look>; } catch { /* 깨진 값은 기본으로 */ }
  const open = getOpened(), { skin, note, pad, count } = v;
  return { skin: skin && isSkinId(skin) && open.has(`skin:${skin}`) ? skin : PLAIN.skin, note: note && isNoteId(note) && open.has(`note:${note}`) ? note : PLAIN.note, pad: pad && isPadId(pad) && open.has(`pad:${pad}`) ? pad : PLAIN.pad, count: count && isCountId(count) && open.has(`count:${count}`) ? count : PLAIN.count };
}
export const setLook = (look: Look) => write('look', JSON.stringify(look));
