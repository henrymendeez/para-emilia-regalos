// Records a short phone-size walkthrough of the catalogue screen.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || 'shots/vid';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, recordVideo: { dir: out, size: { width: 390, height: 844 } } });
const p = await ctx.newPage();
await p.goto('http://localhost:4322/', { waitUntil: 'networkidle' });
await p.waitForTimeout(4200);
for (let i = 0; i < 12; i++) { await p.evaluate(() => document.querySelector('[data-scroll]').scrollBy({ top: 55 })); await p.waitForTimeout(60); }
await p.waitForTimeout(700);
await p.click('.chip[data-cat="dormir"]'); await p.waitForTimeout(1300);
await p.click('.chip[data-cat="comer"]'); await p.waitForTimeout(1300);
await p.click('.chip[data-cat="all"]'); await p.waitForTimeout(600);
await p.click('[data-search]'); await p.keyboard.type('pijama', { delay: 110 }); await p.waitForTimeout(1300);
await p.click('.card:not([hidden]) [data-reserve]'); await p.waitForTimeout(2400);
await ctx.close(); await b.close();
