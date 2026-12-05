#!/usr/bin/env python3
"""Independent cross-check of verify.py: draw many random single loops on small boards and test every claim on them.

A random loop is the outline of a random blob of cells; only blobs whose outline is one simple closed loop are kept.
Each loop gives the clue of every cell. Wherever a pattern's numbers appear (in any of the 8 rotations/reflections of
the board, flush against the board edge when the pattern says so), every edge the pattern claims must match the loop.
Patterns verify.py found impossible (0 cases) must never appear. Claims that need the one-loop rule are skipped when
the whole loop fits inside the pattern's own edges (then that tiny loop *is* the answer, the case the rule allows).

Usage: python3 scripts/slitherlink-patterns/crosscheck.py [loops=20000] [seed=1]
"""
from __future__ import annotations

import random
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from verify import PATTERNS, analyse  # noqa: E402


def outline(S, N):
    on = set()
    for (r, c) in S:
        if (r - 1, c) not in S: on.add(('h', r, c))
        if (r + 1, c) not in S: on.add(('h', r + 1, c))
        if (r, c - 1) not in S: on.add(('v', r, c))
        if (r, c + 1) not in S: on.add(('v', r, c + 1))
    return on


def is_single_loop(on):
    deg, adj = {}, {}
    for (k, r, c) in on:
        a, b = ((r, c), (r, c + 1)) if k == 'h' else ((r, c), (r + 1, c))
        for d in (a, b): deg[d] = deg.get(d, 0) + 1
        adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
    if any(v != 2 for v in deg.values()): return False
    start = next(iter(adj)); seen = {start}; stack = [start]
    while stack:
        x = stack.pop()
        for y in adj[x]:
            if y not in seen: seen.add(y); stack.append(y)
    return len(seen) == len(adj)


def random_loop(N, rng):
    while True:
        size = rng.randint(1, N * N - 1)
        S = {(rng.randrange(N), rng.randrange(N))}
        while len(S) < size:
            r, c = rng.choice(list(S))
            dr, dc = rng.choice(((1, 0), (-1, 0), (0, 1), (0, -1)))
            if 0 <= r + dr < N and 0 <= c + dc < N: S.add((r + dr, c + dc))
        on = outline(S, N)
        if is_single_loop(on): return on


def transform(on, N, t):
    """Apply one of the 8 symmetries of the N×N board to an edge set."""
    def dot(r, c):
        for _ in range(t % 4): r, c = c, N - r  # rotate 90°
        if t >= 4: c = N - c  # mirror
        return r, c
    out = set()
    for (k, r, c) in on:
        a, b = ((r, c), (r, c + 1)) if k == 'h' else ((r, c), (r + 1, c))
        a, b = sorted((dot(*a), dot(*b)))
        out.add(('h', a[0], a[1]) if a[0] == b[0] else ('v', a[0], a[1]))
    return out


def main(argv):
    loops = int(argv[0]) if argv else 20000
    rng = random.Random(int(argv[1]) if len(argv) > 1 else 1)
    pats = [(p, analyse(p)) for p in PATTERNS]
    seen = {p.id: 0 for p, _ in pats}
    loop_skips = {p.id: 0 for p, _ in pats}
    bad = 0
    for i in range(loops):
        N = rng.choice((4, 5, 6, 7))
        base = random_loop(N, rng)
        for t in range(8):
            on = transform(base, N, t)
            clue = {(r, c): sum(e in on for e in (('h', r, c), ('h', r + 1, c), ('v', r, c), ('v', r, c + 1))) for r in range(N) for c in range(N)}
            for p, res in pats:
                R, C = res['rows'], res['cols']
                for oy in range(-R, N + 1):
                    if 'top' in p.edge and oy != 0: continue
                    if 'bottom' in p.edge and oy + R != N: continue
                    for ox in range(-C, N + 1):
                        if 'left' in p.edge and ox != 0: continue
                        if 'right' in p.edge and ox + C != N: continue
                        cells = [((r + oy, c + ox), v) for (r, c), v in res['clues'].items()]
                        if any(not (0 <= rr < N and 0 <= cc < N) or clue[(rr, cc)] != v for (rr, cc), v in cells): continue
                        seen[p.id] += 1
                        if res['cases'] == 0:
                            print(f'IMPOSSIBLE pattern {p.id} appeared (N={N})'); bad += 1; continue
                        mapped = lambda e: (e[0], e[1] + oy, e[2] + ox)
                        whole = {mapped(e) for e in res['E']}
                        claims = list(res['local'].items())
                        if on <= whole: loop_skips[p.id] += 1
                        else: claims += list(res['global_only'].items())
                        for e, v in claims:
                            if (mapped(e) in on) != bool(v):
                                print(f'FAIL {p.id} edge {e} claimed {v} (N={N}, loop #{i}, sym {t}, offset {oy},{ox})'); bad += 1
    print(f'{loops} random loops × 8 symmetries')
    for p, res in pats:
        note = f'  (tiny whole-answer loop, loop-rule claims skipped: {loop_skips[p.id]})' if loop_skips[p.id] else ''
        print(f'  {p.id:<16} cases {res["cases"]:>5}  seen {seen[p.id]:>7}{note}')
    print('OK: no claim broken' if bad == 0 else f'{bad} FAILURES')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
