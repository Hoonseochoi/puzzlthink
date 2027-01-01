// The words of every push, in the device's language, and the page a tap opens. No other player's name is ever here, and
// the game kinds say only what happened (a line that promotes something would make them advertising, 정보통신망법 제50조).
// Read by the Worker, not by a page, so the names are written out instead of loading the message files.

export type PushItem = {
  t: 'steal' | 'daily' | 'closing' | 'result' | 'renew' | 'news' | 'test';
  /** news and renew: which of the two ad kinds (news: new games, episode: the next 퍼즐 크라임 episode) */
  kind?: 'news' | 'episode';
  game?: string; map?: string; day?: string; hour?: number; place?: number; since?: string; path?: string; contact?: string;
  ko?: [string, string]; en?: [string, string];
};
/** What the service worker shows: i message id · k kind · t title · b body · u address · a buttons. */
export type PushPayload = { i: string; k: string; t: string; b: string; u: string; l: 'ko' | 'en'; a: { action: 'off' | 'set'; title: string }[] };

const beat = (path: string) => (map: string) => `${path}?mode=beat&board=${map}#play`;
/** [Korean name, English name, the page of one map]; `#play` goes past the title screen (GameGate). */
export const PUSH_GAMES: Record<string, [string, string, (map: string, day?: string) => string]> = {
  slitherlink: ['슬리더링크', 'Slitherlink', beat('/slitherlink')],
  fog_slither: ['안개 슬리더', 'Fog Slither', (m) => `/fog-slither?mode=beat&map=${m}#play`],
  parking: ['오늘의 주차장', 'Today’s Parking Lot', (m) => `/parking?lot=${m}#play`],
  puzzle_snug: ['퍼즐 스너그', 'Puzzle Snug', (m) => `/puzzle-snug?mode=challenge&map=${m}#play`],
  paint_it: ['Paint it', 'Paint it', (m) => `/paint-it?mode=challenge&map=${m}#play`],
  ice_delivery: ['산타의 빙판 배달', 'Santa’s Ice Delivery', () => '/paint-it?mode=challenge#play'], // over: a steal on its last night may still be on its way
  masyu: ['마슈', 'Masyu', beat('/masyu')],
  nonogram: ['노노그램', 'Nonogram', beat('/nonogram')],
  binairo: ['비나이로', 'Binairo', beat('/binairo')],
  onestroke: ['한붓길', 'One Stroke', beat('/one-stroke')],
  colorlink: ['컬러 잇기', 'Color Link', beat('/color-link')],
  magicswap: ['마방진 스왑', 'Magic Square Swap', beat('/magic-square')],
  blockstack: ['블록쌓기', 'Block Stack', beat('/block-stack')],
  blockglass: ['블록쌓기 · 유리', 'Block Stack · Glass', (m) => `/block-stack?v=glass&mode=beat&board=${m}#play`],
  starbattle: ['스타배틀', 'Star Battle', beat('/star-battle')],
  nurikabe: ['누리카베', 'Nurikabe', beat('/nurikabe')],
  hitori: ['히토리', 'Hitori', beat('/hitori')],
  kenken: ['켄켄', 'KenKen', beat('/kenken')],
  hexslither: ['육각 슬리더링크', 'Hex Slitherlink', beat('/hex-slitherlink')],
  lightup: ['라이트업', 'Light Up', beat('/light-up')],
  kakuro: ['카쿠로', 'Kakuro', beat('/kakuro')],
};
const DAILY: Record<string, { path: string; ko: [string, string]; en: [string, string] }> = {
  puzzle_cube: { path: '/puzzle-cube#play', ko: ['오늘의 큐브가 열렸어요', '오늘 큐브의 기회는 세 번이에요.'], en: ['Today’s cube is open', 'You have three tries at today’s cube.'] },
  puzzle_snug: { path: '/puzzle-snug?mode=challenge#play', ko: ['오늘의 새 맵이 열렸어요', '퍼즐 스너그에 오늘 맵이 올라왔어요.'], en: ['Today’s maps are open', 'New maps are up in Puzzle Snug.'] },
  parking: { path: '/parking#play', ko: ['오늘의 주차장이 열렸어요', '오늘 풀 주차장이 새로 올라왔어요.'], en: ['Today’s parking lot is open', 'New lots are up for today.'] },
  paint_it: { path: '/paint-it?mode=challenge#play', ko: ['오늘의 별길이 열렸어요', 'Paint it에 새로 칠할 별 33개가 떴어요.'], en: ['Today’s star road is open', '33 new stars are waiting for paint in Paint it.'] },
};
const SENDER = 'PUZZLTHINK';

type Part = { title: string; body: string; path: string };
const day = (iso: string, en: boolean) => {
  const [y, m, d] = iso.split('-').map(Number);
  return en ? `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${d}, ${y}` : `${y}년 ${m}월 ${d}일`;
};

function stolen(items: PushItem[], en: boolean): Part {
  const [first] = items;
  const known = PUSH_GAMES[first.game ?? ''];
  const path = known && /^[0-9a-z_-]{1,40}$/i.test(first.map ?? '') ? known[2](first.map!, first.day) : '/records';
  const count = new Map<string, number>();
  for (const i of items) count.set(i.game ?? '', (count.get(i.game ?? '') ?? 0) + 1);
  const name = (g: string) => PUSH_GAMES[g]?.[en ? 1 : 0] ?? (en ? 'Puzzle' : '퍼즐');
  if (items.length === 1) {
    return en ? { title: 'One of your maps was taken', body: `A ${name(first.game ?? '')} map has a new holder. Tap to see it.`, path }
      : { title: '맵을 뺏겼어요', body: `${name(first.game ?? '')} 맵 하나의 주인이 바뀌었어요. 눌러서 확인해 보세요.`, path };
  }
  const games = [...count];
  const list = games.slice(0, 3).map(([g, n]) => (en ? `${name(g)} ${n}` : `${name(g)} ${n}개`)).join(', ');
  const rest = games.slice(3).reduce((n, [, c]) => n + c, 0);
  return en ? { title: `${items.length} of your maps were taken`, body: `${list}${rest ? ` and ${rest} more` : ''}. Tap to see the latest one.`, path }
    : { title: `맵 ${items.length}개를 뺏겼어요`, body: `${list}${rest ? ` 외 ${rest}개` : ''}예요. 누르면 가장 최근 맵이 열려요.`, path };
}

function closing(i: PushItem, en: boolean): Part {
  const h = i.hour ?? 0;
  const when = en ? (h === 0 ? 'at midnight' : `at ${h > 12 ? h - 12 : h} ${h >= 12 ? 'PM' : 'AM'} KST`) : h === 0 ? '밤 12시에' : h > 12 ? `${h >= 18 ? '밤' : '오후'} ${h - 12}시에` : `${h}시에`;
  return en ? { title: `The region war ends tonight ${when}`, body: 'See where your region stands before it closes.', path: '/region-war' }
    : { title: `지역대전이 오늘 ${when} 끝나요`, body: '마감 전에 우리 지역 순위를 확인해 보세요.', path: '/region-war' };
}
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const result = (i: PushItem, en: boolean): Part => (en
  ? { title: 'The region war result is in', body: `Your region finished ${ordinal(i.place ?? 0)}.`, path: '/region-war' }
  : { title: '지역대전 결과가 나왔어요', body: `우리 지역은 ${i.place}위로 마쳤어요.`, path: '/region-war' });

/** One message for one device. `items` come newest first; several kinds share it, the most important one gives the title. */
export function compose(id: string, items: PushItem[], lang: string): PushPayload {
  const en = lang === 'en'; const l = en ? 'en' : 'ko';
  const of = (t: PushItem['t']) => items.filter((i) => i.t === t);
  const out = (k: string, p: Part, a: PushPayload['a']): PushPayload => ({ i: id, k, t: p.title, b: p.body, u: `/${l}${p.path}`, l, a });
  const settings: PushPayload['a'] = [{ action: 'set', title: en ? 'Notification settings' : '알림 설정' }];
  // KISA 안내서: "광고성 정보 수신거부" is the name the button has to have
  const refuse: PushPayload['a'] = [{ action: 'off', title: en ? 'Stop advertising messages' : '광고성 정보 수신거부' }];

  const [news] = of('news');
  if (news) {
    const [title, body] = (en ? news.en : news.ko) ?? ['', ''];
    return out(news.kind ?? 'news', {
      title: `(광고) ${title}`,
      body: `(광고) ${SENDER} ${news.contact ?? ''}\n${body}\n${en ? 'Free opt-out: the “Stop advertising messages” button' : '무료 수신거부: ‘광고성 정보 수신거부’ 버튼'}`,
      path: news.path || '/',
    }, refuse);
  }
  const [renew] = of('renew');
  if (renew) {
    const d = day(renew.since ?? '2026-01-01', en);
    const what = renew.kind === 'episode' ? (en ? 'the next Puzzle Crime episode' : '퍼즐 크라임 다음 편 소식') : en ? 'new-game news' : '새 게임 소식';
    return out(renew.kind ?? 'news', {
      title: en ? 'Your consent to advertising messages' : '광고성 정보 수신동의 확인 안내',
      body: en ? `From ${SENDER}: on ${d} you agreed to receive advertising messages (${what}). Nothing to do to keep it. To stop, use the button or the notification settings, free of charge.`
        : `${SENDER}에서 보내요. ${d}에 광고성 정보(${what}) 수신에 동의하셨어요. 그대로 두시면 동의가 유지돼요. 그만 받으시려면 버튼이나 알림 설정에서 무료로 끌 수 있어요.`,
      path: `/notifications?m=${id}`,
    }, refuse);
  }
  if (of('test').length) return out('test', { title: en ? 'Test notification' : '테스트 알림이에요', body: en ? 'Notifications work on this device.' : '이 기기에서 알림이 잘 와요.', path: '/notifications' }, settings);

  const parts: { k: string; p: Part }[] = [];
  if (of('steal').length) parts.push({ k: 'steal', p: stolen(of('steal'), en) });
  if (of('result').length) parts.push({ k: 'region', p: result(of('result')[0], en) });
  if (of('closing').length) parts.push({ k: 'region', p: closing(of('closing')[0], en) });
  const [daily] = of('daily');
  if (daily) { const d = DAILY[daily.game ?? ''] ?? DAILY.puzzle_cube; const [title, body] = d[l]; parts.push({ k: 'daily', p: { title, body, path: d.path } }); }
  if (!parts.length) return out('steal', { title: SENDER, body: en ? 'You have news.' : '새 소식이 있어요.', path: '/' }, settings);
  const [main, ...more] = parts;
  return out(main.k, { ...main.p, body: [main.p.body, ...more.map((m) => `${m.p.title}.`)].join('\n') }, settings);
}
