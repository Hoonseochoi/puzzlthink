// 퍼즐스테이지의 주소와 공유 글. 주소는 STAGE_PATH 한 곳에서만 정하고, 공유 단추·메일·미리보기가 모두 이걸 따라가요.
import { DIFF_EN, DIFF_KO, songById, type Diff, type Song } from './songs';
import type { Outcome } from './play';

/** 시험판 주소 /puzzlstage 로 온 링크는 src/proxy.ts 가 물음표 뒤까지 그대로 여기로 옮겨 줘요. */
export const STAGE_PATH = '/puzzle-stage';
/** ?song=<음반 id> 로 열면 그 음반이 가운데에 와요. ?make=1 은 곡 신청 안내예요. 이름이나 계정은 주소에 넣지 않아요. */
export const SONG_PARAM = 'song', MAKE_PARAM = 'make', TAB_PARAM = 'tab';
export const STAGE_MAIL = 'contact@puzzlthink.com';

const at = (en: boolean) => `/${en ? 'en' : 'ko'}${STAGE_PATH}`;
export const albumPath = (song: Song, en: boolean) => `${at(en)}?${SONG_PARAM}=${song.id}`;
export const stagePath = (en: boolean, tab?: 'popular') => `${at(en)}${tab ? `?${TAB_PARAM}=${tab}` : ''}`;
export const makePath = (en: boolean) => `${at(en)}?${MAKE_PARAM}=1`;
/** 링크 미리보기 그림: scripts/stage/og.mjs 로 미리 구워 둔 파일이라 요청마다 그리지 않아요. */
export const previewImage = (song: Song | null) => `/puzzle-stage/${song?.cover ? song.id : 'stage'}-og.jpg`;

type Query = Record<string, string | string[] | undefined>;
/** 주소에서 고른 음반과 화면. 모르는 값은 없는 것으로 봐요. */
export function readStageQuery(q: Query): { song: Song | null; make: boolean; duel: boolean; popular: boolean } {
  const id = q[SONG_PARAM];
  return { song: typeof id === 'string' ? songById(id) : null, make: q[MAKE_PARAM] === '1', duel: q.duel === '1', popular: q[TAB_PARAM] === 'popular' };
}

export const pctText = (acc: number) => `${(Math.floor(acc * 10000) / 100).toFixed(2)}%`;
/** 「Our Galaxy」 어려움 S · 1,234,567점 · 정확도 99.12% */
export function resultText(song: Song, diff: Diff, o: Pick<Outcome, 'grade' | 'score' | 'acc' | 'tally'>, en: boolean) {
  const full = o.tally.miss === 0 ? ' · FULL COMBO' : '', score = o.score.toLocaleString('en-US');
  return en ? `"${song.en.title}" ${DIFF_EN[diff]} ${o.grade} · ${score} points · ${pctText(o.acc)} accuracy${full}`
    : `「${song.ko.title}」 ${DIFF_KO[diff]} ${o.grade} · ${score}점 · 정확도 ${pctText(o.acc)}${full}`;
}
