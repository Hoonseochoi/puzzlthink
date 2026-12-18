import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { N, parse } from '@/lib/parking';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Parking Steal';

const COPY = {
  ko: { kicker: 'PARKING · 오늘의 주차장', title: '주차장 뺏기', sub: '차를 밀어 빨간 차를 출구로, 더 적은 수로 뺏기', modes: ['오늘의 주차장', '최소 수 잠금', '연습 4단계'] },
  en: { kicker: 'PARKING · TODAY’S LOT', title: 'Parking Steal', sub: 'Slide the cars, free the red one, steal the lot in fewer moves', modes: ['Today’s lot', 'Fewest-move lock', 'Practice ×4'] },
};
const ACCENT = '#ffc83d';
// The title screen's lot (ParkingArt DEMO) mid-solve: the truck pulled down, the van up, the red car rolling to the gate.
const BOARD = 'bbbD..' + '...D..' + '..aa..' + '.cc..C' + 'G..ddC' + 'G.e..C';
const PAINT = ['#4fd1c5', '#60a5fa', '#fbbf24', '#a78bfa', '#f9a8d4', '#34d399', '#e5e7eb', '#fb923c'];

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, 'EXIT'));
  const cars = parse(BOARD) ?? [];
  const cell = 60, pad = 16, side = N * cell;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent={ACCENT} glow="rgba(255,200,61,0.24)" art={
      <div style={{ display: 'flex', position: 'relative', width: side + pad * 2 + 46, height: side + pad * 2 }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: side + pad * 2, height: side + pad * 2, borderRadius: 22, background: '#1d2129', border: '4px solid #353c4a' }} />
        {/* exit road */}
        <div style={{ display: 'flex', position: 'absolute', left: side + pad * 2 - 6, top: pad + 2 * cell + 4, width: 52, height: cell - 8, background: '#1d2129', borderTop: `3px dashed ${ACCENT}`, borderBottom: `3px dashed ${ACCENT}` }} />
        <div style={{ display: 'flex', position: 'absolute', left: side + pad * 2 + 8, top: pad + 2 * cell + 20, fontSize: 18, fontWeight: 900, color: ACCENT, letterSpacing: 1 }}>EXIT</div>
        {/* bay lines */}
        {Array.from({ length: N - 1 }, (_, i) => <div key={`v${i}`} style={{ display: 'flex', position: 'absolute', left: pad + (i + 1) * cell - 1, top: pad + 6, width: 2, height: side - 12, background: 'rgba(242,201,76,0.28)' }} />)}
        {cars.map((v, i) => {
          const x = pad + (v.horiz ? v.pos : v.lane) * cell, y = pad + (v.horiz ? v.lane : v.pos) * cell;
          const w = (v.horiz ? v.len : 1) * cell, h = (v.horiz ? 1 : v.len) * cell;
          const red = v.id === 'a', paint = red ? '#ff4d5e' : PAINT[i % PAINT.length];
          return (
            <div key={v.id} style={{ display: 'flex', position: 'absolute', left: x + 6, top: y + 6, width: w - 12, height: h - 12, borderRadius: 14, background: paint, boxShadow: '0 6px 0 rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', flexDirection: v.horiz ? 'row' : 'column' }}>
              <div style={{ display: 'flex', width: v.horiz ? w * 0.3 : h > 0 ? 34 : 0, height: v.horiz ? 34 : h * 0.3, borderRadius: 8, background: 'rgba(16,24,36,0.55)' }} />
              {red ? <div style={{ display: 'flex', position: 'absolute', left: 8, right: 8, top: (h - 12) / 2 - 3, height: 6, background: 'rgba(255,255,255,0.85)', borderRadius: 3 }} /> : null}
            </div>
          );
        })}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('parking', props, render);
}
