#!/usr/bin/env python3
"""The practice puzzle at the end of the post: a full solver proves it has exactly one answer.

  python3 scripts/slitherlink-patterns/practice.py          # solve PUZZLE, count answers (must be 1), print it
  python3 scripts/slitherlink-patterns/practice.py --make N S  # search for a new N×N puzzle from seed S (authoring aid)

The solver is a plain backtracking search with the same two local rules as verify.py (numbers, 0-or-2 lines per dot)
plus the one-loop rule (no loop may close while any number is unmet or another line exists). It counts answers up to 2.
"""
from __future__ import annotations

import random
import sys

# The puzzle in the post ('.' = no number). Rows top to bottom.
PUZZLE = [
    '..31..',
    '..3..2',
    '.3..03',
    '..3...',
    '..11.0',
    '0....0',
]


def edges_of(N):
    E = [('h', r, c) for r in range(N + 1) for c in range(N)] + [('v', r, c) for r in range(N) for c in range(N + 1)]
    return E, {e: i for i, e in enumerate(E)}


def solve(rows, limit=2):
    N = len(rows)
    E, idx = edges_of(N)
    clue = {(r, c): int(ch) for r, row in enumerate(rows) for c, ch in enumerate(row) if ch.isdigit()}
    cell_e = {(r, c): [idx[('h', r, c)], idx[('h', r + 1, c)], idx[('v', r, c)], idx[('v', r, c + 1)]] for r in range(N) for c in range(N)}
    dots = [(r, c) for r in range(N + 1) for c in range(N + 1)]
    dot_e = {}
    for (r, c) in dots:
        l = []
        if c > 0: l.append(idx[('h', r, c - 1)])
        if c < N: l.append(idx[('h', r, c)])
        if r > 0: l.append(idx[('v', r - 1, c)])
        if r < N: l.append(idx[('v', r, c)])
        dot_e[(r, c)] = l
    ends = []
    for (k, r, c) in E: ends.append(((r, c), (r, c + 1)) if k == 'h' else ((r, c), (r + 1, c)))
    cons = [(cell_e[p], {v}) for p, v in clue.items()] + [(dot_e[d], {0, 2}) for d in dots]
    by_e = [[] for _ in E]
    for ci, (es, _) in enumerate(cons):
        for i in es: by_e[i].append(ci)
    sols = []

    def propagate(val):
        changed = True
        while changed:
            changed = False
            for es, allowed in cons:
                on = sum(val[i] == 1 for i in es); free = [i for i in es if val[i] == -1]
                if not any(on <= a <= on + len(free) for a in allowed): return False
                if not free: continue
                fits = [a for a in allowed if on <= a <= on + len(free)]
                if fits == [on]:
                    for i in free: val[i] = 0
                    changed = True
                elif fits == [on + len(free)]:
                    for i in free: val[i] = 1
                    changed = True
                elif allowed == {0, 2} and on == 1 and len(free) == 1:
                    val[free[0]] = 1; changed = True
        return True

    def cycle_state(val):
        """0: no closed loop yet. 1: one closed loop that holds every line and meets every number. -1: anything else."""
        parent = {}
        def find(x):
            while parent.setdefault(x, x) != x:
                parent[x] = parent[parent[x]]; x = parent[x]
            return x
        cycles = 0
        on = [i for i in range(len(E)) if val[i] == 1]
        for i in on:
            a, b = ends[i]
            ra, rb = find(a), find(b)
            if ra == rb: cycles += 1
            else: parent[ra] = rb
        if cycles == 0: return 0
        if cycles > 1 or len({find(ends[i][0]) for i in on}) > 1: return -1
        return 1 if all(sum(val[i] == 1 for i in cell_e[p]) == v for p, v in clue.items()) else -1

    def go(val):
        if len(sols) >= limit: return
        val = val[:]
        if not propagate(val): return
        st = cycle_state(val)
        if st == -1: return
        if st == 1:
            # The loop is closed: it is the answer only if every other edge can be off.
            v2 = [0 if x == -1 else x for x in val]
            if all(cons_ok(v2, ci) for ci in range(len(cons))): sols.append(v2)
            return
        if -1 not in val: return  # every edge decided and no loop: not an answer
        # Branch on an undecided edge at a line end if any, else the first undecided edge.
        pick = None
        for es in dot_e.values():
            if sum(val[i] == 1 for i in es) == 1:
                fr = [i for i in es if val[i] == -1]
                if fr: pick = fr[0]; break
        if pick is None: pick = val.index(-1)
        for b in (1, 0):
            val[pick] = b
            go(val)

    def cons_ok(val, ci):
        es, allowed = cons[ci]
        return sum(val[i] for i in es) in allowed

    go([-1] * len(E))
    return sols, E


def show(rows, sol, E):
    N = len(rows)
    on = {E[i] for i, v in enumerate(sol) if v == 1}
    out = []
    for r in range(N + 1):
        out.append(''.join('+' + ('--' if ('h', r, c) in on else '  ') for c in range(N)) + '+')
        if r < N:
            out.append(''.join(('|' if ('v', r, c) in on else ' ') + (rows[r][c] if rows[r][c] != '.' else ' ') + ' ' for c in range(N)) + ('|' if ('v', r, N) in on else ' '))
    return '\n'.join(out)


def make(N, seed):
    sys.path.insert(0, __file__.rsplit('/', 1)[0])
    from crosscheck import random_loop
    rng = random.Random(seed)
    on = random_loop(N, rng)
    full = [[str(sum(e in on for e in (('h', r, c), ('h', r + 1, c), ('v', r, c), ('v', r, c + 1)))) for c in range(N)] for r in range(N)]
    rows = [''.join(r) for r in full]
    order = [(r, c) for r in range(N) for c in range(N)]
    rng.shuffle(order)
    for (r, c) in order:
        trial = [list(x) for x in rows]
        trial[r][c] = '.'
        trial = [''.join(x) for x in trial]
        if len(solve(trial)[0]) == 1: rows = trial
    return rows


def main(argv):
    if argv and argv[0] == '--make':
        rows = make(int(argv[1]), int(argv[2]))
        print('\n'.join(rows))
        sols, E = solve(rows)
        print(show(rows, sols[0], E))
        return 0
    sols, E = solve(PUZZLE)
    print(f'answers found (search stops at 2): {len(sols)}')
    for s in sols: print(show(PUZZLE, s, E)); print()
    if len(sols) == 1:
        on = sorted(E[i] for i, v in enumerate(sols[0]) if v == 1)
        print('ANSWER_SEGS', ', '.join(f"{{ {k}: [{r}, {c}], s: 'given' }}" for k, r, c in on))
    return 0 if len(sols) == 1 else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
