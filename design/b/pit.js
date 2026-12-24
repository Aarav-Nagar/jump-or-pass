/* Everything is drawn in real metres and projected by a level camera turned about the vertical:
   heights are exact, the bar stays level, and widths are foreshortened by `along` (the bar) and `run` (the approach). */
const $ = id => document.getElementById(id);
const VIEW = {
  HJ: { along: .84, run: .54, barLen: 4, top: 2.98, postTop: 2.56, mat: [-.9, 4.9, .12, 4.4, .7], pad: 1 },
  PV: { along: .33, run: .944, barLen: 4.3, top: 5.66, postTop: 5.2, mat: [-.8, 5.1, .15, 6, .8], pad: 1 },
};
const still = matchMedia('(prefers-reduced-motion: reduce)');
const f2 = h => h.toFixed(2);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = t => 1 - Math.pow(1 - t, 3);

/* ---------- the athlete: a pictogram on joints ---------- */
const rad = d => d * Math.PI / 180;
function track(keys, t) {               // keys: [t, ...values], smooth blend through every key
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(keys.length - 1, i + 2)];
  const span = c[0] - b[0], u = clamp((t - b[0]) / span, 0, 1), u2 = u * u, u3 = u2 * u;
  return b.slice(1).map((_, k) => {
    k++;
    const m1 = (c[k] - a[k]) / ((c[0] - a[0]) || 1) * span, m2 = (d[k] - b[k]) / ((d[0] - b[0]) || 1) * span;
    return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m2;
  });
}
// angles in degrees, 0 = forward, 90 = up: torso, head, thigh, shin, thigh, shin, upper arm, forearm, upper arm, forearm
const HJ_POSE = [
  [0, 94, 92, 265, 262, 365, 268, 52, 82, 250, 300],
  [.24, 66, 62, 252, 244, 300, 236, 60, 72, 235, 255],
  [.46, -10, -38, 196, 262, 186, 246, -40, -24, 196, 186],
  [.64, -34, -20, 140, 128, 128, 108, -14, 0, 200, 190],
  [.95, -14, 14, 82, 122, 68, 104, 8, 4, 172, 176]];
const PV_POSE = [
  [0, 86, 88, 242, 236, 356, 268, 74, 74, 62, 78],
  [.16, 102, 98, 264, 246, 338, 272, 58, 60, 48, 66],
  [.32, 166, 150, 42, 50, 18, 34, 62, 62, 50, 66],
  [.46, 254, 244, 86, 88, 76, 94, 52, 60, 40, 60],
  [.54, 238, 232, 62, 50, 48, 38, 8, 12, -4, 16],
  [.62, 204, 218, -22, -66, -10, -52, -92, -104, -76, -110],
  [.76, 130, 132, -62, -104, -46, -98, 40, 74, 62, 96],
  [.88, 74, 80, -140, -112, -122, -96, 104, 112, 84, 92],
  [1, 16, 30, -214, -184, -200, -160, 40, 44, 20, 28]];
const PV_HIP = B => [[0, -3.55, 1.12], [.16, -2.75, 1.55], [.32, -1.75, 2.35], [.46, -.95, B - 1.15], [.54, -.5, B - .3], [.62, 0, B + .19], [.76, .62, B - .4], [.88, 1.25, B - 1.9], [1, 1.85, 1.02]];
const TOP = { HJ: .13, PV: .19 };       // hips above the bar when it stays up
function hip(ev, B, t) {
  if (ev === 'PV') { const k = track(PV_HIP(B), t); return { w: k[0], h: k[1] }; }
  const T = t * .95, p = (T - .46) / .46, peak = B + TOP.HJ;
  return { w: -.95 + 2.07 * T, h: peak - (peak - 1) * p * p };
}
const poseAt = (ev, t) => ev === 'PV' ? track(PV_POSE, t) : track(HJ_POSE, t * .95);
const STAND = [91, 108, 264, 268, 292, 264, 232, 318, 300, 224], HOLD = [91, 106, 264, 268, 292, 264, 262, 270, 330, 62];
function joints(o, p) {
  const go = (q, a, l) => [q[0] + Math.cos(rad(a)) * l, q[1] + Math.sin(rad(a)) * l];
  const neck = go(o, p[0], .5), k1 = go(o, p[2], .45), k2 = go(o, p[4], .45), e1 = go(neck, p[6], .27), e2 = go(neck, p[8], .27);
  return { o, neck, head: go(neck, p[1], .225), legs: [[o, k1, go(k1, p[3], .47)], [o, k2, go(k2, p[5], .47)]], arms: [[neck, e1, go(e1, p[7], .26)], [neck, e2, go(e2, p[9], .26)]] };
}

/* ---------- state ---------- */
let i = 0, L, S;
const cellsOf = c => c.split('');
function load(n) {
  i = n; const m = MOMENTS[i];
  S = { m, choice: null, bar: m.heights[m.at], drag: 0, card: m.before.slice(), flights: [], live: null, ink: null, done: false, run: 0 };
  let lane = 0;
  m.before.forEach((c, j) => cellsOf(c).forEach(ch => { if (ch !== '-') S.flights.push({ h: m.heights[j], ok: ch === 'o', at: j, n: lane++ }); }));
  document.documentElement.dataset.event = m.event;
  words(); layout();
}
const last = m => m.athlete.split(' ').pop() === 'Sang-hyeok' ? 'Woo' : m.athlete.split(' ').pop();
const NUM = ['no', 'one', 'two', 'three'];
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

function words() {
  const { m } = S, h = f2(m.heights[m.at]), nx = f2(m.heights[m.at + 1]);
  const miss = m.before[m.at].length, left = 3 - miss, cm = Math.round((m.heights[m.at + 1] - m.heights[m.at]) * 100);
  const evName = `${m.sex === 'M' ? 'men’s' : 'women’s'} ${m.event === 'HJ' ? 'high jump' : 'pole vault'}`, verb = m.event === 'HJ' ? 'jump' : 'vault';
  if (!S.choice) {
    $('who').textContent = `You are ${m.athlete}, in the ${m.comp} ${evName} final.`;
    $('head').textContent = `You have missed ${h} ${miss === 1 ? 'once' : 'twice'}. ${left === 1 ? 'One' : 'Two'} ${verb}${left === 1 ? '' : 's'} left.`;
    $('sub').textContent = `Leave the bar and ${verb}, or lift it and carry ${left === 1 ? `that ${verb}` : `both ${verb}s`} to ${nx}.`;
    $('jump').textContent = `${m.event === 'HJ' ? 'Jump' : 'Vault'} at ${h}`;
    $('lift').textContent = `Pass, lift ${cm} cm to ${nx}`;
  } else {
    const did = [], end = [];
    m.after.forEach((c, j) => { if (j <= m.at) return; const H = f2(m.heights[j]);
      if (c.endsWith('o')) did.push(H); else if (c === 'xxx') end.push(`Then three misses at ${H}.`); else if (c === 'r') end.push(`Retired at ${H}.`); });
    const top = Math.max(...m.heights.filter((_, j) => m.after[j].endsWith('o'))), riv = Math.max(...m.rivals.map(r => r[1]));
    $('who').textContent = S.choice === 'pass' ? 'You passed.' : `You ${m.event === 'HJ' ? 'jumped' : 'vaulted'} at ${h}.`;
    $('head').textContent = `${last(m)} passed${S.choice === 'pass' ? ' too' : ''}, then cleared ${list(did)}.`;
    $('sub').textContent = `${end.join(' ')} ${top > riv ? `Best of the rest: ${f2(riv)}.` : `Nobody went higher than ${f2(top)}.`}`;
    const J = Math.round(m.jump * 100), P = Math.round(m.pass * 100);
    const row = (name, n) => `<div class="row"><span>${name}</span><b>${n} in 100</b>${tries(n)}</div>`;
    $('odds').innerHTML = `<p>56,713 real attempts say: chance of clearing ${nx} or higher</p>` + row(`${m.event === 'HJ' ? 'Jump' : 'Vault'} at ${h} first`, J) + row(`Pass to ${nx}`, P);
    const n = (i + 1) % MOMENTS.length; $('next').textContent = `Next: ${last(MOMENTS[n])}`;
  }
  $('card').textContent = 'Card: ' + m.heights.map((H, j) => S.card[j] ? `${f2(H)} ${cellsOf(S.card[j]).map(c => ({ o: 'cleared', x: 'missed', '-': 'passed', r: 'retired' })[c]).join(', ')}` : '').filter(Boolean).join('; ');
  $('odds').hidden = !S.choice; $('next').hidden = !S.choice; $('lift').hidden = $('jump').hidden = $('grab').hidden = !!S.choice;
}
// one hundred tries as upright strokes; the ones that get over rise through the bar
function tries(n) {
  let miss = '', ok = '';
  for (let k = 0; k < 100; k++) { const x = k * 4 + 2; if (k < n) ok += `M${x} 30V0`; else miss += `M${x} 30V16`; }
  return `<svg viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="${miss}" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/><path d="${ok}" stroke="#fff" stroke-width="2.6"/><path d="M0 12H400" stroke="#f4511e" stroke-width="3"/></svg>`;
}

/* ---------- layout in CSS pixels ---------- */
function layout() {
  const W = document.documentElement.clientWidth, H = Math.max(innerHeight, W < 860 ? 700 : 620), wide = W >= 860, { m } = S, v = VIEW[m.event];
  const w = $('words').style, put = (id, o) => Object.assign($(id).style, Object.fromEntries(Object.entries(o).map(([k, x]) => [k, typeof x === 'number' ? x + 'px' : x])));
  L = { W, H, wide };
  $('stage').style.height = H + 'px';
  if (wide) {
    const pw = clamp(W * .345, 464, 540); L.panel = [W - pw, 0, pw, H];
    put('words', { left: 0, top: 'auto', bottom: 0, width: W - pw, padding: S.choice ? '24px 40px 24px' : '28px 40px 32px', height: 'auto' });
    Object.assign($('words').style, S.choice ? { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '40px' } : { display: 'block' });
    const bh = $('words').offsetHeight; L.ground = H - bh; L.scene = [0, 0, W - pw, L.ground];
  } else {
    put('words', { left: 0, top: 0, bottom: 'auto', width: W, padding: '16px 16px 16px', height: 'auto' });
    $('words').style.display = 'block';
    const bh = $('words').offsetHeight, ph = S.choice ? clamp(H * .36, 270, 330) : clamp(H * .43, 320, 400);
    L.panel = [0, H - ph, W, ph]; L.scene = [0, bh, W, H - ph - bh]; L.ground = H - ph - 10;
  }
  const [, sy, sw] = L.scene, room = L.ground - sy;
  L.s = Math.min(room / v.top, m.event === 'HJ' ? (sw * (wide ? .74 : .77)) / (v.along * 4) : (sw * .98) / (wide ? 7.6 : 6.1));
  const barW = v.barLen * v.along * L.s;
  L.x0 = m.event === 'HJ' ? (wide ? sw * .15 : Math.max(62, (sw - barW) * .5)) : sw * (wide ? .6 : .6);
  // enlarged ruler
  const [px, py, pW, pH] = L.panel, lo = wide ? 0 : Math.max(0, m.at - 3), hs = m.heights.slice(lo);
  L.lo = lo; L.r0 = hs[0]; L.r1 = hs[hs.length - 1];
  L.ry0 = py + pH - (wide ? 56 : 28); L.ry1 = py + (wide ? 104 : 62);
  L.post = px + (wide ? 140 : 116); L.num = px + (wide ? 28 : 14);
  L.mag = (L.ry0 - L.ry1) / (L.r1 - L.r0) / L.s;
  const yc = ry(m.heights[m.at]), yn = ry(m.heights[m.at + 1]), bx = L.post + (wide ? 24 : 18), right = px + pW;
  const bw = wide ? 236 : 202;
  put('lift', { left: bx, top: yn - 52 - 10, width: bw }); put('jump', { left: bx, top: yc + 18, width: bw });
  put('next', { left: bx, top: wide ? H - 56 - 52 : H - 28 - 52, width: bw });
  L.grip = bx + bw + (right - bx - bw) / 2; put('grab', { left: bx + bw + 2, top: yn - 40, width: right - bx - bw - 2, height: yc - yn + 90 });
  put('zoomnote', { left: L.num, top: py + (wide ? 28 : 12), width: pW - (L.num - px) * 2 });
  $('zoomnote').textContent = `${Math.round((L.r1 - L.r0) * 100)} cm of the upright, ${Math.round(L.mag)} times larger${S.done && wide ? '. Names show where the others finished.' : ''}`;
  const mh = v.mat[4] * L.s;
  if (m.event === 'HJ') put('note', { left: L.x0 + .03 * L.s + 12, top: L.ground - mh + (mh - 44) / 2, width: 'auto' });
  else put('note', { left: wide ? 40 : 16, top: sy + (wide ? 28 : 10), width: 'auto' });
  $('note').hidden = !wide && !!S.choice;
  $('note').innerHTML = wide ? 'Heights are to scale.<br>Flights are sketched.' : 'Heights to scale.<br>Flights sketched.';
  $('pit').setAttribute('width', W); $('pit').setAttribute('height', H);
  draw();
}
const ry = h => lerp(L.ry0, L.ry1, (h - L.r0) / (L.r1 - L.r0));
const P = (u, w, h) => { const v = VIEW[S.m.event]; return [L.x0 + (u * v.along + w * v.run) * L.s, L.ground - h * L.s]; };
const pt = a => a[0].toFixed(1) + ' ' + a[1].toFixed(1);
const line = a => 'M' + a.map(pt).join('L');
const laneU = f => S.m.event === 'HJ' ? lerp(.95, 3.1, (f.n % 9) / 8) : 2.15 + (((f.n * 3) % 7) - 3) * .36;

/* ---------- drawing ---------- */
const hitAt = () => S.m.event === 'HJ' ? .46 / .95 : .62;
const lift = f => f.ok ? f.h : f.h - TOP[S.m.event];      // a miss takes the hips into the bar, not over it
function flightPath(f, to = 1) {
  const ev = S.m.event, u = laneU(f), o = ev === 'PV' ? [P(u, -4.3, 1), P(u, -4.05, 1.01), P(u, -3.8, 1.04)] : [], end = Math.min(to, f.ok ? 1 : hitAt());
  for (let t = 0; t < end; t += .02) { const p = hip(ev, lift(f), t); o.push(P(u, p.w, p.h)); }
  const p = hip(ev, lift(f), end); o.push(P(u, p.w, p.h)); return o;
}
function figure(o, pose, u, color) {
  const s = L.s, j = joints([0, 0], pose), c = P(u, o.w, o.h), q = ([x, y]) => [c[0] + x * .96 * s, c[1] - y * s];
  const st = (pts, w) => `<path d="${line(pts.map(q))}" stroke-width="${(w * s).toFixed(1)}"/>`, H = q(j.head);
  return `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round">${st(j.arms[1], .075)}${st(j.legs[1], .11)}${st(j.legs[0], .125)}${st([j.o, j.neck], .19)}${st(j.arms[0], .085)}</g><circle cx="${H[0].toFixed(1)}" cy="${H[1].toFixed(1)}" r="${(.108 * s).toFixed(1)}" fill="${color}"/>`;
}
function pole(f, t, width, color) {
  if (t > .545) return '';
  const o = hip('PV', lift(f), t), a = joints([o.w, o.h], poseAt('PV', t)).arms[0][2], u = laneU(f), [w, h] = a, c = Math.hypot(w, h), len = Math.max(4.15, c), sag = Math.sqrt(3 / 8 * c * (len - c)), pts = [];
  for (let k = 0; k <= 21; k++) { const r = k / 20, b = 4 * r * (1 - r) * sag; pts.push(P(u, w * r + h / c * b, h * r - w / c * b)); }
  return `<path d="${line(pts)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
}
const STOPS = { HJ: [0, 1], PV: [0, .3, .45, .86] };
function sequence(f, to) {              // one flight: earlier and later instants in a deeper tone of the field, the crossing solid
  const ev = S.m.event, end = Math.min(to, f.ok ? 1 : hitAt()), key = hitAt(), now = to >= 1 ? key : end, u = laneU(f); let o = '';
  const at = (t, c) => figure(hip(ev, lift(f), t), poseAt(ev, t), u, c);
  if (ev === 'PV') for (let t = 0; t <= Math.min(end, .54); t += .06) o += pole(f, t, 1.5, 'var(--deep)');
  STOPS[ev].forEach(t => { if (t < end || to >= 1) o += at(t, 'var(--deep)'); });
  return { back: o, front: (ev === 'PV' ? pole(f, now, 4, 'var(--ink)') : '') + at(now, 'var(--ink)') };
}
function cross(x, y, r, w, c) { return `<path d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`; }

function scene() {
  const { m } = S, v = VIEW[m.event], [sx, sy, sw, sh] = L.scene, g = L.ground, s = L.s;
  const R = (x, y, w, h, c, e = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}" ${e}/>`;
  let o = '';
  const x1 = P(0, 0, 0)[0], x2 = P(v.barLen, 0, 0)[0], [px, py, pW, pH] = L.panel;
  // the slice of the far upright that the ruler enlarges
  const a = P(0, 0, L.r1 + .01)[1], b = P(0, 0, L.r0 - .01)[1], bx = x2 + 8;
  o += L.wide ? `<path d="M${bx} ${a}L${px} 0V${pH}L${bx} ${b}Z" fill="var(--tint)" opacity=".55"/>` : `<path d="M${bx} ${a}H${L.W}V${py}H${bx + 10}V${b}H${bx}Z" fill="var(--tint)" opacity=".55"/>`;
  // mat: two upright faces, the one turned to the light is white
  const [u0, u1, w0, w1, mh] = v.mat, A = P(u0, w0, 0)[0], B = P(u1, w0, 0)[0], C = P(u1, w1, 0)[0], top = g - mh * s;
  o += R(A, top, B - A, mh * s, m.event === 'HJ' ? '#fff' : '#d9e6ec') + R(B, top, Math.max(0, C - B), mh * s, m.event === 'HJ' ? '#d8e4cf' : '#fff');
  // ground line, runway
  o += R(0, g, L.wide ? sw : L.W, 10, 'var(--ink)');
  // past flights
  const cur = m.heights[m.at];
  const past = S.flights.filter(f => !f.fresh);
  const shown = S.live || S.flights.filter(f => f.fresh && f.ok).pop(), seq = shown && sequence(shown, shown === S.live ? S.liveT : 1);
  if (seq) o += seq.back;
  past.forEach(f => { o += `<path d="${line(flightPath(f))}" fill="none" stroke="var(--${S.choice ? 'deep' : 'ink'})" stroke-width="${f.at === m.at ? 2.25 : 1.25}" stroke-linejoin="round"/>`; });
  // uprights with their scale
  const post = (x, k) => { let q = R(x - .03 * s, g - v.postTop * s, .06 * s, v.postTop * s, 'var(--ink)');
    if (k) for (let c = 1; c <= v.postTop * 10; c++) { const t = c % 10 === 0 ? 14 : c % 5 === 0 ? 9 : 5; q += R(x - .03 * s - t, g - c * .1 * s - .75, t, 1.5, 'var(--ink)'); if (c % 10 === 0 && Math.abs(c * .1 - S.bar) * s > 22) q += `<text x="${x - .03 * s - 20}" y="${g - c * .1 * s + 5.5}" text-anchor="end" class="h">${c / 10} m</text>`; }
    return q; };
  o += post(x1, true) + post(x2, false);
  // bars at true scale
  const bt = Math.max(4, .03 * s), by = P(0, 0, S.bar + S.drag)[1], nx = m.heights[m.at + 1];
  if (!S.choice) o += R(x1, P(0, 0, nx)[1], x2 - x1, 1.5, 'var(--bar)');
  const barSvg = R(x1 - 10, by, x2 - x1 + 20, bt, 'var(--bar)') + R(x1 - 10, by + bt, x2 - x1 + 20, 1.5, 'var(--ink)');
  // label on the bar
  const lab = `<text class="b h" x="${x1 - .03 * s - 20}" y="${by + 1}" text-anchor="end">${f2(S.bar)}</text>`;
  o += barSvg;
  S.flights.filter(f => f.fresh).forEach(f => o += `<path d="${line(flightPath(f, f === S.live ? S.liveT : 1))}" fill="none" stroke="var(--white)" stroke-width="${f === shown ? 4 : 2}" stroke-linejoin="round"/>`);
  // every miss leaves its cross on the height where it happened
  S.flights.filter(f => !f.ok && f !== S.live).forEach(f => { const p = P(laneU(f), 0, f.h), now = f.at === m.at; o += cross(p[0], p[1] + bt / 2, now ? 8 : 4.5, now ? 4 : 2, S.choice && !f.fresh && !now ? 'var(--deep)' : 'var(--ink)'); });
  if (seq) o += seq.front;
  else if (!S.choice) {                 // before the choice: the athlete, standing, at the same scale as the bar
    if (m.event === 'HJ') o += figure({ w: 0, h: .95 }, STAND, 3.55, 'var(--ink)');
    else { const w = L.wide ? -4.5 : -3.9, c = P(2.15, w, 0), j = joints([w, .95], HOLD).arms[1][2], x = P(2.15, j[0], 0)[0]; o += `<path d="M${x} ${g}V${g - 4.15 * s}" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>` + figure({ w, h: .95 }, HOLD, 2.15, 'var(--ink)'); }
  }
  o += lab;
  return o;
}
function mark(ch, x, y, k = 1) {
  const c = 40, st = `fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"`;
  if (ch === 'o') return `<circle cx="${x}" cy="${y}" r="5.5" ${st} stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - k)}" transform="rotate(-90 ${x} ${y})"/>`;
  if (ch === 'x') { const a = clamp(k * 2, 0, 1), b = clamp(k * 2 - 1, 0, 1), r = 5; return `<path d="M${x - r} ${y - r}l${2 * r * a} ${2 * r * a}${b ? `M${x + r} ${y - r}l${-2 * r * b} ${2 * r * b}` : ''}" ${st}/>`; }
  if (ch === '-') return `<path d="M${x - 5} ${y}h${10 * k}" ${st}/>`;
  return k > .5 ? `<text x="${x - 4}" y="${y + 5}">r</text>` : '';
}
function ruler() {
  const { m } = S, [px, py, pW, pH] = L.panel; let o = `<rect x="${px}" y="${py}" width="${pW}" height="${pH}" fill="var(--tint)"/>`;
  const x = L.post, y0 = L.ry0, y1 = L.ry1, pad = L.wide ? 28 : 14;
  o += `<rect x="${x}" y="${y1 - pad}" width="14" height="${py + pH - y1 + pad}" fill="var(--ink)"/>`;
  for (let c = Math.round(L.r0 * 100); c <= Math.round(L.r1 * 100); c++) { const y = ry(c / 100); o += `<rect x="${x - (c % 10 ? 5 : 10)}" y="${y - .75}" width="${c % 10 ? 5 : 10}" height="1.5" fill="var(--ink)"/>`; }
  // heights and marks; labels keep 21px apart and are tied to their true height by a short line
  const rows = m.heights.map((h, j) => ({ h, j, y: ry(h), ty: ry(h) })).slice(L.lo), gap = 21, ai = m.at - L.lo;
  for (let k = ai + 1; k < rows.length; k++) rows[k].ty = Math.min(rows[k].ty, rows[k - 1].ty - gap);
  for (let k = ai - 1; k >= 0; k--) rows[k].ty = Math.max(rows[k].ty, rows[k + 1].ty + gap);
  rows.forEach(r => {
    const here = r.j === m.at;
    o += `<text x="${L.num}" y="${r.ty + 5.5}" ${here ? 'style="font-weight:700"' : ''}>${f2(r.h)}</text>`;
    cellsOf(S.card[r.j]).forEach((ch, k, all) => o += mark(ch, L.num + 50 + k * 15, r.ty, S.ink && S.ink.j === r.j && k === all.length - 1 ? S.ink.k : 1));
    if (Math.abs(r.ty - r.y) > 8) o += `<path d="M${x - 14} ${r.ty}L${x - 6} ${r.y}" stroke="var(--ink)" stroke-width="1"/>`;
  });
  // once it is over: the others, at the heights where their day ended
  if (S.done && L.wide) rows.forEach(r => { const who = m.rivals.filter(v => v[1] === r.h).map(v => v[0].split(' ').pop().replace('Sang-hyeok', 'Woo')); if (who.length) o += `<text x="${x + 38}" y="${r.ty + (Math.abs(r.h - S.bar) < .001 ? 28 : 5.5)}">${who.slice(0, 3).join(', ')}${who.length > 3 ? ` and ${who.length - 3} more` : ''}</text>`; });
  // bars, resting on their pegs; the top edge is the height
  const R = px + pW, y = ry(S.bar + S.drag), t = 9, nx = m.heights[m.at + 1];
  if (!S.choice) {
    const yn = ry(nx); o += `<rect x="${x + 14.75}" y="${yn + .75}" width="${R - x}" height="${t - 1.5}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  }
  o += `<rect x="${x + 7}" y="${y}" width="${R - x}" height="${t}" fill="var(--bar)"/><rect x="${x + 7}" y="${y + t}" width="${R - x}" height="2" fill="var(--ink)"/>`;
  if (!S.choice) { const gx = L.grip; o += `<rect x="${gx - 22}" y="${y - 5}" width="44" height="${t + 10}" fill="var(--ink)"/><path d="M${gx - 8} ${y}v${t}M${gx} ${y}v${t}M${gx + 8} ${y}v${t}" stroke="#fff" stroke-width="2"/>`;
    const ay = ry(nx) - 14; o += `<path d="M${gx} ${ay}v-26m-8 8l8 -8l8 8" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`; }
  return o;
}
function draw() { $('pit').innerHTML = scene() + ruler(); }

/* ---------- playing it out ---------- */
const tween = (ms, fn, id) => new Promise(res => { if (still.matches || document.hidden) { fn(1); return res(); } const t0 = performance.now();
  (function step(t) { if (S.run !== id) return; const k = clamp((t - t0) / ms, 0, 1); fn(k); draw(); k < 1 ? requestAnimationFrame(step) : res(); })(t0); });
let runs = 0;
async function choose(c) {
  if (S.choice) return;
  const { m } = S; S.choice = c; const id = S.run = ++runs, alive = () => S.run === id;
  const from = S.bar + S.drag; S.drag = 0; S.bar = from;
  words(); layout(); $('next').focus({ preventScroll: true });
  const write = async (j, ch) => { S.card[j] += ch; S.ink = { j, k: 0 }; await tween(260, k => S.ink.k = k, id); };
  const wait = ms => tween(ms, () => {}, id);
  if (c === 'jump') await wait(500);
  await write(m.at, '-'); let n = 0;
  for (let j = m.at + 1; j < m.heights.length && alive(); j++) {
    const cells = cellsOf(m.after[j]); if (!cells.length) break;
    if (cells[0] !== 'r' && cells[0] !== '-') { const a = S.bar; await tween(520, k => S.bar = lerp(a, m.heights[j], ease(k)), id); }
    for (const ch of cells) { if (!alive()) return;
      if (ch === 'o' || ch === 'x') { const f = { h: m.heights[j], ok: ch === 'o', at: j, n: 5 + n++, fresh: true }; S.live = f; S.liveT = 0; S.flights.push(f);
        await tween(ch === 'o' ? 1150 : 480, k => S.liveT = k * (f.ok ? 1 : hitAt()), id); if (!alive()) return; S.live = null; }
      await write(j, ch); }
  }
  // the bar goes back to the height that counted
  const best = Math.max(...m.heights.filter((_, j) => m.after[j].endsWith('o'))), a = S.bar;
  if (alive() && a !== best) await tween(500, k => S.bar = lerp(a, best, ease(k)), id);
  if (!alive()) return; S.ink = null; S.done = true; S.card = m.after.slice(); words(); layout();
}

$('jump').onclick = () => choose('jump');
$('lift').onclick = () => choose('pass');
$('next').onclick = () => { load((i + 1) % MOMENTS.length); S.run = ++runs; $('lift').focus({ preventScroll: true }); };
const grab = $('grab'); let y0 = null;
grab.onpointerdown = e => { y0 = e.clientY; grab.setPointerCapture(e.pointerId); };
grab.onpointermove = e => { if (y0 === null || S.choice) return; const { m } = S, step = m.heights[m.at + 1] - m.heights[m.at], k = clamp((y0 - e.clientY) / 48, 0, 1); S.drag = step * (k > .8 ? 1 : k * .8); draw(); };
grab.onpointerup = () => { if (y0 === null) return; y0 = null; const { m } = S; if (S.drag >= (m.heights[m.at + 1] - m.heights[m.at]) * .99) choose('pass'); else { S.drag = 0; draw(); } };
grab.onpointercancel = () => { y0 = null; S.drag = 0; draw(); };
addEventListener('resize', layout);
load(0);
document.fonts.ready.then(layout);
