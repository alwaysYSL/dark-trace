// Light / dark audit (GDD 3.2, 3.6): renders the visual states side by side so they can be compared.
// Usage: npm run build && node tools/light_audit.cjs   (requires playwright) -> docs/playtest/_audit_<n>.png
// Combine into docs/playtest/28_light_audit.png with PIL (see the PR).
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

const N = -Math.PI / 2, E = 0, W = Math.PI;
// [name, mains, flashlight, player, guard, explore first (points the player visits), look]
const shots = [
  ['1_corridor_dark', true, false, { x: 180, y: 520, face: N }, { x: 800, y: -100, face: 0 }, []],
  ['2_corridor_flash', true, true, { x: 180, y: 520, face: N }, { x: 800, y: -100, face: 0 }, []],
  ['3_lit_room', true, false, { x: 330, y: 330, face: E }, { x: 800, y: -100, face: 0 }, []],
  ['4_lit_room_flash', true, true, { x: 330, y: 330, face: E }, { x: 800, y: -100, face: 0 }, []],
  ['5_memory', true, false, { x: 420, y: 640, face: E }, { x: 800, y: -100, face: 0 },
    [{ x: 180, y: 640 }, { x: 180, y: 340 }, { x: 330, y: 340 }, { x: 480, y: 300 }, { x: 330, y: 340 }, { x: 180, y: 340 }, { x: 180, y: 640 }, { x: 300, y: 640 }]],
  ['6_guard_dark', false, false, { x: 230, y: 330, face: E }, { x: 470, y: 340, face: W }, []],
  ['7_guard_lit', true, false, { x: 230, y: 330, face: E }, { x: 470, y: 340, face: W + 0.6 }, []],
];

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const outDir = path.resolve(__dirname, '../docs/playtest');
  for (const [name, mains, flash, pl, gu, explore] of shots) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForFunction(() => window.game && window.game.scene.isActive('UI'), null, { timeout: 30000 });
    await page.waitForTimeout(800);
    await page.evaluate(([mains, gu]) => {
      const s = window.game.scene.getScene('Game');
      s.lamps.setMains(mains);
      const g = s.guard; g.reset(); Object.assign(g, gu, { hold: true });
      window.game.scene.getScene('UI').scene.setVisible(false);
    }, [mains, gu]);
    for (const q of explore) {
      await page.evaluate((q) => { const s = window.game.scene.getScene('Game'); Object.assign(s.player, q, { vx: 0, vy: 0 }); s.lastLight.x = NaN; }, q);
      await page.waitForTimeout(250);
    }
    await page.evaluate(([pl, flash]) => {
      const s = window.game.scene.getScene('Game'); window.__controls.flashlight = flash;
      Object.assign(s.player, pl, { vx: 0, vy: 0 }); s.camTarget.x = pl.x; s.camTarget.y = pl.y; s.lastLight.x = NaN;
      s.cameras.main.centerOn(pl.x, pl.y);
    }, [pl, flash]);
    await page.waitForTimeout(1500);
    await page.evaluate(() => { const s = window.game.scene.getScene('Game'); s.guard.frozen = true; s.icon.setVisible(false); s.iconText.setVisible(false); });
    await page.screenshot({ path: path.join(outDir, `_audit_${name}.png`) });
    console.log('wrote', name);
    await page.close();
  }
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
