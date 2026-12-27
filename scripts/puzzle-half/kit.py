# 퍼즐하프: drawing kit for the shapes (offline tool, needs shapely; run through uvx, see README.md here).
# Small pieces (circles, strokes, smooth outlines …) and the procedural families built from them. Units are free, y points
# down; `finish` scales a drawing onto the game's 10000 × 10000 stage in whole numbers. What the days get is decided by
# a private list; this file and practice.py are all that is public.
import math, random
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from shapely import affinity, set_precision, make_valid, minimum_bounding_circle, minimum_bounding_radius

TAU = math.tau
SEG = 48

# ── pieces ──
def C(x, y, r): return Point(x, y).buffer(r, quad_segs=SEG)
def E(x, y, a, b, rot=0): return affinity.rotate(affinity.scale(Point(x, y).buffer(1, quad_segs=SEG), a, b, origin=(x, y)), rot, origin=(x, y))
def R(x0, y0, x1, y1): return box(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))
def RR(x0, y0, x1, y1, r): return R(x0 + r, y0 + r, x1 - r, y1 - r).buffer(r, quad_segs=16)
def P(*pts): return make_valid(Polygon(pts))
def U(*gs): return unary_union([g for g in gs])
def D(a, *bs): return a.difference(U(*bs))
def X(a, b): return a.intersection(b)
def rot(g, deg, o=(0, 0)): return affinity.rotate(g, deg, origin=o)
def tr(g, dx, dy): return affinity.translate(g, dx, dy)
def sc(g, k, ky=None, o=(0, 0)): return affinity.scale(g, k, ky if ky is not None else k, origin=o)
def mir(g, x=0): return affinity.scale(g, -1, 1, origin=(x, 0))
def sym(g, x=0): return U(g, mir(g, x))
def rnd(g, r): return g.buffer(-r, quad_segs=12).buffer(2 * r, quad_segs=12).buffer(-r, quad_segs=12)   # round every corner
def L(pts, w, cap='round', join='round'): return LineString(pts).buffer(w / 2, cap_style=cap, join_style=join, quad_segs=16)
def arc(x, y, r, a0, a1, n=64): return [(x + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), y + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def A(x, y, r, a0, a1, w, cap='round'): return L(arc(x, y, r, a0, a1), w, cap)
def curve(pts, closed=True, n=14):
    """A smooth line through the points (Catmull–Rom)."""
    k, out = len(pts), []
    for i in range(k if closed else k - 1):
        g = (lambda j: pts[j % k]) if closed else (lambda j: pts[max(0, min(k - 1, j))])
        p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
        for s in range(n):
            t = s / n; t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3) for d in (0, 1)))
    if not closed: out.append(tuple(pts[-1]))
    return out
def S(*pts): return make_valid(Polygon(curve(list(pts))))                       # smooth closed outline
def W(pts, w, cap='round'): return L(curve(list(pts), closed=False), w, cap)    # smooth stroke
def taper(pts, w0, w1, n=60):
    """A smooth stroke that goes from width w0 to w1 (tails, horns, tentacles)."""
    line = LineString(curve(list(pts), closed=False)); ds = [line.interpolate(i / n, normalized=True) for i in range(n + 1)]
    return U(*[U(C(ds[i].x, ds[i].y, (w0 + (w1 - w0) * i / n) / 2), C(ds[i + 1].x, ds[i + 1].y, (w0 + (w1 - w0) * (i + 1) / n) / 2)).convex_hull for i in range(n)])

# ── families ──
def ngon(n, r=50, a=-90, ry=None): return P(*[(r * math.cos(math.radians(a + 360 * i / n)), (ry or r) * math.sin(math.radians(a + 360 * i / n))) for i in range(n)])
def convex(seed, n=7, squash=1.0):
    g = random.Random(seed); a = sorted(g.uniform(0, TAU) for _ in range(n)); return Polygon([(50 * math.cos(t) * g.uniform(.72, 1), 50 * squash * math.sin(t) * g.uniform(.72, 1)) for t in a]).convex_hull
def star(n, inner=.42, r=50, a=-90, arms=None):
    pts = []
    for i in range(n):
        k = arms[i % len(arms)] if arms else 1
        pts += [(r * k * math.cos(math.radians(a + 360 * i / n)), r * k * math.sin(math.radians(a + 360 * i / n))), (r * inner * math.cos(math.radians(a + 360 * (i + .5) / n)), r * inner * math.sin(math.radians(a + 360 * (i + .5) / n)))]
    return P(*pts)
def gear(n, r=42, tooth=9, wide=.5, hole=0, missing=(), at=(0, 0)):
    g = C(0, 0, r)
    for i in range(n):
        if i in missing: continue
        w = TAU * r / n * wide / 2; g = U(g, rot(P((r - 3, -w), (r + tooth, -w * .72), (r + tooth, w * .72), (r - 3, w)), 360 * i / n - 90))
    return D(g, C(*at, hole)) if hole else g
def saw(n, r=50, depth=9, hole=7):
    pts = []
    for i in range(n): a = TAU * i / n; b = TAU * (i + .85) / n; pts += [(r * math.cos(a), r * math.sin(a)), ((r - depth) * math.cos(b), (r - depth) * math.sin(b))]
    return D(P(*pts), C(0, 0, hole)) if hole else P(*pts)
def crescent(r=50, r2=42, dx=22, dy=0): return D(C(0, 0, r), C(dx, dy, r2))
def pac(mouth=60, r=50, turn=0): return rot(D(C(0, 0, r), P((0, 0), (200, -200 * math.tan(math.radians(mouth / 2))), (200, 200 * math.tan(math.radians(mouth / 2))))), turn)
def bitten(g, *bites): return D(g, *[C(*b) for b in bites])
def bite(x, y, r, n=5, a0=0, a1=360):
    """A bite with tooth marks."""
    return U(C(x, y, r * .86), *[C(x + r * .72 * math.cos(math.radians(a0 + (a1 - a0) * i / n)), y + r * .72 * math.sin(math.radians(a0 + (a1 - a0) * i / n)), r * .34) for i in range(n + 1)])
def cheese(seed, n=7, body=None, lo=4, hi=12, gap=2.5):
    g = random.Random(seed); body = body or C(0, 0, 50); x0, y0, x1, y1 = body.bounds; holes, safe = [], body.buffer(-3)
    for _ in range(4000):
        if len(holes) >= n: break
        c = C(g.uniform(x0, x1), g.uniform(y0, y1), g.uniform(lo, hi))
        if safe.contains(c) and all(c.distance(h) > gap for h in holes): holes.append(c)
    return D(body, *holes)
def ring(r=50, hole=26, dx=0, dy=0): return D(C(0, 0, r), C(dx, dy, hole))
def frame(w=90, h=90, x0=12, y0=12, x1=60, y1=70): return D(R(0, 0, w, h), R(x0, y0, x1, y1))
def chain(n=4, r=16, t=6, grow=1.0):
    gs, x, k = [], 0, 1.0
    for i in range(n):
        gs.append(D(E(x, 0, r * k, r * k * .72), E(x, 0, (r - t) * k, (r * .72 - t) * k))); nx = x + (r * k + r * k * grow) - t * .8 * k; x, k = nx, k * grow
    return U(*gs)
def grid(nx, ny, cell=14, bar=5, drop=()):
    w, h = nx * cell + bar, ny * cell + bar
    return D(R(0, 0, w, h), *[R(bar + i * cell, bar + j * cell, (i + 1) * cell, (j + 1) * cell) for i in range(nx) for j in range(ny) if (i, j) not in drop])
def spiral(turns=3, r0=5, r1=46, w0=7, w1=7, start=0):
    n = int(90 * turns); pts = []
    for i in range(n + 1): a = math.radians(start + 360 * turns * i / n); r = r0 + (r1 - r0) * i / n; pts.append((r * math.cos(a), r * math.sin(a)))
    return U(*[U(C(*pts[i], (w0 + (w1 - w0) * i / n) / 2), C(*pts[i + 1], (w0 + (w1 - w0) * (i + 1) / n) / 2)).convex_hull for i in range(n)])
def sqspiral(n=9, step=9, w=5.5, ratio=1.0):
    x = y = 0; pts = [(0, 0)]; d = [(1, 0), (0, 1), (-1, 0), (0, -1)]
    for i in range(n): k = (i // 2 + 1) * step; x += d[i % 4][0] * k * ratio; y += d[i % 4][1] * k; pts.append((x, y))
    return L(pts, w, 'square', 'mitre')
def comb(lens, w=6, gap=5, spine=10): return U(R(0, -spine, len(lens) * (w + gap) - gap, 0), *[R(i * (w + gap), -1, i * (w + gap) + w, l) for i, l in enumerate(lens)])
def stairs(steps): 
    x, pts = 0, [(0, 0)]
    for w, h in steps: pts += [(x, -h), (x + w, -h)]; x += w
    return P(*pts, (x, 0))
def zigzag(n=6, dx=14, h=40, w=8, fall=0): return L([(i * dx, (h if i % 2 else 0) + i * fall) for i in range(n + 1)], w, 'flat', 'mitre')
def wave(n=3, dx=30, h=16, w=9, grow=0): return L([(t, (h + grow * t) * math.sin(TAU * t / dx)) for t in [i * dx * n / 200 for i in range(201)]], w)
def snake(rows=5, w=70, step=13, t=7, shrink=0):
    pts = []
    for i in range(rows): a, b = shrink * i, w - shrink * i * .3; pts += [(a, i * step), (b, i * step)] if i % 2 == 0 else [(b, i * step), (a, i * step)]
    return L(pts, t)
def koch(g, depth=3, sign=1):
    pts = list(orient(g).exterior.coords)[:-1]
    for _ in range(depth):
        out = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            dx, dy = (x1 - x0) / 3, (y1 - y0) / 3; ax, ay, bx, by = x0 + dx, y0 + dy, x0 + 2 * dx, y0 + 2 * dy; c, s = .5, -sign * math.sqrt(3) / 2
            out += [(x0, y0), (ax, ay), (ax + dx * c - dy * s, ay + dx * s + dy * c), (bx, by)]
        pts = out
    return P(*pts)
def coast(seed, rough=.32, n=9, depth=4, squash=.8):
    """An island nobody has found yet: a blob whose every edge is broken again and again."""
    g = random.Random(seed); pts = [(50 * math.cos(TAU * i / n) * g.uniform(.6, 1), 50 * squash * math.sin(TAU * i / n) * g.uniform(.6, 1)) for i in range(n)]
    for _ in range(depth):
        out = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]): k = g.uniform(-rough, rough); out += [(x0, y0), ((x0 + x1) / 2 - (y1 - y0) * k, (y0 + y1) / 2 + (x1 - x0) * k)]
        pts = out
    g2 = make_valid(Polygon(pts)).buffer(.6).buffer(-.6); return max(g2.geoms, key=lambda q: q.area) if g2.geom_type == 'MultiPolygon' else g2
def blob(seed, n=9, lo=.55, x=0, y=0, r=50):
    g = random.Random(seed); return S(*[(x + r * g.uniform(lo, 1) * math.cos(TAU * i / n), y + r * g.uniform(lo, 1) * math.sin(TAU * i / n)) for i in range(n)])
def splat(seed, n=11, core=26):
    g = random.Random(seed); parts = [C(0, 0, core)]
    for i in range(n):
        a = 360 * i / n + g.uniform(-9, 9); d = g.uniform(core + 5, 46); r = g.uniform(3.2, 7.5); e = rot(Point(d, 0), a); parts += [L([(0, 0), (e.x, e.y)], g.uniform(4, 9)), C(e.x, e.y, r)]
        if g.random() < .35: f = rot(Point(d + r + g.uniform(5, 8), 0), a); parts.append(C(f.x, f.y, g.uniform(1.8, 3)))
    return rnd(U(*parts), 1.2)
def tree(depth=6, ang=26, k=.76, w=9, lean=0, seed=None):
    g = random.Random(seed); out = []
    def go(x, y, a, l, w, d):
        x1, y1 = x + l * math.cos(math.radians(a)), y + l * math.sin(math.radians(a)); out.append(U(C(x, y, w / 2), C(x1, y1, w * .39)).convex_hull)
        if d: j = (lambda: g.uniform(-9, 9)) if seed is not None else (lambda: 0); go(x1, y1, a - ang + lean + j(), l * k, w * .72, d - 1); go(x1, y1, a + ang + lean + j(), l * k, w * .72, d - 1)
    go(0, 0, -90, 26, w, depth); return U(*out)
def carpet(depth=2, keep=None, size=81):
    holes = []
    def go(x, y, s, d):
        t = s / 3; holes.append(R(x + t, y + t, x + 2 * t, y + 2 * t))
        if d > 1: [go(x + i * t, y + j * t, t, d - 1) for i in range(3) for j in range(3) if (i, j) != (1, 1)]
    go(0, 0, size, depth); return D(R(0, 0, size, size), *[h for i, h in enumerate(holes) if not keep or i in keep])
def gasket(depth=3, s=100, thick=1.6):
    h = s * math.sqrt(3) / 2; holes = []
    def go(x, y, s, d):
        q = s * math.sqrt(3) / 2; holes.append(P((x + s / 4, y - q / 2), (x + 3 * s / 4, y - q / 2), (x + s / 2, y)).buffer(-thick / 2, join_style='mitre'))
        if d > 1: go(x, y, s / 2, d - 1); go(x + s / 2, y, s / 2, d - 1); go(x + s / 4, y - q / 2, s / 2, d - 1)
    go(0, 0, s, depth); return D(P((0, 0), (s, 0), (s / 2, -h)), *holes)
def turtle(axiom, rules, n, ang, w, step=8, cap='round'):
    s = axiom
    for _ in range(n): s = ''.join(rules.get(c, c) for c in s)
    x = y = a = 0; pts = [(0, 0)]
    for c in s:
        if c in 'FG': x += step * math.cos(math.radians(a)); y += step * math.sin(math.radians(a)); pts.append((round(x, 6), round(y, 6)))
        elif c == '+': a += ang
        elif c == '-': a -= ang
    return L(pts, w, cap)
def dragon(n=8, w=4.6): return turtle('F', {'F': 'F+G', 'G': 'F-G'}, n, 90, w)
def hilbert(n=3, w=4.4): return turtle('A', {'A': '+BF-AFA-FB+', 'B': '-AF+BFB+FA-'}, n, 90, w, cap='square')
def isles(seed, n=7, lo=5, hi=16, gap=3, jag=False):
    g = random.Random(seed); out = []
    for _ in range(5000):
        if len(out) >= n: break
        r = g.uniform(lo, hi) * (1 - .35 * len(out) / n); x, y = g.uniform(-44, 44), g.uniform(-40, 40)
        b = tr(sc(coast(g.random(), .25, 7, 3), r / 50), x, y) if jag else blob(g.random(), 8, .62, x, y, r)
        if all(b.distance(o) > gap for o in out): out.append(b)
    return U(*out)
def dumbbell(r1=24, r2=14, d=62, w=7): return U(C(0, 0, r1), C(d, 0, r2), L([(0, 0), (d, 0)], w))
def hourglass(a=40, b=26, h=44, k=30, w=5): return U(P((-a, -h), (a, -h), (w / 2, 0), (-w / 2, 0)), P((-b, k), (b, k), (w / 2, 0), (-w / 2, 0)))
def crack(g, *lines, w=2.4): return D(g, *[L(l, w, 'flat', 'mitre') for l in lines])

# ── letters: thick strokes on a 60 × 80 box ──
def T(*strokes, w=15, cap='flat', join='mitre'): return U(*[L(s, w, cap, join) for s in strokes])

ABC = {
 'A': ([((4, 80), (30, 4), (56, 80)), ((16, 54), (44, 54))],), 'B': ([((8, 0), (8, 80)), 'a30,20,20,-90,90', 'a30,59,21,-90,90', ((8, 0), (30, 0)), ((8, 39), (32, 39)), ((8, 80), (30, 80))],),
 'C': (['a34,40,36,-48,-312'],), 'D': ([((8, 0), (8, 80)), ((8, 0), (24, 0)), ((8, 80), (24, 80)), 'a22,40,40,-90,90'],), 'E': ([((52, 0), (8, 0), (8, 80), (52, 80)), ((8, 40), (44, 40))],), 'F': ([((52, 0), (8, 0), (8, 88)), ((8, 40), (44, 40))],),
 'G': (['a34,40,36,-48,-330', ((36, 44), (66, 44))],), 'H': ([((8, -8), (8, 88)), ((52, -8), (52, 88)), ((8, 40), (52, 40))],), 'I': ([((14, -8), (14, 88))],), 'J': ([((44, -8), (44, 58)), 'a26,58,18,0,170'],), 'K': ([((8, -8), (8, 88)), ((56, -4), (12, 44)), ((24, 34), (58, 84))],),
 'L': ([((8, -8), (8, 80), (50, 80))],), 'M': ([((6, 88), (6, 2), (36, 48), (66, 2), (66, 88))],), 'N': ([((8, 88), (8, 2), (54, 78), (54, -8))],), 'O': (['e38,40,34,40'],), 'P': ([((8, 0), (8, 88)), ((8, 0), (30, 0)), ((8, 44), (30, 44)), 'a30,22,22,-90,90'],),
 'Q': (['e38,40,34,40', ((42, 56), (72, 86))],), 'R': ([((8, 0), (8, 88)), ((8, 0), (30, 0)), ((8, 42), (30, 42)), 'a30,21,21,-90,90', ((28, 42), (56, 86))],), 'S': (['a30,20,21,-20,-270', 'a30,60,21,-90,160'],), 'T': ([((-2, 0), (58, 0)), ((28, 0), (28, 88))],), 'U': ([((8, -8), (8, 54)), ((52, -8), (52, 54)), 'a30,54,22,0,180'],),
 'V': ([((2, -4), (30, 76), (58, -4))],), 'W': ([((2, -4), (22, 76), (42, 14), (62, 76), (82, -4))],), 'X': ([((4, -4), (54, 84)), ((54, -4), (4, 84))],), 'Y': ([((2, -6), (30, 42), (58, -6)), ((30, 40), (30, 88))],), 'Z': ([((4, 0), (54, 0), (6, 80), (56, 80))],),
 '!': ([((12, -8), (12, 52)), ((12, 74), (12, 88))],), '?': (['a28,20,20,-190,60', ((38, 37), (28, 48), (28, 58)), ((28, 74), (28, 88))],),
}
def glyph(ch, w=16, cap='flat', join='mitre'):
    """One block letter; its left edge at 0."""
    gs = []
    for s in ABC[ch][0]:
        if isinstance(s, str):
            v = [float(x) for x in s[1:].split(',')]
            gs.append(A(*v, w, cap) if s[0] == 'a' else E(v[0], v[1], v[2] + w / 2, v[3] + w / 2).difference(E(v[0], v[1], max(1, v[2] - w / 2), max(1, v[3] - w / 2))))
        else: gs.append(LineString(s).buffer(w / 2, cap_style=cap, join_style=join, mitre_limit=2.2, quad_segs=12))
    g = U(*gs); return tr(g, -g.bounds[0], 0)
def word(s, w=16, gap=5, cap='flat', join='mitre', each=None):
    """The letters of a word, one after another: a list, so that each can have its own colour. each(i, letter) may bend one."""
    x, out = 0, []
    for i, ch in enumerate(s): g = glyph(ch, w, cap, join); g = each(i, g) if each else g; g = tr(g, x - g.bounds[0], 0); out.append(g); x = g.bounds[2] + gap
    return out

# ── onto the stage ──
STAGE, SIZE, MAX_POINTS, ROUND = 10000, 8300, 640, False
def onto(g, size=None):
    """The move that puts a drawing on the stage: scale, then dx, dy."""
    size = size or SIZE
    if ROUND: r = minimum_bounding_radius(g); m = minimum_bounding_circle(g).centroid; k = size / 2 / r; return k, STAGE / 2 - k * m.x, STAGE / 2 - k * m.y   # may be turned to any angle
    x0, y0, x1, y1 = g.bounds; k = size / max(x1 - x0, y1 - y0); return k, STAGE / 2 - k * (x0 + x1) / 2, STAGE / 2 - k * (y0 + y1) / 2
def paint(body, parts, face=None, turn=0):
    """The painted parts of a drawing (shapeArt.ts, readArt), moved with it: [(colour, geometry), …] and the face (x, y, size)."""
    if turn: parts = [(q, rot(g, turn)) for q, g in parts]; b = rot(body, turn)
    else: b = body
    k, dx, dy = onto(b); out = []; skin = b.buffer(.01)
    for q, g in parts:
        g = affinity.affine_transform(X(make_valid(g), skin), [k, 0, 0, k, dx, dy]).simplify(14); rings = []
        for p in (g.geoms if hasattr(g, 'geoms') else [g]):
            if p.geom_type != 'Polygon' or p.area < 5000: continue
            p = orient(p, 1.0)
            for r in [p.exterior, *[h for h in p.interiors if Polygon(h).area > 4000]]:
                r = [int(round(v)) for xy in list(r.coords)[:-1] for v in xy]
                rings.append(' '.join(map(str, r)))
        if rings: out.append(q + ' ' + '|'.join(rings))
    if face: x, y = (lambda p: (p.x, p.y))(rot(Point(face[0], face[1]), turn)); out.append(f'@{round(k * x + dx)} {round(k * y + dy)} {round(k * face[2])}')
    return ';'.join(out)
def finish(g, size=None, tol=9, turn=0, flip=False):
    """Rings in whole numbers: outer rings with positive signed area (x·y′−x′·y, y down), holes negative."""
    if turn: g = rot(g, turn)
    if flip: g = mir(g)
    k, dx, dy = onto(g, size); g = affinity.affine_transform(g, [k, 0, 0, k, dx, dy])
    n = lambda q: sum(len(p.exterior.coords) + sum(len(h.coords) for h in p.interiors) for p in (q.geoms if hasattr(q, 'geoms') else [q]) if p.geom_type == 'Polygon')
    while n(g.simplify(tol)) > MAX_POINTS and tol < 40: tol *= 1.2                          # long coastlines: a little coarser
    g = set_precision(make_valid(g.simplify(tol)), 1); polys = [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 9000]
    rings = []
    for p in sorted(polys, key=lambda p: -p.area):
        p = orient(p, 1.0)
        for r in [p.exterior, *[h for h in p.interiors if Polygon(h).area > 4000]]: rings.append([int(round(v)) for xy in list(r.coords)[:-1] for v in xy])
    return rings
