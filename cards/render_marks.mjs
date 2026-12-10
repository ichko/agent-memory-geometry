import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('file://' + new URL('./print-marks.html', import.meta.url).pathname); await p.waitForTimeout(300);
await p.emulateMedia({ media: 'print' });
await p.pdf({ path: 'card-85x55-cropmarks.pdf', width: '107mm', height: '77mm', printBackground: true });
await b.close(); console.log('ok');
