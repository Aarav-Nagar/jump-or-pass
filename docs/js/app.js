// Start-up, the three screens and the address bar.
import * as DATA from '../data.js';
import { play } from './play.js';
import { meet, rehearsal, encode } from './meet.js';

const $ = (id) => document.getElementById(id), phone = matchMedia('(max-width:900px)');
const announce = (t) => { $('say').textContent = ''; setTimeout(() => { $('say').textContent = t; }, 60); };
const go = (hash) => { if (location.hash === '#' + hash) route(); else location.hash = hash; };
const ctx = { ...DATA, announce, go, phone, save: (s) => { if (location.hash.startsWith('#meet')) history.replaceState(null, '', s ? '#meet/' + s : '#meet'); } };
const P = play($('play-screen'), ctx), M = meet($('meet-screen'), ctx);

/* What the cards show: every share as pen marks out of a hundred. A finding's unit reads "of ...". */
function findings() {
  const num = (n) => n.toLocaleString('en'), F = DATA.FACTS;
  const cell = (c) => { const top = c[c.rawLean], word = c.lean === 'close' ? 'Too close' : c.lean === 'mixed' ? 'Mixed' : (top >= 60 ? 'Leans ' : 'Slight lean to ') + c.lean;
    const badge = c.observed_passes < 20 ? ` <small class="sparse">Sparse: ${num(c.observed_passes)} passes</small>` : '';
    return `<td class="${c.lean}"><b>${word}</b> <span>${c.lean === 'mixed' ? `${Math.round(c.jump)}% jump, ${Math.round(c.pass)}% pass` : (c.lean !== c.rawLean ? 'meet range crosses zero' : (c.lean === 'close' ? 'model too close' : 'model chose ' + c.lean) + ' in ' + Math.round(top) + '%')}</span>${badge}</td>`; };
  const rows = (ev) => DATA.PIT.filter((r) => r.ev === ev).map((r) => `<tr><th scope="row">${r.label}</th>${r.cells.map(cell).join('')}</tr>`).join('');
  $('pit').innerHTML = `<div><h2 id="pit-title">Missed? Jump again or pass</h2>
    <p><b>Usually jump.</b> In our model, passing looks most promising when only the next bar matters and a pole-vault bar rises 5 cm.</p>
    <ol><li><b>Would clearing this bar move you up, or do you just want your best height?</b> Jump.</li>
    <li><b>Only the next bar would move you up?</b> Find how much higher it is, and your misses in a row.</li>
    <li><b>Check the lean and the number of past passes.</b> Use the card as a starting point alongside how the athlete is jumping today.</li>
    <li><b>Too close, or mixed?</b> The numbers don’t settle it. Go with how the last attempt looked.</li></ol>
    <p><b>Misses carry over.</b> Pass after two misses and you get one try at the next bar.</p>
    <p class="note">Each answer is the one our model gave most often in past championship finals. It is not your chance of clearing the bar. A case was too close when the model gap was under 4 in 100 or the models disagreed. A table lean also needs support across meets. Pass advice is the least certain: only ${DATA.FACTS.passes} of ${DATA.FACTS.moments.toLocaleString('en-US')} moments were real passes. Not tested on school meets. Step not listed? This card doesn’t cover it.</p>
    <p class="url">aarav-nagar.github.io/jump-or-pass</p>
    <p class="tools"><button type="button" id="pit-print">Print this card</button> <a href="#meet">Work out your own card</a></p></div>
    <table><thead><tr><th scope="col">Next bar is higher by</th><th scope="col">1 miss</th><th scope="col">2 misses</th></tr></thead>
    <tbody><tr class="ev"><th colspan="3" scope="rowgroup">High jump</th></tr>${rows('HJ')}</tbody><tbody><tr class="ev"><th colspan="3" scope="rowgroup">Pole vault</th></tr>${rows('PV')}</tbody></table>`;
  const picker = document.createElement('div');
  picker.className = 'pit-read';
  picker.innerHTML = '<label>Only the next bar counts. Pick the rise <select></select></label><p role="status"></p><aside>The bars show how often the model preferred each choice. The observed counts show what athletes actually did. School meets have yet to be tested.</aside>';
  const select = picker.querySelector('select');
  DATA.PIT.forEach((r, i) => select.add(new Option((r.ev === 'HJ' ? 'High jump' : 'Pole vault') + ' · ' + r.label, i)));
  select.selectedIndex = DATA.PIT.findIndex(row => row.ev === 'HJ' && row.label === '4 cm');
  function compareMisses() {
    const row = DATA.PIT[select.selectedIndex];
    picker.querySelector('p').replaceChildren(...row.cells.map((c, i) => {
      const line = document.createElement('span');
      const title = document.createElement('strong');
      const call = c.lean === 'mixed' ? 'Mixed' : c.lean === 'close' ? 'Too close' : (c[c.lean] >= 60 ? 'Leans ' : 'Slight lean to ') + c.lean;
      title.textContent = call + ' · ' + (i ? 'Two misses · one try left' : 'One miss · two tries left') + ' if you pass';
      const observed = Number.isInteger(c.observed_passes)
        ? ` ${num(c.observed_passes)} actual passes and ${num(c.n - c.observed_passes)} repeat attempts.` : '';
      line.append(title, `${num(c.n)} past situations.${observed}`);
      for (const [key, name] of [['jump','Jump'],['close','Too close'],['pass','Pass']]) {
        const bar = document.createElement('meter');
        bar.max = 100;
        bar.value = c[key];
        bar.setAttribute('aria-label',name);
        const mark = document.createElement('small');
        mark.append(name, bar, c[key] > 0 && c[key] < 1 ? '<1' : String(Math.round(c[key])));
        line.append(mark);
      }
      const evidence = document.createElement('small');
      const points = n => (n > 0 ? '+' : '') + n.toFixed(1);
      const range = c.gap.interval;
      evidence.textContent = 'Predicted clearances, jump minus pass: ' + points(c.gap.mean) +
        ' per 100. ' + (range ? '95% meet-resampled range ' + points(range[0]) +
        ' to ' + points(range[1]) + ' across ' + c.gap.meets + ' meets.' : 'Too few meets to estimate a range.');
      line.append(evidence);
      if (c.observed_passes < 20) {
        const warn = document.createElement('small');
        warn.className = 'sparse-warn';
        warn.textContent = 'Caution: only ' + num(c.observed_passes) + ' observed passes here; passing odds rest mainly on model extrapolation.';
        line.append(warn);
      }
      const trial = document.createElement('a');
      const rise = parseInt(row.label, 10);
      trial.href = '#meet/' + encode(rehearsal(row.ev, rise, i + 1));
      trial.textContent = 'Try ' + rise + ' cm on a sample card with ' + (i ? 'two misses' : 'one miss');
      line.append(trial);
      return line;
    }));
  }
  select.onchange = compareMisses;
  const jumpTo = document.createElement('a');
  jumpTo.href = '#findings/compare';
  jumpTo.textContent = 'Compare misses';
  jumpTo.onclick = event => {
    if (location.hash === jumpTo.hash) { event.preventDefault(); route(); }
  };
  $('pit').querySelector('.tools').append(jumpTo);
  picker.id = 'compare';
  picker.tabIndex = -1;
  $('pit').after(picker);
  compareMisses();
  $('pit-print').onclick = () => print();
  $('found').innerHTML = DATA.FINDINGS.map((f) => `<section class="finding"><div><h2>${f.title}</h2><p>${f.text}</p><p class="key">Blue is the share ${f.unit}.</p></div>
    <div class="bars">${f.bars.map((b) => `<div class="fig"><p><b>${b.label}</b> <strong>${Math.round(b.value)} in 100</strong> <span>${num(b.n)} moments</span></p><i style="--v:${b.value}"></i></div>`).join('')}</div></section>`).join('');
  $('how-text').innerHTML = `<p>The chances come from ${num(F.attempts)} attempts on ${num(F.cards)} cards, in ${num(F.rounds)} championship rounds from ${F.first} to ${F.last}. They use the bars, the marks on the card so far, and whether a miss was carried up from a lower bar.</p>
    <p>We estimate every chance two ways. One lets jumpers tire as the attempts add up, the other does not. The numbers you see are the average. We name a side only when both agree and the gap is at least 4 in 100.</p>
<p>The numbers are then corrected to match how often finalists really went on to clear a higher bar. The table tests this on finals from 2018 to 2026, using only what we knew up to 2017. It was off by about 2 to 5 in 100. That error is for each group’s average, not for the gap between jumping and passing. We have not shown that following the advice improves results. The site itself uses every year. The card separately resamples whole championships to see how the modeled jump-minus-pass gap varies across meets. It keeps both fitted models fixed, so the range cannot tell you what would happen to a particular athlete.</p>
    <p>Athletes choose when to pass, and few do: ${F.selection ? `overall passers went on to clear a higher bar ${F.selection.passLater}% of the time versus ${F.selection.jumpLater}% for repeat jumpers (prior cleared bar averaged ${F.selection.hjPassTop} m vs ${F.selection.hjJumpTop} m in high jump, ${F.selection.pvPassTop} m vs ${F.selection.pvJumpTop} m in pole vault)` : 'so those who passed may differ from those who stayed'}. The observational comparison cannot isolate causal treatment effects.</p>`;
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
  if (to === 'findings' && rest[0] === 'compare') {
    $('compare').focus({ preventScroll: true });
    $('compare').scrollIntoView({ block: 'center' });
  }
  screen = to;
}
addEventListener('hashchange', route);
phone.addEventListener('change', () => { if (screen === 'play') P.render(); });
route();
