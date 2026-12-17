import { ImageResponse } from 'next/og';
import { faceParts } from '@/lib/blockFaces';
import { GLASS, viewsOf } from '@/lib/blockstack';
import { cubeColor, isoSvgString } from '@/lib/blockstackIso';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'Block Stack';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL', title: '블록쌓기', sub: '다섯 방향 그림 보고 쌓기 · 정답은 하나', modes: ['기본 2문제 기록전', '유리 블록 모드', '맵 뺏기'], views: ['위', '앞', '오른쪽'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL', title: 'Block Stack', sub: 'Build it from five views · one answer', modes: ['Two-board race', 'Glass mode', 'Steal maps'], views: ['Top', 'Front', 'Right'] },
};

// The home tile's stepped tower: indigo, sky, green, yellow from the ground up, a red cap, one glass cube.
const N = 4, H = 4, NN = 16;
const BUILD = (() => {
  const heights = [4, 3, 2, 1, 3, 2, 1, 0, 2, 1, 0, 1, 1, 0, 1, 2];
  const layer = [6, 5, 4, 3];
  const b = new Array<number>(NN * H).fill(0);
  heights.forEach((h, i) => { for (let z = 0; z < h; z++) b[z * NN + i] = z === 3 ? 1 : layer[z]; });
  b[NN + 4] = GLASS;
  return b;
})();

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '✓'));
  const svg = isoSvgString(N, H, BUILD, 38, 30, 360, (v) => faceParts(v, 'happy'));
  const views = viewsOf(N, H, BUILD);
  const mini = (cells: number[], h: number, top: boolean) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {Array.from({ length: h }, (_, row) => (
        <div key={row} style={{ display: 'flex', gap: 3 }}>
          {Array.from({ length: N }, (_, x) => {
            const v = cells[(top ? row : h - 1 - row) * N + x];
            return <div key={x} style={{ display: 'flex', width: 18, height: 18, borderRadius: 5, background: v ? cubeColor(v) : 'rgba(255,255,255,0.08)' }} />;
          })}
        </div>
      ))}
    </div>
  );
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} kicker={c.kicker} title={c.title} sub={c.sub} modes={c.modes} accent="#a48bff" glow="rgba(139,108,255,0.45)" art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} width={360} height={300} alt="" style={{ objectFit: 'contain' }} />
        <div style={{ display: 'flex', gap: 12 }}>
          {([['top', N], ['front', H], ['right', H]] as const).map(([f, h], i) => (
            <div key={f} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: 8, borderRadius: 12, border: '2px solid rgba(63,212,126,0.6)', background: 'rgba(0,0,0,0.35)' }}>
              <div style={{ display: 'flex', fontSize: 16, fontWeight: 900, color: '#8ff0b6' }}>✓ {c.views[i]}</div>
              {mini(views[f], h, f === 'top')}
            </div>
          ))}
        </div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('block-stack', props, render);
}
