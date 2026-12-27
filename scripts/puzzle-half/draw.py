# Turns a list of drawings into raw.json for pool.ts, and (with --sheet) into contact sheets to look at.
#   PYTHONPATH=scripts/puzzle-half:<folder of the list> uvx --python 3.12 --with numpy --with shapely --with pillow python scripts/puzzle-half/draw.py <list module> <out.json> [--sheet <prefix>]
# A list module fills OUT with (family, Korean name, English name, geometry, turn in degrees).
import importlib, json, sys
from shapely.geometry import Polygon
import kit
from kit import finish, paint
PX = 10000 / 328                      # one pixel of the stage on a 360 px wide phone

def check(rings):
    """What only the drawing tool can tell: every ring is simple, rings do not touch each other's area, and little of it is thinner than 3 px."""
    ps = [(sum(r[j - 2] * r[j + 1] - r[j] * r[j - 1] for j in range(0, len(r), 2)), Polygon(list(zip(r[::2], r[1::2])))) for r in rings]
    if not all(p.is_valid for _, p in ps): return 'a ring crosses itself', {}
    whole = Polygon()
    for _, p in ps: whole = whole.symmetric_difference(p)                              # an island may lie in a lake: a ring in a hole
    outer, holes, area = [p for a, p in ps if a > 0], [p for a, p in ps if a < 0], sum(a for a, _ in ps) / 2
    if abs(whole.area - area) > area * 1e-6: return 'rings overlap', {}
    thin = 1 - whole.buffer(-1.5 * PX).buffer(1.5 * PX).area / whole.area
    if thin > getattr(lst, 'THIN', .12): return f'{thin:.0%} is thinner than 3 px', {}
    if whole.area < 3e6: return f'covers only {whole.area / 1e6:.1f}% of the stage', {}
    hull = whole.convex_hull
    return None, {'thin': round(thin, 3), 'fill': round(whole.area / hull.area, 3), 'hull': [round(hull.centroid.x), round(hull.centroid.y)], 'edge': round(whole.length / hull.length, 2), 'holes': len(holes), 'pieces': len(outer)}
mod, out = sys.argv[1:3]; rows, bad, nth = [], [], {}
lst = importlib.import_module(mod)
for k in ('MAX_POINTS', 'ROUND', 'SIZE'): setattr(kit, k, getattr(lst, k, getattr(kit, k)))
own = getattr(lst, 'SKIN', {})
# Colour and stuff (src/components/puzzleHalf/shapeArt.ts): the list's own choice by Korean name, or the family's next one.
CYCLE = {
 'plain': ['stone/coral','jelly/sky','stone/amber','candy/pink','stone/teal','marble/cream','jelly/lime','stone/violet','dots/blue','wood/tan','jelly/rose','stone/green'],
 'lopsided': ['stone/orange','marble/teal','jelly/violet','wood/brown','stone/sky','ice/sky','candy/red','stone/lime','marble/rose','jelly/amber','stone/indigo','cloth/coral'],
 'star': ['stone/yellow','stone/coral','jelly/amber','space/indigo','candy/orange','jelly/pink','stone/violet','ice/teal'],
 'bite': ['cookie/tan','jelly/lime','stone/yellow','bake/amber','jelly/rose','stone/sky'],
 'hole': ['jelly/teal','stone/amber','candy/pink','steel/steel','marble/violet','wood/tan','stone/coral','jelly/sky'],
 'spiral': ['candy/pink','jelly/lime','stone/violet','candy/red','stone/teal','neon/indigo','jelly/orange'],
 'comb': ['stone/sky','neon/blue','jelly/coral','steel/steel','stone/lime','candy/teal','stone/pink'],
 'letter': ['candy/red','stone/amber','jelly/sky','candy/blue','stone/pink','jelly/lime','stone/violet','cookie/tan','marble/teal','neon/violet','stone/coral','candy/green'],
 'fractal': ['ice/sky','jelly/teal','stone/violet','map/green','marble/slate','neon/indigo','jelly/pink'],
 'isles': ['map/green','stone/sky','jelly/amber','marble/grey','stone/lime','jelly/violet','stone/coral'],
 'neck': ['stone/rose','jelly/lime','stone/blue','candy/amber','marble/teal','jelly/orange','stone/violet'],
 'map': ['map/green','map/amber','map/teal','map/coral','map/lime','map/sky','map/violet','map/tan','map/rose'],
 'thing': ['stone/coral','stone/sky','stone/amber','stone/teal','stone/violet','stone/lime','stone/pink'],
}
for fam, ko, en, g, turn, *more in lst.OUT:                  # more = (skin, painted parts, face): scripts of the second set
    rings = finish(g, turn=turn); why, facts = check(rings)
    if why: bad.append(f'{ko}: {why}')
    rows.append({'family': fam, 'ko': ko, 'en': en, 'rings': rings, 'skin': (more[0] if more else own.get(ko)) or CYCLE[fam][nth.get(fam, 0) % len(CYCLE[fam])], **({'art': paint(g, more[1], more[2], turn)} if more else {}), **facts}); nth[fam] = nth.get(fam, 0) + 1
if bad: print('\n'.join(bad)); sys.exit(1)
json.dump(rows, open(out, 'w'), ensure_ascii=False)
print(len(rows), 'shapes, points max', max(sum(len(r) for r in s['rings']) // 2 for s in rows))
if '--sheet' in sys.argv:
    from PIL import Image, ImageDraw, ImageFont
    pre = sys.argv[sys.argv.index('--sheet') + 1]; W, H, CELL = 12, 8, 150; font = ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc', 12)
    for k in range(0, len(rows), W * H):
        im = Image.new('RGB', (W * CELL, H * (CELL + 18)), '#f6f1e6'); d = ImageDraw.Draw(im)
        for i, s in enumerate(rows[k:k + W * H]):
            x, y = (i % W) * CELL, (i // W) * (CELL + 18); big = Image.new('L', (CELL * 3, CELL * 3), 0); bd = ImageDraw.Draw(big)
            for r in s['rings']:
                a = sum(r[j - 2] * r[j + 1] - r[j] * r[j - 1] for j in range(0, len(r), 2)); bd.polygon([(r[j] * CELL * 3 / 10000, r[j + 1] * CELL * 3 / 10000) for j in range(0, len(r), 2)], fill=255 if a > 0 else 0)
            im.paste('#17151f', (x, y), big.resize((CELL, CELL), Image.LANCZOS)); d.text((x + 4, y + CELL), f'{k + i} {s["ko"]}', font=font, fill='#d02a10')
        im.save(f'{pre}-{k // (W * H)}.png')
