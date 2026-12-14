// 2D character rig: torso, head, two-bone arms (IK), legs (trousers + boot) and held items.
// Local space: +x = facing direction, +y = the character's right side, origin = shoulder centre.
// Part data comes from tools/process_rig.py (assets/rig/rig.json).
import * as Phaser from 'phaser';
import rigData from '../assets/rig/rig.json';
import { FOOT_SPREAD, footCycle, footForward, type Gait } from './gait';

type PartImg = { key: string; origin: number[]; size: number[] };
type ArmData = { upper: PartImg; lower: PartImg; shoulder: number[]; upperAngle: number; lowerAngle: number; upperLen: number; lowerLen: number };
type HangData = { upper: PartImg; lower: PartImg; hand: PartImg; shoulder: number[]; edge: number[]; slant: number; reach: number; cuff: number };
type CharData = {
  parts: { torso: PartImg & { pos: number[] }; head: PartImg & { pos: number[] } };
  arms: { L: ArmData; R: ArmData };
  boot: PartImg & { length: number }; trousers: PartImg & { length: number };
  hang: { L: HangData; R: HangData };
  crouch: { torso: PartImg; thigh: PartImg & { knee: number } };
};
const data = rigData as unknown as { pxPerUnit: number; characters: Record<'P' | 'G', CharData>; items: Record<string, PartImg> };

export type CharacterId = 'P' | 'G';
export type Vec = { x: number; y: number };

// ---- pose tuning (world units, radians, seconds) ----
const HIP = { x: -3, y: 6.5 };       // hip joint, y mirrored per side
// walking: the upper body counter-rotates, shifts over the planted foot and bobs
const SWAY = 0.11;                   // shoulder counter-rotation at the ends of a step
const LEAN = 1.2;                    // sideways shift of the upper body toward the planted foot
const BOB = 0.015;                   // torso/head scale pulse, biggest when the body is over the planted foot
const GRIP_BOB = 0.8;                // the flashlight grip moves this far forward/back with each step
const BOOT_TURN = 0.5;               // boots turn this far toward the travel direction when moving diagonally
const STRAFE_REACH = 0.4;            // foot reach when moving sideways, as a fraction of the forward reach
// running (Pose.run): the upper body leans forward over the legs, the shoulders twist more, the body bobs
// more, empty hands pump, and a flashlight grip is pulled in toward the chest and swings with the steps
const RUN_TAU = 0.15;                // s: easing into and out of the running pose
const RUN_LEAN = 3.5;                // the upper body is this far ahead of the hips
const RUN_HEAD = 1.5;                // ... and the head this much further
const RUN_SWAY = 0.8;                // extra shoulder counter-rotation, as a fraction of SWAY
const RUN_BOB = 1.5;                 // extra bob, as a fraction of BOB
const RUN_SWING = 0.8;               // extra swing of the empty hands
const RUN_GRIP_BOB = 2.2;            // extra forward/back movement of the flashlight grip with each step
const RUN_GRIP_SWAY = 1.8;           // the grip swings this far sideways with each step
const RUN_GRIP_IN = 3;               // the grip is held this much closer to the chest
// standing: breathing, small head movement, slow weight shift
const BREATH = 0.015;                // torso scale change over a breath
const BREATH_RATE = 1.6;             // rad/s (~4 s per breath)
const BREATH_ARM = 0.3;              // hanging arms move out this far when breathing in
const HEAD_LOOK = 0.03;              // idle head rotation
const IDLE_SHIFT = 0.7;              // idle sideways weight shift
// turning: the head (and the flashlight aim) follows the facing directly, the torso lags, the legs lag more
const TORSO_MAX = 0.35;              // largest angle between the torso and the facing
const TORSO_TAU = 0.1;
const LEG_DEADZONE = 0.45;           // standing: the feet stay planted while the facing is within this angle
const LEG_MAX = 0.75;                // largest angle between the legs and the facing
const LEG_TAU = 0.12;
const TURN_STEP = 2.5;               // foot shuffle distance when turning on the spot
const TURN_STEP_RATE = 6;            // shuffle phase per radian turned (one step per ~0.5 rad)
// empty hands: shoulder cap, sleeve and hand (cuff + fist). From above, a hanging arm is mostly under its own
// shoulder: the cap stays put, and the sleeve and hand slide out from under its front edge as the arm swings
// forward and back under it as the arm swings back. Nothing is stretched. The sprites are already sized
// against the flashlight-grip arm by tools/process_rig.py.
const HANG_REST = 0.8;               // sleeve showing between the cap and the cuff at rest
const HANG_FWD = 5;                  // the hand moves this far forward at the front of the swing
const HANG_BACK = 2.5;               // ... and this far back at the back of the swing (the cuff goes under the cap)
const HANG_COVER = 1;                // sleeve and hand are cut off this far behind the cap's front edge (behind its rounded corner)
// At the ends of the swing the hand rises toward the camera, so from above it looks a little bigger.
// Height ~ 1 - cos(angle), i.e. ~ swing^2.
const HAND_LIFT_FWD = 0.12;          // hand scale +12% at the front of the swing
const HAND_LIFT_BACK = 0.05;         // +5% at the back (the hand rises less behind the body)
// two-handed flashlight grip in front of the chest, clear of the chin
const GRIP_R = { x: 25.5, y: 3 };
const GRIP_L = { x: 24, y: -2.5 };
const ARM_EXTEND = 1.2;              // the upper arm may draw up to this much longer to reach the grip
const HELD_FWD = 2.5;                // the held item sits this far ahead of the hand so it is not covered
const RAISE_TIME = 0.18;             // time to raise/lower the flashlight
// The torso layer comes from the arms-out pose, so its shoulder caps are wider than the arms drawn
// for the other poses. The arms are moved sideways until their outer edge lines up with the shoulder
// tip, so the outline runs from the shoulder into the arm without a bump.
const HANG_FLUSH = 0.9;              // hanging arm: its outer edge covers the shoulder tip by this much
const GRIP_FLUSH = -1.2;             // grip arm (drawn under the torso): its outer edge stops this far inside the tip

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = Phaser.Math.Clamp;
type Place = (im: Phaser.GameObjects.Image, p: Vec, localRot: number) => void;

export type Pose = {
  gait: Gait;
  /** true: both hands hold the flashlight forward; false: empty hands at the sides */
  flashlightUp: boolean;
  /** optional override for the left hand target (local space of the facing) */
  leftHand?: Vec;
  /** world direction of travel; defaults to the facing. Legs step along it (strafing, walking backward). */
  moveDir?: number;
  /** frame time in seconds. Omitted or 0: no easing, the rig snaps to the pose (previews, first frame). */
  dt?: number;
  /** crouching (GDD 4.1): lower and leaning forward, shorter steps */
  crouch?: boolean;
  /** 0 = walking, 1 = running flat out (sprint, pursuit) */
  run?: number;
  /** throwing (GDD 6.1): progress 0..1 of the throw, undefined when not throwing */
  throw?: number;
};

// throw (GDD 6.1): the right hand goes back behind the shoulder, then swings forward and lets go.
// Targets in the torso's local space; the bottle is held by the neck.
const THROW_BACK = { x: -9, y: 17 };
const THROW_OUT = { x: 27, y: 7 };
const THROW_WINDUP = 0.55;           // fraction of the throw spent winding up (0.15 s of 0.27 s)
export const THROW_RELEASE = 0.85;   // the bottle leaves the hand here
const BOTTLE_LEN = 14;

// Crouch, seen from above. The body is pitched forward: the shoulders and the head move forward, the hips
// back, and more of the back shows (a separate crouched torso sprite, tools/process_rig.py). The thighs
// point forward and out from under the torso and end in the knees at its front corners; the boots are
// tucked under the hips. Empty hands rest on the knees. Walking, the knees move forward and back in turn,
// and the boot of the trailing leg shows behind the body. The thigh sprite is pinned at the knee and its
// hip end slides under the torso, so it is never stretched.
const CROUCH = {
  hip: { x: -8, y: 8 },        // hip joint (y mirrored per side)
  knee: { x: 15.5, y: 19 },    // knee at rest
  kneeStep: 6,                 // the knee moves this far forward / back with each step
  kneeIn: 1.5,                 // ... and this far in toward the body when it is forward
  foot: { x: -6, y: 12.5 },    // heel at rest, under the hips
  footBack: 9,                 // the trailing foot reaches this far back
  footFwd: 6,                  // the leading foot comes this far forward (under the knee)
  toeOut: 0.25,                // boots turned out, rad
  lean: 5,                     // the upper body is this far forward
  headLean: 2,                 // ... and the head this much further
  body: 0.04,                  // torso scale loss (lower: further from the camera)
  head: 0.08,                  // head scale loss
  hands: 1,                    // empty hands: swing position (0 = hanging, 1 = front of the swing), on the knees
  dim: 0.22,                   // the whole body is darker (lower, further from the light)
  gaitAmp: 0.5,                // gait amplitude at full crouch speed (crouch speed / walking speed): full knee movement from here
};
const CROUCH_TIME = 0.15;            // s to crouch / stand up
// Front highlight while the flashlight is held up: light spilling back from the lamp and the lit floor ahead
// catches the hands on the grip, the front of the shoulders and of the hair. Each lit part gets a copy of its
// sprite filled with a warm gradient, brightest at its front end (built once). Normal blending, so it
// batches with the rest of the rig. It is not tinted, so it also shows on the guard's dark silhouette.
const RIM_ALPHA = { torso: 0.45, head: 0.35, hand: 0.55 };
const RIM_DEPTH = { torso: 7, head: 5, hand: 9 };      // world units from the front end to where the light is gone
const CROUCH_SHADOW = 0.85;          // shadow size while crouched

export class CharacterRig {
  readonly images: Phaser.GameObjects.Image[] = [];
  private shadow: Phaser.GameObjects.Image;
  private torso: Phaser.GameObjects.Image;
  private head: Phaser.GameObjects.Image;
  private arm: Record<'L' | 'R', { up: Phaser.GameObjects.Image; lo: Phaser.GameObjects.Image; d: ArmData }>;
  private legs: { tr: Phaser.GameObjects.Image; boot: Phaser.GameObjects.Image; thigh: Phaser.GameObjects.Image }[] = [];
  private torsoCrouch: Phaser.GameObjects.Image;
  private held: Phaser.GameObjects.Image | null = null;
  private hang: Record<'L' | 'R', { up: Phaser.GameObjects.Image; lo: Phaser.GameObjects.Image; hand: Phaser.GameObjects.Image }>;
  private radio: Phaser.GameObjects.Image | null = null;
  private d: CharData;
  /** animation clock (advanced by Pose.dt); drives breathing and other idle motion */
  time = 0;
  private seed: number;
  private ready = false;
  private alpha = 1;
  private legRot = 0;
  private torsoRot = 0;
  private turnPhase = 0;
  private turnAmp = 0;
  private raise = 1;                 // 0 = empty hands at the sides, 1 = flashlight grip
  private crouchK = 0;               // 0 = standing, 1 = crouched
  private ck = 0;                    // ... eased
  private runK = 0;                  // 0 = walking, 1 = running (eased Pose.run)
  private tint = 0xffffff;
  private shade = 1;                 // 1 = lit, 0 = dark silhouette (setShade)
  /** world position of the lamp at the tip of the held flashlight (null while it is lowered) */
  lamp: Vec | null = null;
  private bottle: Phaser.GameObjects.Image | null = null;
  private throwing = false;
  /** front highlights: each follows its part, scaled by how far the flashlight is raised */
  private rims: { src: Phaser.GameObjects.Image; rim: Phaser.GameObjects.Image; k: number }[] = [];
  /** how far each arm is moved out from its measured joint so it lines up with the shoulder tip (signed, local y) */
  private hangOut: Record<'L' | 'R', number>;
  private armOut: Record<'L' | 'R', number>;

  constructor(scene: Phaser.Scene, id: CharacterId, depth: number, opts: { item?: string; radio?: boolean; throwable?: string; rim?: boolean } = {}) {
    this.d = data.characters[id];
    this.seed = id === 'G' ? 1.7 : 0;   // so two characters do not breathe in step
    const torso = this.d.parts.torso;
    const out = (side: 'L' | 'R', hang: boolean) => {
      const sgn = side === 'L' ? -1 : 1;
      const tip = torso.size[1] * (side === 'L' ? torso.origin[1] : 1 - torso.origin[1]);   // shoulder tip, distance from the centre line
      if (hang) {
        const u = this.d.hang[side].upper;
        const edge = Math.abs(this.d.hang[side].shoulder[1]) + u.size[1] * (side === 'L' ? u.origin[1] : 1 - u.origin[1]);
        return sgn * (tip + HANG_FLUSH - edge);
      }
      // grip arm: it points forward and in, so its outer edge at the shoulder is ~0.93 of its half width out
      const a = this.d.arms[side];
      return sgn * Math.max(0, tip + GRIP_FLUSH - (Math.abs(a.shoulder[1]) + a.upper.size[0] * 0.5 * 0.93));
    };
    this.hangOut = { L: out('L', true), R: out('R', true) };
    this.armOut = { L: out('L', false), R: out('R', false) };
    const img = (p: PartImg, z: number) => {
      const im = scene.add.image(0, 0, p.key).setOrigin(p.origin[0], p.origin[1]).setDisplaySize(p.size[0], p.size[1]).setDepth(depth + z * 0.01);
      this.images.push(im);
      return im;
    };
    this.shadow = scene.add.image(0, 0, CharacterRig.shadowTexture(scene)).setDepth(depth - 0.05).setAlpha(0.42);
    for (let i = 0; i < 2; i++) this.legs.push({ tr: img(this.d.trousers, 1), boot: img(this.d.boot, 2), thigh: img(this.d.crouch.thigh, 2.5) });
    if (opts.item) this.held = img(data.items[opts.item], 3);
    this.arm = {
      L: { lo: img(this.d.arms.L.lower, 4), up: img(this.d.arms.L.upper, 5), d: this.d.arms.L },
      R: { lo: img(this.d.arms.R.lower, 4), up: img(this.d.arms.R.upper, 5), d: this.d.arms.R },
    };
    this.torso = img(this.d.parts.torso, 6);
    this.torsoCrouch = img(this.d.crouch.torso, 6.1);
    const hangImgs = (h: HangData) => ({ lo: img(h.lower, 6.3), hand: img(h.hand, 6.5), up: img(h.upper, 6.7) });
    this.hang = { L: hangImgs(this.d.hang.L), R: hangImgs(this.d.hang.R) };
    if (opts.radio) this.radio = img(data.items.I3_radio, 7);
    this.head = img(this.d.parts.head, 8);
    if (opts.throwable) {
      const src = scene.textures.get(opts.throwable).getSourceImage() as HTMLImageElement;
      this.bottle = scene.add.image(0, 0, opts.throwable).setOrigin(0.9, 0.5)
        .setDisplaySize(BOTTLE_LEN, (BOTTLE_LEN * src.height) / src.width).setDepth(depth + 4.5 * 0.01).setVisible(false);
      this.images.push(this.bottle);
    }
    if (opts.rim) {
      // the front of the torso and the head is +x in their sprites; a forearm's front is its hand end
      const add = (src: Phaser.GameObjects.Image, part: PartImg, dir: number, kind: keyof typeof RIM_ALPHA) => {
        const key = CharacterRig.rimTexture(scene, part, dir, RIM_DEPTH[kind]), k = RIM_ALPHA[kind];
        const rim = scene.add.image(0, 0, key).setOrigin(part.origin[0], part.origin[1]).setDisplaySize(part.size[0], part.size[1])
          .setDepth(src.depth + 0.004).setVisible(false);
        this.rims.push({ src, rim, k });
      };
      add(this.torso, this.d.parts.torso, 0, 'torso');
      add(this.torsoCrouch, this.d.crouch.torso, 0, 'torso');
      add(this.head, this.d.parts.head, 0, 'head');
      for (const side of ['L', 'R'] as const) add(this.arm[side].lo, this.d.arms[side].lower, this.d.arms[side].lowerAngle, 'hand');
    }
  }

  /**
   * Warm wash over the front of a part sprite (the side facing `dir`, texture space): the sprite's own
   * shape filled with a gradient that is brightest at its front end and gone `depth` world units back.
   */
  private static rimTexture(scene: Phaser.Scene, part: PartImg, dir: number, depth: number): string {
    const key = `${part.key}_rim`;
    if (scene.textures.exists(key)) return key;
    const img = scene.textures.get(part.key).getSourceImage() as HTMLImageElement;
    const w = img.width, h = img.height, px = w / part.size[0], c = Math.cos(dir), s = Math.sin(dir);
    const out = scene.textures.createCanvas(key, w, h)!, oc = out.getContext();
    // front end: the corner of the (trimmed) sprite furthest along dir
    const front = Math.max(...[[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => x * c + y * s));
    const back = front - depth * px, cx = w / 2, cy = h / 2, mid = cx * c + cy * s;
    const g = oc.createLinearGradient(cx + c * (back - mid), cy + s * (back - mid), cx + c * (front - mid), cy + s * (front - mid));
    g.addColorStop(0, 'rgba(255,220,170,0)'); g.addColorStop(0.6, 'rgba(255,220,170,0.45)'); g.addColorStop(1, 'rgba(255,224,178,1)');
    oc.drawImage(img, 0, 0);
    oc.globalCompositeOperation = 'source-in';
    oc.fillStyle = g; oc.fillRect(0, 0, w, h);
    out.refresh();
    return key;
  }

  /** Front highlights follow their parts; they show while the flashlight is up (grip cross-fade). */
  private syncRims() {
    if (!this.rims.length) return;
    const grip = clamp((this.raise - 0.25) / 0.5, 0, 1);
    for (const { src, rim, k } of this.rims) {
      const a = src.visible ? src.alpha * k * grip : 0;
      rim.setVisible(a > 0.01);
      if (a <= 0.01) continue;
      rim.setPosition(src.x, src.y).setRotation(src.rotation).setDisplaySize(src.displayWidth, src.displayHeight).setAlpha(a);
    }
  }

  /** Soft round contact shadow, shared by all characters. */
  private static shadowTexture(scene: Phaser.Scene): string {
    const key = 'rigShadow';
    if (scene.textures.exists(key)) return key;
    const t = scene.textures.createCanvas(key, 64, 64)!, ctx = t.getContext();
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.6, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); t.refresh();
    return key;
  }

  /** 1 = lit normally, 0 = dark silhouette (applied on the next update) */
  setShade(k: number) { this.shade = clamp(k, 0, 1); }

  setAlpha(a: number) {
    this.alpha = a;
    for (const im of this.images) im.setAlpha(a);
    this.shadow.setAlpha(0.42 * a);
    this.applyArmAlpha();
    this.syncRims();
  }

  /** Cross-fade between the two arm sets while the flashlight is raised or lowered, and into the crouch sprites. */
  private applyArmAlpha() {
    const grip = clamp((this.raise - 0.25) / 0.5, 0, 1);
    for (const side of ['L', 'R'] as const) {
      const a = this.arm[side], h = this.hang[side];
      for (const im of [a.up, a.lo]) im.setVisible(grip > 0).setAlpha(this.alpha * grip);
      for (const im of [h.up, h.lo, h.hand]) im.setVisible(grip < 1).setAlpha(this.alpha * (1 - grip));
    }
    if (this.held) this.held.setVisible(grip > 0).setAlpha(this.alpha * grip);
    if (this.throwing) {
      // throwing: the right arm is the IK arm, whatever the left hand is doing
      const a = this.arm.R, h = this.hang.R;
      for (const im of [a.up, a.lo]) im.setVisible(true).setAlpha(this.alpha);
      for (const im of [h.up, h.lo, h.hand]) im.setVisible(false);
    }
    // crouch: the crouched torso and the thighs fade in over the standing body
    const ck = this.ck;
    this.torso.setVisible(ck < 1);
    for (const im of [this.torsoCrouch, ...this.legs.map((l) => l.thigh)]) im.setVisible(ck > 0).setAlpha(this.alpha * ck);
  }

  /**
   * Turning. The legs stay planted while the facing is inside a dead zone (standing) and are dragged
   * along beyond it; the torso sits between the legs and the facing. Walking closes the dead zone.
   */
  private turnBody(face: number, dt: number, idle: number) {
    if (!this.ready || dt <= 0) { this.legRot = this.torsoRot = face; this.turnAmp = 0; return; }
    const dz = LEG_DEADZONE * idle;
    let d = wrap(face - this.legRot);
    let turn = (d - clamp(d, -dz, dz)) * (1 - Math.exp(-dt / LEG_TAU));
    d -= turn;
    if (Math.abs(d) > LEG_MAX) turn += d - Math.sign(d) * LEG_MAX;
    this.legRot = wrap(this.legRot + turn);
    // turning on the spot: the feet shuffle instead of sliding round
    this.turnPhase += Math.abs(turn) * TURN_STEP_RATE;
    const stepping = Math.abs(turn) / dt > 0.5 ? idle : 0;
    this.turnAmp += (stepping - this.turnAmp) * (1 - Math.exp(-dt / 0.1));
    const want = face - clamp(0.5 * wrap(face - this.legRot), -TORSO_MAX, TORSO_MAX);
    this.torsoRot = wrap(this.torsoRot + wrap(want - this.torsoRot) * (1 - Math.exp(-dt / TORSO_TAU)));
    const off = wrap(face - this.torsoRot);
    if (Math.abs(off) > TORSO_MAX) this.torsoRot = wrap(face - Math.sign(off) * TORSO_MAX);
  }

  update(x: number, y: number, face: number, pose: Pose) {
    const g = pose.gait, amp = clamp(g.amp, 0, 1), idle = 1 - amp, dt = pose.dt ?? 0;
    const ph = Math.sin(g.phase), ph2 = Math.cos(2 * g.phase);   // ph2 = 1 when the body is over the planted foot
    this.time += dt;
    const t = this.time + this.seed;
    const breath = Math.sin(t * BREATH_RATE) * idle;

    this.turnBody(face, dt, idle);
    const up = pose.flashlightUp;
    this.raise = this.ready && dt > 0 ? clamp(this.raise + (up ? 1 : -1) * dt / RAISE_TIME, 0, 1) : up ? 1 : 0;
    const cr = pose.crouch ?? false;
    this.crouchK = this.ready && dt > 0 ? clamp(this.crouchK + (cr ? 1 : -1) * dt / CROUCH_TIME, 0, 1) : cr ? 1 : 0;
    const ck = (this.ck = this.crouchK * this.crouchK * (3 - 2 * this.crouchK));
    const rt = clamp(pose.run ?? 0, 0, 1);
    this.runK = this.ready && dt > 0 ? this.runK + (rt - this.runK) * (1 - Math.exp(-dt / RUN_TAU)) : rt;
    const run = this.runK * (1 - ck);
    // crouched, the gait amplitude is lower (slower); the crouch walk uses its own, full from crouch speed
    const C = CROUCH, camp = clamp(amp / C.gaitAmp, 0, 1), wamp = amp + (camp - amp) * ck;
    this.ready = true;

    const frame = (ox: number, oy: number, rot: number): Place => {
      const c = Math.cos(rot), s = Math.sin(rot);
      return (im, p, localRot) => im.setPosition(ox + p.x * c - p.y * s, oy + p.x * s + p.y * c).setRotation(rot + localRot);
    };
    const sway = ph * SWAY * wamp * (1 + RUN_SWAY * run);
    const legRot = this.legRot, bodyRot = this.torsoRot + sway;
    // the upper body shifts sideways over the planted foot (walking) or with a slow weight shift (standing)
    const lat = -Math.cos(g.phase) * LEAN * amp + Math.sin(t * 0.45) * IDLE_SHIFT * idle;
    const placeLeg = frame(x, y, legRot);
    const fw = C.lean * ck + RUN_LEAN * run;   // crouched or running: the whole upper body is further forward
    // tint: darker when crouched and toward a cold dark silhouette when unlit (setShade)
    const lit = 1 - C.dim * ck, shd = this.shade;
    const ch = (dark: number) => Math.round(255 * lit * (dark + (1 - dark) * shd));
    const tint = (ch(0.27) << 16) | (ch(0.32) << 8) | ch(0.43);   // the silhouette is opaque: dark and cold, but readable
    if (tint !== this.tint) { this.tint = tint; for (const im of this.images) im.setTint(tint); }
    const placeBody = frame(x - Math.sin(this.torsoRot) * lat + Math.cos(this.torsoRot) * fw, y + Math.cos(this.torsoRot) * lat + Math.sin(this.torsoRot) * fw, bodyRot);

    const sh = 1 - (1 - CROUCH_SHADOW) * ck;
    this.shadow.setPosition(x + 3 - ck, y + 4 - ck).setDisplaySize(46 * sh, 50 * sh).setRotation(legRot)
      .setAlpha(this.alpha * (0.42 + 0.2 * ck));

    // legs: boot at the foot (never stretched), trousers stretched from hip to heel.
    // The feet step along the direction of travel, which is not always the facing (strafing, backing up).
    const rel = wrap((pose.moveDir ?? face) - legRot), ca = Math.cos(rel), sa = Math.sin(rel);
    const reach = STRAFE_REACH + (1 - STRAFE_REACH) * Math.abs(ca);
    const bootRot = BOOT_TURN * Math.sin(2 * rel) * amp;
    [-1, 1].forEach((side, i) => {
      const f = footForward(g, side) * reach + side * Math.sin(this.turnPhase) * TURN_STEP * this.turnAmp;
      const half = this.d.boot.length * 0.45;
      const stand = { x: ca * f - Math.cos(bootRot) * half, y: side * FOOT_SPREAD + sa * f - Math.sin(bootRot) * half };
      // crouched: thigh from the hip to the knee (pinned at the knee), shin (the trousers) from the knee
      // back to the boot, which is under the hips or, for the trailing leg, behind the body
      const cy = footCycle(g, side) * camp + side * Math.sin(this.turnPhase) * 0.4 * this.turnAmp;
      const knee = { x: C.knee.x + ca * C.kneeStep * cy, y: side * (C.knee.y - C.kneeIn * Math.max(cy, 0)) + sa * C.kneeStep * 0.5 * cy };
      const fr = cy < 0 ? C.footBack : C.footFwd;
      const tuck = { x: C.foot.x + ca * fr * cy, y: side * C.foot.y + sa * fr * 0.5 * cy };
      const heel = { x: stand.x + (tuck.x - stand.x) * ck, y: stand.y + (tuck.y - stand.y) * ck };
      const hip = { x: HIP.x, y: side * HIP.y };
      const from = { x: hip.x + (knee.x - hip.x) * ck, y: hip.y + (knee.y - hip.y) * ck };
      const v = { x: heel.x - from.x, y: heel.y - from.y };
      const len = Math.max(3, Math.hypot(v.x, v.y));
      const { tr, boot, thigh } = this.legs[i];
      placeLeg(boot, heel, bootRot + side * C.toeOut * ck);
      placeLeg(tr, from, Math.atan2(v.y, v.x));
      tr.setDisplaySize(len + 2, this.d.trousers.size[1]);
      placeLeg(thigh, knee, Math.atan2(knee.y - side * C.hip.y, knee.x - C.hip.x));
    });

    // arms. Flashlight up: two-bone IK, both hands grip it in front of the chest. The grip is aimed
    // along the facing (where the beam goes), not along the lagging, swaying torso.
    // Empty hands: hanging arms that swing with the step. Raising/lowering blends between the two.
    const th = pose.throw;
    this.throwing = th !== undefined && th >= 0;
    this.applyArmAlpha();
    const aim = wrap(face - bodyRot), ac = Math.cos(aim), as = Math.sin(aim);
    const lerp = (a: Vec, b: Vec, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    const smooth = (k: number) => k * k * (3 - 2 * k);
    /** right hand during a throw, starting from where it was (`from`) */
    const throwTarget = (from: Vec) => {
      const t = th ?? 0;
      return t < THROW_WINDUP ? lerp(from, THROW_BACK, smooth(t / THROW_WINDUP))
        : lerp(THROW_BACK, THROW_OUT, smooth((t - THROW_WINDUP) / (1 - THROW_WINDUP)));
    };
    let handThrow: Vec | null = null;
    const toBody = (p: Vec) => ({ x: p.x * ac - p.y * as, y: p.x * as + p.y * ac });
    const e = this.raise * this.raise * (3 - 2 * this.raise);
    if (this.raise > 0.25) {
      const bob = (GRIP_BOB + RUN_GRIP_BOB * run) * ph2 * amp + 0.3 * Math.sin(t * 1.1) * idle - RUN_GRIP_IN * run;
      const gsw = ph * RUN_GRIP_SWAY * run;
      const target = (side: 'L' | 'R', grip: Vec) => {
        const h = this.d.hang[side], gp = toBody({ x: grip.x + bob, y: grip.y + gsw });
        const rx = h.edge[0] + HANG_REST, ry = h.edge[1] + HANG_REST * h.slant + this.hangOut[side];   // wrist of the hanging arm at rest
        return { x: rx + (gp.x - rx) * e, y: ry + (gp.y - ry) * e };
      };
      const handL = this.solveArm('L', target('L', pose.leftHand ?? GRIP_L), placeBody);
      let handR: Vec;
      if (this.throwing) {
        // the left hand keeps the flashlight while the right hand throws
        handThrow = this.solveArm('R', throwTarget(target('R', GRIP_R)), placeBody);
        handR = { x: handL.x + 1, y: handL.y + 3 };
      } else handR = this.solveArm('R', target('R', GRIP_R), placeBody);
      if (this.held) {
        placeBody(this.held, { x: handR.x + ac * HELD_FWD + as, y: handR.y + as * HELD_FWD - ac }, aim);
        const it = this.held, len = it.displayWidth * (1 - it.originX);
        this.lamp = { x: it.x + Math.cos(it.rotation) * len, y: it.y + Math.sin(it.rotation) * len };
      }
    } else this.lamp = null;
    if (this.raise < 0.75) {
      (['L', 'R'] as const).forEach((side, i) => {
        // swing: +1 = front of the swing, -1 = back; opposite to the leg on that side.
        // Crouched: the hands rest forward near the knees and only move a little.
        const sw = (i ? -1 : 1) * ph * amp * (1 - 0.8 * ck) * (1 + RUN_SWING * run) + C.hands * ck;
        if (side === 'R' && this.throwing) {
          if (!handThrow) {
            const h = this.d.hang.R;
            handThrow = this.solveArm('R', throwTarget({ x: h.edge[0] + HANG_REST, y: h.edge[1] + HANG_REST * h.slant + this.hangOut.R }), placeBody);
          }
          return;
        }
        this.hangArm(side, sw, breath * BREATH_ARM, placeBody);
      });
    }
    // the bottle, held by the neck, points away from the shoulder
    if (this.bottle) {
      const show = this.throwing && (th ?? 1) < THROW_RELEASE && !!handThrow;
      this.bottle.setVisible(show);
      if (show && handThrow) {
        const sh = this.d.arms.R.shoulder;
        placeBody(this.bottle, handThrow, Math.atan2(handThrow.y - sh[1], handThrow.x - sh[0]) + Math.PI);
      }
    }

    const bobK = BOB * (1 + RUN_BOB * run);
    const scale = (1 + bobK * ph2 * wamp + BREATH * breath) * (1 - C.body * ck);
    const ts = this.d.parts.torso.size, hs = this.d.parts.head.size, hk = (1 + bobK * 0.6 * ph2 * wamp) * (1 - C.head * ck);
    placeBody(this.torso, { x: 0, y: 0 }, 0);
    this.torso.setDisplaySize(ts[0] * scale, ts[1] * scale);
    const tc = this.d.crouch.torso.size;
    placeBody(this.torsoCrouch, { x: 0, y: 0 }, 0);
    this.torsoCrouch.setDisplaySize(tc[0] * scale, tc[1] * scale);
    if (this.radio) placeBody(this.radio, { x: -2, y: this.d.arms.L.shoulder[1] * 0.62 }, -0.25);
    const hp = this.d.parts.head.pos;
    placeBody(this.head, { x: hp[0] + C.headLean * ck + RUN_HEAD * run, y: hp[1] }, face + sway * 0.4 + HEAD_LOOK * Math.sin(t * 0.7) * idle - bodyRot);
    this.head.setDisplaySize(hs[0] * hk, hs[1] * hk);
    this.syncRims();
  }

  /**
   * Empty hand hanging at the side. The shoulder cap is fixed and drawn on top; the sleeve and the hand
   * (cuff + fist) share one pivot at the wrist and slide along the sleeve, out from under the cap's front
   * edge or back under it. What is behind that edge is cropped away, so nothing shows past the cap.
   * The fist keeps its shape; at both ends of the swing it is higher (closer to the camera) and is
   * drawn a little bigger. `out` moves the whole arm away from the body (breathing).
   */
  private hangArm(side: 'L' | 'R', sw: number, out: number, place: Place) {
    const h = this.d.hang[side], im = this.hang[side];
    const f = Math.max(sw, 0), b = Math.max(-sw, 0);
    const oy = Math.sign(h.shoulder[1]) * out + this.hangOut[side];
    // length of sleeve showing ahead of the cap's edge; below zero the cuff is under the cap
    const v = clamp(HANG_REST + f * HANG_FWD - b * HANG_BACK, -h.cuff, h.reach);
    const wrist = { x: h.edge[0] + v, y: h.edge[1] + v * h.slant + oy };
    const lf = Math.min(f, 1.3), lb = Math.min(b, 1.3);   // running swings further, but the hand doesn't keep growing
    const lift = 1 + HAND_LIFT_FWD * lf * lf + HAND_LIFT_BACK * lb * lb;

    place(im.up, { x: h.shoulder[0], y: h.shoulder[1] + oy }, 0);
    place(im.lo, wrist, 0);
    place(im.hand, wrist, 0);
    im.hand.setDisplaySize(h.hand.size[0] * lift, h.hand.size[1] * lift);
    const crop = (image: Phaser.GameObjects.Image, part: PartImg, scale: number) => {
      const px = image.frame.width / part.size[0];   // texture pixels per world unit
      const x = clamp((part.origin[0] * part.size[0] - (v + HANG_COVER) / scale) * px, 0, image.frame.width);
      image.setCrop(x, 0, image.frame.width - x, image.frame.height);
    };
    crop(im.lo, h.lower, 1);
    crop(im.hand, h.hand, lift);
  }

  /**
   * Two-bone IK in local space. The forearm + hand keeps its length (so the hand never distorts);
   * the upper arm shortens down to half its length when the hand is close to the shoulder,
   * which reads as an arm hanging down when seen from above, and draws up to ARM_EXTEND longer
   * to reach a grip held out in front.
   */
  private solveArm(side: 'L' | 'R', target: Vec, place: Place): Vec {
    const a = this.arm[side], d = a.d;
    const S = { x: d.shoulder[0], y: d.shoulder[1] + this.armOut[side] };
    let tx = target.x - S.x, ty = target.y - S.y;
    let dist = Math.hypot(tx, ty);
    const la = d.lowerLen;
    const ua = Phaser.Math.Clamp(dist / 0.9 - la, d.upperLen * 0.5, d.upperLen * ARM_EXTEND);
    const max = (ua + la) * 0.999;
    if (dist > max) { tx *= max / dist; ty *= max / dist; dist = max; }
    dist = Math.max(dist, Math.abs(ua - la) + 0.01);
    const base = Math.atan2(ty, tx);
    const off = Math.acos(Phaser.Math.Clamp((ua * ua + dist * dist - la * la) / (2 * ua * dist), -1, 1));
    // elbow bends outward (away from the centre line)
    const c1 = base + off, c2 = base - off;
    const upAng = Math.abs(S.y + Math.sin(c1) * ua) > Math.abs(S.y + Math.sin(c2) * ua) ? c1 : c2;
    const E = { x: S.x + Math.cos(upAng) * ua, y: S.y + Math.sin(upAng) * ua };
    const loAng = Math.atan2(S.y + ty - E.y, S.x + tx - E.x);
    place(a.up, S, upAng - d.upperAngle);
    place(a.lo, E, loAng - d.lowerAngle);
    // upper arm images run along image y: shorten along y only
    a.up.setDisplaySize(d.upper.size[0], d.upper.size[1] * (ua / d.upperLen));
    return { x: E.x + Math.cos(loAng) * la, y: E.y + Math.sin(loAng) * la };
  }
}
