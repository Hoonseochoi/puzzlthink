import { ImageResponse } from 'next/og';
import { OG_SIZE, cachedImage, dataKey, fontsFor } from '@/lib/og';
import { beaten, fmtOneIn, fmtPercent, oneIn, topPercent } from '@/lib/threeDoors';
import { TdOgDoors } from '@/lib/threeDoorsOg';
import { fetchTdCard } from '@/lib/threeDoorsServer';

// A finished 3개의 문 run's share card (link preview, KakaoTalk card). A finished run never changes, so each picture
// is drawn once per edge location (cachedImage).
export async function GET(request: Request, { params }: { params: Promise<{ run: string }> }) {
  const { run } = await params;
  const en = new URL(request.url).searchParams.get('l') === 'en';
  const card = await fetchTdCard(run);
  if (!card) return new Response('Not found', { status: 404 });
  return cachedImage(dataKey('three-doors', run, en, card.rooms, card.nickname), async () => {
    const n = card.rooms;
    const x = fmtOneIn(oneIn(n), en);
    const pct = fmtPercent(topPercent(n));
    const beat = beaten(n);
    const kicker = en ? 'THREE DOORS · LUCK TEST' : '3개의 문 · 운 테스트';
    const who = card.nickname ? (en ? `${card.nickname}'s run` : `${card.nickname}님의 기록`) : (en ? 'A friend’s run' : '친구의 기록');
    const big = en ? `${n} ${n === 1 ? 'room' : 'rooms'}` : `${n}번째 방`;
    const odds = n === 0 ? (en ? 'Out in the first room' : '첫 번째 방에서 탈락') : en ? `1 in ${x} · top ${pct}%` : `1/${x} 확률 · 상위 ${pct}%`;
    const line = beat ? (en ? `Rarer than ${beat.en}` : `${beat.ko}보다 희귀`) : '';
    const cta = en ? 'How far can you get?' : '너는 몇 번째 방까지?';
    const fonts = await fontsFor(`${kicker}${who}${big}${odds}${line}${cta}PUZZLTHINKpuzzlthink.com0123456789/%.·`);
    return new ImageResponse(
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#0b0806', backgroundImage: 'radial-gradient(ellipse 70% 80% at 70% 60%, rgba(255,190,90,0.28), rgba(11,8,6,0) 70%)', fontFamily: 'Noto Sans KR', color: '#fff7e6', padding: 28 }}>
        <div style={{ display: 'flex', flex: 1, border: '3px solid #ffcf7a', borderRadius: 26, position: 'relative', padding: '46px 52px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center' }}>
            <div style={{ display: 'flex', fontSize: 26, fontWeight: 900, letterSpacing: 3, color: '#ffcf7a' }}>{kicker}</div>
            <div style={{ display: 'flex', marginTop: 14, fontSize: 34, fontWeight: 900, color: 'rgba(255,247,230,0.8)' }}>{who}</div>
            <div style={{ display: 'flex', marginTop: 4, fontSize: 128, fontWeight: 900, letterSpacing: -4, lineHeight: 1.05 }}>{big}</div>
            <div style={{ display: 'flex', marginTop: 6, fontSize: 40, fontWeight: 900, color: '#ffe27a' }}>{odds}</div>
            {line && <div style={{ display: 'flex', marginTop: 10, fontSize: 28, color: 'rgba(255,247,230,0.7)' }}>{line}</div>}
            <div style={{ display: 'flex', marginTop: 22, fontSize: 34, fontWeight: 900, color: '#ff8a5c' }}>{cta}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 10 }}><TdOgDoors scale={1.2} hell={n === 0} /></div>
          <div style={{ display: 'flex', position: 'absolute', top: 24, right: 34, fontSize: 22, fontWeight: 900, letterSpacing: 4, color: 'rgba(255,247,230,0.6)' }}>PUZZLTHINK</div>
          <div style={{ display: 'flex', position: 'absolute', bottom: 22, right: 34, fontSize: 22, fontWeight: 900, color: '#ffcf7a' }}>puzzlthink.com</div>
        </div>
      </div>,
      { ...OG_SIZE, fonts },
    );
  });
}
