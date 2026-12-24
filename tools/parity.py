"""Writes test/parity.json: the Python model's chance for every attempt of 40 real cards, for the JS engine to match."""
import json, sys, numpy as np
import fit
M = json.loads((fit.ROOT / 'data/model.json').read_text()); out = []
for k in ('HJM', 'HJW', 'PVM', 'PVW', 'HJM_flat'):
    rs = [q for q in fit.rows(k[:2], k[2], lambda y: y > 2017) if q[0][:, 4].any()][:8]; X, N = fit.pack(rs)
    P = fit.predict(np.array([M[k]['params'][n] for n in fit.NAMES]), X, N)
    for i, (a, r, x) in enumerate(rs): out.append(dict(key=k, heights=r['heights'], cells=x['cells'], p=[round(float(v), 9) for v in P[i, :len(a)]]))
(fit.ROOT / 'test/parity.json').write_text(json.dumps(out))
