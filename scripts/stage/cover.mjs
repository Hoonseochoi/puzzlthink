// 자켓 원본 한 장에서 퍼즐스테이지가 쓰는 세 장을 만들어요.
//   node scripts/stage/cover.mjs <원본.png> <음반 id> [내보낼 폴더]
//   <id>.webp 640 (상세·결과) · <id>-s.webp 240 (선반 격자) · <id>-bg.webp (무대 바닥)
// 무대 바닥은 미리 흐리고 어둡게 구워요. 휴대폰이 매번 번짐을 그리지 않아도 되고, 그림이 밝든 대비가 세든 밝기가 같아져서 노트가 묻히지 않아요.
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const [src, id, out = 'public/puzzle-stage'] = process.argv.slice(2);
if (!src || !/^[a-z0-9-]+$/.test(id ?? '')) { console.error('node scripts/stage/cover.mjs <원본.png> <음반 id> [내보낼 폴더]'); process.exit(1); }
mkdirSync(out, { recursive: true });

const MEAN = 64, SPREAD = 24; // 구운 바닥의 평균 밝기와 흩어짐 (0~255)
const soft = await sharp(src).resize(480, 480, { fit: 'cover' }).blur(4).removeAlpha().png().toBuffer();
const { channels: c } = await sharp(soft).stats();
const lum = (k) => c[0][k] * 0.2126 + c[1][k] * 0.7152 + c[2][k] * 0.0722;
const gain = Math.min(1, MEAN / lum('mean'), SPREAD / lum('stdev')), lift = MEAN - lum('mean') * gain;
const made = {
  [`${id}.webp`]: sharp(src).resize(640, 640, { fit: 'cover' }).webp({ quality: 82 }),
  [`${id}-s.webp`]: sharp(src).resize(240, 240, { fit: 'cover' }).webp({ quality: 80 }),
  [`${id}-bg.webp`]: sharp(soft).linear(gain, lift).webp({ quality: 80 }),
};
for (const [name, img] of Object.entries(made)) { await img.toFile(`${out}/${name}`); console.log(name, `${(statSync(`${out}/${name}`).size / 1024).toFixed(0)}KB`); }
console.log('gain', gain.toFixed(2), 'lift', lift.toFixed(0));
