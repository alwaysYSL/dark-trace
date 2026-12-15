// Mockup v5 (Phase 3 HUD, GDD v2.0): real game frames (dist/ build) + overlay from docs/mockups/mockup_v5_overlay.js.
// Lit rooms (Phase 3A) are faked by cutting the room out of the fog and adding a warm wash. The resident
// (Phase 3B) is a stand-in: the guard rig without a flashlight, until the resident sprite exists.
// Usage: npm run build && node tools/render_mockup_v5.cjs   (requires playwright)
// Writes docs/mockups/mockup_v5_<a-e>.png (1280x720); combine into the sheet with PIL.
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

const OBJ = 'Curi flashdisk berisi bukti  0 / 1';
const LIVING = { x: 240, y: 200, w: 360, h: 320 };
const KITCHEN = { x: 240, y: -160, w: 360, h: 360 };
const frames = [
  {
    name: 'a', msg: '',
    player: { x: 180, y: 470, face: -Math.PI / 2 }, flash: false, lit: [LIVING, KITCHEN],
    guard: { x: 330, y: 60, face: Math.PI / 2 },
    resident: { x: 470, y: 330, face: -Math.PI / 2 },
    spec: { level: 0 },
  },
  {
    name: 'b', msg: 'Penghuni curiga',
    player: { x: 214, y: 280, face: 0 }, flash: false, lit: [LIVING, KITCHEN],
    guard: { x: 450, y: 60, face: Math.PI },
    resident: { x: 400, y: 300, face: Math.PI - 0.2 },
    spec: { level: 1, aksi: { label: 'MATIKAN', icon: 'bulb' }, switchAt: { x: 252, y: 280 } },
  },
  {
    name: 'c', msg: 'Penghuni menelepon polisi!',
    player: { x: 470, y: 330, face: 0 }, flash: false, lit: [LIVING, KITCHEN],
    guard: { x: 330, y: -60, face: -Math.PI / 2 },
    resident: { x: 520, y: 330, face: 0 },
    spec: { level: 2, aksi: { label: 'LUMPUHKAN', icon: 'grab', hold: 0.55 }, habisi: {}, phone: { prog: 0.6 }, back: true },
  },
  {
    name: 'd', msg: 'Polisi dalam perjalanan',
    player: { x: -20, y: 660, face: -Math.PI / 2 }, flash: true, lit: [LIVING, KITCHEN],
    guard: { x: -40, y: 560, face: Math.PI / 2, state: 'pursuit' },
    spec: { level: 3, countdown: '0:42', chased: true },
  },
];

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.game && window.game.scene.isActive('UI'), null, { timeout: 30000 });
  await page.addScriptTag({ path: path.resolve(__dirname, '../docs/mockups/mockup_v5_overlay.js') });
  await page.waitForTimeout(800);
  const out = (n) => path.resolve(__dirname, `../docs/mockups/mockup_v5_${n}.png`);
  for (const f of frames) {
    await page.evaluate((f) => {
      const s = window.game.scene.getScene('Game'), c = window.__controls;
      if (s.scene.isPaused()) s.scene.resume();
      c.flashlight = f.flash; c.crouch = false; c.health = f.name === 'd' ? 65 : 100; c.objective = f.spec.objective || 'Curi flashdisk berisi bukti  0 / 1';
      Object.assign(s.player, f.player, { vx: 0, vy: 0, kx: 0, ky: 0, immune: 0 });
      const g = s.guard; g.reset(); Object.assign(g, f.guard, { frozen: true, hold: true });
      if (f.guard.state) g.enter(f.guard.state);
      s.camTarget.x = f.player.x; s.camTarget.y = f.player.y; s.lastLight.x = NaN; s.footprints = [];
      s.cameras.main.centerOn(f.player.x, f.player.y);
    }, f);
    await page.waitForTimeout(1500);
    await page.evaluate((f) => {
      const s = window.game.scene.getScene('Game'), c = window.__controls, ui = window.game.scene.getScene('UI');
      s.scene.pause();
      s.player.face = f.player.face; s.guard.face = f.guard.face;
      s.updateCharacters(0);
      // Phase 3A stand-in: lit rooms cut out of the fog + a pale warm wash
      const room = s.make.graphics({}, false);
      room.fillStyle(0xffffff, 1);
      for (const r of f.lit) room.fillRect(r.x, r.y, r.w, r.h);
      s.fog.erase(room).render();
      if (!s.__wash) s.__wash = s.add.graphics().setDepth(25).setBlendMode(1);
      s.__wash.clear().fillStyle(0xffe2b0, 0.07);
      for (const r of f.lit) s.__wash.fillRect(r.x, r.y, r.w, r.h);
      // Phase 3B stand-in: the resident (guard rig, hands empty)
      const gr = s.ghostRig;
      if (f.resident) {
        gr.update(f.resident.x, f.resident.y, f.resident.face, { gait: { phase: 0, amp: 0, step: 0, reach: 0 }, flashlightUp: false });
        gr.setShade(1); gr.setAlpha(1);
      } else gr.setAlpha(0);
      // the real AKSI button is always shown today; in v5 it only appears near something (drawn by the overlay)
      ui.actBtn.setVisible(false);
      ui.seenText.setAlpha(0);   // v5: DIKEJAR! moves below the escalation indicator (drawn by the overlay)
      c.message = f.msg; c.messageAt = c.clock;
      const spec = Object.assign({}, f.spec);
      if (spec.phone) spec.phone.npc = f.resident;
      if (spec.back) spec.back = f.resident;
      window.drawMockupV5(spec);
    }, f);
    await page.waitForTimeout(250);
    await page.screenshot({ path: out(f.name) });
    console.log('wrote', out(f.name));
  }
  await page.evaluate(() => window.drawOptionsV5());
  await page.screenshot({ path: out('e') });
  console.log('wrote', out('e'));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
