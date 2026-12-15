import * as Phaser from 'phaser';
import { controls } from '../controls';
import { SILENT_AMP } from '../gait';
import { setTextColor } from '../text';

// HUD layout in reference pixels (1280x720, mockup v3 with HUD x1.25), scaled by screen height.
const REF_H = 720;
const JOY_R = 97;          // joystick ring radius
const KNOB_R = 40;
const JOY_GRAB = 1.6;      // touches within 1.6x the ring radius grab the joystick
const JOY_DEAD = 0.12;     // pushes smaller than this fraction of the ring radius do nothing; the rest is rescaled to 0..1
const SPRINT_PUSH = 1.45;  // finger further than this many ring radii from the centre: sprint (GDD 4.3) ...
const SPRINT_KEEP = 1.25;  // ... until it comes back inside this
const LOOK_R = 80;         // drag distance for a full look / peek
const BTN_R = 47;          // secondary button radius
const ACT_R = 72;          // interact button radius (mockup v3: 58 x 1.25)
const AIM_R = 110;         // LEMPAR drag distance for the longest throw
const TEXT = '#d8d4c8';
const HUD = 1.25;          // HUD scale (mockup v3)
const ICON_COL = { '?': 0xc9a14a, '!': 0xb5473f, search: 0x9a978f } as const;
const HIDE_FADE = 0.25;
const ACT_FADE = 0.15;
// how visible the player is (GDD 3.7 B), under the stamina bar
const EXPOSURE = {
  gelap: { text: 'GELAP', col: 0x7d93a3, open: 0.25 },
  senter: { text: 'SENTER MENYALA', col: 0xc9a14a, open: 0.75 },
  terang: { text: 'TERANG', col: 0xd07a3a, open: 1 },
  sembunyi: { text: 'TERSEMBUNYI', col: 0x5f93a8, open: 0 },
} as const;
const ACT_FADE_UNUSED = 0;     // s: the interact button fades in when something is in reach, out when nothing is (GDD 4.3)    // s: the hiding vignette fades in / out

export class UIScene extends Phaser.Scene {
  private u = 1;
  private joyRing!: Phaser.GameObjects.Graphics;
  private joyPointer: number | null = null;
  private joyBase = { x: 0, y: 0 };
  private joyKnob = { x: 0, y: 0 };
  private lookPointer: number | null = null;
  private lookStart = { x: 0, y: 0 };
  private lookKnob = { x: 0, y: 0 };
  private flashBtn!: Phaser.GameObjects.Container;
  private flashG!: Phaser.GameObjects.Graphics;
  private crouchBtn!: Phaser.GameObjects.Container;
  private crouchG!: Phaser.GameObjects.Graphics;
  private staminaLabel!: Phaser.GameObjects.Text;
  private exposureLabel!: Phaser.GameObjects.Text;
  private shownExposure = '';
  private actBtn!: Phaser.GameObjects.Container;
  private actG!: Phaser.GameObjects.Graphics;
  private throwBtn!: Phaser.GameObjects.Container;
  private throwG!: Phaser.GameObjects.Graphics;
  private aimPointer: number | null = null;
  private aimKnob = { x: 0, y: 0 };
  private slotG!: Phaser.GameObjects.Graphics;
  private slotText!: Phaser.GameObjects.Text;
  private winBox!: Phaser.GameObjects.Container;
  private shownObjective = '';
  private objective!: Phaser.GameObjects.Text;
  private objectiveBg!: Phaser.GameObjects.Graphics;
  private seenText!: Phaser.GameObjects.Text;
  private seenEdge!: Phaser.GameObjects.Graphics;
  private hideVignette!: Phaser.GameObjects.Image;
  private hideK = 0;
  private actK = 0;
  private actShown = '';
  private fpsT = 0;                // the FPS label is refreshed twice a second (each change re-uploads its texture)
  private hud!: Phaser.GameObjects.Graphics;
  private healthLabel!: Phaser.GameObjects.Text;
  private edgeIcon!: Phaser.GameObjects.Graphics;
  private edgeText!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private fps!: Phaser.GameObjects.Text;
  private fullBtn!: Phaser.GameObjects.Text;

  constructor() { super('UI'); }

  create() {
    this.input.addPointer(2);
    this.hideVignette = this.add.image(0, 0, this.makeVignetteTexture()).setOrigin(0).setVisible(false);
    this.seenEdge = this.add.graphics();
    this.joyRing = this.add.graphics();
    this.objectiveBg = this.add.graphics();
    this.objective = this.add.text(0, 0, 'Jelajahi apartemen. Jangan sampai tertangkap penjaga.', { fontFamily: 'sans-serif', fontStyle: '600', color: TEXT }).setOrigin(0.5);
    this.seenText = this.add.text(0, 0, 'DIKEJAR!', { fontFamily: 'sans-serif', fontStyle: 'bold', color: '#d04a3f' }).setOrigin(0.5).setVisible(false);
    this.hud = this.add.graphics();
    this.healthLabel = this.add.text(0, 0, 'HEALTH', { fontFamily: 'sans-serif', fontStyle: '600', color: TEXT }).setOrigin(0, 1);
    this.staminaLabel = this.add.text(0, 0, 'STAMINA', { fontFamily: 'sans-serif', fontStyle: '600', color: TEXT }).setOrigin(0, 1);
    this.exposureLabel = this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontStyle: '700', color: TEXT }).setOrigin(0, 0.5);
    this.edgeIcon = this.add.graphics();
    this.edgeText = this.add.text(0, 0, '?', { fontFamily: 'sans-serif', fontStyle: '800', color: '#c9a14a' }).setOrigin(0.5).setVisible(false);
    this.message = this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontStyle: 'bold', color: TEXT, stroke: '#000000', strokeThickness: 5 }).setOrigin(0.5).setAlpha(0);
    this.hint = this.add.text(0, 0, 'Prototipe 3A · WASD · Shift: sprint · Z: pelan · C: jongkok · F: senter · E: aksi (ambil / sembunyi / lampu / kabur) · T: lempar botol · ?listrik=mati: listrik padam', { fontFamily: 'sans-serif', color: 'rgba(216,212,200,0.55)' }).setOrigin(0, 1);
    this.fps = this.add.text(0, 0, '', { fontFamily: 'monospace', color: 'rgba(216,212,200,0.55)' }).setOrigin(1, 1);
    this.fullBtn = this.add.text(0, 0, '⛶', { fontFamily: 'sans-serif', color: TEXT }).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    this.fullBtn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.scale.toggleFullscreen());
    this.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, () => this.scale.lockOrientation('landscape'));
    this.fullBtn.setVisible(this.scale.fullscreen.available);

    this.flashG = this.add.graphics();
    const flashLabel = this.add.text(0, 0, 'SENTER', { fontFamily: 'sans-serif', fontStyle: 'bold', color: TEXT }).setOrigin(0.5).setName('label');
    this.flashBtn = this.add.container(0, 0, [this.flashG, flashLabel]);
    this.flashBtn.setSize(BTN_R * 2, BTN_R * 2).setInteractive({ useHandCursor: true });
    this.flashBtn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => { controls.flashlight = !controls.flashlight; });

    this.crouchG = this.add.graphics();
    const crouchLabel = this.add.text(0, 0, 'JONGKOK', { fontFamily: 'sans-serif', fontStyle: 'bold', color: TEXT }).setOrigin(0.5).setName('label');
    this.crouchBtn = this.add.container(0, 0, [this.crouchG, crouchLabel]);
    this.crouchBtn.setSize(BTN_R * 2, BTN_R * 2).setInteractive({ useHandCursor: true });
    this.crouchBtn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => { controls.crouch = !controls.crouch; });

    // interact (contextual, GDD 13) and throw (drag to aim, GDD 4.3)
    this.actG = this.add.graphics();
    const actLabel = this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontStyle: 'bold', color: TEXT }).setOrigin(0.5).setName('label');
    this.actBtn = this.add.container(0, 0, [this.actG, actLabel]);
    this.actBtn.setSize(ACT_R * 2, ACT_R * 2).setInteractive({ useHandCursor: true });
    this.actBtn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => { if (controls.interactLabel) controls.interact = true; });
    this.throwG = this.add.graphics();
    const throwLabel = this.add.text(0, 0, 'LEMPAR', { fontFamily: 'sans-serif', fontStyle: 'bold', color: TEXT }).setOrigin(0.5).setName('label');
    this.throwBtn = this.add.container(0, 0, [this.throwG, throwLabel]);
    this.throwBtn.setSize(BTN_R * 2, BTN_R * 2).setInteractive({ useHandCursor: true });
    this.throwBtn.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      if (controls.bottles <= 0 || controls.hidden || this.aimPointer !== null) return;
      this.aimPointer = p.id;
      this.aimKnob = { x: this.throwBtn.x, y: this.throwBtn.y };
      Object.assign(controls.aim, { active: true, dx: 0, dy: 0, k: 0, cancel: true });
    });
    this.slotG = this.add.graphics();
    this.slotText = this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontStyle: 'bold', color: TEXT }).setOrigin(1, 1);
    this.winBox = this.add.container(0, 0).setVisible(false);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.onUp, this);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);

    this.layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this));
  }

  private restPos() {
    // mockup v3: joystick centre at (150, 590) on 1280x720, HUD x1.25 from the bottom-left corner
    return { x: 187 * this.u, y: this.scale.height - 162 * this.u };
  }

  private layout() {
    const { width: W, height: H } = this.scale;
    const u = (this.u = H / REF_H);
    const fs = (px: number) => `${Math.round(px * u)}px`;

    this.objective.setFontSize(fs(19)).setPosition(W / 2, 42 * u);
    const ow = this.objective.width + 40 * u, oh = 48 * u;
    this.objectiveBg.clear().fillStyle(0x000000, 0.5).fillRoundedRect(W / 2 - ow / 2, 42 * u - oh / 2, ow, oh, 10 * u);
    this.seenText.setFontSize(fs(30)).setPosition(W / 2, 100 * u);
    this.healthLabel.setFontSize(fs(12 * HUD)).setPosition(28 * HUD * u, (34 - 5) * HUD * u);
    this.staminaLabel.setFontSize(fs(12 * HUD)).setPosition(28 * HUD * u, (70 - 5) * HUD * u);
    this.exposureLabel.setFontSize(fs(11 * HUD)).setPosition(50 * HUD * u, 100 * HUD * u);
    this.edgeText.setFontSize(fs(24));
    this.message.setFontSize(fs(26)).setPosition(W / 2, H * 0.32);
    this.hint.setFontSize(fs(13)).setPosition(24 * u, H - 12 * u);
    this.fps.setFontSize(fs(13)).setPosition(W - 24 * u, H - 12 * u);
    this.fullBtn.setFontSize(fs(34)).setPosition(W - 24 * u, 14 * u);

    // flashlight button: bottom-right, same place as SENTER in mockup v3
    this.flashBtn.setPosition(W - 275 * u, H - 230 * u).setScale(u);
    (this.flashBtn.getByName('label') as Phaser.GameObjects.Text).setFontSize('14px').setPosition(0, BTN_R - 18);
    // crouch button: below-left of SENTER, as JONGKOK in mockup v3
    this.crouchBtn.setPosition(W - 312 * u, H - 88 * u).setScale(u);
    (this.crouchBtn.getByName('label') as Phaser.GameObjects.Text).setFontSize('14px').setPosition(0, BTN_R - 18);
    // interact (AMBIL / SEMBUNYI / ...) and LEMPAR: mockup v3 positions, x1.25 from the bottom-right corner
    this.actBtn.setPosition(W - 162 * u, H - 150 * u).setScale(u);
    (this.actBtn.getByName('label') as Phaser.GameObjects.Text).setFontSize('16px').setPosition(0, ACT_R - 24);
    this.throwBtn.setPosition(W - 162 * u, H - 297 * u).setScale(u);
    (this.throwBtn.getByName('label') as Phaser.GameObjects.Text).setFontSize('14px').setPosition(0, BTN_R - 18);
    this.slotText.setFontSize(fs(14));

    if (this.joyPointer === null) { this.joyBase = this.restPos(); this.joyKnob = { ...this.joyBase }; }
  }

  // Left side: joystick. A touch inside the ring uses the ring where it is. A touch that starts outside it
  // (within JOY_GRAB x radius, or anywhere in the lower-left zone) moves the ring under the finger, so the
  // push always starts from zero and a touch far from the ring can't sprint at once. The ring goes back
  // to its place when the finger lifts.
  // Right side: look drag. Measured from where the finger went down (floating, no fixed ring).
  private onDown(p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    if (over.length) return;
    const { width: W, height: H } = this.scale;
    const nearJoy = Math.hypot(p.x - this.joyBase.x, p.y - this.joyBase.y) < JOY_R * JOY_GRAB * this.u;
    if (this.joyPointer === null && (nearJoy || (p.x < W * 0.4 && p.y > H * 0.35))) {
      this.joyPointer = p.id;
      const R = JOY_R * this.u;
      if (Math.hypot(p.x - this.joyBase.x, p.y - this.joyBase.y) > R) {
        this.joyBase = { x: Phaser.Math.Clamp(p.x, R, W - R), y: Phaser.Math.Clamp(p.y, R, H - R) };
      }
      this.moveJoy(p);
    } else if (this.lookPointer === null && p.x >= W * 0.5) {
      this.lookPointer = p.id;
      this.lookStart = { x: p.x, y: p.y };
      this.lookKnob = { x: p.x, y: p.y };
      controls.lookActive = true;
    }
  }

  private moveJoy(p: Phaser.Input.Pointer) {
    const R = JOY_R * this.u;
    let dx = p.x - this.joyBase.x, dy = p.y - this.joyBase.y;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    this.joyKnob = { x: this.joyBase.x + dx, y: this.joyBase.y + dy };
    const m = Math.min(1, d / R), out = m <= JOY_DEAD ? 0 : (m - JOY_DEAD) / (1 - JOY_DEAD);
    controls.joyX = d > 0 ? (dx / Math.min(d, R)) * out : 0; controls.joyY = d > 0 ? (dy / Math.min(d, R)) * out : 0;
    controls.sprint = d > R * (controls.sprint ? SPRINT_KEEP : SPRINT_PUSH);
  }

  /** LEMPAR drag: away from the button aims (direction and distance); back on the button cancels. */
  private moveAim(p: Phaser.Input.Pointer) {
    const bx = this.throwBtn.x, by = this.throwBtn.y, R = AIM_R * this.u;
    let dx = p.x - bx, dy = p.y - by;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    this.aimKnob = { x: bx + dx, y: by + dy };
    const cancel = d < BTN_R * this.u;
    Object.assign(controls.aim, { active: true, dx, dy, k: Math.min(1, d / R), cancel });
  }

  private onMove(p: Phaser.Input.Pointer) {
    if (p.id === this.aimPointer) { this.moveAim(p); return; }
    if (p.id === this.joyPointer) this.moveJoy(p);
    else if (p.id === this.lookPointer) {
      const R = LOOK_R * this.u;
      let dx = p.x - this.lookStart.x, dy = p.y - this.lookStart.y;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      this.lookKnob = { x: this.lookStart.x + dx, y: this.lookStart.y + dy };
      controls.lookX = dx / R; controls.lookY = dy / R;
    }
  }

  private onUp(p: Phaser.Input.Pointer) {
    if (p.id === this.aimPointer) {
      this.aimPointer = null;
      if (!controls.aim.cancel && controls.aim.k > 0.05) controls.throwNow = true;
      controls.aim.active = false;
      return;
    }
    if (p.id === this.joyPointer) {
      this.joyPointer = null;
      controls.joyX = 0; controls.joyY = 0; controls.sprint = false;
      this.joyBase = this.restPos();
      this.joyKnob = { ...this.joyBase };
    } else if (p.id === this.lookPointer) {
      this.lookPointer = null;
      controls.lookActive = false; controls.lookX = 0; controls.lookY = 0;
    }
  }

  /** Guard icon at the screen edge when the guard is off-screen (GDD 5.5). */
  private drawEdgeIcon() {
    const ic = controls.guardIcon, g = this.edgeIcon.clear();
    this.edgeText.setVisible(false);
    if (!ic) return;
    const cam = this.scene.get('Game').cameras.main, u = this.u;
    const { width: W, height: H } = this.scale;
    const sx = (ic.x - cam.worldView.x) * cam.zoom, sy = (ic.y - cam.worldView.y) * cam.zoom;
    const m = 44 * u;
    if (sx > m * 0.5 && sx < W - m * 0.5 && sy > m * 0.5 && sy < H - m * 0.5) return;
    const top = 110 * u;   // keep clear of the health bar and the objective
    const cx = Phaser.Math.Clamp(sx, m, W - m), cy = Phaser.Math.Clamp(sy, top, H - m);
    const col = ICON_COL[ic.kind], a = Math.atan2(sy - cy, sx - cx), r = 18 * u;
    const tip = (d: number, s: number) => ({ x: cx + Math.cos(a) * d - Math.sin(a) * s, y: cy + Math.sin(a) * d + Math.cos(a) * s });
    const p1 = tip(r + 14 * u, 0), p2 = tip(r + 4 * u, -8 * u), p3 = tip(r + 4 * u, 8 * u);
    g.fillStyle(col, 1).fillTriangle(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    g.fillStyle(0x080808, 0.72).fillCircle(cx, cy, r);
    g.lineStyle(2.5 * u, col, 1).strokeCircle(cx, cy, r);
    if (ic.kind === '?') {
      g.lineStyle(4 * u, col, 1).beginPath();
      g.arc(cx, cy, r + 4 * u, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, ic.fill));
      g.strokePath();
    }
    setTextColor(this.edgeText, '#' + col.toString(16).padStart(6, '0'));
    this.edgeText.setVisible(true).setPosition(cx, cy + 1).setText(ic.kind === '!' ? '!' : '?');
  }

  /** Interact and LEMPAR buttons, the aim drag, the quick slots (bottles, key). Local units, containers scaled by u. */
  private drawActions(dt: number) {
    const u = this.u, { width: W } = this.scale;
    const label = controls.interactLabel, on = !!label, info = 0x5f93a8;
    // only shown while there is something to use (GDD 4.3, decision 9); always in the same place
    this.actK = Phaser.Math.Clamp(this.actK + (on ? 1 : -1) * (dt / ACT_FADE), 0, 1);
    this.actBtn.setVisible(this.actK > 0).setAlpha(this.actK);
    // drawn only when the label changes; while fading out it keeps the last one
    if (on && label !== this.actShown) {
      this.actShown = label;
      const g = this.actG.clear();
      g.fillStyle(0x0a0a0a, 0.55).fillCircle(0, 0, ACT_R);
      g.lineStyle(3, on ? info : 0xd8d4c8, on ? 0.95 : 0.3).strokeCircle(0, 0, ACT_R);
      g.lineStyle(4, on ? info : 0xd8d4c8, on ? 1 : 0.35);
      if (label === 'MATIKAN' || label === 'NYALAKAN' || label === 'SEKRING') {
        // light bulb
        g.beginPath(); g.arc(0, -16, 12, Math.PI * 0.8, Math.PI * 2.2); g.strokePath();
        g.lineBetween(-6, -4, 6, -4); g.lineBetween(-5, 1, 5, 1); g.lineBetween(-7, -8, -6, -4); g.lineBetween(7, -8, 6, -4);
        if (label === 'NYALAKAN') g.fillStyle(info, 0.5).fillCircle(0, -16, 7);
      } else if (label === 'SEMBUNYI' || label === 'KELUAR' || label === 'KABUR') {
        // door
        g.strokeRect(-14, -30, 28, 38); g.lineBetween(0, -30, 0, 8);
        g.fillStyle(on ? info : 0xd8d4c8, 1).fillRect(-6, -12, 3, 5).fillRect(3, -12, 3, 5);
      } else {
        // hand
        g.beginPath(); g.moveTo(-14, -24); g.lineTo(-14, -2); g.lineTo(-10, 8); g.lineTo(10, 8); g.lineTo(14, -6); g.lineTo(14, -16); g.strokePath();
        g.lineBetween(-5, -30, -5, -6); g.lineBetween(4, -28, 4, -6);
      }
      setTextColor(this.actBtn.getByName('label') as Phaser.GameObjects.Text, on ? '#5f93a8' : TEXT).setText(label);
    }

    const has = controls.bottles > 0 && !controls.hidden, aiming = this.aimPointer !== null, sound = 0xc9a14a;
    const t = this.throwG.clear();
    t.fillStyle(0x0a0a0a, 0.55).fillCircle(0, 0, BTN_R);
    t.lineStyle(3, aiming ? sound : 0xd8d4c8, aiming ? 0.95 : has ? 0.7 : 0.25).strokeCircle(0, 0, BTN_R);
    const ic = aiming ? sound : 0xd8d4c8, ia = has ? 1 : 0.35;
    for (let i = 0; i < 6; i++) { const a = Math.PI * (1.15 + i * 0.13); t.fillStyle(ic, ia).fillCircle(Math.cos(a) * 16 + 2, Math.sin(a) * 16 - 2, 1.8); }
    t.fillStyle(ic, ia).fillRect(-16, -8, 7, 13).fillRect(-14.5, -13, 4, 5);
    setTextColor(this.throwBtn.getByName('label') as Phaser.GameObjects.Text, aiming ? '#c9a14a' : TEXT).setAlpha(has ? 1 : 0.4);
    const sg = this.slotG.clear();
    if (aiming) {
      const a = controls.aim, col = a.cancel ? 0x9a978f : sound;
      sg.lineStyle(3 * u, col, 0.7).lineBetween(this.throwBtn.x, this.throwBtn.y, this.aimKnob.x, this.aimKnob.y);
      sg.fillStyle(0xd8d4c8, 0.35).fillCircle(this.aimKnob.x, this.aimKnob.y, 20 * u);
    }

    // quick slots on the right edge (mockup v3): bottles, key
    const k = HUD * u, sx = W - 74 * k, sy0 = (440 + (280 - 440) * HUD) * u;   // mockup v3: scaled x1.25 around y = 440
    const slots: { draw: (cx: number, cy: number) => void; count?: string; on: boolean }[] = [
      { on: controls.bottles > 0, count: `x${controls.bottles}`, draw: (cx, cy) => {
        sg.fillStyle(0x6f8f77, controls.bottles > 0 ? 1 : 0.25);
        const c = Math.cos(-0.7), s = Math.sin(-0.7), pts = [[-6, -12], [6, -12], [6, 10], [-6, 10]].map(([x, y]) => new Phaser.Math.Vector2(cx + (x * c - y * s) * u, cy + (x * s + y * c) * u));
        sg.fillPoints(pts, true);
        const nk = [[-3, -18], [3, -18], [3, -11], [-3, -11]].map(([x, y]) => new Phaser.Math.Vector2(cx + (x * c - y * s) * u, cy + (x * s + y * c) * u));
        sg.fillPoints(nk, true);
      } },
      { on: controls.hasKey, draw: (cx, cy) => {
        if (!controls.hasKey) return;
        sg.fillStyle(0xc9a14a, 1).fillCircle(cx - 9 * u, cy, 7 * u).fillRect(cx - 3 * u, cy - 2.5 * u, 18 * u, 5 * u).fillRect(cx + 9 * u, cy + 2 * u, 4 * u, 5 * u);
        sg.fillStyle(0x0a0a0a, 1).fillCircle(cx - 9 * u, cy, 2.5 * u);
      } },
    ];
    let txt = '';
    slots.forEach((sl, i) => {
      const y = sy0 + i * 62 * k;
      sg.fillStyle(0x0a0a0a, 0.55).fillRoundedRect(sx, y, 52 * k, 52 * k, 8 * k);
      sg.lineStyle(2 * u, 0xd8d4c8, sl.on ? 0.55 : 0.25).strokeRoundedRect(sx, y, 52 * k, 52 * k, 8 * k);
      sl.draw(sx + 26 * k, y + 26 * k);
      if (i === 0) { txt = sl.count ?? ''; this.slotText.setPosition(sx + 50 * k, y + 50 * k).setAlpha(sl.on ? 1 : 0.4); }
    });
    this.slotText.setText(txt);
  }

  /** Mission complete (GDD 11, simplified for the prototype). */
  private showWin() {
    const w = controls.won!, { width: W, height: H } = this.scale, u = this.u;
    const bg = this.add.graphics().fillStyle(0x000000, 0.72).fillRect(0, 0, W, H);
    const m = Math.floor(w.time / 60), s = Math.floor(w.time % 60);
    const title = this.add.text(W / 2, H * 0.36, 'BERHASIL KELUAR', { fontFamily: 'sans-serif', fontStyle: 'bold', fontSize: `${Math.round(44 * u)}px`, color: TEXT }).setOrigin(0.5);
    const stats = this.add.text(W / 2, H * 0.48, `Waktu ${m}:${String(s).padStart(2, '0')}   ·   Tertangkap ${w.caught}×`, { fontFamily: 'sans-serif', fontSize: `${Math.round(20 * u)}px`, color: TEXT }).setOrigin(0.5);
    const again = this.add.text(W / 2, H * 0.62, 'MAIN LAGI', { fontFamily: 'sans-serif', fontStyle: 'bold', fontSize: `${Math.round(22 * u)}px`, color: '#5f93a8', backgroundColor: '#0a0a0a', padding: { x: 24 * u, y: 12 * u } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    again.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => window.location.reload());
    this.winBox.add([bg, title, stats, again]).setVisible(true).setDepth(100);
  }

  /** Dark edges while hiding: an elliptical gradient, stretched over the whole screen. */
  private makeVignetteTexture() {
    const key = 'hideVignette', w = 320, h = 180;
    if (this.textures.exists(key)) return key;
    const t = this.textures.createCanvas(key, w, h)!, ctx = t.getContext();
    ctx.setTransform(1, 0, 0, h / w, 0, 0);   // circle gradient squashed into an ellipse that fits the screen
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.45, 'rgba(0,0,0,0.05)');
    g.addColorStop(0.75, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, w);
    t.refresh();
    return key;
  }

  update(_time: number, deltaMs: number) {
    const u = this.u, dt = Math.min(deltaMs / 1000, 0.05);
    if (this.fpsT <= 0) { this.fps.setText(`${Math.round(this.game.loop.actualFps)} FPS · ${(window as { __res?: () => number }).__res?.() ?? 1}x`); this.fpsT = 0.5; }
    this.fpsT -= dt;
    const active = this.joyPointer !== null;
    this.joyRing.clear()
      .lineStyle(3 * u, 0xd8d4c8, active ? 0.5 : 0.3).strokeCircle(this.joyBase.x, this.joyBase.y, JOY_R * u)
      .fillStyle(0xd8d4c8, active ? 0.4 : 0.22).fillCircle(this.joyKnob.x, this.joyKnob.y, KNOB_R * u);
    // silent zone: inside this circle the push is below the speed at which footsteps make a sound
    const silentR = (JOY_DEAD + SILENT_AMP * (1 - JOY_DEAD)) * JOY_R * u;
    const push = Math.hypot(this.joyKnob.x - this.joyBase.x, this.joyKnob.y - this.joyBase.y);
    const silent = active && push > JOY_DEAD * JOY_R * u && push < silentR;
    this.joyRing.lineStyle((silent ? 2.5 : 1.5) * u, silent ? 0x5f93a8 : 0xd8d4c8, silent ? 0.8 : active ? 0.28 : 0.16)
      .strokeCircle(this.joyBase.x, this.joyBase.y, silentR);
    if (controls.sprinting) {
      // sprint: green arc on the outside of the ring, toward the push direction
      const a = Math.atan2(this.joyKnob.y - this.joyBase.y, this.joyKnob.x - this.joyBase.x);
      this.joyRing.lineStyle(5 * u, 0x6e9a8f, 0.85).beginPath();
      this.joyRing.arc(this.joyBase.x, this.joyBase.y, (JOY_R + 14) * u, a - 0.5, a + 0.5);
      this.joyRing.strokePath();
    }
    if (this.lookPointer !== null) {
      this.joyRing.lineStyle(2 * u, 0xd8d4c8, 0.2).strokeCircle(this.lookStart.x, this.lookStart.y, LOOK_R * u)
        .fillStyle(0xd8d4c8, 0.18).fillCircle(this.lookKnob.x, this.lookKnob.y, 22 * u);
    }

    // flashlight button (drawn in local, unscaled units; the container is scaled by u)
    const on = controls.flashlight;
    const g = this.flashG.clear();
    g.fillStyle(0x0a0a0a, 0.55).fillCircle(0, 0, BTN_R);
    g.lineStyle(3, 0xd8d4c8, on ? 0.75 : 0.35).strokeCircle(0, 0, BTN_R);
    g.fillStyle(0xd8d4c8, on ? 1 : 0.4).fillRect(-17, -13, 18, 12);
    g.beginPath(); g.moveTo(1, -13); g.lineTo(11, -18); g.lineTo(11, 4); g.lineTo(1, -1); g.closePath(); g.fillPath();
    if (on) {
      g.lineStyle(3, 0xd8d4c8, 0.6);
      g.lineBetween(14, -14, 22, -19); g.lineBetween(14, -7, 23, -7); g.lineBetween(14, 0, 22, 5);
    }
    (this.flashBtn.getByName('label') as Phaser.GameObjects.Text).setAlpha(on ? 1 : 0.5);

    // crouch button (figure from mockup v3)
    const cr = controls.crouch, cg = this.crouchG.clear();
    cg.fillStyle(cr ? 0x28281f : 0x0a0a0a, cr ? 0.75 : 0.55).fillCircle(0, 0, BTN_R);
    cg.lineStyle(3, 0xd8d4c8, cr ? 0.85 : 0.35).strokeCircle(0, 0, BTN_R);
    cg.fillStyle(0xd8d4c8, cr ? 1 : 0.45).fillCircle(5, -21, 6);
    cg.lineStyle(4, 0xd8d4c8, cr ? 1 : 0.45).beginPath();
    cg.moveTo(2, -13); cg.lineTo(-7, 0); cg.lineTo(5, 2); cg.lineTo(3, 12); cg.moveTo(-7, 0); cg.lineTo(-14, 10);
    cg.strokePath();
    (this.crouchBtn.getByName('label') as Phaser.GameObjects.Text).setAlpha(cr ? 1 : 0.5);

    this.drawActions(dt);

    // pursuit: pulsing red screen edge (GDD 5.5); caught: short red flash
    const { width: W, height: H } = this.scale;
    const t = controls.clock;
    this.seenText.setVisible(controls.pursuit);
    this.seenEdge.clear();
    if (controls.pursuit) {
      const pulse = 0.45 + 0.25 * Math.sin(this.time.now / 120);
      this.seenEdge.lineStyle(26 * u, 0xb5473f, pulse).strokeRect(0, 0, W, H);
    }
    const flash = 1 - (t - controls.caughtAt) / 0.45;
    if (flash > 0) this.seenEdge.fillStyle(0xb5473f, 0.4 * flash).fillRect(0, 0, W, H);
    const mt = t - controls.messageAt;
    // no toast over the win overlay (the game clock stops there, so an old message would never fade)
    this.message.setText(controls.message).setAlpha(controls.won || mt < 0 ? 0 : mt < 1.6 ? 1 : Math.max(0, 1 - (mt - 1.6) / 0.6));

    // health bar (top-left, mockup v3)
    const k = HUD * u, hb = this.hud.clear();
    hb.fillStyle(0x000000, 0.55).fillRoundedRect(28 * k, 34 * k, 180 * k, 12 * k, 6 * k);
    const hv = controls.health / 100;
    if (hv > 0) hb.fillStyle(0xa9544b, 1).fillRoundedRect(30 * k, 36 * k, 176 * k * hv, 8 * k, Math.min(4 * k, 88 * k * hv));
    // stamina bar: dimmer while exhausted (sprint blocked until it is back to 20)
    hb.fillStyle(0x000000, 0.55).fillRoundedRect(28 * k, 70 * k, 180 * k, 12 * k, 6 * k);
    const sv = controls.stamina / 100;
    if (sv > 0.01) hb.fillStyle(0x6e9a8f, controls.exhausted ? 0.45 : 1).fillRoundedRect(30 * k, 72 * k, 176 * k * sv, 8 * k, Math.min(4 * k, 88 * k * sv));
    // exposure: an eye that opens wider the more visible the player is, and its name
    const ex = EXPOSURE[controls.exposure], ex0 = 39 * k, ey = 100 * k, ew = 9 * k, eh = 5.5 * k * Math.max(0.12, ex.open);
    hb.fillStyle(0x000000, 0.45).fillRoundedRect(28 * k, 91 * k, 22 * k, 18 * k, 5 * k);
    hb.lineStyle(1.8 * k, ex.col, 1).beginPath();
    hb.moveTo(ex0 - ew, ey); hb.lineTo(ex0 - ew * 0.5, ey - eh); hb.lineTo(ex0 + ew * 0.5, ey - eh); hb.lineTo(ex0 + ew, ey);
    hb.lineTo(ex0 + ew * 0.5, ey + eh); hb.lineTo(ex0 - ew * 0.5, ey + eh); hb.closePath(); hb.strokePath();
    if (ex.open > 0.2) hb.fillStyle(ex.col, 1).fillCircle(ex0, ey, Math.min(eh, 3 * k));
    if (controls.exposure !== this.shownExposure) {
      this.shownExposure = controls.exposure;
      setTextColor(this.exposureLabel, '#' + ex.col.toString(16).padStart(6, '0')).setText(ex.text);
    }

    // hiding: soft dark edges (one smooth gradient, so there are no bands), fading in and out
    const hk = Phaser.Math.Clamp(this.hideK + (controls.hidden ? 1 : -1) * (dt / HIDE_FADE), 0, 1);
    this.hideK = hk;
    this.hideVignette.setVisible(hk > 0).setAlpha(hk).setDisplaySize(W, H);
    if (controls.objective !== this.shownObjective) {
      this.shownObjective = controls.objective;
      this.objective.setText(controls.objective);
      const ow = this.objective.width + 40 * u, oh = 48 * u;
      this.objectiveBg.clear().fillStyle(0x000000, 0.5).fillRoundedRect(W / 2 - ow / 2, 42 * u - oh / 2, ow, oh, 10 * u);
    }
    if (controls.won && !this.winBox.visible) this.showWin();

    this.drawEdgeIcon();
  }
}
