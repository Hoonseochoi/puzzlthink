// 결과 그림 한 장 (1080×1080 PNG). 서버가 아니라 치는 사람의 브라우저에서 그려요. 이름이나 계정은 안 들어가요.
import { RATING_MAX } from './level';
import { coverUrl, type Song } from './songs';

const S = 1080;
export type StageCardText = { title: string; level: string; rating: number; grade: string; score: string; acc: string; combo: string; full: boolean; url: string };

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no cover')); i.src = src; });
function fit(c: CanvasRenderingContext2D, text: string, size: number, family: string, max: number) { let s = size; do { c.font = `900 ${s}px ${family}`; } while (c.measureText(text).width > max && (s -= 2) > 20); }
/** 퍼즐띵 빨간 돌 하나 (StageRating 과 같은 그림) */
function stone(c: CanvasRenderingContext2D, x: number, y: number, r: number, on: boolean) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (!on) { c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); return; }
  const g = c.createLinearGradient(x - r, y - r, x, y + r); g.addColorStop(0, '#ff3b4c'); g.addColorStop(1, '#c91a2b'); c.fillStyle = g; c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = r * 0.27; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - r * 0.05, y - r * 0.28); c.lineTo(x + r * 0.04, y - r * 0.05); c.moveTo(x + r * 0.5, y - r * 0.37); c.lineTo(x + r * 0.58, y - r * 0.16); c.stroke();
}

export async function drawStageCard(song: Song, text: StageCardText, family: string): Promise<Blob> {
  const cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const c = cv.getContext('2d'); if (!c) throw new Error('no canvas');
  const [art, floor] = song.cover ? await Promise.all([load(coverUrl(song, 'm')), load(coverUrl(song, 'bg'))]) : [null, null];
  c.fillStyle = song.art.stage; c.fillRect(0, 0, S, S);
  if (floor) c.drawImage(floor, 0, 0, S, S);
  const shade = c.createLinearGradient(0, 0, 0, S); shade.addColorStop(0, 'rgba(6,4,14,.15)'); shade.addColorStop(1, 'rgba(6,4,14,.72)'); c.fillStyle = shade; c.fillRect(0, 0, S, S);

  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = `italic 900 50px "Helvetica Neue", Arial, ${family}`;
  c.fillText('PUZZL', 70, 114); const w = c.measureText('PUZZL').width; c.fillStyle = '#d9b3ff'; c.fillText('STAGE', 70 + w, 114);

  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 50; c.shadowOffsetY = 18; c.fillStyle = song.art.main; c.beginPath(); c.roundRect(70, 170, 470, 470, 34); c.fill(); c.restore();
  if (art) { c.save(); c.beginPath(); c.roundRect(70, 170, 470, 470, 34); c.clip(); c.drawImage(art, 70, 170, 470, 470); c.restore(); }

  c.textAlign = 'center'; c.save(); c.shadowColor = song.art.neon; c.shadowBlur = 60; c.fillStyle = '#fff'; c.font = `900 340px ${family}`; c.fillText(text.grade, 790, 510); c.restore();
  if (text.full) { c.fillStyle = song.art.line; c.beginPath(); c.roundRect(640, 566, 300, 62, 31); c.fill(); c.fillStyle = '#140a1e'; c.font = `900 32px ${family}`; c.fillText('FULL COMBO', 790, 608); }

  c.textAlign = 'left'; c.fillStyle = '#fff'; fit(c, text.title, 62, family, 940); c.fillText(text.title, 70, 742);
  if (song.by) { c.fillStyle = 'rgba(255,255,255,.75)'; fit(c, `♪ ${song.by}`, 30, family, 360); c.textAlign = 'right'; c.fillText(`♪ ${song.by}`, 1010, 812); c.textAlign = 'left'; }
  c.fillStyle = 'rgba(255,255,255,.85)'; c.font = `900 38px ${family}`; c.fillText(text.level, 70, 814); const lw = c.measureText(text.level).width;
  for (let i = 0; i < RATING_MAX; i++) stone(c, 70 + lw + 44 + i * 46, 801, 19, i < text.rating);
  c.fillStyle = '#fff'; c.font = `900 104px ${family}`; c.fillText(text.score, 64, 930);
  c.textAlign = 'right'; c.font = `900 46px ${family}`; c.fillText(text.acc, 1010, 884); c.fillStyle = 'rgba(255,255,255,.75)'; c.font = `800 32px ${family}`; c.fillText(text.combo, 1010, 930);
  c.textAlign = 'center'; c.font = `800 32px ${family}`; c.fillText(text.url, S / 2, 1018);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
}
