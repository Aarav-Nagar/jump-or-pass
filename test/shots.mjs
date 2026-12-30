// Loads every screen and moment at two sizes, checks for errors and overflow, and saves screenshots. Needs Playwright.
import { createRequire } from 'module'; import http from 'http'; import { readFileSync, mkdirSync } from 'fs'; import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.PW || 'C:/IT/02_Projects/Hackathons/year-two/package.json')('playwright');
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', ttf: 'font/ttf' }, live = process.argv[2];
const s = http.createServer((q, r) => { const p = q.url.split('?')[0]; try { const b = readFileSync('docs' + (p === '/' ? '/index.html' : p)); r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'text/html' }); r.end(b); } catch { r.writeHead(404); r.end(); } }).listen(8792);
const destination = process.env.JUMP_SHOTS || 'design/final';
const base = live || 'http://localhost:8792/', b = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1255/chrome-win64/chrome.exe' }); mkdirSync(destination, { recursive: true });
for (const [n, w, h, k] of [['desktop', 1366, 768, 1], ['phone', 390, 844, 2]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: k }), bad = []; p.on('console', (m) => m.type() === 'error' && bad.push(m.text())); p.on('pageerror', (e) => bad.push(String(e)));
  const wide = async (at) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow ' + n + at), shot = (f, x = '') => p.screenshot({ path: `${destination}/${f}-${n}${x}.png` });
  await p.goto(base); await p.waitForSelector('button:has-text("Pass")'); await p.waitForTimeout(400); await shot('play');
  for (let i = 0; i < 8; i++) { await p.locator('button:visible', { hasText: i % 2 ? 'Jump' : 'Pass' }).first().click(); await p.waitForTimeout(i ? 550 : 2600); await wide(' moment ' + i); if (!i) await shot('play', '-after'); console.log(n, i + 1, await p.locator('#play-screen h1').innerText()); if (i < 7) await p.locator('button:visible', { hasText: 'Next' }).first().click().then(() => p.waitForTimeout(550)); }
  for (const x of ['meet', 'findings']) { await p.goto(base + '#' + x); await p.waitForTimeout(500); await wide(x); await shot(x); if (x === 'findings') await p.screenshot({ path: `${destination}/findings-${n}-full.png`, fullPage: true }); }
  assert.deepEqual(bad, []); await p.close();
}
await b.close(); s.close(); console.log('ok');
