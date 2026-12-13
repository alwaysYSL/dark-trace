import * as Phaser from 'phaser';
import { assetUrls } from '../assets';
import { controls } from '../controls';
import { bounds, floorTile, patrol, playerStart, props, rooms, walls, type Rect } from '../level';
import {
  angleDiff, conePolygon, hasLineOfSight, pointInPolygon, segmentsFromRects, visibilityPolygon, type Seg,
} from '../visibility';

// ---- tuning (GDD 3.1 / 3.2 / 4.2; C = character width = 64 units) ----
const CHAR_W = 64;
const VIEW_AREA = 731 * 411;          // world area visible on screen (mockup v3, 16:9)
const PLAYER_RADIUS = 20;
const WALK_SPEED = 200;               // units/s (~3.1 C/s)
const TURN_SPEED = 12;                // rad/s
const LIGHT_NEAR = 55;
const CONE_HALF = 0.26;
const CONE_RANGE = 380;
const GUARD_SPEED = 120;
const GUARD_VIEW_HALF = 0.5;
const GUARD_VIEW_RANGE = 200;
const GUARD_VIEW_RANGE_LIT = 240;     // player is easier to see with the flashlight on
const HEARING_RANGE = 384;            // 6 C: footprints of unseen guards
const STEP_INTERVAL = 0.38;
const FOOTPRINT_LIFE = 3.2;
const FOG_SCALE = 0.5;
const EXPLORED_REVEAL = 0.58;         // how much an explored area is uncovered (0..1)

const D = { floor: 0, prop: 10, guardCone: 18, guard: 20, warm: 25, fog: 30, trace: 35, wall: 40, player: 45, marker: 50 };

type Footprint = { x: number; y: number; dir: number; age: number };

export class GameScene extends Phaser.Scene {
  private segs: Seg[] = [];
  private blockers: Rect[] = [];
  private player = { ...playerStart, sprite: null as unknown as Phaser.GameObjects.Image, shadow: null as unknown as Phaser.GameObjects.Image };
  private guard = { x: patrol[0].x, y: patrol[0].y, face: 0, target: 1, wait: 0, waitFace: 0, stepTimer: 0, stepSide: 1, alpha: 0 };
  private guardSprite!: Phaser.GameObjects.Image;
  private guardShadow!: Phaser.GameObjects.Image;
  private guardCone!: Phaser.GameObjects.Graphics;
  private marker!: Phaser.GameObjects.Text;
  private visG!: Phaser.GameObjects.Graphics;
  private warm!: Phaser.GameObjects.Graphics;
  private fog!: Phaser.GameObjects.RenderTexture;
  private explored!: Phaser.GameObjects.RenderTexture;
  private falloff!: Phaser.GameObjects.Image;
  private traceG!: Phaser.GameObjects.Graphics;
  private footprints: Footprint[] = [];
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private time0 = 0;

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

    // characters
    const charImage = (key: string, depth: number) => {
      const src = this.textures.get(key).getSourceImage() as HTMLImageElement;
      const h = (CHAR_W * src.height) / src.width;
      const shadow = this.add.image(0, 0, key).setDisplaySize(CHAR_W, h).setTint(0x000000)
        .setTintMode(Phaser.TintModes.FILL).setAlpha(0.4).setDepth(depth - 1);
      return { img: this.add.image(0, 0, key).setDisplaySize(CHAR_W, h).setDepth(depth), shadow };
    };
    const pc = charImage('A1_player', D.player);
    this.player.sprite = pc.img; this.player.shadow = pc.shadow;
    const gc = charImage('A2_guard', D.guard);
    this.guardSprite = gc.img; this.guardShadow = gc.shadow;
    this.guardCone = this.add.graphics().setDepth(D.guardCone);
    this.marker = this.add.text(0, 0, '?', { fontFamily: 'sans-serif', fontStyle: 'bold', fontSize: '26px', color: '#c9a14a' })
      .setOrigin(0.5).setDepth(D.marker).setVisible(false);

    // walls
    const wg = this.add.graphics().setDepth(D.wall);
    wg.fillStyle(0x040506, 1);
    for (const w of walls) wg.fillRect(w.x, w.y, w.w, w.h);

    // light + fog of war
    this.visG = this.make.graphics({}, false);
    this.warm = this.add.graphics().setDepth(D.warm).setBlendMode(Phaser.BlendModes.ADD);
    const fw = Math.ceil(bounds.w * FOG_SCALE), fh = Math.ceil(bounds.h * FOG_SCALE);
    const setupRT = (rt: Phaser.GameObjects.RenderTexture) => {
      rt.setOrigin(0).setPosition(bounds.x, bounds.y).setScale(1 / FOG_SCALE);
      rt.camera.setZoom(FOG_SCALE).centerOn(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
      return rt;
    };
    this.explored = setupRT(this.make.renderTexture({ width: fw, height: fh }, false));
    this.explored.setAlpha(EXPLORED_REVEAL);
    this.fog = setupRT(this.add.renderTexture(0, 0, fw, fh)).setDepth(D.fog);
    if (this.renderer.type === Phaser.WEBGL) {
      this.fog.enableFilters();
      this.fog.filters!.internal.addBlur(1, 2, 2, 1);
    }
    this.falloff = this.make.image({ key: this.makeFalloffTexture(), add: false });
    this.traceG = this.add.graphics().setDepth(D.trace);

    // camera
    const cam = this.cameras.main;
    cam.setBounds(bounds.x, bounds.y, bounds.w, bounds.h);
    cam.startFollow(this.player.sprite, false, 0.15, 0.15);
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

  /** Radial gradient: transparent near the player, dark toward the end of the flashlight. */
  private makeFalloffTexture(): string {
    const key = 'falloff', size = CONE_RANGE * 2 * FOG_SCALE;
    if (this.textures.exists(key)) return key;
    const tex = this.textures.createCanvas(key, size, size)!;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    tex.refresh();
    return key;
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.time0 += dt;
    this.updatePlayer(dt);
    this.updateGuard(dt);
    this.updateLightAndFog();
    this.updateCharacters();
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
    if (mag > 0.05) {
      p.x += mx * WALK_SPEED * dt;
      p.y += my * WALK_SPEED * dt;
      const target = Math.atan2(my, mx);
      p.face += Phaser.Math.Clamp(angleDiff(target, p.face), -TURN_SPEED * dt, TURN_SPEED * dt);
      for (let i = 0; i < 2; i++) this.resolveCollisions(p, PLAYER_RADIUS);
    }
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

  private updateGuard(dt: number) {
    const g = this.guard;
    if (g.wait > 0) {
      g.wait -= dt;
      g.face = g.waitFace + Math.sin((1.6 - g.wait) * 2.2) * 0.8;   // look around
      return;
    }
    const wp = patrol[g.target];
    const dx = wp.x - g.x, dy = wp.y - g.y, dist = Math.hypot(dx, dy);
    const step = GUARD_SPEED * dt;
    if (dist <= step) {
      g.x = wp.x; g.y = wp.y;
      g.target = (g.target + 1) % patrol.length;
      if (wp.wait) { g.wait = wp.wait; g.waitFace = g.face; }
      return;
    }
    g.x += (dx / dist) * step; g.y += (dy / dist) * step;
    g.face += Phaser.Math.Clamp(angleDiff(Math.atan2(dy, dx), g.face), -6 * dt, 6 * dt);
    g.stepTimer -= dt;
    if (g.stepTimer <= 0) {
      g.stepTimer = STEP_INTERVAL;
      g.stepSide = -g.stepSide;
      const dir = Math.atan2(dy, dx);
      this.footprints.push({ x: g.x - Math.sin(dir) * 7 * g.stepSide, y: g.y + Math.cos(dir) * 7 * g.stepSide, dir, age: 0 });
    }
  }

  private visPoly: number[] = [];

  private updateLightAndFog() {
    const p = this.player;
    const on = controls.flashlight;
    this.visPoly = visibilityPolygon(this.segs, p.x, p.y, p.face, on ? CONE_HALF : 0, CONE_RANGE, LIGHT_NEAR);

    const drawPoly = (g: Phaser.GameObjects.Graphics, color: number, alpha: number) => {
      g.clear(); g.fillStyle(color, alpha); g.beginPath();
      g.moveTo(this.visPoly[0], this.visPoly[1]);
      for (let i = 2; i < this.visPoly.length; i += 2) g.lineTo(this.visPoly[i], this.visPoly[i + 1]);
      g.closePath(); g.fillPath();
    };
    drawPoly(this.visG, 0xffffff, 1);
    drawPoly(this.warm, 0xffd9a0, 0.06);

    this.explored.draw(this.visG).render();
    this.falloff.setPosition(p.x, p.y).setScale(1 / FOG_SCALE);
    this.fog.clear().fill(0x05080c, 1).erase(this.explored).erase(this.visG).draw(this.falloff).render();

    // guard: only visible inside the player's light
    const g = this.guard;
    const inLight = pointInPolygon(this.visPoly, g.x, g.y);
    g.alpha = Phaser.Math.Linear(g.alpha, inLight ? 1 : 0, 0.25);

    // detection (Phase 1: indicator only)
    const range = on ? GUARD_VIEW_RANGE_LIT : GUARD_VIEW_RANGE;
    const dist = Math.hypot(p.x - g.x, p.y - g.y);
    controls.seen = dist < range + PLAYER_RADIUS
      && Math.abs(angleDiff(Math.atan2(p.y - g.y, p.x - g.x), g.face)) < GUARD_VIEW_HALF
      && hasLineOfSight(this.segs, g.x, g.y, p.x, p.y);

    this.guardCone.clear();
    if (g.alpha > 0.02) {
      const cone = conePolygon(this.segs, g.x, g.y, g.face, GUARD_VIEW_HALF, GUARD_VIEW_RANGE);
      const col = controls.seen ? 0xd04a3f : 0xb5473f;
      this.guardCone.fillStyle(col, (controls.seen ? 0.3 : 0.18) * g.alpha).lineStyle(1.5, col, 0.5 * g.alpha);
      this.guardCone.beginPath(); this.guardCone.moveTo(cone[0], cone[1]);
      for (let i = 2; i < cone.length; i += 2) this.guardCone.lineTo(cone[i], cone[i + 1]);
      this.guardCone.closePath(); this.guardCone.fillPath(); this.guardCone.strokePath();
    }
  }

  private updateCharacters() {
    const p = this.player, g = this.guard;
    p.sprite.setPosition(p.x, p.y).setRotation(p.face);
    p.shadow.setPosition(p.x + 3, p.y + 4).setRotation(p.face);
    this.guardSprite.setPosition(g.x, g.y).setRotation(g.face).setAlpha(g.alpha);
    this.guardShadow.setPosition(g.x + 3, g.y + 4).setRotation(g.face).setAlpha(0.4 * g.alpha);
    const showMarker = g.alpha > 0.3 && (controls.seen || g.wait > 0);
    this.marker.setVisible(showMarker).setPosition(g.x, g.y - 40)
      .setText(controls.seen ? '!' : '?').setColor(controls.seen ? '#d04a3f' : '#c9a14a').setAlpha(g.alpha);
  }

  private updateTrace(dt: number) {
    const p = this.player, g = this.guard;
    for (const f of this.footprints) f.age += dt;
    this.footprints = this.footprints.filter((f) => f.age < FOOTPRINT_LIFE);
    const tg = this.traceG;
    tg.clear();
    // footprints are only shown while the guard is unseen but within hearing range
    const heard = g.alpha < 0.5 && Math.hypot(p.x - g.x, p.y - g.y) < HEARING_RANGE;
    if (!heard) return;
    for (const f of this.footprints) {
      const a = 0.85 * (1 - f.age / FOOTPRINT_LIFE);
      const c = Math.cos(f.dir), s = Math.sin(f.dir);
      tg.fillStyle(0xc9a14a, a);
      // sole: ellipse 16x8 along the walking direction, toe: small circle in front
      tg.beginPath();
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2, ex = Math.cos(t) * 8, ey = Math.sin(t) * 4;
        const x = f.x - c * 2 + ex * c - ey * s, y = f.y - s * 2 + ex * s + ey * c;
        if (i === 0) tg.moveTo(x, y); else tg.lineTo(x, y);
      }
      tg.closePath(); tg.fillPath();
      tg.fillCircle(f.x + c * 9, f.y + s * 9, 3.5);
    }
    const last = this.footprints[this.footprints.length - 1];
    if (last) {
      const t = (this.time0 % 1);
      tg.lineStyle(1.6, 0xc9a14a, 0.6 * (1 - t));
      tg.strokeCircle(last.x, last.y, 8 + t * 18);
    }
  }
}
