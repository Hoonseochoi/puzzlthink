import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { N, parse } from '@/lib/parking';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Today’s Parking Lot';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL · 주차장', title: '오늘의 주차장', sub: '미래 차를 밀어 하이퍼카를 빛의 게이트로, 더 적은 수로 남의 주차장 뺏기', modes: ['새로운 맵 하루 30곳', '최소수 잠금', '히든 스테이지 : 헬모드'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL · PARKING', title: 'Today’s Parking Lot', sub: 'Slide the future cars, free the hypercar, steal lots in fewer moves', modes: ['30 new lots a day', 'Fewest-move lock', 'Hidden Stage: Hell Mode'] },
};
const ACCENT = '#ff4fd8';
const CYAN = '#3ee8ff';
// The title screen's lot (ParkingArt DEMO) mid-solve: the transit pulled down, the 2-bay car up, the hypercar rolling to the gate.
const BOARD = 'bbbD..' + '...D..' + '..aa..' + '.cc..C' + 'G..ddC' + 'G.e..C';
// muted metals, each with one neon accent (VehicleArt's paints)
const PAINT: [string, string][] = [['#3a4256', CYAN], ['#4a3a5e', ACCENT], ['#2f4a4c', '#7bffcf'], ['#55483a', '#ffd23e'], ['#3c3f4a', CYAN], ['#47334a', ACCENT]];

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, 'EXIT'));
  const cars = parse(BOARD) ?? [];
  const cell = 60, pad = 16, side = N * cell;
  const gy = pad + 2 * cell;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent={ACCENT} glow="rgba(255,79,216,0.26)" art={
      <div style={{ display: 'flex', position: 'relative', width: side + pad * 2 + 52, height: side + pad * 2 }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: side + pad * 2, height: side + pad * 2, borderRadius: 24, background: 'linear-gradient(160deg, #141a33 0%, #0a0c18 70%)', border: '3px solid rgba(62,232,255,0.45)', boxShadow: '0 0 40px rgba(62,232,255,0.18)' }} />
        {/* exit lane and the light gate */}
        <div style={{ display: 'flex', position: 'absolute', left: side + pad * 2 - 6, top: gy + 4, width: 58, height: cell - 8, background: 'linear-gradient(90deg, rgba(255,79,216,0.25), rgba(255,79,216,0))' }} />
        <div style={{ display: 'flex', position: 'absolute', left: side + pad * 2 - 10, top: gy + 2, width: 8, height: cell - 4, borderRadius: 4, background: ACCENT, boxShadow: `0 0 18px ${ACCENT}` }} />
        <div style={{ display: 'flex', position: 'absolute', left: side + pad * 2 + 8, top: gy - 22, fontSize: 16, fontWeight: 900, color: ACCENT, letterSpacing: 2 }}>EXIT</div>
        {/* bay lines */}
        {Array.from({ length: N - 1 }, (_, i) => <div key={`v${i}`} style={{ display: 'flex', position: 'absolute', left: pad + (i + 1) * cell - 1, top: pad + 6, width: 2, height: side - 12, background: 'rgba(62,232,255,0.2)' }} />)}
        {cars.map((v, i) => {
          const x = pad + (v.horiz ? v.pos : v.lane) * cell, y = pad + (v.horiz ? v.lane : v.pos) * cell;
          const w = (v.horiz ? v.len : 1) * cell, h = (v.horiz ? 1 : v.len) * cell;
          const hyper = v.id === 'a';
          const [paint, neon] = PAINT[i % PAINT.length];
          if (hyper) return (
            <div key={v.id} style={{ display: 'flex', position: 'absolute', left: x + 4, top: y + 8, width: w - 8, height: h - 16, borderRadius: 22, background: 'linear-gradient(180deg, #ffffff 0%, #ece4f4 55%, #c9bdd8 100%)', boxShadow: `0 0 26px ${CYAN}, 0 0 60px rgba(255,79,216,0.45)`, alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ display: 'flex', position: 'absolute', left: 10, right: 10, top: (h - 16) / 2 - 1.5, height: 3, background: '#e8a07a', borderRadius: 2 }} />
              <div style={{ display: 'flex', width: w * 0.34, height: h - 30, borderRadius: 12, background: '#1c2340' }} />
              <div style={{ display: 'flex', position: 'absolute', right: 3, top: 10, width: 4, height: h - 36, borderRadius: 2, background: CYAN }} />
            </div>
          );
          return (
            <div key={v.id} style={{ display: 'flex', position: 'absolute', left: x + 6, top: y + 6, width: w - 12, height: h - 12, borderRadius: v.len === 1 ? 999 : 12, background: paint, border: `2px solid ${neon}`, boxShadow: `0 0 12px ${neon}55`, alignItems: 'center', justifyContent: 'center', flexDirection: v.horiz ? 'row' : 'column' }}>
              <div style={{ display: 'flex', width: v.horiz ? w * 0.3 : 26, height: v.horiz ? 26 : h * 0.3, borderRadius: 7, background: 'rgba(8,10,20,0.7)' }} />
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
