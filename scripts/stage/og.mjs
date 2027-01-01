// 링크 미리보기 그림 (1200×630)을 미리 구워요. 요청마다 그리지 않아서 서버 비용이 없어요.
//   node scripts/stage/og.mjs [내보낼 폴더]
//   음반마다 <id>-og.jpg, 게임 주소와 곡 신청 안내에는 stage-og.jpg, 친구랑 1:1 대결에는 duel-og.jpg. 자켓(<id>.webp)을 뽑은 다음에 돌려요.
// 글자는 이 컴퓨터의 글꼴로 그려요. 곡 이름, BPM, 주소만 들어가서 한국어와 영어가 같이 써요.
import { readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';

const DIR = 'public/puzzle-stage', out = process.argv[2] ?? DIR, W = 1200, H = 630;
const src = readFileSync('src/lib/stage/songs.ts', 'utf8');
const songs = [...src.matchAll(/id: '([a-z0-9-]+)',\s+no: (\d+),[\s\S]*?en: \{ title: '([^']+)'[\s\S]*?bpm: ([\d.]+),[\s\S]*?cover: (true|false),[\s\S]*?main: '(#\w+)'[\s\S]*?neon: '(#\w+)'/g)]
  .map(([, id, no, title, bpm, cover, main, neon]) => ({ id, no: Number(no), title, bpm: Math.round(Number(bpm)), cover: cover === 'true', main, neon })).filter((s) => s.cover);
if (!songs.length) throw new Error('songs.ts 에서 음반을 못 읽었어요');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FONT = `font-family="Apple SD Gothic Neo, Pretendard, Helvetica Neue, Arial" font-weight="800"`;

const svg = (body, w = W, h = H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
const cover = (id, size) => sharp(`${DIR}/${id}.webp`).resize(size, size).composite([{ input: svg(`<rect width="${size}" height="${size}" rx="${size * 0.07}" fill="#fff"/>`, size, size), blend: 'dest-in' }]).png().toBuffer();
const turned = async (id, size, deg) => { const b = await sharp(await cover(id, size)).rotate(deg, { background: '#0000' }).png().toBuffer(), m = await sharp(b).metadata(); return { b, w: m.width, h: m.height }; };
const disc = (cx, cy, r, s) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#121214"/>${[0.94, 0.86, 0.78, 0.7, 0.62, 0.54, 0.46].map((k) => `<circle cx="${cx}" cy="${cy}" r="${r * k}" fill="none" stroke="#2f2f34" stroke-width="2.4"/>`).join('')}<circle cx="${cx}" cy="${cy}" r="${r * 0.36}" fill="${s.main}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.05}" fill="#121214"/>`;
const mark = await sharp(`${DIR}/mark.webp`).resize(76, 76).png().toBuffer();
const word = (x, y, size) => `<text x="${x}" y="${y}" font-family="Helvetica Neue, Arial" font-weight="900" font-style="italic" font-size="${size}" letter-spacing="-1" fill="#fff">PUZZL<tspan fill="#d9b3ff">STAGE</tspan></text>`;
/** 한 줄에 안 들어가면 낱말 사이에서 나눠요 (라틴 글자는 0.56, 한글은 1 칸으로 어림). */
const wide = (s) => [...s].reduce((n, c) => n + (/[ㄱ-힣]/.test(c) ? 1 : c === ' ' ? 0.28 : 0.58), 0);
function lines(text, width) {
  for (let size = 92; size > 40; size -= 4) {
    const rows = [''];
    for (const w of text.split(' ')) { const next = `${rows.at(-1)} ${w}`.trim(); if (rows.at(-1) && wide(next) * size > width) rows.push(w); else rows[rows.length - 1] = next; }
    if (rows.length <= 3 && rows.every((r) => wide(r) * size <= width)) return { size, rows };
  }
  return { size: 40, rows: [text] };
}
async function save(name, back, layers) {
  const base = await sharp(`${DIR}/${back}.webp`).resize(W, H, { fit: 'cover' }).blur(26).modulate({ brightness: 0.62 }).toBuffer();
  await sharp(base).composite([{ input: svg('<defs><linearGradient id="g"><stop stop-color="#0b0716" stop-opacity=".86"/><stop offset=".55" stop-color="#0b0716" stop-opacity=".5"/><stop offset="1" stop-color="#0b0716" stop-opacity=".12"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/>') }, ...layers]).jpeg({ quality: 84, mozjpeg: true }).toFile(`${out}/${name}`);
  console.log(name, `${(statSync(`${out}/${name}`).size / 1024).toFixed(0)}KB`);
}

for (const s of songs) {
  const { size, rows } = lines(s.title, 540), top = 330 - ((rows.length - 1) * size * 1.06) / 2 + size * 0.2;
  const text = rows.map((r, i) => `<text x="64" y="${top + i * size * 1.06}" ${FONT} font-size="${size}" letter-spacing="-2" fill="#fff">${esc(r)}</text>`).join('');
  await save(`${s.id}-og.jpg`, s.id, [
    { input: svg(`${disc(960, 315, 214, s)}${word(154, 112, 46)}${text}<text x="66" y="${top + (rows.length - 1) * size * 1.06 + 62}" ${FONT} font-size="32" fill="#fff" opacity=".82">Rhythm game · ${s.bpm} BPM</text><text x="66" y="568" ${FONT} font-size="28" fill="#fff" opacity=".7">puzzlthink.com</text>`) },
    { input: mark, left: 62, top: 58 }, { input: await cover(s.id, 440), left: 650, top: 95 }]);
}
// 게임 주소: 음반 석 장을 부채처럼
const fan = songs.slice(-3), at = [[600, -9], [735, 0], [870, 9]].slice(0, fan.length), cards = await Promise.all(fan.map((s, i) => turned(s.id, 300, at[i][1])));
const order = fan.length === 3 ? [0, 2, 1] : fan.map((_, i) => i);
await save('stage-og.jpg', fan.at(-1).id, [
  { input: svg(`${word(64, 340, 76)}<text x="68" y="402" ${FONT} font-size="34" fill="#fff" opacity=".85">Rhythm game</text><text x="66" y="568" ${FONT} font-size="28" fill="#fff" opacity=".7">puzzlthink.com</text>`) },
  { input: await sharp(`${DIR}/mark.webp`).resize(150, 150).png().toBuffer(), left: 62, top: 100 },
  ...order.map((i) => ({ input: cards[i].b, left: Math.round(at[i][0] + 150 - cards[i].w / 2), top: Math.round(315 + Math.abs(at[i][1]) * 3 - cards[i].h / 2) }))]);
// 친구랑 1:1 대결: 위에는 밀어내는 게이지, 가운데는 돌 둘과 VS, 양옆은 콤보
const stone = (cx, a, b, ring) => `<defs><radialGradient id="s${cx}" cx=".36" cy=".3" r=".75"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><circle cx="${cx}" cy="330" r="116" fill="url(#s${cx})" stroke="${ring}" stroke-width="12"/>`;
await save('duel-og.jpg', fan.at(-1).id, [{ input: svg(`<defs><linearGradient id="m"><stop stop-color="#1fd8b4"/><stop offset="1" stop-color="#38e8ff"/></linearGradient><linearGradient id="f"><stop stop-color="#ff9a5c"/><stop offset="1" stop-color="#ff4f79"/></linearGradient></defs>
<path d="M0 0H738L716 64H0Z" fill="url(#m)"/><path d="M738 0H1200V64H716Z" fill="url(#f)"/><path d="M742 -6L712 70" stroke="#fff" stroke-width="8"/><text x="694" y="46" text-anchor="end" font-family="Helvetica Neue, Arial" font-weight="900" font-style="italic" font-size="40" fill="#04231f">+12,340</text>
${stone(330, '#7a8099', '#0d0e17', '#2fe0c8')}${stone(870, '#ffffff', '#c9c5d6', '#ff6a86')}<text x="600" y="368" text-anchor="middle" font-family="Helvetica Neue, Arial" font-weight="900" font-style="italic" font-size="120" fill="#fff">VS</text>
<text x="330" y="186" text-anchor="middle" font-family="Helvetica Neue, Arial" font-weight="900" font-style="italic" font-size="84" fill="#7df5de">128</text><text x="870" y="186" text-anchor="middle" font-family="Helvetica Neue, Arial" font-weight="900" font-style="italic" font-size="84" fill="#ff9db0" opacity=".5">97</text>
<text x="600" y="548" text-anchor="middle" font-family="Helvetica Neue, Arial" font-weight="900" font-style="italic" font-size="64" letter-spacing="-1" fill="#fff">PUZZL<tspan fill="#d9b3ff">STAGE</tspan></text><text x="600" y="594" text-anchor="middle" ${FONT} font-size="28" fill="#fff" opacity=".75">puzzlthink.com</text>`) }]);
