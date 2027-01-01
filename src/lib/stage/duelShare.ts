// 대결의 주소와 공유 글. 방 번호 말고는 주소에 아무것도 넣지 않아요.
import { STAGE_PATH } from './share';

export const DUEL_PARAM = 'duel';
export const duelPath = (en: boolean) => `/${en ? 'en' : 'ko'}${STAGE_PATH}?${DUEL_PARAM}=1`;
export const duelRoomPath = (code: string) => `${STAGE_PATH}/room/${code}`;
/** scripts/stage/og.mjs 로 미리 구워 둔 그림 */
export const DUEL_IMAGE = '/puzzle-stage/duel-og.jpg';
