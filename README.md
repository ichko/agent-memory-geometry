# Business card source (temporary hand-off)

- `cards/index.html`: the built card (self-contained, open in a browser).
- `cards/card-91x61mm-bleed.pdf`, `cards/card-85x55-cropmarks.pdf`: current print files.
- `cards/hd/card-back.png`, `cards/hd/card-front-strip.png`: current art (native 3000×2000 render, contrast + bloom).

Rebuild:
1. `cd poster && npm install` (fonts, qrcode, iconify logos, mathjax-full).
2. `cd ../cards && node build_card2.mjs` → index.html + print-marks.html.
3. PDFs: `node render_card.mjs` and `node render_marks.mjs` (they load Playwright from `/opt/node22/lib/node_modules/`; change that line to your Playwright path).

To swap art: replace the two PNGs in `cards/hd/` (back is 91:61, front strip is 22:55 portrait), then rebuild.
