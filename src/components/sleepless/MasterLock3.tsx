"use client";

// EP.3: the four-plate cabinet. The plates sit round the door from top to bottom and are pressed in ANY order — that
// is the point of the thing, and the record it keeps of the order somebody pressed them matters later. Each plate is
// its own lock, so nothing is gated here: this is the face of them, with the lamp in the door frame that lights only
// when all four are in. What each plate is called comes from the server (Ep3Reveal.steps); this file holds no answers.
import { Check, Lock } from 'lucide-react';
import { play } from '@/lib/missingStudy/sfx';

const GOLD = '#d4b06a';

export type Plate3 = { id: string; label: string; note?: string; solved: boolean; open: boolean; met?: boolean };

export default function MasterLock3({ plates, onOpen }: { plates: Plate3[]; onOpen: (id: string) => void }) {
  if (!plates.length) return null;
  const lit = plates.every((p) => p.solved);
  // The plates are on the door in the picture, and that is where they are met. Until the player has pressed one
  // there, this panel is only a tally — a lamp, a name and a pip for each plate — so the way into the cabinet is the
  // cabinet, not a list of four buttons sitting under it. A plate pressed once earns its row here afterwards, the
  // same way a room's other rows do, and a plate already in keeps its check whether or not it was met here.
  const rows = plates.filter((p) => p.met || p.solved);
  return (
    <section data-master-lock className="rounded-2xl bg-[#1a1309] p-3 ring-1 ring-[#d4b06a]/25">
      <div className="flex items-center gap-2 px-0.5">
        <span className="h-2.5 w-2.5 rounded-full transition-colors" style={{ background: lit ? '#ffe29a' : '#3a2f1c', boxShadow: lit ? '0 0 10px #ffe29a' : 'none' }} />
        <h2 className="flex-1 text-[14px] font-black" style={{ color: GOLD }}>마스터 락</h2>
        {rows.length === 0 && <span className="flex items-center gap-1" aria-hidden>
          {plates.map((p) => <span key={p.id} className="h-1.5 w-1.5 rounded-full" style={{ background: p.solved ? GOLD : '#3a2f1c' }} />)}
        </span>}
        <p className="text-[11px] font-bold text-white/45">{plates.filter((p) => p.solved).length} / {plates.length}</p>
      </div>
      <div className={`grid gap-1.5 ${rows.length ? 'mt-2.5' : ''}`}>
        {rows.map((p) => {
          const i = plates.indexOf(p);
          return (
          <button key={p.id} type="button" data-plate={p.id} disabled={!p.open && !p.solved} onClick={() => { play('tap'); onOpen(p.id); }}
            className={`ms-press flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left ring-1 disabled:opacity-45 ${p.solved ? 'bg-[#2a2010] ring-[#d4b06a]/45' : 'bg-[#241b0e] ring-white/10'}`}>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-black" style={{ background: p.solved ? GOLD : '#3a2f1c', color: p.solved ? '#1d160f' : GOLD, fontSize: 12 }}>
              {p.solved ? <Check size={15} /> : i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-black" style={{ color: p.solved ? GOLD : '#efe3c8' }}>{p.label}</span>
              {p.note && <span className="block truncate text-[11px] font-bold text-white/40">{p.note}</span>}
            </span>
            {!p.open && !p.solved && <Lock size={13} className="shrink-0 text-white/30" />}
          </button>
          );
        })}
      </div>
      {lit && <p className="mt-2 px-0.5 text-[11.5px] font-black" style={{ color: '#ffe29a' }}>문틀의 등이 켜졌어요.</p>}
    </section>
  );
}
