// 퍼즐스테이지에서 때가 되면 켜는 스위치 둘. 둘 다 20280101005000_stage_icons.sql 을 적용하고, 순위 함수가 stage_grant_rewards 를 부르는 것을 확인한 뒤에 켜요.
/** 계정 기록: 작업실의 「획득한 사람들」, 내 아이콘, 다른 기기에서 받은 등급. */
export const STAGE_ACCOUNT_OPEN: boolean = true;
/** PUZZLSTAGE의 아이콘(st-*)을 아이콘 컬렉션(/icons)에 보일지. 20280101005000_stage_icons.sql 이 먼저 있어야 해요. */
export const STAGE_ICONS_OPEN: boolean = true;
