// Render docs/mockups/mockup_v2.html to PNG with headless Chromium.
// Usage: node tools/render_mockup.js   (requires the `playwright` package and its chromium)
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const page = path.join(root, 'docs/mockups/mockup_v2.html');
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const art of ['code', 'ai']) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', e => console.log('pageerror:', e.message));
    await p.goto(`file://${page}?art=${art}`);
    await p.waitForFunction(() => document.title !== 'loading', null, { timeout: 30000 });
    const title = await p.title();
    if (title !== 'done') throw new Error(`${art}: ${title}`);
    const out = path.join(root, `docs/mockups/mockup_v2_${art}.png`);
    await p.screenshot({ path: out });
    console.log('wrote', out);
    await p.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
