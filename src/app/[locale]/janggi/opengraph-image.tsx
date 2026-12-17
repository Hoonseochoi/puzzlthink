import { ImageResponse } from 'next/og';
import { GameOgCard, JanggiTile, OG_SIZE, THUMB_SIZE, fontsFor, ogLocale, ogText, overText, cachedOg, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK 12 Janggi';

const COPY = {
  ko: { title: '십이장기', kicker: '더 지니어스 3·4', sub: '12칸 위의 수싸움 — 왕을 잡거나 적진에 입성하라', modes: ['AI 대전', '1:1 친구와'] },
  en: { title: '12 Janggi', kicker: 'The Genius 3·4', sub: 'A duel on 12 squares — capture the king or march in', modes: ['vs AI', '1:1 with a friend'] },
};
const RED = '#ff5b3a', JADE = '#17c39a';
const BOARD: [string, string, boolean][][] = [
  [['將', JADE, true], ['王', JADE, true], ['相', JADE, true]],
  [['', '', false], ['子', JADE, true], ['', '', false]],
  [['', '', false], ['子', RED, false], ['', '', false]],
  [['相', RED, false], ['王', RED, false], ['將', RED, false]],
];

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c), '將王相子');
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#e8c170" glow="rgba(23,195,154,0.24)" artBox={430} art={
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14, background: '#0f1116', border: '3px solid rgba(232,193,112,0.6)', borderRadius: 26 }}>
        {BOARD.map((row, r) => (
          <div key={r} style={{ display: 'flex', gap: 8 }}>
            {row.map(([glyph, color, flipped], col) => (
              <div key={col} style={{ display: 'flex', width: 96, height: 96, borderRadius: 14, justifyContent: 'center', alignItems: 'center', background: r === 0 ? 'rgba(23,195,154,0.16)' : r === 3 ? 'rgba(255,91,58,0.18)' : 'rgba(255,255,255,0.04)' }}>
                {glyph ? <JanggiTile glyph={glyph} color={color} size={84} flipped={flipped} /> : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('janggi', props, render);
}
