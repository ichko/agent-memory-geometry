import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const url = 'file://' + new URL('./index.html', import.meta.url).pathname;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 420 }, deviceScaleFactor: 4 });
await p.goto(url); await p.waitForTimeout(300);
await p.screenshot({ path: 'card-preview.png', fullPage: true });
await p.pdf({ path: 'card-91x61mm-bleed.pdf', width: '91mm', height: '61mm', printBackground: true });
await b.close(); console.log('ok');
