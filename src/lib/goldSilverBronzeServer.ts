// 금은동 rooms: the calls to the server that holds the stones (gsb_* in 20271218400000_gold_silver_bronze_rooms.sql),
// and where this browser keeps its keys. A seat key lets its owner place, read their own pouch and show their own hand;
// the host key lets the host open rounds, run the kill-weight check and place for a seat whose clock ran out. Neither
// lets anyone read another seat's stones.
import { getSupabase } from './supabase';
import { type Stones, actor, inHand } from './goldSilverBronze';
import type { GsbRoom, GsbRoomAction } from './goldSilverBronzeRoom';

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
const seatKeyName = (match: string, seat: number) => `puzzlthink_gsb_key_${match}_${seat}`;
const hostKeyName = (match: string) => `puzzlthink_gsb_host_${match}`;

export type GsbPublicHand = { seat: number; weight: number; auto: boolean; shown: boolean; gold?: number; silver?: number; bronze?: number };
export type GsbPublic = { leader: number | null; voided: boolean; stuck: number | null; hands: GsbPublicHand[] };
export type GsbMine = { gold: number; silver: number; bronze: number; hands: { round: number; gold: number; silver: number; bronze: number; weight: number; auto: boolean }[] };

/** Host: makes the server match and keeps its host key here. */
export async function gsbNewMatch(seats: number): Promise<string | null> {
  const { data } = await rpc<{ match: string; host: string }>('gsb_new', { p_seats: seats });
  if (!data?.match) return null;
  write(hostKeyName(data.match), data.host);
  return data.match;
}
export const gsbHostKey = (match: string) => read(hostKeyName(match));

/** This browser's key for its seat: the one it took before, or a new one (null: someone else holds the seat). */
export async function gsbSeatKey(match: string, seat: number): Promise<string | null> {
  const saved = read(seatKeyName(match, seat));
  if (saved) return saved;
  const { data } = await rpc<string | null>('gsb_take', { p_match: match, p_seat: seat });
  if (data) write(seatKeyName(match, seat), data);
  return data ?? null;
}
export const gsbSavedSeatKey = (match: string, seat: number) => read(seatKeyName(match, seat));

export const gsbOpenRound = (match: string, round: number, leader: number, host: string) =>
  rpc<boolean>('gsb_round', { p_match: match, p_round: round, p_leader: leader, p_host: host });
export const gsbPlace = (match: string, round: number, seat: number, key: string, hand: Stones) =>
  rpc<number>('gsb_place', { p_match: match, p_round: round, p_seat: seat, p_key: key, p_gold: hand.gold, p_silver: hand.silver, p_bronze: hand.bronze });
export const gsbAuto = (match: string, round: number, seat: number, host: string) =>
  rpc<number | null>('gsb_auto', { p_match: match, p_round: round, p_seat: seat, p_host: host });
export const gsbKillCheck = (match: string, round: number, seats: number[], host: string) =>
  rpc<number | null>('gsb_kill_check', { p_match: match, p_round: round, p_seats: seats, p_host: host });
export const gsbReveal = (match: string, round: number, seat: number, key: string) =>
  rpc<Stones & { weight: number } | null>('gsb_reveal', { p_match: match, p_round: round, p_seat: seat, p_key: key });
export const gsbPublic = (match: string, round: number) => rpc<GsbPublic>('gsb_public', { p_match: match, p_round: round });
export const gsbMine = (match: string, seat: number, key: string) => rpc<GsbMine>('gsb_mine', { p_match: match, p_seat: seat, p_key: key });

/** The hand a public row shows, once its owner revealed it. */
export const shownHand = (h: GsbPublicHand): Stones | null =>
  h.shown && h.gold !== undefined && h.silver !== undefined && h.bronze !== undefined ? { gold: h.gold, silver: h.silver, bronze: h.bronze } : null;

/** How long a showdown waits for the owners to show before the rest are mucked. */
export const GSB_REVEAL_MS = 15_000;

/** The calls the host's relay makes (the real ones, or a stand-in server in scripts/gold-silver-bronze/relay-check.ts). */
export type GsbHostApi = {
  newMatch: (seats: number) => Promise<string | null>;
  hostKey: (match: string) => string | null;
  openRound: (match: string, round: number, leader: number, host: string) => Promise<{ data: boolean | null; error: string | null }>;
  publicRound: (match: string, round: number) => Promise<{ data: GsbPublic | null; error: string | null }>;
  killCheck: (match: string, round: number, seats: number[], host: string) => Promise<{ data: number | null; error: string | null }>;
  auto: (match: string, round: number, seat: number, host: string) => Promise<{ data: number | null; error: string | null }>;
};
export const GSB_API: GsbHostApi = { newMatch: gsbNewMatch, hostKey: gsbHostKey, openRound: gsbOpenRound, publicRound: gsbPublic, killCheck: gsbKillCheck, auto: gsbAuto };
export type GsbRelayMemory = { dealing: string | null; opened: string; autoAsked: string };

/**
 * One step of the host's relay: makes the server match, opens each round, and turns what the server says into room
 * actions — a weight when the seat to play has put stones (with the kill-weight check after the first player), the
 * lightest legal hand when a seat's clock runs out, and the shown hands at a showdown (the rest mucked after
 * GSB_REVEAL_MS). Only public facts ever come back from the server here.
 */
export async function gsbHostStep(r: GsbRoom | null, api: GsbHostApi, mem: GsbRelayMemory, dispatch: (a: GsbRoomAction) => void, now = Date.now()) {
  if (!r || r.phase !== 'playing') return;
  if (!r.game) {
    if (r.srv?.match || mem.dealing === r.gid) return;
    mem.dealing = r.gid;
    const match = await api.newMatch(r.seats.length);
    if (match) dispatch({ t: 'deal', match }); else mem.dealing = null;
    return;
  }
  const match = r.srv?.match;
  const host = match ? api.hostKey(match) : null;
  const g = r.game;
  if (!match || !host) return;
  if (g.phase === 'place') {
    const rk = `${match}-${g.round}`;
    if (mem.opened !== rk) {
      const res = await api.openRound(match, g.round, g.leader, host);
      if (res.error || !res.data) return;
      mem.opened = rk;
    }
    const who = actor(g);
    if (who === null) return;
    const pub = await api.publicRound(match, g.round);
    const row = pub.data?.hands.find((h) => h.seat === who);
    if (row) {
      let stuck: number | null = null;
      if (who === g.leader) {
        if (pub.data?.voided) stuck = pub.data.stuck;
        else {
          const k = await api.killCheck(match, g.round, g.order.slice(1), host);
          if (k.error) return;
          stuck = k.data ?? null;
        }
      }
      dispatch({ t: 'srvPlace', seat: who, weight: row.weight, stuck });
      return;
    }
    const late = `${rk}-${who}`;
    if (r.turnSec && now > r.deadline && mem.autoAsked !== late) {
      mem.autoAsked = late;
      await api.auto(match, g.round, who, host);
    }
    return;
  }
  if (g.phase === 'reveal') {
    const pub = await api.publicRound(match, g.round);
    if (!pub.data) return;
    const live = inHand(g);
    const hands: Record<number, Stones> = {};
    for (const h of pub.data.hands) { const hand = shownHand(h); if (hand && live.includes(h.seat)) hands[h.seat] = hand; }
    const all = live.every((s) => hands[s]);
    if (all || now > (r.srv?.revealAt ?? 0) + GSB_REVEAL_MS) dispatch({ t: 'srvReveal', hands, muck: live.filter((s) => !hands[s]) });
  }
}
