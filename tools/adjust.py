"""Final correction, so the chance shown matches how often athletes really went on to clear a higher bar.
Fitted on meets up to 2017 and checked on later ones, then refitted on every year. Writes data/adjust.json."""
import json, pathlib, numpy as np, pandas as pd
from scipy.optimize import minimize
ROOT = pathlib.Path(__file__).parent.parent
d = pd.concat([pd.read_json(ROOT / f'data/raw/spots-{k}.json') for k in ('HJM', 'HJW', 'PVM', 'PVW')], ignore_index=True)
lo = lambda p: np.log(p / (1 - p)); ex = lambda z: 1 / (1 + np.exp(-z)); C = lambda p: np.clip(p, 1e-4, 1 - 1e-4)
loss = lambda p, y: float(-(y * np.log(C(p)) + (1 - y) * np.log(1 - C(p))).mean())
def fit(p, y, slope):
    z = lo(C(p)); f = (lambda t: loss(ex(t[0] + t[1] * z), y)) if slope else (lambda t: loss(ex(t[0] + z), y))
    t = minimize(f, [0, 1] if slope else [0]).x; return [float(t[0]), float(t[1]) if slope else 1.0]
out = {}; check = {}; stay, went = d[~d.passed], d[d.passed]
for v, a, b in (('', 'aj', 'ap'), ('_flat', 'bj', 'bp')):
    for ev in ('HJ', 'PV'):
        s = stay[stay.ev == ev]; tr, te = s[s.y <= 2017], s[s.y > 2017]; t = fit(tr[a], tr.later, True)
        check[ev + v] = dict(before=round(loss(te[a], te.later), 4), after=round(loss(ex(t[0] + t[1] * lo(C(te[a]))), te.later), 4), n=len(te))
        out[ev + v] = dict(jump=fit(s[a], s.later, True), **{'pass': fit(went[b], went.later, False)}) # one shift for passes: only 643 of them
(ROOT / 'data/adjust.json').write_text(json.dumps(dict(cal=out, check=check), indent=1)); print(json.dumps(dict(cal=out, check=check)))
for ev in ('HJ', 'PV'):
    for v, a, b in (('', 'aj', 'ap'), ('_flat', 'bj', 'bp')):
        k = d.ev == ev; t = out[ev + v]; d.loc[k, a] = ex(t['jump'][0] + t['jump'][1] * lo(C(d.loc[k, a]))); d.loc[k, b] = ex(t['pass'][0] + lo(C(d.loc[k, b])))
A, B = d.ap - d.aj, d.bp - d.bj; d['say'] = np.where((A > 0) & (B > 0), 'pass', np.where((A < 0) & (B < 0), 'jump', 'split'))
# "best height": how much of jumping's gain over the height already cleared could vanish before passing caught up
for x in 'ab': d[f'g{x}'] = (d[f'm{x}p'] - d.top) / (d[f'm{x}j'] - d.top)
ok = d[d.top > 0]; print('best height, pass gain as a share of jump gain:', ok[['ga', 'gb']].quantile([.5, .9, .99, 1]).round(3).to_dict(), 'pass wins if jump gain cut 15%:', round(((ok.ga > .85) & (ok.gb > .85)).mean(), 4))
d.to_pickle(ROOT / 'data/raw/spots.pkl')
