"""Fit the chance of clearing a bar. Train on meets up to 2017, test on 2018 and later."""
import json, pathlib, sys
import numpy as np
from scipy.optimize import minimize
from scipy.special import expit, logsumexp
ROOT = pathlib.Path(__file__).parent.parent
R = json.loads((ROOT / 'data/rounds.json').read_text(encoding='utf-8'))
gx, gw = np.polynomial.hermite_e.hermegauss(9); gw = np.log(gw / gw.sum())
NAMES = ['mean', 'log_sd', 'log_slope', 'second', 'third', 'first_jump', 'per_jump', 'after_pass', 'after_pass_last']

def rows(ev, sex, keep):
    out = []
    for r in R:
        if r['ev'] != ev or r['sex'] != sex or not keep(r['year']): continue
        for x in r['rows']:
            if len(x['att']) < 1: continue
            h0 = r['heights'][x['att'][0][0]]; a = []; miss = 0; run = set()          # run: heights of the misses in a row so far
            for j, (i, k, ok) in enumerate(x['att']):
                carried = 1 if run - {i} else 0         # any miss brought here from a lower bar
                a.append((r['heights'][i] - h0, k, miss, j, carried, ok)); miss = 0 if ok else miss + 1; run = set() if ok else run | {i}
            out.append((np.array(a, float), r, x))
    return out

def pack(rs):
    n = max(len(a) for a, _, _ in rs); X = np.zeros((len(rs), n, 6)); M = np.zeros((len(rs), n), bool)
    for q, (a, _, _) in enumerate(rs): X[q, :len(a)] = a; M[q, :len(a)] = True
    return X, M

def logits(t, X):
    th = t[0] + np.exp(t[1]) * gx                                   # ability above the opening height, in metres
    base = np.exp(t[2]) * (th[None, None, :] - X[:, :, 0, None])
    add = t[3] * (X[:, :, 2] == 1) + t[4] * (X[:, :, 2] == 2) + t[5] * (X[:, :, 3] == 0) + t[6] * X[:, :, 3] / 10 + (t[7] + t[8] * (X[:, :, 2] == 2)) * X[:, :, 4]
    return base + add[:, :, None]

def ll_nodes(t, X, M):
    z = logits(t, X); y = X[:, :, 5, None]
    return np.where(M[:, :, None], -np.log1p(np.exp(np.where(y == 1, -z, z))), 0)

def nll(t, X, M): return -logsumexp(ll_nodes(t, X, M).sum(1) + gw, axis=1).sum() + .5 * (t[7] ** 2 + t[8] ** 2) / 4

def predict(t, X, M):
    """Chance of each attempt given only the attempts before it."""
    l = ll_nodes(t, X, M); w = np.concatenate([np.zeros((len(X), 1, len(gx))), np.cumsum(l, 1)[:, :-1]], 1) + gw
    w = np.exp(w - logsumexp(w, axis=2, keepdims=True)); return (w * expit(logits(t, X))).sum(2)

def base_table(X, M):
    """Baseline: average success by misses so far and height above opening bar."""
    b = np.clip(np.round(X[:, :, 0] / STEP), 0, 8).astype(int); T = np.zeros((3, 9, 2)) + 1
    for m in range(3):
        for h in range(9): s = M & (X[:, :, 2] == m) & (b == h); T[m, h] += [X[:, :, 5][s].sum(), s.sum()]
    return T[..., 0] / (T[..., 1] + 1)

def one(job):
    ev, sex, tiring = job; global STEP; STEP = .04 if ev == 'HJ' else .12
    tr = rows(ev, sex, lambda y: y <= 2017); te = rows(ev, sex, lambda y: y > 2017); X, M = pack(tr); Z, N = pack(te)
    s0 = .08 if ev == 'HJ' else .2; B = [(None, None)] * 6 + [(None, None) if tiring else (0, 0)] + [(None, None)] * 2
    old = json.loads((ROOT / 'data/model.json').read_text()).get(ev + sex + ('' if tiring else '_flat')) if (ROOT / 'data/model.json').exists() else None
    x0 = list(old['params'].values()) if old else [s0, np.log(s0 * .7), np.log(1.5 / s0), -.2, -.3, 0, 0, 0, 0]
    t = minimize(nll, x0, args=(X, M), method='L-BFGS-B', bounds=B).x
    p = predict(t, Z, N)[N]; y = Z[:, :, 5][N]; T = base_table(X, M)
    b = T[Z[:, :, 2].astype(int), np.clip(np.round(Z[:, :, 0] / STEP), 0, 8).astype(int)][N]
    L = lambda q: float(-(y * np.log(q) + (1 - y) * np.log(1 - q)).mean())
    cal = [(round(float(p[s].mean()), 3), round(float(y[s].mean()), 3), int(s.sum())) for lo in np.arange(0, 1, .1) if (s := (p >= lo) & (p < lo + .1)).sum() > 30]
    XA, MA = pack(tr + te); t = minimize(nll, t, args=(XA, MA), method='L-BFGS-B', bounds=B).x
    pa = predict(t, XA, MA); c = MA & (XA[:, :, 4] == 1); ps = {f'miss{m}': (round(float(pa[q].mean()), 3), round(float(XA[:, :, 5][q].mean()), 3), int(q.sum())) for m in (1, 2) if (q := c & (XA[:, :, 2] == m)).sum()}
    return ev + sex + ('' if tiring else '_flat'), dict(params=dict(zip(NAMES, map(float, t))), train_rows=len(tr), test_rows=len(te), test_attempts=int(N.sum()), logloss=L(p), logloss_table=L(b), logloss_mean=L(np.full(len(y), X[:, :, 5][M].mean())), calibration=cal, after_pass=ps)

if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as ex:
        out = {}
        for k, v in ex.map(one, [(e, s, f) for f in (True, False) for e in ('HJ', 'PV') for s in 'MW']): out[k] = v; print(k, flush=True)
    (ROOT / 'data/model.json').write_text(json.dumps(out, indent=1))
    for k, v in out.items(): print(k, *(round(v[q], 4) for q in ('logloss', 'logloss_table', 'logloss_mean')), v['after_pass'], {a: round(b, 2) for a, b in v['params'].items()})
