// 음반 이름만 따로 둔 표: 모든 페이지에 뜨는 알림 팝업이 써요. songs.ts 는 채보까지 데려와서 거기서는 못 불러요.
// 음반을 더하면 여기에도 한 줄 더해요 (빠뜨리면 scripts/stage/check.ts 가 알려 줘요).
export const SONG_TITLES: Record<string, { ko: string; en: string }> = {
  'orange-summer': { ko: 'Orange Summer', en: 'Orange Summer' },
  'velocity-of-hammer': { ko: 'Velocity of Hammer', en: 'Velocity of Hammer' },
  'our-galaxy': { ko: 'Our Galaxy', en: 'Our Galaxy' },
  'puzzle-panic': { ko: 'Puzzle Panic', en: 'Puzzle Panic' },
  'kings-gambit': { ko: 'King’s Gambit', en: 'King’s Gambit' },
  'stage-never-end': { ko: 'Stage Never End', en: 'Stage Never End' },
  'knock-knock': { ko: 'Knock Knock', en: 'Knock Knock' },
  'ride-the-light': { ko: '눈부신 빛을 타고', en: 'Ride the Light' },
  'glass-violin': { ko: 'Glass Violin', en: 'Glass Violin' },
  'the-duel': { ko: 'The Duel', en: 'The Duel' },
  'only-you': { ko: '너만 보여', en: 'Only You' },
  'clever-fool': { ko: 'Clever Fool', en: 'Clever Fool' },
  'blue-sky': { ko: '푸른 하늘로 달려', en: 'Run to the Blue Sky' },
  'golden-floor': { ko: '골든 플로어', en: 'Golden Floor' },
  'sunlight': { ko: '선라이트', en: 'Sunlight' },
  'bell-of-destiny': { ko: '운명의 종이 울린다', en: 'Bell of Destiny' },
  'rhapsody': { ko: '너와 나의 랩소디', en: 'Our Rhapsody' },
  'stardust-promise': { ko: '별가루의 약속', en: 'Stardust Promise' },
};
