#!/usr/bin/env python3
"""Exhaustive check of the Slitherlink number patterns in the devlog post `proving-slitherlink-patterns`.

For each pattern (a few clue cells, optionally against the edge of the board) we take the *pattern edges*:
every side of every clue cell, plus every other edge that touches a corner of a clue cell (the "stubs").
We then list every on/off assignment of those edges and keep the ones that pass two local conditions:

  1. a numbered cell has exactly that many of its four sides on;
  2. a dot has 0 or 2 lines. Dots whose every edge is in the window (all corners of clue cells) must have exactly
     0 or 2; dots at the far end of a stub, which have edges outside the window, only need "at most 2".

Both are necessary conditions of every solved board, so an edge that is ON (or OFF) in every surviving assignment is
ON (or OFF) in every solution of every puzzle that contains the pattern. That is the whole proof.

Some assignments close a small loop entirely inside the window. A real answer is one single loop, so such an
assignment is only possible if that small loop is the whole answer. We report the result twice: with local conditions
only, and with those closed small loops removed ("global" — it uses the one-loop rule). A claim that only holds in the
second list is marked as needing the one-loop rule in the post.

Usage:
  python3 scripts/slitherlink-patterns/verify.py            # print the table
  python3 scripts/slitherlink-patterns/verify.py --ts PATH   # also write the figure data file for the post
  python3 scripts/slitherlink-patterns/verify.py --check PATH  # exit 1 if PATH differs from what would be written
"""
from __future__ import annotations

import json
import sys
from dataclasses import dataclass, field

# ── Geometry ─────────────────────────────────────────────────────────────────────────────────────────────────────────
# A pattern lives on a small grid of R×C cells. Cell (r, c). Dot (r, c) for 0<=r<=R, 0<=c<=C.
# Horizontal edge ('h', r, c): dot (r, c) – dot (r, c+1), r in 0..R, c in 0..C-1.
# Vertical edge   ('v', r, c): dot (r, c) – dot (r+1, c), r in 0..R-1, c in 0..C.
# The grid includes one ring of plain cells around the clues so that stubs have a place to live; sides listed in
# `edge` are the edge of the board: the ring is not there, and nothing exists beyond that side.


@dataclass
class Pattern:
    id: str
    rows: list[str]  # '.' = no number, digit = clue. Includes the ring of empty cells except on board-edge sides.
    edge: list[str] = field(default_factory=list)  # 'top' | 'left' | 'right' | 'bottom': that side is the board edge
    given: dict = field(default_factory=dict)  # optional pre-drawn edges: {('h', r, c): 1 or 0}


def edges_of_cell(r, c):
    return [('h', r, c), ('h', r + 1, c), ('v', r, c), ('v', r, c + 1)]


def dot_edges(r, c, R, C):
    out = []
    if c > 0: out.append(('h', r, c - 1))
    if c < C: out.append(('h', r, c))
    if r > 0: out.append(('v', r - 1, c))
    if r < R: out.append(('v', r, c))
    return out


def edge_dots(e):
    k, r, c = e
    return [(r, c), (r, c + 1)] if k == 'h' else [(r, c), (r + 1, c)]


def analyse(p: Pattern):
    R, C = len(p.rows), len(p.rows[0])
    clues = {(r, c): int(ch) for r, row in enumerate(p.rows) for c, ch in enumerate(row) if ch.isdigit()}
    # Board edge: a side marked as edge means the grid stops there and no edge exists beyond it, so dots on that side
    # are complete (all their edges are inside). Other outer sides of the grid are open: dots there have unseen edges.
    def dot_complete_side(r, c):
        return (r == 0 and 'top' in p.edge) or (r == R and 'bottom' in p.edge) or (c == 0 and 'left' in p.edge) or (c == C and 'right' in p.edge)

    clue_dots = set()
    for (r, c) in clues:
        clue_dots |= {(r, c), (r, c + 1), (r + 1, c), (r + 1, c + 1)}
    # Pattern edges: sides of clue cells + every edge touching a clue-cell corner.
    E = []
    for d in sorted(clue_dots):
        for e in dot_edges(*d, R, C):
            if e not in E: E.append(e)
    for (r, c) in clues:
        for e in edges_of_cell(r, c):
            if e not in E: E.append(e)
    E.sort()
    idx = {e: i for i, e in enumerate(E)}

    # Constraints: (edge indices, allowed totals)
    cons = []
    for (r, c), v in clues.items():
        cons.append(([idx[e] for e in edges_of_cell(r, c)], {v}))
    dots = set()
    for e in E: dots |= set(edge_dots(e))
    for d in sorted(dots):
        all_e = dot_edges(*d, R, C)
        inside = [idx[e] for e in all_e if e in idx]
        # A dot is closed if all its edges (on the real board) are in the window: a clue-cell corner whose other edges
        # are in the grid, or a dot on a board-edge side whose edges all fall inside the grid.
        r, c = d
        on_open_rim = (r == 0 or r == R or c == 0 or c == C) and not dot_complete_side(r, c)
        closed = len(inside) == len(all_e) and not on_open_rim
        cons.append((inside, {0, 2} if closed else {0, 1, 2}))
    for e, v in p.given.items():
        cons.append(([idx[e]], {v}))

    by_edge = [[] for _ in E]
    for ci, (es, _) in enumerate(cons):
        for i in es: by_edge[i].append(ci)

    sols = []
    val = [-1] * len(E)

    def ok(ci):
        es, allowed = cons[ci]
        on = sum(1 for i in es if val[i] == 1)
        free = sum(1 for i in es if val[i] == -1)
        return any(on <= a <= on + free for a in allowed)

    def go(i):
        if i == len(E):
            sols.append(val[:])
            return
        for b in (0, 1):
            val[i] = b
            if all(ok(ci) for ci in by_edge[i]): go(i + 1)
        val[i] = -1

    go(0)

    def closes_loop(s):
        # Is some connected group of ON edges a closed cycle (every dot in it has exactly 2 ON edges)?
        on = [E[i] for i in range(len(E)) if s[i]]
        deg = {}
        for e in on:
            for d in edge_dots(e): deg[d] = deg.get(d, 0) + 1
        adj = {}
        for e in on:
            a, b = edge_dots(e)
            adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
        seen = set()
        for start in adj:
            if start in seen: continue
            comp, stack = [], [start]
            seen.add(start)
            while stack:
                x = stack.pop(); comp.append(x)
                for y in adj[x]:
                    if y not in seen: seen.add(y); stack.append(y)
            if all(deg[x] == 2 for x in comp):
                # Every dot of this group has 2 lines inside the window. If all of those dots are closed dots (no
                # unseen edges), or simply because a dot with 2 lines can take no more, the group is a finished loop.
                return True
        return False

    loops = [s for s in sols if closes_loop(s)]
    rest = [s for s in sols if not closes_loop(s)]

    def forced(group):
        if not group: return {}
        out = {}
        for i, e in enumerate(E):
            vs = {s[i] for s in group}
            if len(vs) == 1: out[e] = vs.pop()
        return out

    f_local = forced(sols)
    f_global = forced(rest)
    given_keys = set(p.given)
    return {
        'id': p.id, 'rows': R, 'cols': C, 'edges': len(E), 'space': 2 ** len(E), 'cases': len(sols),
        'loops': len(loops), 'cases_global': len(rest),
        'local': {e: v for e, v in f_local.items() if e not in given_keys},
        'global_only': {e: v for e, v in f_global.items() if e not in given_keys and e not in f_local},
        'clues': clues, 'edge': p.edge, 'given': p.given,
        # For the post's "how it breaks down" line: how many cases have each forced line through which branch.
        'E': E,
    }


# ── The patterns in the post ─────────────────────────────────────────────────────────────────────────────────────────
# Rows include a ring of empty cells on open sides so stubs exist; board-edge sides have no ring.
PATTERNS = [
    # One number
    Pattern('zero', ['...', '.0.', '...']),
    Pattern('one', ['...', '.1.', '...']),
    Pattern('two', ['...', '.2.', '...']),
    Pattern('three', ['...', '.3.', '...']),
    Pattern('corner-1', ['1.', '..'], ['top', 'left']),
    Pattern('corner-2', ['2..', '...'], ['top', 'left']),
    Pattern('corner-3', ['3.', '..'], ['top', 'left']),
    Pattern('edge-3', ['.3.', '...'], ['top']),
    # Two numbers
    Pattern('3-3', ['....', '.33.', '....']),
    Pattern('3-3-diag', ['....', '.3..', '..3.', '....']),
    Pattern('0-3', ['....', '.03.', '....']),
    Pattern('0-3-diag', ['....', '.0..', '..3.', '....']),
    Pattern('1-1', ['....', '.11.', '....']),
    Pattern('2-2', ['....', '.22.', '....']),
    Pattern('1-3', ['....', '.13.', '....']),
    Pattern('3-1-diag', ['....', '.3..', '..1.', '....']),
    Pattern('0-1-diag', ['....', '.0..', '..1.', '....']),
    Pattern('0-2-diag', ['....', '.0..', '..2.', '....']),
    Pattern('edge-3-3', ['.33.', '....'], ['top']),
    Pattern('edge-1-1', ['.11.', '....'], ['top']),
    Pattern('corner-1-1', ['11.', '...'], ['top', 'left']),
    Pattern('corner-3-3', ['33.', '...'], ['top', 'left']),
    Pattern('corner-2-3', ['23.', '...'], ['top', 'left']),
    Pattern('corner-1-diag-1', ['1..', '.1.', '...'], ['top', 'left']),
    # Three numbers
    Pattern('3-2-3-diag', ['.....', '.3...', '..2..', '...3.', '.....']),
    Pattern('3-2-2-3-diag', ['......', '.3....', '..2...', '...2..', '....3.', '......']),
    Pattern('3-3-3', ['.....', '.333.', '.....']),
    Pattern('3-2-3', ['.....', '.323.', '.....']),
    Pattern('3-1-3', ['.....', '.313.', '.....']),
    Pattern('3-3-L', ['....', '.33.', '.3..', '....']),
    Pattern('0-3-0', ['.....', '.030.', '.....']),
    Pattern('1-1-1', ['.....', '.111.', '.....']),
    Pattern('2-2-2', ['.....', '.222.', '.....']),
    Pattern('3-0-3-diag', ['.....', '.3...', '..0..', '...3.', '.....']),
    # Four numbers
    Pattern('3333-block', ['....', '.33.', '.33.', '....']),
    Pattern('2222-block', ['....', '.22.', '.22.', '....']),
    Pattern('1111-block', ['....', '.11.', '.11.', '....']),
    Pattern('3-3-3-3', ['......', '.3333.', '......']),
    Pattern('33-00-block', ['....', '.33.', '.00.', '....']),
    Pattern('3003-block', ['....', '.30.', '.03.', '....']),
    Pattern('3113-block', ['....', '.31.', '.13.', '....']),
    Pattern('corner-3-2-2-3', ['3....', '.2...', '..2..', '...3.', '.....'], ['top', 'left']),
]


def fmt_edges(d):
    return ', '.join(f"{k}{r},{c}={'L' if v else 'X'}" for (k, r, c), v in sorted(d.items()))


def ts_data(results):
    """Figure data for the post: one entry per pattern, segs in PatternBoard's format."""
    lines = [
        '// GENERATED by scripts/slitherlink-patterns/verify.py — do not edit by hand. Regenerate with:',
        '//   python3 scripts/slitherlink-patterns/verify.py --ts src/content/devlog/data/slither-pattern-proofs.ts',
        '// Each entry: the clue grid (with the ring of plain cells), board-edge sides, the counts from the exhaustive',
        '// enumeration, and the edges forced in every case (local = by number + dot rules alone; loop = only once small',
        '// closed loops are ruled out by the one-loop rule).',
        "import type { PatternSeg } from '@/components/devlog/figures';",
        '',
        'export type PatternProof = {',
        '  rows: number; cols: number; clues: (number | null)[]; edge: (\'top\' | \'left\' | \'right\' | \'bottom\')[];',
        '  edges: number; cases: number; loops: number;',
        '  /** Lines (s: line) and ✕ (s: x) true in every case. */',
        '  local: PatternSeg[];',
        '  /** True in every case once closed small loops are ruled out (needs the one-loop rule). */',
        '  loop: PatternSeg[];',
        '};',
        '',
        'export const PROOFS: Record<string, PatternProof> = {',
    ]

    def segs(d):
        out = []
        for (k, r, c), v in sorted(d.items()):
            s = 'line' if v else 'x'
            out.append(f"{{ {k}: [{r}, {c}], s: '{s}' }}")
        return '[' + ', '.join(out) + ']'

    for res in results:
        R, C = res['rows'], res['cols']
        clues = ['null'] * (R * C)
        for (r, c), v in res['clues'].items(): clues[r * C + c] = str(v)
        edge = '[' + ', '.join(f"'{e}'" for e in res['edge']) + ']'
        lines.append(
            f"  '{res['id']}': {{ rows: {R}, cols: {C}, clues: [{', '.join(clues)}], edge: {edge}, "
            f"edges: {res['edges']}, cases: {res['cases']}, loops: {res['loops']}, "
            f"local: {segs(res['local'])}, loop: {segs(res['global_only'])} }},")
    lines.append('};')
    lines.append('')
    return '\n'.join(lines)


def main(argv):
    results = [analyse(p) for p in PATTERNS]
    if '--json' in argv:
        print(json.dumps([{k: v for k, v in r.items() if k in ('id', 'edges', 'cases', 'loops', 'cases_global')} for r in results], indent=1))
    else:
        for r in results:
            print(f"{r['id']:<16} edges {r['edges']:>2}  cases {r['cases']:>6}  closed-small-loop {r['loops']:>3}")
            print(f"   local : {fmt_edges(r['local']) or '-'}")
            if r['global_only']:
                print(f"   +loop : {fmt_edges(r['global_only'])}")
    for flag in ('--ts', '--check'):
        if flag in argv:
            path = argv[argv.index(flag) + 1]
            text = ts_data(results)
            if flag == '--ts':
                with open(path, 'w') as f: f.write(text)
                print(f'wrote {path}')
            else:
                with open(path) as f: cur = f.read()
                if cur != text:
                    print(f'{path} is out of date: run with --ts', file=sys.stderr)
                    return 1
                print(f'{path} is up to date')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
