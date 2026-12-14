// 2D character rig: torso, head, two-bone arms (IK), legs (trousers + boot) and held items.
// Local space: +x = facing direction, +y = the character's right side, origin = shoulder centre.
// Part data comes from tools/process_rig.py (assets/rig/rig.json).
import * as Phaser from 'phaser';
import rigData from '../assets/rig/rig.json';
import { type Gait } from './gait';

type PartImg = { key: string; origin: number[]; size: number[] };
type ArmData = { upper: PartImg; lower: PartImg; shoulder: number[]; upperAngle: number; lowerAngle: number; upperLen: number; lowerLen: number };
type HangData = { upper: PartImg; lower: PartImg; hand: PartImg; shoulder: number[]; elbow: number[]; wrist: number[] };
type CharData = {
  parts: { torso: PartImg & { pos: number[] }; head: PartImg & { pos: number[] } };
  arms: { L: ArmData; R: ArmData };
  boot: PartImg & { length: number }; trousers: PartImg & { length: number };
  hang: { L: HangData; R: HangData };
};
const data = rigData as unknown as { pxPerUnit: number; characters: Record<'P' | 'G', CharData>; items: Record<string, PartImg> };

export type CharacterId = 'P' | 'G';
export type Vec = { x: number; y: number };

// ---- pose tuning (world units) ----
const HIP = { x: -3, y: 6.5 };       // hip joint, y mirrored per side
const FOOT_SWING = 21;               // matches the step length in gait.ts
const FOOT_SPREAD = 7.5;
// empty hands: hanging arm (upper arm, forearm, cuff + fist). At rest it matches the relaxed pose.
const HANG_FWD = 5;                  // wrist moves this far forward at the front of the swing
const HANG_BACK = 3.8;               // ... and this far back at the back of the swing
const HANG_IN = 1.2;                 // wrist moves slightly in toward the body when it swings forward
const HANG_ELBOW_FOLLOW = 0.45;      // the elbow moves this fraction of the wrist offset
// At the ends of the swing the hand rises toward the camera, so from above it looks bigger
// (like the hands holding the flashlight). Height ~ 1 - cos(angle), i.e. ~ swing^2.
// Base size of the hanging fist. The relaxed reference draws it at ~7% of the torso width; a real
// fist seen from above is ~9 cm deep (hand breadth) vs ~48 cm shoulders, i.e. ~17%, and the
// flashlight-grip hands are already ~7 units. 1.0 = relaxed-pose size.
const HAND_SIZE = 1.4;
const HAND_LIFT_FWD = 0.24;          // hand scale +24% at the front of the swing
const HAND_LIFT_BACK = 0.1;          // +10% at the back (the hand rises less behind the body)
const FOREARM_LIFT = 0.45;           // forearm widens by this fraction of the hand lift (wrist end rises)
// two-handed flashlight grip in front of the chest (like the original sprite)
const GRIP_R = { x: 23, y: 3 };
const GRIP_L = { x: 21.5, y: -2.5 };
const SWAY = 0.06;

export type Pose = {
  gait: Gait;
  /** true: right hand holds the flashlight forward; false: lowered at the side */
  flashlightUp: boolean;
  /** optional override for the left hand target (local space) */
  leftHand?: Vec;
};

export class CharacterRig {
  readonly images: Phaser.GameObjects.Image[] = [];
  private shadow: Phaser.GameObjects.Image;
  private torso: Phaser.GameObjects.Image;
  private head: Phaser.GameObjects.Image;
  private arm: Record<'L' | 'R', { up: Phaser.GameObjects.Image; lo: Phaser.GameObjects.Image; d: ArmData }>;
  private legs: { tr: Phaser.GameObjects.Image; boot: Phaser.GameObjects.Image }[] = [];
  private held: Phaser.GameObjects.Image | null = null;
  private hang: Record<'L' | 'R', { up: Phaser.GameObjects.Image; lo: Phaser.GameObjects.Image; hand: Phaser.GameObjects.Image }>;
  private radio: Phaser.GameObjects.Image | null = null;
  private d: CharData;

  constructor(scene: Phaser.Scene, id: CharacterId, depth: number, opts: { item?: string; radio?: boolean } = {}) {
    this.d = data.characters[id];
    const img = (p: PartImg, z: number) => {
      const im = scene.add.image(0, 0, p.key).setOrigin(p.origin[0], p.origin[1]).setDisplaySize(p.size[0], p.size[1]).setDepth(depth + z * 0.01);
      this.images.push(im);
      return im;
    };
    this.shadow = scene.add.image(0, 0, CharacterRig.shadowTexture(scene)).setDepth(depth - 0.05).setAlpha(0.42);
    for (let i = 0; i < 2; i++) this.legs.push({ tr: img(this.d.trousers, 1), boot: img(this.d.boot, 2) });
    if (opts.item) this.held = img(data.items[opts.item], 3);
    this.arm = {
      L: { lo: img(this.d.arms.L.lower, 4), up: img(this.d.arms.L.upper, 5), d: this.d.arms.L },
      R: { lo: img(this.d.arms.R.lower, 4), up: img(this.d.arms.R.upper, 5), d: this.d.arms.R },
    };
    this.torso = img(this.d.parts.torso, 6);
    const hangImgs = (h: HangData) => ({ up: img(h.upper, 6.3), lo: img(h.lower, 6.5), hand: img(h.hand, 6.7) });
    this.hang = { L: hangImgs(this.d.hang.L), R: hangImgs(this.d.hang.R) };
    if (opts.radio) this.radio = img(data.items.I3_radio, 7);
    this.head = img(this.d.parts.head, 8);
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

  setAlpha(a: number) {
    for (const im of this.images) im.setAlpha(a);
    this.shadow.setAlpha(0.42 * a);
  }

  update(x: number, y: number, face: number, pose: Pose) {
    const g = pose.gait, ph = Math.sin(g.phase), amp = g.amp;
    const sway = ph * SWAY * amp;
    const legRot = face, bodyRot = face + sway;
    const toWorld = (p: Vec, rot: number) => {
      const c = Math.cos(rot), s = Math.sin(rot);
      return { x: x + p.x * c - p.y * s, y: y + p.x * s + p.y * c };
    };
    const place = (im: Phaser.GameObjects.Image, p: Vec, rot: number, localRot: number) => {
      const w = toWorld(p, rot);
      im.setPosition(w.x, w.y).setRotation(rot + localRot);
    };

    this.shadow.setPosition(x + 3, y + 4).setDisplaySize(46, 50).setRotation(face);

    // legs: boot at the planted foot (never stretched), trousers stretched from hip to heel
    [-1, 1].forEach((side, i) => {
      const raw = side * ph * FOOT_SWING * amp, fwd = raw < 0 ? raw * 0.65 : raw;   // trailing foot stays closer, mostly under the backpack
      const heel = { x: fwd - this.d.boot.length * 0.45, y: side * FOOT_SPREAD };
      const hip = { x: HIP.x, y: side * HIP.y };
      const v = { x: heel.x - hip.x, y: heel.y - hip.y };
      const len = Math.max(3, Math.hypot(v.x, v.y));
      const { tr, boot } = this.legs[i];
      place(boot, heel, legRot, 0);
      place(tr, hip, legRot, Math.atan2(v.y, v.x));
      tr.setDisplaySize(len + 2, this.d.trousers.size[1]);
    });

    // arms. Flashlight on: two-bone IK, both hands grip it in front of the chest.
    // Empty hands: one 'hanging arm' sprite per side (shoulder, sleeve and fist along the body side),
    // stretched/shortened from the shoulder so the hand swings forward and back with the step.
    const up = pose.flashlightUp;
    for (const side of ['L', 'R'] as const) {
      this.arm[side].up.setVisible(up); this.arm[side].lo.setVisible(up);
      for (const im of Object.values(this.hang[side])) im.setVisible(!up);
    }
    if (up) {
      this.solveArm('L', pose.leftHand ?? GRIP_L, bodyRot, place);
      const handR = this.solveArm('R', GRIP_R, bodyRot, place);
      if (this.held) place(this.held.setVisible(true), { x: handR.x, y: handR.y - 1 }, bodyRot, 0);
    } else {
      if (this.held) this.held.setVisible(false);
      (['L', 'R'] as const).forEach((side, i) => {
        // swing: +1 = front of the swing, -1 = back; opposite to the leg on that side
        const sw = (i ? -1 : 1) * ph * amp;
        this.hangArm(side, sw, bodyRot, place);
      });
    }

    place(this.torso, { x: 0, y: 0 }, bodyRot, 0);
    if (this.radio) place(this.radio, { x: -2, y: this.d.arms.L.shoulder[1] * 0.62 }, bodyRot, -0.25);
    const hp = this.d.parts.head.pos;
    place(this.head, { x: hp[0], y: hp[1] }, face + sway * 0.4, 0);
  }

  /**
   * Empty hand hanging at the side. Upper arm pivots at the shoulder, forearm at the elbow,
   * cuff + fist at the wrist. Swinging moves the wrist forward/back; at both ends of the swing
   * the hand is higher (closer to the camera), so the hand and the wrist end of the forearm grow.
   */
  private hangArm(side: 'L' | 'R', sw: number, rot: number, place: (im: Phaser.GameObjects.Image, p: Vec, rot: number, lr: number) => void) {
    const h = this.d.hang[side], im = this.hang[side];
    const f = Math.max(sw, 0), b = Math.max(-sw, 0);
    const inward = -Math.sign(h.wrist[1]);
    const dx = f * HANG_FWD - b * HANG_BACK, dy = inward * f * HANG_IN;
    const S = { x: h.shoulder[0], y: h.shoulder[1] };
    const E0 = { x: h.elbow[0], y: h.elbow[1] }, W0 = { x: h.wrist[0], y: h.wrist[1] };
    const E = { x: E0.x + dx * HANG_ELBOW_FOLLOW, y: E0.y + dy * HANG_ELBOW_FOLLOW };
    const W = { x: W0.x + dx, y: W0.y + dy };
    const lift = 1 + HAND_LIFT_FWD * f * f + HAND_LIFT_BACK * b * b;
    const hs = HAND_SIZE * lift;
    const ang = (a: Vec, c: Vec) => Math.atan2(c.y - a.y, c.x - a.x);
    const len = (a: Vec, c: Vec) => Math.hypot(c.x - a.x, c.y - a.y);

    const upRot = ang(S, E) - ang(S, E0);
    place(im.up, S, rot, upRot);
    im.up.setDisplaySize(h.upper.size[0] * len(S, E) / len(S, E0), h.upper.size[1]);

    const loRot = ang(E, W) - ang(E0, W0);
    place(im.lo, E, rot, loRot);
    im.lo.setDisplaySize(h.lower.size[0] * len(E, W) / len(E0, W0), h.lower.size[1] * (1 + (lift - 1) * FOREARM_LIFT));

    place(im.hand, W, rot, loRot);
    im.hand.setDisplaySize(h.hand.size[0] * hs, h.hand.size[1] * hs);
  }

  /**
   * Two-bone IK in local space. The forearm + hand keeps its length (so the hand never distorts);
   * the upper arm shortens down to half its length when the hand is close to the shoulder,
   * which reads as an arm hanging down when seen from above.
   */
  private solveArm(side: 'L' | 'R', target: Vec, rot: number, place: (im: Phaser.GameObjects.Image, p: Vec, rot: number, lr: number) => void): Vec {
    const a = this.arm[side], d = a.d;
    const S = { x: d.shoulder[0], y: d.shoulder[1] };
    let tx = target.x - S.x, ty = target.y - S.y;
    let dist = Math.hypot(tx, ty);
    const la = d.lowerLen;
    const ua = Phaser.Math.Clamp(dist / 0.9 - la, d.upperLen * 0.5, d.upperLen);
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
    place(a.up, S, rot, upAng - d.upperAngle);
    place(a.lo, E, rot, loAng - d.lowerAngle);
    // upper arm images run along image y: shorten along y only
    a.up.setDisplaySize(d.upper.size[0], d.upper.size[1] * (ua / d.upperLen));
    return { x: E.x + Math.cos(loAng) * la, y: E.y + Math.sin(loAng) * la };
  }
}
