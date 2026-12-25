import { ImageResponse } from 'next/og';
import { generate, geometry } from '@/lib/hexslither';
import { GEMS } from '@/lib/galaxyTheme';
import { glintPath } from '@/components/galaxy/GalaxyPieces';
import { GameOgCard, OG_SIZE, ogSeason, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Hex Slitherlink';

const COPY = {
  ko: { kicker: '육각 슬리더링크', season: { christmas: ' · 크리스마스', galaxy: ' · 은하', none: '' }, title: '육각 슬리더링크', sub: '숫자만큼 변을 이어 고리 하나로', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'HEX SLITHERLINK', season: { christmas: ' · XMAS', galaxy: ' · GALAXY', none: '' }, title: 'Hex Slitherlink', sub: 'One loop, each number counts its sides', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
};
// The board in the look of the season, as on the home card (HexSlitherPreview).
const LOOK = {
  christmas: { accent: '#e23c52', glow: 'rgba(226,60,82,0.26)', rim: ['#1f6b47', '#d7263d'], dash: '8 8', cells: ['#fffaf0', '#eef5f3', '#fdf3e3'], grid: '#dbe6dc', line: '#1e6b47', dot: '#9dbcab', num: '#d7263d', bulbs: ['#ff4d5e', '#ffc23d', '#46b4ff', '#ff86c8', '#7be07f'] },
  galaxy: { accent: '#e58bff', glow: 'rgba(214,70,255,0.40)', rim: ['#ff9bee', '#5a24c9'], dash: undefined, cells: ['#2a1360', '#210e4d', '#34196f'], grid: '#4b3389', line: '#ffd3fb', dot: '#cdbbff', num: '#ffdf96', bulbs: GEMS },
  none: { accent: '#9ad8ff', glow: 'rgba(120,190,255,0.28)', rim: ['#8fb8d8', '#d6ecfa'], dash: undefined, cells: ['#eef6fb', '#e3eff8', '#f6fafd'], grid: '#cfe0ee', line: '#1d4f91', dot: '#7f9bb5', num: '#21405e', bulbs: null },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const season = ogSeason() ?? 'none', k = LOOK[season], { season: tail, ...copy } = COPY[ogLocale((await params).locale)];
  const c = { ...copy, kicker: copy.kicker + tail[season] };
  // The home card's board (⬡4, fixed seed), solved: the loop with the season's lights on it.
  const n = 4, g = geometry(n), { clues, answer } = generate(n, 20271212);
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456'));
  const pad = 0.8, s = 46;
  const W = (g.box.x1 - g.box.x0 + pad * 2) * s, H = (g.box.y1 - g.box.y0 + pad * 2) * s;
  const X = (x: number) => (x - g.box.x0 + pad) * s, Y = (y: number) => (y - g.box.y0 + pad) * s;
  const hex = (i: number) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k; return `${k ? 'L' : 'M'}${X(g.cells[i].x + Math.sin(a)).toFixed(1)} ${Y(g.cells[i].y - Math.cos(a)).toFixed(1)}`; }).join('') + 'Z';
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent={k.accent} glow={k.glow} art={
      <div style={{ display: 'flex', position: 'relative', width: W, height: H }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          {g.edges.map((e, i) => (e.b < 0 ? <line key={`f${i}`} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke={k.rim[0]} strokeWidth={30} strokeLinecap="round" /> : null))}
          {g.edges.map((e, i) => (e.b < 0 ? <line key={`r${i}`} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke={k.rim[1]} strokeWidth={20} strokeDasharray={k.dash} strokeLinecap={k.dash ? undefined : 'round'} /> : null))}
          {g.cells.map((cell, i) => <path key={`c${i}`} d={hex(i)} fill={k.cells[(((cell.q - cell.r) % 3) + 3) % 3]} stroke={k.grid} strokeWidth={1.2} />)}
          {season === 'galaxy' && g.edges.map((e, i) => (answer[i] ? <line key={`w${i}`} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke="#8a1f9a" strokeWidth={17} strokeLinecap="round" /> : null))}
          {g.edges.map((e, i) => (answer[i] ? <line key={`l${i}`} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke={k.line} strokeWidth={7} strokeLinecap="round" /> : null))}
          {k.bulbs && g.edges.map((e, i) => {
            if (!answer[i]) return null;
            const x = X((g.verts[e.u].x + g.verts[e.v].x) / 2), y = Y((g.verts[e.u].y + g.verts[e.v].y) / 2), color = k.bulbs![(i * 3) % 5];
            return season === 'galaxy'
              ? <path key={`b${i}`} d={glintPath(11, 0.9)} transform={`translate(${x} ${y})`} fill="#ffffff" stroke={color} strokeWidth={2} />
              : <circle key={`b${i}`} cx={x} cy={y} r={5.5} fill={color} stroke="#ffffff" strokeWidth={1.5} />;
          })}
          {g.verts.map((v, i) => <circle key={`d${i}`} cx={X(v.x)} cy={Y(v.y)} r={2.6} fill={k.dot} />)}
        </svg>
        {clues.map((v, i) => (v < 0 ? null : (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: X(g.cells[i].x) - 20, top: Y(g.cells[i].y) - 22, width: 40, height: 44, alignItems: 'center', justifyContent: 'center', color: k.num, fontSize: 32, fontWeight: 900 }}>{String(v)}</div>
        )))}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg(`hexslither-${ogSeason()}`, props, render);
}
