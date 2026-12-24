import test from 'node:test'; import assert from 'node:assert/strict';
import { PARAMS, MOMENTS } from '../docs/data.js'; import { judge, verdict, sentence, doubt, why } from '../docs/js/verdict.js';
const r = (jump, pass) => ({ jump, pass });
test('takes a side only when both estimates agree', () => {
  assert.equal(judge(r(.10, .20), r(.12, .22)).side, 'pass'); assert.equal(judge(r(.30, .20), r(.28, .22)).side, 'jump');
  const v = judge(r(.10, .40), r(.21, .20)); assert.equal(v.side, 'close'); assert.equal(v.agree, false); assert.match(doubt(v), /two disagree/);
});
test('a gap of 2 in 100 is close, 3 is a side, counted on the rounded averages', () => {
  assert.equal(judge(r(.10, .11), r(.10, .11)).side, 'close'); assert.equal(judge(r(.10, .13), r(.10, .13)).side, 'pass');
  assert.equal(judge(r(.104, .126), r(.104, .126)).side, 'pass'); /* 10 v 13 */ assert.equal(judge(r(.096, .124), r(.096, .124)).side, 'close'); /* 10 v 12 */
});
test('equal chances in either estimate are close', () => assert.equal(judge(r(.1, .1), r(.1, .3)).side, 'close'));
test('best mark: averages in cm, a side needs a full centimetre', () => {
  assert.equal(judge(r(1.52, 1.49), r(1.516, 1.48), 'mark').side, 'jump'); assert.equal(judge(r(1.5151, 1.5149), r(1.5151, 1.5149), 'mark').side, 'close');
});
test('sentences say no more than the counts', () => {
  assert.equal(sentence(judge(r(.03, .07), r(.03, .07)), '2.34', { past: true }), 'Passing gave the better chance of clearing 2.34 or higher: 7 in 100, against 3.');
  assert.equal(sentence(judge(r(.001, .03), r(.001, .03)), '2.34'), 'Passing gives the better chance of clearing 2.34 or higher: 3 in 100, against fewer than 1.');
  assert.equal(sentence(judge(r(.08, .08), r(.08, .08)), '2.34'), 'Too close to call: 8 in 100 clear 2.34 or higher either way.');
  assert.match(sentence(judge(r(.1, .2), r(.2, .1)), '2.34'), /^Too close to call/);
});
test('why follows the target', () => {
  const L = ['1.60', '1.63', '1.66'];
  assert.equal(why(L, 0, 1, { type: 'reach', i: 1 }), 'Jumping means clearing 1.60 with one try, then 1.63 with three. Passing means clearing only 1.63, with one try.');
  assert.match(why(L, 0, 2, { type: 'reach', i: 0 }), /1\.63 or higher, still with two tries/); assert.match(why(L, 0, 2, { type: 'reach', i: 2 }), /1\.66 is still to come/);
});
test('every real moment gets a whole-number answer that obeys the rule', () => {
  for (const m of MOMENTS) { const v = verdict(PARAMS, m.key, m.heights, m.before, m.at, { type: 'reach', i: m.at + 1 }); assert.ok(Number.isInteger(v.jump) && Number.isInteger(v.pass)); if (v.side !== 'close') { assert.ok(v.agree && Math.abs(v.jump - v.pass) >= 3); assert.equal(v.side, v.pass > v.jump ? 'pass' : 'jump'); } }
});
test('with nothing cleared, best height becomes the chance of any height', () => { const v = verdict(PARAMS, 'HJW', [1.45, 1.5, 1.55], ['x', '', ''], 0, { type: 'mark' }); assert.equal(v.type, 'reach'); assert.equal(v.first, true); assert.ok(v.jump <= 100); });
