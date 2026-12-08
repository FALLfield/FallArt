// 无头 Chromium 静态截图（Playwright）。只截图，不录屏。
// usage: node tools/playwright_shot.js <url> <out.png> <width> <height> <scale> [reduced]
const { chromium } = require('playwright');
(async () => {
  const [url, out, w, h, scale, reduced] = process.argv.slice(2);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: Number(w), height: Number(h) },
    deviceScaleFactor: Number(scale),
    reducedMotion: reduced === 'reduced' ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(1500); // 给 seek.js 虚拟时钟跑完
  await page.screenshot({ path: out });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
