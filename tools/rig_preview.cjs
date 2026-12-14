// Close-up preview of the character rig: zoomed camera, no fog, 8 gait phases per row.
// Rows: player flashlight up, player flashlight down, guard.
// 'big': closer zoom; flashlight up at rest, then empty hands over half a swing (rest, mid, peak, mid, rest).
// Usage: node tools/rig_preview.cjs   (after npm run build; requires playwright + Pillow-free)
const path = require('path');
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs');

const root = path.resolve(__dirname, '../dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.game && window.game.scene.isActive('UI'), null, { timeout: 30000 });
  await page.waitForTimeout(800);
  const out = path.resolve(__dirname, '../docs/playtest');
  const big = process.argv[2] === 'big';
  if (big) await page.evaluate(() => { window.__ZM = 3.6; });
  const rows = big ? [['player', true, [0]], ['player', false, [0, 1, 2, 3, 4].map((k) => (k / 4) * Math.PI)]]
    : [['player', true], ['player', false], ['guard', true]].map((r) => [...r, [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k / 8) * Math.PI * 2)]);
  let n = 0;
  for (const [who, up, phases] of rows) {
    for (const ph of phases) {
      await page.evaluate(([who, up, ph]) => {
        const s = window.game.scene.getScene('Game');
        s.scene.pause();
        window.game.scene.getScene('UI').scene.setVisible(false);
        s.fog.setVisible(false); s.warm.setVisible(false); s.guardBeam.setVisible(false); s.icon.setVisible(false); s.iconText.setVisible(false); s.guard.frozen = true; s.alertArrow.setVisible(false); s.traceG.setVisible(false);
        const gait = { phase: ph, amp: 1, step: 0 };
        // place both on an empty floor spot, facing right
        s.playerRig.update(470, 300, 0, { gait: who === 'player' ? gait : { phase: 0, amp: 0, step: 0 }, flashlightUp: up });
        s.guardRig.update(470, 420, 0, { gait: who === 'guard' ? gait : { phase: 0, amp: 0, step: 0 }, flashlightUp: true });
        s.guardRig.setAlpha(1);
        const cam = s.cameras.main; cam.stopFollow(); window.__z = window.__z || cam.zoom; cam.setZoom(window.__z * (window.__ZM || 2.2)); cam.centerOn(470, who === 'guard' ? 420 : 300);
      }, [who, up, ph]);
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(out, `_rig_${String(n++).padStart(2, '0')}.png`), clip: big ? { x: 640 - 200, y: 360 - 190, width: 440, height: 380 } : { x: 640 - 120, y: 360 - 110, width: 240, height: 220 } });
    }
  }
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
