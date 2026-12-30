// Screen 1: real moments. You decide, then see the chances and what the athlete did.
import { attempts } from './model.js';
import { verdict, sentence, doubt, why, fmt } from './verdict.js';
import { mark, marks, say, legend, counts, strip } from './marks.js';

const SEX = { M: "Men's", W: "Women's" }, EV = { HJ: 'high jump', PV: 'pole vault' };
const best = (cells, hs, upto = 99) => cells.reduce((b, c, i) => (i < upto && c.endsWith('o') ? fmt(hs[i]) : b), '');
const times = (n) => (n > 1 ? 'twice' : 'once');

/* Standing before this height by the count-back rule: best height, misses there, misses in all. */
function standing(cells, at) {
  let b = -1, all = 0; const miss = (c) => c.split('x').length - 1;
  for (let i = 0; i < at; i++) if (cells[i].endsWith('o')) b = i;
  for (let i = 0; i <= b; i++) all += miss(cells[i]);
  return [b, b < 0 ? 0 : miss(cells[b]), all];
}

// Rewind to the choice. Use only marks already written at the time.
// A new target is a different question about the same field, not a new result.
export function replayGoals(params, moment) {
  const { at, key, heights, before } = moment;
  return [at, at + 1].map(i =>
    verdict(params, key, heights, before, at, { type: 'reach', i }));
}

function comparison(moment, calls, choice, active) {
  const { at, heights } = moment, labels = heights.map(fmt);
  const v = calls[active], [here, next] = labels.slice(at, at + 2);
  const headline = sentence(v, labels[v.goal.i], { past: true });
  const different = calls[0].side !== calls[1].side;
  const hint = !different ? (v.side === 'close' ? 'Both targets are too close to call.' : 'The call holds for both targets.') :
    calls.some(c => c.side === 'close') ? 'Only one target gives a clear call.' : 'The better choice flips with the target.';
  const buttons = [here, next].map((label, i) =>
    `<button data-goal="${i}" aria-pressed="${i === active}">${label} m</button>`).join('');
  return `<div class="answer">
    <div class="replay-goal" role="group" aria-label="Minimum height to clear">
      <b>Clear at least</b> ${buttons}<span>${hint}</span>
    </div>
    <h1>${headline}</h1>
    <p>${doubt(v)} ${why(labels, at, v.left, v.goal)}</p></div>
    ${counts(v, here, next, labels[v.goal.i], { choice, delay: 0 })}`;
}

export function play(root, { MOMENTS, PARAMS, announce, go, phone }) {
  let n = 0, choice = null, target = 1, lock = 0;
  const show = (id) => { const i = MOMENTS.findIndex((m) => m.id === id); if (i >= 0 && i !== n) { n = i; choice = null; target = 1; } render(); };

  function render() {
    const m = MOMENTS[n], { at } = m, hs = m.heights, now = fmt(hs[at]), next = fmt(hs[at + 1]), done = !!choice, small = phone.matches;
    const here = m.before[at].split('x').length - 1, miss = attempts(m.before).miss, left = 3 - miss, one = left === 1;
    const calls = done ? replayGoals(PARAMS, m) : null;

    // which bars fit: all on a laptop; on a phone the ones near the decision
    const used = done ? Math.max(at + 2, ...[m.after, ...m.field.map((f) => f.cells)].map((c) => c.findLastIndex((x) => x) + 1)) : small ? at + 2 : hs.length;
    const from = small ? Math.max(0, done ? used - 10 : at - 5) : 0, idx = hs.map((_, i) => i).filter((i) => i >= from && i < used), pad = small ? 0 : Math.max(0, 10 - idx.length);
    const wide = (i) => !done && (i === at || i === at + 1);
    const cols = idx.map((i) => (wide(i) ? (small ? 'minmax(0,2.4fr)' : 'minmax(0,2.9fr)') : 'minmax(0,1fr)')).join(' ') + (pad ? ` repeat(${pad},minmax(0,1fr))` : '');
    const cells = (fn) => idx.map(fn).join('') + '<div class="cell" aria-hidden="true"></div>'.repeat(pad);
    const cell = (c, inner, cls = '') => `<div class="cell ${cls}" role="cell"><span class="sr">${say(c)}</span>${inner}</div>`;
    const row = (cls, name, b, inner) => `<div class="row ${cls}" role="row"><div class="who" role="rowheader">${name}</div><div class="best" role="cell">${b}</div><div class="cells" role="presentation">${inner}</div></div>`;

    const shown = done || m.field.some((f) => f.cells.slice(0, at).some((c) => c.includes('r'))); // no r in the key until one is on the sheet
    let t = 0.5;
    const mineRow = cells((i) => {
      const was = m.before[i];
      if (!done && i === at) return cell(was, [...was].map((c, k) => `<span class="slot">${mark(c, i + k, { w: 2.1 })}</span>`).join('') + '<span class="slot empty"></span>'.repeat(left), 'now');
      let out = marks(was, i * 3 + 1);
      if (done) for (const [k, c] of [...m.after[i].slice(was.length)].entries()) { out += mark(c, i * 3 + 1 + was.length + k, { delay: t }); t += 0.25; }
      return cell(done ? m.after[i] : was, out);
    });
    const btn = { jump: `<button class="call" data-c="jump"><b>Jump</b><span>${one ? 'Miss and you are out' : 'A miss leaves one jump'}</span></button>`, pass: `<button class="call" data-c="pass"><b>Pass</b><span>${one ? 'One jump' : 'Two jumps'} at ${next}</span></button>` };
    const yours = done ? row('you', choice === 'jump' ? `You jumped at ${now}` : `You passed ${now}`, '', cells((i) => `<div class="cell" role="cell">${i === at ? (choice === 'pass' ? mark('-', 2, { cls: 'pen' }) : '<b>Jump</b>') : ''}</div>`))
      : small ? '' : row('you', 'Your call', '', cells((i) => `<div class="cell" role="cell">${i === at ? btn.jump : i === at + 1 ? btn.pass : ''}</div>`));

    const upto = (r) => (m.seen?.includes(r.name) ? at + 1 : at); // what was on the sheet when the athlete had to decide
    const rivals = m.field.filter((r) => r.name !== m.athlete).map((r) => ({ ...r, s: standing(r.cells, upto(r)) }));
    if (!done) rivals.sort((a, b) => b.s[0] - a.s[0] || a.s[1] - b.s[1] || a.s[2] - b.s[2] || a.name.localeCompare(b.name)); // order at the time, so the ending stays hidden
    const sheet = `<div class="sheet" role="table" aria-label="Results sheet" style="--cols:${cols}">
      ${row('head', 'Athlete', 'Best', cells((i) => `<div class="cell ${wide(i) ? 'open' : ''}" role="columnheader">${fmt(hs[i])}</div>`))}
      <div class="me" role="rowgroup">${row('line', m.athlete, best(done ? m.after : m.before, hs), mineRow)}${yours}</div>
      ${done || !small ? '' : `</div>${side()}<div class="sheet" role="table" aria-label="The others" style="--cols:${cols}">`}
      <div class="rivals" role="rowgroup">${rivals.map((r, q) => row('', r.name, best(r.cells, hs, done ? 99 : upto(r)), cells((i) => { const c = i < upto(r) || done ? r.cells[i] : ''; return cell(c, marks(c, q * 5 + i * 3 + (q >> 1))); }))).join('')}</div></div>`;
    function side() {
      const cm = (a, b) => Math.round(Math.abs(hs[a] - hs[b]) * 100), rows = hs.map((h, i) => ({ h, label: fmt(h), kind: i === at ? 'now' : i === at + 1 ? 'next' : '', note: i === at ? `missed ${times(here)}` : i === at + 1 ? `next, ${cm(at, at + 1)} cm higher` : i < at ? (m.before[i].endsWith('o') ? 'cleared' : m.before[i].includes('-') ? 'passed' : '') : '' }));
      return `<div class="scale">${strip(rows, m.event === 'HJ' ? { m: 0.05, text: '5 cm' } : { m: 0.2, text: '20 cm' })}${small ? legend(shown) : ''}</div>`;
    }

    const status = here === miss ? `You have missed ${now} ${times(here)}.` : `You have missed ${now} ${times(here)}, and brought ${miss - here === 1 ? 'a miss' : 'two misses'} with you.`;
    const same = choice === m.did, verb = { jump: 'jumped', pass: 'passed' };
    const goNext = n + 1 < MOMENTS.length ? `Next: ${MOMENTS[n + 1].athlete}` : 'Fill in your own card';
    const text = done ? sentence(calls[target], fmt(hs[at + target]), { past: true }) : '';
    root.className = done ? 'play done' : 'play asking';
    root.innerHTML = `<div class="event"><span>${SEX[m.sex]} ${EV[m.event]}, ${m.meet}</span>
        <label>Moment <select data-pick>${MOMENTS.map((q, i) => `<option value="${q.id}"${i === n ? ' selected' : ''}>${i + 1} of ${MOMENTS.length}, ${q.short}</option>`).join('')}</select></label></div>` + (done
      ? `<div class="replay-result">${comparison(m, calls, choice, target)}</div>
        <div class="did"><div><h2>You ${verb[choice]}. ${same ? `So did ${m.short}.` : `${m.short} ${verb[m.did]}.`}</h2><p>${m.note}</p></div><div class="dock"><button class="solid" data-next>${goNext}</button></div></div>
        ${legend()}${sheet}
        <p class="fine">${from ? `Bars below ${fmt(hs[from])} are left off. ` : ''}${m.left ? m.left + ' ' : ''}${m.source ? `Results: <a href="${m.source}">source page</a>.` : ''}</p>`
      : `<div class="top"><div class="ask"><h1><span>You are ${m.athlete}.</span> <span>${status}</span> <span>${one ? 'One jump left' : 'Two jumps left'}.</span></h1><p>Jump again at ${now}, or skip it and use ${one ? 'your last jump' : 'both jumps'} at ${next}?</p><p class="stake">${m.stake} <span>Three misses in a row and you are out.</span></p>${small ? '' : legend(shown)}</div>${small ? '' : side()}</div>
        ${sheet}${small ? `<p class="fine">${from ? `Bars below ${fmt(hs[from])} are left off.` : ''}</p><div class="dock two">${btn.jump}${btn.pass}</div>` : ''}`);
    return text;
  }

  root.addEventListener('click', (e) => {
    const toggle = e.target.closest('button[data-goal]');
    if (toggle && choice) {
      const m = MOMENTS[n], calls = replayGoals(PARAMS, m);
      target = Number(toggle.dataset.goal);
      const result = root.querySelector('.replay-result');
      result.innerHTML = comparison(m, calls, choice, target);
      result.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      announce(result.querySelector('h1').textContent);
      return;
    }
    const b = e.target.closest('button'); if (!b || performance.now() < lock) return;
    lock = performance.now() + 450; // Next sits where Jump and Pass were: a double tap must not skip the answer
    if (b.dataset.c) {
      choice = b.dataset.c; target = 1; const m = MOMENTS[n], text = render(); scrollTo(0, 0);
      announce(`${text} You ${choice === 'jump' ? 'jumped' : 'passed'}. ${m.short} ${m.did === 'jump' ? 'jumped' : 'passed'}.`); root.querySelector('[data-next]').focus({ preventScroll: true });
    } else if ('next' in b.dataset) { if (n + 1 < MOMENTS.length) go('play/' + MOMENTS[n + 1].id); else go('meet'); }
  });
  root.addEventListener('change', (e) => { if (e.target.matches('[data-pick]')) go('play/' + e.target.value); });
  return { show, render };
}
