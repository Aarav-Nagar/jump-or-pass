import test from 'node:test';
import assert from 'node:assert/strict';
import { replayGoals } from '../docs/js/play.js';
import { PARAMS, MOMENTS } from '../docs/data.js';

test('each real decision holds the attempt history fixed and hides the outcome', () => {
  for (const m of MOMENTS) {
    const calls = replayGoals(PARAMS, m);
    assert.deepEqual(calls.map(v => v.goal.i), [m.at, m.at + 1]);
    assert.equal(calls[0].left, calls[1].left);
    const withoutOutcome = { at: m.at, key: m.key, heights: m.heights, before: m.before };
    assert.deepEqual(replayGoals(PARAMS, withoutOutcome), calls);
  }
});

test('a higher cutoff reverses Kerr’s call but keeps Mahuchikh’s', () => {
  const goals = name => replayGoals(PARAMS, MOMENTS.find(m => m.short === name));
  assert.deepEqual(goals('Kerr').map(v => [v.side, v.jump, v.pass]), [['jump',40,20],['pass',13,17]]);
  assert.deepEqual(goals('Mahuchikh').map(v => v.side), ['jump','jump']);
});
