// Phase 2C (GDD 5.4, 6.1, 16): things in the level the player interacts with.
// Wardrobes to hide in, glass bottles to pick up and throw, the exit key and the main door.
// The scene decides what happens (hiding, noise, the objective); this owns the objects and draws them.
import * as Phaser from 'phaser';
import { bottleSpots, exitDoor, keySpots, props, rooms, type Prop, type Rect } from './level';
import type { Vec } from './nav';
import { castRay, nearbySegments, type Seg } from './visibility';
import type { LightTarget } from './lights';

export const INTERACT_REACH = 40;       // player centre to the item / the wardrobe's front point (~0.6 C)
export const THROW_MAX = 384;           // 6 C (GDD 6.1)
export const MAX_BOTTLES = 2;
const HIDE_STAND = 26;                  // the player stands this far from the wardrobe's door / the bed's side
const DOOR_REACH = 52;                  // player centre to the middle of the door
const BOTTLE_LEN = 18;
const KEY_LEN = 15;

/** Somewhere to hide (GDD 5.4): in a wardrobe, or under a bed. `front` is where the player gets in. */
export type HideSpot = { kind: 'wardrobe' | 'bed'; rect: Rect; front: Vec; out: Vec; prop: Prop };
export type Target =
  | { kind: 'bottle'; i: number }
  | { kind: 'key' }
  | { kind: 'hide'; w: HideSpot }
  | { kind: 'door' }
  | LightTarget;

type Flight = { x0: number; y0: number; x1: number; y1: number; t: number; T: number; H: number; spin: number; wall: boolean; w: number; h: number };

export class Mission {
  readonly hideSpots: HideSpot[] = [];
  readonly bottles: { x: number; y: number; taken: boolean; img: Phaser.GameObjects.Image }[] = [];
  readonly key: { x: number; y: number; room: string; taken: boolean; img: Phaser.GameObjects.Image };
  readonly keyIndex: number;
  shards = 0;
  private flights: (Flight & { img: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image })[] = [];
  private shardG: Phaser.GameObjects.Graphics;
  private hl: Phaser.GameObjects.Graphics;
  private bursts: { x: number; y: number; age: number }[] = [];

  constructor(private scene: Phaser.Scene, private segs: Seg[], depth: { item: number; flight: number; highlight: number; door: number }, keyIndex: number) {
    // Wardrobes: the door faces into the room (away from the wall it stands against).
    // Beds (headboard against the north wall): the player crawls under from the long side facing the room.
    for (const p of props) {
      const kind = p.sprite === 'E2_wardrobe' ? 'wardrobe' : p.sprite === 'E1_double_bed' ? 'bed' : null;
      if (!kind) continue;
      const src = scene.textures.get(p.sprite).getSourceImage() as HTMLImageElement;
      const h = (p.w * src.height) / src.width;
      const room = rooms.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
      const rect = { x: p.x - p.w / 2, y: p.y - h / 2, w: p.w, h };
      if (kind === 'wardrobe') {
        const out = { x: 0, y: room && p.y > room.y + room.h / 2 ? -1 : 1 };
        this.hideSpots.push({ kind, rect, prop: p, out, front: { x: p.x, y: p.y + out.y * (h / 2 + HIDE_STAND) } });
      } else {
        const out = { x: room && room.x + room.w / 2 < p.x ? -1 : 1, y: 0 };
        this.hideSpots.push({ kind, rect, prop: p, out, front: { x: p.x + out.x * (p.w / 2 + HIDE_STAND), y: p.y + h * 0.1 } });
      }
    }
    this.shardG = scene.add.graphics().setDepth(depth.item - 0.1);
    const bsrc = scene.textures.get('G1_glass_bottle').getSourceImage() as HTMLImageElement;
    const bh = (BOTTLE_LEN * bsrc.height) / bsrc.width;
    bottleSpots.forEach((b, i) => {
      const img = scene.add.image(b.x, b.y, 'G1_glass_bottle').setDisplaySize(BOTTLE_LEN, bh).setRotation(0.6 + i * 2.1).setDepth(depth.item);
      this.bottles.push({ ...b, taken: false, img });
    });
    this.keyIndex = keyIndex;
    const ks = keySpots[keyIndex];
    const kimg = scene.add.image(ks.x, ks.y, Mission.keyTexture(scene)).setDisplaySize(KEY_LEN, KEY_LEN * 0.5).setRotation(-0.4).setDepth(depth.item);
    this.key = { ...ks, taken: false, img: kimg };
    this.hl = scene.add.graphics().setDepth(depth.highlight);
    Mission.drawDoor(scene.add.graphics().setDepth(depth.door));
    this.flightDepth = depth.flight;
  }
  private flightDepth: number;

  /** Small brass key, drawn in code (no AI asset needed at this size). */
  private static keyTexture(scene: Phaser.Scene) {
    const key = 'exitKey';
    if (scene.textures.exists(key)) return key;
    const t = scene.textures.createCanvas(key, 64, 32)!, c = t.getContext();
    c.strokeStyle = '#2a1f0c'; c.lineWidth = 3; c.fillStyle = '#c9a14a';
    c.beginPath(); c.arc(14, 16, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#2a1f0c'; c.beginPath(); c.arc(14, 16, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9a14a'; c.fillRect(23, 13, 36, 7); c.strokeRect(23, 13, 36, 7);
    c.fillRect(46, 19, 5, 8); c.strokeRect(46, 19, 5, 8); c.fillRect(54, 19, 5, 6); c.strokeRect(54, 19, 5, 6);
    c.fillStyle = 'rgba(255,240,200,0.6)'; c.fillRect(25, 14, 30, 2);
    t.refresh();
    return key;
  }

  /** The main door on the outer wall at the north end of the corridor. */
  private static drawDoor(g: Phaser.GameObjects.Graphics) {
    const d = exitDoor;
    g.fillStyle(0x2b1f16, 1).fillRect(d.x, d.y, d.w, d.h);
    g.lineStyle(2, 0x5a4330, 1).strokeRect(d.x + 1, d.y + 1, d.w - 2, d.h - 2);
    g.lineStyle(1.5, 0x4a3626, 1).lineBetween(d.x + d.w / 2, d.y + 3, d.x + d.w / 2, d.y + d.h - 3);
    g.fillStyle(0xa08a5a, 1).fillCircle(d.x + d.w / 2 - 6, d.y + d.h - 6, 2.2).fillCircle(d.x + d.w / 2 + 6, d.y + d.h - 6, 2.2);
  }

  doorCentre(): Vec { return { x: exitDoor.x + exitDoor.w / 2, y: exitDoor.y + exitDoor.h }; }

  /** What the player could interact with from (x, y), nearest first. `extra`: other things in reach (switches). */
  nearest(x: number, y: number, bottlesHeld: number, extra: { t: Target; x: number; y: number }[] = []): Target | null {
    let best: Target | null = null, bd = Infinity;
    const consider = (t: Target, px: number, py: number, reach: number) => {
      const d = Math.hypot(px - x, py - y);
      if (d <= reach && d < bd) { bd = d; best = t; }
    };
    if (!this.key.taken) consider({ kind: 'key' }, this.key.x, this.key.y, INTERACT_REACH);
    if (bottlesHeld < MAX_BOTTLES) this.bottles.forEach((b, i) => { if (!b.taken) consider({ kind: 'bottle', i }, b.x, b.y, INTERACT_REACH); });
    for (const w of this.hideSpots) consider({ kind: 'hide', w }, w.front.x, w.front.y, INTERACT_REACH);
    for (const e of extra) consider(e.t, e.x, e.y, INTERACT_REACH);
    const dc = this.doorCentre();
    consider({ kind: 'door' }, dc.x, dc.y, DOOR_REACH);
    return best;
  }

  take(t: Target) {
    if (t.kind === 'key') { this.key.taken = true; this.key.img.setVisible(false); }
    if (t.kind === 'bottle') { this.bottles[t.i].taken = true; this.bottles[t.i].img.setVisible(false); }
  }

  /** Where a throw toward (tx, ty) lands: the target, or just before the first wall in the way. */
  landing(x: number, y: number, tx: number, ty: number): Vec & { wall: boolean } {
    const d = Math.hypot(tx - x, ty - y), a = Math.atan2(ty - y, tx - x);
    if (d < 1) return { x: tx, y: ty, wall: false };
    const hit = castRay(nearbySegments(this.segs, x, y, d), x, y, a, d);
    if (hit < d - 0.5) { const r = Math.max(0, hit - 8); return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, wall: true }; }
    return { x: tx, y: ty, wall: false };
  }

  /** The bottle leaves the hand: it flies over furniture and breaks where it lands (or on a wall). */
  launch(from: Vec, to: Vec & { wall: boolean }) {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const src = this.scene.textures.get('G1_glass_bottle').getSourceImage() as HTMLImageElement;
    const w = 14, h = (14 * src.height) / src.width;
    const img = this.scene.add.image(from.x, from.y, 'G1_glass_bottle').setDisplaySize(w, h).setDepth(this.flightDepth);
    const shadow = this.scene.add.image(from.x, from.y, 'rigShadow').setDisplaySize(10, 6).setAlpha(0.35).setDepth(this.flightDepth - 0.1);
    this.flights.push({ x0: from.x, y0: from.y, x1: to.x, y1: to.y, t: 0, T: 0.3 + dist / 900, H: Math.min(70, 12 + dist * 0.22), spin: 14, wall: to.wall, w, h, img, shadow });
  }

  /** Advance bottles in flight; `onBreak` is called where one breaks. */
  update(dt: number, onBreak: (x: number, y: number) => void) {
    for (const f of this.flights) {
      f.t = Math.min(1, f.t + dt / f.T);
      const x = f.x0 + (f.x1 - f.x0) * f.t, y = f.y0 + (f.y1 - f.y0) * f.t, h = 4 * f.H * f.t * (1 - f.t);
      // seen from above, height shows as a bigger bottle and a shadow further from it
      const k = 1 + h / 90;
      f.img.setPosition(x - h * 0.15, y - h * 0.35).setDisplaySize(f.w * k, f.h * k).setRotation(f.img.rotation + f.spin * dt);
      f.shadow.setPosition(x, y).setAlpha(0.35 * (1 - h / (f.H * 1.6)));
      if (f.t >= 1) { this.breakAt(x, y); onBreak(x, y); f.img.destroy(); f.shadow.destroy(); }
    }
    this.flights = this.flights.filter((f) => f.t < 1);
    for (const b of this.bursts) b.age += dt;
    this.bursts = this.bursts.filter((b) => b.age < 0.35);
  }

  get inFlight() { return this.flights.length; }

  /** Broken glass stays on the floor as a sign (GDD 6.1). */
  private breakAt(x: number, y: number) {
    this.shards++;
    this.bursts.push({ x, y, age: 0 });
    const g = this.shardG;
    let seed = Math.floor(x * 7 + y * 13) % 997;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 11; i++) {
      const a = rnd() * Math.PI * 2, r = 3 + rnd() * 13, s = 1.5 + rnd() * 3, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      g.fillStyle(i % 3 ? 0x6f8f77 : 0x9fb8a4, 0.85);
      g.fillTriangle(px, py - s, px + s, py + s * 0.7, px - s * 0.8, py + s * 0.5);
    }
  }

  /**
   * Overlay above the fog: outline of what the interact button would use, a small glint on items
   * in the player's light, the burst where a bottle broke, the throw aim.
   */
  draw(target: Target | null, hiddenIn: HideSpot | null, lit: (x: number, y: number) => boolean, clock: number,
    aim: { from: Vec; to: Vec & { wall: boolean } } | null) {
    const g = this.hl.clear();
    const box = (r: Rect, a: number) => g.lineStyle(2.5, 0x5f93a8, a).strokeRoundedRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 7);
    if (hiddenIn) box(hiddenIn.rect, 0.9);
    else if (target) {
      if (target.kind === 'hide') box(target.w.rect, 0.85);
      if (target.kind === 'door') box(exitDoor, 0.85);
      if (target.kind === 'key') g.lineStyle(2.5, 0x5f93a8, 0.85).strokeCircle(this.key.x, this.key.y, 14);
      if (target.kind === 'bottle') { const b = this.bottles[target.i]; g.lineStyle(2.5, 0x5f93a8, 0.85).strokeCircle(b.x, b.y, 15); }
    }
    const glint = (x: number, y: number, ph: number) => {
      if (!lit(x, y)) return;
      const t = (Math.sin(clock * 3 + ph) + 1) / 2, r = 2 + 3 * t;
      g.fillStyle(0xfff1cc, 0.35 + 0.5 * t).fillCircle(x + 3, y - 2, 1.6);
      g.lineStyle(1.2, 0xfff1cc, 0.3 + 0.4 * t).lineBetween(x + 3 - r, y - 2, x + 3 + r, y - 2).lineBetween(x + 3, y - 2 - r, x + 3, y - 2 + r);
    };
    if (!this.key.taken) glint(this.key.x, this.key.y, 0);
    this.bottles.forEach((b, i) => { if (!b.taken) glint(b.x, b.y, i + 1); });
    for (const b of this.bursts) {
      const k = b.age / 0.35;
      g.fillStyle(0xfff1cc, 0.5 * (1 - k)).fillCircle(b.x, b.y, 6 + 18 * k);
    }
    if (aim) {
      // dashed arc from the hand to the landing point, ring where it lands
      const { from, to } = aim, n = 22, d = Math.hypot(to.x - from.x, to.y - from.y), H = Math.min(70, 12 + d * 0.22);
      for (let i = 0; i < n; i += 2) {
        const p = (j: number) => { const t = j / n, h = 4 * H * t * (1 - t); return { x: from.x + (to.x - from.x) * t - h * 0.15, y: from.y + (to.y - from.y) * t - h * 0.35 }; };
        const a = p(i), b = p(i + 1);
        g.lineStyle(2, 0xd8d4c8, 0.8).lineBetween(a.x, a.y, b.x, b.y);
      }
      g.lineStyle(2.5, 0xc9a14a, 0.9).strokeCircle(to.x, to.y, 16).fillStyle(0xc9a14a, 0.16).fillCircle(to.x, to.y, 16);
    }
  }

  // ---- checkpoint
  snapshot() { return { bottles: this.bottles.map((b) => b.taken), key: this.key.taken }; }
  restore(s: { bottles: boolean[]; key: boolean }) {
    s.bottles.forEach((t, i) => { this.bottles[i].taken = t; this.bottles[i].img.setVisible(!t); });
    this.key.taken = s.key; this.key.img.setVisible(!s.key);
  }
}
