import { ImageResponse } from 'next/og';
import { generate, geometry } from '@/lib/hexslither';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Hex Slitherlink';

const COPY = {
  ko: { kicker: '육각 슬리더링크 · 크리스마스', title: '육각 슬리더링크', sub: '숫자만큼 변을 이어 고리 하나로', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'HEX SLITHERLINK · XMAS', title: 'Hex Slitherlink', sub: 'One loop, each number counts its sides', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
};
const BULBS = ['#ff4d5e', '#ffc23d', '#46b4ff', '#ff86c8', '#7be07f'];

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  // The home card's board (⬡4, fixed seed), solved: the loop as a fairy-light garland on paper hexes.
  const n = 4, g = geometry(n), { clues, answer } = generate(n, 20271212);
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456'));
  const pad = 0.8, s = 46;
  const W = (g.box.x1 - g.box.x0 + pad * 2) * s, H = (g.box.y1 - g.box.y0 + pad * 2) * s;
  const X = (x: number) => (x - g.box.x0 + pad) * s, Y = (y: number) => (y - g.box.y0 + pad) * s;
  const hex = (i: number) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k; return `${k ? 'L' : 'M'}${X(g.cells[i].x + Math.sin(a)).toFixed(1)} ${Y(g.cells[i].y - Math.cos(a)).toFixed(1)}`; }).join('') + 'Z';
  const tones = ['#fffaf0', '#eef5f3', '#fdf3e3'];
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#e23c52" glow="rgba(226,60,82,0.26)" art={
      <div style={{ display: 'flex', position: 'relative', width: W, height: H }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
          {g.edges.map((e, i) => (e.b < 0 ? <line key={`f${i}`} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke="#1f6b47" strokeWidth={30} strokeLinecap="round" /> : null))}
          {g.edges.map((e, i) => (e.b < 0 ? <line key={`r${i}`} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke="#d7263d" strokeWidth={20} strokeDasharray="8 8" /> : null))}
          {g.cells.map((cell, i) => <path key={`c${i}`} d={hex(i)} fill={tones[(((cell.q - cell.r) % 3) + 3) % 3]} stroke="#dbe6dc" strokeWidth={1.2} />)}
          {g.edges.map((e, i) => (answer[i] ? <line key={`l${i}`} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke="#1e6b47" strokeWidth={7} strokeLinecap="round" /> : null))}
          {g.edges.map((e, i) => (answer[i] ? <circle key={`b${i}`} cx={X((g.verts[e.u].x + g.verts[e.v].x) / 2)} cy={Y((g.verts[e.u].y + g.verts[e.v].y) / 2)} r={5.5} fill={BULBS[(i * 3) % 5]} stroke="#ffffff" strokeWidth={1.5} /> : null))}
          {g.verts.map((v, i) => <circle key={`d${i}`} cx={X(v.x)} cy={Y(v.y)} r={2.6} fill="#9dbcab" />)}
        </svg>
        {clues.map((k, i) => (k < 0 ? null : (
          <div key={i} style={{ display: 'flex', position: 'absolute', left: X(g.cells[i].x) - 20, top: Y(g.cells[i].y) - 22, width: 40, height: 44, alignItems: 'center', justifyContent: 'center', color: '#d7263d', fontSize: 32, fontWeight: 900 }}>{String(k)}</div>
        )))}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('hexslither', props, render);
}
