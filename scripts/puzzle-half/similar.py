# Near duplicates among shapes: every outline is moved to its centre of area, scaled to the same area, turned in 15° steps and
# mirrored, and laid over every other one; the score is the best overlap (shared area / joint area; 1 = the same shape).
#   uvx --python 3.12 --with numpy --with pillow python scripts/puzzle-half/similar.py <new.json> <all.json …> [--over 0.86]
# Files: raw shape lists of draw.py. Names present in the first file count as new.
import json, sys, math
import numpy as np
from PIL import Image, ImageDraw
args = [a for a in sys.argv[1:] if not a.startswith('--')]; over = float(sys.argv[sys.argv.index('--over') + 1]) if '--over' in sys.argv else .86
if '--over' in sys.argv: args.remove(sys.argv[sys.argv.index('--over') + 1])
N = 56; new = json.load(open(args[0])); rows = list(new)
for f in args[1:]: rows += json.load(open(f))
def mask(s, turn=0, flip=1):
    rs = [np.array(r, float).reshape(-1, 2) for r in s['rings']]; a = cx = cy = 0
    for r in rs:
        q = np.roll(r, 1, 0); c = q[:, 0] * r[:, 1] - r[:, 0] * q[:, 1]; a += c.sum(); cx += ((q[:, 0] + r[:, 0]) * c).sum(); cy += ((q[:, 1] + r[:, 1]) * c).sum()
    m = np.array([cx, cy]) / (3 * a); k = N * .42 / math.sqrt(a / 2); co, si = math.cos(turn), math.sin(turn); im = Image.new('L', (N * 2, N * 2), 0); d = ImageDraw.Draw(im)
    for r in rs:
        p = (r - m) * k * [flip, 1]; p = p @ np.array([[co, si], [-si, co]]); q = np.roll(r, 1, 0)
        d.polygon([tuple(v) for v in (p + N / 2) * 2], fill=255 if (q[:, 0] * r[:, 1] - r[:, 0] * q[:, 1]).sum() > 0 else 0)
    return np.asarray(im.resize((N, N), Image.BOX), np.float32).ravel() / 255
base = np.stack([mask(s) for s in rows]); size = base.sum(1); out = []
for i, s in enumerate(new):
    best = np.zeros(len(rows))
    v = np.stack([mask(s, math.radians(15 * t), f) for t in range(24) for f in (1, -1)]); both = v @ base.T; best = (both / (v.sum(1)[:, None] + size[None] - both)).max(0)
    for j in np.argsort(-best)[:4]:
        if j != i and best[j] >= over and not (j < i and j < len(new)): out.append((best[j], s['ko'], rows[j]['ko']))
print(len(new), 'new against', len(rows), '— pairs over', over, ':', len(out))
for b, x, y in sorted(out, reverse=True): print(f'{b:.3f}  {x}  ~  {y}')
