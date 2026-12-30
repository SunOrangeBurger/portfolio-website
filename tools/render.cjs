// Turns tools/drawings.cjs into PNG frames for ascii.py. Usage: node tools/render.cjs <out-dir>
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core'), fs = require('fs'), D = require('./drawings.cjs'), out = process.argv[2];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const meta = {};
  await Promise.all(Object.entries(D).map(async ([id, d]) => {
    const p = await b.newPage({ viewport: { width: d.cols * 10, height: d.rows * 20 } });
    meta[id] = { cols: d.cols, rows: d.rows, frames: d.frames, text: d.text || [] };
    for (let f = 0; f < d.frames; f++) {
      await p.setContent(`<body style="margin:0;background:#000"><svg style="display:block" width="${d.cols * 10}" height="${d.rows * 20}">${d.draw(f / d.frames)}</svg>`);
      await p.screenshot({ path: `${out}/${id}-${f}.png` });
    }
  }));
  fs.writeFileSync(`${out}/meta.json`, JSON.stringify(meta));
  await b.close();
})();
