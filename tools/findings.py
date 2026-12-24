"""Turns the checked moments into the three findings on the site. Writes data/findings.json."""
import json, pathlib, pandas as pd
ROOT = pathlib.Path(__file__).parent.parent; d = pd.read_pickle(ROOT / 'data/raw/spots.pkl'); R = json.loads((ROOT / 'data/rounds.json').read_text(encoding='utf-8'))
d['J'], d['P'] = (d.aj + d.bj) * 50, (d.ap + d.bp) * 50; gap = (d.P.round() - d.J.round()).abs() >= 4
d['v'] = d.say.where(gap & (d.say != 'split'), 'close')                       # the same rule the site uses
pc = lambda s: round(100 * float(s.mean()), 1); allpass = int(d.passed.sum()); d = d[d.f].copy(); n = len(d); cm = (d.step * 100).round()
f = d[d.f]; u = f[(f.here >= f.now) & (f.next < f.now)]
steps = [('5 cm', (cm == 5)), ('10 cm', (cm == 10)), ('15 cm or more', (cm >= 15))]
pv = d[d.ev == 'PV']; bars2 = [dict(label=l, value=pc(pv[q[pv.index]].v == 'pass'), n=int(q[pv.index].sum())) for l, q in steps]
hj = [dict(label=l, value=pc(d[(d.ev == 'HJ') & (cm == c)].v == 'pass'), n=int(((d.ev == 'HJ') & (cm == c)).sum())) for l, c in (('2 cm', 2), ('3 cm', 3), ('4 cm', 4), ('5 cm', 5))]
bars3 = [dict(label=l, value=pc(u[u.v == k].passed), n=int((u.v == k).sum())) for l, k in (('Our numbers favoured passing', 'pass'), ('Too close to call', 'close'), ('Our numbers favoured jumping', 'jump'))]
real = json.loads((ROOT / 'data/adjust.json').read_text())['check']                  # finals from 2018, never used to fit
o = dict(facts=dict(rounds=len(R), cards=sum(len(r['rows']) for r in R), attempts=sum(len(x['att']) for r in R for x in r['rows']), moments=n, passes=int(d.passed.sum()), mark_pass_better=int((d.mk == 2).sum()), first=min(r['year'] for r in R), last=max(r['year'] for r in R), check=real, useless=len(u), useless_passed=pc(u.passed), pass_better=int((u.v == 'pass').sum()), pass_better_jumped=int(((u.v == 'pass') & ~u.passed).sum())), hj_steps=hj, pv_steps=bars2, bars3=bars3)
F = o['facts']; F['next_pass_better'] = pc(d.v == 'pass')
o['findings'] = [
    dict(title='For your best height, jump.', text=f"We checked {n:,} moments in finals, after a miss with a higher bar still to come. Judged by the rule this site uses, passing never gave the higher best on average. It only helped when the next bar was the one that mattered, and then we count only gaps of at least 4 in 100.",
         unit='of moments where our numbers favoured passing', bars=[dict(label='Best height', value=pc(d.mk == 2), n=n), dict(label='Clear the next bar', value=F['next_pass_better'], n=n)]),
    dict(title='The smaller the step, the better a pass looks.', text='In the pole vault, passing gave the better chance at the next bar about half the time when the bar went up 5 cm. When it went up 15 cm or more, that was rare. The {n_other} vault moments with other steps are left out.'.replace('{n_other}', str(int((~(steps[0][1] | steps[1][1] | steps[2][1]))[pv.index].sum()))),
         unit='of vault moments where our numbers favoured passing, by at least 4 in 100', bars=bars2),
    dict(title='Most finalists jumped even when our numbers favoured passing.', text=f"In {F['useless']:,} moments in finals, clearing this bar would not have moved the athlete up, but clearing the next one would. In {F['pass_better']} of them, our numbers favoured passing. {F['pass_better_jumped']} jumped anyway. We judged this from the finished sheet, so athletes may not have known it yet.",
         unit='of moments where the athlete passed', bars=bars3)]
(ROOT / 'data/findings.json').write_text(json.dumps(o, indent=1, default=int)); print(json.dumps(o, indent=1, default=int))
