import { ImageResponse } from 'next/og';
import { generate } from '@/lib/kakuro';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Kakuro';

const COPY = {
  ko: { kicker: 'KAKURO · 덧셈 크로스워드', title: '카쿠로', sub: '칸을 이어 더하면 적힌 합, 겹치는 숫자 없이', modes: ['입문 6×6', '보통 8×8', '어려움 10×10'] },
  en: { kicker: 'KAKURO · CROSS SUMS', title: 'Kakuro', sub: 'Every run adds up to its clue, no digit twice', modes: ['Easy 6×6', 'Normal 8×8', 'Hard 10×10'] },
};
const ACCENT = '#ff9a5c';

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  // The home card's board (6×6, fixed seed), solved: clue cells with their diagonal, a number stone in every white cell.
  const n = 6, { puzzle, answer } = generate(n, 20271217);
  const clues = [...puzzle.across, ...puzzle.down].filter(Boolean).join('');
  const fonts = await fontsFor(overText(over) + ogText(c, answer.join('') + clues));
  const cell = 62, side = n * cell;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent={ACCENT} glow="rgba(255,154,92,0.26)" art={
      <div style={{ display: 'flex', padding: 10, borderRadius: 22, background: '#0a090c', border: `4px solid ${ACCENT}` }}>
        <div style={{ display: 'flex', position: 'relative', width: side, height: side }}>
          {answer.map((v, i) => {
            const r = Math.floor(i / n), col = i % n, x = col * cell, y = r * cell;
            if (!puzzle.black[i]) return (
              <div key={i} style={{ display: 'flex', position: 'absolute', left: x, top: y, width: cell, height: cell, alignItems: 'center', justifyContent: 'center', background: (r + col) % 2 ? '#231f27' : '#26222a' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 46, height: 46, borderRadius: 999, backgroundImage: 'radial-gradient(circle at 35% 30%, #ffffff, #eeebe4 62%, #bdb8ad)', border: `3px solid ${ACCENT}`, color: '#2b1300', fontSize: 26, fontWeight: 900 }}>{String(v)}</div>
              </div>
            );
            const a = puzzle.across[i], d = puzzle.down[i];
            return (
              <div key={i} style={{ display: 'flex', position: 'absolute', left: x + 2, top: y + 2, width: cell - 4, height: cell - 4, borderRadius: 6, background: '#0f0d12' }}>
                {a > 0 && <div style={{ display: 'flex', position: 'absolute', right: 6, top: 3, color: ACCENT, fontSize: 19, fontWeight: 900 }}>{String(a)}</div>}
                {d > 0 && <div style={{ display: 'flex', position: 'absolute', left: 6, bottom: 2, color: ACCENT, fontSize: 19, fontWeight: 900 }}>{String(d)}</div>}
              </div>
            );
          })}
          <svg width={side} height={side} viewBox={`0 0 ${side} ${side}`} style={{ position: 'absolute', left: 0, top: 0 }}>
            {answer.map((_, i) => (puzzle.black[i] && (puzzle.across[i] || puzzle.down[i])
              ? <line key={i} x1={(i % n) * cell + 7} y1={Math.floor(i / n) * cell + 7} x2={(i % n) * cell + cell - 7} y2={Math.floor(i / n) * cell + cell - 7} stroke="rgba(255,255,255,0.25)" strokeWidth="2" />
              : null))}
          </svg>
        </div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('kakuro', props, render);
}
