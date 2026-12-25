// The study, drawn in code in the manner of an anime background: a 100 × 150 portrait scene (the hotspots in
// episode1.ts use the same coordinates). Night and rain; a cool moonlight shaft from the window crosses a warm desk
// lamp; damask wallpaper over panelled wainscot, a perspective floor, cast shadows under every object, film grain.
import { useId } from 'react';
import { say } from '@/lib/missingStudy/say';

const INK = '#1f150f';

export function StudyArt({ lampOn = true, boxOpen = false, drawerOpen = true }: { lampOn?: boolean; boxOpen?: boolean; drawerOpen?: boolean }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${u}`;
  const url = (n: string) => `url(#${id(n)})`;
  return (
    <svg viewBox="0 0 100 150" className="block h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <defs>
        <linearGradient id={id('wall')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#25302a" /><stop offset=".7" stopColor="#2f3a31" /><stop offset="1" stopColor="#222a24" /></linearGradient>
        <pattern id={id('damask')} width="8" height="10" patternUnits="userSpaceOnUse">
          <path d="M4 1 C6 3 6 5 4 6 C2 5 2 3 4 1 Z M4 6 C5 7.5 5 8.6 4 9.6 C3 8.6 3 7.5 4 6 Z M0 5 C1 4 1.6 4 2 5 C1.6 6 1 6 0 5 Z M8 5 C7 4 6.4 4 6 5 C6.4 6 7 6 8 5 Z" fill="#3c4a3f" opacity=".55" />
        </pattern>
        <linearGradient id={id('wood')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5d3a22" /><stop offset="1" stopColor="#3b2414" /></linearGradient>
        <linearGradient id={id('floor')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3c2616" /><stop offset=".5" stopColor="#4d311d" /><stop offset="1" stopColor="#2a190d" /></linearGradient>
        <linearGradient id={id('night')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1428" /><stop offset="1" stopColor="#24405f" /></linearGradient>
        <linearGradient id={id('shaft')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fc8ff" stopOpacity=".22" /><stop offset="1" stopColor="#9fc8ff" stopOpacity="0" /></linearGradient>
        <radialGradient id={id('lamp')} cx=".5" cy=".3" r=".7"><stop offset="0" stopColor="#ffd88a" stopOpacity=".75" /><stop offset=".45" stopColor="#ffab4a" stopOpacity=".22" /><stop offset="1" stopColor="#ff9a3a" stopOpacity="0" /></radialGradient>
        <radialGradient id={id('vig')} cx=".42" cy=".55" r=".78"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".62" /></radialGradient>
        <linearGradient id={id('shelfIn')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#120a05" /><stop offset=".35" stopColor="#2a180c" /><stop offset="1" stopColor="#1a0f07" /></linearGradient>
        <filter id={id('blur')} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4" /></filter>
        <filter id={id('grain')} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="7" />
          <feColorMatrix values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .5 0" />
        </filter>
      </defs>

      {/* ── wall: damask, crown moulding, wainscot panels ── */}
      <rect width="100" height="104" fill={url('wall')} />
      <rect width="100" height="86" fill={url('damask')} />
      <rect width="100" height="3" fill="#4a3424" /><rect y="3" width="100" height=".8" fill="#6b4a33" /><rect y="3.8" width="100" height=".6" fill="#120c08" opacity=".6" />
      <rect y="84" width="100" height="1.6" fill="#6b4a33" /><rect y="85.6" width="100" height="18.4" fill="#3a2516" />
      {[2, 22, 42, 62, 82].map((x) => <rect key={x} x={x} y="88" width="16" height="13" rx=".4" fill="none" stroke="#5a3b25" strokeWidth=".5" />)}
      <rect y="101.5" width="100" height="2.5" fill="#24160c" />

      {/* ── floor in perspective, rug ── */}
      <rect y="104" width="100" height="46" fill={url('floor')} />
      {[-60, -30, -10, 10, 30, 50, 70, 90, 110, 130, 160].map((x) => <path key={x} d={`M ${50 + (x - 50) * 0.42} 104 L ${x} 150`} stroke="#1c1008" strokeWidth=".35" opacity=".8" />)}
      {[109, 116, 125, 137].map((y) => <path key={y} d={`M 0 ${y} L 100 ${y}`} stroke="#1c1008" strokeWidth=".25" opacity=".5" />)}
      <path d="M 10 128 L 90 128 L 98 146 L 2 146 Z" fill="#6e2a25" />
      <path d="M 13 130 L 87 130 L 94 144 L 6 144 Z" fill="none" stroke="#c9934e" strokeWidth=".5" />
      <path d="M 16 132 L 84 132 L 90 142 L 10 142 Z" fill="none" stroke="#c9934e" strokeWidth=".3" strokeDasharray="1 .8" />
      {[30, 50, 70].map((x) => <path key={x} d={`M ${x} 133.5 l 2 4 l -2 4 l -2 -4 Z`} fill="#c9934e" opacity=".5" />)}

      {/* ── window: rain, moon, the empty garage; a cool light shaft onto the floor ── */}
      <path d="M 9 37 L 37 37 L 58 150 L -14 150 Z" fill={url('shaft')} />
      <rect x="6" y="6" width="34" height="32" rx=".6" fill="#3d2717" />
      <rect x="8" y="8" width="30" height="28" fill={url('night')} />
      <circle cx="31" cy="14" r="5" fill="#cfe0ff" opacity=".18" filter={url('blur')} />
      <circle cx="31" cy="14" r="2.4" fill="#eef3ff" />
      <path d="M 8 30 L 16 26 L 24 28 L 38 23 L 38 36 L 8 36 Z" fill="#0f1a2c" />
      <path d="M 13 36 L 13 29.5 L 26 29.5 L 26 36" fill="#1a283e" stroke="#36506f" strokeWidth=".3" /><path d="M 15 36 L 15 31.5 L 24 31.5 L 24 36" fill="#070d18" />
      {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M ${8.6 + ((i * 7.3) % 29)} ${8 + ((i * 5.1) % 26)} l -.7 ${1.6 + (i % 3)}`} stroke="#a9c9ff" strokeWidth=".22" opacity=".55" />)}
      {Array.from({ length: 9 }, (_, i) => <circle key={`d${i}`} cx={10 + ((i * 11.7) % 26)} cy={10 + ((i * 7.9) % 24)} r=".45" fill="#dbe8ff" opacity=".6" />)}
      <path d="M 23 8 L 23 36 M 8 22 L 38 22" stroke="#3d2717" strokeWidth="1.3" />
      <path d="M 8 8 L 38 8 L 38 9 L 8 9 Z" fill="#000" opacity=".25" />
      <path d="M 5 38.4 L 41 38.4" stroke="#6b4a33" strokeWidth="1.8" strokeLinecap="round" /><path d="M 5 39.4 L 41 39.4" stroke="#120c08" strokeWidth=".5" opacity=".6" />
      <path d="M 3.5 4.6 C 8 14 6 27 8.6 39.5 L 3.5 39.5 Z" fill="#6e2620" /><path d="M 4.4 6 C 6.4 16 5.4 28 6.6 39" stroke="#8e3a30" strokeWidth=".5" fill="none" />
      <path d="M 42.5 4.6 C 38 14 40 27 37.4 39.5 L 42.5 39.5 Z" fill="#5a1f1a" />
      <path d="M 2 4 L 44 4" stroke="#8a6a3a" strokeWidth=".8" strokeLinecap="round" />

      {/* ── framed photo ── */}
      <rect x="47" y="12" width="18" height="21" rx=".6" fill="#000" opacity=".35" transform="translate(1 1)" />
      <rect x="46" y="10" width="18" height="21" rx=".6" fill="#b88a3e" stroke={INK} strokeWidth=".4" />
      <rect x="47.4" y="11.4" width="15.2" height="18.2" fill="#8a6a2e" />
      <rect x="48.2" y="12.2" width="13.6" height="14.6" fill="#dfe9ef" />
      <rect x="48.2" y="12.2" width="13.6" height="8" fill="#9cc8dc" /><rect x="48.2" y="19.6" width="13.6" height="2.4" fill="#4d96b8" />
      <circle cx="52.4" cy="20" r="1.9" fill="#f0c9a6" /><path d="M 50.6 19.4 C 50.6 17 54.2 17 54.2 19.4" fill="#3a2a22" />
      <path d="M 50 26.8 L 50 23.6 C 50 22.4 54.8 22.4 54.8 23.6 L 54.8 26.8 Z" fill="#7a6a4a" />
      <circle cx="57.6" cy="20.4" r="1.8" fill="#f6d6bd" /><path d="M 55.6 21.2 C 55 16.8 60.2 16.8 59.6 21.2" fill="#4a2f22" />
      <path d="M 55.4 26.8 L 55.4 24 C 55.4 22.8 59.8 22.8 59.8 24 L 59.8 26.8 Z" fill="#3f8fb8" />
      <rect x="56.3" y="23.6" width="2.8" height="2.4" fill="#2f74b5" />
      <rect x="49.6" y="27.6" width="10.8" height="1.6" rx=".3" fill="#f4ead6" />
      <path d="M 55 5.4 L 48 10 M 55 5.4 L 62 10" stroke="#6b4a33" strokeWidth=".3" /><circle cx="55" cy="5.4" r=".6" fill="#c9a24a" />
      <path d="M 47 11 L 52 11 L 47 16 Z" fill="#fff" opacity=".18" />

      {/* ── a stopped wall clock ── */}
      <circle cx="56" cy="39" r="4.2" fill="#000" opacity=".3" transform="translate(.8 .8)" />
      <circle cx="56" cy="39" r="4.2" fill="#6b4a33" stroke={INK} strokeWidth=".3" />
      <circle cx="56" cy="39" r="3.3" fill="#efe6d3" />
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <path key={i} d={`M ${56 + Math.sin(a) * 2.7} ${39 - Math.cos(a) * 2.7} L ${56 + Math.sin(a) * 3.1} ${39 - Math.cos(a) * 3.1}`} stroke="#3a2a1a" strokeWidth=".3" />; })}
      <path d="M 56 39 L 57.1 37.3 M 56 39 L 56.3 41.4" stroke="#1a120c" strokeWidth=".45" strokeLinecap="round" /><circle cx="56" cy="39" r=".35" fill="#b83a2e" />

      {/* ── postcards from the reader ── */}
      <g>
        <rect x="66" y="37.5" width="7" height="5" fill="#f4e3c0" transform="rotate(-6 70 40)" /><rect x="75" y="36.5" width="7" height="5" fill="#d8ecf4" transform="rotate(5 78 39)" /><rect x="84" y="38" width="7" height="5" fill="#f6d6d6" transform="rotate(-3 87 40)" />
        {[[69.5, 37.4], [78.4, 36.4], [87.4, 38]].map(([x, y]) => <circle key={x} cx={x} cy={y} r=".45" fill="#c0392b" />)}
      </g>

      {/* ── wall calendar ── */}
      <rect x="73" y="11" width="20" height="23" rx=".6" fill="#000" opacity=".3" transform="translate(.8 .8)" />
      <rect x="72" y="10" width="20" height="23" rx=".6" fill="#f3ebdc" stroke={INK} strokeWidth=".3" />
      <rect x="72" y="10" width="20" height="5" rx=".6" fill="#b8392f" /><path d="M 72 14.6 L 92 14.6" stroke="#7a221b" strokeWidth=".4" />
      <text x="82" y="13.8" fontSize="2.8" fontWeight="900" fill="#fff" textAnchor="middle">{say('11월')}</text>
      {Array.from({ length: 30 }, (_, i) => <rect key={i} x={73.4 + (i % 7) * 2.6} y={16.6 + Math.floor(i / 7) * 3.1} width="2" height="2.2" fill={i === 13 ? '#e0a43a' : i === 16 ? '#3aa6a0' : '#e1d5c0'} />)}
      <circle cx={74.4 + 2 * 2.6} cy="17.7" r="1.6" fill="none" stroke="#b8392f" strokeWidth=".45" />
      <path d="M 78 8.6 L 78 11 M 86 8.6 L 86 11" stroke="#555" strokeWidth=".6" strokeLinecap="round" />
      <path d="M 92 10 L 92 33 L 90 33 Z" fill="#000" opacity=".12" />

      {/* ── key board + coat ── */}
      <rect x="7.6" y="46.6" width="17" height="11" rx=".6" fill="#000" opacity=".3" />
      <rect x="7" y="46" width="17" height="11" rx=".6" fill="#6e4a2e" stroke={INK} strokeWidth=".35" />
      <path d="M 7 46 L 24 46 L 24 47 L 7 47 Z" fill="#8a6040" />
      {[10.5, 15.5, 20.5].map((x, i) => <g key={x}>
        <rect x={x - 1.8} y="47.6" width="4.6" height="1.5" rx=".2" fill="#efe4cc" /><path d={`M ${x} 50 l 0 1.8 q 0 1 1 1`} fill="none" stroke="#d8cbb0" strokeWidth=".5" />
        {i < 2 && <g><circle cx={x + 1} cy="53.8" r="1" fill="none" stroke="#e0c25a" strokeWidth=".45" /><rect x={x + 0.55} y="54.6" width=".9" height="2" fill="#d9b84e" /></g>}
      </g>)}
      <path d="M 8.6 59 C 8.6 59 6.6 64 6.6 71 L 12 71 L 13 64.6 L 14 71 L 19.6 71 C 19.6 64 17.6 59 17.6 59 C 15.6 58 10.6 58 8.6 59 Z" fill="#5a4a34" stroke={INK} strokeWidth=".35" />
      <path d="M 13 59 L 13 64 M 9.6 60 C 9 64 8.4 67 8.4 70" stroke="#3e3222" strokeWidth=".35" fill="none" /><circle cx="13.1" cy="58.4" r=".8" fill="#c9a24a" />

      {/* ── caretaker's log on a clipboard ── */}
      <rect x="30.1" y="46.6" width="12" height="17" rx=".6" fill="#000" opacity=".3" />
      <rect x="29.5" y="46" width="12" height="17" rx=".6" fill="#7a5a36" stroke={INK} strokeWidth=".35" />
      <rect x="30.5" y="48" width="10" height="14" fill="#f2ead8" />
      <path d="M 30.5 48 L 32 47.1 L 33 48.2 L 34.6 47.1 L 36 48.3 L 37.4 47.1 L 39 48.2 L 40.5 47.2" fill="none" stroke="#a89878" strokeWidth=".35" />
      {[51, 53, 55, 57, 59].map((y) => <path key={y} d={`M 31.4 ${y} L ${37.6 + (y % 3)} ${y}`} stroke="#7f705a" strokeWidth=".38" />)}
      <rect x="33" y="45" width="5" height="2" rx=".5" fill="#c8c2b6" stroke={INK} strokeWidth=".3" />
      <text x="35.5" y="50" fontSize="1.4" fontWeight="900" fill="#5a4a36" textAnchor="middle">{say('관리 일지')}</text>

      {/* ── bookshelf ── */}
      <path d="M 96 44 L 99 46 L 99 114 L 96 112 Z" fill="#000" opacity=".35" />
      <rect x="55" y="43" width="41" height="69" fill="#4e321e" stroke={INK} strokeWidth=".5" />
      <rect x="54" y="41.6" width="43" height="2.2" fill="#6b4a33" stroke={INK} strokeWidth=".3" />
      <rect x="57" y="45" width="37" height="66" fill={url('shelfIn')} />
      {[61, 76, 91, 106].map((y) => <g key={y}><rect x="56" y={y} width="39" height="1.8" fill="#6b4a2e" /><rect x="57" y={y + 1.8} width="37" height=".8" fill="#000" opacity=".45" /></g>)}
      {BOOKS.map((b, i) => <g key={i} transform={b.tilt ? `rotate(${b.tilt} ${b.x} ${b.y + b.h})` : undefined}>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={b.c} stroke={INK} strokeWidth=".2" />
        <rect x={b.x} y={b.y} width={b.w * 0.28} height={b.h} fill="#fff" opacity=".12" />
        <rect x={b.x + b.w * 0.72} y={b.y} width={b.w * 0.28} height={b.h} fill="#000" opacity=".22" />
        {b.band && <><rect x={b.x} y={b.y + b.h * 0.18} width={b.w} height=".6" fill="#e8cf8a" opacity=".8" /><rect x={b.x} y={b.y + b.h * 0.78} width={b.w} height=".6" fill="#e8cf8a" opacity=".8" /></>}
        {b.label && <rect x={b.x + b.w * 0.25} y={b.y + b.h * 0.35} width={b.w * 0.5} height={b.h * 0.25} fill="#f3ead6" opacity=".7" />}
      </g>)}
      <g>
        <rect x="80" y={boxOpen ? 65 : 63.2} width="4.4" height="12.6" fill="#2a66a3" stroke={INK} strokeWidth=".25" />
        <rect x="80" y={boxOpen ? 65 : 63.2} width="1.3" height="12.6" fill="#fff" opacity=".15" />
        <path d={`M 80.7 ${boxOpen ? 71.8 : 70} C 81.7 ${boxOpen ? 70.8 : 69} 83 ${boxOpen ? 70.8 : 69} 83.6 ${boxOpen ? 71.8 : 70} C 83 ${boxOpen ? 73 : 71.2} 81.7 ${boxOpen ? 73 : 71.2} 80.7 ${boxOpen ? 71.8 : 70} Z`} fill="#cfe8ff" />
        {boxOpen && <rect x="80.3" y="63.6" width="3.8" height="1.4" fill="#e0c25a" />}
      </g>
      {/* plant, trophy, a stack of puzzle magazines on top */}
      <path d="M 60 41.6 L 59 36 L 64 36 L 63 41.6 Z" fill="#a8582f" stroke={INK} strokeWidth=".3" />
      <path d="M 61.5 36 C 57 31 58 27 60.6 28.6 C 61.8 30.6 61.6 33 61.5 36 C 63 30 66.4 29 66.6 31.4 C 65.4 33.6 63.4 35 61.5 36 Z" fill="#4c8a3c" /><path d="M 61.5 36 C 60 32 59 30 60 29" stroke="#2f5e24" strokeWidth=".3" fill="none" />
      <path d="M 86 41.6 L 86 38.6 L 91 38.6 L 91 41.6 Z M 86.6 38.6 C 85 33.6 92 33.6 90.4 38.6" fill="#d9b84e" stroke={INK} strokeWidth=".3" /><path d="M 87.4 35.4 L 88.4 37.6" stroke="#fff" strokeWidth=".4" opacity=".6" />
      <rect x="70" y="39.4" width="11" height="2.2" fill="#c9c0ad" stroke={INK} strokeWidth=".2" /><rect x="70.6" y="37.4" width="10" height="2" fill="#b5473a" stroke={INK} strokeWidth=".2" />

      {/* ── warm lamp light ── */}
      {lampOn && <ellipse cx="22" cy="82" rx="34" ry="30" fill={url('lamp')} />}

      {/* ── desk ── */}
      <path d="M 3 112 L 54 112 L 58 116 L 0 116 Z" fill="#000" opacity=".35" />
      <rect x="3" y="78" width="51" height="4" rx=".6" fill="#7a4a2a" stroke={INK} strokeWidth=".45" />
      <rect x="3" y="78" width="51" height="1" fill="#a06a40" opacity=".7" />
      <rect x="5" y="82" width="47" height="22" fill={url('wood')} stroke={INK} strokeWidth=".45" />
      {[85, 89, 95, 100].map((y) => <path key={y} d={`M 5 ${y} C 15 ${y - 0.6} 30 ${y + 0.6} 52 ${y}`} stroke="#2a180c" strokeWidth=".2" opacity=".6" fill="none" />)}
      <rect x="7" y="84" width="14" height="18" rx=".6" fill="#55341d" stroke={INK} strokeWidth=".35" />
      <circle cx="14" cy="89" r=".9" fill="#d8b46a" /><circle cx="14" cy="97" r=".9" fill="#d8b46a" /><path d="M 7 93 L 21 93" stroke={INK} strokeWidth=".35" />
      <g>
        <rect x={drawerOpen ? 25 : 26} y={drawerOpen ? 90 : 89} width={drawerOpen ? 26 : 24} height={drawerOpen ? 10 : 9} rx=".6" fill="#6a4026" stroke={INK} strokeWidth=".4" />
        {drawerOpen && <path d="M 25 90 L 27 87.6 L 49 87.6 L 51 90 Z" fill="#2a170b" stroke={INK} strokeWidth=".3" />}
        {drawerOpen && <path d="M 27 87.8 L 49 87.8" stroke="#000" strokeWidth=".8" opacity=".5" />}
        <rect x="36" y="93.6" width="4" height="2.8" rx=".5" fill="#c9a24a" stroke={INK} strokeWidth=".3" transform="rotate(-18 38 95)" />
        <path d="M 41 93 L 43.5 91.4 M 41.4 95 L 44.4 95.6 M 34.4 93 L 32.6 91.6 M 42 96.6 L 43.6 98.4" stroke="#f0d4a8" strokeWidth=".4" strokeLinecap="round" />
      </g>
      <path d="M 5 104 L 5 112 M 52 104 L 52 112" stroke="#2a170b" strokeWidth="1.6" />
      {/* lamp, proof manuscript, pens, mug, a magnifier */}
      <path d="M 11 78 L 17 78 L 15.6 74.6 L 12.4 74.6 Z" fill="#2d2f36" stroke={INK} strokeWidth=".3" />
      <path d="M 14 74.6 L 18 65" stroke="#2d2f36" strokeWidth="1" /><path d="M 14.4 74.6 L 18.3 65.2" stroke="#6a6e7a" strokeWidth=".3" />
      <path d="M 13.4 64.6 C 14 60.6 22.6 59.6 24.6 63.6 L 22.6 66.6 C 20.6 64.6 17 64.6 15.4 66.6 Z" fill="#245c46" stroke={INK} strokeWidth=".4" />
      <path d="M 14.6 63.6 C 16.6 61.6 21 61.4 23.4 63" stroke="#4b9a78" strokeWidth=".4" fill="none" />
      {lampOn && <ellipse cx="19.4" cy="66.2" rx="3" ry=".9" fill="#fff6d0" />}
      <g transform="rotate(-4 32 76)">
        <rect x="25.6" y="73.4" width="15" height="5.6" fill="#000" opacity=".25" />
        <rect x="25" y="73" width="15" height="5.6" fill="#efe6d3" stroke={INK} strokeWidth=".25" />
        <rect x="26" y="72.4" width="15" height="5.6" fill="#faf4e8" stroke={INK} strokeWidth=".25" />
        {[74, 75.4, 76.8].map((y) => <path key={y} d={`M 27.4 ${y} L 38 ${y}`} stroke="#b0a28a" strokeWidth=".3" />)}
        <rect x="34" y="73.2" width="3" height="2.4" fill="#ffe27a" />
      </g>
      <path d="M 43 77.6 L 50 75.6" stroke="#c0392b" strokeWidth=".9" strokeLinecap="round" />
      <rect x="45" y="72" width="4.6" height="5.8" rx="1" fill="#e6dfcf" stroke={INK} strokeWidth=".35" />
      <path d="M 49.6 73.4 C 51.4 73.4 51.4 76.2 49.6 76.2" fill="none" stroke={INK} strokeWidth=".4" />
      <ellipse cx="47.3" cy="72.3" rx="2" ry=".5" fill="#3a2414" />
      <circle cx="23" cy="76.6" r="1.6" fill="#cfe8ff" fillOpacity=".25" stroke="#2d2f36" strokeWidth=".45" /><path d="M 24.1 77.7 L 26 79.4" stroke="#6b4a33" strokeWidth=".7" strokeLinecap="round" />

      {/* ── wastebasket ── */}
      <ellipse cx="45" cy="132.6" rx="7.4" ry="1.2" fill="#000" opacity=".45" />
      <path d="M 38 118 L 52 118 L 50.4 132 L 39.6 132 Z" fill="#6f6b62" stroke={INK} strokeWidth=".4" />
      {[41, 44, 47, 50].map((x) => <path key={x} d={`M ${x - 0.4} 118.6 L ${x - 0.8} 131.4`} stroke="#4f4b44" strokeWidth=".35" />)}
      <path d="M 38 118 L 52 118" stroke="#8a867c" strokeWidth=".6" />
      <path d="M 40 118 C 41 115.6 43 115 44.2 116.4 C 45 114.8 47.6 115 48.4 117 C 49.6 116.2 51 117 50.6 118 Z" fill="#ece3d1" stroke={INK} strokeWidth=".3" />
      <path d="M 45.4 115.6 L 47 112.8 L 48.6 114 L 47.2 116.6 Z" fill="#fffaf0" stroke={INK} strokeWidth=".3" />

      {/* ── door edge, then grade: vignette + grain ── */}
      <rect x="0" y="40" width="3" height="64" fill="#3a2414" /><rect x="2.6" y="40" width=".5" height="64" fill="#6b4a33" />
      <rect width="100" height="150" fill="#1a2a4a" opacity=".12" />
      <rect width="100" height="150" fill={url('vig')} />
      <rect width="100" height="150" filter={url('grain')} opacity=".18" />
    </svg>
  );
}

type Book = { x: number; y: number; w: number; h: number; c: string; tilt?: number; band?: boolean; label?: boolean };
const BOOKS: Book[] = (() => {
  const colors = ['#9b3b30', '#c9973a', '#355f4e', '#6b4278', '#bdb39f', '#7a4e2c', '#3f5178', '#93324e', '#c27540', '#516b33', '#2d3c52', '#a88b5a'];
  const out: Book[] = [];
  const rows = [{ y: 46, h: 15 }, { y: 62.6, h: 13.4 }, { y: 77.6, h: 13.4 }, { y: 92.6, h: 13.4 }];
  let k = 0;
  rows.forEach((row, r) => {
    let x = 57.6;
    while (x < 92.6) {
      const w = 1.9 + ((k * 7) % 5) * 0.42;
      const h = row.h - 0.6 - ((k * 3) % 4) * 0.9;
      if (r === 1 && x > 78.6 && x < 85) { x = 85; continue; } // the gap where the blue whale book stands
      if (r === 2 && x > 70 && x < 76) { // a lying stack
        [0, 1, 2].forEach((j) => out.push({ x: 70.4, y: row.y + row.h - 1.6 * (j + 1), w: 5.4, h: 1.5, c: colors[(k + j) % colors.length] }));
        x = 76.2; k++; continue;
      }
      if (x + w > 93.6) break;
      out.push({ x, y: row.y + (row.h - h), w, h, c: colors[k % colors.length], band: k % 3 === 0, label: k % 4 === 1, tilt: (r === 3 && k % 9 === 4) || (r === 0 && k % 11 === 7) ? 8 : undefined });
      x += w + 0.2;
      k++;
    }
  });
  return out;
})();
