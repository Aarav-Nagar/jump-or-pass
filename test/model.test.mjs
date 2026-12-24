import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'fs';
import { make, attempts, nodes } from '../docs/js/model.js';
const M = JSON.parse(readFileSync('data/model.json')), P = JSON.parse(readFileSync('test/parity.json'));
test('JS gives the same chance as the Python fit on every attempt', () => {
  let n = 0;
  for (const c of P) {
    const m = make(M[c.key].params), L = attempts(c.cells).list, h0 = c.heights[L[0].i]; let w = nodes.w.slice();
    L.forEach((t, j) => { const q = w.map((_, g) => m.chance(g, c.heights[t.i] - h0, t.miss, t.n, t.carried)), p = w.reduce((s, v, g) => s + v * q[g], 0); assert.ok(Math.abs(p - c.p[j]) < 1e-6, `${c.key} ${p} ${c.p[j]}`); const u = w.map((v, g) => v * (t.ok ? q[g] : 1 - q[g])), z = u.reduce((a, b) => a + b); w = u.map((v) => v / z); n++; });
  }
  assert.ok(n > 200);
});
const H = [2.17, 2.22, 2.26, 2.29, 2.31, 2.33, 2.34, 2.37], card = ['-', 'o', 'xo', 'xxo', 'o', 'xx', '', ''], m = make(M.HJM.params);
test('attempts reads carried misses', () => { const a = attempts(['o', 'x-', 'xo']); assert.deepEqual(a.list.map((t) => [t.i, t.miss, t.carried]), [[0, 0, 0], [1, 0, 0], [2, 1, 1], [2, 2, 0]]); assert.equal(attempts(['xx-', 'x']).out, true); });
test('chances stay between 0 and 1, and a higher target is never easier', () => { const a = m.decide(H, card, 5, { type: 'reach', i: 6 }), b = m.decide(H, card, 5, { type: 'reach', i: 7 }); for (const v of [a.jump, a.pass, b.jump, b.pass]) assert.ok(v > 0 && v < 1); assert.ok(b.jump <= a.jump && b.pass <= a.pass); });
test('a hopeless jump at this bar is worth passing when the next bar is the target', () => { const d = m.decide(H, card, 5, { type: 'reach', i: 6 }); assert.ok(d.pass > d.jump); });
test('for best mark, keeping your attempts here is at least as good', () => { const d = m.decide(H, card, 5, { type: 'mark' }); assert.ok(d.jump >= d.pass); });
