// Pen marks, the hundred-mark counts and the to-scale strip.
const WORD = { o: 'cleared', x: 'missed', '-': 'passed', r: 'retired' };
/* Pen strokes in a 24 box. Several hands of each mark; never the same one twice running. */
const PEN = {
  x: [['M5 4.6C9 9 14 14.6 19.4 19.6', 'M18.6 4.2C14.6 9.4 9.4 15 4.4 20'],
    ['M4.4 6C9.4 9.6 14.8 14 18.6 19.8', 'M19.6 5C15 8.6 8.4 14.8 5.8 19.6'],
    ['M6 3.8C8.8 9.8 14 15.8 18.4 20.4', 'M19 6.2C13.4 10 8 14.4 3.8 18.4'],
    ['M4.8 5.4C10.4 10.4 14.2 13.4 20 18.6', 'M17.4 3.6C14.2 10 10.6 15.4 5.6 20.6'],
    ['M5.8 5C8.6 10.8 13.6 14.8 19 18.8', 'M19.4 4.4C16.2 9.8 9.6 13.8 4.6 19.2']],
  o: [['M13.4 4.2C7.6 3.6 4 8 4.4 12.8C4.8 17.6 9 20.4 13 19.8C17.6 19 20.2 15 19.6 10.8C19 6.4 15.4 3.8 10.8 4.8'],
    ['M11.6 3.8C6 5 3.8 10.2 5 14.6C6.2 19 11 20.8 15 19C19.2 17 20.6 12 18.8 8.2C17 4.6 13 3.4 9.6 5.2'],
    ['M14.6 4.8C9.4 2.8 4.6 6.6 4.2 11.8C3.8 17 8 20.4 12.4 20.2C17 20 20 16.2 19.8 11.6C19.6 7.4 16.6 4 12.4 4.4'],
    ['M12.6 4.6C8 3.8 4.8 7.4 4.6 12.2C4.4 17.2 8.2 19.6 12 19.4C16.6 19.2 19.4 16 19.4 11.8C19.4 7.6 16.4 4.6 11.4 5.6']],
  '-': [['M4 12.8C9 11.8 15 11.6 20.2 12.2'], ['M4.4 11.6C9.6 12.8 14.6 12 19.8 11.2'], ['M3.8 13C8.6 12.4 14 11.2 20 11.6']],
  r: [['M7.6 7.6C8.6 11.4 8.4 15.6 8 19.4', 'M8.4 12.6C10 8.8 13 7 17 8.6']],
};
const hand = (c, k) => PEN[c][k % PEN[c].length], turn = (k) => (((k * 7) % 5) - 2) * 3.2;
const slip = (k) => `translate(${(((k * 5) % 7) - 3) * 0.32} ${(((k * 11) % 7) - 3) * 0.42}) rotate(${turn(k)} 12 12)`;

/* A pen lands blunt, holds its width and flicks off slightly thin: trace each centre line as an outline. */
let probe; const cache = {};
function inked(d, w) {
  if (cache[d + w]) return cache[d + w];
  probe ??= document.createElementNS('http://www.w3.org/2000/svg', 'path'); probe.setAttribute('d', d);
  const L = probe.getTotalLength(), N = 26, a = [], b = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = probe.getPointAtLength(L * t), q0 = probe.getPointAtLength(Math.max(0, L * t - 0.2)), q1 = probe.getPointAtLength(Math.min(L, L * t + 0.2));
    const l = Math.hypot(q1.x - q0.x, q1.y - q0.y) || 1, nx = -(q1.y - q0.y) / l, ny = (q1.x - q0.x) / l;
    const r = (w / 2) * (0.92 + 0.14 * Math.sin(Math.PI * t) - 0.2 * t * t) * Math.min(1, 0.72 + i / 6, 0.45 + (N - i) / 4);
    a.push(`${(p.x + nx * r).toFixed(2)} ${(p.y + ny * r).toFixed(2)}`); b.unshift(`${(p.x - nx * r).toFixed(2)} ${(p.y - ny * r).toFixed(2)}`);
  }
  return (cache[d + w] = `M${a.concat(b).join('L')}Z`);
}
let uid = 0;
/** One mark. delay (seconds) makes the pen write it. */
export function mark(c, k = 0, { cls = '', delay = null, w = 2.6 } = {}) {
  return `<svg class="mk ${cls}" viewBox="0 0 24 24" aria-hidden="true"><g transform="${slip(k)}">` + hand(c, k).map((p, i) => {
    if (delay == null) return `<path d="${inked(p, w)}"/>`;
    const id = 'w' + uid++;
    return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32"><path class="tip" pathLength="1" d="${p}" style="--d:${(delay + i * 0.13).toFixed(2)}s"/></mask><path mask="url(#${id})" d="${inked(p, w)}"/>`;
  }).join('') + '</g></svg>';
}
export const marks = (cell, seed = 0, o) => [...cell].map((c, i) => mark(c, seed + i, o)).join('');
export const say = (cell) => (cell ? [...cell].map((c) => WORD[c]).join(', ') : 'blank');
export const legend = (retired = true) => `<p class="legend">${Object.keys(WORD).filter((c) => retired || c !== 'r').map((c, i) => `<span>${mark(c, i)} ${WORD[c]}</span>`).join('')}</p>`;

/* A hundred pen marks, filled down each column of five so the cleared ones read as a length. */
export function tally(p, seed = 0, delay = null) {
  let s = '';
  for (let i = 0; i < 100; i++) {
    if (i % 5 === 0) s += `${i ? '</g>' : ''}<g${delay == null ? '' : ` class="in" style="--d:${(delay + i * 0.006).toFixed(3)}s"`}>`; // a column at a time
    const k = seed + i * 3 + Math.floor(i / 7), hit = i < p;
    s += `<g transform="translate(${Math.floor(i / 5) * 24 + 3} ${(i % 5) * 24 + 3}) scale(.75) rotate(${turn(k)} 12 12)">` + hand(hit ? 'o' : 'x', k).map((q) => `<path class="${hit ? 'hit' : ''}" d="${inked(q, hit ? 3.2 : 1.7)}"/>`).join('') + '</g>';
  }
  return `<svg class="tally" viewBox="0 0 480 120" role="img" aria-label="${p} of 100">${s}</g></svg>`;
}
/** The two counts side by side. v from verdict(); choice marks the reader's own pick. */
export function counts(v, now, next, target, { choice = '', delay = null } = {}) {
  const fig = (k, name, sub, seed) => `<figure class="${k === choice ? 'mine' : ''}"><figcaption><b>${name}: ${v[k] < 1 ? 'fewer than 1' : v[k]} in 100</b> <span>${sub}</span></figcaption>${tally(v[k], seed, delay)}</figure>`;
  const end = v.first ? 'get a height' : `clear ${target} or higher`;
  const afterPass = !v.first && target === now ? `clear ${next} or higher` : end;
  return `<div class="counts">${fig('jump', 'Jump', `jump at ${now} and ${end}`, 0)}${fig('pass', 'Pass', `skip ${now} and ${afterPass}`, 9)}</div>`;
}

/**
 * The bars round the decision, to true scale. rows: [{h, label, note, kind}] with h in metres; kind 'now', 'next', 'avg' or ''.
 * unit: {m: length of the scale mark in metres, text, tick: metres between ticks}. 'now' and 'next' are always drawn, others when they fit.
 */
export function strip(rows, unit) {
  const H = 132, W = 420, room = H - 24, need = rows.filter((r) => r.kind);
  let lo = Math.min(...need.map((r) => r.h)), hi = Math.max(...need.map((r) => r.h));
  const most = Math.max(unit.m * 1.3, hi - lo), kept = [...need];
  for (const r of rows.filter((q) => !q.kind).sort((a, b) => Math.abs(a.h - lo) - Math.abs(b.h - lo))) { const a = Math.min(lo, r.h), b = Math.max(hi, r.h); if (b - a <= most + 1e-9) { lo = a; hi = b; kept.push(r); } }
  const px = room / Math.max(hi - lo, unit.m * 1.02), mid = (lo + hi) / 2, y = (h) => H / 2 - (h - mid) * px, len = unit.m * px;
  const step = unit.tick ?? (unit.m > 0.1 ? 0.05 : 0.01), ticks = [];
  for (let k = Math.ceil((mid - H / 2 / px) / step); k * step <= mid + H / 2 / px; k++) ticks.push(`<path d="M78 ${y(k * step).toFixed(1)}h6"/>`);
  // labels keep 18px apart even when the bars do not
  const L = kept.sort((a, b) => b.h - a.h).map((r) => ({ ...r, y: y(r.h) })); let last = -9; for (const r of L) { r.t = Math.max(r.y, last + 18); last = r.t; }
  const over = last - (H - 8); if (over > 0) for (let i = L.length - 1, cap = H - 8; i >= 0; i--) { L[i].t = Math.min(L[i].t, cap); cap = L[i].t - 18; }
  return `<svg class="strip" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bars drawn to scale: ${L.map((r) => `${r.label} ${r.note}`).join('; ')}">
    <path class="len" d="M58 ${(H - len) / 2}h8M62 ${(H - len) / 2}v${len}M58 ${(H + len) / 2}h8"/><text x="52" y="${H / 2 + 5}" text-anchor="end">${unit.text}</text>
    <g class="cm">${ticks.join('')}</g><path class="post" d="M88 0V${H}"/>
    ${L.map((r) => `<g class="b ${r.kind}"><path d="M84 ${r.y.toFixed(1)}H206L216 ${r.t.toFixed(1)}"/><text x="222" y="${(r.t + 5.5).toFixed(1)}"><tspan>${r.label}</tspan> ${r.note}</text></g>`).join('')}</svg>`;
}
