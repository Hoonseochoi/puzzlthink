import { useId, type CSSProperties } from 'react';
import './hell.css';
import { flames } from './HellIcons';

const OUT = flames(100, 100, 47, 18, [44, 24, 34, 20], 0.2, 0.62), IN = flames(100, 100, 47, 22, [20, 12, 16], -0.16, 0.6);
const HUES = ['#ffcf4d', '#ff7a2e', '#ff3b52', '#ff2f92', '#b05bff', '#5a7bff'];

/** The hell page's emblem: a glossy black stone with burning eyes in front of a turning corona. `size` is the stone's own diameter. */
export default function Eclipse({ size, className = '' }: { size: number | string; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={`hx-eclipse ${className}`} style={{ '--d': typeof size === 'number' ? `${size}px` : size } as CSSProperties} aria-hidden>
      <span className="hx-corona" />
      <svg className="hx-flames" viewBox="0 0 200 200">{OUT.map((d, i) => <path key={i} d={d} fill={HUES[Math.floor(i / 3)]} opacity=".92" />)}</svg>
      <svg className="hx-flames back" viewBox="0 0 200 200"><path d={IN.join('')} fill="#fff0bd" opacity=".95" /></svg>
      <svg className="hx-stone" viewBox="0 0 100 100">
        <defs>
          <radialGradient id={`${id}s`} cx=".34" cy=".26" r=".88"><stop stopColor="#7c7096" /><stop offset=".3" stopColor="#2a2040" /><stop offset=".72" stopColor="#0b0714" /><stop offset="1" stopColor="#020104" /></radialGradient>
          <linearGradient id={`${id}r`} x1=".1" y1="0" x2=".85" y2="1"><stop stopColor="#fffbe0" /><stop offset=".45" stopColor="#ffb52e" /><stop offset=".8" stopColor="#ff3f7a" /><stop offset="1" stopColor="#a05bff" /></linearGradient>
          <linearGradient id={`${id}e`} x2="0" y2="1"><stop stopColor="#fff" /><stop offset=".42" stopColor="#ffdb6b" /><stop offset="1" stopColor="#ff4a2e" /></linearGradient>
        </defs>
        <circle cx="50" cy="50" r="49" fill={`url(#${id}s)`} />
        <circle cx="50" cy="50" r="48" fill="none" stroke={`url(#${id}r)`} strokeWidth="2.2" />
        <ellipse cx="32" cy="20" rx="14" ry="5.4" fill="#fff" opacity=".6" transform="rotate(-32 32 20)" />
        <g className="hx-lids">
          <path d="M22 41Q37 41 47 54.5Q36.5 63 26.5 58Q20.5 53 22 41ZM78 41Q63 41 53 54.5Q63.5 63 73.5 58Q79.5 53 78 41Z" fill={`url(#${id}e)`} />
          <path d="M25.6 44.6Q34 45.6 39.6 51M74.4 44.6Q66 45.6 60.4 51" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

const EMBERS: [string, number, number, number, string, number][] = [
  ['6%', 5, 7.5, 0, '#ffd98a', 30], ['17%', 4, 9, 3.2, '#ff8f5a', -18], ['29%', 6, 8, 5.4, '#ff7ab0', 34], ['43%', 3, 10, 1.6, '#ffe9b0', -26], ['58%', 5, 8.4, 4.4, '#ffd98a', 22], ['70%', 4, 7, 2.3, '#b79bff', -30], ['83%', 6, 9.4, 6, '#ff9f5a', 26], ['93%', 4, 8, .8, '#8fc4ff', -22],
];
/** Sparks rising from the bottom of the box they are in (the box is `relative overflow-hidden`). */
export const Embers = ({ n = EMBERS.length }: { n?: number }) => (
  <span aria-hidden>{EMBERS.slice(0, n).map(([left, s, t, w, c, x]) => <i key={left} className="hx-ember" style={{ left, '--s': `${s}px`, '--t': `${t}s`, '--w': `${w}s`, '--c': c, '--x': `${x}px` } as CSSProperties} />)}</span>
);

/** The ray burst behind a hell game's picture, in the card's flame colour. */
const BURST = flames(100, 100, 44, 14, [52, 30, 42], 0.12, 0.5).join('');
export const Burst = () => <svg className="hx-burst" viewBox="0 0 200 200" aria-hidden><path d={BURST} fill="currentColor" /></svg>;
