import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = "PUZZLTHINK Choice Hold'em";

const COPY = {
  ko: { kicker: '피의 게임X 파이널', title: '초이스 홀덤', sub: '내가 나누고, 네가 골라 — 숫자 1–5, 20장의 홀덤', modes: ['AI 어려움 5명', 'AI 중간 2명', '확률 패널'], up: '앞면', down: '뒷면' },
  en: { kicker: 'The Bloody Game X final', title: "Choice Hold'em", sub: "I split, you choose — a twenty-card hold'em", modes: ['5 Hard AI', '2 Medium AI', 'Live odds'], up: 'UP', down: 'DOWN' },
};

const TONE: Record<number, [string, string]> = { 1: ['#ffffff', '#8a8170'], 2: ['#6aa8ff', '#2b67c9'], 3: ['#3fd6a0', '#0f9467'], 4: ['#ffbe3d', '#b97c00'], 5: ['#2a2c35', '#23252d'] };
const PIPS: Record<number, [number, number][]> = { 1: [[50, 50]], 2: [[30, 30], [70, 70]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]] };

/** A card face: corner number and go-stone pips (as positioned divs: the image renderer takes flex boxes). */
function Card({ v, w }: { v: number; w: number }) {
  const h = Math.round(w * 1.42);
  const r = Math.round(w * (v === 1 ? 0.2 : 0.12));
  return (
    <div style={{ display: 'flex', position: 'relative', width: w, height: h, margin: '0 6px', borderRadius: 12, background: 'linear-gradient(160deg,#fffdf7,#ebe3d1)', boxShadow: '0 8px 20px rgba(0,0,0,.45)' }}>
      <div style={{ display: 'flex', position: 'absolute', left: 9, top: 5, fontSize: Math.round(w * 0.26), fontWeight: 900, color: TONE[v][1] }}>{String(v)}</div>
      {(PIPS[v] ?? [[50, 50]]).map(([x, y], i) => (
        <div key={i} style={{ display: 'flex', position: 'absolute', left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2, marginLeft: -r, marginTop: -r, borderRadius: r, background: TONE[v][0], border: `2px solid ${TONE[v][1]}`, alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', width: Math.max(3, r * 0.22), height: r * 0.5, borderRadius: 3, background: v === 1 ? '#2a2a30' : '#ffffff', marginRight: r * 0.3 }} />
          <div style={{ display: 'flex', width: Math.max(3, r * 0.22), height: r * 0.5, borderRadius: 3, background: v === 1 ? '#2a2a30' : '#ffffff' }} />
        </div>
      ))}
    </div>
  );
}

function Back({ w }: { w: number }) {
  const h = Math.round(w * 1.42);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: w, height: h, margin: '0 6px', borderRadius: 12, background: 'linear-gradient(160deg,#1d2a4a,#0c1224)', border: '2px solid rgba(79,227,193,.45)', transform: 'rotate(6deg)', boxShadow: '0 8px 20px rgba(0,0,0,.45)' }}>
      <div style={{ display: 'flex', width: 22, height: 44, borderRadius: '22px 0 0 22px', background: '#f4f0e6', marginRight: 5 }} />
      <div style={{ display: 'flex', width: 22, height: 44, borderRadius: '0 22px 22px 0', background: '#121318' }} />
    </div>
  );
}

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456789·UPDOWN'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} kicker={c.kicker} title={c.title} sub={c.sub} modes={c.modes} accent="#4fe3c1" glow="rgba(79,227,193,0.28)" art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: 392, height: 392, borderRadius: 18, background: 'radial-gradient(circle at 50% 30%, #18483f, #0a1517 78%)', border: '3px solid #1f6b5b' }}>
        <div style={{ display: 'flex' }}>{[4, 4, 2].map((v, i) => <Card key={i} v={v} w={82} />)}</div>
        <div style={{ display: 'flex', marginTop: 24, alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><Card v={1} w={70} /><div style={{ display: 'flex', marginTop: 8, padding: '3px 12px', borderRadius: 999, background: '#4fe3c1', color: '#05241c', fontSize: 18, fontWeight: 900 }}>{c.up}</div></div>
          <div style={{ display: 'flex', width: 18 }} />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><Back w={70} /><div style={{ display: 'flex', marginTop: 8, padding: '3px 12px', borderRadius: 999, background: 'rgba(255,255,255,.14)', color: '#ffffff', fontSize: 18, fontWeight: 900 }}>{c.down}</div></div>
        </div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('choice-holdem', props, render);
}
