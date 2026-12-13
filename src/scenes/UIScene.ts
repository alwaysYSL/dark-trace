import * as Phaser from 'phaser';
import { controls } from '../controls';

// HUD layout in reference pixels (1280x720, mockup v3 with HUD x1.25), scaled by screen height.
const REF_H = 720;
const JOY_R = 97;          // joystick ring radius
const KNOB_R = 40;
const JOY_GRAB = 1.6;      // touches within 1.6x the ring radius grab the joystick
const LOOK_R = 80;         // drag distance for a full look / peek
const BTN_R = 47;          // secondary button radius
const TEXT = '#d8d4c8';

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
  private objective!: Phaser.GameObjects.Text;
  private objectiveBg!: Phaser.GameObjects.Graphics;
  private seenText!: Phaser.GameObjects.Text;
  private seenEdge!: Phaser.GameObjects.Graphics;
  private hint!: Phaser.GameObjects.Text;
  private fps!: Phaser.GameObjects.Text;
  private fullBtn!: Phaser.GameObjects.Text;

  constructor() { super('UI'); }

  create() {
    this.input.addPointer(2);
    this.seenEdge = this.add.graphics();
    this.joyRing = this.add.graphics();
    this.objectiveBg = this.add.graphics();
    this.objective = this.add.text(0, 0, 'Jelajahi apartemen. Jangan sampai terlihat penjaga.', { fontFamily: 'sans-serif', fontStyle: '600', color: TEXT }).setOrigin(0.5);
    this.seenText = this.add.text(0, 0, 'TERLIHAT!', { fontFamily: 'sans-serif', fontStyle: 'bold', color: '#d04a3f' }).setOrigin(0.5).setVisible(false);
    this.hint = this.add.text(0, 0, 'Prototipe Phase 1 · kiri: gerak · kanan: geser untuk melihat · WASD + mouse · F: senter', { fontFamily: 'sans-serif', color: 'rgba(216,212,200,0.55)' }).setOrigin(0, 1);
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
    this.hint.setFontSize(fs(13)).setPosition(24 * u, H - 12 * u);
    this.fps.setFontSize(fs(13)).setPosition(W - 24 * u, H - 12 * u);
    this.fullBtn.setFontSize(fs(34)).setPosition(W - 24 * u, 14 * u);

    // flashlight button: bottom-right, same place as SENTER in mockup v3
    this.flashBtn.setPosition(W - 275 * u, H - 230 * u).setScale(u);
    (this.flashBtn.getByName('label') as Phaser.GameObjects.Text).setFontSize('14px').setPosition(0, BTN_R - 18);

    this.joyBase = this.restPos();
    if (this.joyPointer === null) this.joyKnob = { ...this.joyBase };
  }

  // Left side: fixed joystick. A touch counts if it starts within JOY_GRAB x radius of the ring,
  // or anywhere in the lower-left zone, and is always measured from the fixed centre.
  // Right side: look drag. Measured from where the finger went down (floating, no fixed ring).
  private onDown(p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) {
    if (over.length) return;
    const { width: W, height: H } = this.scale;
    const nearJoy = Math.hypot(p.x - this.joyBase.x, p.y - this.joyBase.y) < JOY_R * JOY_GRAB * this.u;
    if (this.joyPointer === null && (nearJoy || (p.x < W * 0.4 && p.y > H * 0.35))) {
      this.joyPointer = p.id;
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
    controls.joyX = dx / R; controls.joyY = dy / R;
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
      controls.joyX = 0; controls.joyY = 0;
      this.joyKnob = { ...this.joyBase };
    } else if (p.id === this.lookPointer) {
      this.lookPointer = null;
      controls.lookActive = false; controls.lookX = 0; controls.lookY = 0;
    }
  }

  update() {
    const u = this.u;
    const active = this.joyPointer !== null;
    this.joyRing.clear()
      .lineStyle(3 * u, 0xd8d4c8, active ? 0.5 : 0.3).strokeCircle(this.joyBase.x, this.joyBase.y, JOY_R * u)
      .fillStyle(0xd8d4c8, active ? 0.4 : 0.22).fillCircle(this.joyKnob.x, this.joyKnob.y, KNOB_R * u);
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

    // seen indicator
    const { width: W, height: H } = this.scale;
    this.seenText.setVisible(controls.seen);
    this.seenEdge.clear();
    if (controls.seen) {
      const pulse = 0.45 + 0.25 * Math.sin(this.time.now / 120);
      this.seenEdge.lineStyle(26 * u, 0xb5473f, pulse).strokeRect(0, 0, W, H);
    }
    this.fps.setText(`${Math.round(this.game.loop.actualFps)} FPS`);
  }
}
