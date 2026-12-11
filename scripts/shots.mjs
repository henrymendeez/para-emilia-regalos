// Playwright captures of the catalogue screen (desktop stage and phone).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';
const base = process.argv[2] || 'http://localhost:4322/';
const out = process.argv[3] || 'shots';
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
for (const [name, vp, dpr] of [['desktop', { width: 1440, height: 940 }, 1], ['mobile', { width: 390, height: 844 }, 2]]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: dpr, hasTouch: name === 'mobile' });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.waitForTimeout(3200);
  await p.screenshot({ path: `${out}/${name}-1-home.png` });
  await p.evaluate(() => document.querySelector('[data-scroll]').scrollTo(0, 560));
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/${name}-2-catalogue.png` });
  await p.click('.chip[data-cat="dormir"]');
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/${name}-3-filter-dormir.png` });
  await p.click('.chip[data-cat="all"]');
  await p.fill('[data-search]', 'pijama');
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/${name}-4-search.png` });
  await p.fill('[data-search]', '');
  await p.evaluate(() => { const s = document.querySelector('[data-scroll]'); s.scrollTo(0, s.scrollHeight); });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/${name}-5-shelf.png` });
  console.log(name, errors.length ? errors : 'no errors');
  await p.close();
}
await b.close();
