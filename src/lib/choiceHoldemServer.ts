// 초이스 홀덤 rooms: the calls to the server that holds the cards (ch_* in 20271218700000_choice_holdem_rooms.sql),
// where this browser keeps its keys, and the host's relay. A seat key lets its owner read its own cards, lay the split
// (as the cutter), take a split card and show its hand; the host key lets the host deal and act for a seat whose clock
// ran out. Neither lets anyone read another seat's cards.
import { getSupabase } from './supabase';
import { type CmAction, type CmState, cmInHand } from './choiceHoldemMulti';

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* optional */ } };
const seatKeyName = (match: string, seat: number) => `puzzlthink_ch_key_${match}_${seat}`;
const hostKeyName = (match: string) => `puzzlthink_ch_host_${match}`;

export type ChPublic = {
  first: number; shared: number[]; cutter: number | null; takers: number[] | null; k: number | null;
  up: (number | null)[] | null; took: number[] | null; shown: { seat: number; cards: number[] }[];
};
export type ChMine = { round: number; cards: number[]; split: number[] | null };

export async function chNewMatch(seats: number): Promise<string | null> {
  const { data } = await rpc<{ match: string; host: string }>('ch_new', { p_seats: seats });
  if (!data?.match) return null;
  write(hostKeyName(data.match), data.host);
  return data.match;
}
export const chHostKey = (match: string) => read(hostKeyName(match));

/** This browser's key for its seat: the one it took before, or a new one (null: someone else holds the seat). */
export async function chSeatKey(match: string, seat: number): Promise<string | null> {
  const saved = read(seatKeyName(match, seat));
  if (saved) return saved;
  const { data } = await rpc<string | null>('ch_take', { p_match: match, p_seat: seat });
  if (data) write(seatKeyName(match, seat), data);
  return data ?? null;
}

export const chDeal = (match: string, round: number, first: number, live: number[], host: string) =>
  rpc<number[]>('ch_deal', { p_match: match, p_round: round, p_first: first, p_live: live, p_host: host });
export const chSplit = (match: string, round: number, takers: number[], host: string) =>
  rpc<number>('ch_split', { p_match: match, p_round: round, p_takers: takers, p_host: host });
export const chLay = (match: string, round: number, seat: number, key: string, up: boolean[]) =>
  rpc<boolean>('ch_lay', { p_match: match, p_round: round, p_seat: seat, p_key: key, p_up: up });
export const chAutoLay = (match: string, round: number, host: string) => rpc<boolean>('ch_auto_lay', { p_match: match, p_round: round, p_host: host });
export const chPick = (match: string, round: number, seat: number, key: string, idx: number) =>
  rpc<boolean>('ch_pick', { p_match: match, p_round: round, p_seat: seat, p_key: key, p_idx: idx });
export const chAutoPick = (match: string, round: number, seat: number, host: string) =>
  rpc<boolean>('ch_auto_pick', { p_match: match, p_round: round, p_seat: seat, p_host: host });
export const chMine = (match: string, seat: number, key: string) => rpc<ChMine | null>('ch_mine', { p_match: match, p_seat: seat, p_key: key });
export const chReveal = (match: string, round: number, seat: number, key: string) =>
  rpc<number[] | null>('ch_reveal', { p_match: match, p_round: round, p_seat: seat, p_key: key });
export const chPublic = (match: string, round: number) => rpc<ChPublic | null>('ch_public', { p_match: match, p_round: round });

/** How long a showdown waits for the owners to show before the rest are mucked. */
export const CH_REVEAL_MS = 12_000;

/** The calls the host's relay makes (the real ones, or a stand-in server in scripts/choice-holdem/room-check.ts). */
export type ChHostApi = {
  newMatch: (seats: number) => Promise<string | null>;
  hostKey: (match: string) => string | null;
  deal: typeof chDeal;
  split: typeof chSplit;
  autoLay: typeof chAutoLay;
  autoPick: typeof chAutoPick;
  publicRound: typeof chPublic;
};
export const CH_API: ChHostApi = { newMatch: chNewMatch, hostKey: chHostKey, deal: chDeal, split: chSplit, autoLay: chAutoLay, autoPick: chAutoPick, publicRound: chPublic };
export type ChRelayMemory = { making: string | null; split: string; autoAsked: string };
export const newRelayMemory = (): ChRelayMemory => ({ making: null, split: '', autoAsked: '' });

/** What the relay needs of the room. */
export type ChRelayRoom = { phase: string; gid: string; seats: unknown[]; game: CmState | null; srv?: { match: string | null; revealAt?: number }; deadline: number; turnSec: number };
export type ChRelayAction = CmAction | { t: 'srvMatch'; match: string };

/**
 * One step of the host's relay: makes the server match, deals each round, deals the split, and turns what the server
 * says into room actions — the laid split, each take in order, and the shown hands at a showdown (the rest mucked
 * after CH_REVEAL_MS). For a seat whose clock ran out it asks the server to lay or take for it. Only public facts ever
 * come back from the server here.
 */
export async function chHostStep(r: ChRelayRoom | null, api: ChHostApi, mem: ChRelayMemory, dispatch: (a: ChRelayAction) => void, now = Date.now()) {
  if (!r || r.phase !== 'playing') return;
  if (!r.game) {
    if (r.srv?.match || mem.making === r.gid) return;
    mem.making = r.gid;
    const match = await api.newMatch(r.seats.length);
    if (match) dispatch({ t: 'srvMatch', match }); else mem.making = null;
    return;
  }
  const match = r.srv?.match;
  const host = match ? api.hostKey(match) : null;
  const g = r.game;
  if (!match || !host) return;
  if (g.phase === 'deal') {
    const liveSeats = g.players.map((p, i) => i).filter((i) => !g.players[i].out);
    const res = await api.deal(match, g.round, g.first, liveSeats, host);
    if (res.data && res.data.length === 3) dispatch({ t: 'dealt', shared: res.data });
    return;
  }
  if (g.phase === 'lay' && g.split) {
    const rk = `${match}-${g.round}`;
    if (mem.split !== rk) {
      const res = await api.split(match, g.round, g.split.order, host);
      if (res.error || !res.data) return;
      mem.split = rk;
    }
    const pub = await api.publicRound(match, g.round);
    if (pub.data?.up) { dispatch({ t: 'laid', up: pub.data.up }); return; }
    const late = `${rk}-lay`;
    if (r.turnSec && now > r.deadline && mem.autoAsked !== late) { mem.autoAsked = late; await api.autoLay(match, g.round, host); }
    return;
  }
  if (g.phase === 'take' && g.split) {
    const pub = await api.publicRound(match, g.round);
    const took = pub.data?.took;
    if (!took) return;
    // The next take in order that the server has and the room does not.
    const pos = g.split.took.filter((x) => x !== null).length;
    const seat = g.split.order[pos];
    const idx = took.findIndex((s, i) => s === seat && g.split!.took[i] === null);
    if (idx >= 0) { dispatch({ t: 'took', seat, idx }); return; }
    const late = `${match}-${g.round}-take-${pos}`;
    if (r.turnSec && now > r.deadline && mem.autoAsked !== late) { mem.autoAsked = late; await api.autoPick(match, g.round, seat, host); }
    return;
  }
  if (g.phase === 'reveal') {
    const pub = await api.publicRound(match, g.round);
    if (!pub.data) return;
    const still = cmInHand(g);
    const hands: Record<number, number[]> = {};
    for (const h of pub.data.shown) if (still.includes(h.seat) && h.cards.length === 2) hands[h.seat] = h.cards;
    const all = still.every((s) => hands[s]);
    if (all || now > (r.srv?.revealAt ?? 0) + CH_REVEAL_MS) dispatch({ t: 'shown', hands, muck: still.filter((s) => !hands[s]) });
  }
}
