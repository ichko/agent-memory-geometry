# PALM @ NeurIPS 2026 poster

Source for the 61 × 85 cm workshop poster (portrait, the NeurIPS Paris workshop size).

```bash
uv run memory-geometry-reproduce --check-paper --n-boot 0 --no-plots   # writes outputs/reproduction/*.csv
cd poster && npm install && npm run build
```

`build_poster.mjs` reads the chart numbers from `outputs/reproduction/*.csv` and the hero cloud from `site/preview-data.mjs`. `render.mjs` needs Playwright with Chromium. Outputs go to the ignored `outputs/poster/`: `index.html`, `poster-61x85cm.pdf` and `poster-preview.png`.

The NeurIPS logo is the conference's vector logo, which NeurIPS permits on presentations. The Redis mark is from the Simple Icons set.
