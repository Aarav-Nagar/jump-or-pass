// Start-up, the three screens and the address bar.
import * as DATA from '../data.js';
import { play } from './play.js';
import { meet } from './meet.js';
import { tally, mark } from './marks.js';

const $ = (id) => document.getElementById(id), phone = matchMedia('(max-width:900px)');
const announce = (t) => { $('say').textContent = ''; setTimeout(() => { $('say').textContent = t; }, 60); };
const go = (hash) => { if (location.hash === '#' + hash) route(); else location.hash = hash; };
const ctx = { ...DATA, announce, go, phone, save: (s) => { if (location.hash.startsWith('#meet')) history.replaceState(null, '', s ? '#meet/' + s : '#meet'); } };
const P = play($('play-screen'), ctx), M = meet($('meet-screen'), ctx);

/* What the cards show: every share as pen marks out of a hundred. A finding's unit reads "of ...". */
function findings() {
  const num = (n) => n.toLocaleString('en'), F = DATA.FACTS;
  $('found').innerHTML = DATA.FINDINGS.map((f) => `<section class="finding"><div><h2>${f.title}</h2><p>${f.text}</p><p class="key">${mark('o', 1)} is the share ${f.unit}.</p></div>
    <div class="bars" style="--b:${f.bars.length}">${f.bars.map((b, i) => `<div class="fig"><p><b>${b.label}</b> <strong>${Math.round(b.value)} in 100</strong> <span>${num(b.n)} moments</span></p>${tally(Math.round(b.value), i * 9)}</div>`).join('')}</div></section>`).join('');
  $('how-text').innerHTML = `<p>The chances come from ${num(F.attempts)} attempts on ${num(F.cards)} cards, in ${num(F.rounds)} championship rounds from ${F.first} to ${F.last}. They use the bars, the marks on the card so far, and whether a miss was carried up from a lower bar.</p>
    <p>We estimate every chance two ways. One lets jumpers tire as the attempts add up, the other does not. The numbers you see are the average. We name a side only when both agree and the gap is at least 2 in 100.</p>
    <p>For athletes who jumped again, our numbers run 2 to 4 in 100 too high. Athletes also choose when to pass, so those who passed may differ from those who stayed.</p>`;
  const T = { 2: 'Two tries left', 1: 'One try left' }, E = { HJ: 'High jump', PV: 'Pole vault' };
  $('check').innerHTML = `<caption>After a miss, how often athletes went on to clear a higher bar, in 100, against what we worked out.</caption><thead><tr><th>What they did</th><th>Real</th><th>Ours</th><th>Moments</th></tr></thead><tbody>${F.check.map((c) => `<tr><th scope="row">${E[c.ev]}, ${T[c.tries_left].toLowerCase()}${c.carried ? ', passed' : ', jumped again'}</th><td>${Math.round(c.real)}</td><td>${Math.round(c.model)}</td><td>${num(c.n)}</td></tr>`).join('')}</tbody>`;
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
