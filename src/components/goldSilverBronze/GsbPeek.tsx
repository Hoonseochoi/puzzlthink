"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, LockKeyhole } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { Piece } from '@/components/CompetitionBoard';
import { SageToken } from '@/components/SageToken';
import type { GsbLevel } from '@/lib/goldSilverBronzeAi';
import { GSB_PEEK, type GsbPeekError, buyGsbPeek, peekSplit } from '@/lib/goldSilverBronzePeek';
import type { GsbRoom } from '@/lib/goldSilverBronzeRoom';
import { newNonce } from '@/lib/moItemsApi';
import { type Wallet, periodPieces, useWallet, walletChanged } from '@/lib/pieceWallet';
import { markSignupSource } from '@/lib/signupSource';
import type { GsbCopy } from './copy';

/** What the table needs to cover the opponents' counting and to open it. */
export type GsbPeek = {
  /** The opponents' counting is covered right now. */
  covered: boolean;
  /** Opened with the item in this match. */
  opened: boolean;
  signedIn: boolean;
  ready: boolean;
  wallet: Wallet | null;
  busy: boolean;
  error: GsbPeekError | null;
  buy: () => void;
  signIn: () => void;
};

/**
 * 어려움 AI match: the opponents' counting stays covered until the member opens it for this match (2, tokens first).
 * `covers` is false everywhere else (normal, one phone, tutorial, rooms): then nothing is covered and nothing is sold.
 * The game being over uncovers everything (the result shows every pouch anyway).
 */
export function useGsbPeek(room: GsbRoom | null, covers: boolean, level: GsbLevel): GsbPeek | null {
  const { user, ready, signIn } = useAuth();
  const signedIn = !!user;
  const wallet = useWallet(covers && signedIn);
  const [openedGid, setOpenedGid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<GsbPeekError | null>(null);
  // One nonce per confirmed tap, kept across a network retry, so a lost answer never charges twice.
  const nonce = useRef<string | null>(null);
  const gid = room?.gid ?? null;
  const g = room?.game ?? null;
  const move = room?.last?.n ?? 0;
  useEffect(() => { nonce.current = null; const id = window.setTimeout(() => setError(null), 0); return () => window.clearTimeout(id); }, [gid]);
  useEffect(() => { if (!error) return; const id = window.setTimeout(() => setError(null), 4000); return () => window.clearTimeout(id); }, [error]);

  const buy = useCallback(async () => {
    if (!gid || busy) return;
    setBusy(true); setError(null);
    nonce.current ??= newNonce();
    const res = await buyGsbPeek(gid, level, move, nonce.current);
    setBusy(false);
    if (res.ok || res.wallet) walletChanged();
    if (!res.ok) { setError(res.error ?? 'network'); if (res.error !== 'network') nonce.current = null; return; }
    nonce.current = null;
    setOpenedGid(gid);
  }, [gid, busy, level, move]);

  if (!covers || !room) return null;
  const opened = !!gid && openedGid === gid;
  const over = room.phase === 'finished' || !g || g.phase === 'gameOver';
  return {
    covered: !opened && !over, opened, signedIn, ready, wallet, busy, error,
    buy: () => { void buy(); },
    signIn: () => { markSignupSource('gold_silver_bronze'); void signIn(); },
  };
}

/** The lock over the 추리 노트: what is covered, the price and the wallet, then a confirm before anything is spent. */
export function GsbPeekPanel({ peek, t }: { peek: GsbPeek; t: GsbCopy }) {
  const p = t.peek;
  const [confirm, setConfirm] = useState(false);
  const w = peek.wallet;
  const split = peekSplit(w);
  const cost = p.cost(split.tokens, split.pieces);
  const short = !!w && w.pieces < GSB_PEEK.price;
  return (
    <div className="relative z-10 rounded-[14px] border border-(--accent)/55 bg-[#17130a]/95 p-3 shadow-[0_0_30px_rgba(0,0,0,.6)]" data-testid="gsb-peek">
      <p className="flex items-center gap-1.5 text-[13px] font-black text-(--accent)"><LockKeyhole size={14} />{p.title}</p>
      <p className="mt-1 break-keep text-[11.5px] leading-[1.5] text-white/70">{p.lead}</p>
      {!peek.signedIn ? (
        peek.ready && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[10px] border border-white/10 bg-black/40 px-2.5 py-2">
            <span className="flex items-center gap-1.5 text-[12px] font-bold text-white/80"><LockKeyhole size={12} />{p.signin}</span>
            <button type="button" onClick={peek.signIn} className="h-9 shrink-0 rounded-[9px] bg-(--accent) px-3.5 text-[12.5px] font-black text-(--accent-ink)">{p.signInBtn}</button>
          </div>
        )
      ) : (
        <>
          <div className="mt-2.5 flex items-center justify-between gap-2 font-mono text-[11px] font-bold text-white/60">
            <span>{p.held}</span>
            <span className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-[#d9c4ff]"><SageToken size={13} />{p.token} <b>{w ? w.tokens : '·'}</b></span>
              <span className="flex items-center gap-1 text-white/85"><Piece size={11} />{p.piece} <b>{w ? periodPieces(w) : '·'}</b></span>
            </span>
          </div>
          {confirm && !short ? (
            <div className="mt-2 rounded-[10px] border border-(--accent)/40 bg-(--accent)/10 p-2.5">
              <p className="break-keep text-[12.5px] font-bold leading-snug text-white">{p.confirmQ(cost)}</p>
              <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
                <button type="button" onClick={() => setConfirm(false)} disabled={peek.busy} className="h-11 rounded-[10px] border border-white/15 bg-white/5 px-4 text-[13px] font-bold text-white/75">{p.cancel}</button>
                <button type="button" onClick={peek.buy} disabled={peek.busy} data-testid="gsb-peek-confirm"
                  className="flex h-11 items-center justify-center gap-1.5 rounded-[10px] bg-(--accent) text-[14px] font-black text-(--accent-ink) shadow-[0_0_20px_var(--accent-glow)] disabled:opacity-60">
                  {peek.busy ? <><Loader2 size={15} className="animate-spin" />{p.busy}</> : p.confirm}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirm(true)} disabled={!w || short} data-testid="gsb-peek-open"
              className="mt-2 flex h-12 w-full flex-col items-center justify-center rounded-[11px] bg-(--accent) font-black text-(--accent-ink) shadow-[0_0_20px_var(--accent-glow)] disabled:bg-white/10 disabled:text-white/35 disabled:shadow-none">
              <span className="text-[14px] leading-tight">{p.cta}</span>
              <span className="text-[10px] font-bold leading-tight opacity-75">{split.tokens ? <span className="inline-flex items-center gap-0.5"><SageToken size={10} />{cost}</span> : cost}</span>
            </button>
          )}
          <p className="mt-1.5 break-keep text-[10.5px] leading-[1.45] text-white/50">{short ? <b className="text-[#ffb3a0]">{p.funds}</b> : p.costLine(cost)}</p>
          {peek.error && <p className="mt-1 break-keep text-[11px] font-bold text-[#ff8a7a]">{p.errors[peek.error]}</p>}
          <p className="mt-1.5 break-keep text-[10px] leading-[1.45] text-white/40">{p.excluded}</p>
        </>
      )}
    </div>
  );
}
