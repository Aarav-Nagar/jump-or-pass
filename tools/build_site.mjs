// Writes docs/data.js from the fitted model, the parsed cards and the summary counts.
import { readFileSync, writeFileSync } from 'fs';
const M = JSON.parse(readFileSync('data/model.json')), R = JSON.parse(readFileSync('data/rounds.json')), F = JSON.parse(readFileSync('data/findings.json'));
const PICK = [ // title, athlete, bar, tries missed there, short name, what happened next, what is at stake
  ["2025 World Athletics Championships – Women's high jump", 'Yaroslava Mahuchikh', 2.00, 1, 'Mahuchikh', 'Mahuchikh missed both tries at 2.02 and shared bronze. Maria Żodzik stayed at 2.00, cleared it on the last try and took silver.', 'Nicola Olyslagers has cleared 2.00 at the first try, so you need 2.02 to win gold.'],
  ["2024 World Athletics Indoor Championships – Men's high jump", 'Hamish Kerr', 2.34, 1, 'Kerr', 'Kerr missed the first try at 2.36 and cleared the second. The earlier 2.31 was already enough to win.', 'Your 2.31 already leads.'],
  ["Athletics at the 2020 Summer Olympics – Women's pole vault", 'Katie Nageotte', 4.50, 2, 'Nageotte', 'Nageotte cleared 4.50 on the last try, then went on to 4.90 and won the Olympic title.', 'This is your first bar. Miss again and you leave with no height at all.'],
  ["2024 European Athletics Championships – Men's high jump", 'Gianmarco Tamberi', 2.33, 2, 'Tamberi', 'Tamberi had one try at 2.34 and cleared it, then cleared 2.37 at the first try and won.', 'You already lead. Miss again and you are finished at 2.31.'],
  ["2025 World Athletics Championships – Men's pole vault", 'Emmanouil Karalis', 6.15, 1, 'Karalis', 'Karalis had one try at 6.20 and missed it. Karalis finished second to Armand Duplantis, who set a world record of 6.30.', 'Armand Duplantis has cleared 6.15. Clearing it now would leave you second. 6.20 could put you first.'],
  ["Athletics at the 2020 Summer Olympics – Women's high jump", 'Mariya Lasitskene', 1.96, 2, 'Lasitskene', 'Lasitskene cleared 1.96 on the last try, then cleared four more bars up to 2.04 and won the Olympic title.', 'Miss again and you are out, with a best of 1.93.'],
  ["2026 European Athletics Championships – Men's pole vault", 'Armand Duplantis', 6.00, 1, 'Duplantis', 'Duplantis cleared 6.00 on the second try and won with 6.15.', 'Your best so far is 5.85, and you have not yet cleared 6 metres today.'],
  ["2025 World Athletics Championships – Women's pole vault", 'Katie Moon', 4.85, 1, 'Moon', 'Moon missed the first try at 4.90 and cleared it with the last one, to win.', 'Sandi Morris cleared 4.85 at the first try and leads. Clearing it now would leave you second. 4.90 could put you first.'],
];
const SEEN = { Mahuchikh: 'Nicola Olyslagers', Karalis: 'Armand Duplantis', Moon: 'Sandi Morris' }; // rivals who had already cleared this bar, from the page's account
const LEFT = { "2024 European Athletics Championships – Men's high jump": 'Mateusz Przybylko is left off, because the marks on the source page could not be read.' };
const rank = (h, c) => { let b = 0, k = 0, t = 0, run = 0; h.forEach((v, i) => { const n = (c[i].match(/x/g) || []).length; if (c[i].endsWith('o')) { b = v; k = n; t += run + n; run = 0; } else run += n; }); return [-b, k, t]; };
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const MOMENTS = PICK.map(([title, athlete, h, m, short, note, stake]) => {
  const r = R.find((q) => q.title === title && q.round === 'F'), at = r?.heights.indexOf(h), me = r?.rows.find((x) => x.name === athlete);
  if (!me || at < 0) throw Error(title);
  const cells = me.cells.map((c) => c || ''); if (!cells[at].startsWith('x'.repeat(m))) throw Error(title + cells);
  const before = cells.map((c, i) => (i < at ? c : i === at ? 'x'.repeat(m) : '')), all = r.rows.map((x) => rank(r.heights, x.cells.map((c) => c || '')));
  const [meet, ev] = title.replace('Athletics at the ', '').split(' – ');
  return { id: `${short}-${r.year}`.toLowerCase(), meet, eventName: ev, event: r.ev, sex: r.sex, key: r.ev + r.sex, athlete, short, heights: r.heights, at, before, after: cells, did: cells[at] === 'x'.repeat(m) + '-' ? 'pass' : 'jump', note, stake, ...(SEEN[short] ? { seen: [SEEN[short]] } : {}), ...(LEFT[title] ? { left: LEFT[title] } : {}),
    field: r.rows.map((x, i) => ({ name: x.name, cells: x.cells.map((c) => c || ''), place: 1 + all.filter((o) => cmp(o, all[i]) < 0).length })).sort((a, b) => a.place - b.place), source: `https://en.wikipedia.org/w/index.php?oldid=${r.rev}` };
});
const PARAMS = Object.fromEntries(Object.entries(M).map(([k, v]) => [k, v.params])); PARAMS.cal = JSON.parse(readFileSync('data/adjust.json')).cal;
writeFileSync('docs/data.js', `// Made by tools/build_site.mjs. Results from Wikipedia contributors, CC BY-SA 4.0.\nexport const PARAMS = ${JSON.stringify(PARAMS)};\nexport const MOMENTS = ${JSON.stringify(MOMENTS)};\nexport const FINDINGS = ${JSON.stringify(F.findings)};\nexport const PIT = ${JSON.stringify(F.pit)};\nexport const FACTS = ${JSON.stringify(F.facts)};\n`);
for (const m of MOMENTS) console.log(m.id, m.did, m.heights[m.at], m.before[m.at], m.after.join(','), m.field.slice(0, 4).map((f) => f.place + f.name).join('; '));
