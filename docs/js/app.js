// Start-up, the three screens and the address bar.
import * as DATA from '../data.js';
import { play } from './play.js';
import { meet } from './meet.js';

const $ = (id) => document.getElementById(id), phone = matchMedia('(max-width:900px)');
const announce = (t) => { $('say').textContent = ''; setTimeout(() => { $('say').textContent = t; }, 60); };
const go = (hash) => { if (location.hash === '#' + hash) route(); else location.hash = hash; };
const ctx = { ...DATA, announce, go, phone, save: (s) => { if (location.hash.startsWith('#meet')) history.replaceState(null, '', s ? '#meet/' + s : '#meet'); } };
const P = play($('play-screen'), ctx), M = meet($('meet-screen'), ctx);

/* What the cards show: every share as pen marks out of a hundred. A finding's unit reads "of ...". */
function findings() {
  const num = (n) => n.toLocaleString('en'), F = DATA.FACTS;
  const word = { jump: 'Leans jump', pass: 'Leans pass', close: 'Too close', mixed: 'Mixed' }, cell = (c) => `<td class="${c.lean}"><b>${word[c.lean]}</b> <span>${c.lean === 'mixed' ? `${Math.round(c.jump)} jump, ${Math.round(c.pass)} pass` : Math.round(c[c.lean]) + ' in 100'}</span></td>`;
  const rows = (ev) => DATA.PIT.filter((r) => r.ev === ev).map((r) => `<tr><th scope="row">${r.label}</th>${r.cells.map(cell).join('')}</tr>`).join('');
  $('pit').innerHTML = `<div><h2 id="pit-title">A card for the pit</h2>
    <ol><li><b>Would clearing this bar move you up, or do you just want your best height?</b> Jump.</li><li><b>Only the next bar helps?</b> Find the step up to it and your misses in a row.</li><li><b>Too close, or mixed?</b> Go with how the last attempt looked. The numbers can’t see that.</li></ol>
    <p class="note">Each count is how often our numbers gave that answer in real finals, for clearing the next bar. It is not your chance of clearing it. Championship finals only. Not tested on school meets.</p>
    <p class="url">aarav-nagar.github.io/jump-or-pass</p>
    <p class="tools"><button type="button" id="pit-print">Print this card</button> <a href="#meet">Work out your own card</a></p></div>
    <table><thead><tr><th scope="col">Next bar is higher by</th><th scope="col">1 miss</th><th scope="col">2 misses</th></tr></thead>
    <tbody><tr class="ev"><th colspan="3" scope="rowgroup">High jump</th></tr>${rows('HJ')}</tbody><tbody><tr class="ev"><th colspan="3" scope="rowgroup">Pole vault</th></tr>${rows('PV')}</tbody></table>`;
  $('pit-print').onclick = () => print();
  $('found').innerHTML = DATA.FINDINGS.map((f) => `<section class="finding"><div><h2>${f.title}</h2><p>${f.text}</p><p class="key">Blue is the share ${f.unit}.</p></div>
    <div class="bars">${f.bars.map((b) => `<div class="fig"><p><b>${b.label}</b> <strong>${Math.round(b.value)} in 100</strong> <span>${num(b.n)} moments</span></p><i style="--v:${b.value}"></i></div>`).join('')}</div></section>`).join('');
  $('how-text').innerHTML = `<p>The chances come from ${num(F.attempts)} attempts on ${num(F.cards)} cards, in ${num(F.rounds)} championship rounds from ${F.first} to ${F.last}. They use the bars, the marks on the card so far, and whether a miss was carried up from a lower bar.</p>
    <p>We estimate every chance two ways. One lets jumpers tire as the attempts add up, the other does not. The numbers you see are the average. We name a side only when both agree and the gap is at least 4 in 100.</p>
<p>The numbers are then corrected to match how often finalists really went on to clear a higher bar. The table tests this on finals from 2018 to 2026, using only what we knew up to 2017. It was off by about 2 to 5 in 100. The site itself uses every year.</p>
    <p>Athletes choose when to pass, and few do, so those who passed may differ from those who stayed.</p>`;
  const E = { HJ: 'High jump', PV: 'Pole vault' };
  $('check').innerHTML = `<caption>Finals from 2018 to 2026: after a miss, how often athletes went on to clear a higher bar, in 100, against what we worked out.</caption><thead><tr><th>What they did</th><th>Real</th><th>Ours</th><th>Moments</th></tr></thead><tbody>${F.check.map((c) => `<tr><th scope="row">${E[c.ev]}, ${c.passed ? 'passed' : 'jumped again'}</th><td>${Math.round(c.real)}</td><td>${Math.round(c.ours)}</td><td>${num(c.n)}</td></tr>`).join('')}</tbody>`;
}

let screen = '';
function route() {
  const [name, ...rest] = location.hash.slice(1).split('/'), to = ['play', 'meet', 'findings'].includes(name) ? name : 'play';
  for (const id of ['play', 'meet', 'findings']) $(id + '-screen').hidden = id !== to;
  document.querySelectorAll('nav a').forEach((a) => (a.hash === '#' + to ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (to === 'play') { P.show(rest[0]); const h = $('play-screen').querySelector('h1'); if (screen) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  if (to === 'meet') M.show(rest.join('/'));
  if (to === 'findings' && !$('found').innerHTML) findings();
  if (screen !== to || to === 'play') scrollTo(0, 0);
  screen = to;
}
addEventListener('hashchange', route);
phone.addEventListener('change', () => { if (screen === 'play') P.render(); });
route();
