(() => {
  const $ = id => document.getElementById(id), M = window.MOMENTS;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), h = v => v.toFixed(2);
  const num = ['No', 'One', 'Two', 'Three'], times = ['', 'once', 'twice'];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let n = 0, busy = false, picked = null;

  const row = (a, b) => a.padEnd(12 - b.length) + b;
  function board(rows, still) {
    Board.show(rows, still);
    $('boardtext').textContent = 'The board reads: ' + rows.map(r => r.trim().replace(/ +/g, ' ')).join(', ') + '.';
  }
  function fit() {
    const dpr = devicePixelRatio || 1, wide = innerWidth >= 1100;
    const room = wide ? Math.min(innerWidth * .58 / 128, (innerHeight - 400) / 56) : Math.min((innerWidth - 6) / 128, Math.max(2.9, (innerHeight - 560) / 56));
    const d = Math.max(2, Math.floor(Math.min(room, 9) * dpr + .02) / dpr);
    document.documentElement.style.setProperty('--d', d + 'px');
    Board.size(d);
    // phone: the story fills whatever the board leaves, so the keys never move
    document.documentElement.style.setProperty('--obj', document.querySelector('.object').offsetHeight + 'px');
  }
  function card(m, cells, upto) {
    $('hs').innerHTML = m.heights.slice(0, upto).map((v, i) => `<th scope="col"${i === m.at ? ' class="now"' : ''}>${h(v)}</th>`).join('');
    const say = c => [...c].map(k => ({ o: 'cleared', x: 'missed', '-': 'passed', r: 'retired' })[k]).join(', ') || 'not reached';
    $('ms').innerHTML = cells.slice(0, upto).map((c, i) => `<td${i === m.at ? ' class="now"' : ''}><span aria-hidden="true">${c.replace(/-/g, '–')}</span><span class="sr">${say(c)}</span></td>`).join('');
    $('cap').textContent = 'o cleared, x missed, – passed' + (cells.includes('r') ? ', r retired' : '');
  }
  const flaps = p => {
    let s = ''; for (let i = 0; i < 100; i++) s += `<rect x="${i % 50 * 8}" y="${(i / 50 | 0) * 8}" width="7" height="7"${(i % 50) * 2 + (i / 50 | 0) < Math.round(p * 100) ? ' class="lit"' : ''}/>`;
    return `<svg viewBox="-3 -3 405 21" aria-hidden="true"><rect class="plate" x="-3" y="-3" width="405" height="21"/>${s}</svg>`;
  };

  function ask(still) {
    const m = M[n], miss = m.before[m.at].length, left = 3 - miss, a = h(m.heights[m.at]), b = h(m.heights[m.at + 1]);
    picked = null;
    $('event').textContent = m.event === 'HJ' ? 'High jump' : 'Pole vault';
    $('count').textContent = `${n + 1} of ${M.length}`;
    board([m.last.toUpperCase(), row(`${left} LEFT`, a), row('NEXT', b)], still);
    $('head').textContent = left === 1 ? `One jump left. Take it at ${a}, or carry it to ${b}?` : `${num[left]} jumps left. Use one at ${a}, or carry both to ${b}?`;
    $('lead').textContent = `You are ${m.name} ${m.where}. You have missed ${a} ${times[miss]}. Three misses in a row and you are out.`;
    $('chance').hidden = $('why').hidden = true;
    card(m, m.before, m.at + 2);
    $('jump').firstChild.textContent = `Jump ${a}`; $('pass').firstChild.textContent = `Pass to ${b}`;
    for (const k of ['jump', 'pass']) { $(k).disabled = false; $(k).removeAttribute('aria-pressed'); }
    $('next').disabled = true;
    $('live').textContent = '';
    document.body.dataset.state = 'ask';
  }

  async function choose(what) {
    if (busy || picked) return;
    busy = true; picked = what;
    const m = M[n], a = h(m.heights[m.at]), b = h(m.heights[m.at + 1]), last = m.after[m.at + 1];
    $(what).setAttribute('aria-pressed', 'true');
    if (!calm.matches) { board(['YOU', row(what.toUpperCase(), a), ''], false); await wait(1500); }
    board([m.last.toUpperCase(), row('PASSED', a), row(last.includes('o') ? 'CLEARED' : 'MISSED', b)], calm.matches);
    const left = 3 - m.before[m.at].length, cm = Math.round((m.heights[m.at + 1] - m.heights[m.at]) * 100);
    $('head').textContent = `${m.last} ${m.did}.`;
    $('lead').textContent = `${what === 'pass' ? 'You made the same call.' : 'You chose to jump.'} ${m.then}`;
    const line = (t, p) => `<p><span>${t}</span><strong>${(p * 100).toFixed(1)}%</strong></p>${flaps(p)}`;
    $('chance').innerHTML = `<h2>Chance of clearing ${b} or higher</h2>${line(`Jump at ${a}`, m.jump)}${line(`Pass to ${b}`, m.pass)}<p class="src">Based on 56,713 real attempts. 100 flaps each.</p>`;
    $('why').textContent = `Jump and you need two bars: ${a}, then ${b} with three new attempts. Pass and you need one, ${cm} cm higher, with ${left === 1 ? 'a single attempt' : 'two attempts'}.`;
    $('chance').hidden = $('why').hidden = false;
    card(m, m.after, m.heights.length);
    $('jump').disabled = $('pass').disabled = true; $('next').disabled = false;
    document.body.dataset.state = 'told';
    $('live').textContent = `${$('head').textContent} ${$('lead').textContent}`;
    $('next').focus({ preventScroll: true });
    if (!calm.matches) await wait(700);
    busy = false;
  }

  async function next() {
    if (busy || !picked) return;
    busy = true;
    const head = document.querySelector('.head');
    scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
    if (!calm.matches) await head.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }], { duration: 320, easing: 'cubic-bezier(.5,0,.9,.6)' }).finished;
    n = (n + 1) % M.length; ask(true);
    $('head').focus({ preventScroll: true });
    if (!calm.matches) await head.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0)' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }).finished;
    busy = false;
  }

  $('jump').onclick = () => choose('jump'); $('pass').onclick = () => choose('pass'); $('next').onclick = next;
  addEventListener('resize', fit);
  fit(); ask(true);
})();
