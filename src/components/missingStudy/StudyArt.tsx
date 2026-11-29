// The study, drawn in code: a 100 × 150 portrait scene (fits a phone without scrolling). The hotspots in
// episode1.ts use the same coordinates. Night, one desk lamp, rain on the window, the reader's postcards on the wall.
const INK = '#2b2118';

export function StudyArt({ lampOn = true, boxOpen = false, drawerOpen = true }: { lampOn?: boolean; boxOpen?: boolean; drawerOpen?: boolean }) {
  return (
    <svg viewBox="0 0 100 150" className="block h-full w-full" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <defs>
        <linearGradient id="ms-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2c22" /><stop offset="1" stopColor="#2a1f18" /></linearGradient>
        <pattern id="ms-paper" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M3 0 L3 6" stroke="#46352a" strokeWidth=".5" /></pattern>
        <linearGradient id="ms-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a3b26" /><stop offset="1" stopColor="#3b2617" /></linearGradient>
        <linearGradient id="ms-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f1a2e" /><stop offset="1" stopColor="#233a56" /></linearGradient>
        <radialGradient id="ms-lamp" cx=".5" cy="0" r="1"><stop offset="0" stopColor="#ffd98a" stopOpacity=".55" /><stop offset=".55" stopColor="#ffb44a" stopOpacity=".12" /><stop offset="1" stopColor="#ffb44a" stopOpacity="0" /></radialGradient>
        <radialGradient id="ms-vignette" cx=".5" cy=".45" r=".75"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
      </defs>

      {/* wall + wainscot + floor */}
      <rect width="100" height="104" fill="url(#ms-wall)" />
      <rect width="100" height="104" fill="url(#ms-paper)" />
      <rect y="96" width="100" height="8" fill="#4a3324" />
      <path d="M0 96 L100 96" stroke="#6b4a33" strokeWidth=".8" />
      <rect y="104" width="100" height="46" fill="url(#ms-floor)" />
      {[110, 118, 127, 137].map((y, i) => <path key={y} d={`M0 ${y} L100 ${y}`} stroke="#2e1e12" strokeWidth={0.4 + i * 0.1} opacity=".7" />)}
      {[14, 38, 61, 85].map((x, i) => <path key={x} d={`M${x} ${104 + (i % 2) * 6} L${x + 2} ${150}`} stroke="#2e1e12" strokeWidth=".4" opacity=".5" />)}
      {/* rug */}
      <ellipse cx="50" cy="136" rx="40" ry="9" fill="#7a2f2a" opacity=".85" />
      <ellipse cx="50" cy="136" rx="34" ry="6.5" fill="none" stroke="#d9a35a" strokeWidth=".6" strokeDasharray="1.4 1.2" />

      {/* window: night rain, the empty garage below */}
      <g>
        <rect x="7" y="7" width="32" height="30" rx="1.2" fill="#5a3b26" stroke={INK} strokeWidth=".8" />
        <rect x="9" y="9" width="28" height="26" fill="url(#ms-night)" />
        <circle cx="31" cy="14" r="2.6" fill="#f4ecd0" opacity=".85" />
        <path d="M9 30 L19 26 L27 28 L37 24 L37 35 L9 35Z" fill="#132034" />
        <path d="M14 35 L14 29 L26 29 L26 35" fill="#1c2b42" stroke="#33506f" strokeWidth=".4" />
        <path d="M16 35 L16 31 L24 31 L24 35" fill="#0a1220" />
        {[[11, 10], [15, 16], [21, 12], [27, 19], [33, 22], [12, 23], [24, 25], [30, 30], [18, 29]].map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y} l-1 3`} stroke="#9fc4ff" strokeWidth=".35" opacity=".6" />)}
        <path d="M23 9 L23 35 M9 22 L37 22" stroke="#5a3b26" strokeWidth="1.2" />
        <path d="M6 37.5 L40 37.5" stroke="#6b4a33" strokeWidth="1.6" strokeLinecap="round" />
        {/* curtain */}
        <path d="M5 6 C9 14 7 26 9 38 L5 38Z" fill="#8e3b30" stroke={INK} strokeWidth=".5" />
        <path d="M41 6 C37 14 39 26 37 38 L41 38Z" fill="#8e3b30" stroke={INK} strokeWidth=".5" />
      </g>

      {/* framed wedding photo */}
      <g>
        <rect x="46" y="10" width="18" height="21" rx=".8" fill="#c99a4a" stroke={INK} strokeWidth=".8" />
        <rect x="48" y="12" width="14" height="15" fill="#e9dcc0" />
        <rect x="48" y="12" width="14" height="8" fill="#8cc4dd" />
        <circle cx="52.5" cy="20" r="2.2" fill="#f2c9a0" /><path d="M50.4 19 C50.4 16.6 54.6 16.6 54.6 19" fill="#5a4030" />
        <path d="M50 27 L50 24 C50 22.6 55 22.6 55 24 L55 27Z" fill="#7d6a4a" />
        <circle cx="57.8" cy="20.4" r="2.1" fill="#f5d1b1" /><path d="M55.6 21 C55 16.8 60.6 16.8 60 21" fill="#4a3426" />
        <path d="M55.6 27 L55.6 24.4 C55.6 23 60 23 60 24.4 L60 27Z" fill="#4aa3c8" />
        <rect x="56.4" y="23.8" width="3" height="2.4" fill="#2f74b5" />
        <rect x="50" y="28" width="10" height="1.8" rx=".4" fill="#f4ead6" />
        <path d="M55 6 L48 10 M55 6 L62 10" stroke="#6b4a33" strokeWidth=".4" /><circle cx="55" cy="6" r=".7" fill="#c99a4a" />
      </g>

      {/* the reader's postcards */}
      <g opacity=".95">
        <rect x="67" y="38" width="7" height="5" fill="#f4e3c0" transform="rotate(-6 70 40)" />
        <rect x="75" y="36.5" width="7" height="5" fill="#d8ecf4" transform="rotate(5 78 39)" />
        <rect x="83" y="38.5" width="7" height="5" fill="#f6d6d6" transform="rotate(-3 86 41)" />
      </g>

      {/* wall calendar */}
      <g>
        <rect x="72" y="10" width="20" height="23" rx=".8" fill="#f6efe2" stroke={INK} strokeWidth=".7" />
        <rect x="72" y="10" width="20" height="5" rx=".8" fill="#d0473f" />
        <text x="82" y="14" fontSize="3" fontWeight="900" fill="#fff" textAnchor="middle">11월</text>
        {Array.from({ length: 30 }, (_, i) => <rect key={i} x={73.4 + (i % 7) * 2.6} y={16.6 + Math.floor(i / 7) * 3.1} width="2" height="2.2" fill={i === 13 ? '#e0a43a' : i === 16 ? '#3aa6a0' : '#e3d7c3'} />)}
        <circle cx={73.4 + 2 * 2.6 + 1} cy={16.6 + 1.1} r="1.7" fill="none" stroke="#d0473f" strokeWidth=".5" />
        <path d="M78 9 L78 11 M86 9 L86 11" stroke={INK} strokeWidth=".7" strokeLinecap="round" />
      </g>

      {/* key board with three hooks; the car's is empty */}
      <g>
        <rect x="7" y="46" width="17" height="11" rx="1" fill="#7a5233" stroke={INK} strokeWidth=".7" />
        {[10.5, 15.5, 20.5].map((x, i) => <g key={x}>
          <path d={`M${x} 49 l0 2 q0 1 1 1`} fill="none" stroke="#d8cbb0" strokeWidth=".6" />
          {i < 2 && <><circle cx={x + 1} cy={53.6} r="1" fill="none" stroke="#e0c25a" strokeWidth=".5" /><rect x={x + 0.5} y={54.4} width="1" height="2" fill="#e0c25a" /></>}
          <rect x={x - 1.6} y="47" width="4.4" height="1.4" fill="#f4ead6" />
        </g>)}
        {/* coat on a peg below */}
        <path d="M9 59 C9 59 7 64 7 70 L12 70 L13 64 L14 70 L19 70 C19 64 17 59 17 59 C15 58 11 58 9 59Z" fill="#6d5a3e" stroke={INK} strokeWidth=".6" />
        <circle cx="13" cy="58.6" r=".9" fill="#c99a4a" />
      </g>

      {/* caretaker's log on a clipboard */}
      <g>
        <rect x="29.5" y="46" width="12" height="17" rx=".8" fill="#8a6a45" stroke={INK} strokeWidth=".7" />
        <rect x="30.5" y="48" width="10" height="14" fill="#f4ead6" />
        <path d="M30.5 48 L32 47 L33 48.2 L34.6 47 L36 48.3 L37.4 47 L39 48.2 L40.5 47.2" fill="none" stroke="#b8a888" strokeWidth=".4" />
        {[51, 53, 55, 57, 59].map((y) => <path key={y} d={`M31.5 ${y} L${38 + (y % 3)} ${y}`} stroke="#8a7a62" strokeWidth=".45" />)}
        <rect x="33" y="45" width="5" height="2" rx=".6" fill="#c8c2b6" stroke={INK} strokeWidth=".4" />
        <text x="35.5" y="50" fontSize="1.6" fontWeight="900" fill="#5a4a36" textAnchor="middle">관리 일지</text>
      </g>

      {/* bookshelf */}
      <g>
        <rect x="55" y="44" width="41" height="68" fill="#5c3c25" stroke={INK} strokeWidth=".9" />
        <rect x="57" y="46" width="37" height="64" fill="#3a2516" />
        {[61, 76, 91, 106].map((y) => <rect key={y} x="56" y={y} width="39" height="2" fill="#6e4a2e" stroke={INK} strokeWidth=".3" />)}
        {/* four rows of books; the blue one with the whale is the safe */}
        {BOOKS.map((b, i) => <g key={i}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={b.c} stroke={INK} strokeWidth=".3" transform={b.tilt ? `rotate(${b.tilt} ${b.x} ${b.y + b.h})` : undefined} />
          {b.band && <rect x={b.x} y={b.y + b.h * 0.25} width={b.w} height=".8" fill="#e8d39a" opacity=".7" transform={b.tilt ? `rotate(${b.tilt} ${b.x} ${b.y + b.h})` : undefined} />}
        </g>)}
        <g>
          <rect x="80" y={boxOpen ? 65.5 : 63.4} width="4.2" height="12.4" fill="#2f74b5" stroke={INK} strokeWidth=".35" />
          <path d="M80.6 70 C81.6 69 83 69 83.6 70 C83 71.2 81.6 71.2 80.6 70Z M83.6 70 l.6 -.6 l0 1.2Z" fill="#cfe8ff" />
          {boxOpen && <rect x="80.3" y="64" width="3.6" height="1.4" fill="#e0c25a" />}
        </g>
        {/* a plant and a puzzle trophy on top */}
        <path d="M60 44 L59 38 L64 38 L63 44Z" fill="#b8643a" stroke={INK} strokeWidth=".4" />
        <path d="M61.5 38 C58 33 59 30 61 31 C62 33 61.6 35 61.5 38 C63 33 66 32 66 34 C65 36 63 37 61.5 38Z" fill="#5f9a4a" />
        <path d="M86 44 L86 41 L91 41 L91 44Z M86.6 41 C85 36 92 36 90.4 41" fill="#e0c25a" stroke={INK} strokeWidth=".4" />
      </g>

      {/* desk lamp light */}
      {lampOn && <ellipse cx="24" cy="86" rx="30" ry="26" fill="url(#ms-lamp)" />}

      {/* desk */}
      <g>
        <rect x="3" y="78" width="51" height="4" rx=".6" fill="#7a4e2e" stroke={INK} strokeWidth=".8" />
        <rect x="5" y="82" width="47" height="22" fill="#6a4228" stroke={INK} strokeWidth=".8" />
        <rect x="7" y="84" width="14" height="18" rx=".6" fill="#5c3922" stroke={INK} strokeWidth=".5" />
        <circle cx="14" cy="89" r=".9" fill="#d8b46a" /><circle cx="14" cy="97" r=".9" fill="#d8b46a" />
        <path d="M7 93 L21 93" stroke={INK} strokeWidth=".5" />
        {/* the forced drawer: pulled out, lock twisted, splinters */}
        <g>
          <rect x={drawerOpen ? 25 : 26} y={drawerOpen ? 90 : 89} width={drawerOpen ? 26 : 24} height={drawerOpen ? 10 : 9} rx=".6" fill="#74482b" stroke={INK} strokeWidth=".6" />
          {drawerOpen && <path d="M25 90 L27 87.6 L49 87.6 L51 90Z" fill="#4a2d1a" stroke={INK} strokeWidth=".4" />}
          <rect x="36" y="93.6" width="4" height="2.8" rx=".5" fill="#c9a24a" stroke={INK} strokeWidth=".4" transform="rotate(-18 38 95)" />
          <path d="M41 93 L43.5 91.4 M41.4 95 L44.4 95.6 M34.4 93 L32.6 91.6" stroke="#e8c89a" strokeWidth=".45" strokeLinecap="round" />
        </g>
        {/* lamp */}
        <path d="M12 78 L16 78 L15 73 L13 73Z" fill="#3a3a40" stroke={INK} strokeWidth=".5" />
        <path d="M14 73 L18 64" stroke="#3a3a40" strokeWidth="1" />
        <path d="M13.5 64 C14 60 22 59 24 63 L22 66 C20 64 17 64 15.4 66Z" fill="#2e6b53" stroke={INK} strokeWidth=".6" />
        {lampOn && <circle cx="19.6" cy="65.6" r="1" fill="#fff2c4" />}
        {/* the proof manuscript, pens, a mug */}
        <g transform="rotate(-4 32 76)">
          <rect x="25" y="73" width="15" height="5.6" fill="#f6efe2" stroke={INK} strokeWidth=".4" />
          <rect x="26" y="72.4" width="15" height="5.6" fill="#fbf6ec" stroke={INK} strokeWidth=".4" />
          {[74, 75.4, 76.8].map((y) => <path key={y} d={`M27.4 ${y} L38 ${y}`} stroke="#b9ab92" strokeWidth=".35" />)}
          <rect x="34" y="73.2" width="3" height="2.4" fill="#ffe27a" />
        </g>
        <path d="M43 77.6 L50 75.6" stroke="#d0473f" strokeWidth=".9" strokeLinecap="round" />
        <rect x="45" y="72" width="4.6" height="5.8" rx="1" fill="#e9e2d2" stroke={INK} strokeWidth=".5" />
        <path d="M49.6 73.4 C51.4 73.4 51.4 76.2 49.6 76.2" fill="none" stroke={INK} strokeWidth=".5" />
        <path d="M5 104 L5 112 M52 104 L52 112" stroke="#4a2d1a" strokeWidth="1.6" />
      </g>

      {/* wastebasket with a crumpled receipt on top */}
      <g>
        <path d="M38 118 L52 118 L50.4 132 L39.6 132Z" fill="#7d7a70" stroke={INK} strokeWidth=".7" />
        {[41, 44, 47, 50].map((x) => <path key={x} d={`M${x - 0.4} 118.6 L${x - 0.8} 131.4`} stroke="#5d5a52" strokeWidth=".4" />)}
        <path d="M40 118 C41 115.6 43 115 44.2 116.4 C45 114.8 47.6 115 48.4 117 C49.6 116.2 51 117 50.6 118Z" fill="#f4ead6" stroke={INK} strokeWidth=".4" />
        <path d="M45.4 115.6 L47 112.8 L48.6 114 L47.2 116.6Z" fill="#fffaf0" stroke={INK} strokeWidth=".35" />
      </g>

      {/* door edge on the far left */}
      <rect x="0" y="40" width="3.2" height="64" fill="#4a2d1a" />
      <rect x="0" y="140" width="100" height="10" fill="#000" opacity=".25" />
      <rect width="100" height="150" fill="url(#ms-vignette)" />
    </svg>
  );
}

type Book = { x: number; y: number; w: number; h: number; c: string; tilt?: number; band?: boolean };
const BOOKS: Book[] = (() => {
  const colors = ['#b5473a', '#d8a63c', '#3e6f5a', '#7a4e8a', '#c9c0ad', '#8c5a32', '#4c5f8a', '#a83a5a', '#d1814a', '#5d7a3a'];
  const out: Book[] = [];
  const rows = [{ y: 47, h: 14 }, { y: 62, h: 14 }, { y: 77, h: 14 }, { y: 92, h: 14 }];
  let k = 0;
  rows.forEach((row, r) => {
    let x = 57.6;
    while (x < 92.6) {
      const w = 2.2 + ((k * 7) % 5) * 0.45;
      const h = row.h - 1 - ((k * 3) % 4) * 0.9;
      // leave the gap where the blue whale book stands (row 2)
      if (r === 1 && x > 78.6 && x < 85) { x = 85; continue; }
      if (x + w > 93.6) break;
      out.push({ x, y: row.y + (row.h - h), w, h, c: colors[k % colors.length], band: k % 3 === 0, tilt: r === 3 && k % 9 === 4 ? 8 : undefined });
      x += w + 0.25;
      k++;
    }
  });
  return out;
})();
