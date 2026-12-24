// Chance of clearing a bar, and the best use of the attempts that are left.
// A card is a list of marks, one per height: '' not yet, 'o', 'xo', 'xxo', 'x', 'xx', 'xxx', '-', 'x-', 'xx-'.
const G = rule(9);
function rule(n) { // Gauss-Hermite rule for a standard normal, found by Newton steps
  const x = [], w = [];
  for (let i = 0; i < n; i++) {
    let z = i < 1 ? Math.sqrt(2 * n + 1) - 1.85575 * (2 * n + 1) ** (-1 / 6) : i < 2 ? x[0] - 1.14 * n ** 0.426 / x[0] : i < 3 ? 1.86 * x[1] - 0.86 * x[0] : i < 4 ? 1.91 * x[2] - 0.91 * x[1] : 2 * x[i - 1] - x[i - 2], d;
    for (let k = 0; k < 40; k++) {
      let a = Math.PI ** -0.25, b = 0;
      for (let j = 0; j < n; j++) [a, b] = [z * Math.sqrt(2 / (j + 1)) * a - Math.sqrt(j / (j + 1)) * b, a];
      d = Math.sqrt(2 * n) * b; const s = a / d; z -= s; if (Math.abs(s) < 1e-13) break;
    }
    x[i] = z; w[i] = 2 / (d * d);
  }
  const t = w.reduce((a, b) => a + b); return { x: x.map((v) => v * Math.SQRT2), w: w.map((v) => v / t) };
}
const sig = (z) => 1 / (1 + Math.exp(-z));

/** Turns a card into attempts in order. */
export function attempts(card) {
  const out = []; let miss = 0, last = null, from = null; // from: lowest bar in the current run of misses
  card.forEach((v, i) => {
    const n = (v.match(/x/g) || []).length;
    for (let k = 0; k < n + (v.endsWith('o') ? 1 : 0); k++) {
      const ok = k === n; out.push({ i, miss, carried: from !== null && from !== i ? 1 : 0, n: out.length, ok });
      miss = ok ? 0 : miss + 1; from = ok ? null : from ?? i; last = { i, ok };
    }
  });
  return { list: out, miss, last, from, out: miss >= 3 };
}

export function make(p, opts = {}) {
  const sd = Math.exp(p.log_sd), k = Math.exp(p.log_slope), tire = opts.noTiring ? 0 : p.per_jump;
  const chance = (g, dh, miss, n, carried) => sig(k * (p.mean + sd * G.x[g] - dh) + (miss === 1 ? p.second : miss === 2 ? p.third : 0) + (n === 0 ? p.first_jump : 0) + tire * n / 10 + (carried ? p.after_pass + (miss === 2 ? p.after_pass_last || 0 : 0) : 0));
  const mix = (w, f) => w.reduce((s, v, g) => s + v * f(g), 0);
  const norm = (w) => { const t = w.reduce((a, b) => a + b); return w.map((v) => v / t); };

  /** What the card so far says about the athlete. h0 is the opening height. */
  function belief(heights, card) {
    const a = attempts(card); if (!a.list.length) return { w: G.w.slice(), h0: null, ...a };
    const h0 = heights[a.list[0].i]; let w = G.w.slice();
    for (const t of a.list) w = w.map((v, g) => { const c = chance(g, heights[t.i] - h0, t.miss, t.n, t.carried); return v * (t.ok ? c : 1 - c); });
    return { w: norm(w), h0, ...a };
  }

  /**
   * Compares jumping with passing at heights[at]. goal: {type:'reach', i} or {type:'mark'}.
   * Returns the value of each choice, played as well as possible afterwards.
   */
  function decide(heights, card, at, goal, max = 7) {
    const b = belief(heights, card), h0 = b.h0 ?? heights[at], end = goal.type === 'reach' ? Math.min(heights.length, goal.i + 3) : Math.min(heights.length, at + max);
    const best = card.reduce((m, v, i) => (v.endsWith('o') ? heights[i] : m), 0);
    const stop = (top) => (goal.type === 'reach' ? 0 : top);
    const memo = new Map();
    const carriedNow = b.from !== null && b.from !== at ? 1 : 0;
    function jump(i, miss, n, carried, w, top, path) {
      const c = G.x.map((_, g) => chance(g, heights[i] - h0, miss, n, carried)), p1 = mix(w, (g) => c[g]);
      const win = goal.type === 'reach' && i >= goal.i ? 1 : value(i + 1, 0, n + 1, 0, norm(w.map((v, g) => v * c[g])), heights[i], path + 'o');
      const lose = miss >= 2 ? stop(top) : value(i, miss + 1, n + 1, carried, norm(w.map((v, g) => v * (1 - c[g]))), top, path + 'x');
      return { v: p1 * win + (1 - p1) * lose, p: p1 };
    }
    function value(i, miss, n, carried, w, top, path) {
      if (i >= end) return stop(top);
      const key = i + path; if (memo.has(key)) return memo.get(key);
      const v = Math.max(jump(i, miss, n, carried, w, top, path).v, i + 1 < end ? value(i + 1, miss, n, miss ? 1 : 0, w, top, path + '-') : stop(top));
      memo.set(key, v); return v;
    }
    const j = jump(at, b.miss, b.list.length, carriedNow, b.w, best, ''), pass = at + 1 < end ? value(at + 1, b.miss, b.list.length, b.miss ? 1 : 0, b.w, best, '-') : stop(best);
    return { jump: j.v, pass, clear: j.p, miss: b.miss };
  }
  return { belief, decide, chance };
}
export const nodes = G;
