"""Final correction, so the chance shown matches how often athletes really went on to clear a higher bar.
Finals only: in qualifying, athletes stop once they are through, so "never cleared a higher bar" means little there.
Fitted on finals up to 2017 and tested on later ones, then refitted on every year. Writes data/adjust.json."""
import json, pathlib, numpy as np, pandas as pd
from scipy.optimize import minimize
ROOT = pathlib.Path(__file__).parent.parent
d = pd.concat([pd.read_json(ROOT / f'data/raw/spots-{k}.json') for k in ('HJM', 'HJW', 'PVM', 'PVW')], ignore_index=True)
lo = lambda p: np.log(p / (1 - p)); ex = lambda z: 1 / (1 + np.exp(-z)); C = lambda p: np.clip(p, 1e-4, 1 - 1e-4)
loss = lambda p, y: float(-(y * np.log(C(p)) + (1 - y) * np.log(1 - C(p))).mean())
def fit(p, y, slope):
    z = lo(C(p)); f = (lambda t: loss(ex(t[0] + t[1] * z), y)) if slope else (lambda t: loss(ex(t[0] + z), y))
    t = minimize(f, [0, 1] if slope else [0]).x; return [float(t[0]), float(t[1]) if slope else 1.0]
F = d[d.f]; stay, went = F[~F.passed], F[F.passed]; out = {}
# test: corrections from finals up to 2017, used on finals from 2018
T = F[F.y > 2017].copy(); old = F[F.y <= 2017]; T['ours'] = 0.0
for v, a, b in (('', 'aj', 'ap'), ('_flat', 'bj', 'bp')):
    for ev in ('HJ', 'PV'):
        for p, col in ((False, a), (True, b)):
            s = old[(old.ev == ev) & (old.passed == p)]; t = fit(s[col], s.later, not p); k = (T.ev == ev) & (T.passed == p); T.loc[k, 'ours'] += ex(t[0] + t[1] * lo(C(T.loc[k, col]))) / 2
check = [dict(ev=e, passed=bool(p), n=len(g), real=round(100 * g.later.mean(), 1), ours=round(100 * g.ours.mean(), 1)) for (e, p), g in T.groupby(['ev', 'passed'])]
for v, a, b in (('', 'aj', 'ap'), ('_flat', 'bj', 'bp')):
    for ev in ('HJ', 'PV'):
        s, w = stay[stay.ev == ev], went[went.ev == ev]
        out[ev + v] = dict(jump=fit(s[a], s.later, True), **{'pass': fit(w[b], w.later, False)})  # one shift for passes: there are few of them
(ROOT / 'data/adjust.json').write_text(json.dumps(dict(cal=out, check=check), indent=1)); print(json.dumps(dict(cal=out, check=check)))
for ev in ('HJ', 'PV'):
    for v, a, b in (('', 'aj', 'ap'), ('_flat', 'bj', 'bp')):
        k = d.ev == ev; t = out[ev + v]; d.loc[k, a] = ex(t['jump'][0] + t['jump'][1] * lo(C(d.loc[k, a]))); d.loc[k, b] = ex(t['pass'][0] + lo(C(d.loc[k, b])))
A, B = d.ap - d.aj, d.bp - d.bj; d['say'] = np.where((A > 0) & (B > 0), 'pass', np.where((A < 0) & (B < 0), 'jump', 'split'))
# "best height": how much of jumping's gain over the height already cleared could vanish before passing caught up
for x in 'ab': d[f'g{x}'] = (d[f'm{x}p'] - d.top) / (d[f'm{x}j'] - d.top)
ok = d[d.top > 0]; print('best height, pass gain as a share of jump gain:', ok[['ga', 'gb']].quantile([.5, .9, .99, 1]).round(3).to_dict(), 'pass wins if jump gain cut 15%:', round(((ok.ga > .85) & (ok.gb > .85)).mean(), 4))
d.to_pickle(ROOT / 'data/raw/spots.pkl')
