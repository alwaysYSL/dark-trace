// Headless checks for the guard AI and movement (GDD 4.1, 5.1, 5.2, 5.3). Runs the real build (dist/).
// Each scenario places the player and the guard, lets the game run, and checks the guard's state.
// Usage: npm run build && node tools/ai_test.cjs   (requires playwright). Exit code 1 if a check fails.
const path = require('path');
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs');

const root = path.resolve(__dirname, '../dist');
const outDir = path.resolve(__dirname, '../docs/playtest');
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
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.game && window.game.scene.isActive('UI'), null, { timeout: 30000 });
  await page.waitForTimeout(800);

  let failed = 0;
  const check = (name, ok, info) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info ? '  ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };
  const setup = (o) => page.evaluate((o) => {
    const s = window.game.scene.getScene('Game'), c = window.__controls;
    c.flashlight = o.flash; c.health = 100; c.crouch = !!o.crouch; c.stamina = 100; c.exhausted = false;
    s.noiseRings = [];
    Object.assign(s.player, o.player, { vx: 0, vy: 0, kx: 0, ky: 0, immune: 0 });
    const g = s.guard;
    g.reset();
    Object.assign(g, o.guard, { frozen: false, hold: !o.walk });
    if (o.state) g.enter(o.state);
    s.cameras.main.centerOn(o.player.x, o.player.y);
    s.lastLight.x = NaN;               // force the light (and the flashlight samples) to rebuild
  }, o);
  const state = () => page.evaluate(() => {
    const s = window.game.scene.getScene('Game'), g = s.guard;
    return { state: g.state, meter: Math.round(g.meter), health: window.__controls.health, gx: Math.round(g.x), gy: Math.round(g.y), clock: +s.clock.toFixed(2) };
  });
  /** Wait (game time, at most `limit` s) until the guard is in one of `states`. */
  const waitFor = async (states, limit) => {
    const t0 = (await state()).clock;
    for (;;) {
      const st = await state();
      if (states.includes(st.state)) return { ...st, after: +(st.clock - t0).toFixed(2) };
      if (st.clock - t0 > limit) return { ...st, after: null };
      await page.waitForTimeout(60);
    }
  };
  const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of keys) await page.keyboard.up(k); };

  // 1. In the guard's beam, close: suspicious quickly, then pursuit (meter 150/s near, 60/s far)
  await setup({ flash: false, player: { x: 470, y: 300, face: Math.PI }, guard: { x: 330, y: 300, face: 0 } });
  let r = await waitFor(['pursuit'], 4);
  check('in the guard beam (140 u): pursuit within ~1 s', r.after !== null && r.after < 1.6, r);
  await page.screenshot({ path: path.join(outDir, '13_pursuit.png') });

  // 2. In the dark, in the view cone but outside the beam, flashlight off, 150 u away: not seen
  await setup({ flash: false, player: { x: 440, y: 330, face: Math.PI }, guard: { x: 330, y: 430, face: 0 } });
  await page.waitForTimeout(1500);
  r = await state();
  check('dark, outside the beam, 150 u: not noticed', r.state === 'patrol' && r.meter === 0, r);

  // 3. Same place with the flashlight on: noticed (lit player, 70/s)
  await setup({ flash: true, player: { x: 440, y: 330, face: -Math.PI / 2 }, guard: { x: 330, y: 430, face: 0 } });
  r = await waitFor(['suspicious', 'pursuit'], 3);
  check('same place, flashlight on: suspicious', r.after !== null, r);

  // 4. The player's flashlight light is seen through the kitchen door; the player is behind a wall
  await setup({ flash: true, player: { x: 405, y: 160, face: Math.PI }, guard: { x: 330, y: 290, face: -Math.PI / 2 - 0.15 } });
  r = await waitFor(['suspicious'], 4);
  check('flashlight light seen through a door: suspicious', r.after !== null, r);
  await page.screenshot({ path: path.join(outDir, '14_light_noticed.png') });
  r = await waitFor(['investigating'], 8);
  check('... then investigates the light', r.after !== null, r);

  // 5. Pursuit -> caught: health 100 -> 65, knocked back, guard keeps chasing
  await setup({ flash: true, player: { x: 180, y: 300, face: -Math.PI / 2 }, guard: { x: 180, y: 160, face: Math.PI / 2 }, state: 'pursuit' });
  const t5 = (await state()).clock;
  for (;;) { r = await state(); if (r.health < 100 || r.clock - t5 > 4) break; await page.waitForTimeout(50); }
  check('pursuit: caught, health 65', r.health === 65, r);
  r = await state();
  check('... guard still in pursuit', r.state === 'pursuit', r);

  // 6. Break the line of sight and get away (bedroom 2 is > 4 C of path from the last seen point): pursuit -> search -> alert
  await setup({ flash: false, player: { x: -200, y: 640, face: Math.PI }, guard: { x: 180, y: 120, face: Math.PI / 2 }, state: 'pursuit' });
  await page.evaluate(() => { const g = window.game.scene.getScene('Game').guard; g.lastSeen = { x: 180, y: 220 }; g.seenAgo = 0; });
  r = await waitFor(['search'], 5);
  check('lost sight: search', r.after !== null, r);
  await page.screenshot({ path: path.join(outDir, '15_search.png') });
  r = await waitFor(['alert'], 16);
  check('... then alert', r.after !== null && r.after > 3, r);

  // 7. Three catches -> health 0 -> back to the checkpoint
  await setup({ flash: true, player: { x: 180, y: 300, face: -Math.PI / 2 }, guard: { x: 180, y: 240, face: Math.PI / 2 }, state: 'pursuit' });
  await page.evaluate(() => { window.__controls.health = 30; });
  const t7 = (await state()).clock;
  for (;;) { r = await state(); if (r.health === 100 || r.clock - t7 > 4) break; await page.waitForTimeout(50); }
  const pl = await page.evaluate(() => { const p = window.game.scene.getScene('Game').player; return { x: Math.round(p.x), y: Math.round(p.y) }; });
  check('health 0: back to the checkpoint, health 100, guard patrolling', r.health === 100 && r.state === 'patrol' && pl.x === 180 && pl.y === 690, { ...r, player: pl });

  // 8. Walk into a guard that stands still and ignores the player: still solid
  await setup({ flash: true, player: { x: 180, y: 520, face: -Math.PI / 2 }, guard: { x: 180, y: 340, face: Math.PI / 2 } });
  await page.evaluate(() => { window.game.scene.getScene('Game').guard.frozen = true; });
  await hold(['KeyW'], 3000);
  const b = await page.evaluate(() => { const s = window.game.scene.getScene('Game'); return { py: Math.round(s.player.y), gy: Math.round(s.guard.y) }; });
  check('walk into a frozen guard: blocked', b.py - b.gy >= 41, b);

  // ---- Phase 2B: sound (path distance), crouch, sprint, stamina
  const walk = async (o, keys, ms) => { await setup(o); await page.waitForTimeout(300); await hold(keys, ms); await page.waitForTimeout(400); return state(); };
  // guard in the living room facing east (the player is behind it, out of sight), player in the corridor
  const corridor = { flash: false, player: { x: 180, y: 430, face: -Math.PI / 2 }, guard: { x: 330, y: 300, face: 0 } };

  // 9. One quiet step only makes the guard turn its head; a few in a row make it suspicious
  await setup(corridor);
  r = await page.evaluate(() => { const g = window.game.scene.getScene('Game').guard; g.hear({ x: 180, y: 430 }, 20, 200); return { state: g.state, meter: Math.round(g.meter) }; });
  check('one walking step heard: only a glance (still patrolling, meter 20)', r.state === 'patrol' && r.meter === 20, r);
  r = await walk(corridor, ['KeyW'], 3000);
  check('walking ~200 u of path away: heard (suspicious / investigating)', ['suspicious', 'investigating'].includes(r.state), r);

  // 10. The same walk crouched (96 u): not heard
  r = await walk({ ...corridor, crouch: true }, ['KeyW'], 1200);
  check('the same walk crouched: not heard', r.state === 'patrol', r);

  // 11. Straight line 110 u, but a wall in between and ~530 u of path: walking is not heard
  r = await walk({ flash: false, player: { x: 290, y: 585, face: 0 }, guard: { x: 300, y: 470, face: -Math.PI / 2 } }, ['KeyD'], 900);
  check('behind a wall (straight 110 u, path ~530 u): walking not heard', r.state === 'patrol', r);

  // 12. Further down the corridor (~330 u of path): walking not heard, sprinting heard -> straight to investigating
  const far = { flash: false, player: { x: 180, y: 640, face: -Math.PI / 2 }, guard: { x: 330, y: 300, face: 0 } };
  r = await walk(far, ['KeyW'], 900);
  check('~330 u of path, walking: not heard', r.state === 'patrol', r);
  r = await walk(far, ['ShiftLeft', 'KeyW'], 900);
  check('~330 u of path, sprinting: heard, investigating', r.state === 'investigating', r);

  // 13. Sprint drains stamina (~5 s from full), then the player is back to walking speed
  await setup({ flash: false, player: { x: -200, y: 450, face: 0 }, guard: { x: 800, y: -100, face: 0 } });
  await page.evaluate(() => { window.__controls.stamina = 12; });
  await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyS');
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(100); if (await page.evaluate(() => window.__controls.exhausted)) break; }
  const st = await page.evaluate(() => ({ stamina: Math.round(window.__controls.stamina), exhausted: window.__controls.exhausted, sprinting: window.__controls.sprinting }));
  await page.keyboard.up('KeyS'); await page.keyboard.up('ShiftLeft');
  check('stamina runs out: exhausted, not sprinting', st.exhausted && !st.sprinting, st);

  // 14. A very slow walk (joystick pushed 25%) plants no steps: silent
  await setup(corridor);
  await page.evaluate(() => { window.__controls.joyY = -0.25; });
  await page.waitForTimeout(1800);
  r = await page.evaluate(() => { const s = window.game.scene.getScene('Game'); window.__controls.joyY = 0; return { state: s.guard.state, rings: s.noiseRings.length, y: Math.round(s.player.y) }; });
  check('very slow walk: no footstep sounds, not heard', r.state === 'patrol' && r.rings === 0 && r.y < 425, r);

  // 15. Crouched behind a crate, in the guard's beam: hidden. Standing at the same spot: seen.
  const crate = { flash: false, player: { x: 650, y: 545, face: -Math.PI / 2 }, guard: { x: 650, y: 700, face: -Math.PI / 2 } };
  await setup({ ...crate, crouch: true });
  await page.waitForTimeout(1500);
  r = await state();
  check('crouched behind a crate, in the beam: hidden', r.state === 'patrol' && r.meter === 0, r);
  await page.screenshot({ path: path.join(outDir, '19_cover.png') });
  await setup(crate);
  r = await waitFor(['suspicious', 'pursuit'], 2);
  check('standing at the same spot: seen', r.after !== null, r);

  // 16. Without the flashlight: a dark silhouette of the guard within 4 C in the line of sight, nothing further away
  const sil = async (gy) => {
    await setup({ flash: false, player: { x: 180, y: 640, face: Math.PI / 2 }, guard: { x: 180, y: gy, face: -Math.PI / 2 } });
    await page.evaluate(() => { window.game.scene.getScene('Game').guard.frozen = true; });
    await page.waitForTimeout(800);
    return page.evaluate(() => { const s = window.game.scene.getScene('Game'); return { alpha: +s.guard.alpha.toFixed(2), glare: s.glare.visible }; });
  };
  r = await sil(440);
  check('guard 200 u away in the dark: silhouette (alpha ~0.55) and lamp', Math.abs(r.alpha - 0.55) < 0.08 && r.glare, r);
  await page.screenshot({ path: path.join(outDir, '20_silhouette.png') });
  r = await sil(240);
  check('guard 400 u away: no silhouette, lamp still seen', r.alpha < 0.05 && r.glare, r);

  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no page errors');
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  await browser.close(); server.close();
  process.exit(failed || errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
