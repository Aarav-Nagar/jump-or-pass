import test from 'node:test'; import assert from 'node:assert/strict'; import { PIT } from '../docs/data.js';
test('the pit card names a side only when at least half the moments favoured it', () => {
  assert.equal(PIT.length, 7);
  for (const r of PIT) for (const c of r.cells) {
    assert.ok(Math.abs(c.jump + c.close + c.pass - 100) < .3); assert.ok(c.n >= 150, r.label + c.n);
    assert.ok(Number.isInteger(c.observed_passes) && c.observed_passes >= 0 && c.observed_passes <= c.n);
    assert.equal(c.sparse, c.observed_passes < 20);
    assert.equal(c.lean, c.jump >= 50 ? 'jump' : c.pass >= 50 ? 'pass' : c.close >= 50 ? 'close' : 'mixed');
  }
});
