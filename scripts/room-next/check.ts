// 「다른 게임 고르기」's list (src/lib/roomNextGames.ts) against the friend rooms the games really make (GAME_MODES):
//   npx tsx scripts/room-next/check.ts
// Every room a game can make is made once with the network faked, and its channel, host value and page are compared. Also:
// what a message may name (a game, kind and code of ours, nothing else) and that every game with a friend room is listed.
const store = new Map<string, string>();
const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
const probed: string[] = [];
class FakeSocket { // no network: only the room channel that is looked up is noted
  static OPEN = 1; readyState = 1; bufferedAmount = 0;
  onopen: (() => void) | null = null; onmessage: ((e: { data: string }) => void) | null = null; onclose = null; onerror = null;
  constructor() { setTimeout(() => this.onopen?.(), 0); }
  send(raw: string) {
    const [join, ref, topic, event] = JSON.parse(raw) as string[];
    if (event === 'phx_join') probed.push(topic.replace('realtime:', ''));
    setTimeout(() => this.onmessage?.({ data: JSON.stringify([join, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]) }), 0);
  }
  close() { /* nothing to close */ }
}
Object.assign(globalThis, { window: globalThis, localStorage: storage, sessionStorage: storage, WebSocket: FakeSocket, location: { pathname: '/ko', search: '', hash: '', href: 'http://localhost/ko' }, document: { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' } });
globalThis.addEventListener ??= (() => {}) as typeof globalThis.addEventListener;
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:9';
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'check';

let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad += 1; console.error('FAIL', what); } };

async function main() {
  const { GAME_MODES } = await import('../../src/components/gameModes');
  const { NEXT_GAMES, NEXT_TOP, gamesFor, isNextCode, nextHref, nextRoomKind } = await import('../../src/lib/roomNextGames');
  const listed = new Set<string>(NEXT_GAMES.map((g) => g.id));
  for (const [id, modes] of Object.entries(GAME_MODES)) check(!modes.rooms.length || listed.has(id), `${id} has friend rooms but is not in NEXT_GAMES`);
  check(listed.size === NEXT_GAMES.length, 'a game is listed twice');

  await Promise.all(NEXT_GAMES.flatMap((game) => game.rooms.map(async (kind) => {
    const name = `${game.id}[${kind.v}]`;
    const room = GAME_MODES[game.id].rooms[kind.v];
    if (!room) { check(false, `${name} is not a room kind`); return; }
    const code = await room.create();
    check(isNextCode(code), `${name} made the code ${code}`);
    check(nextHref(game.id, kind, code) === `${room.path ?? `${GAME_MODES[game.id].path}/room`}/${code}`, `${name} page ${nextHref(game.id, kind, code)}`);
    check(probed.includes(`${kind.channel}-${code}`), `${name} channel: ${probed.filter((p) => p.endsWith(code)).join()} is not ${kind.channel}`);
    // (Two rooms made at the same moment may share a number under different names.)
    const hosts = [...store].filter(([k]) => k.endsWith(`_host_${code}`)).map(([, value]) => value);
    check(hosts.includes(kind.host) || (game.id === 'fourThree' && hosts.includes('en')), `${name} host value ${hosts.join()} is not ${kind.host}`);
    check(kind.min >= 2 && kind.min <= kind.max, `${name} ${kind.min}–${kind.max}`);
  })));

  // What a message may name.
  for (const [g, v] of [['nope', 0], ['slitherlink', 9], ['slitherlink', '0'], ['__proto__', 0], [null, 0], [{ id: 'slitherlink' }, 0]] as [unknown, unknown][]) check(nextRoomKind(g, v) === null, `a message got through: ${String(g)} ${String(v)}`);
  for (const code of ['0123', '12345', '12a4', '../x', 1234, null, '1234/']) check(!isNextCode(code), `a code got through: ${String(code)}`);

  // Who fits.
  const here = (seated: number, people: number, signedOut = 0, hostOut = false) => ({ seated, people, signedOut, hostOut });
  for (const [seated, people] of [[2, 2], [2, 3], [2, 4], [3, 3], [4, 4], [6, 6], [7, 7]]) {
    const list = gamesFor(here(seated, people), 'none');
    check(list.every(({ kind }) => kind.max >= seated && kind.min <= people), `${seated} of ${people}: a game that does not fit`);
    check(list.length > 0 && list.filter((g) => g.top).length <= NEXT_TOP, `${seated} of ${people}: ${list.length} games`);
  }
  const kindOf = (who: ReturnType<typeof here>, id: string) => gamesFor(who, 'none').find((g) => g.game.id === id);
  check(kindOf(here(3, 3), 'wallgo2')?.kind.max === 3 && kindOf(here(2, 3), 'wallgo2')?.kind.max === 3 && kindOf(here(2, 2), 'wallgo2')?.kind.max === 2, '벽바둑 II: a seat for everyone when there is one');
  check(kindOf(here(2, 2), 'hiddenWordPlus')?.kind.v === 0 && kindOf(here(2, 4), 'hiddenWordPlus')?.kind.v === 1, '확장판: 1:1 for two, the party room for more');
  const mixed = kindOf(here(2, 2, 1), 'hiddenWordPlus');
  check(mixed?.kind.v === 1 && !mixed.shut && !!kindOf(here(2, 2, 1, true), 'hiddenWordPlus')?.shut, '확장판: a signed-out friend goes to the party room; a signed-out host has to sign in');
  check(!gamesFor(here(2, 2), 'slither-room').some((g) => g.game.id === 'slitherlink'), 'the game just played is offered');
  console.log(bad ? `${bad} problem(s)` : `OK: ${NEXT_GAMES.length} games, ${NEXT_GAMES.reduce((n, g) => n + g.rooms.length, 0)} room kinds`);
  process.exit(bad ? 1 : 0);
}
void main();
