// Headless checks for the guard AI, movement and the 2C mission (GDD 4.1, 5.1-5.4, 6.1, 16). Runs the real build (dist/).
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
    s.lamps.setMains(!!o.lit);        // Phase 1-2 checks run in the dark (blackout: no lamps, nobody fixes them)
    if (s.hiddenIn) s.leaveHiding();
    c.bottles = o.bottles ?? 0; s.throwT = -1; c.aim.active = false; c.interact = false;
    Object.assign(s.player, o.player, { vx: 0, vy: 0, kx: 0, ky: 0, immune: 0 });
    const g = s.guard;
    g.reset();
    Object.assign(g, o.guard, { frozen: false, hold: !o.walk });
    if (o.state) g.enter(o.state);
    s.camTarget.x = o.player.x; s.camTarget.y = o.player.y;
    s.cameras.main.centerOn(o.player.x, o.player.y);
    s.lastLight.x = NaN;               // force the light (and the flashlight samples) to rebuild
  }, o);
  const state = () => page.evaluate(() => {
    const s = window.game.scene.getScene('Game'), g = s.guard;
    return { state: g.state, meter: Math.round(g.meter), health: window.__controls.health, gx: Math.round(g.x), gy: Math.round(g.y), clock: +s.clock.toFixed(2) };
  });
  /** Wait (game time, at most `limit` s) until the guard is in one of `states`. */
  const waitFor = async (states, limit) => {
    const t0 = (await state()).clock, w0 = Date.now();
    for (;;) {
      const st = await state();
      if (states.includes(st.state)) return { ...st, after: +(st.clock - t0).toFixed(2) };
      if (st.clock - t0 > limit || Date.now() - w0 > limit * 15000 + 3000) return { ...st, after: null };
      await page.waitForTimeout(60);
    }
  };
  /** Wait `ms` of game time: the game clock runs slower than the wall clock when the frame rate is low (headless). */
  // capped in wall time too: the game clock stops once the mission is complete
  const wait = async (ms) => {
    const t0 = (await state()).clock, w0 = Date.now();
    while ((await state()).clock - t0 < ms / 1000 && Date.now() - w0 < ms * 15 + 3000) await page.waitForTimeout(30);
  };
  const hold = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await wait(ms); for (const k of keys) await page.keyboard.up(k); };

  // 1. In the guard's beam, close: suspicious quickly, then pursuit (meter 150/s near, 60/s far)
  await setup({ flash: false, player: { x: 470, y: 300, face: Math.PI }, guard: { x: 330, y: 300, face: 0 } });
  let r = await waitFor(['pursuit'], 4);
  check('in the guard beam (140 u): pursuit within ~1 s', r.after !== null && r.after < 1.6, r);
  await page.screenshot({ path: path.join(outDir, '13_pursuit.png') });

  // 2. In the dark, in the view cone but outside the beam, flashlight off, 150 u away: not seen
  await setup({ flash: false, player: { x: 440, y: 330, face: Math.PI }, guard: { x: 330, y: 430, face: 0 } });
  await wait(1500);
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
  for (const w0 = Date.now(); Date.now() - w0 < 60000;) { r = await state(); if (r.health < 100 || r.clock - t5 > 4) break; await page.waitForTimeout(50); }
  check('pursuit: caught, health 65', r.health === 65, r);
  r = await state();
  check('... guard still in pursuit', r.state === 'pursuit', r);

  // 6. Break the line of sight and get away (bedroom 2 is > 4 C of path from the last seen point): pursuit -> search -> alert
  await setup({ flash: false, player: { x: -200, y: 640, face: Math.PI }, guard: { x: 180, y: 120, face: Math.PI / 2 }, state: 'pursuit' });
  await page.evaluate(() => { const g = window.game.scene.getScene('Game').guard; g.lastSeen = { x: 180, y: 220 }; g.seenAgo = 0; });
  r = await waitFor(['search'], 5);
  check('lost sight: search', r.after !== null, r);
  await page.screenshot({ path: path.join(outDir, '15_search.png') });
  const icon = () => page.evaluate(() => window.__controls.guardIcon && window.__controls.guardIcon.kind);
  await wait(2000);
  r = { state: (await state()).state, icon: await icon() };
  check('... searching out of sight: no icon through the walls', r.state === 'search' && r.icon === null, r);
  r = await waitFor(['alert'], 16);
  check('... then alert', r.after !== null && r.after > 3, r);

  // 7. Three catches -> health 0 -> back to the checkpoint
  await setup({ flash: true, player: { x: 180, y: 300, face: -Math.PI / 2 }, guard: { x: 180, y: 240, face: Math.PI / 2 }, state: 'pursuit' });
  await page.evaluate(() => { window.__controls.health = 30; });
  const t7 = (await state()).clock;
  for (const w0 = Date.now(); Date.now() - w0 < 60000;) { r = await state(); if (r.health === 100 || r.clock - t7 > 4) break; await page.waitForTimeout(50); }
  const pl = await page.evaluate(() => { const p = window.game.scene.getScene('Game').player; return { x: Math.round(p.x), y: Math.round(p.y) }; });
  check('health 0: back to the checkpoint, health 100, guard patrolling', r.health === 100 && r.state === 'patrol' && pl.x === 180 && pl.y === 690, { ...r, player: pl });

  // 8. Walk into a guard that stands still and ignores the player: still solid
  await setup({ flash: true, player: { x: 180, y: 520, face: -Math.PI / 2 }, guard: { x: 180, y: 340, face: Math.PI / 2 } });
  await page.evaluate(() => { window.game.scene.getScene('Game').guard.frozen = true; });
  await hold(['KeyW'], 3000);
  const b = await page.evaluate(() => { const s = window.game.scene.getScene('Game'); return { py: Math.round(s.player.y), gy: Math.round(s.guard.y) }; });
  check('walk into a frozen guard: blocked', b.py - b.gy >= 41, b);

  // ---- Phase 2B: sound (path distance), crouch, sprint, stamina
  const walk = async (o, keys, ms) => { await setup(o); await wait(300); await hold(keys, ms); await wait(400); return state(); };
  // guard in the living room facing east (the player is behind it, out of sight), player in the corridor
  const corridor = { flash: false, player: { x: 180, y: 430, face: -Math.PI / 2 }, guard: { x: 330, y: 300, face: 0 } };

  // 9. One quiet step only makes the guard turn its head; a few in a row make it suspicious
  await setup(corridor);
  r = await page.evaluate(() => { const g = window.game.scene.getScene('Game').guard; g.hear({ x: 180, y: 430 }, 20, 200); return { state: g.state, meter: Math.round(g.meter) }; });
  check('one walking step heard: only a glance (still patrolling, meter 20)', r.state === 'patrol' && r.meter === 20, r);
  await setup(corridor); await wait(300);
  await page.keyboard.down('KeyW');
  r = await waitFor(['suspicious', 'investigating', 'pursuit'], 1.5);   // the first reaction: what comes later depends on where the walk ends
  await page.keyboard.up('KeyW');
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
  await wait(1800);
  r = await page.evaluate(() => { const s = window.game.scene.getScene('Game'); window.__controls.joyY = 0; return { state: s.guard.state, rings: s.noiseRings.length, y: Math.round(s.player.y) }; });
  check('very slow walk: no footstep sounds, not heard', r.state === 'patrol' && r.rings === 0 && r.y < 425, r);

  // 15. Crouched behind a crate, in the guard's beam: hidden. Standing at the same spot: seen.
  const crate = { flash: false, player: { x: 650, y: 545, face: -Math.PI / 2 }, guard: { x: 650, y: 700, face: -Math.PI / 2 } };
  await setup({ ...crate, crouch: true });
  await wait(1500);
  r = await state();
  check('crouched behind a crate, in the beam: hidden', r.state === 'patrol' && r.meter === 0, r);
  await page.screenshot({ path: path.join(outDir, '19_cover.png') });
  await setup(crate);
  r = await waitFor(['suspicious', 'pursuit'], 2);
  check('standing at the same spot: seen', r.after !== null, r);

  // 16. Without the flashlight: a dark silhouette of the guard anywhere in the line of sight
  const sil = async (gy, flash = false) => {
    await setup({ flash, player: { x: 180, y: 640, face: flash ? -Math.PI / 2 : Math.PI / 2 }, guard: { x: 180, y: gy, face: -Math.PI / 2 } });
    await page.evaluate(() => { window.game.scene.getScene('Game').guard.frozen = true; });
    await wait(800);
    return page.evaluate(() => { const s = window.game.scene.getScene('Game'); return { alpha: +s.guard.alpha.toFixed(2), lit: +s.guardLit.toFixed(2), glare: s.glare.visible }; });
  };
  r = await sil(440);
  check('guard 200 u away in the dark: opaque silhouette and lamp', r.alpha > 0.8 && r.lit < 0.05 && r.glare, r);
  await page.screenshot({ path: path.join(outDir, '20_silhouette.png') });
  r = await sil(240);
  check('guard 400 u away in the line of sight: still a silhouette', r.alpha > 0.9 && r.lit < 0.05 && r.glare, r);
  // the guard goes behind a wall: hidden, and a ghost stays where it was last seen, then fades
  const ghost = () => page.evaluate(() => { const s = window.game.scene.getScene('Game'); return { alpha: +s.guard.alpha.toFixed(2), t: +s.ghost.t.toFixed(1), x: Math.round(s.ghost.x), y: Math.round(s.ghost.y) }; });
  await page.evaluate(() => { const g = window.game.scene.getScene('Game').guard; g.x = 800; g.y = -100; });
  await wait(500);
  r = await ghost();
  check('guard behind walls: hidden, ghost at the last seen place', r.alpha < 0.05 && r.t > 2.5 && r.x === 180 && r.y === 240, r);
  await wait(4000);
  r = await ghost();
  check('... the ghost is gone after 4 s', r.t === 0, r);
  r = await sil(440, true);
  check('guard 200 u away in the player\'s beam: fully lit', r.alpha > 0.95 && r.lit > 0.95, r);

  // 17. The edge of the guard's beam fills the meter more slowly than its middle (check 1: under a second)
  await setup({ flash: false, player: { x: 459, y: 354, face: Math.PI }, guard: { x: 330, y: 300, face: 0 } });
  r = await waitFor(['pursuit'], 4);
  check('at the edge of the guard beam (140 u): pursuit, but later than in the middle', r.after !== null && r.after > 0.8 && r.after < 2.2, r);

  // 18. The player's flashlight on the guard's back: noticed
  await setup({ flash: true, player: { x: 180, y: 640, face: -Math.PI / 2 }, guard: { x: 180, y: 440, face: -Math.PI / 2 } });
  r = await waitFor(['suspicious', 'investigating', 'pursuit'], 3);
  check('flashlight on the guard\'s back (200 u): noticed', r.after !== null, r);

  // 19. Joystick: a touch far from the ring starts from zero (no sprint); a small push is inside the dead zone
  await setup({ flash: false, player: { x: -200, y: 450, face: 0 }, guard: { x: 800, y: -100, face: 0 } });
  const joy = () => page.evaluate(() => { const c = window.__controls; return { x: +c.joyX.toFixed(2), y: +c.joyY.toFixed(2), sprint: c.sprint }; });
  await page.mouse.move(450, 300); await page.mouse.down();
  const j0 = await joy();
  await page.mouse.move(456, 300); const j1 = await joy();
  await page.mouse.move(500, 300); const j2 = await joy();
  await page.mouse.move(600, 300); const j3 = await joy();
  await page.mouse.up();
  check('touch far from the ring: starts at zero, no sprint', j0.x === 0 && j0.y === 0 && !j0.sprint, j0);
  check('6 px push: inside the dead zone', j1.x === 0, j1);
  check('50 px push: partial walk, no sprint', j2.x > 0.3 && j2.x < 0.6 && !j2.sprint, j2);
  check('150 px push: sprint', j3.x === 1 && j3.sprint, j3);

  // ---- Phase 2C: bottles, wardrobes, key and exit
  const ctl = () => page.evaluate(() => { const c = window.__controls, s = window.game.scene.getScene('Game');
    return { label: c.interactLabel, bottles: c.bottles, hidden: c.hidden, hasKey: c.hasKey, won: !!c.won, health: c.health, objective: c.objective, shards: s.mission.shards, msg: c.message,
      px: Math.round(s.player.x), py: Math.round(s.player.y), state: s.guard.state }; });
  const press = async () => { await page.keyboard.press('KeyE'); await wait(150); };

  // 17. Pick up a bottle
  await setup({ flash: true, player: { x: 0, y: 285, face: -Math.PI / 2 }, guard: { x: 800, y: -100, face: 0 } });
  await wait(200);
  let c = await ctl();
  check('next to a bottle: button says AMBIL', c.label === 'AMBIL', c);
  await press();
  c = await ctl();
  check('... picked up: 1 bottle', c.bottles === 1, c);

  // 18. A bottle thrown into the kitchen breaks and the guard in the living room comes to look
  await setup({ flash: false, bottles: 1, player: { x: 180, y: 40, face: 0 }, guard: { x: 450, y: 330, face: 0 } });
  await page.evaluate(() => { Object.assign(window.__controls.aim, { active: true, dx: 1, dy: 0, k: 0.62, cancel: false }); });
  await wait(300);
  await page.screenshot({ path: path.join(outDir, '21_throw_aim.png') });
  await page.evaluate(() => { const c = window.__controls; c.aim.active = false; c.throwNow = true; });
  r = await waitFor(['investigating'], 3);
  c = await ctl();
  check('thrown bottle breaks: 0 bottles, glass on the floor, guard investigates', r.after !== null && c.bottles === 0 && c.shards >= 1, { ...r, ...c });
  await wait(1500);
  r = await state();
  check('... the guard goes toward the kitchen', r.gy < 300, r);

  // 19. Hidden in a wardrobe the guard didn't see: not noticed, even facing it with the flashlight
  const ward = await page.evaluate(() => window.game.scene.getScene('Game').mission.hideSpots.filter((w) => w.kind === 'wardrobe').map((w) => w.front));
  const wb = ward.find((f) => f.x > 700 && f.y > 200 && f.y < 400);   // bedroom wardrobe
  await setup({ flash: true, player: { x: wb.x, y: wb.y, face: 0 }, guard: { x: 690, y: 150, face: -Math.PI / 2 } });
  await wait(150);
  c = await ctl();
  check('in front of a wardrobe: button says SEMBUNYI', c.label === 'SEMBUNYI', c);
  // the wardrobe rocks a little when the player gets in, then settles
  const wobble = () => page.evaluate(() => { const s = window.game.scene.getScene('Game'), w = s.mission.hideSpots.find((h) => h.kind === 'wardrobe' && h.front.x > 700 && h.front.y > 200);
    return { rot: +s.propImgs.get(w.prop).at(-1).rotation.toFixed(4), base: w.prop.rot }; });
  await page.keyboard.press('KeyE');
  let maxRock = 0;
  const t19 = (await state()).clock;
  for (const w0 = Date.now(); Date.now() - w0 < 20000 && (await state()).clock - t19 < 0.5;) {
    const wr = await wobble(); maxRock = Math.max(maxRock, Math.abs(wr.rot - wr.base)); await page.waitForTimeout(10);
  }
  check('getting in: the wardrobe rocks a little', maxRock > 0.002 && maxRock <= 0.036, { maxRock });
  await page.evaluate(([x, y]) => { const g = window.game.scene.getScene('Game').guard; g.face = Math.atan2(y - g.y, x - g.x); }, [wb.x, wb.y]);
  await wait(1500);
  r = await state(); c = await ctl();
  check('hidden, unseen: the guard looking at the wardrobe notices nothing', c.hidden && r.state === 'patrol' && r.meter === 0, { ...r, ...c });
  const wr = await wobble();
  check('... and the wardrobe is still again', wr.rot === wr.base, wr);
  const vig = await page.evaluate(() => { const v = window.game.scene.getScene('UI').hideVignette; return { visible: v.visible, alpha: +v.alpha.toFixed(2) }; });
  check('... soft dark edges (vignette image) while hiding', vig.visible && vig.alpha === 1, vig);
  await page.screenshot({ path: path.join(outDir, '22_wardrobe.png') });
  await press();
  c = await ctl();
  check('... KELUAR leaves the wardrobe', !c.hidden, c);

  // 19b. Under the bed (bedroom): SEMBUNYI from the side of the bed, safe when not seen
  const bed = await page.evaluate(() => window.game.scene.getScene('Game').mission.hideSpots.filter((w) => w.kind === 'bed').map((w) => w.front).find((f) => f.x > 600));
  await setup({ flash: true, player: { x: bed.x, y: bed.y, face: 0 }, guard: { x: 680, y: 330, face: Math.PI / 2 } });
  await wait(150);
  c = await ctl();
  check('next to the bed: button says SEMBUNYI', c.label === 'SEMBUNYI', c);
  await press();
  await page.evaluate(([x, y]) => { const g = window.game.scene.getScene('Game').guard; g.face = Math.atan2(y - g.y, x - g.x); }, [bed.x, bed.y]);
  await wait(1500);
  r = await state(); c = await ctl();
  check('under the bed, unseen: the guard notices nothing', c.hidden && /ranjang/.test(c.msg) && r.state === 'patrol' && r.meter === 0, { ...r, ...c });
  await page.screenshot({ path: path.join(outDir, '24_bed.png') });
  await press();
  c = await ctl();
  check('... KELUAR comes out from under the bed', !c.hidden, c);

  // 20. Seen getting in: the guard comes and pulls the player out
  await setup({ flash: true, player: { x: wb.x, y: wb.y, face: 0 }, guard: { x: wb.x - 160, y: wb.y - 40, face: 0.25 }, state: 'pursuit' });
  await wait(100);
  await press();
  c = await ctl();
  check('seen getting in: hidden, guard chasing', c.hidden && c.state === 'pursuit', c);
  const t20 = (await state()).clock;
  for (const w0 = Date.now(); Date.now() - w0 < 75000;) { c = await ctl(); r = await state(); if (c.health < 100 || r.clock - t20 > 5) break; await page.waitForTimeout(50); }
  check('... pulled out: health 65, not hidden', c.health === 65 && !c.hidden, c);

  // 21. The exit is locked without the key
  const door = await page.evaluate(() => window.game.scene.getScene('Game').mission.doorCentre());
  await setup({ flash: true, player: { x: door.x, y: door.y + 30, face: -Math.PI / 2 }, guard: { x: 800, y: 600, face: 0 } });
  await wait(150);
  c = await ctl();
  check('at the exit: button says KABUR', c.label === 'KABUR', c);
  await press();
  c = await ctl();
  check('... locked without the key', !c.won && /terkunci/.test(c.msg), c);

  // 22. Take the key: objective changes, checkpoint there; caught to 0 health -> back at the key spot with the key
  const key = await page.evaluate(() => { const k = window.game.scene.getScene('Game').mission.key; return { x: k.x, y: k.y }; });
  await setup({ flash: true, player: { x: key.x, y: key.y + 25, face: -Math.PI / 2 }, guard: { x: 800, y: 600, face: 0 } });
  await wait(150);
  await press();
  c = await ctl();
  check('key picked up: objective is the exit', c.hasKey && /Keluar/.test(c.objective), c);
  await setup({ flash: true, player: { x: 180, y: 300, face: -Math.PI / 2 }, guard: { x: 180, y: 240, face: Math.PI / 2 }, state: 'pursuit' });
  await page.evaluate(() => { window.__controls.health = 30; });
  const t22 = (await state()).clock;
  for (const w0 = Date.now(); Date.now() - w0 < 60000;) { c = await ctl(); r = await state(); if (c.health === 100 || r.clock - t22 > 4) break; await page.waitForTimeout(50); }
  check('health 0 after the key: back at the key checkpoint, key kept', c.health === 100 && c.hasKey && Math.hypot(c.px - key.x, c.py - key.y - 25) < 3, { ...c, key });

  // ---- Phase 3A: lit rooms, switches, the fuse panel (GDD 3.6)
  const lamp = () => page.evaluate(() => { const s = window.game.scene.getScene('Game'), L = s.lamps;
    return { living: L.lit(0), kitchen: L.lit(1), cut: L.cut, state: s.guard.state, label: window.__controls.interactLabel,
      act: +window.game.scene.getScene('UI').actBtn.alpha.toFixed(2), clock: s.clock }; });
  // 24. Same spot as check 2 (dark, outside the beam, 150 u: not noticed), but the living room is lit
  await setup({ flash: false, lit: true, player: { x: 440, y: 330, face: Math.PI }, guard: { x: 330, y: 430, face: 0 } });
  r = await waitFor(['suspicious', 'investigating', 'pursuit'], 2);
  check('lit room, outside the beam, 150 u, flashlight off: noticed', r.after !== null && r.after < 1.2, r);
  // 25. The lit room shows the guard in full (not as a silhouette)
  await setup({ flash: false, lit: true, player: { x: 300, y: 470, face: -Math.PI / 2 }, guard: { x: 500, y: 300, face: 0, frozen: true } });
  await wait(600);
  const gl = await page.evaluate(() => +window.game.scene.getScene('Game').guardLit.toFixed(2));
  check('guard in a lit room in sight: fully lit', gl > 0.95, { guardLit: gl });
  // 26. Nothing in reach: no AKSI button. Next to the living room switch: MATIKAN, it switches the lamp off
  await setup({ flash: false, lit: true, player: { x: -200, y: 450, face: 0 }, guard: { x: 800, y: -100, face: 0 } });
  await wait(400);
  let lp = await lamp();
  check('nothing in reach: AKSI is hidden', lp.label === '' && lp.act === 0, lp);
  await setup({ flash: false, lit: true, player: { x: 238, y: 318, face: -0.5 }, guard: { x: 800, y: -100, face: 0 } });
  await wait(400);
  lp = await lamp();
  check('next to the switch: AKSI shows MATIKAN', lp.label === 'MATIKAN' && lp.act > 0.9, lp);
  await press();
  lp = await lamp();
  check('... the living room goes dark', !lp.living && lp.kitchen, lp);
  // 27. The guard sees the dark living room: suspicious, walks to the switch and turns it back on
  await setup({ flash: false, lit: true, player: { x: -200, y: 450, face: 0 }, guard: { x: 470, y: 330, face: Math.PI } });
  await page.evaluate(() => window.game.scene.getScene('Game').lamps.setLamp(0, false));
  r = await waitFor(['investigating'], 1.5);
  check('guard sees a lamp that should be on is off: goes to check', r.after !== null, r);
  let t0 = (await state()).clock;
  for (const w0 = Date.now(); Date.now() - w0 < 90000;) { lp = await lamp(); if (lp.living || lp.clock - t0 > 12) break; await page.waitForTimeout(80); }
  check('... and switches it back on', lp.living, { ...lp, after: +(lp.clock - t0).toFixed(1) });
  // 28. Pulling the fuse: every lamp off; the guard goes to the panel and puts the power back
  await setup({ flash: false, lit: true, player: { x: 650, y: -112, face: -Math.PI / 2 }, guard: { x: 470, y: 330, face: Math.PI } });
  await wait(300);
  lp = await lamp();
  check('at the fuse panel: AKSI shows SEKRING', lp.label === 'SEKRING', lp);
  await press();
  await page.evaluate(() => { const s = window.game.scene.getScene('Game'); Object.assign(s.player, { x: -200, y: 450 }); });
  lp = await lamp();
  check('... power cut: both rooms dark', lp.cut && !lp.living && !lp.kitchen, lp);
  t0 = (await state()).clock;
  for (const w0 = Date.now(); Date.now() - w0 < 150000;) { lp = await lamp(); if (!lp.cut || lp.clock - t0 > 25) break; await page.waitForTimeout(80); }
  check('... the guard walks to the panel and restores the power', !lp.cut && lp.living && lp.kitchen, { ...lp, after: +(lp.clock - t0).toFixed(1) });
  // 28b. GDD 3.7: what the HUD says about the player's visibility, the doorway spill, the memory of lit rooms
  const expo = () => page.evaluate(() => window.__controls.exposure);
  await setup({ flash: false, lit: true, player: { x: 180, y: 520, face: -Math.PI / 2 }, guard: { x: 800, y: -100, face: 0 } });
  await wait(200);
  const e1 = await expo();
  await page.evaluate(() => { window.__controls.flashlight = true; });
  await wait(200);
  const e2 = await expo();
  await setup({ flash: false, lit: true, player: { x: 400, y: 330, face: 0 }, guard: { x: 800, y: -100, face: 0 } });
  await wait(200);
  const e3 = await expo();
  check('HUD visibility: dark, flashlight, lit room', e1 === 'gelap' && e2 === 'senter' && e3 === 'terang', { e1, e2, e3 });
  const spill = await page.evaluate(() => { const L = window.game.scene.getScene('Game').lamps; return { near: L.litAt(228, 340), far: L.litAt(208, 340) }; });
  check('doorway spill: lit 12 u out of the living room door, not 32 u', spill.near && !spill.far, spill);
  const seen0 = await page.evaluate(() => window.game.scene.getScene('Game').lamps.seen[0]);
  await setup({ flash: false, lit: true, player: { x: 420, y: 640, face: 0 }, guard: { x: 800, y: -100, face: 0 } });
  await page.evaluate(() => window.game.scene.getScene('Game').lamps.setLamp(0, false));
  await wait(300);
  const seen1 = await page.evaluate(() => window.game.scene.getScene('Game').lamps.seen[0]);
  await setup({ flash: false, lit: true, player: { x: 400, y: 330, face: 0 }, guard: { x: 800, y: -100, face: 0 } });
  await page.evaluate(() => window.game.scene.getScene('Game').lamps.setLamp(0, false));
  await wait(300);
  const seen2 = await page.evaluate(() => window.game.scene.getScene('Game').lamps.seen[0]);
  check('memory of the living room: lit when seen, stays lit out of sight, dark once seen dark', seen0 === true && seen1 === true && seen2 === false, { seen0, seen1, seen2 });
  // no switch without power
  await page.evaluate(() => window.game.scene.getScene('Game').lamps.setCut(true));
  await setup({ flash: false, lit: true, player: { x: 238, y: 318, face: -0.5 }, guard: { x: 800, y: -100, face: 0, frozen: true } });
  await page.evaluate(() => { const s = window.game.scene.getScene('Game'); s.guard.frozen = true; s.lamps.setCut(true); });
  await wait(300);
  lp = await lamp();
  check('fuse pulled: the switch is not offered', lp.label === '', lp);

  // 29. Blackout (contract condition): everything dark, nobody comes to fix it, no fuse to pull
  await setup({ flash: false, lit: false, player: { x: 650, y: -112, face: -Math.PI / 2 }, guard: { x: 470, y: 330, face: Math.PI } });
  await wait(1500);
  lp = await lamp(); r = await state();
  check('blackout: no lamps, the guard keeps patrolling, the panel does nothing', !lp.living && !lp.kitchen && r.state === 'patrol' && lp.label === '', { ...lp, ...r });

  // 23. With the key at the exit: out
  await setup({ flash: true, player: { x: door.x, y: door.y + 30, face: -Math.PI / 2 }, guard: { x: 800, y: 600, face: 0 } });
  await wait(150);
  await press();
  await page.waitForTimeout(400);
  c = await ctl();
  check('with the key at the exit: mission complete', c.won, c);
  await page.screenshot({ path: path.join(outDir, '23_escaped.png') });

  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no page errors');
  console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
  await browser.close(); server.close();
  process.exit(failed || errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
