#!/bin/zsh
# Builds the display fonts of /shows (src/fonts/show-*.woff2): one Korean and one Latin face per show, cut down to the
# letters the page's headlines use, so each is a few KB. Sources: github.com/google/fonts (ofl/), SIL Open Font License 1.1.
# Subsets are renamed (family "PT Show …") as the licence asks of modified fonts; credits in src/fonts/SHOW-FONTS-LICENSE.txt.
#
# A new season whose name uses a letter not listed here falls back to the system serif: add its name to the KO_* line and run
#   zsh scripts/fonts/show-hub-fonts.sh
# Needs uv (fontTools and brotli are fetched into a throwaway environment).
set -e
cd "$(dirname "$0")/../.."
KO_DEVIL='데블스 플랜 데드 어게인 데스룸 시즌 0123456789'
KO_GENIUS='더 지니어스 그랜드 파이널 블랙가넷 룰 브레이커 게임의 법칙 시즌 0123456789'
KO_SOCIETY='소사이어티 게임 시즌 0123456789'
LATIN="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:&'’-!?"
B=https://raw.githubusercontent.com/google/fonts/main/ofl
T=$(mktemp -d)
cut() { # source path, output name, family name, text, [wght]
  curl -sfL "$B/$1" -o "$T/in.ttf"
  uvx --quiet --from 'fonttools[woff]' python - "$T/in.ttf" "src/fonts/$2.woff2" "$3" "$4" "${5:-}" <<'PY'
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
src, out, family, text, wght = sys.argv[1:]
f = TTFont(src)
if wght and 'fvar' in f: f = instancer.instantiateVariableFont(f, {'wght': float(wght)})
o = subset.Options(); o.layout_features = ['kern', 'liga']; o.hinting = False; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
s = subset.Subsetter(o); s.populate(text=text); s.subset(f)
for r in list(f['name'].names):
    if r.nameID in (1, 4, 16): r.string = family
    elif r.nameID in (3, 6): r.string = family.replace(' ', '')
f.flavor = 'woff2'; f.save(out)
PY
  ls -l "src/fonts/$2.woff2" | awk '{print $5, $9}'
}
cut 'hahmlet/Hahmlet%5Bwght%5D.ttf' show-devil-ko 'PT Show Devil KO' "$KO_DEVIL" 900
cut 'grenzegotisch/GrenzeGotisch%5Bwght%5D.ttf' show-devil-en 'PT Show Devil EN' "$LATIN" 800
cut 'notoserifkr/NotoSerifKR%5Bwght%5D.ttf' show-genius-ko 'PT Show Genius KO' "$KO_GENIUS" 900
cut limelight/Limelight-Regular.ttf show-genius-en 'PT Show Genius EN' "$LATIN"
cut blackhansans/BlackHanSans-Regular.ttf show-society-ko 'PT Show Society KO' "$KO_SOCIETY"
cut anton/Anton-Regular.ttf show-society-en 'PT Show Society EN' "$LATIN"
rm -rf "$T"
