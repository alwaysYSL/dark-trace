import * as Phaser from 'phaser';
import { assetUrls } from '../assets';
import { controls } from '../controls';
import { advanceGait, newGait } from '../gait';
import { Guard, GUARD, type Senses } from '../guard';
import { NavGrid, type Vec } from '../nav';
import { CharacterRig, THROW_RELEASE } from '../rig';
import { setTextColor } from '../text';
import { FIX_TIME, Lights, PANEL_NOISE, SWITCH_NOISE } from '../lights';
import { Mission, MAX_BOTTLES, THROW_MAX, type HideSpot, type Target } from '../mission';
import { bounds, floorNoise, floorTile, fusePanel, keySpots, SPILL, playerStart, props, rooms, RUG_NOISE, walls, type Prop, type Rect } from '../level';
import {
  angleDiff, circlePolygon, conePolygon, hasLineOfSight, pointInPolygon, segmentHitsRect, segmentsFromRects, type Seg,
} from '../visibility';

// ---- tuning (GDD 3.1 / 3.2 / 4.2; C = character width = 64 units) ----
const VIEW_AREA = 731 * 411;          // world area visible on screen (mockup v3, 16:9)
const PLAYER_RADIUS = 20;
const GUARD_RADIUS = GUARD.radius;
const WALK_SPEED = 130;               // units/s (~2 C/s): a room (~360 u) in ~2.8 s. The joystick is analog.
// movement modes (GDD 4.1 / 4.2)
const CROUCH_SPEED = 70;              // crouched: the speed is locked to this from 55% joystick push
const CROUCH_FULL_PUSH = 0.55;
const SPRINT_SPEED = 210;
const SLOW_WALK = 0.5;                // keyboard: holding Z walks at this fraction of the walking speed (the joystick is analog)
const OFF_FACING_MUL = 0.8;           // walking backward / sideways while the look drag is held
const OFF_FACING_ANGLE = 1.2;         // rad between the walking direction and the facing
const STAMINA_DRAIN = 20;             // per second of sprinting (~5 s from full)
const STAMINA_RECOVER = 14;           // per second, after a short pause
const STAMINA_DELAY = 0.8;
const STAMINA_RESTART = 20;           // after running out, sprint is possible again from here
// footstep noise (GDD 5.1 B): range = path distance in units, scaled by the floor and by speed: crouched in
// proportion to the speed, standing with the square root of it, so a slow standing walk is still clearly
// louder than crouching at the same speed. amount = what one step adds to the guard's detection meter.
// Below ~30% walking speed the gait plants no steps at all, so a very slow walk is silent (but slow).
const STEP_NOISE = {
  crouch: { range: 64, amount: 10 },
  walk: { range: 224, amount: 20 },
  sprint: { range: 512, amount: 60 },
};
const NOISE_RING_LIFE = 0.55;
// the guard's own footsteps, heard by the player with the same rule (walking / running)
const GUARD_STEP_NOISE = { walk: 224, run: 512 };
// low cover (GDD 5.4): crouched next to one of these, it blocks the guard's line of sight
const COVER_SPRITES = new Set(['F1_cardboard_box', 'F2_wooden_crate', 'B1_sofa_3seat', 'B2_sofa_2seat', 'E1_double_bed',
  'C1_kitchen_counter', 'C2_dining_set', 'B5_tv_stand', 'D1_bathtub', 'E2_wardrobe']);
const COVER_REACH = 14;               // player edge to cover edge
// seeing the guard without the flashlight (GDD 5.5): a dark silhouette nearby, the lamp of its flashlight
// The guard is seen wherever the player has a line of sight to it, whichever way the player faces: lit
// in the player's light, otherwise a dark silhouette with a faint cold halo so it stands out from the fog.
// Only walls hide it. When it goes out of sight, a faint ghost stays where it was last seen for a while.
const HALO_SIZE = 120;                // diameter of the halo behind the silhouette
const HALO_ALPHA = 0.5;
const GHOST_LIFE = 4;                 // s the last-seen ghost stays
const GHOST_FADE = 1.5;               // ... fading out over the last part of it
const GHOST_ALPHA = 0.38;
const SEEN_ALPHA = 0.5;               // guard visibility from which it counts as seen (ghost, footprints)
const VISIBILITY_TAU = 0.06;          // s: how fast the guard fades in / out and gets lit
// the guard's body is sampled at its centre and four points around it, so it comes into the light, and
// around a corner, gradually instead of all at once
const GUARD_SAMPLES = [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]];
const ICON_PING = 1.5;                // s: a guard the player can't see shows its icon this long when its state changes
const ICON_SEEN = 0.15;               // guard visibility from which its icon is shown all the time
const CAMERA_TAU = 0.1;               // s: the camera eases toward the player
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
// flashlights: the player's and the guard's use the same pipeline (light mask + soft warm glow)
const SIGHT_RANGE = 1100;             // the guard's light is only seen where the player has a line of sight
const WARM_SCALE = 0.25;              // warm glow: quarter resolution + blur, so its edges are soft
const WARM_NEAR = 0.035, WARM_BEAM = 0.13;
const FOOTPRINT_LIFE = 3.2;
// Phase 2C (GDD 6.1): throwing a bottle
const THROW_TIME = 0.27;              // wind up 0.15 s + swing 0.12 s
const BREAK_NOISE = { range: 640, amount: 80 };   // 10 C; loud enough to send the guard straight there
const KEY_THROW = 260;                // keyboard (T): throw this far along the facing
// hiding (GDD 5.4): the hiding place rocks a little when the player gets in or out (damped, rad)
const WOBBLE = { wardrobe: 0.035, bed: 0.012, freq: 3.5, decay: 0.2, time: 0.8 };
const OBJ_KEY = 'Cari kunci pintu keluar  0 / 1';
const OBJ_EXIT = 'Keluar lewat pintu utama (ujung utara koridor)';
// Phase 3A (GDD 3.6): lit rooms. A little dimmer than the flashlight beam, with a pale warm wash.
const LAMP_BRIGHTNESS = 0.88;
const WARM_LAMP = 0.05, WARM_LAMP_CORE = 0.05;
// GDD 3.7 (after the 3A audit)
const MEMORY_LIT = 0.25;              // A: a room last seen lit is this much clearer in memory (fog 50% -> 37%) ...
const MEMORY_WARM = 0.06;             // ... and keeps a faint warm wash
const MEMORY_TINT = 0x3a5a7a, MEMORY_TINT_ALPHA = 0.22;   // D: memory (explored, not lit now) is cold and blue
const EDGE_ALPHA = 0.38, GUARD_VIEW_FILL = 0.05, GUARD_VIEW_EDGE = 0.22;   // C: beams and the guard's view in lit rooms
const NOTICE_ROOM = 450;              // the guard notices a dark room it can see the middle of from this far
const GUARD_LIGHT_STEP = 1 / 30;     // s: guard-only light changes are redrawn at most this often
const FOG_SCALE = 0.5;
const EXPLORED_REVEAL = 0.5;          // how much an explored area is uncovered (0..1)

// the guard is drawn above the fog: how much of it shows is decided by its alpha (light / silhouette)
const D = { floor: 0, prop: 10, item: 10.5, warm: 25, fog: 30, halo: 31, ghost: 31.5, guard: 32, flight: 34, trace: 35, highlight: 36, wall: 40, door: 41, player: 45, glare: 49, marker: 50 };

type Footprint = { x: number; y: number; dir: number; age: number; heard: boolean };

export class GameScene extends Phaser.Scene {
  private segs: Seg[] = [];
  private blockers: Rect[] = [];
  private player = { ...playerStart, vx: 0, vy: 0, kx: 0, ky: 0, moveDir: playerStart.face, gait: newGait(), immune: 0, rest: 0 };
  private rugs: Rect[] = [];
  private cover: Rect[] = [];
  private glare!: Phaser.GameObjects.Image;
  private noiseRings: { x: number; y: number; r: number; age: number }[] = [];

  private playerRig!: CharacterRig;
  private guardRig!: CharacterRig;
  private nav!: NavGrid;
  private guard!: Guard;
  private icon!: Phaser.GameObjects.Graphics;
  private iconText!: Phaser.GameObjects.Text;
  private alertArrow!: Phaser.GameObjects.Graphics;
  private nearG!: Phaser.GameObjects.Graphics;
  private coneG!: Phaser.GameObjects.Graphics;
  private warmG!: Phaser.GameObjects.Graphics;
  private warm!: Phaser.GameObjects.RenderTexture;
  private fog!: Phaser.GameObjects.RenderTexture;
  private fogSrc!: Phaser.GameObjects.RenderTexture;
  private warmSrc!: Phaser.GameObjects.RenderTexture;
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
  private guardConeG!: Phaser.GameObjects.Graphics;
  private guardLight!: Phaser.GameObjects.RenderTexture;
  private guardPoly: number[] = [];
  private lastGuardLight = { x: NaN, y: NaN, face: NaN, pursuit: false };
  private lastLight = { x: NaN, y: NaN, face: NaN, on: true };
  private lamps!: Lights;
  private lampG!: Phaser.GameObjects.Graphics;
  private lampLight!: Phaser.GameObjects.RenderTexture;
  private litMem!: Phaser.GameObjects.RenderTexture;    // what was last seen lit (GDD 3.7 A)
  private memWarm!: Phaser.GameObjects.RenderTexture;   // ... its warm wash, outside the player's sight
  private notLitVersion = -1;
  private memWarmOn = false;
  private edgeOn = false;
  private notLit!: Phaser.GameObjects.RenderTexture;    // white where no lamp lights the floor
  private edgeG!: Phaser.GameObjects.Graphics;
  private beamEdge!: Phaser.GameObjects.RenderTexture;  // beam outlines and the guard's view inside lit rooms (C)
  private lastLamps = -1;
  private sightBox = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };
  private guardLightOn = true;
  private guardBuiltAt = -1;
  private peek = { x: 0, y: 0 };
  private camTarget = { x: playerStart.x, y: playerStart.y };
  private guardLit = 0;                  // 0 = dark silhouette, 1 = fully in the player's light
  private iconPing = { x: 0, y: 0, t: 0, kind: '' };
  private iconAlpha = 0;
  private halo!: Phaser.GameObjects.Image;
  private ghostRig!: CharacterRig;
  private ghost = { t: 0, seen: false, x: 0, y: 0, face: 0, phase: 0, amp: 0, reach: 0 };
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private clock = 0;
  // Phase 2C
  private mission!: Mission;
  private target: Target | null = null;
  private hiddenIn: HideSpot | null = null;
  private propImgs = new Map<Prop, Phaser.GameObjects.Image[]>();   // sprite + drop shadow of each prop
  private wobbles: { imgs: Phaser.GameObjects.Image[]; base: number; t: number; amp: number }[] = [];
  private throwT = -1;                   // progress of a throw 0..1, -1 = not throwing
  private throwTo: (Vec & { wall: boolean }) | null = null;
  private keyThrow = false;
  private caughtCount = 0;
  private checkpoint = { x: playerStart.x, y: playerStart.y, face: playerStart.face, bottles: 0, items: null as null | ReturnType<Mission['snapshot']> };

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
      const imgs: Phaser.GameObjects.Image[] = [];
      if (!p.flat) imgs.push(this.add.image(p.x + 4, p.y + 5, p.sprite).setDisplaySize(p.w, h).setRotation(p.rot)
        .setTint(0x000000).setTintMode(Phaser.TintModes.FILL).setAlpha(0.45).setDepth(D.prop - 1));
      imgs.push(this.add.image(p.x, p.y, p.sprite).setDisplaySize(p.w, h).setRotation(p.rot).setDepth(p.flat ? D.prop - 2 : D.prop));
      this.propImgs.set(p, imgs);
      if (p.flat) {
        const sideways = Math.abs(Math.sin(p.rot)) > 0.7, rw = sideways ? h : p.w, rh = sideways ? p.w : h;
        this.rugs.push({ x: p.x - rw / 2, y: p.y - rh / 2, w: rw, h: rh });
      } else {
        const sideways = Math.abs(Math.sin(p.rot)) > 0.7;
        const bw = (sideways ? h : p.w) * 0.85, bh = (sideways ? p.w : h) * 0.85;
        this.blockers.push({ x: p.x - bw / 2, y: p.y - bh / 2, w: bw, h: bh });
        if (COVER_SPRITES.has(p.sprite)) this.cover.push({ x: p.x - bw / 2, y: p.y - bh / 2, w: bw, h: bh });
      }
    }

    // guard AI on a navigation grid (walls + furniture grown by the guard's radius)
    this.nav = new NavGrid(bounds, this.blockers, GUARD_RADIUS + 2);
    this.guard = new Guard(this.nav, this.segs);

    // characters: 2D rigs (src/rig.ts)
    this.playerRig = new CharacterRig(this, 'P', D.player, { item: 'I1_flashlight', throwable: 'G1_glass_bottle', rim: true });
    this.guardRig = new CharacterRig(this, 'G', D.guard, { item: 'I1_flashlight', radio: true, rim: true });
    this.ghostRig = new CharacterRig(this, 'G', D.ghost, { item: 'I1_flashlight', radio: true });
    this.ghostRig.setShade(0);
    this.ghostRig.setAlpha(0);
    this.halo = this.add.image(0, 0, this.makeHaloTexture()).setDepth(D.halo).setDisplaySize(HALO_SIZE, HALO_SIZE).setAlpha(0);
    this.icon = this.add.graphics().setDepth(D.marker);
    this.iconText = this.add.text(0, 0, '?', { fontFamily: 'sans-serif', fontStyle: '800', fontSize: '22px', color: '#c9a14a' })
      .setOrigin(0.5).setDepth(D.marker + 0.1).setVisible(false).setResolution(2);
    this.alertArrow = this.add.graphics().setDepth(D.marker);
    this.glare = this.add.image(0, 0, this.makeGlareTexture()).setDepth(D.glare).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);

    // items, wardrobes, the key and the exit door (GDD 2C). Tests can pick the key spot with window.__keySpot.
    const forced = (window as { __keySpot?: number }).__keySpot;
    const keyIndex = forced ?? Math.floor(Math.random() * keySpots.length);
    this.mission = new Mission(this, this.segs, { item: D.item, flight: D.flight, highlight: D.highlight, door: D.door }, keyIndex);
    Object.assign(controls, { bottles: 0, hasKey: false, hidden: false, won: null, objective: OBJ_KEY, interact: false, throwNow: false });
    this.checkpoint.items = this.mission.snapshot();
    // room lamps (GDD 3.6). Contract condition for now from the URL: ?listrik=mati is a blackout. Tests: window.__mains.
    const mains = (window as { __mains?: boolean }).__mains ?? new URLSearchParams(window.location.search).get('listrik') !== 'mati';
    this.lamps = new Lights(this, { item: D.item, highlight: D.highlight }, mains);

    // walls
    const wg = this.add.graphics().setDepth(D.wall);
    wg.fillStyle(0x040506, 1);
    for (const w of walls) wg.fillRect(w.x, w.y, w.w, w.h);

    // light + fog of war (all render textures cover the level bounds at half resolution)
    this.nearG = this.make.graphics({}, false);
    this.coneG = this.make.graphics({}, false);
    const fw = Math.ceil(bounds.w * FOG_SCALE), fh = Math.ceil(bounds.h * FOG_SCALE);
    const setupRT = (rt: Phaser.GameObjects.RenderTexture, scale = FOG_SCALE) => {
      rt.setOrigin(0).setPosition(bounds.x, bounds.y).setScale(1 / scale);
      rt.camera.setZoom(scale).centerOn(bounds.x + bounds.w / 2, bounds.y + bounds.h / 2);
      return rt;
    };
    this.explored = setupRT(this.make.renderTexture({ width: fw, height: fh }, false)).setAlpha(EXPLORED_REVEAL);
    this.light = setupRT(this.make.renderTexture({ width: fw, height: fh }, false));
    this.guardLight = setupRT(this.make.renderTexture({ width: fw, height: fh }, false));
    this.lampG = this.make.graphics({}, false);
    this.lampLight = setupRT(this.make.renderTexture({ width: fw, height: fh }, false)).setAlpha(LAMP_BRIGHTNESS);
    this.litMem = setupRT(this.make.renderTexture({ width: fw, height: fh }, false));
    this.notLit = setupRT(this.make.renderTexture({ width: fw, height: fh }, false));
    // The fog and the warm glow are blurred once when they change (drawn from an off-screen copy that has the
    // blur filter), not every frame: a filter on a displayed object runs on every frame (GDD 15.4).
    this.fogSrc = setupRT(this.make.renderTexture({ width: fw, height: fh }, false));
    this.fog = setupRT(this.add.renderTexture(0, 0, fw, fh)).setDepth(D.fog);
    if (this.renderer.type === Phaser.WEBGL) {
      this.fogSrc.enableFilters();
      this.fogSrc.filters!.internal.addBlur(0, 2, 2, 1);
    }
    this.beamFade = this.make.image({ key: this.makeBeamFadeTexture(), add: false });
    // what the player can't see (walls in the way): the guard's light is cut out of it
    const ww = Math.ceil(bounds.w * WARM_SCALE), wh = Math.ceil(bounds.h * WARM_SCALE);
    this.sightG = this.make.graphics({}, false);
    this.outside = setupRT(this.make.renderTexture({ width: ww, height: wh }, false), WARM_SCALE);
    this.guardConeG = this.make.graphics({}, false);
    // warm glow of both flashlights (soft: quarter resolution + blur)
    this.warmG = this.make.graphics({}, false);
    this.warmSrc = setupRT(this.make.renderTexture({ width: ww, height: wh }, false), WARM_SCALE);
    this.warm = setupRT(this.add.renderTexture(0, 0, ww, wh), WARM_SCALE).setDepth(D.warm).setBlendMode(Phaser.BlendModes.ADD);
    if (this.renderer.type === Phaser.WEBGL) {
      this.warmSrc.enableFilters();
      this.warmSrc.filters!.internal.addBlur(0, 1, 1, 1);
    }
    this.memWarm = setupRT(this.make.renderTexture({ width: ww, height: wh }, false), WARM_SCALE);
    this.edgeG = this.make.graphics({}, false);
    this.beamEdge = setupRT(this.add.renderTexture(0, 0, fw, fh)).setDepth(D.fog + 0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.traceG = this.add.graphics().setDepth(D.trace);

    // camera
    const cam = this.cameras.main;
    cam.setBounds(bounds.x, bounds.y, bounds.w, bounds.h);
    cam.startFollow(this.camTarget, false, 1, 1);   // eased in updatePlayer, independent of the frame rate
    const fitZoom = () => cam.setZoom(Math.sqrt((this.scale.width * this.scale.height) / VIEW_AREA));
    fitZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, fitZoom);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, fitZoom));

    // keyboard (desktop testing)
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,F,C,Z,SHIFT,E,T') as Record<string, Phaser.Input.Keyboard.Key>;
    this.keys.E.on('down', () => { controls.interact = true; });
    this.keys.T.on('down', () => { this.keyThrow = true; });
    this.keys.F.on('down', () => { controls.flashlight = !controls.flashlight; });
    this.keys.C.on('down', () => { controls.crouch = !controls.crouch; });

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

  /** Soft cold glow behind the guard's silhouette, so it reads against the dark fog. */
  private makeHaloTexture(): string {
    const key = 'guardHalo', n = 96;
    if (this.textures.exists(key)) return key;
    const t = this.textures.createCanvas(key, n, n)!, ctx = t.getContext();
    const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(120,150,190,0.55)'); g.addColorStop(0.45, 'rgba(110,140,180,0.3)'); g.addColorStop(1, 'rgba(100,130,170,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, n, n); t.refresh();
    return key;
  }

  /** Soft warm dot: the lamp of the guard's flashlight. */
  private makeGlareTexture(): string {
    const key = 'glare', n = 64;
    if (this.textures.exists(key)) return key;
    const t = this.textures.createCanvas(key, n, n)!, ctx = t.getContext();
    const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,244,214,1)'); g.addColorStop(0.18, 'rgba(255,226,170,0.75)');
    g.addColorStop(0.5, 'rgba(255,200,130,0.18)'); g.addColorStop(1, 'rgba(255,200,130,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, n, n); t.refresh();
    return key;
  }

  update(_t: number, deltaMs: number) {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (controls.won) return;
    this.clock += dt;
    controls.clock = this.clock;
    this.updatePlayer(dt);
    this.updateWobbles(dt);
    this.updateMission(dt);
    this.updateGuard(dt);
    this.updateLamps();
    this.separatePlayerFromGuard();
    this.updateLightAndFog();
    this.updateDetection(dt);
    this.updateCharacters(dt);
    this.updateTrace(dt);
  }

  private updatePlayer(dt: number) {
    const k = this.keys;
    let mx = controls.joyX, my = controls.joyY;
    const kx = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    const ky = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    if (kx || ky) { const n = Math.hypot(kx, ky) / (k.Z.isDown ? SLOW_WALK : 1); mx = kx / n; my = ky / n; }
    if (controls.hidden) { mx = 0; my = 0; }   // hiding: can only look around
    const mag = Math.min(1, Math.hypot(mx, my));
    const p = this.player;

    // movement mode: sprint (joystick past the ring / Shift, needs stamina) > crouch > walk
    const wantSprint = (controls.sprint || k.SHIFT.isDown) && mag > 0.5 && !controls.hidden;
    if (controls.stamina <= 0) controls.exhausted = true;
    else if (controls.exhausted && controls.stamina >= STAMINA_RESTART) controls.exhausted = false;
    const sprinting = wantSprint && !controls.exhausted;
    if (sprinting) controls.crouch = false;       // sprinting stands the player up
    controls.sprinting = sprinting;
    if (sprinting) { controls.stamina = Math.max(0, controls.stamina - STAMINA_DRAIN * dt); p.rest = 0; }
    else if ((p.rest += dt) > STAMINA_DELAY) controls.stamina = Math.min(100, controls.stamina + STAMINA_RECOVER * dt);
    // standing: analog (a small push walks very slowly); crouched: locked to the crouch speed
    let speed = sprinting ? SPRINT_SPEED : controls.crouch ? CROUCH_SPEED * Math.min(1, mag / CROUCH_FULL_PUSH) : WALK_SPEED * mag;
    if (controls.lookActive && mag > 0.05 && Math.abs(angleDiff(Math.atan2(my, mx), p.face)) > OFF_FACING_ANGLE) speed *= OFF_FACING_MUL;
    const dx = mag > 1e-3 ? mx / Math.hypot(mx, my) : 0, dy = mag > 1e-3 ? my / Math.hypot(mx, my) : 0;

    // velocity eases toward the joystick target, so starts and stops aren't instant
    const ease = 1 - Math.exp(-dt / ACCEL_TAU);
    p.vx += (dx * speed - p.vx) * ease;
    p.vy += (dy * speed - p.vy) * ease;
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
    const planted = advanceGait(p.gait, moved, dt, Math.min(1, Math.hypot(p.vx, p.vy) / WALK_SPEED));
    if (planted) {
      const v = Math.hypot(p.vx, p.vy);
      const n = STEP_NOISE[sprinting ? 'sprint' : controls.crouch ? 'crouch' : 'walk'];
      const k = sprinting ? 1 : controls.crouch ? Math.min(1, v / CROUCH_SPEED) : Math.sqrt(Math.min(1, v / WALK_SPEED));
      this.makeNoise(p.x, p.y, n.range * k * this.floorNoiseAt(p.x, p.y), n.amount);
    }
    // direction of travel for the legs: it differs from the facing while the look drag is held
    if (moved / dt > 10) p.moveDir = Math.atan2(p.y - y0, p.x - x0);

    // facing: the look drag (right side) wins over the walking direction
    const lookMag = Math.hypot(controls.lookX, controls.lookY);
    let target: number | null = null;
    const aim = controls.aim;
    if (this.throwT >= 0 && this.throwTo) target = Math.atan2(this.throwTo.y - p.y, this.throwTo.x - p.x);
    else if (aim.active && aim.k > 0.05 && !aim.cancel) target = Math.atan2(aim.dy, aim.dx);
    else if (controls.lookActive && lookMag > 0.15) target = Math.atan2(controls.lookY, controls.lookX);
    else if (mag > 0.05) target = Math.atan2(my, mx);
    if (target !== null) p.face += Phaser.Math.Clamp(angleDiff(target, p.face), -TURN_SPEED * dt, TURN_SPEED * dt);

    // camera peek toward the look direction
    const want = controls.lookActive ? { x: controls.lookX * PEEK_DISTANCE, y: controls.lookY * PEEK_DISTANCE } : { x: 0, y: 0 };
    const k2 = 1 - Math.exp(-dt * 6);
    this.peek.x += (want.x - this.peek.x) * k2;
    this.peek.y += (want.y - this.peek.y) * k2;
    this.cameras.main.setFollowOffset(-this.peek.x, -this.peek.y);
    const kc = 1 - Math.exp(-dt / CAMERA_TAU);
    this.camTarget.x += (p.x - this.camTarget.x) * kc;
    this.camTarget.y += (p.y - this.camTarget.y) * kc;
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
    if (controls.hidden) return;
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
      flashlight: controls.flashlight, crouch: controls.crouch,
      lightSamples: this.lightSamples, immune: p.immune > 0,
      inPlayerBeam: this.conePoly.length > 0 && pointInPolygon(this.conePoly, g.x, g.y),
      concealedFrom: (gx, gy) => this.concealedFrom(gx, gy),
      playerLit: !controls.hidden && this.lamps.litAt(p.x, p.y),
      hidden: controls.hidden,
    };
    const ev = g.update(dt, senses);
    if (ev.planted) {
      // the player hears the guard's steps with the same rule as the guard hears the player's
      const f = ev.planted, range = GUARD_STEP_NOISE[g.state === 'pursuit' ? 'run' : 'walk'] * this.floorNoiseAt(f.x, f.y);
      const heard = this.nav.distanceAt(this.nav.distanceField(f.x, f.y, range), p.x, p.y) <= range;
      this.footprints.push({ ...f, age: 0, heard });
    }
    if (ev.caught) this.onCaught();
    // how visible the player is (GDD 3.7 B): the HUD shows it
    controls.exposure = controls.hidden ? 'sembunyi' : senses.playerLit ? 'terang' : controls.flashlight ? 'senter' : 'gelap';
  }

  /** GDD 5.3: lose health, get pushed away and a short time to escape. Health 0: back to the checkpoint. */
  private onCaught() {
    const p = this.player, g = this.guard;
    if (this.hiddenIn) this.leaveHiding();   // pulled out of the wardrobe / from under the bed
    this.caughtCount++;
    controls.health = Math.max(0, controls.health - CATCH_DAMAGE);
    controls.caughtAt = this.clock;
    if (controls.health <= 0) { this.toCheckpoint(); return; }
    const a = Math.atan2(p.y - g.y, p.x - g.x);
    p.kx = Math.cos(a) * (KNOCKBACK / KNOCK_TAU); p.ky = Math.sin(a) * (KNOCKBACK / KNOCK_TAU);
    p.immune = IMMUNE_TIME;
    this.say(`TERTANGKAP!  −${CATCH_DAMAGE}`);
  }

  /** Checkpoints: the start of the level, and where the key was picked up (GDD 5.3, 16). */
  private toCheckpoint() {
    const p = this.player, cp = this.checkpoint;
    Object.assign(p, { x: cp.x, y: cp.y, face: cp.face, vx: 0, vy: 0, kx: 0, ky: 0, moveDir: cp.face, immune: IMMUNE_TIME, rest: 0 });
    if (cp.items) this.mission.restore(cp.items);
    controls.bottles = cp.bottles;
    controls.hasKey = this.mission.key.taken;
    controls.objective = controls.hasKey ? OBJ_EXIT : OBJ_KEY;
    this.throwT = -1; this.throwTo = null;
    controls.stamina = 100; controls.exhausted = false; controls.crouch = false;
    this.noiseRings = [];
    p.gait = newGait();
    this.guard.reset();
    this.lamps.reset();
    this.ghost.t = 0; this.ghost.seen = false;
    this.footprints = [];
    controls.health = 100;
    this.camTarget.x = p.x; this.camTarget.y = p.y;
    this.cameras.main.centerOn(p.x, p.y);
    this.say('Health habis. Kembali ke checkpoint.');
  }

  /**
   * Phase 2C: what the interact button does here, picking things up, hiding, the exit door, throwing.
   * GDD 5.4, 6.1, 16.
   */
  private updateMission(dt: number) {
    const p = this.player, m = this.mission;
    this.target = controls.hidden ? null : m.nearest(p.x, p.y, controls.bottles, this.lamps.targets());
    const t = this.target;
    controls.interactLabel = controls.hidden ? 'KELUAR'
      : !t ? '' : t.kind === 'switch' || t.kind === 'panel' ? this.lamps.label(t) : t.kind === 'hide' ? 'SEMBUNYI' : t.kind === 'door' ? 'KABUR' : 'AMBIL';
    if (controls.interact) {
      controls.interact = false;
      if (controls.hidden) this.leaveHiding();
      else if (t?.kind === 'key') {
        m.take(t);
        controls.hasKey = true;
        controls.objective = OBJ_EXIT;
        // checkpoint where the key was picked up
        Object.assign(this.checkpoint, { x: p.x, y: p.y, face: p.face, bottles: controls.bottles, items: m.snapshot() });
        this.say('Kunci didapat. Checkpoint tersimpan.');
      } else if (t?.kind === 'bottle') {
        m.take(t);
        controls.bottles = Math.min(MAX_BOTTLES, controls.bottles + 1);
        this.say('Botol kaca +1');
      } else if (t?.kind === 'switch') {
        const l = this.lamps.lamps[t.i];
        this.lamps.setLamp(t.i, !l.on);
        this.makeNoise(l.sw.x, l.sw.y, SWITCH_NOISE.range, SWITCH_NOISE.amount);
      } else if (t?.kind === 'panel') {
        this.lamps.setCut(!this.lamps.cut);
        this.makeNoise(fusePanel.x, fusePanel.y, PANEL_NOISE.range, PANEL_NOISE.amount);
        this.say(this.lamps.cut ? 'Listrik dimatikan' : 'Listrik dinyalakan lagi');
      } else if (t?.kind === 'hide') this.enterHiding(t.w);
      else if (t?.kind === 'door') {
        if (controls.hasKey) controls.won = { time: this.clock, caught: this.caughtCount };
        else this.say('Pintu terkunci. Cari kuncinya dulu.');
      }
    }

    // throwing: aim on LEMPAR (or T on the keyboard), wind up, let go, the bottle flies and breaks
    const aim = controls.aim;
    let aimTo: (Vec & { wall: boolean }) | null = null;
    const canThrow = controls.bottles > 0 && !controls.hidden && this.throwT < 0;
    const targetOf = (dx: number, dy: number, dist: number) => {
      const n = Math.hypot(dx, dy) || 1;
      return m.landing(p.x, p.y, p.x + (dx / n) * dist, p.y + (dy / n) * dist);
    };
    if (aim.active && !aim.cancel && aim.k > 0.05 && canThrow) aimTo = targetOf(aim.dx, aim.dy, aim.k * THROW_MAX);
    if ((controls.throwNow || this.keyThrow) && canThrow) {
      this.throwTo = controls.throwNow ? targetOf(aim.dx, aim.dy, Math.max(0.1, aim.k) * THROW_MAX)
        : targetOf(Math.cos(p.face), Math.sin(p.face), KEY_THROW);
      this.throwT = 0;
    }
    controls.throwNow = false; this.keyThrow = false;
    if (this.throwT >= 0 && this.throwTo) {
      const before = this.throwT;
      this.throwT = Math.min(1, this.throwT + dt / THROW_TIME);
      if (before < THROW_RELEASE && this.throwT >= THROW_RELEASE) {
        const c = Math.cos(p.face), s = Math.sin(p.face);
        m.launch({ x: p.x + c * 16 - s * 8, y: p.y + s * 16 + c * 8 }, this.throwTo);
        controls.bottles = Math.max(0, controls.bottles - 1);
      }
      if (this.throwT >= 1) { this.throwT = -1; this.throwTo = null; }
    }
    m.update(dt, (x, y) => this.makeNoise(x, y, BREAK_NOISE.range * this.floorNoiseAt(x, y), BREAK_NOISE.amount));
    this.lamps.draw(t && (t.kind === 'switch' || t.kind === 'panel') ? t : null);
    // glints are drawn above the fog: only for items the player can actually see (lit rooms are not limited by sight)
    m.draw(this.target, this.hiddenIn, (x, y) => this.inLight(x, y) && hasLineOfSight(this.segs, p.x, p.y, x, y), this.clock,
      aimTo ? { from: { x: p.x, y: p.y }, to: aimTo } : null);
  }

  /**
   * Hide in a wardrobe or under a bed (GDD 5.4). The flashlight goes off and the player only sees the near
   * radius in front of the hiding place. A guard that sees the player get in comes and pulls them out.
   */
  private enterHiding(w: HideSpot) {
    const p = this.player, g = this.guard;
    const spotted = (g.perception.sees && g.meter >= GUARD.suspicious) || (g.state === 'pursuit' && g.perception.sees);
    this.hiddenIn = w;
    Object.assign(controls, { hidden: true, flashlight: false, crouch: false });
    Object.assign(p, { x: w.front.x, y: w.front.y, vx: 0, vy: 0, kx: 0, ky: 0, face: Math.atan2(w.out.y, w.out.x) });
    this.throwT = -1; this.throwTo = null;
    if (spotted) g.knowHidden(w.front);
    this.wobble(w);
    this.say(spotted ? 'Penjaga melihatmu masuk!' : w.kind === 'bed' ? 'Bersembunyi di bawah ranjang' : 'Bersembunyi di lemari');
  }

  private leaveHiding() {
    if (this.hiddenIn) this.wobble(this.hiddenIn);
    this.hiddenIn = null;
    controls.hidden = false;
  }

  /** The wardrobe (or, less, the bed) rocks a little when the player gets in or out. */
  private wobble(w: HideSpot) {
    const imgs = this.propImgs.get(w.prop);
    if (!imgs) return;
    this.wobbles = this.wobbles.filter((o) => o.imgs !== imgs);
    this.wobbles.push({ imgs, base: w.prop.rot, t: 0, amp: w.kind === 'bed' ? WOBBLE.bed : WOBBLE.wardrobe });
  }

  private updateWobbles(dt: number) {
    for (const o of this.wobbles) {
      o.t += dt;
      const a = o.t >= WOBBLE.time ? 0 : o.amp * Math.sin(o.t * Math.PI * 2 * WOBBLE.freq) * Math.exp(-o.t / WOBBLE.decay);
      for (const im of o.imgs) im.setRotation(o.base + a);
    }
    this.wobbles = this.wobbles.filter((o) => o.t < WOBBLE.time);
  }

  /**
   * The guard and the lamps (GDD 3.6, 5.1 C): a lamp that should be on but is off, in a room the guard can
   * see, makes it suspicious and it goes to switch the lamp back on. A pulled fuse darkens everything at
   * once, so it is noticed anywhere: the guard goes to the panel. A busy guard (chasing, searching) does it later.
   */
  private updateLamps() {
    const L = this.lamps, g = this.guard;
    if (g.busyWithChore || g.frozen) return;
    if (L.mains && L.cut && !L.pending.has('panel')) {
      const ok = g.doChore(fusePanel.stand, fusePanel, FIX_TIME.panel,
        () => { L.setCut(false); L.pending.delete('panel'); }, () => L.pending.delete('panel'));
      if (ok) { L.pending.add('panel'); this.say('Listrik padam. Penjaga memeriksa sekring.'); }
      return;
    }
    L.lamps.forEach((l, i) => {
      if (!L.wrong(i) || L.pending.has(i) || !this.guardSeesRoom(l.rect)) return;
      const ok = g.doChore(l.stand, l.sw, FIX_TIME.switch,
        () => { L.setLamp(i, true); L.pending.delete(i); }, () => L.pending.delete(i));
      if (ok) { L.pending.add(i); this.say('Penjaga melihat lampu mati'); }
    });
  }

  /** The guard is in the room, or sees its middle in its view cone. */
  private guardSeesRoom(r: Rect) {
    const g = this.guard, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (g.x >= r.x && g.x <= r.x + r.w && g.y >= r.y && g.y <= r.y + r.h) return true;
    const d = Math.hypot(cx - g.x, cy - g.y);
    return d < NOTICE_ROOM && Math.abs(angleDiff(Math.atan2(cy - g.y, cx - g.x), g.face)) < GUARD.viewHalf && hasLineOfSight(this.segs, g.x, g.y, cx, cy);
  }

  /** Footstep loudness factor of the floor under (x, y): rugs and carpet are quieter, tiles louder. */
  private floorNoiseAt(x: number, y: number) {
    for (const r of this.rugs) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return RUG_NOISE;
    for (const r of rooms) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return floorNoise[r.floor] ?? 1;
    return 1;
  }

  /**
   * A sound at (x, y) that carries `range` units along walkable paths (GDD 5.1 B): it doesn't go
   * through walls, only around them through doors. The guard hears it if the path to it is short enough.
   */
  private makeNoise(x: number, y: number, range: number, amount: number) {
    if (range < 4) return;
    this.noiseRings.push({ x, y, r: range, age: 0 });
    const g = this.guard;
    const d = this.nav.distanceAt(this.nav.distanceField(x, y, range), g.x, g.y);
    if (d <= range) g.hear({ x, y }, amount, d);
  }

  /** Low cover next to the crouched player, between the player and (gx, gy) (GDD 5.4). */
  private concealedFrom(gx: number, gy: number) {
    const c = this.coverNear();
    return c.some((r) => segmentHitsRect(gx, gy, this.player.x, this.player.y, r));
  }

  private coverNear(): Rect[] {
    if (!controls.crouch) return [];
    const p = this.player, reach = PLAYER_RADIUS + COVER_REACH;
    return this.cover.filter((r) => {
      const cx = Phaser.Math.Clamp(p.x, r.x, r.x + r.w), cy = Phaser.Math.Clamp(p.y, r.y, r.y + r.h);
      return Math.hypot(p.x - cx, p.y - cy) <= reach;
    });
  }

  private say(text: string) { controls.message = text; controls.messageAt = this.clock; }

  private fillPoly(g: Phaser.GameObjects.Graphics, pts: number[], color: number, alpha: number) {
    if (pts.length < 6) return;
    g.fillStyle(color, alpha); g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fillPath();
  }

  /**
   * Light and fog of war. The player's light is rebuilt only when the player moves, turns or toggles the
   * flashlight; the guard's light (and the fog) whenever either of them changed. Both flashlights go
   * through the same steps, so they look the same: a light mask (half resolution, cut out of the fog,
   * fading toward the end of the beam) plus a soft warm glow.
   */
  private updateLightAndFog() {
    const p = this.player, g = this.guard, on = controls.flashlight, last = this.lastLight, lg = this.lastGuardLight;
    const pursuit = g.state === 'pursuit';
    const playerChanged = this.lamps.version !== this.lastLamps ||
      !(Math.abs(p.x - last.x) < 0.3 && Math.abs(p.y - last.y) < 0.3 && Math.abs(p.face - last.face) < 0.004 && on === last.on);
    const guardChanged = playerChanged || !(Math.abs(g.x - lg.x) < 0.3 && Math.abs(g.y - lg.y) < 0.3 && Math.abs(g.face - lg.face) < 0.004) || pursuit !== lg.pursuit;
    if (!guardChanged) return;
    // The guard's light only matters where the player can see. While its beam can't reach the player's
    // sight area there is nothing to redraw; while it can, guard-only changes are redrawn at most 30 times a second.
    const R = GUARD.beamRange, sb = this.sightBox;
    const guardInView = g.x + R >= sb.x0 && g.x - R <= sb.x1 && g.y + R >= sb.y0 && g.y - R <= sb.y1;
    if (!playerChanged) {
      if (!guardInView && !this.guardLightOn) return;
      if (guardInView && this.clock - this.guardBuiltAt < GUARD_LIGHT_STEP) return;
    }

    if (playerChanged) {
      Object.assign(last, { x: p.x, y: p.y, face: p.face, on });
      this.nearPoly = circlePolygon(this.segs, p.x, p.y, LIGHT_NEAR, 96);
      this.conePoly = on ? conePolygon(this.segs, p.x, p.y, p.face, CONE_HALF, CONE_RANGE, 80) : [];
      // the flashlight's light on walls and floor is not noticed inside a lit room
      this.lightSamples = this.sampleBeam(this.conePoly).filter((q) => !this.lamps.litAt(q.x, q.y));
      this.nearG.clear(); this.fillPoly(this.nearG, this.nearPoly, 0xffffff, 1);
      this.coneG.clear(); this.fillPoly(this.coneG, this.conePoly, 0xffffff, 1);
      const sight = circlePolygon(this.segs, p.x, p.y, SIGHT_RANGE, 240);
      this.sightG.clear(); this.fillPoly(this.sightG, sight, 0xffffff, 1);
      const sbox = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (let i = 0; i < sight.length; i += 2) {
        sbox.x0 = Math.min(sbox.x0, sight[i]); sbox.x1 = Math.max(sbox.x1, sight[i]);
        sbox.y0 = Math.min(sbox.y0, sight[i + 1]); sbox.y1 = Math.max(sbox.y1, sight[i + 1]);
      }
      this.sightBox = sbox;
      this.outside.clear().fill(0xffffff, 1).erase(this.sightG).render();

      // lit rooms (GDD 3.6): the part the player can see is visible, and remembered as explored
      this.lastLamps = this.lamps.version;
      const lg = this.lampG.clear().fillStyle(0xffffff, 1);
      for (const r of this.lamps.litRects()) lg.fillRect(r.x, r.y, r.w, r.h);
      // light spilling out of the doors, fading away from the door line (B)
      for (const sp of this.lamps.litSpills()) {
        const a = { w: [0, 1, 0, 1], e: [1, 0, 1, 0], n: [0, 0, 1, 1], s: [1, 1, 0, 0] }[sp.to];
        lg.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, a[0], a[1], a[2], a[3]).fillRect(sp.x, sp.y, sp.w, sp.h);
      }
      this.lampLight.clear().draw(lg).erase(this.outside).render();
      if (this.notLitVersion !== this.lamps.version) { this.notLitVersion = this.lamps.version; this.notLit.clear().fill(0xffffff, 1).erase(lg).render(); }
      // memory of the lamps (A): a lamp room the player can see is remembered as it is now
      this.lamps.lamps.forEach((l, i) => {
        const r = l.rect, pts = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]];
        const lit = this.lamps.lit(i);
        if (this.lamps.seen[i] === lit) return;   // nothing to update: skip the line-of-sight checks
        if (!pts.some(([fx, fy]) => hasLineOfSight(this.segs, p.x, p.y, r.x + r.w * fx, r.y + r.h * fy))) return;
        this.lamps.seen[i] = lit;
        if (!lit) { const e = this.make.graphics({}, false).fillStyle(0xffffff, 1).fillRect(r.x - SPILL, r.y - SPILL, r.w + 2 * SPILL, r.h + 2 * SPILL); this.litMem.erase(e).render(); e.destroy(); }
      });
      if (this.lamps.litRects().length) { this.lampLight.setAlpha(1); this.litMem.draw(this.lampLight).render(); }
      if (this.lamps.seen.some((v) => v)) { this.memWarm.clear().draw(this.litMem).erase(this.sightG).render(); this.memWarmOn = true; }
      else if (this.memWarmOn) { this.memWarm.clear().render(); this.memWarmOn = false; }

      // explored memory: everything that was ever lit
      this.explored.draw([this.nearG, this.coneG, this.lampLight]).render();
      this.lampLight.setAlpha(LAMP_BRIGHTNESS);

      // light mask: near radius (dimmer) + beam (full), faded toward the end of the beam
      this.nearG.setAlpha(NEAR_BRIGHTNESS);
      this.beamFade.setPosition(p.x, p.y).setScale(1 / FOG_SCALE);
      this.light.clear().draw([this.nearG, this.coneG]).erase(this.beamFade).render();
      this.nearG.setAlpha(1);
    }

    // the guard's flashlight: same mask and fade, but only where the player has a line of sight
    Object.assign(lg, { x: g.x, y: g.y, face: g.face, pursuit });
    this.guardBuiltAt = this.clock;
    // the sight box is computed from the walls around the player, so it is recomputed with the player's light above
    const inView = g.x + R >= this.sightBox.x0 && g.x - R <= this.sightBox.x1 && g.y + R >= this.sightBox.y0 && g.y - R <= this.sightBox.y1;
    if (inView) {
      this.guardPoly = conePolygon(this.segs, g.x, g.y, g.face, GUARD.beamHalf, GUARD.beamRange, 64);
      this.guardConeG.clear(); this.fillPoly(this.guardConeG, this.guardPoly, 0xffffff, 1);
      this.beamFade.setPosition(g.x, g.y).setScale((1 / FOG_SCALE) * (GUARD.beamRange / CONE_RANGE));
      this.guardLight.clear().draw(this.guardConeG).erase(this.outside).erase(this.beamFade).render();
    } else if (this.guardLightOn) {
      this.guardPoly = [];
      this.guardLight.clear().render();
    }
    this.guardLightOn = inView;

    // C: inside lit rooms the beams barely change the floor, so their outlines are drawn there, and the
    // guard's view cone (what decides danger in a lit room) is shown faintly
    const eg = this.edgeG.clear(), lit = this.lamps.litRects().length > 0;
    if (lit) {
      const strokePoly = (pts: number[], col: number, a: number, w: number) => {
        if (pts.length < 6) return;
        eg.lineStyle(w, col, a).beginPath(); eg.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) eg.lineTo(pts[i], pts[i + 1]);
        eg.closePath(); eg.strokePath();
      };
      strokePoly(this.conePoly, 0xffd9a0, EDGE_ALPHA, 3);
      if (inView) {
        const view = conePolygon(this.segs, g.x, g.y, g.face, GUARD.viewHalf, GUARD.roomLitRange, 48);
        this.fillPoly(eg, view, 0xffffff, GUARD_VIEW_FILL);
        strokePoly(view, 0xffffff, GUARD_VIEW_EDGE, 2);
        strokePoly(this.guardPoly, pursuit ? 0xffb490 : 0xffd9a0, EDGE_ALPHA, 3);
      }
    }
    if (lit) { this.beamEdge.clear().draw(eg).erase(this.notLit).erase(this.outside).render(); this.edgeOn = true; }
    else if (this.edgeOn) { this.beamEdge.clear().render(); this.edgeOn = false; }

    // warm glow of both flashlights (the guard's turns redder while chasing)
    const wg = this.warmG.clear();
    this.fillPoly(wg, this.nearPoly, 0xffd9a0, WARM_NEAR);
    this.fillPoly(wg, this.conePoly, 0xffd9a0, WARM_BEAM);
    this.fillPoly(wg, this.guardPoly, pursuit ? 0xffb490 : 0xffd9a0, WARM_BEAM);
    for (const r of this.lamps.litRects()) {
      wg.fillStyle(0xffe8c8, WARM_LAMP).fillRect(r.x, r.y, r.w, r.h);
      wg.fillStyle(0xffdcaa, WARM_LAMP_CORE).fillCircle(r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * 0.38);
    }
    for (const sp of this.lamps.litSpills()) {
      const a = { w: [0, 1, 0, 1], e: [1, 0, 1, 0], n: [0, 0, 1, 1], s: [1, 1, 0, 0] }[sp.to].map((k) => k * WARM_LAMP);
      wg.fillGradientStyle(0xffe8c8, 0xffe8c8, 0xffe8c8, 0xffe8c8, a[0], a[1], a[2], a[3]).fillRect(sp.x, sp.y, sp.w, sp.h);
    }
    this.warmSrc.clear().draw(wg).erase(this.outside);
    if (this.memWarmOn) { this.memWarm.setTint(0xffd9a0).setAlpha(MEMORY_WARM); this.warmSrc.draw(this.memWarm); }
    this.warmSrc.render();
    this.warm.clear().draw(this.warmSrc).render();

    // memory is tinted cold blue (D): the explored mask is drawn tinted into the fog before the lights are
    // cut out of it, so lit areas lose the tint with the fog. Rooms remembered lit are clearer (A).
    this.litMem.setAlpha(MEMORY_LIT);
    this.fogSrc.clear().fill(0x05080c, 1).erase(this.explored);
    this.explored.setTint(MEMORY_TINT).setAlpha(MEMORY_TINT_ALPHA);
    this.fogSrc.draw(this.explored).render();   // drawing is deferred to render(): flush before the tint is reset
    this.explored.clearTint().setAlpha(EXPLORED_REVEAL);
    this.fogSrc.erase(this.litMem).erase(this.light).erase(this.guardLight).erase(this.lampLight).render();
    this.litMem.setAlpha(1);
    this.fog.clear().draw(this.fogSrc).render();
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

  private inLight(x: number, y: number) {
    return this.lamps.litAt(x, y) || pointInPolygon(this.nearPoly, x, y) || (this.conePoly.length > 0 && pointInPolygon(this.conePoly, x, y));
  }

  private updateDetection(dt: number) {
    const p = this.player, g = this.guard;
    // How much of the guard the player sees, and how much of it is in the player's light. Lit: the
    // guard as it is. In the line of sight but not lit: a dark, opaque silhouette with a faint halo, at
    // any distance and whichever way the player faces. Behind a wall: hidden (ghost, footprints).
    const dist = Math.hypot(g.x - p.x, g.y - p.y);
    let seen = 0, lit = 0;
    if (dist < SIGHT_RANGE) for (const [sx, sy] of GUARD_SAMPLES) {
      const x = g.x + sx * GUARD_RADIUS, y = g.y + sy * GUARD_RADIUS;
      if (!hasLineOfSight(this.segs, p.x, p.y, x, y)) continue;
      seen++;
      if (this.inLight(x, y)) lit++;
    }
    const n = GUARD_SAMPLES.length, k = 1 - Math.exp(-dt / VISIBILITY_TAU);
    g.alpha += (seen / n - g.alpha) * k;
    this.guardLit += (lit / n - this.guardLit) * k;
    this.halo.setPosition(g.x, g.y).setAlpha(HALO_ALPHA * g.alpha * (1 - this.guardLit));
    this.updateGhost(dt);
    this.updateGlare();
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

  /** Last-seen ghost: when the guard goes out of sight, a faint copy stays where the player last saw it. */
  private updateGhost(dt: number) {
    const g = this.guard, gh = this.ghost;
    if (g.alpha >= SEEN_ALPHA) {
      Object.assign(gh, { t: 0, seen: true, x: g.x, y: g.y, face: g.face, phase: g.gait.phase, amp: g.gait.amp, reach: g.gait.reach });
    } else if (gh.seen) {
      gh.seen = false; gh.t = GHOST_LIFE;
      this.ghostRig.update(gh.x, gh.y, gh.face, { gait: { phase: gh.phase, amp: gh.amp, reach: gh.reach, step: 0 }, flashlightUp: true });
    }
    gh.t = Math.max(0, gh.t - dt);
    this.ghostRig.setAlpha(GHOST_ALPHA * Math.min(1, gh.t / GHOST_FADE, (GHOST_LIFE - gh.t) / 0.2) * (1 - g.alpha));
  }

  /** The lamp of the guard's flashlight: brighter (and bigger) when it points at the player. */
  private updateGlare() {
    const p = this.player, g = this.guard, lamp = this.guardRig.lamp;
    const vis = !!lamp && Math.hypot(lamp.x - p.x, lamp.y - p.y) < SIGHT_RANGE && hasLineOfSight(this.segs, p.x, p.y, lamp.x, lamp.y);
    this.glare.setVisible(vis);
    if (!vis || !lamp) return;
    const toward = Math.max(0, Math.cos(angleDiff(Math.atan2(p.y - g.y, p.x - g.x), g.face)));
    const f = toward ** 3;
    this.glare.setPosition(lamp.x, lamp.y).setDisplaySize(20 + 26 * f, 20 + 26 * f).setAlpha(0.45 + 0.55 * f);
  }

  private updateCharacters(dt = 0) {
    const p = this.player, g = this.guard;
    this.playerRig.update(p.x, p.y, p.face, { gait: p.gait, flashlightUp: controls.flashlight, moveDir: p.moveDir, dt, crouch: controls.crouch,
      run: (Math.hypot(p.vx, p.vy) - WALK_SPEED) / (SPRINT_SPEED - WALK_SPEED), throw: this.throwT >= 0 ? this.throwT : undefined });
    // blink while the player can't be caught again; not drawn while hiding
    this.playerRig.setAlpha(controls.hidden ? 0 : p.immune > 0 && Math.sin(this.clock * 30) > 0 ? 0.55 : 1);
    this.guardRig.update(g.x, g.y, g.face, { gait: g.gait, flashlightUp: true, dt,
      run: (g.speed - GUARD.speed.investigate) / (GUARD.speed.pursuit - GUARD.speed.investigate) });
    this.guardRig.setAlpha(g.alpha);
    // silhouette: dark when it is not in the player's light
    this.guardRig.setShade(this.guardLit);
    this.drawGuardIcon(dt);
  }

  /**
   * Icon above the guard (GDD 5.5): yellow "?" filling with the detection meter, red "!" in pursuit,
   * grey "?" while searching / alert. It follows the guard only while the player sees the guard, the
   * guard sees the player, or the guard is chasing. A guard out of sight shows it for a moment where
   * it was when its state changed (the player hears it react), so the icon doesn't track it through walls.
   */
  private drawGuardIcon(dt: number) {
    const g = this.guard, ic = g.icon(), gr = this.icon.clear(), ping = this.iconPing;
    const kind = ic?.kind ?? '';
    if (kind !== ping.kind) {
      ping.kind = kind;
      if (ic) Object.assign(ping, { x: g.x, y: g.y, t: ICON_PING });
    }
    ping.t = Math.max(0, ping.t - dt);
    const live = g.alpha > ICON_SEEN || g.perception.sees || g.state === 'pursuit';
    if (live) { ping.x = g.x; ping.y = g.y; }
    const show = !!ic && (live || ping.t > 0);
    this.iconAlpha = show ? (live ? 1 : Math.min(1, ping.t / 0.4)) : 0;
    controls.guardIcon = ic && show ? { ...ic, x: ping.x, y: ping.y - 44 } : null;
    this.iconText.setVisible(show);
    if (!ic || !show) return;
    const x = ping.x, y = ping.y - 44, al = this.iconAlpha;
    const col = ic.kind === '!' ? 0xb5473f : ic.kind === 'search' ? 0x9a978f : 0xc9a14a;
    gr.fillStyle(0x080808, 0.72 * al).fillCircle(x, y, 14);
    gr.lineStyle(2, col, al).strokeCircle(x, y, 14);
    if (ic.kind === '?') {
      gr.lineStyle(3.5, col, al).beginPath();
      gr.arc(x, y, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, ic.fill));
      gr.strokePath();
    }
    setTextColor(this.iconText, ic.kind === '!' ? '#d04a3f' : ic.kind === 'search' ? '#9a978f' : '#c9a14a');
    this.iconText.setPosition(x, y + 1).setText(ic.kind === '!' ? '!' : '?')
      .setAlpha((ic.kind === '?' ? 0.45 + 0.55 * ic.fill : 1) * al);
  }

  private updateTrace(dt: number) {
    const p = this.player, g = this.guard;
    for (const f of this.footprints) f.age += dt;
    while (this.footprints.length && this.footprints[0].age >= FOOTPRINT_LIFE) this.footprints.shift();
    const tg = this.traceG;
    tg.clear();

    // noise rings: how far the player's last steps carried (GDD 5.5)
    for (const n of this.noiseRings) n.age += dt;
    while (this.noiseRings.length && this.noiseRings[0].age >= NOISE_RING_LIFE) this.noiseRings.shift();
    for (const n of this.noiseRings) {
      const t = n.age / NOISE_RING_LIFE;
      tg.lineStyle(1.5, 0xd8d4c8, 0.24 * (1 - t)).strokeCircle(n.x, n.y, n.r * (0.75 + 0.25 * t));
    }

    // low cover next to the crouched player: faint outline (GDD 5.4)
    for (const r of this.coverNear()) tg.lineStyle(2, 0x5f93a8, 0.55).strokeRoundedRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 6);

    // footprints of the guard's steps the player heard, while the guard is not clearly visible
    if (g.alpha >= SEEN_ALPHA) return;
    for (const f of this.footprints) {
      if (!f.heard) continue;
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
    const lastStep = this.footprints[this.footprints.length - 1]?.heard ? this.footprints[this.footprints.length - 1] : null;
    if (lastStep) {
      const t = this.clock % 1;
      tg.lineStyle(1.6, 0xc9a14a, 0.6 * (1 - t));
      tg.strokeCircle(lastStep.x, lastStep.y, 8 + t * 18);
    }
  }
}
