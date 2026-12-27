// How a 지역대전 board was touched: counts and spreads only (no positions, no times of day), kept per run and sent once
// when the board is solved (rw_input_note, 20280101003900_rw_input_notes.sql). It never decides a run by itself.
import { type RefObject, useCallback, useEffect, useRef } from 'react';
import { getSupabase } from '@/lib/supabase';

type Tally = { down: number; mouse: number; touch: number; pen: number; synth: number; bare: number; part: number; moves: number[]; press: number[] };
const KEEP = 600; // samples kept per list
const fresh = (): Tally => ({ down: 0, mouse: 0, touch: 0, pen: 0, synth: 0, bare: 0, part: 0, moves: [], press: [] });
const keyOf = (run: string) => `puzzlthink_rw_input_${run}`;

const spread = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map((q) => Math.round(s[Math.floor(q * (s.length - 1))] ?? 0));
};

/** Watches the presses inside `box` while `on`; `send` posts the summary (never throws, never waited for). */
export function useInputNote(run: string, box: RefObject<HTMLElement | null>, on: boolean) {
  const tally = useRef<Tally>(fresh());
  const sent = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!on || !el) return;
    // a reload carries on from what the page had counted
    try {
      const kept = JSON.parse(sessionStorage.getItem(keyOf(run)) ?? 'null') as Tally | null;
      if (kept && Array.isArray(kept.moves) && Array.isArray(kept.press)) tally.current = { ...fresh(), ...kept, part: (kept.part ?? 0) + 1 };
    } catch { /* optional */ }
    let moved = 0, lastDown = -Infinity;
    const open = new Map<number, number>();
    const down = (e: PointerEvent) => {
      const s = tally.current;
      s.down++; lastDown = e.timeStamp; open.set(e.pointerId, e.timeStamp);
      if (!e.isTrusted) s.synth++;
      if (e.pointerType === 'touch') s.touch++; else if (e.pointerType === 'pen') s.pen++;
      else { s.mouse++; if (s.moves.length < KEEP) s.moves.push(moved); }
      moved = 0;
    };
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') moved++; };
    const up = (e: PointerEvent) => {
      const at = open.get(e.pointerId);
      if (at === undefined) return;
      open.delete(e.pointerId); moved = 0; // a drag is not travel to the next press
      if (tally.current.press.length < KEEP) tally.current.press.push(e.timeStamp - at);
    };
    const drop = (e: PointerEvent) => { open.delete(e.pointerId); };
    // a click no press came before: a key, or a script
    const click = (e: MouseEvent) => { if (e.detail === 0 && e.timeStamp - lastDown > 1000) { tally.current.bare++; if (!e.isTrusted) tally.current.synth++; } };
    const keep = () => { try { if (!sent.current) sessionStorage.setItem(keyOf(run), JSON.stringify(tally.current)); } catch { /* optional */ } };
    el.addEventListener('pointerdown', down, true);
    el.addEventListener('click', click, true);
    window.addEventListener('pointermove', move, { capture: true, passive: true });
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', drop, true);
    window.addEventListener('pagehide', keep);
    return () => {
      el.removeEventListener('pointerdown', down, true); el.removeEventListener('click', click, true);
      window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', drop, true); window.removeEventListener('pagehide', keep);
    };
  }, [run, box, on]);

  return useCallback(() => {
    if (sent.current) return;
    sent.current = true;
    const s = tally.current;
    const note = {
      v: 1, auto: navigator.webdriver ? 1 : 0, down: s.down, mouse: s.mouse, touch: s.touch, pen: s.pen, synth: s.synth, bare: s.bare, part: s.part,
      moves: spread(s.moves), press: spread(s.press),
    };
    try { sessionStorage.removeItem(keyOf(run)); } catch { /* optional */ }
    void Promise.resolve(getSupabase()?.rpc('rw_input_note', { p_run: run, p_note: note })).catch(() => {});
  }, [run]);
}
