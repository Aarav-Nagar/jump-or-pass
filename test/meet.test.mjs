import test from 'node:test'; import assert from 'node:assert/strict';
import { parseHeight, write, legal, follow, press, choices, ask, encode, decode, example } from '../docs/js/meet.js';
const near = (raw, m, ev, feet) => { const p = parseHeight(raw, ev); assert.ok(!p.error, `${raw}: ${p.error}`); assert.ok(Math.abs(p.m - m) < 1e-6, `${raw} ${p.m}`); assert.equal(p.feet, feet); };
test('reads metres', () => { for (const s of ['1.78', '1,78', '178', '1.78m', '1.78 m', '178 cm']) near(s, 1.78, 'HJ', false); near('4.5', 4.5, 'PV', false); assert.equal(parseHeight('1.7').text, '1.70'); near('510', 5.1, 'PV', false); });
test('reads feet and inches', () => { for (const s of ['5-10', "5'10\"", '5\u201910\u201d', '5\u203210\u2033', "5' 10", "5'10", '5 10', '5 ft 10 in', "5'10''"]) near(s, 1.778, 'HJ', true); near('5-10.5', 1.7907, 'HJ', true); near('5-10 1/2', 1.7907, 'HJ', true); near('5-10½', 1.7907, 'HJ', true); near("6'", 1.8288, 'HJ', true); near('15-0', 4.572, 'PV', true); });
test('keeps what was typed', () => assert.equal(parseHeight(`5'10"`).text, `5'10"`));
test('refuses nonsense', () => { for (const s of ['', 'abc', '5-12', '5-13', '0', '9.99', '-1', '5.10', '1.2.3']) assert.ok(parseHeight(s, 'HJ').error, s); });
test('writes both units', () => { assert.equal(write(1.778, true), '5-10'); assert.equal(write(1.7907, true), '5-10.5'); assert.equal(write(1.8288, true), '6-0'); assert.equal(write(1.6, false), '1.60'); });
test('legal cards', () => { for (const c of [['', ''], ['o', 'x'], ['-', 'xxo', 'xx-', 'o'], ['x-', 'x-', 'x'], ['xx-', 'x', ''], ['x-', 'xo', 'xxo'], ['x-', 'xx', '']]) assert.ok(legal(c), c.join()); });
test('illegal cards', () => { for (const c of [['', 'o'], ['x', 'o'], ['xxx', 'o'], ['xx-', 'xo'], ['xx-', 'xx'], ['x-', 'xxo'], ['xxxo'], ['ox'], ['xxx-'], ['x-', 'x-', 'x', 'o']]) assert.ok(!legal(c), c.join()); });
test('misses carry over a pass and end the day at three', () => { assert.equal(follow(['x-', 'xx']).out, true); assert.deepEqual(follow(['o', 'xx-', '']), { at: 2, miss: 2, left: 1, out: false }); assert.equal(follow(['xxo', '']).miss, 0); });
test('writing marks one at a time', () => { assert.deepEqual(press(['o', 'x', ''], 'x'), ['o', 'xx', '']); assert.deepEqual(press(['o', 'xx', ''], '-'), ['o', 'xx-', '']); assert.deepEqual(press(['o', 'xx-', ''], 'x'), ['o', 'xx-', 'x']); assert.equal(press(['xx-', 'x', ''], 'o'), null); assert.equal(press(['o', 'o'], 'o'), null); });
test('a tapped cell offers only legal marks', () => { assert.deepEqual(choices(['o', 'x-', 'x', ''], 1), ['o', 'xo', 'xxo', '-', 'x-', 'xx-']); assert.deepEqual(choices(['o', 'x-', 'xx', ''], 1), ['o', 'xo', 'xxo', '-', 'x-']); assert.deepEqual(choices(['', '', ''], 1), ['']); for (const v of choices(['xx-', '', ''], 1)) assert.ok(legal(['xx-', v, ''])); });
test('says what is missing when there is nothing to decide', () => { const L = ['1.60', '1.63', '1.66']; assert.equal(ask(['x', '', ''], L).ready, true); assert.equal(ask(['x-', '', ''], L).ready, true); assert.equal(ask(['x-', '', ''], L).at, 1); assert.equal(ask(['o', '', ''], L).ready, false); assert.match(ask(['xxx', '', ''], L).head, /out/); assert.match(ask(['o', 'o', 'x'], L).head, /Add the bar/); assert.match(ask(['o', 'o', 'o'], L).head, /Add the bar/); });
test('a card survives the address bar, a damaged one is refused', () => {
  const s = { ...example('HJ', 'M', true), goal: '6-4' }; s.bars[0] = parseHeight(`5'8"`); const d = decode(encode(s)); assert.deepEqual(d.cells, s.cells); assert.deepEqual(d.bars, s.bars); assert.equal(d.goal, '6-4');
  for (const x of ['', 'HJ', 'HJ/W/next/', 'XX/W/next/1.6=o', 'HJ/W/next/1.6=o,1.5=x', 'HJ/W/next/1.5=xxx,1.6=o', 'HJ/W/next/%E0%=o', '<b>/W/next/1.6=o']) assert.equal(decode(x), null, x);
});
test('every example card is legal and ready to answer', () => { for (const e of ['HJ', 'PV']) for (const g of 'MW') for (const f of [true, false]) { const s = example(e, g, f); assert.ok(s.bars.every((b, i) => !b.error && (!i || b.m > s.bars[i - 1].m))); assert.ok(ask(s.cells, s.bars.map((b) => b.text)).ready); } });

test('the printed card can be rehearsed for either miss count at every listed rise', async () => {
  const { rehearsal } = await import('../docs/js/meet.js');
  const { PIT } = await import('../docs/data.js');
  for (const row of PIT) for (const misses of [1, 2]) {
    const rise = parseInt(row.label, 10);
    const s = decode(encode(rehearsal(row.ev, rise, misses)));
    assert.equal(s.rehearsal, true);
    assert.equal(s.ev, row.ev);
    assert.equal(follow(s.cells).left, 3 - misses);
    assert.equal(Math.round(100 * (s.bars[4].m - s.bars[3].m)), rise);
    assert.equal(follow(press(s.cells, 'x')).out, misses === 2);
  }
});
test('a moving qualifying height changes the decision on the same attempts', async () => {
  const { rehearsal, cutoffCalls } = await import('../docs/js/meet.js');
  const { PARAMS } = await import('../docs/data.js');
  const card = rehearsal('HJ', 4, 1);
  assert.deepEqual(cutoffCalls(PARAMS, card).map(c => [c.side, c.jump, c.pass]),
    [['jump', 61, 21], ['jump', 23, 18], ['close', 10, 7]]);
  card.cells = press(press(card.cells, 'x'), 'x');
  assert.deepEqual(cutoffCalls(PARAMS, card), []);
});
