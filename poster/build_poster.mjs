// Builds the PALM @ NeurIPS 2026 poster (61 cm x 85 cm, portrait) as one self-contained HTML file.
// Numbers come from outputs/reproduction/*.csv (memory-geometry-reproduce) and the published paper tables.
// The hero cloud uses only site/preview-data.mjs coordinates: no source text, no vectors.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const out = path.join(repo, 'outputs', 'poster');
fs.mkdirSync(out, { recursive: true });
const { PREVIEW } = await import(path.join(repo, 'site', 'preview-data.mjs'));

const csv = (name) => {
  const [head, ...rows] = fs.readFileSync(path.join(repo, 'outputs', 'reproduction', name), 'utf8').trim().split('\n');
  const keys = head.split(',');
  return rows.map((r) => Object.fromEntries(r.split(',').map((v, i) => [keys[i], v])));
};
const perType = csv('per_type.csv');
const pooled = Object.fromEntries(csv('pooled.csv').map((r) => [r.model, +r.auroc]));
const selection = csv('selection_longmemeval.csv');
const f3 = (x) => (+x).toFixed(3);

// ---------- palette (site/landing.css tokens) ----------
const C = { paper: '#faf8f5', ink: '#1b1715', red: '#b51e2b', muted: '#69615b', rule: '#d8d1c9', tint: '#f0ebe4', grey: '#9a9089', turn: '#1f77b4', memory: '#ff7f0e' };

// ---------- fonts ----------
const fontDir = path.join(here, 'node_modules', '@fontsource', 'stix-two-text', 'files');
const face = (weight, style) => {
  const b64 = fs.readFileSync(path.join(fontDir, `stix-two-text-latin-${weight}-${style}.woff2`)).toString('base64');
  return `@font-face{font-family:"STIX Two Text";font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${b64}) format("woff2");}`;
};
const fonts = [[400, 'normal'], [400, 'italic'], [600, 'normal'], [700, 'normal'], [700, 'italic']].map(([w, s]) => face(w, s)).join('\n');

// ---------- hero: orthographic view of the real 3D UMAP sample ----------
function hero() {
  const P = PREVIEW.layouts.umap3d.coordinates;
  const yaw = 0.62, tilt = 0.32;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
  const mean = [0, 1, 2].map((k) => P.reduce((a, p) => a + p[k], 0) / P.length);
  const proj = P.map((p) => {
    const x = p[0] - mean[0], y = p[1] - mean[1], z = p[2] - mean[2];
    const x1 = cy * x + sy * z, z1 = -sy * x + cy * z;
    return [x1, ct * y - st * z1, st * y + ct * z1];
  });
  const xs = proj.map((p) => p[0]), ys = proj.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const W = 1000, H = Math.round((1000 * (maxY - minY)) / (maxX - minX));
  const X = (p) => (((p[0] - minX) / (maxX - minX)) * W).toFixed(1);
  const Y = (p) => (H - ((p[1] - minY) / (maxY - minY)) * H).toFixed(1);
  const paths = PREVIEW.backgroundPaths.map((i) => PREVIEW.paths[i]).map((ids) => `<polyline points="${ids.map((i) => `${X(proj[i])},${Y(proj[i])}`).join(' ')}"/>`).join('');
  const turns = PREVIEW.turns.map((i) => `<circle cx="${X(proj[i])}" cy="${Y(proj[i])}" r="1.5"/>`).join('');
  const mems = PREVIEW.memories.map((i) => `<circle cx="${X(proj[i])}" cy="${Y(proj[i])}" r="3.4"/>`).join('');
  return `<svg class="cloud" viewBox="-12 -12 ${W + 24} ${H + 24}" aria-hidden="true">
  <g fill="none" stroke="#231f1c" stroke-opacity=".3" stroke-width=".7">${paths}</g>
  <g fill="${C.turn}" fill-opacity=".62">${turns}</g>
  <g fill="${C.memory}" stroke="${C.paper}" stroke-width=".7">${mems}</g></svg>`;
}

// ---------- chart helpers (units: mm-ish viewBox, text sizes in viewBox units) ----------
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${((o.size ?? 6) * 1.15).toFixed(2)}" text-anchor="${o.anchor ?? 'start'}" fill="${o.fill ?? C.ink}" font-weight="${o.weight ?? 400}" ${o.italic ? 'font-style="italic"' : ''} ${o.mono ? 'class="mono"' : ''}>${s}</text>`;

// Chart A: pooled AUROC ladder (lollipops from chance)
function pooledChart() {
  const rows = [
    ['System identity only', pooled.system_identity, 'grey'],
    ['Nearest-memory similarity', 0.603, 'grey'],
    ['Geometry, 25 features', pooled.geometry, 'ink'],
    ['Question difficulty', pooled.difficulty, 'grey'],
    ['Difficulty + identity', pooled['difficulty+identity'], 'grey'],
    ['Difficulty + identity + geometry', pooled['difficulty+identity+geometry'], 'red'],
  ];
  const W = 268, L = 106, R = 240, top = 10, rh = 17, H = top + rows.length * rh + 16;
  const x = (v) => L + ((v - 0.5) / 0.2) * (R - L);
  let g = '';
  for (const t of [0.5, 0.55, 0.6, 0.65, 0.7]) {
    g += `<line x1="${x(t)}" x2="${x(t)}" y1="${top - 3}" y2="${H - 14}" stroke="${t === 0.5 ? C.ink : C.rule}" stroke-width="${t === 0.5 ? 0.5 : 0.3}"/>` + T(x(t), H - 7, t.toFixed(2), { size: 5.2, anchor: 'middle', fill: C.muted });
  }
  g += T(x(0.5), H - 0.8, 'chance', { size: 4.6, anchor: 'middle', fill: C.muted, italic: true });
  rows.forEach(([name, v, tone], i) => {
    const y = top + i * rh + rh / 2;
    const col = tone === 'red' ? C.red : tone === 'ink' ? C.ink : C.grey;
    const strong = tone !== 'grey';
    g += T(L - 5, y + 2, name, { size: 5.6, anchor: 'end', weight: strong ? 700 : 400 });
    g += `<line x1="${x(0.5)}" x2="${x(v)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="${strong ? 1.6 : 1.1}"/><circle cx="${x(v)}" cy="${y}" r="${strong ? 3.4 : 2.8}" fill="${col}"/>`;
    g += T(x(v) + 5.5, y + 2, f3(v), { size: 5.8, weight: strong ? 700 : 400, fill: tone === 'red' ? C.red : C.ink });
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pooled AUROC for six predictors. Geometry 0.640, difficulty 0.655, difficulty plus identity 0.679, adding geometry 0.681.">${g}</svg>`;
}

// Chart B: per-type forest plot, geometry vs system identity only
function typeChart() {
  const order = ['single-session-assistant', 'temporal-reasoning', 'single-session-user', 'single-session-preference', 'multi-session', 'knowledge-update'];
  const get = (t, m) => perType.find((r) => r.question_type === t && r.model === m);
  const W = 268, L = 78, R = 222, top = 9, rh = 27, H = top + order.length * rh + 16;
  const x = (v) => L + ((v - 0.4) / 0.5) * (R - L);
  let g = '';
  for (const t of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
    g += `<line x1="${x(t)}" x2="${x(t)}" y1="${top - 2}" y2="${H - 14}" stroke="${t === 0.5 ? C.ink : C.rule}" stroke-width="${t === 0.5 ? 0.5 : 0.3}"/>` + T(x(t), H - 7, t.toFixed(1), { size: 5.2, anchor: 'middle', fill: C.muted });
  }
  g += T(x(0.5), H - 0.8, 'chance', { size: 4.6, anchor: 'middle', fill: C.muted, italic: true });
  g += T(R + 8, top - 1.5, 'geom.', { size: 4.6, fill: C.muted }) + T(R + 27, top - 1.5, 'identity', { size: 4.6, fill: C.muted });
  order.forEach((t, i) => {
    const y = top + i * rh + rh / 2 + 1;
    const a = get(t, 'geometry'), b = get(t, 'system_identity');
    if (i === 0) g += `<rect x="0" y="${y - rh / 2}" width="${W}" height="${rh}" fill="${C.tint}"/>`;
    const [l1, l2] = t.split(/-(?=[^-]+$)/);
    g += T(L - 5, y - 1.2, l1, { size: 5.4, anchor: 'end', weight: i === 0 ? 700 : 400 }) + T(L - 5, y + 6, l2, { size: 5.4, anchor: 'end', weight: i === 0 ? 700 : 400 });
    const ya = y - 4, yb = y + 4.4;
    g += `<line x1="${x(a.ci_lo)}" x2="${x(a.ci_hi)}" y1="${ya}" y2="${ya}" stroke="${C.ink}" stroke-width="1"/><circle cx="${x(a.auroc)}" cy="${ya}" r="3.1" fill="${C.ink}"/>`;
    const bx = x(b.auroc);
    g += `<line x1="${x(b.ci_lo)}" x2="${x(b.ci_hi)}" y1="${yb}" y2="${yb}" stroke="${C.red}" stroke-width="1"/><path d="M${bx - 3},${yb} L${bx},${yb - 3} L${bx + 3},${yb} L${bx},${yb + 3}Z" fill="${C.paper}" stroke="${C.red}" stroke-width="1.1"/>`;
    g += T(R + 8, y + 2, f3(a.auroc), { size: 5.6, weight: 700 }) + T(R + 27, y + 2, f3(b.auroc), { size: 5.6, fill: C.red, weight: 700 });
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="AUROC by question type for geometry and for system identity alone, with 95 percent intervals.">${g}</svg>`;
}

// Chart C: context selection accuracy, zero-based bars, two answer models
function selectionChart() {
  const pick = (model, cond) => +selection.find((r) => r.answer_model === model && r.k === '15' && r.condition === cond).accuracy;
  const rows = [['Farthest 15', 'farthest_k'], ['Random 15', 'random_k'], ['Closest 15 (cosine)', 'closest_k'], ['Native retriever, 15', 'native_k']];
  const W = 268, L = 74, R = 240, top = 4, rh = 27, H = top + rows.length * rh + 12;
  const x = (v) => L + v * (R - L);
  let g = '';
  for (const t of [0, 0.25, 0.5, 0.75, 1]) g += `<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${H - 11}" stroke="${t === 0 ? C.ink : C.rule}" stroke-width="${t === 0 ? 0.5 : 0.3}"/>` + T(x(t), H - 4.5, t === 0 ? '0' : t.toFixed(2), { size: 5.2, anchor: 'middle', fill: C.muted });
  rows.forEach(([name, cond], i) => {
    const y = top + i * rh + 2.5;
    const a = pick('gpt-4o-mini', cond), b = pick('gpt-4o', cond);
    g += T(L - 5, y + 10.2, name, { size: 5.6, anchor: 'end' });
    g += `<rect x="${x(0)}" y="${y}" width="${x(a) - x(0)}" height="7.6" fill="${C.ink}"/><rect x="${x(0)}" y="${y + 8.6}" width="${x(b) - x(0)}" height="7.6" fill="${C.red}"/>`;
    g += T(x(a) + 2.5, y + 5.8, f3(a), { size: 5.6 }) + T(x(b) + 2.5, y + 14.4, f3(b), { size: 5.6, fill: C.red, weight: 700 });
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Answer accuracy when the model sees the farthest, random, closest, or natively retrieved 15 memories.">${g}</svg>`;
}

// ---------- QR codes ----------
const qr = async (url) => (await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1b1715', light: '#ffffff' } })).replace('<svg ', '<svg class="qr" ');
const redisPath = fs.readFileSync(path.join(here, 'redis-wordmark.path'), 'utf8').trim();
const redisMark = `<svg class="redis-mark" viewBox="-0.5 -0.5 86 27.6" role="img" aria-label="Redis"><path fill="#FF4438" d="${redisPath}"/></svg>`;
const neuripsLogo = `<img class="neurips-logo" alt="NeurIPS" src="data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(path.join(here, 'neurips-logo.svg'), 'utf8').replace(/fill="#(323539|68448B|916BA4)"/g, 'fill="#ffffff"')).toString('base64')}">`;
const qrPaper = await qr('https://arxiv.org/abs/2610.26433');
const qrSite = await qr('https://izhv.eu/agent-memory-geometry/');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Geometry of Agent Memory: PALM poster</title>
<meta name="claude:search" content="Research poster for the paper The Geometry of Agent Memory, presented at the PALM Workshop at NeurIPS 2026. A portrait 61 by 85 cm academic poster in black, red and warm white with serif type, an embedding point cloud, three result charts and QR codes. Conference poster, print layout.">
<style>
${fonts}
@page { size: 610mm 850mm; margin: 0; }
:root { --paper:${C.paper}; --ink:${C.ink}; --red:${C.red}; --muted:${C.muted}; --rule:${C.rule}; --tint:${C.tint};
  --serif:"STIX Two Text","Times New Roman",Times,serif; --mono:"JetBrains Mono","SFMono-Regular",Consolas,"Liberation Mono",monospace; }
* { box-sizing: border-box; }
html, body { margin: 0; background: #d9d4cd; }
#fit { transform-origin: 0 0; }
.poster { width: 610mm; height: 850mm; background: var(--paper); color: var(--ink); font: 400 7.9mm/1.36 var(--serif); position: relative; overflow: hidden; display: flex; flex-direction: column; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
svg text { font-family: var(--serif); }
svg text.mono, .mono { font-family: var(--mono); }
p { margin: 0; }
b, strong { font-weight: 700; }

/* header */
header { background: var(--paper); color: var(--ink); border-top: 7mm solid var(--ink); height: 128mm; padding: 13mm 26mm 0; position: relative; overflow: hidden; flex: none; }
header .cloud { position: absolute; right: -10mm; top: -6mm; width: 235mm; }
header .copy { position: relative; }
.eyebrow { font: 500 5.4mm/1.4 var(--mono); letter-spacing: .5mm; text-transform: uppercase; }
header .eyebrow { color: var(--red); font-weight: 700; }
h1 { font: 700 25mm/1 var(--serif); letter-spacing: -.55mm; margin: 4mm 0 5mm; white-space: nowrap; }

.subtitle { font: italic 400 9.6mm/1.2 var(--serif); max-width: 330mm; }
.authors { font: 600 6.3mm/1.45 var(--serif); margin-top: 7mm; max-width: 390mm; }
.authors span { font-weight: 400; color: var(--muted); }
header .legend { position: absolute; right: 26mm; bottom: 5mm; font: 400 4.2mm/1.4 var(--mono); color: var(--muted); background: var(--paper); padding: 1.5mm 3mm; }
.legend i { display: inline-block; width: 3.4mm; height: 3.4mm; border-radius: 50%; margin: 0 1.6mm 0 4mm; vertical-align: -.3mm; }

/* question band */
.band { background: var(--ink); color: var(--paper); padding: 12mm 26mm 13mm; display: grid; grid-template-columns: 1.12fr 1fr; gap: 20mm; flex: none; }
.band .eyebrow { color: #c3b7aa; margin-bottom: 3mm; }
.band em { font-style: normal; color: #ff9288; }
.band p.big { font: 600 12.6mm/1.16 var(--serif); letter-spacing: -.1mm; }
.band .answer { border-left: .4mm solid #635b55; padding-left: 20mm; }

/* body */
main { flex: 1; min-height: 0; padding: 15mm 26mm 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0 22mm; align-content: space-between; }
.col { display: flex; flex-direction: column; justify-content: flex-start; gap: 4mm; min-width: 0; }
section { margin-bottom: 12mm; }
h2 { font: 700 12.4mm/1.12 var(--serif); letter-spacing: -.15mm; margin: 0 0 6mm; padding-bottom: 4mm; border-bottom: .9mm solid var(--ink); display: flex; gap: 5mm; align-items: baseline; }
h2 .n { font: italic 400 12.4mm/1 var(--serif); color: var(--red); }
.note { font: 400 6.4mm/1.38 var(--serif); color: var(--muted); margin-top: 3mm; }
.blocks { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5mm; margin: 6mm 0; }
.blocks div { border-top: .9mm solid var(--red); padding-top: 3mm; font: 400 6.4mm/1.3 var(--serif); }
.blocks .k { font: 700 19mm/.95 var(--serif); display: block; }
.blocks .t { font: 700 7mm/1.2 var(--serif); display: block; margin: 1.5mm 0 1.5mm; }
.facts { font: 500 5.7mm/1.55 var(--mono); background: var(--tint); padding: 5mm 6mm; margin-top: 6mm; }
.facts b { color: var(--red); font-weight: 700; }
.hero { display: grid; grid-template-columns: auto 1fr; gap: 9mm; align-items: center; background: var(--ink); color: var(--paper); padding: 5.5mm 7mm; margin-bottom: 7mm; }
.hero .num { font: 700 17mm/.95 var(--serif); letter-spacing: -.3mm; color: #fff; }
.hero .num small { display: block; font: 500 4.6mm/1.3 var(--mono); letter-spacing: .2mm; color: #ff7b72; margin-top: 2.5mm; }
.hero p { font: 400 7.4mm/1.3 var(--serif); }
.hero p b { color: #fff; }
.key { display: flex; gap: 9mm; font: 400 6.3mm/1.3 var(--serif); margin: 0 0 3mm; align-items: center; }
.key span { display: inline-flex; align-items: center; gap: 2.4mm; }
.key svg { width: 6mm; height: 6mm; }
figure { margin: 0; }
figure svg { width: 100%; display: block; }
.take { grid-column: 1 / -1; display: grid; grid-template-columns: 1.55fr 1fr; gap: 22mm; margin-bottom: 11mm; }
.take ol { margin: 0; padding: 0; list-style: none; counter-reset: t; }
.take li { counter-increment: t; padding: 4mm 0 4mm 15mm; position: relative; border-bottom: .3mm solid var(--rule); font: 400 8.4mm/1.3 var(--serif); }
.take li:last-child { border: 0; }
.take li::before { content: counter(t); position: absolute; left: 0; top: 2.6mm; font: 700 11mm/1 var(--serif); color: var(--red); }
.also { font: 400 6.9mm/1.36 var(--serif); }
.also dl { margin: 0; display: grid; grid-template-columns: 1fr auto; gap: 1.7mm 6mm; }
.also dt { color: var(--ink); }
.also dd { margin: 0; font: 700 6.9mm/1.36 var(--serif); text-align: right; }

/* footer */
footer { background: var(--ink); color: var(--paper); padding: 9mm 26mm; display: grid; grid-template-columns: auto auto 1fr; gap: 14mm; align-items: center; flex: none; }
.qrbox { display: flex; gap: 6mm; align-items: center; }
.qr { width: 36mm; height: 36mm; background: #fff; padding: 2.4mm; display: block; }
.qrbox b { display: block; font: 700 7.4mm/1.2 var(--serif); }
.qrbox span { font: 400 4.5mm/1.5 var(--mono); color: #cfc6bd; display: block; margin-top: 1.5mm; }
footer .fine { font: 400 4.7mm/1.45 var(--serif); color: #cfc6bd; text-align: right; }
footer .fine .brand { display: flex; justify-content: flex-end; align-items: center; gap: 9mm; margin-bottom: 4mm; }
footer .neurips-logo { height: 20mm; width: auto; display: block; }
footer .fine b { color: #fff; font: 700 10mm/1 var(--serif); letter-spacing: .1mm; }
.redis-mark { width: 52mm; height: auto; display: block; }
@media print { html, body { background: none; } #fit { transform: none !important; } #wrap { height: auto !important; } }
</style>
</head>
<body>
<div id="wrap"><div id="fit">
<div class="poster">
  <header>
    ${hero()}
    <div class="copy">
      <p class="eyebrow">PALM Workshop · NeurIPS 2026 · Paris</p>
      <h1>The Geometry of Agent Memory</h1>
      <p class="subtitle">Forecasting retrieval-bound memory failures,<br>and characterizing its limits</p>
      <p class="authors">Iliya Zhechev · Radoslav Ralev · Chris Coleman · Srijith Rajamohan<br>Jen Agarwal · Tyler Hutcherson · Simba Khadder <span>&nbsp;—&nbsp; Redis</span></p>
    </div>
    <p class="legend">LongMemEval sample · 3D UMAP<i style="background:${C.turn}"></i>6,000 turns<i style="background:${C.memory}"></i>400 memories</p>
  </header>

  <div class="band">
    <div><p class="eyebrow">The question</p><p class="big">Can the geometry of turns, memories, and queries <em>predict a wrong answer</em> before it is generated?</p></div>
    <div class="answer"><p class="eyebrow">What we found</p><p class="big">Only weakly, and <em>not beyond</em> question difficulty and system identity.</p></div>
  </div>

  <main>
    <div class="col">
    <section>
      <h2><span class="n">01</span>What we measure</h2>
      <p>We embed <b>conversation turns</b>, <b>stored memories</b>, and the <b>query</b> in one space, then compute 25 pre-answer features from their cosine distances.</p>
      <div class="blocks">
        <div><span class="k">6</span><span class="t">Query reachability</span>Distance from the query to its nearest memories and turns; local memory density.</div>
        <div><span class="k">14</span><span class="t">Memory–conversation correspondence</span>Turn-to-memory coverage, session alignment, memory dispersion.</div>
        <div><span class="k">5</span><span class="t">Conversation structure</span>Turn and session counts, session separation. Covariates.</div>
      </div>
      <p>A logistic classifier predicts answer correctness. No extra LLM call at prediction time.</p>
      <p class="facts"><b>LongMemEval-small</b> · 500 questions · 5 memory systems<br><b>2,367</b> question–system pairs · 5-fold CV grouped by question<br>Sem-RAG 65.8% · Obs-Extract 67.9% · Ext-Dense 72.6%<br>Svc-Mem 73.2% · Ext-Hybrid 86.0% accuracy</p>
    </section>

    <section>
      <h2><span class="n">02</span>Geometry adds nothing beyond the controls</h2>
      <div class="hero">
        <div class="num">+0.002<small>ΔAUROC · 95% CI [−0.010, 0.014]</small></div>
        <p>Gain from adding geometry to <b>question difficulty + system identity</b>. The interval includes zero.</p>
      </div>
      <figure>${pooledChart()}</figure>
      <p class="note">Pooled AUROC over 2,367 pairs. Alone, geometry (0.640) trails a question-difficulty baseline (0.655).</p>
    </section>

    </div>
    <div class="col">
    <section>
      <h2><span class="n">03</span>The best category is a system confound</h2>
      <div class="key"><span><svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="${C.ink}"/></svg>Geometry, 25 features</span><span><svg viewBox="0 0 8 8"><path d="M1,4 L4,1 L7,4 L4,7Z" fill="${C.paper}" stroke="${C.red}" stroke-width="1.2"/></svg>System identity only</span><span style="color:var(--muted)">AUROC, 95% CI</span></div>
      <figure>${typeChart()}</figure>
      <p style="margin-top:4mm">Single-session-assistant reaches <b>0.841</b>, but knowing only <b>which system answered</b> reaches 0.826, and memory count alone 0.830. Paired gain: +0.015 [−0.020, 0.049].</p>
    </section>

    <section>
      <h2><span class="n">04</span>Closer context helps, as ordinary relevance</h2>
      <div class="key"><span><svg viewBox="0 0 8 8"><rect x="0" y="2" width="8" height="4" fill="${C.ink}"/></svg>gpt-4o-mini</span><span><svg viewBox="0 0 8 8"><rect x="0" y="2" width="8" height="4" fill="${C.red}"/></svg>gpt-4o</span><span style="color:var(--muted)">Answer accuracy</span></div>
      <figure>${selectionChart()}</figure>
      <p class="note">Same memory store (Ext-Hybrid); only the 15 memories shown to the answer model change. Cosine ranking is a standard relevance criterion. This does not validate the classifier.</p>
    </section>

    </div>

    <section class="take">
      <div>
        <h2><span class="n">05</span>Takeaways</h2>
        <ol>
          <li>Report <b>system-identity</b> and <b>question-difficulty</b> controls beside any memory-failure predictor.</li>
          <li>A high within-type score can reflect differences <b>between</b> systems, not failures <b>within</b> one.</li>
          <li>Embedding proximity does not verify that a fact was stored, retrieved, or used.</li>
        </ol>
      </div>
      <div class="also">
        <h2>Also in the paper</h2>
        <dl>
          <dt>Held-out system, mean AUROC (worst)</dt><dd>0.603 (0.467)</dd>
          <dt>Four embedding models, pooled AUROC</dt><dd>0.621–0.645</dd>
          <dt>Model's own P(True), AUROC</dt><dd>0.43</dd>
          <dt>LoCoMo single-hop, nearest-turn AUROC</dt><dd>0.603</dd>
        </dl>
        <p class="note">An offline characterization on two English benchmarks, not a deployment diagnostic.</p>
      </div>
    </section>
  </main>

  <footer>
    <div class="qrbox">${qrPaper}<div><b>Paper</b><span>arxiv.org/abs/2610.26433</span></div></div>
    <div class="qrbox">${qrSite}<div><b>Memory Atlas, code, data</b><span>izhv.eu/agent-memory-geometry</span></div></div>
    <p class="fine"><span class="brand">${neuripsLogo}${redisMark}</span>Data: LongMemEval, LoCoMo (CC BY-NC 4.0).<br>Projection is illustrative; all measurements use original-space cosine distance.</p>
  </footer>
</div>
</div></div>
<script>
(function () {
  var fit = document.getElementById('fit'), wrap = document.getElementById('wrap'), poster = fit.firstElementChild;
  function size() {
    if (window.matchMedia('print').matches) return;
    var s = Math.min(1, document.documentElement.clientWidth / poster.offsetWidth);
    fit.style.transform = 'scale(' + s + ')';
    wrap.style.height = poster.offsetHeight * s + 'px';
    wrap.style.overflow = 'hidden';
  }
  size(); window.addEventListener('resize', size);
})();
</script>
</body>
</html>`;

fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('wrote index.html', (html.length / 1024).toFixed(0) + ' KB');
