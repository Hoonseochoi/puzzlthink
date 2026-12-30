import { ImageResponse } from 'next/og';
import { CERT_GAMES, clearLabel, fetchCert, formatClearDate } from '@/lib/hardClear';
import { OG_SIZE, cachedImage, dataKey, fontsFor } from '@/lib/og';
import { hellLabel } from '@/lib/hell';
import { eclipseSrc } from '@/components/hell/eclipseSvg';
import { FLAME_BY_STAT } from '@/components/hell/flame';

// The certificate picture: link preview for the share page and the "이미지 저장" download.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = new URL(request.url).searchParams.get('l') === 'en' ? 'en' : 'ko';
  const cert = await fetchCert(id);
  if (!cert) return new Response('Not found', { status: 404 });

  // Drawn again only when what the picture shows changes (the "N cleared so far" line grows).
  return cachedImage(dataKey('cert', id, locale, cert.tier, cert.game, cert.nickname, cert.clear_no, cert.cleared_at, cert.total), () => draw(cert, locale));
}

async function draw(cert: NonNullable<Awaited<ReturnType<typeof fetchCert>>>, locale: 'ko' | 'en'): Promise<Response> {
  const en = locale === 'en';
  if (cert.tier === 'hell') return hellImage(cert, en);
  const accent = CERT_GAMES[cert.game]?.color ?? '#ffd36e';
  const label = clearLabel(cert.game, locale);
  const kicker = en ? 'HARD CLEAR CERTIFICATE' : '어려움 클리어 인증서';
  const line = en ? `${cert.nickname} beat it as the No. ${cert.clear_no} player` : `${cert.nickname} 님이 ${cert.clear_no}번째로 클리어했어요`;
  const foot = `${formatClearDate(cert.cleared_at)} · ${en ? `${cert.total} cleared so far` : `지금까지 ${cert.total}명 클리어`}`;
  const fonts = await fontsFor(`${kicker}${label}${line}${foot}#0123456789PUZZLTHINKpuzzlthink.comNo.${en ? 'Unofficial fan game' : '비공식 팬 게임'}`);

  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', background: '#0b0c10', backgroundImage: `radial-gradient(ellipse 70% 70% at 50% 45%, ${accent}40, rgba(11,12,16,0) 70%)`, fontFamily: 'Noto Sans KR', color: '#f5f1e6', padding: 28 }}>
      <div style={{ display: 'flex', flex: 1, border: '3px solid #d9b25f', borderRadius: 26, padding: 10 }}>
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1.5px solid rgba(217,178,95,0.45)', borderRadius: 18, position: 'relative' }}>
          <div style={{ display: 'flex', position: 'absolute', top: 26, left: 34, fontSize: 24, fontWeight: 900, letterSpacing: 4, color: 'rgba(245,241,230,0.7)' }}>PUZZLTHINK</div>
          <div style={{ display: 'flex', position: 'absolute', top: 30, right: 34, fontSize: 18, fontWeight: 400, color: 'rgba(245,241,230,0.4)' }}>{en ? 'Unofficial fan game' : '비공식 팬 게임'}</div>
          <div style={{ display: 'flex', padding: '8px 22px', borderRadius: 999, background: '#d9b25f', color: '#1d1608', fontSize: 24, fontWeight: 900, letterSpacing: en ? 3 : 1 }}>{kicker}</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', marginTop: 8 }}>
            <div style={{ display: 'flex', fontSize: 70, fontWeight: 900, color: '#d9b25f', marginBottom: 34, marginRight: 6 }}>#</div>
            <div style={{ display: 'flex', fontSize: 190, fontWeight: 900, lineHeight: 1, letterSpacing: -6, color: '#ffe3a1' }}>{cert.clear_no}</div>
          </div>
          <div style={{ display: 'flex', marginTop: 10, fontSize: 52, fontWeight: 900, letterSpacing: -1 }}>{label}</div>
          <div style={{ display: 'flex', marginTop: 14, fontSize: 30, fontWeight: 400, color: 'rgba(245,241,230,0.8)' }}>{line}</div>
          <div style={{ display: 'flex', position: 'absolute', bottom: 26, left: 34, fontSize: 20, color: 'rgba(245,241,230,0.5)' }}>{foot}</div>
          <div style={{ display: 'flex', position: 'absolute', bottom: 26, right: 34, fontSize: 20, fontWeight: 900, color: accent }}>puzzlthink.com</div>
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts, headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400' } },
  );
}

/** 매우 어려움 certificate: the black stone's eclipse on the left, the number in gold fire on the right, a five-colour frame. */
async function hellImage(cert: NonNullable<Awaited<ReturnType<typeof fetchCert>>>, en: boolean) {
  const label = hellLabel(cert.game, en ? 'en' : 'ko');
  const flame = FLAME_BY_STAT[cert.game] ?? '#ff7a3a';
  const kicker = en ? 'VERY HARD CLEAR' : '매우 어려움 클리어 인증서';
  const by = en ? 'beat it as the' : '님이 이겼어요';
  const nth = en ? `No. ${cert.clear_no} player` : `전체 ${cert.clear_no}번째 클리어`;
  const foot = `${formatClearDate(cert.cleared_at)} · ${en ? `${cert.total} cleared so far` : `지금까지 ${cert.total}명 클리어`}`;
  const fonts = await fontsFor(`${kicker}${label}${cert.nickname}${by}${nth}${foot}#0123456789PUZZLTHINKpuzzlthink.comNo.AIHELLMODE${en ? 'Unofficial fan game' : '비공식 팬 게임'}`);
  const digits = String(cert.clear_no).length;
  const fire = { backgroundImage: 'linear-gradient(180deg, #ffffff 12%, #ffe49a 42%, #ff9a3a 68%, #ff3f7a 92%)', backgroundClip: 'text', color: 'transparent' } as const;
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', padding: 14, backgroundImage: 'linear-gradient(115deg, #ffcf4d, #ff6a3a 28%, #ff2f86 54%, #9a55ff 78%, #3fb6ff)', fontFamily: 'Noto Sans KR', color: '#fff' }}>
      <div style={{ display: 'flex', flex: 1, position: 'relative', borderRadius: 22, overflow: 'hidden', background: '#0a0614', backgroundImage: `radial-gradient(ellipse 60% 95% at 26% 50%, #4a1658 0%, rgba(28,12,52,0.9) 55%, rgba(10,6,20,0) 100%), radial-gradient(ellipse 50% 60% at 100% 100%, ${flame}44, rgba(10,6,20,0) 75%)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into the picture by Satori */}
        <img src={eclipseSrc(flame)} width={620} height={620} style={{ position: 'absolute', left: -36, top: -10 }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: 560, right: 44, top: 0, bottom: 0 }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', padding: '7px 20px', borderRadius: 999, background: flame, color: '#160714', fontSize: 24, fontWeight: 900, letterSpacing: en ? 2 : 0 }}>{kicker}</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', marginTop: 2 }}>
            <div style={{ display: 'flex', fontSize: digits > 3 ? 150 : 196, fontWeight: 900, lineHeight: 1.12, letterSpacing: -8, ...fire }}>{`#${cert.clear_no}`}</div>
          </div>
          <div style={{ display: 'flex', fontSize: en ? 38 : 46, fontWeight: 900, letterSpacing: -2 }}>{label}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', marginTop: 16, fontSize: 30 }}>
            <span style={{ fontWeight: 900, color: '#ffe49a', marginRight: 10 }}>{cert.nickname}</span><span style={{ color: 'rgba(255,255,255,0.82)' }}>{by}</span>
          </div>
          <div style={{ display: 'flex', marginTop: 4, fontSize: 26, color: 'rgba(255,255,255,0.7)' }}>{nth}</div>
        </div>
        <div style={{ display: 'flex', position: 'absolute', top: 24, right: 34, fontSize: 20, fontWeight: 900, letterSpacing: 3, color: 'rgba(255,255,255,0.75)' }}>PUZZLTHINK · AI HELL MODE</div>
        <div style={{ display: 'flex', position: 'absolute', bottom: 22, left: 560, fontSize: 19, color: 'rgba(255,255,255,0.6)' }}>{foot}</div>
        <div style={{ display: 'flex', position: 'absolute', bottom: 22, right: 34, fontSize: 20, fontWeight: 900, color: flame }}>puzzlthink.com</div>
      </div>
    </div>,
    { ...OG_SIZE, fonts, headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400' } },
  );
}
