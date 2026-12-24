// What the decision engine says about every real "missed here, next bar exists" moment. Writes data/raw/spots-<KEY>.json.
import { readFileSync, writeFileSync } from 'fs'; import { make, attempts } from '../docs/js/model.js';
const KEY = process.argv[2]; // HJM, HJW, PVM or PVW
const M = JSON.parse(readFileSync('data/model.json')), R = JSON.parse(readFileSync('data/rounds.json'));
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const standing = (H, cells, upto) => { let best = 0, k = 0, tot = 0, run = 0; for (let i = 0; i <= upto; i++) { const v = cells[i] || '', n = (v.match(/x/g) || []).length; if (v.endsWith('o')) { best = H[i]; k = n; tot += run + n; run = 0; } else run += n; } return [-best, k, tot]; };
const S = [];
for (const r of R.filter((q) => q.ev + q.sex === KEY)) {
  const A = make(M[r.ev + r.sex].params), B = make(M[r.ev + r.sex + '_flat'].params), H = r.heights;
  for (const x of r.rows) for (let i = 0; i + 1 < H.length; i++) {
    const v = x.cells[i] || '', n = (v.match(/x/g) || []).length; if (!n) continue;
    const before = attempts(x.cells.slice(0, i)).miss;
    for (let k = 1; k <= n; k++) {
      const m = before + k; if (m > 2) break;
      if (v.endsWith('r') && k === n) break;
      const card = H.map((_, j) => (j < i ? x.cells[j] || '' : j === i ? 'x'.repeat(k) : ''));
      const passed = k === n && (v.endsWith('-') || (!v.endsWith('o') && (x.cells[i + 1] || '') !== '')); if (k === n && !passed && !v.endsWith('o') && n < 3 - before) continue; // stopped, unclear
      const oth = r.rows.filter((y) => y !== x).map((y) => standing(H, y.cells, i)); const place = (c, u) => 1 + oth.filter((o) => cmp(o, standing(H, c, u)) < 0).length;
      const now = place(x.cells, i - 1), c2 = card.slice(); c2[i] += 'o'; const here = place(c2, i); const c3 = card.slice(); c3[i] += '-'; c3[i + 1] = 'o'; const next = place(c3, i + 1);
      const g = { type: 'reach', i: i + 1 }, a = A.decide(H, card, i, g), b = B.decide(H, card, i, g), ma = A.decide(H, card, i, { type: 'mark' }, 4), mb = B.decide(H, card, i, { type: 'mark' }, 4);
      S.push({ ev: r.ev, sex: r.sex, f: r.round === 'F', y: r.year, t: r.title, n: x.name, h: H[i], step: H[i + 1] - H[i], m, passed, later: x.cells.slice(i + 1).some((c) => (c || '').endsWith('o')) ? 1 : 0, now, here, next, aj: a.jump, ap: a.pass, bj: b.jump, bp: b.pass, mk: Math.sign(ma.pass - ma.jump) + Math.sign(mb.pass - mb.jump), top: H.reduce((q, h, z) => (z < i && (x.cells[z] || '').endsWith('o') ? h : q), 0), maj: ma.jump, map: ma.pass, mbj: mb.jump, mbp: mb.pass });
    }
  }
}
writeFileSync('data/raw/spots-' + KEY + '.json', JSON.stringify(S));
