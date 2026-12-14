// Close-up preview of the front highlight (rim) of the flashlight holders, with the real light and fog.
// Each case is rendered with the highlight off and on, side by side: player with the flashlight up,
// guard as a dark silhouette, guard in the player's light.
// Usage: npm run build && node tools/rim_preview.cjs   -> docs/playtest/_rim_*.png (combine with PIL)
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
  const cases = [
    // [name, flashlight, player, guard, focus]
    ['player', true, { x: 420, y: 300, face: 0.35 }, { x: 800, y: -100, face: 0 }, 'player'],
    ['guard_dark', false, { x: 330, y: 300, face: 0 }, { x: 470, y: 330, face: Math.PI - 0.3 }, 'guard'],
    ['guard_lit', true, { x: 330, y: 300, face: 0.2 }, { x: 470, y: 330, face: Math.PI - 0.3 }, 'guard'],
  ];
  for (const [name, flash, pl, gu, focus] of cases) {
    await page.evaluate(([flash, pl, gu]) => {
      const s = window.game.scene.getScene('Game'), c = window.__controls;
      s.scene.resume();
      window.game.scene.getScene('UI').scene.setVisible(false);
      c.flashlight = flash; c.crouch = false;
      Object.assign(s.player, pl, { vx: 0, vy: 0, kx: 0, ky: 0, immune: 0 });
      const g = s.guard; g.reset(); Object.assign(g, gu, { frozen: true, hold: true });
      s.camTarget.x = pl.x; s.camTarget.y = pl.y; s.lastLight.x = NaN;
    }, [flash, pl, gu]);
    await page.waitForTimeout(1500);
    for (const on of [false, true]) {
      await page.evaluate(([on, focus]) => {
        const s = window.game.scene.getScene('Game');
        s.scene.pause();
        s.icon.setVisible(false); s.iconText.setVisible(false); s.alertArrow.setVisible(false);
        for (const r of [s.playerRig, s.guardRig]) for (const x of r.rims) if (!on) x.rim.setVisible(false); else r.syncRims();
        const t = focus === 'guard' ? s.guard : s.player, cam = s.cameras.main;
        cam.stopFollow(); window.__z = window.__z || cam.zoom; cam.setZoom(window.__z * 3.2); cam.centerOn(t.x, t.y);
      }, [on, focus]);
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(out, `_rim_${name}_${on ? 'on' : 'off'}.png`), clip: { x: 640 - 170, y: 360 - 150, width: 340, height: 300 } });
    }
    await page.evaluate(() => { const s = window.game.scene.getScene('Game'), cam = s.cameras.main; cam.setZoom(window.__z); cam.startFollow(s.camTarget, false, 1, 1); });
  }
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
