// Screen 2: your meet. The card rules and the height reader are plain functions, tested in test/meet.test.mjs.
import { verdict, sentence, doubt, why, fmt } from './verdict.js';
import { mark, marks, say, legend, counts, strip } from './marks.js';

const RANGE = { HJ: [0.5, 2.6], PV: [1, 6.5] }, INCH = 0.0254, FRAC = { '¼': 0.25, '½': 0.5, '¾': 0.75 };
export const VALUES = ['', 'o', 'xo', 'xxo', 'x', 'xx', 'xxx', '-', 'x-', 'xx-'];
const MOST = 14, AHEAD = 4;

/** Reads 1.78, 1,78, 178, 5-10, 5'10", 5-10.5, 5-10 1/2. Returns {m, text, feet} or {error}. */
export function parseHeight(raw, ev = 'HJ') {
  const s = String(raw).trim().replace(/[\u2018\u2019\u2032\u00b4`]/g, "'").replace(/[\u201c\u201d\u2033]|''/g, '"').replace(/[\u2013\u2014\u2212]/g, '-').replace(/\s+/g, ' ');
  if (!s) return { error: 'Type a height, such as 1.60 or 5-3.' };
  let m, h, feet = false, text = s;
  if ((m = s.match(/^(\d{1,3})(?:[.,](\d{1,3}))?\s*(m|cm)?$/i))) {
    h = Number(m[1] + '.' + (m[2] || 0)); if (h >= 50 && !m[2] && m[3]?.toLowerCase() !== 'm') h /= 100;
    h = Math.round(h * 1000) / 1000; text = Math.abs(h * 100 - Math.round(h * 100)) < 1e-6 ? h.toFixed(2) : String(h);
  } else if ((m = s.match(/^(\d{1,2})\s*(?:'|-|ft\.?|\s)\s*-?\s*(?:(\d{1,2}(?:\.\d+)?)?\s*(?:([¼½¾])|(?:\s|-)?([13])\/([24]))?\s*(?:"|in\.?)?)?$/i))) {
    const inches = Number(m[2] || 0) + (m[3] ? FRAC[m[3]] : m[4] ? m[4] / m[5] : 0);
    if (inches >= 12) return { error: `${raw} has 12 inches or more. Write 6-0, not 5-12.` };
    feet = true; h = (Number(m[1]) * 12 + inches) * INCH;
  } else return { error: `Can't read "${raw}". Type 1.60 or 5-3.` };
  const [lo, hi] = RANGE[ev];
  if (h < lo || h > hi) return { error: `${text} ${feet ? '' : 'm '}is outside the range for the ${ev === 'HJ' ? 'high jump' : 'pole vault'}.${!feet && ev === 'HJ' && h > hi ? ' For feet and inches, type 5-10.' : ''}` };
  return { m: h, text, feet };
}
/** Metres as text, in feet and inches to the quarter inch if asked. */
export function write(m, feet) {
  if (!feet) return fmt(m);
  const q = Math.round((m / INCH) * 4) / 4, ft = Math.floor(q / 12); return `${ft}-${q - ft * 12}`;
}

/** Follows a card. Returns null if it breaks the rules, else {at, miss, left, out}: at is the bar the athlete is at now. */
export function follow(cells) {
  let miss = 0, at = 0, open = false, out = false, ended = false;
  for (const [i, c] of cells.entries()) {
    if (!VALUES.includes(c)) return null;
    if (!c) { ended = true; continue; }
    if (ended || open || out) return null; // a gap, a bar left unfinished, or marks after going out
    const n = c.split('x').length - 1; miss += n; if (miss > 3 || (miss === 3 && !c.endsWith('x'))) return null;
    out = miss === 3; open = c.endsWith('x') && !out; if (c.endsWith('o')) miss = 0; at = open || out ? i : i + 1;
  }
  return { at, miss, left: 3 - miss, out };
}
export const legal = (cells) => follow(cells) !== null;
/** Values this cell may take with the rest of the card as it is. */
export const choices = (cells, i) => VALUES.filter((v) => legal(cells.with(i, v)));
/** The card after one more attempt or a pass, or null if the rules don't allow it. */
export function press(cells, c) {
  const f = follow(cells); if (!f || f.out || f.at >= cells.length) return null;
  const next = cells.with(f.at, cells[f.at] + c); return legal(next) ? next : null;
}
/** What the card is waiting for, or {ready:true} when there is a decision to make. */
export function ask(cells, labels) {
  const f = follow(cells), last = labels.length - 1;
  if (f.out) return { ...f, ready: false, head: 'Three misses in a row. This athlete is out.', text: 'Undo if that was a slip, or start a new card.' };
  if (f.at > last) return { ...f, ready: false, head: `Add the bar after ${labels[last]}.`, text: 'The answer needs the next heights.' };
  if (!f.miss) return { ...f, ready: false, head: `No decision yet at ${labels[f.at]}.`, text: 'All three tries are left. Tap Missed after a miss and the answer appears.' };
  if (f.at === last) return { ...f, ready: false, head: `Add the bar after ${labels[last]}.`, text: 'Passing only makes sense with a bar to pass to.' };
  return { ...f, ready: true };
}

const START = {
  HJW: [['1.45', '1.50', '1.55', '1.60', '1.63', '1.66', '1.69'], ['4-8', '4-10', '5-0', '5-2', '5-4', '5-6', '5-7']], HJM: [['1.70', '1.75', '1.80', '1.85', '1.88', '1.91', '1.94'], ['5-8', '5-10', '6-0', '6-2', '6-4', '6-6', '6-7']],
  PVW: [['2.60', '2.75', '2.90', '3.05', '3.20', '3.35', '3.50'], ['8-6', '9-0', '9-6', '10-0', '10-6', '11-0', '11-6']], PVM: [['3.70', '3.85', '4.00', '4.15', '4.30', '4.45', '4.60'], ['12-0', '12-6', '13-0', '13-6', '14-0', '14-6', '15-0']],
};
export function example(ev = 'HJ', sex = 'W', feet = false) {
  const bars = START[ev + sex][+feet].map((t) => parseHeight(t, ev)); return { ev, sex, feet, bars, cells: ['-', 'o', 'o', 'xx', '', '', ''], goal: 'next', sample: true };
}
// Rehearse the selected rise with every other bar and prior result held fixed.
export function rehearsal(ev, rise, misses) {
  const card = example(ev);
  const now = card.bars[3].m;
  for (let i = 4; i < card.bars.length; i++) {
    card.bars[i] = parseHeight((now + (i - 3) * rise / 100).toFixed(2), ev);
  }
  card.cells[3] = 'x'.repeat(misses);
  card.rehearsal = true;
  return card;
}

/** The card as the part of the address after #meet/, and back. A damaged address gives null. */
export const encode = (s) => [s.ev, s.sex, s.goal === 'next' || s.goal === 'best' ? s.goal : encodeURIComponent(s.goal), s.bars.map((b, i) => encodeURIComponent(b.text) + '=' + s.cells[i]).join(',')].join('/') + (s.rehearsal ? '/sample' : '');
export function decode(str) {
  try {
    const [ev, sex, goal, list] = str.split('/'); if (!RANGE[ev] || !/^[MW]$/.test(sex) || !list) return null;
    const pairs = list.split(',').map((p) => { const k = p.lastIndexOf('='); return [parseHeight(decodeURIComponent(p.slice(0, k)), ev), p.slice(k + 1)]; }), bars = pairs.map((p) => p[0]), cells = pairs.map((p) => p[1]);
    if (bars.length > MOST || bars.some((b, i) => b.error || (i && b.m <= bars[i - 1].m)) || !legal(cells)) return null;
    return { ev, sex, feet: bars.at(-1).feet, bars, cells, goal: decodeURIComponent(goal), sample: false, rehearsal: str.endsWith("/sample") };
  } catch { return null; }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Hold the card fixed. The qualifying threshold can change while the athlete waits.
export function cutoffCalls(params, card) {
  const state = ask(card.cells, card.bars.map(b => b.text));
  if (!state.ready) return [];
  const heights = card.bars.map(b => b.m);
  return heights.slice(state.at, state.at + 3).map((_, index) =>
    verdict(params, card.ev + card.sex, heights, card.cells, state.at,
      { type: 'reach', i: state.at + index }));
}

export function meet(root, { PARAMS, announce, save }) {
  let s = example(), past = [], sel = null, error = null, down = false, wait = false, copied = false, said = '', timer;
  root.innerHTML = '<div data-part="form"></div><div data-part="card"></div><div data-part="dock" class="dock"></div><div data-part="tools"></div><div data-part="result"></div>';
  const part = Object.fromEntries([...root.children].map((e) => [e.dataset.part, e])), old = {};
  const put = (k, html) => { if (old[k] !== html) { part[k].innerHTML = html; old[k] = html; } };
  const keep = () => past.push(structuredClone(s));
  const change = (next) => { keep(); s = { ...s, ...next, sample: false, rehearsal: false }; error = null; copied = false; draw(); };

  function draw() {
    const key = document.activeElement?.dataset?.k; // put the cursor back where it was
    render(); if (key && document.activeElement?.dataset?.k !== key) root.querySelector(`[data-k="${key}"]:not(:disabled)`)?.focus({ preventScroll: true });
    save(s.sample ? '' : encode(s));
  }
  root.addEventListener('click', event => {
    if (!event.target.closest('.see-plan')) return;
    event.preventDefault();
    const preview = root.querySelector('.next-miss');
    preview.focus({ preventScroll: true });
    preview.scrollIntoView({ block: 'center' });
  });
  const labels = () => s.bars.map((b) => esc(b.text));

  function render() {
    const L = labels(), st = ask(s.cells, L), seg = (name, legend_, val, opts) => `<fieldset><legend>${legend_}</legend><div class="seg">${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" data-k="${name}${v}"${v === val ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
    const open = s.bars.map((_, i) => i).filter((i) => i >= Math.min(st.at, L.length - 1) && i <= st.at + AHEAD), want = s.bars.findIndex((b) => b.text === s.goal);
    const target = open.includes(want) ? want : Math.min(st.at + 1, L.length - 1), mode = s.goal === 'best' ? 'best' : 'bar';
    put('form', `<h1>Your meet</h1><div class="form">${seg('ev', 'Event', s.ev, [['HJ', 'High jump'], ['PV', 'Pole vault']])}${seg('sex', 'Athlete', s.sex, [['W', 'Girls / women'], ['M', 'Boys / men']])}${seg('feet', 'Heights in', String(s.feet), [['false', 'Metres'], ['true', 'Feet and inches']])}
      <div class="need">${seg('goal', 'What do you need?', mode, [['bar', 'Clear a certain bar'], ['best', 'Best height I can get']])}<label class="pickbar"${mode === 'best' ? ' hidden' : ''}><span>Target </span><select data-k="target">${open.map((i) => `<option value="${esc(s.bars[i].text)}"${i === target ? ' selected' : ''}>${L[i]}</option>`).join('')}</select></label>${!st.out && st.at + 1 < L.length ? `<button type="button" class="countback-btn" data-k="countback" aria-pressed="${mode === 'bar' && target === st.at + 1}">Rival leads ${L[st.at]} on misses (aim ${L[st.at + 1]})</button>` : ''}</div></div>`);
    put('card', `<div class="mycard" style="--n:${L.length}" role="group" aria-label="Your card"><div class="names" aria-hidden="true"><span>Bar</span><span>Marks</span></div>${L.map((t, i) => {
      const c = s.cells[i], on = i === st.at && !st.out, can = choices(s.cells, i).length > 1;
      return `<div class="bar${on ? ' on' : ''}"><input data-k="h${i}" value="${error?.i === i ? esc(error.raw) : t}" aria-label="Bar ${i + 1} height" autocomplete="off" spellcheck="false"${error?.i === i ? ' aria-invalid="true" aria-describedby="err"' : ''}><button data-k="c${i}" ${can ? '' : 'disabled '}aria-label="${t}: ${say(c)}${can ? '. Tap to change' : ''}">${marks(c, i * 3 + 1)}${on ? '<i></i>' : ''}</button></div>`;
    }).join('')}</div>`);
    const key = (c, t) => `<button data-k="p${c}"${press(s.cells, c) ? '' : ' disabled'}>${mark(c, 1)}<span>${t}</span></button>`;
    const v = st.ready ? verdict(PARAMS, s.ev + s.sex, s.bars.map((b) => b.m), s.cells, st.at, mode === 'best' ? { type: 'mark' } : { type: 'reach', i: target }) : null;
    const asMark = (cm) => write(cm / 100, s.feet), unit = v?.type === 'mark' ? '' : ' in 100';
    const n = (x) => (v.type === 'mark' ? asMark(x) : x < 1 ? 'under 1' : x), short = !v ? st.head : v.side === 'close' ? `Too close to call: ${v.jump === v.pass ? `${n(v.jump)}${unit} either way` : `${n(v.jump)} or ${n(v.pass)}${unit}`}` : `${v.side === 'pass' ? 'Pass' : 'Jump'} at ${L[st.at]}: ${n(v[v.side])}${unit}, against ${n(v[v.side === 'pass' ? 'jump' : 'pass'])}`;
    put('dock', `<p class="short">${short} ${v ? '<a class="see-plan" href="#plan">Next miss</a>' : ''} <small>Not tested on school meets.</small></p><div class="pad" role="group" aria-label="Write the next mark">${key('o', 'Cleared')}${key('x', 'Missed')}${key('-', 'Passed')}<button data-k="undo" class="undo"${past.length ? '' : ' disabled'}>Undo</button></div>`);
    const r = sel != null && sel < L.length ? sel : L.length - 1;
    put('tools', `<p class="err" id="err" role="alert">${error ? esc(error.text) : ''}</p><p class="hint">${s.sample || s.rehearsal ? 'Sample · This is an example card. Change it to yours.' : 'Tap any marks to change them.'}</p><div class="tools"><button data-k="add"${L.length >= MOST ? ' disabled' : ''}>Add a bar</button><button data-k="remove"${L.length > 2 ? '' : ' disabled'}>Remove ${L[r]}</button><button data-k="clear"${s.cells.some(Boolean) ? '' : ' disabled'}>Clear the marks</button><button data-k="copy">${copied ? 'Link copied' : 'Copy a link to this card'}</button></div>`);

    const caveat = '<p class="caveat">Built from championship rounds. It has not been tested on school meets.</p>';
    if (!v) put('result', `<div class="answer"><h1 class="h">${st.head}</h1><p>${st.text}</p>${caveat}</div>`);
    else {
      const text = sentence(v, L[target], { mark: asMark }), gap = (a, b) => (s.feet ? `${Math.round(((b - a) / INCH) * 4) / 4} in` : `${Math.round((b - a) * 100)} cm`), B = s.bars;
      const rows = B.map((b, i) => ({ h: b.m, label: L[i], kind: i === st.at ? 'now' : i === st.at + 1 ? 'next' : '', note: i === st.at ? 'the bar now' : i === st.at + 1 ? `next, ${gap(B[st.at].m, b.m)} higher` : s.cells[i].endsWith('o') ? 'cleared' : '' }));
      if (v.type === 'mark') rows.push(...['jump', 'pass'].map((k) => ({ h: v[k] / 100, label: asMark(v[k]), kind: 'avg', note: `average best if you ${k}` })));
      const u = s.ev === 'HJ' ? (s.feet ? { m: 2 * INCH, text: '2 in', tick: INCH / 2 } : { m: 0.05, text: '5 cm' }) : s.feet ? { m: 6 * INCH, text: '6 in', tick: INCH } : { m: 0.2, text: '20 cm' };
      const calls = cutoffCalls(PARAMS, s);
      const sides = new Set(calls.map(c => c.side));
      const sensitivity = sides.has('jump') && sides.has('pass') ? 'The call reverses. Confirm the cutoff before deciding.' :
        sides.size > 1 ? 'The cutoff changes whether there is a clear call. Confirm the height first.' :
        sides.has('close') ? 'No tested cutoff gives a clear call.' :
        'The model favours ' + (sides.has('jump') ? 'jumping' : 'passing') + ' at every cutoff shown.';
      const comparison = `<section class="cutoffs"><h2>If the qualifying height moves</h2>
        <p>${sensitivity}</p><table><caption>Modelled clearances per 100 for this card</caption>
        <thead><tr><th scope="col">At least</th><th scope="col">Jump</th><th scope="col">Pass</th><th scope="col">Call</th></tr></thead>
        <tbody>${calls.map(c => `<tr><th scope="row">${L[c.goal.i]}</th><td>${c.jump || '&lt;1'}</td><td>${c.pass || '&lt;1'}</td><td>${c.side === 'close' ? 'Too close' : c.side === 'pass' ? 'Pass' : 'Jump'}</td></tr>`).join('')}</tbody></table>
        <p>If a rival finishes at ${L[st.at]}, read the ${L[st.at + 1]} row to beat that mark outright. A tie may depend on misses. These odds cover height, not final place.</p></section>`;
      let rehearsalText;
      if (st.left === 1) {
        rehearsalText = `A miss at ${L[st.at]} ends your meet. Pass and you have one try at ${L[st.at + 1]}. A clearance resets the count to three.`;
      } else {
        const after = verdict(PARAMS, s.ev + s.sex, B.map(b => b.m), press(s.cells, 'x'), st.at, mode === 'best' ? { type: 'mark' } : { type: 'reach', i: target });
        rehearsalText = `One try would remain. ${sentence(after, L[target], { mark: asMark })} ${doubt(after)}`;
      }
      put('result', `<div class="answer"><h1 class="h">${text}</h1><p>${doubt(v)} ${why(L, st.at, st.left, v.goal)}${v.first && mode === 'best' ? ' Nothing is cleared yet, so this counts getting any height at all.' : ''}</p><p class="next-miss" tabindex="-1"><b>If you miss here again</b> ${rehearsalText}</p>${comparison}${caveat}</div>
        ${v.type === 'mark' ? '' : counts(v, L[st.at], L[st.at + 1], L[target])}<div class="under">${strip(rows, u)}</div>`);
    }
    clearTimeout(timer); const words = v ? sentence(v, L[target], { mark: asMark }) : st.head;
    if (words !== said) timer = setTimeout(() => { if (said) announce(words); said = words; }, 500);
  }

  function height(i, raw) {
    const p = parseHeight(raw, s.ev); if (p.text === s.bars[i].text) { error = null; return draw(); }
    const bars = s.bars.with(i, p), solid = s.cells.findLastIndex(Boolean); let bad = p.error;
    if (!bad && bars.some((b, j) => j !== i && Math.abs(b.m - p.m) < 1e-4)) bad = `${p.text} is already on the card.`;
    if (!bad && i <= solid) { if (i && p.m <= bars[i - 1].m) bad = `${p.text} is not higher than ${bars[i - 1].text}.`; else if (bars[i + 1] && p.m >= bars[i + 1].m) bad = `${p.text} is not lower than ${bars[i + 1].text}.`; }
    if (!bad && i > solid && solid >= 0 && p.m <= bars[solid].m) bad = `${p.text} is not higher than ${bars[solid].text}.`;
    if (bad) { error = { i, raw, text: bad }; return draw(); }
    if (i > solid) bars.splice(solid + 1, 99, ...bars.slice(solid + 1).sort((a, b) => a.m - b.m)); // bars without marks fall into order
    change({ bars, feet: p.feet, goal: s.goal === s.bars[i].text ? p.text : s.goal });
  }

  // While a height is being typed the bottom bar joins the page, out of the keyboard's way. It must not move under a tap.
  const settle = () => { if (!down) root.classList.toggle('typing', !!document.activeElement?.matches('#meet-screen input[data-k^=h]')); };
  root.addEventListener('pointerdown', () => { down = true; }); root.addEventListener('focusout', () => setTimeout(settle));
  addEventListener('pointerup', () => setTimeout(() => { down = false; if (wait) { const f = wait; wait = false; f(); } settle(); }));
  addEventListener('pointercancel', () => { down = false; if (wait) { const f = wait; wait = false; f(); } settle(); });
  root.addEventListener('focusin', (e) => { setTimeout(settle); const k = e.target.dataset.k; if (/^h\d/.test(k)) { sel = +k.slice(1); e.target.select(); setTimeout(() => { if (!down) draw(); }); } });
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[data-k^=h]')) e.target.blur(); });
  root.addEventListener('change', (e) => {
    const { k } = e.target.dataset, val = e.target.value, act = () => {
      if (/^h\d/.test(k)) return height(+k.slice(1), val);
      if (k === 'target') return change({ goal: val });
      const { name } = e.target;
      if (name === 'goal') return change({ goal: val === 'best' ? 'best' : 'next' });
      if (name === 'feet') { const feet = val === 'true'; if (s.sample) { keep(); s = example(s.ev, s.sex, feet); return draw(); } return change({ feet, goal: s.goal === 'best' ? 'best' : 'next', bars: s.bars.map((b) => (b.feet === feet ? b : parseHeight(write(b.m, feet), s.ev))) }); }
      keep(); error = null;
      if (s.sample || name === 'ev') s = example(name === 'ev' ? val : s.ev, name === 'sex' ? val : s.sex, s.feet); else s = { ...s, sex: val };
      draw();
    };
    if (down) wait = act; else setTimeout(act); // a tap elsewhere must land before the page is redrawn
  });
  root.addEventListener('click', async (e) => {
    const k = e.target.closest('button')?.dataset.k; if (!k) return;
    if (k === 'undo') { s = past.pop() ?? s; error = null; copied = false; draw(); }
    else if (k[0] === 'p') { const cells = press(s.cells, k.slice(1)); if (cells) change({ cells }); }
    else if (/^c\d/.test(k)) { const i = +k.slice(1), o = choices(s.cells, i); change({ cells: s.cells.with(i, o[(o.indexOf(s.cells[i]) + 1) % o.length]) }); }
    else if (k === 'clear') change({ cells: s.cells.map(() => '') });
    else if (k === 'add') {
      const [a, b] = s.bars.slice(-2), p = parseHeight(write(b.m + (b.m - a.m), s.feet), s.ev); if (p.error) { error = { i: -1, text: p.error }; return draw(); }
      sel = null; change({ bars: [...s.bars, p], cells: [...s.cells, ''] });
    } else if (k === 'remove') {
      const i = sel != null && sel < s.bars.length ? sel : s.bars.length - 1, cells = s.cells.toSpliced(i, 1);
      if (!legal(cells)) { error = { i: -1, text: `Taking out ${s.bars[i].text} would leave three misses in a row. Change its marks first.` }; return draw(); }
      sel = null; change({ bars: s.bars.toSpliced(i, 1), cells });
    } else if (k === 'countback') {
      const nextBar = s.bars[ask(s.cells, labels()).at + 1];
      if (nextBar) change({ goal: nextBar.text });
    } else if (k === 'copy') {
      try { await navigator.clipboard.writeText(location.href.split('#')[0] + '#meet/' + encode(s)); copied = true; } catch { error = { i: -1, text: "This browser won't copy. Copy the page address instead." }; if (s.sample) save(encode(s)); }
      render();
    }
  });
  return { show(str) { const d = str && decode(str); if (d && (s.sample || encode(d) !== encode(s))) { s = d; past = []; error = null; } render(); save(s.sample ? '' : encode(s)); } };
}
