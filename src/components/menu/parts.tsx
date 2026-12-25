"use client";

// What the phone menu's layouts share: the card, the focus ring, a titled section and the small link in its title.
import { useId, type ReactNode } from 'react';

export const CARD = 'rounded-[20px] bg-white ring-1 ring-black/[.07]';
export const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-[#17201e]';
/** "전체 보기 ›" at the end of a section's title: 44px to touch, without making the title taller. */
export const MORE = `-my-2.5 flex min-h-11 items-center gap-0.5 rounded-lg px-1 text-[12.5px] font-extrabold tracking-[-0.02em] text-black/60 ${FOCUS}`;

export function Section({ title, note, action, children }: { title: string; note?: ReactNode; action?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mt-5">
      <div className="mb-2 flex min-h-6 items-center gap-2 px-1">
        <h2 id={id} className="text-[16px] font-black leading-6 tracking-[-0.05em]">{title}</h2>
        {note && <span className="text-[12px] font-extrabold tracking-[-0.02em] text-black/60">{note}</span>}
        {action && <span className="ml-auto">{action}</span>}
      </div>
      {children}
    </section>
  );
}
