// Turns the two fitted estimates into one answer and the words for it. No page code in here.
import { make, attempts } from './model.js';

const TRIES = { 1: 'one try', 2: 'two tries', 3: 'three tries' };
export const fmt = (h) => h.toFixed(2);

/**
 * The rule. a and b are what decide() returned with each parameter set.
 * Counts are the average of the two, as whole numbers in 100 (or whole centimetres for a best mark).
 * It takes a side only if both sets do, and the averages are at least 3 in 100 (or 1 cm) apart.
 */
export function judge(a, b, type = 'reach') {
  const mean = (k) => (a[k] + b[k]) * 50, jump = Math.round(mean('jump')), pass = Math.round(mean('pass'));
  const sa = Math.sign(a.pass - a.jump), sb = Math.sign(b.pass - b.jump), agree = sa === sb && sa !== 0;
  const wide = type === 'mark' ? Math.abs(mean('jump') - mean('pass')) >= 1 : Math.abs(jump - pass) >= 3;
  return { type, jump, pass, agree, wide, side: agree && wide ? (sa > 0 ? 'pass' : 'jump') : 'close' };
}

// The last step: nudge each chance so it matches how often athletes really went on to clear a higher bar (tools/adjust.py).
const nudge = (p, [a, b]) => { const q = Math.min(1 - 1e-4, Math.max(1e-4, p)); return 1 / (1 + Math.exp(-(a + b * Math.log(q / (1 - q))))); };
const FAR = 5; // bars looked at beyond this one when the goal is the best mark
/** goal: {type:'reach', i} or {type:'mark'}. With no height cleared yet, 'mark' becomes the chance of getting any height. */
export function verdict(params, key, heights, cells, at, goal) {
  const first = goal.type === 'mark' && !cells.some((c) => c.endsWith('o')), g = first ? { type: 'reach', i: at } : goal;
  const run = (k) => {
    const d = make(params[k]).decide(heights, cells, at, g, FAR), c = params.cal?.[k.slice(0, 2) + k.slice(3)];
    return c && g.type === 'reach' && g.i > at ? { ...d, jump: nudge(d.jump, c.jump), pass: nudge(d.pass, c.pass) } : d;
  };
  return { ...judge(run(key), run(key + '_flat'), g.type), first, at, goal: g, left: 3 - attempts(cells).miss };
}

const few = (n) => (n < 1 ? 'fewer than 1' : String(n));
/** The headline. label: the target bar as the reader wrote it. mark: writes centimetres as a height. */
export function sentence(v, label, { past = false, mark = (cm) => fmt(cm / 100) } = {}) {
  const who = v.side === 'pass' ? 'Passing' : 'Jumping', hi = Math.max(v.jump, v.pass), lo = Math.min(v.jump, v.pass), same = v.jump === v.pass;
  if (v.type === 'mark') {
    if (v.side !== 'close') return `${who} ${past ? 'gave' : 'gives'} the higher best on average: ${mark(hi)}, against ${mark(lo)}.`;
    return `Too close to call: your best averages ${same ? `${mark(hi)} either way` : `${mark(v.jump)} if you jump, ${mark(v.pass)} if you pass`}.`;
  }
  const what = v.first ? 'getting a height' : `clearing ${label} or higher`, do_ = v.first ? 'get a height' : `clear ${label} or higher`;
  if (v.side !== 'close') return `${who} ${past ? 'gave' : 'gives'} the better chance of ${what}: ${few(hi)} in 100, against ${few(lo)}.`;
  if (same) return `Too close to call: ${few(hi)} in 100 ${do_} either way.`;
  return `Too close to call: ${few(v.jump)} in 100 ${do_} by jumping, ${few(v.pass)} by passing.`;
}
/** Why there is no side, or '' when there is one. */
export const doubt = (v) => v.side !== 'close' ? '' : !v.agree ? 'We estimate this two ways, and the two disagree on which is better.' : 'The gap is too small to pick a side.';

/** One line on what each choice asks for. labels: the bars as written. */
export function why(labels, at, left, goal) {
  const now = labels[at], next = labels[at + 1], few_ = TRIES[left];
  if (goal.type === 'reach' && goal.i === at) return `Jumping means clearing ${now} with ${few_}. Passing means clearing ${next} or higher, still with ${few_}.`;
  if (goal.type === 'reach' && goal.i === at + 1) return `Jumping means clearing ${now} with ${few_}, then ${next} with three. Passing means clearing only ${next}, with ${few_}.`;
  const on = goal.type === 'reach' ? ` Either way, ${labels[goal.i]} is still to come.` : '';
  return `Clear ${now} and you get three tries again at ${next}. Pass, and you have ${few_} at ${next}.${on}`;
}
