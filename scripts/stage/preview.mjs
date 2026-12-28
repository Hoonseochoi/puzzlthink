// 첫 화면에서 들려주는 미리듣기 토막을 잘라요 (맥의 afconvert 를 써요).
//   node scripts/stage/preview.mjs <음반 id> <시작 초> <길이 초>
//   public/audio/puzzle-stage/<id>.m4a → <id>-p.m4a. 마디 첫 박에서 시작하고 마디 단위 길이로 자르면 되풀이해도 자연스러워요.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [id, a, n] = process.argv.slice(2), from = Number(a), secs = Number(n);
if (!/^[a-z0-9-]+$/.test(id ?? '') || !(from >= 0) || !(secs > 0)) { console.error('node scripts/stage/preview.mjs <음반 id> <시작 초> <길이 초>'); process.exit(1); }
const dir = 'public/audio/puzzle-stage', tmp = mkdtempSync(join(tmpdir(), 'stage-')), wav = join(tmp, 'a.wav'), cut = join(tmp, 'b.wav'), out = `${dir}/${id}-p.m4a`;
execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@44100', '-c', '2', `${dir}/${id}.m4a`, wav]);
const b = readFileSync(wav);
let p = 12;
while (b.toString('ascii', p, p + 4) !== 'data') p += 8 + b.readUInt32LE(p + 4);
const rate = 44100, start = p + 8 + Math.round(from * rate) * 4, body = Buffer.from(b.subarray(start, start + Math.round(secs * rate) * 4)), len = body.length / 4;
for (let i = 0; i < len; i += 1) {
  const g = Math.min(1, i / (rate * 0.3), (len - i) / (rate * 1.2));
  for (const c of [0, 2]) body.writeInt16LE(Math.round(body.readInt16LE(i * 4 + c) * g), i * 4 + c);
}
const head = Buffer.alloc(44);
head.write('RIFF', 0); head.writeUInt32LE(36 + body.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(body.length, 40);
writeFileSync(cut, Buffer.concat([head, body]));
execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', '-q', '127', '-s', '0', cut, out]);
rmSync(tmp, { recursive: true });
console.log(out, `${secs}초`, `${(statSync(out).size / 1024).toFixed(0)}KB`);
