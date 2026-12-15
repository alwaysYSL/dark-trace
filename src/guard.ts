// Guard AI (GDD 5.1 A, 5.2, 5.3): light-based perception, detection meter, awareness states,
// movement along nav-grid paths. The scene owns rendering and the player; this owns the guard.
import { advanceGait, footPosition, newGait, type Gait } from './gait';
import { patrol } from './level';
import { NavGrid, type Vec } from './nav';
import { angleDiff, hasLineOfSight, type Seg } from './visibility';

export type GuardState = 'patrol' | 'suspicious' | 'investigating' | 'pursuit' | 'search' | 'alert';

// ---- tuning (GDD 5.1 A / 5.2 / 5.3, world units; C = 64) ----
export const GUARD = {
  radius: 22,
  beamHalf: 0.3, beamRange: 340,        // the guard's flashlight: sees far only inside it
  viewHalf: 0.9,                        // view cone outside the beam
  litRange: 300,                        // ... seeing a player whose flashlight is on
  roomLitRange: 400,                    // ... seeing a player standing in a lit room (GDD 3.6)
  darkRange: 96, darkRangeCrouch: 64,   // ... seeing a player in the dark
  closeSense: 40,                       // any direction, edge to edge: senses the player right away
  rateBeamNear: 150, rateBeamFar: 60, beamNear: 128,
  beamCore: 0.6, beamEdgeMul: 0.5,      // outside this fraction of the beam's half-angle the rate drops, to this at the very edge
  rateLit: 70, rateDark: 45,
  crouchMul: 0.6, alertMul: 1.3,
  lightRange: 400, lightRate: 30, lightCap: 60,   // noticing the player's flashlight on walls / floor
  decay: 25, decayDelay: 0.6,
  suspicious: 35, investigateIfPeak: 50,
  suspiciousTime: 2.5, lookAround: 3,
  pursuitLose: 2, searchTime: 12, searchRadius: 256, searchPoints: 3, searchLook: 1.5,
  alertTime: 30, alertWait: 1.2,
  speed: { patrol: 85, investigate: 105, pursuit: 160 },
  // hearing (GDD 5.1 B): each footstep that reaches the guard adds to the meter
  hearCap: 70,                          // sounds alone never start a pursuit
  hearClose: 96, hearCloseMul: 2,       // steps within 1.5 C count double
  glanceTime: 1.1,                      // a single quiet sound: the guard only turns its head
  coverSeeOver: 64,                     // a guard this close (edge to edge) looks over low cover
  catchReach: 12,                       // edge to edge, while in pursuit
  stun: 0.8,
};

export type Senses = {
  player: Vec;
  playerRadius: number;
  flashlight: boolean;
  crouch: boolean;
  /** points lit by the player's flashlight (walls and floor in the beam) */
  lightSamples: Vec[];
  /** the player's flashlight shines on the guard itself (from any side, at any distance the beam reaches) */
  inPlayerBeam?: boolean;
  /** the player stands in a lit room (GDD 3.6): seen like a player with the flashlight on, from further */
  playerLit?: boolean;
  /** hiding in a wardrobe (GDD 5.4): the guard can't see or sense the player */
  hidden?: boolean;
  /** the player can't be caught right now (just caught, or not in play) */
  immune: boolean;
  /** crouched behind low cover, as seen from (x, y): the cover blocks the line of sight */
  concealedFrom?: (x: number, y: number) => boolean;
};

export type Perception = { sees: boolean; rate: number; close: boolean; light: Vec | null };

export type GuardEvents = { planted?: { x: number; y: number; dir: number }; caught?: boolean };

export class Guard {
  x = patrol[0].x;
  y = patrol[0].y;
  face = 0;
  speed = 0;
  gait: Gait = newGait();
  alpha = 0;                       // visibility to the player (set by the scene)
  state: GuardState = 'patrol';
  meter = 0;
  peak = 0;
  /** debug / tests: the guard stands still and ignores the player */
  frozen = false;
  /** debug / tests: while patrolling, stand still facing `face` (perception and reactions still work) */
  hold = false;
  target = 1;                      // next patrol waypoint
  wait = 0;                        // look-around time left
  waitFace = 0;
  perception: Perception = { sees: false, rate: 0, close: false, light: null };

  private path: Vec[] = [];
  private repath = 0;
  private lookT = 0;
  private timer = 0;
  private seenAgo = 99;
  private lastSeen: Vec = { x: 0, y: 0 };
  private poi: Vec = { x: 0, y: 0 };
  private searchQueue: Vec[] = [];
  private searchFocus: Vec | null = null;   // something seen while searching: check it first
  private glanceT = 0;
  private chaseHidden = false;
  private glanceAt: Vec = { x: 0, y: 0 };
  private stunT = 0;
  private alertT = 0;
  private walkBack = false;        // investigating: arrived, looking around
  /** a job: walk to `at`, work there facing `look`, then `done` (switch a lamp back on, GDD 3.6) */
  private chore: { at: Vec; look: Vec; work: number; done: () => void; cancel: () => void } | null = null;
  private choreT = -1;             // < 0: on the way; otherwise work time left

  constructor(private nav: NavGrid, private segs: Seg[]) {}

  reset() {
    Object.assign(this, { x: patrol[0].x, y: patrol[0].y, face: 0, speed: 0, state: 'patrol', meter: 0, peak: 0, target: 1, wait: 0 });
    this.gait = newGait();
    this.path = []; this.seenAgo = 99; this.stunT = 0; this.alertT = 0; this.searchQueue = []; this.glanceT = 0;
    this.chaseHidden = false;
    this.dropChore();
  }

  /**
   * Something is wrong that the guard can fix (a lamp that should be on, the fuse): it becomes suspicious,
   * walks there, works for `work` s and calls `done`. Only taken while patrolling or merely suspicious;
   * anything that changes the guard's state (seeing the player, a sound to check) calls `cancel` instead.
   */
  doChore(at: Vec, look: Vec, work: number, done: () => void, cancel: () => void): boolean {
    if (this.frozen || this.chore || !(this.state === 'patrol' || this.state === 'alert' || this.state === 'suspicious')) return false;
    this.poi = { ...at };
    this.meter = Math.max(this.meter, GUARD.suspicious);
    this.enter('investigating');
    this.chore = { at: { ...at }, look: { ...look }, work, done, cancel };
    this.choreT = -1;
    return true;
  }

  get busyWithChore() { return !!this.chore; }

  private dropChore() {
    const c = this.chore;
    this.chore = null;
    c?.cancel();
  }

  /** The guard saw the player get into a hiding place at `at` (GDD 5.4): it goes there and pulls them out. */
  knowHidden(at: Vec) {
    this.enter('pursuit');
    this.lastSeen = { ...at };
    this.chaseHidden = true;
    this.seenAgo = 0;
  }

  /** What the guard notices this frame (GDD 5.1 A). Light, not just the view cone, decides the range. */
  perceive(s: Senses): Perception {
    if (s.hidden) return { sees: false, rate: 0, close: false, light: null };
    const G = GUARD, dx = s.player.x - this.x, dy = s.player.y - this.y;
    const dist = Math.hypot(dx, dy), gap = dist - G.radius - s.playerRadius;
    const ang = Math.abs(angleDiff(Math.atan2(dy, dx), this.face));
    const pad = Math.atan2(s.playerRadius, Math.max(dist, 1));   // the player is a disc, not a point
    let los: boolean | null = null;
    const covered = () => gap > G.coverSeeOver && !!s.concealedFrom?.(this.x, this.y);
    const sight = () => (los ??= hasLineOfSight(this.segs, this.x, this.y, s.player.x, s.player.y) && !covered());
    let rate = 0, close = false;
    if (ang < G.beamHalf + pad && dist < G.beamRange + s.playerRadius && sight()) {
      const t = Math.min(1, Math.max(0, (dist - G.beamNear) / (G.beamRange - G.beamNear)));
      rate = G.rateBeamNear + (G.rateBeamFar - G.rateBeamNear) * t;
      // a player at the edge of the beam is noticed more slowly: stepping through the edge is not an instant alarm
      const core = G.beamHalf * G.beamCore, e = Math.min(1, Math.max(0, (ang - core) / (G.beamHalf + pad - core)));
      rate *= 1 - (1 - G.beamEdgeMul) * e * e * (3 - 2 * e);
    } else if (ang < G.viewHalf + pad) {
      const dark = (s.crouch ? G.darkRangeCrouch : G.darkRange) + s.playerRadius;
      if (s.playerLit && dist < G.roomLitRange && sight()) rate = G.rateLit;
      else if (s.flashlight && dist < G.litRange && sight()) rate = G.rateLit;
      else if (dist < dark && sight()) rate = G.rateDark;
    }
    if (gap <= G.closeSense && sight()) { close = true; rate = Math.max(rate, G.rateDark); }
    if (s.crouch) rate *= G.crouchMul;
    let light: Vec | null = null;
    // a flashlight shining on the guard is noticed from any side: the light comes from where the player is
    if (!rate && s.inPlayerBeam) light = { ...s.player };
    if (!rate && !light) {
      for (const q of s.lightSamples) {
        const lx = q.x - this.x, ly = q.y - this.y;
        if (Math.hypot(lx, ly) > G.lightRange || Math.abs(angleDiff(Math.atan2(ly, lx), this.face)) > G.viewHalf) continue;
        if (hasLineOfSight(this.segs, this.x, this.y, q.x, q.y)) { light = q; break; }
      }
    }
    return { sees: rate > 0, rate, close, light };
  }

  update(dt: number, s: Senses): GuardEvents {
    const G = GUARD, ev: GuardEvents = {};
    if (this.frozen) { advanceGait(this.gait, 0, dt, 0); this.perception = { sees: false, rate: 0, close: false, light: null }; return ev; }
    const p = (this.perception = this.perceive(s));
    if (this.chaseHidden && !s.hidden) this.chaseHidden = false;   // the player came out
    if (this.chaseHidden) this.seenAgo = 0;                          // it knows where the player is

    // ---- detection meter
    if (p.sees) {
      this.meter += p.rate * dt * (this.state === 'alert' ? G.alertMul : 1);
      this.seenAgo = 0;
      this.lastSeen = { ...s.player };
      this.poi = { ...s.player };
      if (p.close) this.meter = Math.max(this.meter, G.suspicious);
    } else {
      this.seenAgo += dt;
      if (p.light) {
        if (this.meter < G.lightCap) this.meter = Math.min(G.lightCap, this.meter + G.lightRate * dt);
        this.poi = { ...p.light };
      } else if (this.seenAgo > G.decayDelay && this.state !== 'pursuit') {
        this.meter -= G.decay * dt;
      }
    }
    this.meter = Math.min(100, Math.max(0, this.meter));
    this.peak = Math.max(this.peak, this.meter);

    // ---- state transitions
    if (this.meter >= 100 && this.state !== 'pursuit') this.enter('pursuit');
    else if ((this.state === 'patrol' || this.state === 'alert') && this.meter >= G.suspicious) this.enter('suspicious');

    // ---- behaviour
    let faceTo: number | null = null;
    let want = 0;
    const toPoi = () => Math.atan2(this.poi.y - this.y, this.poi.x - this.x);
    switch (this.state) {
      case 'patrol':
      case 'alert': {
        if (this.state === 'alert' && (this.alertT -= dt) <= 0) this.state = 'patrol';
        if (this.glanceT > 0) {
          this.glanceT -= dt;
          faceTo = Math.atan2(this.glanceAt.y - this.y, this.glanceAt.x - this.x);
          break;   // stops for a moment
        }
        if (this.hold) break;
        if (this.lookAround(dt)) break;
        const wp = patrol[this.target];
        if (this.arrived(wp)) {
          this.target = (this.target + 1) % patrol.length;
          const w = Math.max(wp.wait ?? 0, this.state === 'alert' ? G.alertWait : 0);
          if (w) this.startLook(w);
          break;
        }
        if (!this.path.length) this.path = this.nav.findPath(this, wp) ?? [{ x: wp.x, y: wp.y }];
        const d = Math.hypot(wp.x - this.x, wp.y - this.y);
        const stop = wp.wait || this.state === 'alert';
        want = stop && this.path.length === 1 ? G.speed.patrol * Math.min(1, Math.max(0.25, d / 40)) : G.speed.patrol;
        break;
      }
      case 'suspicious':
        // stop and turn toward what was noticed
        this.timer -= dt;
        faceTo = toPoi();
        if (this.timer <= 0) {
          // still noticing something (e.g. the player's light keeps the meter up): go and look
          if (this.meter >= G.investigateIfPeak) this.enter('investigating');
          else if (this.meter <= 0) {
            if (this.peak >= G.investigateIfPeak) this.enter('investigating');
            else this.enter(this.alertT > 0 ? 'alert' : 'patrol');
          }
        }
        break;
      case 'investigating':
        if (this.chore) {
          const c = this.chore;
          if (this.choreT < 0) {
            want = G.speed.investigate;
            if (this.arrived(c.at) || !this.path.length) { this.choreT = c.work; this.speed = 0; }
          } else {
            faceTo = Math.atan2(c.look.y - this.y, c.look.x - this.x);
            if ((this.choreT -= dt) <= 0) { this.chore = null; c.done(); this.walkBack = true; this.startLook(1); }
          }
          break;
        }
        if (this.walkBack) {
          if (!this.lookAround(dt)) this.enter(this.alertT > 0 ? 'alert' : 'patrol');
          break;
        }
        want = G.speed.investigate;
        if ((p.sees || p.light) && (this.repath -= dt) <= 0) { this.goTo(this.poi); this.repath = 0.4; }
        if (this.arrived(this.poi) || !this.path.length) { this.walkBack = true; this.startLook(G.lookAround); }
        break;
      case 'pursuit': {
        want = G.speed.pursuit;
        if (this.stunT > 0) { this.stunT -= dt; want = 0; }
        if (p.sees) faceTo = Math.atan2(s.player.y - this.y, s.player.x - this.x);
        if ((this.repath -= dt) <= 0) { this.goTo(this.lastSeen); this.repath = 0.25; }
        const reached = Math.hypot(this.lastSeen.x - this.x, this.lastSeen.y - this.y) < 12;
        if (this.seenAgo > G.pursuitLose || (reached && this.seenAgo > 0.3)) { this.enter('search'); break; }
        const gap = Math.hypot(s.player.x - this.x, s.player.y - this.y) - G.radius - s.playerRadius;
        // a hidden player is only caught by a guard that saw them get in (it opens the wardrobe)
        if (gap <= G.catchReach && !s.immune && this.stunT <= 0 && (!s.hidden || this.chaseHidden)) {
          ev.caught = true; this.stunT = G.stun; this.chaseHidden = false;
        }
        break;
      }
      case 'search': {
        this.timer -= dt;
        if (this.timer <= 0) { this.enter('alert'); break; }
        if (p.sees && this.meter >= G.suspicious && (this.repath -= dt) <= 0) {
          this.searchFocus = { ...s.player }; this.goTo(this.searchFocus); this.wait = 0; this.repath = 0.4;
        }
        if (this.lookAround(dt)) break;
        const next = this.searchFocus ?? this.searchQueue[0];
        if (!next) { this.enter('alert'); break; }
        const done = () => { if (this.searchFocus) this.searchFocus = null; else this.searchQueue.shift(); };
        if (this.arrived(next)) { done(); this.startLook(G.searchLook); break; }
        want = G.speed.investigate;
        if (!this.path.length) this.goTo(next);
        if (!this.path.length) done();   // unreachable
        break;
      }
    }

    // ---- movement along the path
    if ((this.chore && this.choreT >= 0) || this.state === 'suspicious' || (this.glanceT > 0 && (this.state === 'patrol' || this.state === 'alert'))) want = 0;
    this.speed += (want - this.speed) * (1 - Math.exp(-dt / 0.12));
    let step = 0;
    const node = this.path[0];
    if (node && this.speed > 1) {
      const dx = node.x - this.x, dy = node.y - this.y, d = Math.hypot(dx, dy);
      step = Math.min(d, this.speed * dt);
      if (d > 1e-3) { this.x += (dx / d) * step; this.y += (dy / d) * step; }
      if (d - step < 0.5) this.path.shift();
      if (faceTo === null && d > 1) faceTo = Math.atan2(dy, dx);
    }
    if (faceTo !== null) {
      const turn = this.state === 'pursuit' || this.state === 'suspicious' ? 9 : 6;
      this.face += Math.max(-turn * dt, Math.min(turn * dt, angleDiff(faceTo, this.face)));
    }
    const planted = advanceGait(this.gait, step, dt, this.speed / G.speed.patrol);
    if (planted) {
      const f = footPosition(this.gait, this.x, this.y, this.face, planted);
      ev.planted = { x: f.x, y: f.y, dir: this.face };
    }
    return ev;
  }

  /**
   * A footstep or another sound reached the guard (path distance within its range, GDD 5.1 B).
   * `amount` is added to the detection meter (doubled when close), up to hearCap: one quiet step only
   * makes the guard turn its head, two or three in a row make it suspicious and then come to look,
   * a loud sound (sprinting, breaking glass) sends it straight there.
   */
  hear(at: Vec, amount: number, pathDist: number) {
    if (this.frozen) return;
    const G = GUARD;
    const add = amount * (pathDist <= G.hearClose ? G.hearCloseMul : 1);
    switch (this.state) {
      case 'pursuit':
        if (this.seenAgo > 0.2) this.lastSeen = { ...at };   // follows the footsteps it hears
        return;
      case 'search':
        this.searchFocus = { ...at }; this.path = []; this.wait = 0;
        return;
      case 'investigating':
        this.dropChore();
        this.poi = { ...at }; this.walkBack = false; this.wait = 0; this.goTo(this.poi);
        return;
    }
    if (this.meter < G.hearCap) this.meter = Math.min(G.hearCap, this.meter + add);
    this.peak = Math.max(this.peak, this.meter);
    this.poi = { ...at };
    this.seenAgo = Math.min(this.seenAgo, 0);   // the meter does not start decaying right away
    if (this.meter >= G.investigateIfPeak) { this.enter('investigating'); return; }
    if (this.state === 'suspicious') return;
    if (this.meter >= G.suspicious) { this.enter('suspicious'); return; }
    this.glanceT = G.glanceTime; this.glanceAt = { ...at };
  }

  private enter(st: GuardState) {
    const G = GUARD, prev = this.state;
    this.dropChore();
    this.state = st;
    this.path = []; this.repath = 0; this.wait = 0; this.walkBack = false;
    switch (st) {
      case 'suspicious': this.timer = G.suspiciousTime; break;
      case 'investigating': this.goTo(this.poi); break;
      case 'pursuit': this.meter = 100; this.stunT = 0; break;
      case 'search': {
        this.timer = G.searchTime;
        this.meter = Math.min(this.meter, 60);   // primed: regaining sight leads back to pursuit quickly
        const field = this.nav.distanceField(this.lastSeen.x, this.lastSeen.y, G.searchRadius);
        this.searchQueue = [{ ...this.lastSeen }];
        this.searchFocus = null;
        for (let i = 0; i < G.searchPoints; i++) {
          const q = this.nav.randomPointWithin(field, G.searchRadius * 0.4, G.searchRadius);
          if (q) this.searchQueue.push(q);
        }
        break;
      }
      case 'alert': this.alertT = G.alertTime; this.peak = 0; break;
      case 'patrol': this.peak = 0; break;
    }
    if (prev === 'pursuit' && st !== 'pursuit') this.stunT = 0;
  }

  private goTo(q: Vec) { this.path = this.nav.findPath(this, q) ?? []; }
  /** The path is used up and the guard is at (or as close as the grid allows to) q. */
  private arrived(q: Vec) { return this.path.length === 0 && Math.hypot(q.x - this.x, q.y - this.y) < 16; }

  private startLook(t: number) { this.wait = t; this.lookT = 0; this.waitFace = this.face; this.speed = 0; }
  /** Stand and look around. Returns true while looking. */
  private lookAround(dt: number) {
    if (this.wait <= 0) return false;
    this.wait -= dt; this.lookT += dt;
    this.face = this.waitFace + Math.sin(this.lookT * 2.2) * 0.8;
    return true;
  }

  /** Icon above the guard (GDD 5.5). */
  icon(): { kind: '?' | '!' | 'search'; fill: number } | null {
    switch (this.state) {
      case 'pursuit': return { kind: '!', fill: 1 };
      case 'search': case 'alert': return { kind: 'search', fill: 1 };
      case 'suspicious': return { kind: '?', fill: this.meter / 100 };
      case 'investigating': return { kind: '?', fill: Math.max(this.meter, GUARD.investigateIfPeak) / 100 };
      default: return this.meter > 1 ? { kind: '?', fill: this.meter / 100 } : null;
    }
  }
}
