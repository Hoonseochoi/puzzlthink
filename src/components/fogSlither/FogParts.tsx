// 안개 슬리더 pieces: the keeper (a black go stone carrying a lamp, the house style), the lamp used for lives, the sky
// behind the board (night lake → dawn), and the small tile for the home and ORIGINAL cards.
import type { CSSProperties } from 'react';

export const FOG_ACCENT = '#ffb547';
export const FOG_INK = '#1a1206';

/** A lamp (one life). `out` = blown out. */
export function Lamp({ out = false, size = 22, className = '' }: { out?: boolean; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 28" width={size} height={size * 28 / 24} className={className} aria-hidden>
      <path d="M12 1.5 V4" stroke={out ? '#5b6678' : '#c9a46a'} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M7.5 4.5 h9 l-1 2 h-7z" fill={out ? '#4a5466' : '#8a6a3a'} />
      <path d="M7 6.5 h10 l1.2 13.5 a2 2 0 0 1-2 2.2 H7.8 a2 2 0 0 1-2-2.2z" fill={out ? 'rgba(120,132,152,0.25)' : 'rgba(255,214,140,0.28)'} stroke={out ? '#5b6678' : '#d9a85a'} strokeWidth="1.2" />
      {!out && <>
        <ellipse cx="12" cy="14.5" rx="6.5" ry="7.5" fill="#ffb547" opacity="0.28" />
        <path d="M12 9.2 c2.1 2.4 2.9 4 2.9 5.6 a2.9 2.9 0 0 1-5.8 0 c0-1.6.8-3.2 2.9-5.6z" fill="#ffcf7a" />
        <path d="M12 12 c1 1.2 1.4 2 1.4 2.8 a1.4 1.4 0 0 1-2.8 0 c0-.8.4-1.6 1.4-2.8z" fill="#fff4d6" />
      </>}
      {out && <path d="M12 12.5 c.6 1 .2 2-.4 2.6 M12.6 10.6 c-.8.9-.5 1.6 0 2" stroke="#7d889b" strokeWidth=".9" fill="none" strokeLinecap="round" />}
      <path d="M6.6 22.2 h10.8 v1.6 a1.4 1.4 0 0 1-1.4 1.4 H8 a1.4 1.4 0 0 1-1.4-1.4z" fill={out ? '#4a5466' : '#8a6a3a'} />
    </svg>
  );
}

/** The keeper: a black go stone with two eyes, holding a lamp on a pole. */
export function Keeper({ size = 64, lit = true, className = '', style }: { size?: number; lit?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id="fog-stone" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#4a5160" /><stop offset="0.55" stopColor="#1a1d24" /><stop offset="1" stopColor="#07080b" /></radialGradient>
        <radialGradient id="fog-halo"><stop offset="0" stopColor="#ffcf7a" stopOpacity="0.75" /><stop offset="1" stopColor="#ffb547" stopOpacity="0" /></radialGradient>
      </defs>
      {lit && <circle cx="58" cy="26" r="20" fill="url(#fog-halo)" />}
      <ellipse cx="34" cy="70" rx="20" ry="4" fill="rgba(0,0,0,0.28)" />
      <path d="M48 64 L56 20" stroke="#6b5232" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M56 20 q4 -3 7 1" stroke="#6b5232" strokeWidth="2" fill="none" strokeLinecap="round" />
      <g className={lit ? 'fog-sway' : undefined} style={{ transformOrigin: '63px 21px' }}>
        <path d="M63 21 v3" stroke="#c9a46a" strokeWidth="1.2" />
        <path d="M59.5 24 h7 l1 10 a1.6 1.6 0 0 1-1.6 1.8 h-5.8 a1.6 1.6 0 0 1-1.6-1.8z" fill={lit ? 'rgba(255,214,140,0.4)' : 'rgba(120,132,152,0.3)'} stroke={lit ? '#d9a85a' : '#5b6678'} strokeWidth="1.1" />
        {lit && <path d="M63 26.5 c1.5 1.8 2 3 2 4.1 a2 2 0 0 1-4 0 c0-1.1.5-2.3 2-4.1z" fill="#fff1c9" />}
      </g>
      <ellipse cx="34" cy="48" rx="22" ry="20" fill="url(#fog-stone)" />
      <ellipse cx="27" cy="38" rx="7" ry="4" fill="rgba(255,255,255,0.13)" transform="rotate(-24 27 38)" />
      <ellipse cx="29" cy="49" rx="2.6" ry="3.4" fill="#f4f1e8" />
      <ellipse cx="41" cy="49" rx="2.6" ry="3.4" fill="#f4f1e8" />
      <circle cx="29.6" cy="49.8" r="1.3" fill="#111" />
      <circle cx="41.6" cy="49.8" r="1.3" fill="#111" />
      <path d="M50 52 q4 2 2 9" stroke="#1a1d24" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** The game's wordmark: 안개 슬리더 with the dot of 'i'/stroke picked out as a lamp. */
export function FogWordmark({ en, night = true, className = '' }: { en: boolean; night?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-2 font-black tracking-[-0.04em] ${className}`}>
      <span className={`bg-clip-text text-transparent ${night ? 'bg-[linear-gradient(180deg,#fff7e6_0%,#ffd38a_55%,#d38a2c_100%)]' : 'bg-[linear-gradient(180deg,#d98a1f_0%,#9a4f05_100%)]'}`}>{en ? 'Fog' : '안개'}</span>
      <span className={night ? 'text-[#dfe7f2]' : 'text-[#1d2a3a]'}>{en ? 'Slither' : '슬리더'}</span>
    </span>
  );
}

/** The sky behind the game: night lake with drifting mist (night) or a pale misty dawn; warmer when `dawn` (cleared). */
export function FogSky({ look, sunrise = false }: { look: 'night' | 'dawn'; sunrise?: boolean }) {
  const night = look === 'night';
  const STARS = [[8, 9], [17, 22], [27, 6], [38, 15], [49, 4], [61, 12], [72, 7], [83, 18], [92, 5], [12, 30], [66, 26], [44, 28], [88, 31]];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
      <div className="absolute inset-0 transition-[background] duration-[2400ms]" style={{
        background: sunrise
          ? (night ? 'linear-gradient(180deg,#1b2440 0%,#4a3c5e 38%,#c97a5c 70%,#ffcf96 100%)' : 'linear-gradient(180deg,#fde6cf 0%,#ffe9d2 40%,#fff4e6 100%)')
          : (night ? 'linear-gradient(180deg,#070c17 0%,#0b1324 45%,#102035 100%)' : 'linear-gradient(180deg,#e4ebf2 0%,#eef1f4 45%,#f6efe6 100%)'),
      }} />
      {night && !sunrise && STARS.map(([x, y], i) => (
        <span key={i} className="fog-twinkle absolute h-[2px] w-[2px] rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.7) % 3.6}s` }} />
      ))}
      {/* the far shore and the water line */}
      <svg className="absolute inset-x-0 bottom-0 h-[42%] w-full" viewBox="0 0 400 160" preserveAspectRatio="none">
        <path d="M0 70 C40 58 70 66 110 54 S180 40 220 52 S300 62 340 48 S390 52 400 50 V160 H0z" fill={night ? (sunrise ? '#2a2b45' : '#0d182a') : (sunrise ? '#e8c9b0' : '#d9e1ea')} opacity="0.9" />
        <path d="M0 88 C60 82 120 92 200 86 S330 80 400 88 V160 H0z" fill={night ? (sunrise ? '#3b3a5a' : '#0f1f33') : (sunrise ? '#f3dcc6' : '#e3e9ef')} />
      </svg>
      {/* low mist bands drifting */}
      <div className="absolute inset-x-0 bottom-[18%] h-24 overflow-hidden opacity-60">
        <div className="fog-drift flex h-full w-[200%]">
          {[0, 1].map((k) => (
            <div key={k} className="h-full w-1/2" style={{ background: `radial-gradient(40% 60% at 25% 60%, ${night ? 'rgba(170,190,220,0.18)' : 'rgba(255,255,255,0.8)'}, transparent 70%), radial-gradient(35% 50% at 70% 40%, ${night ? 'rgba(170,190,220,0.14)' : 'rgba(255,255,255,0.7)'}, transparent 70%)` }} />
          ))}
        </div>
      </div>
      {sunrise && <div className="absolute bottom-[30%] left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-[#ffcf8a] opacity-60 blur-3xl transition-opacity duration-[2400ms]" />}
    </div>
  );
}

/** A small board for cards (home, ORIGINAL, game list): a fixed sample, fog over most of it, a few lamps lit. */
export function FogTile({ className = '' }: { className?: string }) {
  // a hand-made 5×5 sample (not from the pool)
  const lit: [number, number, number, number][] = [[0.5, 1.5, 1.5, 1.5], [1.5, 1.5, 1.5, 2.5], [1.5, 2.5, 2.5, 2.5], [2.5, 2.5, 2.5, 1.5], [2.5, 1.5, 3.5, 1.5]];
  const nums: [number, number, string][] = [[1, 2, '3'], [2, 1, '1'], [3, 2, '2'], [2, 3, '0']];
  return (
    <svg viewBox="0 0 6 6" className={className} aria-hidden>
      <defs>
        <linearGradient id="fog-tile-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c1a2c" /><stop offset="1" stopColor="#13283f" /></linearGradient>
        <radialGradient id="fog-tile-mist" cx="0.7" cy="0.75" r="0.75"><stop offset="0.25" stopColor="#c9d6e6" stopOpacity="0.85" /><stop offset="1" stopColor="#c9d6e6" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="6" height="6" fill="url(#fog-tile-bg)" />
      {nums.map(([x, y, v]) => <text key={`${x}${y}`} x={x + 0.5} y={y + 0.55} textAnchor="middle" dominantBaseline="middle" fontSize="0.6" fontWeight="700" fill="#f3efe4" fontFamily="Georgia, serif">{v}</text>)}
      <rect width="6" height="6" fill="url(#fog-tile-mist)" />
      <ellipse cx="4.6" cy="1.2" rx="1.6" ry="0.8" fill="#c9d6e6" opacity="0.35" />
      {lit.map(([x1, y1, x2, y2], i) => <line key={`g${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffb547" strokeOpacity="0.3" strokeWidth="0.3" strokeLinecap="round" />)}
      {lit.map(([x1, y1, x2, y2], i) => <line key={`l${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff1c9" strokeWidth="0.09" strokeLinecap="round" />)}
      {Array.from({ length: 36 }, (_, i) => <circle key={i} cx={(i % 6) + 0.5} cy={Math.floor(i / 6) + 0.5} r="0.05" fill="#7b8fae" />)}
      {[[0.5, 1.5], [1.5, 1.5], [1.5, 2.5], [2.5, 2.5], [2.5, 1.5], [3.5, 1.5]].map(([x, y]) => <circle key={`d${x}${y}`} cx={x} cy={y} r="0.08" fill="#fff1c9" />)}
    </svg>
  );
}

/**
 * Safe tap's confirm row under the board: the candidate edges settle only from here (or a second tap on one). A miss
 * costs a lamp, so nothing is settled by one stray touch. Holds its height while empty, so the tools don't jump.
 */
export function FogConfirmBar({ count, mark, label, cancel, hint, onConfirm, onCancel, dawn = false }: {
  count: number; mark: 'line' | 'cross'; label: string; cancel: string; hint: string; onConfirm: () => void; onCancel: () => void; dawn?: boolean;
}) {
  const on = count > 0;
  return (
    <div className="mt-2 grid min-h-11 grid-cols-[1fr_auto] gap-1.5" data-testid="fog-confirm">
      {on ? <>
        <button type="button" onClick={onConfirm}
          className="flex items-center justify-center gap-2 rounded-[12px] bg-[#ffb547] px-3 py-2.5 text-[13.5px] font-black text-[#1a1206] shadow-[0_0_18px_rgba(255,181,71,.35)] active:scale-[.98]">
          {mark === 'line' ? <span className="block h-[3px] w-5 rounded-full bg-current" /> : <span aria-hidden className="text-base leading-none">✕</span>}
          {label}{count > 1 ? ` · ${count}` : ''}
        </button>
        <button type="button" onClick={onCancel} className={`rounded-[12px] px-3.5 text-[12.5px] font-bold ring-1 ${dawn ? 'text-[#3c5470] ring-[#3c5470]/25' : 'text-white/70 ring-white/15'}`}>{cancel}</button>
      </> : <p className={`col-span-2 flex items-center justify-center break-keep rounded-[12px] border border-dashed px-3 text-center text-[11.5px] font-bold ${dawn ? 'border-[#3c5470]/25 text-[#3c5470]/70' : 'border-white/12 text-white/45'}`}>{hint}</p>}
    </div>
  );
}
