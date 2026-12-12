// Renders index.html to a print-ready PDF (610 x 850 mm) and a PNG preview.
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = req('playwright')); } catch { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'outputs', 'poster');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2306, height: 3213 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.join(out, 'index.html'));
await page.evaluate(() => document.fonts.ready);
const over = await page.evaluate(() => {
  const m = document.querySelector('main'), f = document.querySelector('footer');
  const last = [...m.children].reduce((a, c) => Math.max(a, c.getBoundingClientRect().bottom), 0);
  return { contentBottom: Math.round(last), footerTop: Math.round(f.getBoundingClientRect().top), posterH: Math.round(document.querySelector('.poster').getBoundingClientRect().height) };
});
console.log(over);
await page.screenshot({ path: path.join(out, 'poster-preview.png'), fullPage: true });
await page.pdf({ path: path.join(out, 'poster-61x85cm.pdf'), width: '610mm', height: '850mm', printBackground: true, preferCSSPageSize: true });
await browser.close();
