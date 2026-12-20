"use client";

import { createPortal } from 'react-dom';

/**
 * A game's end result as a full-screen layer that scrolls, drawn into <body>: the board sections blur what is behind
 * them (backdrop-filter), which turns `position: fixed` inside them into a box the size of the section. Used for the
 * results that used to sit on the board (뒤집기 오목, 모노레일, 나인 멘스 모리스, 스도쿠), so the result's medium ad fits above
 * 다시 하기 (ResultAd). `style` carries the game's accent variables (accentVars), which <body> does not have. Render it
 * only once the game is over (client side), never on the server.
 */
export default function ResultLayer({ style, tint = 'bg-black/60', ink = 'text-white', inline, children }: {
  style?: React.CSSProperties; tint?: string; ink?: string; children: React.ReactNode;
  /** Instead, a box on the board with these classes (a round's result mid-match, which carries no ad). */
  inline?: string | false;
}) {
  if (inline) return <div className={inline}>{children}</div>;
  return createPortal(
    <div style={style} className={`fixed inset-0 z-50 flex flex-col items-center overflow-y-auto overscroll-contain p-4 backdrop-blur-[2px] [&>*]:my-auto [&>*]:shrink-0 ${ink} ${tint}`}>
      {children}
    </div>,
    document.body,
  );
}
