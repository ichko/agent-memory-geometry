// Field Life business card: 85 x 55 mm trim + 3 mm bleed. Writes index.html.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const here = path.dirname(new URL(import.meta.url).pathname);
const poster = path.join(here, '..', 'poster');
const require = createRequire(path.join(poster, 'package.json'));
const QRCode = require('qrcode');
const { tex2svg } = await import('./tex.mjs');
const quoteSvg = tex2svg(String.raw`\text{May }{-}\dfrac{\partial\mathcal{L}}{\partial\theta}\text{ lead you in the right direction.}`);
const b64 = f => fs.readFileSync(path.join(here, f)).toString('base64');
const font = (pkg, file, family, weight) =>
  `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(poster, 'node_modules', '@fontsource', pkg, 'files', file)).toString('base64')}) format("woff2");}`;
const fonts = [
  font('bricolage-grotesque', 'bricolage-grotesque-latin-700-normal.woff2', 'Bricolage', 700),
  font('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff2', 'Plex Sans', 400),
  font('stix-two-text', 'stix-two-text-latin-400-italic.woff2', 'STIX', 400).replace('font-weight:400;', 'font-weight:400;font-style:italic;'),
  font('stix-two-text', 'stix-two-text-latin-400-normal.woff2', 'STIXR', 400),
  font('stix-two-text', 'stix-two-text-latin-700-normal.woff2', 'STIXB', 700),
  `@font-face{font-family:"STIXMath";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(poster, 'node_modules/@fontsource/stix-two-math/files/stix-two-math-latin-400-normal.woff2')).toString('base64')}) format("woff2");}`,
  font('ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2', 'Plex Mono', 400),
].join('\n');
const li = require('@iconify-json/logos/icons.json').icons['linkedin-icon'];
const liSvg = `<svg class="li" viewBox="0 0 256 256"><g fill="#A78BFA">${li.body.replace(/fill="[^"]*"/g, '')}</g></svg>`;
const qr = QRCode.create([{ data: 'HTTPS://IZHV.EU', mode: 'alphanumeric' }], { errorCorrectionLevel: 'M' });
const n = qr.modules.size;
const F = [[0, 0], [n - 7, 0], [0, n - 7]];
const inFinder = (x, y) => F.some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
let cellsQ = '';
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
  if (qr.modules.get(x, y) && !inFinder(x, y)) cellsQ += `M${x + .09} ${y + .09}h.82v.82h-.82z`;
const finder = ([x, y]) => `<path d="M${x + .09} ${y + .09}h6.82v6.82h-6.82zM${x + 1} ${y + 1}v5h5v-5z" fill="#EEF3F5" fill-rule="evenodd"/><rect x="${x + 2.09}" y="${y + 2.09}" width="2.82" height="2.82" fill="#A78BFA"/>`;
const qrSvg = `<svg class="qr" viewBox="0 0 ${n} ${n}"><path d="${cellsQ}" fill="#EEF3F5"/>${F.map(finder).join('')}</svg>`;

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Iliya Zhechev · card</title>
<style>
${fonts}
:root { --bg:#030409; --fg:#EEF3F5; --mut:#8FA0A6; --acc:#A78BFA; --mono:"Plex Mono",monospace; }
@page { size: 91mm 61mm; margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #15181c; color: var(--fg); font-family: "Plex Sans", sans-serif; }
.sheet { display: flex; flex-wrap: wrap; gap: 12mm; justify-content: center; padding: 14mm 8mm; }
.face { width: 91mm; height: 61mm; position: relative; overflow: hidden; background: var(--bg); box-shadow: 0 2mm 8mm rgba(0,0,0,.5); }
.label { text-align: center; font: 400 3mm var(--mono); color: #6b7a80; margin-top: 3mm; }
/* front */
.strip { position: absolute; right: 0; top: 0; bottom: 0; width: 22mm; background: url(data:image/png;base64,${b64('hd/card-front-strip.png')}) center/cover; }
.front .txt { position: absolute; left: 9mm; top: 7mm; width: 58mm; }
.kicker { line-height: 1.5; }
.kicker { font: 400 1.9mm var(--mono); color: var(--acc); letter-spacing: .15mm; }
.k2 { color: var(--mut); margin-top: .6mm; }
h1 { font: 700 7mm/1 "STIXB", serif; letter-spacing: 0; margin-top: 2.2mm; }
.what { font: 400 2.75mm/1.4 "STIXR", serif; color: var(--fg); margin-top: 3mm; }
.what span { color: var(--mut); }
.ind { font: 400 1.75mm/1.4 var(--mono); color: var(--mut); margin-top: 1.6mm; white-space: nowrap; }
.fig { position: absolute; right: 7mm; top: 44.5mm; font: 400 1.6mm var(--mono); color: var(--mut); text-align: right; }
.glider { position: absolute; }
.ga { left: 62mm; top: 38mm; width: 8.5mm; transform: rotate(-18deg); }
.gb { left: 51mm; top: 41.5mm; width: 3.2mm; transform: rotate(-18deg); }
.contact { position: absolute; left: 9mm; bottom: 8mm; font: 400 2.15mm/1.75 var(--mono); }
.contact .li { width: 2.3mm; height: 2.3mm; vertical-align: -.35mm; margin-right: .8mm; }
/* back */
.back { background: url(data:image/png;base64,${b64('hd/card-back.png')}) center/cover; }
.tag { position: absolute; left: 6mm; bottom: 6mm; background: var(--bg); padding: 1.8mm 2.4mm; }
.tag b { display: block; font: 700 3.6mm/1 "Bricolage"; }
.tag i { display: block; font: 400 1.7mm/1.4 var(--mono); font-style: normal; color: var(--mut); margin-top: 1mm; }
.quote { position: absolute; left: 6mm; bottom: 6mm; background: var(--bg); padding: 2.2mm 3.2mm; font: 400 2.4mm/1 "STIXR", serif; white-space: nowrap; display: flex; align-items: center; gap: .6mm; }
.quote .m { font: 400 2.7mm "STIXMath", serif; color: var(--acc); }
.quote .m { display: inline-flex; align-items: center; gap: .7mm; }

.quote .frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; margin: 0 .3mm; line-height: 1.1; }
.quote .frac span:first-child { border-bottom: .15mm solid var(--acc); padding: 0 .4mm; }
.quote { position: absolute; left: 7.5mm; bottom: 7.5mm; background: var(--bg); padding: 1.6mm 2.4mm; color: var(--fg); display: flex; }
.quote svg { height: 4mm; width: auto; display: block; }
.qrbox { position: absolute; right: 7.5mm; bottom: 7.5mm; background: var(--bg); padding: 2mm; text-align: center; }
.qr { width: 13mm; height: 13mm; display: block; }
.qrbox span { display: block; font: 400 1.7mm var(--mono); margin-top: 1.2mm; color: var(--acc); }
@media print { body { background: none; } .sheet { display: block; padding: 0; } .face { box-shadow: none; break-after: page; } .label { display: none; } }
</style></head><body><div class="sheet">
<div><section class="face front">
  <div class="strip"></div>
  <div class="txt">
    <p class="kicker">Senior Research Engineer · PhD Candidate</p>
    <h1>Iliya<br>Zhechev</h1>
    <p class="what">Gradient descending on simulations.<br><span>Differentiable self-organization · artificial life</span></p>
    <p class="ind">Machine learning, from research to production</p>
  </div>
  <div class="contact">iliya.zhechev@gmail.com<br>izhv.eu &nbsp;&nbsp;${liSvg}/iliya-zhechev</div>
</section><div class="label">front</div></div>
<div><section class="face back">
  <div class="quote">${quoteSvg}</div>
  <div class="qrbox">${qrSvg}<span>izhv.eu</span></div>
</section><div class="label">back</div></div>
</div></body></html>`;
fs.writeFileSync(path.join(here, 'index.html'), html);
// Print version with crop marks: 85x55 trim, 3 mm bleed, marks in an 8 mm margin.
const M = 8, B = 3, TW = 85, TH = 55, PW = TW + 2 * (B + M), PH = TH + 2 * (B + M);
const xs = [M + B, M + B + TW], ys = [M + B, M + B + TH];
const L = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
let mk = '';
for (const x of xs) mk += L(x, 0, x, M - 1) + L(x, PH - M + 1, x, PH);
for (const y of ys) mk += L(0, y, M - 1, y) + L(PW - M + 1, y, PW, y);
const marks = `<svg class="marks" viewBox="0 0 ${PW} ${PH}"><g stroke="#000" stroke-width=".25">${mk}</g></svg>`;
const printHtml = html
  .replace('@page { size: 91mm 61mm; margin: 0; }', `@page { size: ${PW}mm ${PH}mm; margin: 0; }
.pg { position: relative; width: ${PW}mm; height: ${PH}mm; background: #fff; break-after: page; }
.pg .face { position: absolute; left: ${M}mm; top: ${M}mm; box-shadow: none; }
.marks { position: absolute; inset: 0; width: 100%; height: 100%; }`)
  .replaceAll('<div><section class="face', `<div class="pg">${marks}<section class="face`);
fs.writeFileSync(path.join(here, 'print-marks.html'), printHtml);
console.log('wrote index.html', Math.round(html.length / 1024), 'KB');
