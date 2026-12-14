import * as Phaser from 'phaser';
import { controls } from '../controls';
import { SILENT_AMP } from '../gait';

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
const TEXT = '#d8d4c8';
const HUD = 1.25;          // HUD scale (mockup v3)
const ICON_COL = { '?': 0xc9a14a, '!': 0xb5473f, search: 0x9a978f } as const;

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
  private objective!: Phaser.GameObjects.Text;
  private objectiveBg!: Phaser.GameObjects.Graphics;
  private seenText!: Phaser.GameObjects.Text;
  private seenEdge!: Phaser.GameObjects.Graphics;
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
    this.seenEdge = this.add.graphics();
    this.joyRing = this.add.graphics();
    this.objectiveBg = this.add.graphics();
    this.objective = this.add.text(0, 0, 'Jelajahi apartemen. Jangan sampai tertangkap penjaga.', { fontFamily: 'sans-serif', fontStyle: '600', color: TEXT }).setOrigin(0.5);
    this.seenText = this.add.text(0, 0, 'DIKEJAR!', { fontFamily: 'sans-serif', fontStyle: 'bold', color: '#d04a3f' }).setOrigin(0.5).setVisible(false);
    this.hud = this.add.graphics();
    this.healthLabel = this.add.text(0, 0, 'HEALTH', { fontFamily: 'sans-serif', fontStyle: '600', color: TEXT }).setOrigin(0, 1);
    this.staminaLabel = this.add.text(0, 0, 'STAMINA', { fontFamily: 'sans-serif', fontStyle: '600', color: TEXT }).setOrigin(0, 1);
    this.edgeIcon = this.add.graphics();
    this.edgeText = this.add.text(0, 0, '?', { fontFamily: 'sans-serif', fontStyle: '800', color: '#c9a14a' }).setOrigin(0.5).setVisible(false);
    this.message = this.add.text(0, 0, '', { fontFamily: 'sans-serif', fontStyle: 'bold', color: TEXT, stroke: '#000000', strokeThickness: 5 }).setOrigin(0.5).setAlpha(0);
    this.hint = this.add.text(0, 0, 'Prototipe 2B · kiri: gerak (lingkaran kecil: senyap, lewat ring: sprint) · kanan: geser untuk melihat · WASD · Shift: sprint · Z: pelan · C: jongkok (di balik barang: sembunyi) · F: senter', { fontFamily: 'sans-serif', color: 'rgba(216,212,200,0.55)' }).setOrigin(0, 1);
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

  private onMove(p: Phaser.Input.Pointer) {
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
    this.edgeText.setVisible(true).setPosition(cx, cy + 1).setText(ic.kind === '!' ? '!' : '?')
      .setColor('#' + col.toString(16).padStart(6, '0'));
  }

  update() {
    const u = this.u;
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
    this.message.setText(controls.message).setAlpha(mt < 0 ? 0 : mt < 1.6 ? 1 : Math.max(0, 1 - (mt - 1.6) / 0.6));

    // health bar (top-left, mockup v3)
    const k = HUD * u, hb = this.hud.clear();
    hb.fillStyle(0x000000, 0.55).fillRoundedRect(28 * k, 34 * k, 180 * k, 12 * k, 6 * k);
    const hv = controls.health / 100;
    if (hv > 0) hb.fillStyle(0xa9544b, 1).fillRoundedRect(30 * k, 36 * k, 176 * k * hv, 8 * k, Math.min(4 * k, 88 * k * hv));
    // stamina bar: dimmer while exhausted (sprint blocked until it is back to 20)
    hb.fillStyle(0x000000, 0.55).fillRoundedRect(28 * k, 70 * k, 180 * k, 12 * k, 6 * k);
    const sv = controls.stamina / 100;
    if (sv > 0.01) hb.fillStyle(0x6e9a8f, controls.exhausted ? 0.45 : 1).fillRoundedRect(30 * k, 72 * k, 176 * k * sv, 8 * k, Math.min(4 * k, 88 * k * sv));

    this.drawEdgeIcon();
    this.fps.setText(`${Math.round(this.game.loop.actualFps)} FPS`);
  }
}
