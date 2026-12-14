import * as Phaser from 'phaser';
import { assetUrls } from '../assets';
import { controls } from '../controls';
import { advanceGait, newGait } from '../gait';
import { Guard, GUARD, type Senses } from '../guard';
import { NavGrid, type Vec } from '../nav';
import { CharacterRig } from '../rig';
import { bounds, floorTile, playerStart, props, rooms, walls, type Rect } from '../level';
import {
  angleDiff, circlePolygon, conePolygon, pointInPolygon, segmentsFromRects, type Seg,
} from '../visibility';

// ---- tuning (GDD 3.1 / 3.2 / 4.2; C = character width = 64 units) ----
const VIEW_AREA = 731 * 411;          // world area visible on screen (mockup v3, 16:9)
const PLAYER_RADIUS = 20;
const GUARD_RADIUS = GUARD.radius;
const WALK_SPEED = 200;               // units/s (~3.1 C/s)
const TURN_SPEED = 12;                // rad/s
const ACCEL_TAU = 0.05;               // s: start/stop take ~0.15 s instead of being instant
const PEEK_DISTANCE = 140;            // camera shift while looking around (~2.2 C)
const LIGHT_NEAR = 55;
const NEAR_BRIGHTNESS = 0.72;         // near radius is dimmer than the flashlight beam
const CONE_HALF = 0.26;
const CONE_RANGE = 380;
// caught (GDD 5.3)
const CATCH_DAMAGE = 35;
const IMMUNE_TIME = 1.5;
const KNOCKBACK = 60;                 // distance the player is pushed away when caught
const KNOCK_TAU = 0.1;
// the guard's beam seen through the fog (GDD 5.5)
const SIGHT_RANGE = 1100;
const GUARD_BEAM_ALPHA = 0.3;
const BEAM_SCALE = 0.25;
const HEARING_RANGE = 384;            // 6 C: footprints of unseen guards
const FOOTPRINT_LIFE = 3.2;
const FOG_SCALE = 0.5;
const EXPLORED_REVEAL = 0.5;          // how much an explored area is uncovered (0..1)

const D = { floor: 0, prop: 10, guard: 20, warm: 25, fog: 30, guardBeam: 31, trace: 35, wall: 40, player: 45, marker: 50 };

type Footprint = { x: number; y: number; dir: number; age: number };

export class GameScene extends Phaser.Scene {
  private segs: Seg[] = [];
  private blockers: Rect[] = [];
  private player = { ...playerStart, vx: 0, vy: 0, kx: 0, ky: 0, moveDir: playerStart.face, gait: newGait(), immune: 0 };
  private playerRig!: CharacterRig;
  private guardRig!: CharacterRig;
  private nav!: NavGrid;
  private guard!: Guard;
  private icon!: Phaser.GameObjects.Graphics;
  private iconText!: Phaser.GameObjects.Text;
  private alertArrow!: Phaser.GameObjects.Graphics;
  private nearG!: Phaser.GameObjects.Graphics;
  private coneG!: Phaser.GameObjects.Graphics;
  private warm!: Phaser.GameObjects.Graphics;
  private fog!: Phaser.GameObjects.RenderTexture;
  private explored!: Phaser.GameObjects.RenderTexture;
  private light!: Phaser.GameObjects.RenderTexture;
  private beamFade!: Phaser.GameObjects.Image;
  private traceG!: Phaser.GameObjects.Graphics;
  private footprints: Footprint[] = [];
  private nearPoly: number[] = [];
  private conePoly: number[] = [];
  private lightSamples: Vec[] = [];
  private sightG!: Phaser.GameObjects.Graphics;
  private outside!: Phaser.GameObjects.RenderTexture;    // everything the player can't see (walls in the way)
  private guardBeamG!: Phaser.GameObjects.Graphics;
  private guardBeam!: Phaser.GameObjects.RenderTexture;
  private lastLight = { x: NaN, y: NaN, face: NaN, on: true };
  private peek = { x: 0, y: 0 };
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private clock = 0;

  constructor() { super('Game'); }

  preload() {
    for (const [key, url] of Object.entries(assetUrls)) this.load.image(key, url);
  }

  create() {
    this.segs = segmentsFromRects(walls);
    this.cameras.main.setBackgroundColor('#060606');

    // floors
    for (const r of rooms) {
      const tex = this.textures.get(r.floor).getSourceImage() as HTMLImageElement;
      this.add.tileSprite(r.x, r.y, r.w, r.h, r.floor).setOrigin(0).setTileScale(floorTile[r.floor] / tex.width).setDepth(D.floor);
    }

    // furniture (+ collision boxes, rugs excluded)
    this.blockers = [...walls];
    for (const p of props) {
      const src = this.textures.get(p.sprite).getSourceImage() as HTMLImageElement;
      const h = (p.w * src.height) / src.width;
      if (!p.flat) this.add.image(p.x + 4, p.y + 5, p.sprite).setDisplaySize(p.w, h).setRotation(p.rot)
        .setTint(0x000000).setTintMode(Phaser.TintModes.FILL).setAlpha(0.45).setDepth(D.prop - 1);
      this.add.image(p.x, p.y, p.sprite).setDisplaySize(p.w, h).setRotation(p.rot).setDepth(p.flat ? D.prop - 2 : D.prop);
      if (!p.flat) {
        const sideways = Math.abs(Math.sin(p.rot)) > 0.7;
        const bw = (sideways ? h : p.w) * 0.85, bh = (sideways ? p.w : h) * 0.85;
        this.blockers.push({ x: p.x - bw / 2, y: p.y - bh / 2, w: bw, h: bh });
      }
    }

    // guard AI on a navigation grid (walls + furniture grown by the guard's radius)
    this.nav = new NavGrid(bounds, this.blockers, GUARD_RADIUS + 2);
    this.guard = new Guard(this.nav, this.segs);

    // characters: 2D rigs (src/rig.ts)
    this.playerRig = new CharacterRig(this, 'P', D.player, { item: 'I1_flashlight' });
    this.guardRig = new CharacterRig(this, 'G', D.guard, { item: 'I1_flashlight', radio: true });
    this.icon = this.add.graphics().setDepth(D.marker);
    this.iconText = this.add.text(0, 0, '?', { fontFamily: 'sans-serif', fontStyle: '800', fontSize: '22px', color: '#c9a14a' })
      .setOrigin(0.5).setDepth(D.marker + 0.1).setVisible(false).setResolution(2);
    this.alertArrow = this.add.graphics().setDepth(D.marker);

    // walls
    const wg = this.add.graphics().setDepth(D.wall);
    wg.fillStyle(0x040506, 1);
    for (const w of walls) wg.fillRect(w.x, w.y, w.w, w.h);

    // light + fog of war (all render textures cover the level bounds at half resolution)
    this.nearG = this.make.graphics({}, false);
    this.coneG = this.make.graphics({}, false);
    this.warm = this.add.graphics().setDepth(D.warm).setBlendMode(Phaser.BlendModes.ADD);
    const fw = Math.ceil(bounds.w * FOG_SCALE), fh = Math.ceil(bounds.h * FOG_SCALE);
    const setupRT = (rt: Phaser.GameObjects.RenderTexture, scale = FOG_SCALE) => {
      rt.setOrigin(0).setPosition(bounds.x, bounds.y).setScale(1 / scale);
      rt.camera.setZoom(scale).centerOn(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
      return rt;
    };
    this.explored = setupRT(this.make.renderTexture({ width: fw, height: fh }, false)).setAlpha(EXPLORED_REVEAL);
    this.light = setupRT(this.make.renderTexture({ width: fw, height: fh }, false));
    this.fog = setupRT(this.add.renderTexture(0, 0, fw, fh)).setDepth(D.fog);
    if (this.renderer.type === Phaser.WEBGL) {
      this.fog.enableFilters();
      this.fog.filters!.internal.addBlur(0, 2, 2, 1);
    }
    this.beamFade = this.make.image({ key: this.makeBeamFadeTexture(), add: false });
    // the guard's beam, drawn above the fog where the player has a line of sight to the lit floor
    this.sightG = this.make.graphics({}, false);
    // (quarter resolution: it is soft anyway, and it is redrawn every frame)
    const bw = Math.ceil(bounds.w * BEAM_SCALE), bh = Math.ceil(bounds.h * BEAM_SCALE);
    this.outside = setupRT(this.make.renderTexture({ width: bw, height: bh }, false), BEAM_SCALE);
    this.guardBeamG = this.make.graphics({}, false);
    this.guardBeam = setupRT(this.add.renderTexture(0, 0, bw, bh), BEAM_SCALE).setDepth(D.guardBeam)
      .setBlendMode(Phaser.BlendModes.ADD).setAlpha(GUARD_BEAM_ALPHA);
    if (this.renderer.type === Phaser.WEBGL) {
      this.guardBeam.enableFilters();
      this.guardBeam.filters!.internal.addBlur(0, 1, 1, 1);
    }
    this.traceG = this.add.graphics().setDepth(D.trace);

    // camera
    const cam = this.cameras.main;
    cam.setBounds(bounds.x, bounds.y, bounds.w, bounds.h);
    cam.startFollow(this.player, false, 0.15, 0.15);
    const fitZoom = () => cam.setZoom(Math.sqrt((this.scale.width * this.scale.height) / VIEW_AREA));
    fitZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, fitZoom);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, fitZoom));

    // keyboard (desktop testing)
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,F') as Record<string, Phaser.Input.Keyboard.Key>;
    this.keys.F.on('down', () => { controls.flashlight = !controls.flashlight; });

    this.updateCharacters();
    this.scene.launch('UI');
  }

  /**
   * Erased from the light mask: 0 near the player, rising toward the end of the beam,
   * so the flashlight fades out instead of ending in a hard edge. It only ever reduces light,
   * so it can't darken anything outside the lit area.
   */
  private makeBeamFadeTexture(): string {
    const key = 'beamFade', size = Math.ceil(CONE_RANGE * 2 * FOG_SCALE);
    if (this.textures.exists(key)) return key;
    const tex = this.textures.createCanvas(key, size, size)!;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.35, 'rgba(0,0,0,0)');
    g.addColorStop(0.75, 'rgba(0,0,0,0.3)');
    g.addColorStop(1, 'rgba(0,0,0,0.7)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    tex.refresh();
    return key;
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.clock += dt;
    controls.clock = this.clock;
    this.updatePlayer(dt);
    this.updateGuard(dt);
    this.separatePlayerFromGuard();
    this.updateLightAndFog();
    this.updateGuardBeam();
    this.updateDetection();
    this.updateCharacters(dt);
    this.updateTrace(dt);
  }

  private updatePlayer(dt: number) {
    const k = this.keys;
    let mx = controls.joyX, my = controls.joyY;
    const kx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const ky = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    if (kx || ky) { const n = Math.hypot(kx, ky); mx = kx / n; my = ky / n; }
    const mag = Math.min(1, Math.hypot(mx, my));
    const p = this.player;
    // velocity eases toward the joystick target, so starts and stops aren't instant
    const ease = 1 - Math.exp(-dt / ACCEL_TAU);
    p.vx += (mx * WALK_SPEED - p.vx) * ease;
    p.vy += (my * WALK_SPEED - p.vy) * ease;
    if (Math.hypot(p.vx, p.vy) < 2 && mag < 0.05) { p.vx = 0; p.vy = 0; }
    const x0 = p.x, y0 = p.y;
    // knockback after being caught: decays quickly, adds to the walking velocity
    const kd = Math.exp(-dt / KNOCK_TAU);
    if (Math.abs(p.kx) + Math.abs(p.ky) < 2) { p.kx = 0; p.ky = 0; }
    if (p.vx || p.vy || p.kx || p.ky) {
      p.x += (p.vx + p.kx) * dt;
      p.y += (p.vy + p.ky) * dt;
      p.kx *= kd; p.ky *= kd;
      for (let i = 0; i < 2; i++) this.resolveCollisions(p, PLAYER_RADIUS);
    }
    p.immune = Math.max(0, p.immune - dt);
    const moved = Math.hypot(p.x - x0, p.y - y0);
    advanceGait(p.gait, moved, dt, Math.min(1, Math.hypot(p.vx, p.vy) / WALK_SPEED));
    // direction of travel for the legs: it differs from the facing while the look drag is held
    if (moved / dt > 10) p.moveDir = Math.atan2(p.y - y0, p.x - x0);

    // facing: the look drag (right side) wins over the walking direction
    const lookMag = Math.hypot(controls.lookX, controls.lookY);
    let target: number | null = null;
    if (controls.lookActive && lookMag > 0.15) target = Math.atan2(controls.lookY, controls.lookX);
    else if (mag > 0.05) target = Math.atan2(my, mx);
    if (target !== null) p.face += Phaser.Math.Clamp(angleDiff(target, p.face), -TURN_SPEED * dt, TURN_SPEED * dt);

    // camera peek toward the look direction
    const want = controls.lookActive ? { x: controls.lookX * PEEK_DISTANCE, y: controls.lookY * PEEK_DISTANCE } : { x: 0, y: 0 };
    const k2 = 1 - Math.exp(-dt * 6);
    this.peek.x += (want.x - this.peek.x) * k2;
    this.peek.y += (want.y - this.peek.y) * k2;
    this.cameras.main.setFollowOffset(-this.peek.x, -this.peek.y);
  }

  private resolveCollisions(p: { x: number; y: number }, r: number) {
    for (const b of this.blockers) {
      const cx = Phaser.Math.Clamp(p.x, b.x, b.x + b.w), cy = Phaser.Math.Clamp(p.y, b.y, b.y + b.h);
      const dx = p.x - cx, dy = p.y - cy, d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        p.x += (dx / d) * (r - d); p.y += (dy / d) * (r - d);
      } else {
        // centre inside the box: push out along the shortest axis
        const left = p.x - b.x, right = b.x + b.w - p.x, top = p.y - b.y, bottom = b.y + b.h - p.y;
        const m = Math.min(left, right, top, bottom);
        if (m === left) p.x = b.x - r; else if (m === right) p.x = b.x + b.w + r;
        else if (m === top) p.y = b.y - r; else p.y = b.y + b.h + r;
      }
    }
  }

  /** The guard is solid: push the player out of the guard's circle, then out of walls again. */
  private separatePlayerFromGuard() {
    const p = this.player, g = this.guard;
    const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy), min = PLAYER_RADIUS + GUARD_RADIUS;
    if (d >= min) return;
    const nx = d > 1e-3 ? dx / d : Math.cos(g.face + Math.PI), ny = d > 1e-3 ? dy / d : Math.sin(g.face + Math.PI);
    p.x = g.x + nx * min; p.y = g.y + ny * min;
    for (let i = 0; i < 2; i++) this.resolveCollisions(p, PLAYER_RADIUS);
  }

  private updateGuard(dt: number) {
    const p = this.player, g = this.guard;
    const senses: Senses = {
      player: { x: p.x, y: p.y }, playerRadius: PLAYER_RADIUS,
      flashlight: controls.flashlight, crouch: false,
      lightSamples: this.lightSamples, immune: p.immune > 0,
    };
    const ev = g.update(dt, senses);
    if (ev.planted) this.footprints.push({ ...ev.planted, age: 0 });
    if (ev.caught) this.onCaught();
  }

  /** GDD 5.3: lose health, get pushed away and a short time to escape. Health 0: back to the checkpoint. */
  private onCaught() {
    const p = this.player, g = this.guard;
    controls.health = Math.max(0, controls.health - CATCH_DAMAGE);
    controls.caughtAt = this.clock;
    if (controls.health <= 0) { this.toCheckpoint(); return; }
    const a = Math.atan2(p.y - g.y, p.x - g.x);
    p.kx = Math.cos(a) * (KNOCKBACK / KNOCK_TAU); p.ky = Math.sin(a) * (KNOCKBACK / KNOCK_TAU);
    p.immune = IMMUNE_TIME;
    this.say(`TERTANGKAP!  −${CATCH_DAMAGE}`);
  }

  /** Phase 2A: the only checkpoint is the start of the level (GDD 16). */
  private toCheckpoint() {
    const p = this.player;
    Object.assign(p, { ...playerStart, vx: 0, vy: 0, kx: 0, ky: 0, moveDir: playerStart.face, immune: IMMUNE_TIME });
    p.gait = newGait();
    this.guard.reset();
    this.footprints = [];
    controls.health = 100;
    this.cameras.main.centerOn(p.x, p.y);
    this.say('Health habis. Kembali ke checkpoint.');
  }

  private say(text: string) { controls.message = text; controls.messageAt = this.clock; }

  private fillPoly(g: Phaser.GameObjects.Graphics, pts: number[], color: number, alpha: number) {
    if (pts.length < 6) return;
    g.fillStyle(color, alpha); g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fillPath();
  }

  private updateLightAndFog() {
    const p = this.player, on = controls.flashlight, last = this.lastLight;
    // only rebuild the light when it changed: saves the raycasts and four texture passes per frame
    if (Math.abs(p.x - last.x) < 0.3 && Math.abs(p.y - last.y) < 0.3 && Math.abs(p.face - last.face) < 0.004 && on === last.on) return;
    Object.assign(last, { x: p.x, y: p.y, face: p.face, on });

    this.nearPoly = circlePolygon(this.segs, p.x, p.y, LIGHT_NEAR, 96);
    this.conePoly = on ? conePolygon(this.segs, p.x, p.y, p.face, CONE_HALF, CONE_RANGE, 80) : [];
    this.lightSamples = this.sampleBeam(this.conePoly);
    // what the player could see if it were lit: for the guard's beam through the fog
    this.sightG.clear(); this.fillPoly(this.sightG, circlePolygon(this.segs, p.x, p.y, SIGHT_RANGE, 240), 0xffffff, 1);
    this.outside.clear().fill(0xffffff, 1).erase(this.sightG).render();
    this.nearG.clear(); this.fillPoly(this.nearG, this.nearPoly, 0xffffff, 1);
    this.coneG.clear(); this.fillPoly(this.coneG, this.conePoly, 0xffffff, 1);

    // warm tint: strong in the beam, faint in the near radius
    this.warm.clear();
    this.fillPoly(this.warm, this.nearPoly, 0xffd9a0, 0.035);
    this.fillPoly(this.warm, this.conePoly, 0xffd9a0, 0.13);

    // explored memory: everything that was ever lit
    this.explored.draw([this.nearG, this.coneG]).render();

    // light mask: near radius (dimmer) + beam (full), faded toward the end of the beam
    this.nearG.setAlpha(NEAR_BRIGHTNESS);
    this.beamFade.setPosition(p.x, p.y).setScale(1 / FOG_SCALE);
    this.light.clear().draw([this.nearG, this.coneG]).erase(this.beamFade).render();
    this.nearG.setAlpha(1);

    this.fog.clear().fill(0x05080c, 1).erase(this.explored).erase(this.light).render();
  }

  /**
   * Points lit by the player's flashlight that a guard could notice (GDD 5.1 A): along 9 rays of
   * the beam, on the floor halfway and at the far end, pulled 4 units off the wall they hit.
   */
  private sampleBeam(cone: number[]): Vec[] {
    if (cone.length < 6) return [];
    const ox = cone[0], oy = cone[1], n = (cone.length - 2) / 2, out: Vec[] = [];
    for (let k = 0; k < 9; k++) {
      const i = Math.round((k / 8) * (n - 1));
      const hx = cone[2 + i * 2], hy = cone[3 + i * 2], d = Math.hypot(hx - ox, hy - oy);
      if (d < 30) continue;
      const end = (d - 4) / d;
      out.push({ x: ox + (hx - ox) * end, y: oy + (hy - oy) * end }, { x: ox + (hx - ox) * 0.55, y: oy + (hy - oy) * 0.55 });
    }
    return out;
  }

  /** The guard's flashlight, visible through the fog wherever the player has a line of sight (GDD 5.5). */
  private updateGuardBeam() {
    const g = this.guard;
    const beam = conePolygon(this.segs, g.x, g.y, g.face, GUARD.beamHalf, GUARD.beamRange, 48);
    const warm = g.state === 'pursuit' ? 0xffb490 : 0xffd9a0;
    this.guardBeamG.clear(); this.fillPoly(this.guardBeamG, beam, warm, 1);
    this.beamFade.setPosition(g.x, g.y).setScale((1 / FOG_SCALE) * (GUARD.beamRange / CONE_RANGE));
    this.guardBeam.clear().draw(this.guardBeamG).erase(this.outside).erase(this.beamFade).erase(this.beamFade).render();
  }

  private inLight(x: number, y: number) {
    return pointInPolygon(this.nearPoly, x, y) || (this.conePoly.length > 0 && pointInPolygon(this.conePoly, x, y));
  }

  private updateDetection() {
    const p = this.player, g = this.guard;
    g.alpha = Phaser.Math.Linear(g.alpha, this.inLight(g.x, g.y) ? 1 : 0, 0.25);
    controls.seen = g.perception.sees;
    controls.pursuit = g.state === 'pursuit';

    // direction indicator: a red chevron next to the player, pointing at the guard that sees them
    const ar = this.alertArrow.clear();
    if (controls.seen) {
      const a = Math.atan2(g.y - p.y, g.x - p.x), c = Math.cos(a), s = Math.sin(a);
      const pulse = 0.65 + 0.35 * Math.sin(this.clock * 12);
      const at = (fwd: number, side: number) => ({ x: p.x + c * fwd - s * side, y: p.y + s * fwd + c * side });
      const tip = at(66, 0), l = at(48, -13), m = at(54, 0), r = at(48, 13);
      ar.fillStyle(0xd04a3f, pulse).lineStyle(2, 0x1a0505, 0.8 * pulse);
      ar.beginPath(); ar.moveTo(tip.x, tip.y); ar.lineTo(l.x, l.y); ar.lineTo(m.x, m.y); ar.lineTo(r.x, r.y); ar.closePath();
      ar.fillPath(); ar.strokePath();
    }
  }

  private updateCharacters(dt = 0) {
    const p = this.player, g = this.guard;
    this.playerRig.update(p.x, p.y, p.face, { gait: p.gait, flashlightUp: controls.flashlight, moveDir: p.moveDir, dt });
    // blink while the player can't be caught again
    this.playerRig.setAlpha(p.immune > 0 && Math.sin(this.clock * 30) > 0 ? 0.55 : 1);
    this.guardRig.update(g.x, g.y, g.face, { gait: g.gait, flashlightUp: true, dt });
    this.guardRig.setAlpha(g.alpha);
    this.drawGuardIcon();
  }

  /**
   * Icon above the guard, also shown in the fog (GDD 5.5): yellow "?" filling with the detection
   * meter, red "!" in pursuit, grey "?" while searching / alert.
   */
  private drawGuardIcon() {
    const g = this.guard, ic = g.icon(), gr = this.icon.clear();
    controls.guardIcon = ic ? { ...ic, x: g.x, y: g.y - 44 } : null;
    this.iconText.setVisible(!!ic);
    if (!ic) return;
    const x = g.x, y = g.y - 44;
    const col = ic.kind === '!' ? 0xb5473f : ic.kind === 'search' ? 0x9a978f : 0xc9a14a;
    gr.fillStyle(0x080808, 0.72).fillCircle(x, y, 14);
    gr.lineStyle(2, col, 1).strokeCircle(x, y, 14);
    if (ic.kind === '?') {
      gr.lineStyle(3.5, col, 1).beginPath();
      gr.arc(x, y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, ic.fill));
      gr.strokePath();
    }
    this.iconText.setPosition(x, y + 1).setText(ic.kind === '!' ? '!' : '?')
      .setColor(ic.kind === '!' ? '#d04a3f' : ic.kind === 'search' ? '#9a978f' : '#c9a14a')
      .setAlpha(ic.kind === '?' ? 0.45 + 0.55 * ic.fill : 1);
  }

  private updateTrace(dt: number) {
    const p = this.player, g = this.guard;
    for (const f of this.footprints) f.age += dt;
    while (this.footprints.length && this.footprints[0].age >= FOOTPRINT_LIFE) this.footprints.shift();
    const tg = this.traceG;
    tg.clear();
    // footprints are only shown while the guard is unseen but within hearing range
    const heard = g.alpha < 0.5 && Math.hypot(p.x - g.x, p.y - g.y) < HEARING_RANGE;
    if (!heard) return;
    for (const f of this.footprints) {
      const a = 0.85 * (1 - f.age / FOOTPRINT_LIFE);
      const c = Math.cos(f.dir), s = Math.sin(f.dir);
      tg.fillStyle(0xc9a14a, a);
      // front of the foot: oval 16x8 ahead of the step point; heel: small circle behind it
      tg.beginPath();
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2, ex = Math.cos(t) * 8, ey = Math.sin(t) * 4.2;
        const x = f.x + c * 3 + ex * c - ey * s, y = f.y + s * 3 + ex * s + ey * c;
        if (i === 0) tg.moveTo(x, y); else tg.lineTo(x, y);
      }
      tg.closePath(); tg.fillPath();
      tg.fillCircle(f.x - c * 9, f.y - s * 9, 3.6);
    }
    const lastStep = this.footprints[this.footprints.length - 1];
    if (lastStep) {
      const t = this.clock % 1;
      tg.lineStyle(1.6, 0xc9a14a, 0.6 * (1 - t));
      tg.strokeCircle(lastStep.x, lastStep.y, 8 + t * 18);
    }
  }
}
