// Headless smoke test: load the built game, play a short scripted route, take screenshots.
// Usage: node tools/playtest_shots.cjs [url]   (requires `playwright`; serve the build first with `npx vite preview`)
const path = require('path');
const { chromium } = require('playwright');

const outDir = path.resolve(__dirname, '../docs/playtest');

// Minimal static server for dist/ (used when no URL is given)
function serveDist() {
  const http = require('http'), fs = require('fs');
  const root = path.resolve(__dirname, '../dist');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, () => ok(server)));
}

(async () => {
  let server = null, url = process.argv[2];
  if (!url) { server = await serveDist(); url = `http://localhost:${server.address().port}/`; }
  require('fs').mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.game && window.game.scene.isActive('UI'), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(outDir, '01_start.png') });

  const hold = async (keys, ms) => {
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(ms);
    for (const k of keys) await page.keyboard.up(k);
  };
  await hold(['KeyW'], 1300);                 // up the corridor
  await page.screenshot({ path: path.join(outDir, '02_corridor.png') });
  await hold(['KeyD'], 700);                  // into the living room
  await hold(['KeyD', 'KeyW'], 300);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(outDir, '03_living.png') });
  await page.keyboard.press('KeyF');          // flashlight off
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, '04_flashlight_off.png') });

  await page.keyboard.press('KeyF');          // flashlight back on

  // Scenario: guard walks in the living room behind a wall -> footprints (heard, not seen)
  const place = (p, g) => page.evaluate(([p, g]) => {
    const s = window.game.scene.getScene('Game');
    Object.assign(s.player, p);
    s.guard.reset();
    Object.assign(s.guard, g, { wait: 0, alpha: 0, frozen: false });
    s.footprints = [];
    s.cameras.main.centerOn(p.x, p.y);
  }, [p, g]);
  await place({ x: 180, y: 430, face: Math.PI / 2 }, { x: 320, y: 340, face: -0.3, target: 0 });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: path.join(outDir, '05_footprints.png') });

  // Scenario: guard walks down the corridor toward the player -> seen
  await place({ x: 180, y: 300, face: -Math.PI / 2 }, { x: 180, y: 60, face: Math.PI / 2, target: 5 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(outDir, '06_seen.png') });

  // Scenario: look/peek with a drag on the right side of the screen (touch-like mouse drag)
  await place({ x: 430, y: 330, face: Math.PI / 2 }, { x: 180, y: 40, face: Math.PI / 2, target: 5 });
  await page.waitForTimeout(800);
  await page.mouse.move(1000, 300);
  await page.mouse.down();
  await page.mouse.move(1080, 270, { steps: 5 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(outDir, '07_look_peek.png') });
  await page.mouse.up();

  // Scenario: walk into the guard -> the player must not pass through
  await place({ x: 180, y: 520, face: -Math.PI / 2 }, { x: 180, y: 340, face: Math.PI / 2, target: 6, wait: 0 });
  await page.evaluate(() => { window.game.scene.getScene('Game').guard.frozen = true; });   // stands still, ignores the player
  await hold(['KeyW'], 4000);
  const blocked = await page.evaluate(() => { const s = window.game.scene.getScene('Game'); return { py: Math.round(s.player.y), gy: Math.round(s.guard.y) }; });
  console.log('walk into guard:', JSON.stringify(blocked), blocked.py - blocked.gy >= 41 ? 'OK (blocked)' : 'FAIL (passed through)');
  await page.screenshot({ path: path.join(outDir, '08_guard_blocks.png') });

  // Walk cycle: freeze the scene and render the player and guard at 8 points of the gait
  await place({ x: 470, y: 300, face: 0 }, { x: 470, y: 230, face: 0, target: 1, wait: 30 });
  await page.waitForTimeout(400);
  for (let i = 0; i < 8; i++) {
    const box = await page.evaluate((i) => {
      const s = window.game.scene.getScene('Game'), cam = s.cameras.main;
      s.scene.pause();
      for (const c of [s.player, s.guard]) Object.assign(c.gait, { phase: (i / 8) * Math.PI * 2, amp: 1, reach: 49 });
      s.guard.alpha = 1;
      s.updateCharacters();
      const dpr = window.game.scale.width / window.innerWidth;
      return { x: (s.player.x - cam.worldView.x) * cam.zoom / dpr, y: (s.player.y - cam.worldView.y) * cam.zoom / dpr };
    }, i);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(outDir, `_walk_${i}.png`), clip: { x: box.x - 70, y: box.y - 140, width: 140, height: 210 } });
  }
  await page.evaluate(() => window.game.scene.getScene('Game').scene.resume());

  const state = await page.evaluate(() => {
    const s = window.game.scene.getScene('Game');
    return { player: { x: Math.round(s.player.x), y: Math.round(s.player.y) }, guard: { x: Math.round(s.guard.x), y: Math.round(s.guard.y) }, fps: Math.round(window.game.loop.actualFps), seen: window.__controls.seen };
  });
  console.log(JSON.stringify(state));
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (server) server.close();
})().catch((e) => { console.error(e); process.exit(1); });
