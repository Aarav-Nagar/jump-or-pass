(() => {
const M = window.MOMENTS, SHORT = ['Tamberi','Nedasekau','Murto','Hooker','Kerr'];
const $ = id => document.getElementById(id), sheet = $('sheet');
const f = h => h.toFixed(2), WORD = {o:'cleared',x:'missed','-':'passed',r:'retired'};
let n = 0;

/* Pen strokes in a 24 box. Several hands of each mark; never the same one twice running. */
const PEN = {
  x:[['M5 4.6C9 9 14 14.6 19.4 19.6','M18.6 4.2C14.6 9.4 9.4 15 4.4 20'],
     ['M4.4 6C9.4 9.6 14.8 14 18.6 19.8','M19.6 5C15 8.6 8.4 14.8 5.8 19.6'],
     ['M6 3.8C8.8 9.8 14 15.8 18.4 20.4','M19 6.2C13.4 10 8 14.4 3.8 18.4'],
     ['M4.8 5.4C10.4 10.4 14.2 13.4 20 18.6','M17.4 3.6C14.2 10 10.6 15.4 5.6 20.6'],
     ['M5.8 5C8.6 10.8 13.6 14.8 19 18.8','M19.4 4.4C16.2 9.8 9.6 13.8 4.6 19.2']],
  o:[['M13.4 4.2C7.6 3.6 4 8 4.4 12.8C4.8 17.6 9 20.4 13 19.8C17.6 19 20.2 15 19.6 10.8C19 6.4 15.4 3.8 10.8 4.8'],
     ['M11.6 3.8C6 5 3.8 10.2 5 14.6C6.2 19 11 20.8 15 19C19.2 17 20.6 12 18.8 8.2C17 4.6 13 3.4 9.6 5.2'],
     ['M14.6 4.8C9.4 2.8 4.6 6.6 4.2 11.8C3.8 17 8 20.4 12.4 20.2C17 20 20 16.2 19.8 11.6C19.6 7.4 16.6 4 12.4 4.4'],
     ['M12.6 4.6C8 3.8 4.8 7.4 4.6 12.2C4.4 17.2 8.2 19.6 12 19.4C16.6 19.2 19.4 16 19.4 11.8C19.4 7.6 16.4 4.6 11.4 5.6']],
  '-':[['M4 12.8C9 11.8 15 11.6 20.2 12.2'],['M4.4 11.6C9.6 12.8 14.6 12 19.8 11.2'],['M3.8 13C8.6 12.4 14 11.2 20 11.6']],
  r:[['M7.6 7.6C8.6 11.4 8.4 15.6 8 19.4','M8.4 12.6C10 8.8 13 7 17 8.6']],
  /* an attempt taken, result not known: an open box */
  j:[['M4.6 5C4.2 9.6 4.4 14.8 4.8 19.4C9.6 19 14.6 19.4 19.6 18.8','M4 5.2C9 4.6 14.4 4.8 19.4 4.4C19.8 9.2 19.4 14.4 19.8 19.4']]
};
const paths = (c, k) => PEN[c][k % PEN[c].length];
const turn = k => (k * 7 % 5 - 2) * 3.2;
const slip = k => `translate(${(k * 5 % 7 - 3) * .32} ${(k * 11 % 7 - 3) * .42}) rotate(${turn(k)} 12 12)`;
/* A pen lands blunt, holds its width and flicks off slightly thin: trace each centre line as an outline. */
const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path'), cache = {};
function inked(d, w) {
  if (cache[d + w]) return cache[d + w];
  probe.setAttribute('d', d);
  const L = probe.getTotalLength(), N = 26, a = [], b = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = probe.getPointAtLength(L * t), q0 = probe.getPointAtLength(Math.max(0, L * t - .2)), q1 = probe.getPointAtLength(Math.min(L, L * t + .2));
    const l = Math.hypot(q1.x - q0.x, q1.y - q0.y) || 1, nx = -(q1.y - q0.y) / l, ny = (q1.x - q0.x) / l;
    const r = w / 2 * (.92 + .14 * Math.sin(Math.PI * t) - .2 * t * t) * Math.min(1, .72 + i / 6, .45 + (N - i) / 4);
    a.push(`${(p.x + nx * r).toFixed(2)} ${(p.y + ny * r).toFixed(2)}`); b.unshift(`${(p.x - nx * r).toFixed(2)} ${(p.y - ny * r).toFixed(2)}`);
  }
  return cache[d + w] = `M${a.concat(b).join('L')}Z`;
}
let uid = 0, FINE = false;
function mark(c, k, cls = '', d, w = FINE ? 3 : 2.5) {
  return `<svg class="mk ${cls}${d != null ? ' write' : ''}" viewBox="0 0 24 24" aria-hidden="true"><g transform="${slip(k)}">` +
    paths(c, k).map((p, i) => {
      if (d == null) return `<path d="${inked(p, w)}"/>`;
      const id = 'w' + uid++;
      return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-4" y="-4" width="32" height="32"><path class="tip" pathLength="1" d="${p}" style="--d:${(d + i * .13).toFixed(2)}s"/></mask><path mask="url(#${id})" d="${inked(p, w)}"/>`;
    }).join('') + '</g></svg>';
}
const say = c => c ? [...c].map(x => WORD[x]).join(', ') : 'blank';
const marks = (c, seed, d) => [...c].map((x, i) => mark(x, seed + i, '', d == null ? null : d + i * .2)).join('');

const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
/* Standing before this height, by the real count-back rule: best height, misses there, misses in all. */
function standing(cells, at) {
  let b = -1, all = 0;
  for (let i = 0; i < at; i++) { if (cells[i].includes('o')) b = i; }
  const miss = c => c.split('x').length - 1;
  for (let i = 0; i <= b; i++) all += miss(cells[i]);
  return [b, b < 0 ? 0 : miss(cells[b]), all];
}
const bestOf = (cells, hs, upto) => { let b = ''; cells.forEach((c, i) => { if (i < upto && c.includes('o')) b = f(hs[i]); }); return b; };

let render = function (choice) {
  const m = M[n], who = SHORT[n], at = m.atIndex, hs = m.heights, now = hs[at], next = hs[at + 1];
  let run = 0; for (const c of m.card_at_decision.join('')) run = c === 'x' ? run + 1 : c === 'o' ? 0 : run;
  const left = 3 - run, one = left === 1, done = !!choice;
  const phone = matchMedia('(max-width:1000px)').matches;
  const pads = phone ? 0 : Math.max(0, 10 - hs.length), cut = phone && !done ? at + 2 : hs.length, rest = cut - at - 2;
  FINE = phone;
  document.body.className = done ? 'done' : 'asking';
  sheet.className = 'sheet';
  const phoneP = '34px';
  sheet.style.setProperty('--at', at);
  const css = (p, d, fu, b) => `repeat(${at},${p}) repeat(2,${d})` + (rest ? ` repeat(${rest},${fu})` : '') + (pads ? ` repeat(${pads},${b})` : '');
  sheet.style.setProperty('--p', phoneP);
  const even = 'minmax(0,1fr)';
  sheet.style.setProperty('--cols', done ? css(even, even, even, phone ? '0px' : even)
    : phone ? css(phoneP, even, '0px', '0px') : css('minmax(0,1fr)', 'minmax(0,2.9fr)', 'minmax(0,1fr)', 'minmax(0,1fr)'));

  const [meet, ev] = m.title.split(' – ');
  $('event').textContent = `${ev}, ${meet.replace('Athletics at the ', '')}`;
  $('count').textContent = `${n + 1} of ${M.length}`;

  const cells = fn => hs.slice(0, cut).map(fn).join('') + '<div class="cell" aria-hidden="true"></div>'.repeat(pads);
  const cell = (c, inner, cls = '') => `<div class="cell ${cls}" role="cell"><span class="sr">${say(c)}</span>${inner}</div>`;
  const row = (cls, name, best, inner) => `<div class="row ${cls}" role="row"><div class="who" role="rowheader">${name}</div><div class="best" role="cell">${best}</div><div class="cells" role="presentation">${inner}</div></div>`;

  const head = row('head', 'Athlete', 'Best', cells((h, i) => `<div class="cell ${i === at || i === at + 1 ? 'open' : ''}" role="columnheader">${f(h)}</div>`));

  /* the athlete's own row: official's line above, your line below */
  let t = .75;
  const top = cells((h, i) => {
    if (!done && i === at) {
      const got = [...m.card_at_decision[at]].map((x, k) => `<span class="slot">${mark(x, i + k, '', null, 2.1)}</span>`);
      const free = Array.from({length: left}, (_, k) => `<span class="slot empty">${k ? '' : mark('-', 2, 'mine ghost pass') + mark('j', 2, 'mine ghost jump')}</span>`);
      return cell(m.card_at_decision[at] + '', got.concat(free).join(''), 'now');
    }
    const was = m.card_at_decision[i], c = done ? m.card_final[i] : was;
    let out = marks(was, i * 3 + 1);
    if (done && c.length > was.length) {
      const add = c.slice(was.length);
      out += [...add].map((x, k) => { const s = mark(x, i * 3 + 1 + was.length + k, '', t); t += .27; return s; }).join('');
      t += .12;
    }
    return cell(c, out);
  });
  const calls = {
    [at]: `<button class="call" data-c="jump"><b>Jump${mark('j', 2, 'mine')}</b>${one ? 'Miss and you are out' : 'Miss and you have one left'}</button>`,
    [at + 1]: `<button class="call" data-c="pass"><b>Pass${mark('-', 2, 'mine')}</b>${one ? 'One jump' : 'Two jumps'} at ${f(next)}</button>`
  };
  const low = cells((h, i) => done
    ? `<div class="cell" role="cell">${i === at ? mark(choice === 'jump' ? 'j' : '-', 2, 'mine', .05) : ''}</div>`
    : `<div class="cell" role="cell">${calls[i] || ''}</div>`);
  const mine = done ? (choice === 'jump' ? `You jumped at ${f(now)}` : `You passed ${f(now)}`) : 'Your call';
  const me = `<div class="me" role="rowgroup">${row('line', m.athlete, bestOf(done ? m.card_final : m.card_at_decision, hs, 99), top)}
    <div class="row you" role="row"><div class="who" role="rowheader">${mine}</div><div class="cells" role="presentation">${low}</div></div></div>`;

  const end = t;
  const others = m.field.filter(r => r.name !== m.athlete).map(r => ({...r, s: standing(r.cells, at)}))
    .sort((a, b) => done ? 0 : /* the reveal uses the sheet's own finishing order */ b.s[0] - a.s[0] || a.s[1] - b.s[1] || a.s[2] - b.s[2] || a.name.localeCompare(b.name));
  const rivals = `<div class="rivals" role="rowgroup">` + others.map((r, q) => row('', r.name, bestOf(r.cells, hs, done ? 99 : at),
    cells((h, i) => { const c = i < at || done ? r.cells[i] : ''; return cell(c, marks(c, q * 5 + i * 3 + (q >> 1), done && i >= at ? end + (i - at) * .12 : null)); }))).join('') + '</div>';

  let count = '';
  if (done) {
    const pj = Math.round(m.placeholder_jump * 100), pp = Math.round(m.placeholder_pass * 100);
    const fig = (k, title, p) => `<figure class="${choice === k ? 'chosen' : ''}"><figcaption><b>${title}: ${p} in 100</b>${k === 'jump' ? `jump ${f(now)}, then clear` : 'clear'} ${f(next)} or higher</figcaption>${tally(p, k === 'jump' ? 0 : 9, end)}</figure>`;
    count = `<section class="count" aria-label="The chances"><div class="why"><h2>${pp > pj ? 'Passing' : 'Jumping'} gave the better chance of clearing ${f(next)} or higher.</h2>
      <p>Picture 100 athletes in this spot. Estimated from 56,713 real attempts.</p>
      <button class="next" id="next">${n + 1 < M.length ? 'Next: ' + M[n + 1].athlete : 'Start again'}</button></div>
      ${fig('jump', 'Jump', pj)}${fig('pass', 'Pass', pp)}</section>`;
  }
  sheet.setAttribute('role', 'group');
  sheet.setAttribute('aria-label', 'Competition card');
  sheet.innerHTML = `${head}${me}${count}${rivals}`;

  if (!done) {
    $('h').innerHTML = `You are ${m.athlete}.<br>You have missed ${f(now)} ${m.card_at_decision[at].length > 1 ? 'twice' : 'once'}. ${one ? 'One&nbsp;jump&nbsp;left' : 'Two&nbsp;jumps&nbsp;left'}.`;
    $('sub').textContent = `Take ${one ? 'it' : 'one'} at ${f(now)}, or carry ${one ? 'it' : 'both'} to ${f(next)}?`;
    sheet.querySelectorAll('.call').forEach(b => {
      const k = b.dataset.c === 'jump' ? 'wj' : 'wp', on = () => sheet.classList.add(k), off = () => sheet.classList.remove(k);
      b.onmouseenter = b.onfocus = on; b.onmouseleave = b.onblur = off;
      b.onclick = () => { render(b.dataset.c); scrollTo(0, 0); $('next').focus({preventScroll: true}); };
    });
  } else {
    $('h').textContent = choice === 'pass' ? `You passed. So did ${who}.` : `You jumped. ${who} passed.`;
    $('sub').innerHTML = `<span class="late" style="--d:${end}s">${story(m, who, others)}${choice === 'jump' ? ` ${who} never took your jump, so your box stays open.` : ''}</span>`;
    $('next').onclick = () => { n = (n + 1) % M.length; render(); scrollTo(0, 0); $('h').tabIndex = -1; $('h').focus({preventScroll: true}); };
  }
};

function story(m, who, others) {
  const after = m.card_final.map((c, i) => [c, f(m.heights[i])]).slice(m.atIndex + 1).filter(a => a[0]);
  const over = after.filter(a => a[0].includes('o')).map(a => a[1]), last = after.at(-1);
  let s = over.length ? `${who} cleared ${and(over)}` : `${who} missed twice at ${last[1]} and was out`;
  if (over.length && last[0] === 'r') s += `, then retired at ${last[1]}`;
  if (over.length && last[0] === 'xxx') s += `, then went out at ${last[1]}`;
  const mine = +bestOf(m.card_final, m.heights, 99), top = Math.max(...others.map(r => r.best));
  const names = and(others.filter(r => r.best === top).map(r => r.name));
  return s + (top < mine ? `. Nobody else on this card got higher than ${f(top)}.`
    : top === mine ? `. ${names} finished on ${f(top)} too.` : `. ${names} finished on ${f(top)}.`);
}

/* A hundred pen marks, filled down each column of five so the o's read as a length. */
function tally(p, seed, d0) {
  let s = '';
  for (let i = 0; i < 100; i++) {
    const X = Math.floor(i / 5) * 24, Y = i % 5 * 24, k = seed + i * 3 + Math.floor(i / 7), hit = i < p;
    s += `<g style="--d:${(d0 + i * .007).toFixed(3)}s" transform="translate(${X + 3} ${Y + 3}) scale(.75) rotate(${turn(k)} 12 12)">` +
      paths(hit ? 'o' : 'x', k).map(q => `<path class="${hit ? 'hit' : ''}" d="${inked(q, hit ? 3.2 : 1.7)}"/>`).join('') + '</g>';
  }
  return `<svg class="tally" viewBox="0 0 480 120" role="img" aria-label="${p} cleared marks and ${100 - p} missed marks">${s}</svg>`;
}

let state = null;
const base = render; render = c => { state = c; base(c); };
matchMedia('(max-width:1000px)').addEventListener('change', () => render(state));
render();
})();
