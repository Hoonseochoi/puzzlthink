// Builds the display font of the 나의 퍼즐 결산 card and page (src/fonts/recap.woff2, family "PT Recap"): Black Han Sans
// cut down to the letters the card can draw: its own words (src/lib/yearRecap.ts), every game's name in Korean and English, and
// the words of the page (src/components/yearRecap/copy.ts). Black Han Sans, SIL Open Font License 1.1: renamed as the licence asks, credited in
// src/fonts/SHOW-FONTS-LICENSE.txt. After a new game or a changed word on the card run
//   node scripts/fonts/recap-font.mjs          (needs uv)
//   node scripts/fonts/recap-font.mjs --check  (only says which letters are missing)
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('../../', import.meta.url).pathname, out = join(root, 'src/fonts/recap.woff2');
const lib = readFileSync(join(root, 'src/lib/yearRecap.ts'), 'utf8');
const client = readFileSync(join(root, 'src/components/yearRecap/copy.ts'), 'utf8');
const names = ['ko', 'en'].map((l) => Object.values(JSON.parse(readFileSync(join(root, `src/messages/${l}.json`), 'utf8')).Common).filter((v) => typeof v === 'string').join('')).join('');
// Every character of both files, comments included: a safe superset of the words in them.
const strings = `${lib}${client}`;
const latin = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?'’\"&·-–+/()%#";
const text = [...new Set(`${latin}${names}${strings}`)].filter((c) => c >= ' ').sort().join('');

const py = `
import sys
from fontTools.ttLib import TTFont
from fontTools import subset
mode, src, out, text = sys.argv[1:]
f = TTFont(src); cmap = f.getBestCmap()
if mode == 'check':
    print(''.join(c for c in text if ord(c) not in cmap)); sys.exit()
o = subset.Options(); o.layout_features = ['kern']; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
s = subset.Subsetter(o); s.populate(text=text); s.subset(f)
for r in list(f['name'].names):
    if r.nameID in (1, 4, 16): r.string = 'PT Recap'
    elif r.nameID in (3, 6): r.string = 'PTRecap'
f.flavor = 'woff2'; f.save(out)
print(''.join(c for c in text if ord(c) not in cmap))
`;
/** public/fonts/recap-names.woff2 ("PT Recap Names"): the rest of the 2,350 everyday Korean syllables, for a friend's nickname on the card. */
const namesOut = join(root, 'public/fonts/recap-names.woff2');
const everyday = (() => { const d = new TextDecoder('euc-kr'); let t = ''; for (let a = 0xb0; a <= 0xc8; a++) for (let b = 0xa1; b <= 0xfe; b++) t += d.decode(new Uint8Array([a, b])); return t; })();
const rest = [...everyday].filter((c) => !text.includes(c)).join('');
const run = (mode, src, to = out, letters = text) => execFileSync('uvx', ['--quiet', '--from', 'fonttools[woff]', 'python', '-c', py, mode, src, to, letters], { encoding: 'utf8' }).trim();
if (process.argv.includes('--check')) {
  const missing = run('check', out);
  console.log(missing ? `missing: ${missing}` : 'every letter is there');
} else {
  const dir = mkdtempSync(join(tmpdir(), 'recap-')), ttf = join(dir, 'in.ttf');
  const res = await fetch('https://raw.githubusercontent.com/google/fonts/main/ofl/blackhansans/BlackHanSans-Regular.ttf');
  if (!res.ok) throw new Error(`font: ${res.status}`);
  writeFileSync(ttf, Buffer.from(await res.arrayBuffer()));
  const missing = run('cut', ttf);
  mkdirSync(join(root, 'public/fonts'), { recursive: true });
  run('cut', ttf, namesOut, rest);
  rmSync(dir, { recursive: true });
  console.log(`${out}: ${readFileSync(out).length} bytes, ${[...text].length} letters; names ${readFileSync(namesOut).length} bytes${missing ? `; not in Black Han Sans: ${missing}` : ''}`);
}
