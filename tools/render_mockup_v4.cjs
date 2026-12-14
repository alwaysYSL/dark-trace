// Mockup v4 (Phase 2): real game frames (dist/ build) + overlay from docs/mockups/mockup_v4_overlay.js.
// Usage: npm run build && node tools/render_mockup_v4.cjs   (requires playwright)
// Writes docs/mockups/mockup_v4_<a-d>.png (1280x720).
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

const OBJ = 'Cari kunci pintu keluar  0 / 1';
const frames = [
  {
    name: 'a', tag: 'A: membaca penjaga di gelap',
    player: { x: 180, y: 470, face: -Math.PI / 2 }, flash: false,
    guard: { x: 470, y: 336, face: Math.PI, target: 6 }, walk: 900, guardFace: Math.PI,
    spec: { beam: true, icon: { kind: '?', fill: 0.4 }, noise: 96,
      hud: { health: 1, stamina: 1, objective: OBJ, flash: false, crouch: true, bottles: 2, interact: { label: 'AMBIL', active: false } } },
  },
  {
    name: 'b', tag: 'B: sorotan senter pemain terlihat penjaga',
    player: { x: 405, y: 160, face: Math.PI }, flash: true,
    guard: { x: 330, y: 290, face: -Math.PI / 2, target: 1, wait: 30 }, guardFace: -Math.PI / 2 - 0.15,
    spec: { beam: true, icon: { kind: '?', fill: 0.65 }, noticed: { x: 300, y: 160 },
      hud: { health: 1, stamina: 1, objective: OBJ, flash: true, crouch: false, bottles: 2, interact: { label: 'AMBIL', active: false } } },
  },
  {
    name: 'c', tag: 'C: dikejar, sprint dengan stamina',
    player: { x: 180, y: 330, face: Math.PI / 2 }, flash: true,
    guard: { x: 180, y: 130, face: Math.PI / 2, target: 5, wait: 30 }, guardFace: Math.PI / 2,
    spec: { beam: true, icon: { kind: '!' }, noise: 512, danger: true,
      hud: { health: 0.65, stamina: 0.4, objective: OBJ, flash: true, crouch: false, bottles: 2, sprint: true, joy: [0, 70], interact: { label: 'AMBIL', active: false } } },
  },
  {
    name: 'd', tag: 'D: membidik botol, dekat lemari',
    player: { x: 720, y: -28, face: Math.PI }, flash: true,
    guard: { x: 640, y: 330, face: 0, target: 1, wait: 30 }, guardFace: -0.6,
    spec: { beam: false, icon: { kind: 'search' }, highlight: { x: 660, y: 0, w: 120, h: 52 }, aim: { x: 450, y: -60 },
      hud: { health: 0.65, stamina: 0.8, objective: OBJ, flash: true, crouch: false, bottles: 2, throwDrag: [-80, -20], interact: { label: 'SEMBUNYI', active: true } } },
  },
];

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.game && window.game.scene.isActive('UI'), null, { timeout: 30000 });
  await page.addScriptTag({ path: path.resolve(__dirname, '../docs/mockups/mockup_v4_overlay.js') });
  await page.waitForTimeout(800);
  for (const f of frames) {
    await page.evaluate((f) => {
      const s = window.game.scene.getScene('Game');
      if (s.scene.isPaused()) s.scene.resume();
      window.game.scene.getScene('UI').scene.setVisible(false);
      window.__controls.flashlight = f.flash;
      Object.assign(s.player, f.player, { vx: 0, vy: 0 });
      Object.assign(s.guard, { wait: 0, alpha: 0 }, f.guard);
      s.footprints = [];
      s.cameras.main.centerOn(f.player.x, f.player.y);
    }, f);
    await page.waitForTimeout(f.walk || 700);
    await page.evaluate((f) => {
      const s = window.game.scene.getScene('Game');
      s.scene.pause();
      s.guard.face = f.guardFace;
      s.player.face = f.player.face;
      s.updateDetection(); s.updateCharacters(0);
      window.drawMockup(Object.assign({ tag: f.tag }, f.spec));
    }, f);
    await page.waitForTimeout(150);
    const out = path.resolve(__dirname, `../docs/mockups/mockup_v4_${f.name}.png`);
    await page.screenshot({ path: out });
    console.log('wrote', out);
  }
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
