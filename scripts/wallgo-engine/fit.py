"""Fits ENGINE_WEIGHTS (src/lib/wallgoEngine.ts) to positions.ts output.

  python3 scripts/wallgo-engine/fit.py out.json 1=<positions.jsonl,...> 2=<positions.jsonl,...>

The value is a sum of features, each weighted base + slope * open / 49. It is fitted so that a logistic of it matches a mix
of how the game ended and what the search said, and checked on games left out of the fit.
"""
import json, os, sys
import numpy as np

NAMES = ['closed', 'first', 'ties', 'tempo', 'reach2', 'reach6', 'sole', 'stuck', 'nearlyStuck', 'waits', 'active', 'edge', 'room', 'cramped', 'turnFirst', 'shut', 'liberty', 'reach1', 'reach3', 'reach4']
EDGE = NAMES.index('edge')
F = len(NAMES)
SEARCH_SHARE = float(os.environ.get('SEARCH_SHARE', 0.1))
RIDGE = 1e-4
np.seterr(all='ignore')  # numpy on macOS warns about sound matrix products

def sig(z): return 1 / (1 + np.exp(-np.clip(z, -40, 40)))

def fit(paths):
    rows = [json.loads(l) for p in paths.split(',') for l in open(p)]
    d = np.array(rows, dtype=float)
    game = d[:, 1] * 100000 + d[:, 0]
    x, turn, score, result, f = d[:, 2] / 49, d[:, 3], d[:, 4], d[:, 5], d[:, 6:]
    phi = np.concatenate([f, f * x[:, None]], axis=1)
    test = (game % 10) == 0
    # The scale that makes the search's score the best predictor of the result.
    best = min(((-(result * np.log(sig(score / k) + 1e-9) + (1 - result) * np.log(1 - sig(score / k) + 1e-9)).mean(), k) for k in (2, 3, 4, 5, 6, 8, 10)))
    k = best[1]
    y = SEARCH_SHARE * sig(score / k) + (1 - SEARCH_SHARE) * result
    sd = phi[~test].std(axis=0) + 1e-9
    A, b = phi[~test] / sd, y[~test]
    w = np.zeros(2 * F)
    for _ in range(40):  # Newton steps
        p = sig(A @ w)
        g = A.T @ (p - b) / len(b) + RIDGE * w
        H = (A * (p * (1 - p))[:, None]).T @ A / len(b) + (RIDGE + 1e-9) * np.eye(2 * F)
        w -= np.linalg.solve(H, g)
    w = w / sd
    def loss(v, t): return float(-(t * np.log(sig(v) + 1e-9) + (1 - t) * np.log(1 - sig(v) + 1e-9)).mean())
    v = phi @ w
    unit = w[0] + w[F] * 0.5  # one closed square, half way through the game, counts 1
    print(len(rows), 'positions', len(set(game)), 'games; score scale', k, 'loss of the search score', round(best[0], 4))
    print('  left-out games: fitted value -> result', round(loss(v[test], result[test]), 4), 'to target', round(loss(v[test], y[test]), 4), 'unit', round(unit, 3))
    w = w / unit
    for i, n in enumerate(NAMES): print(f'  {n:12s} at open 49: {w[i] + w[F + i]:7.3f}   at 20: {w[i] + w[F + i] * 20 / 49:7.3f}   at 5: {w[i] + w[F + i] * 5 / 49:7.3f}')
    return {'base': [round(float(a), 3) for a in w[:F]], 'slope': [round(float(a), 3) for a in w[F:]]}

out, *sets = sys.argv[1:]
conf = {'weights': {}}
for s in sets:
    v, paths = s.split('=')
    print('variant', v)
    conf['weights'][v] = fit(paths)
    conf['weights'][v]['slope'][EDGE] = 0.6; conf['weights'][v]['base'][EDGE] = 0  # only used while placing
json.dump(conf, open(out, 'w'))
