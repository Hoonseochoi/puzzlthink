"""개발 이야기 「히든 워드를 만들며 배운 것」: the worked numbers, from the game's own word vectors.

    python3 scripts/devlog/hidden-word-toy.py > toy.json

Reads public.hw_words (the game's vocabulary with its fastText cc.ko.300 and bge-m3 vectors) read-only from the
self-hosted DB and prints JSON: pairwise cosines of a small example vocabulary under both models, the z-scored
기본 blend, a 2-D PCA projection, an analogy (왕 − 남자 + 여자), neighbour ranks, the neighbours of one homonym,
and random-pair statistics. The example words are not hidden words of any 히든 워드 game; the script never reads
the answer tables (hw_targets and the envelopes).
"""
import json, subprocess, sys
import numpy as np

# numpy 2.0 on Apple Accelerate reports spurious matmul warnings; the outputs are checked to be finite below.
np.seterr(all='ignore')

TOY = ['왕', '여왕', '남자', '여자', '왕자', '왕관', '왕국', '백성', '밀물', '썰물', '나침반', '보물']
EXTRA = ['은행']
# z-score constants and weights of the 기본 blend (levels/blend.json): mean and spread of cosines over random pairs.
MU = {'ft': 0.12800532579421997, 'bge': 0.38879889249801636}
SD = {'ft': 0.0846327468752861, 'bge': 0.06592298299074173}
W = {'ft': 0.4, 'bge': 0.6}


def psql(sql):
    out = subprocess.run(['docker', 'exec', '-i', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', 'supabase-db',
                          'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-F', '\t', '-c', sql],
                         capture_output=True, text=True, check=True)
    return [line.split('\t') for line in out.stdout.splitlines() if line]


rows = psql('select word, ft::text, bge::text from public.hw_words')
words = [r[0] for r in rows]
idx = {w: i for i, w in enumerate(words)}
F = np.nan_to_num(np.array([json.loads(r[1]) for r in rows], dtype=np.float64), posinf=0, neginf=0)
B = np.nan_to_num(np.array([json.loads(r[2]) for r in rows], dtype=np.float64), posinf=0, neginf=0)
F /= np.maximum(np.linalg.norm(F, axis=1, keepdims=True), 1e-9)
B /= np.maximum(np.linalg.norm(B, axis=1, keepdims=True), 1e-9)
missing = [w for w in TOY + EXTRA if w not in idx]
if missing:
    sys.exit(f'not in hw_words: {missing}')

def zblend(i):
    return W['ft'] * (F @ F[i] - MU['ft']) / SD['ft'] + W['bge'] * (B @ B[i] - MU['bge']) / SD['bge']

def rank_of(i, j, scores):
    order = np.argsort(-scores)
    order = order[order != i]
    return int(np.where(order == j)[0][0]) + 1

T = [idx[w] for w in TOY]
assert np.isfinite(F[T] @ F[T].T).all() and np.isfinite(B[T] @ B[T].T).all()
cos_ft = (F[T] @ F[T].T).round(3).tolist()
cos_bge = (B[T] @ B[T].T).round(3).tolist()
blend = [[round(float(W['ft'] * (cos_ft[a][b] - MU['ft']) / SD['ft'] + W['bge'] * (cos_bge[a][b] - MU['bge']) / SD['bge']), 2) for b in range(len(T))] for a in range(len(T))]

# 2-D picture: PCA of the toy words' bge-m3 vectors (centred).
X = B[T] - B[T].mean(0)
_, _, vt = np.linalg.svd(X, full_matrices=False)
xy = (X @ vt[:2].T)
xy = (xy / np.abs(xy).max()).round(3).tolist()
var = (np.linalg.svd(X, compute_uv=False) ** 2)
explained = round(float(var[:2].sum() / var.sum()), 2)

# Analogy: 왕 − 남자 + 여자, nearest words (inputs excluded) and where 여왕 lands.
def analogy(M):
    v = M[idx['왕']] - M[idx['남자']] + M[idx['여자']]
    s = M @ (v / np.linalg.norm(v))
    for w in ('왕', '남자', '여자'):
        s[idx[w]] = -9
    order = np.argsort(-s)
    return {'queenRank': int(np.where(order == idx['여왕'])[0][0]) + 1, 'queenCos': round(float(s[idx['여왕']]), 3)}

# Neighbour ranks by the blend: where the antonym and other toy words sit among ~30k words.
ranks = {}
for a, b in [('밀물', '썰물'), ('왕', '여왕'), ('왕', '왕관'), ('왕', '백성'), ('남자', '여자'), ('나침반', '보물')]:
    i, j = idx[a], idx[b]
    ranks[f'{a}-{b}'] = {'blend': rank_of(i, j, zblend(i)), 'ft': rank_of(i, j, F @ F[i]), 'bge': rank_of(i, j, B @ B[i])}

# Random pairs: how far from 90° unrelated words really are.
rng = np.random.default_rng(0)
a, b = rng.integers(0, len(words), 20000), rng.integers(0, len(words), 20000)
keep = a != b
rand = {m: {'mean': round(float((M[a[keep]] * M[b[keep]]).sum(1).mean()), 3), 'sd': round(float((M[a[keep]] * M[b[keep]]).sum(1).std()), 3)} for m, M in (('ft', F), ('bge', B))}
g = rng.standard_normal((4000, 300)).astype(np.float32); g /= np.linalg.norm(g, axis=1, keepdims=True)
iso300 = round(float((g[:2000] * g[2000:]).sum(1).std()), 3)

# The homonym 은행 (bank, ginkgo): its nearest neighbours in each model (top 8, the word itself excluded).
k = idx['은행']
near = {m: [words[j] for j in np.argsort(-(M @ M[k]))[1:9]] for m, M in (('ft', F), ('bge', B))}

print(json.dumps({'vocab': len(words), 'toy': TOY, 'cosFt': cos_ft, 'cosBge': cos_bge, 'blend': blend, 'pca': xy, 'pcaExplained': explained,
                  'analogy': {'ft': analogy(F), 'bge': analogy(B)}, 'ranks': ranks, 'random': rand, 'isotropic300Sd': iso300,
                  'homonymNeighbours': near}, ensure_ascii=False))
