// Phase 3A (GDD 3.6): room lamps, wall switches and the fuse panel.
// A lit room is a light source like the flashlights: the player standing in it is seen from far, the
// part of it in the player's line of sight is visible through the fog, and the guard notices a lamp that
// should be on but is off. The scene decides the reactions; this owns the state and draws the switches.
import * as Phaser from 'phaser';
import { fusePanel, lamps, rooms, SPILL, type Rect, type Spill } from './level';
import type { Vec } from './nav';

export const SWITCH_NOISE = { range: 64, amount: 15 };   // the click of a switch (1 C)
export const PANEL_NOISE = { range: 96, amount: 20 };
export const FIX_TIME = { switch: 0.8, panel: 2.2 };     // s an NPC spends at the switch / the panel
/** the part of a doorway spill that still counts as lit: where it is at least half as bright (GDD 3.7 B) */
export const SPILL_LIT = SPILL / 2;

export type LightTarget = { kind: 'switch'; i: number } | { kind: 'panel' };

export class Lights {
  readonly lamps: { rect: Rect; on: boolean; normal: boolean; sw: Vec; stand: Vec; spill: Spill[] }[];
  /** what the player last saw of each lamp's room: lit or dark (GDD 3.7 A); null = not seen yet */
  readonly seen: (boolean | null)[];
  /** the building has power (contract condition) */
  mains = true;
  /** the player pulled the fuse */
  cut = false;
  /** bumped on every change: the scene rebuilds the light when it differs */
  version = 0;
  /** lamps an NPC is already on its way to fix */
  readonly pending = new Set<number | 'panel'>();
  private g: Phaser.GameObjects.Graphics;
  private hl: Phaser.GameObjects.Graphics;
  private drawn = -1;

  constructor(scene: Phaser.Scene, depth: { item: number; highlight: number }, mains: boolean) {
    this.lamps = lamps.map((l) => {
      const r = rooms.find((q) => q.name === l.room)!;
      return { rect: { x: r.x, y: r.y, w: r.w, h: r.h }, on: l.on, normal: l.on, sw: l.switch, stand: l.stand, spill: l.spill };
    });
    this.seen = this.lamps.map(() => null);
    this.g = scene.add.graphics().setDepth(depth.item);
    this.hl = scene.add.graphics().setDepth(depth.highlight);
    this.setMains(mains);
  }

  /** Contract condition: night with the power on, or a blackout (every lamp dark, nobody fixes it). */
  setMains(on: boolean) {
    this.mains = on; this.cut = false;
    for (const l of this.lamps) l.on = l.normal;
    this.pending.clear();
    this.version++;
  }

  reset() { this.setMains(this.mains); this.seen.fill(null); }

  get power() { return this.mains && !this.cut; }
  lit(i: number) { return this.power && this.lamps[i].on; }
  /** A lamp that should be on but is off (the player switched it off). */
  wrong(i: number) { return this.power && this.lamps[i].normal && !this.lamps[i].on; }

  /** Is (x, y) in a lit room, or in the bright half of the light spilling out of its doors? */
  litAt(x: number, y: number) {
    if (!this.power) return false;
    const inR = (r: Rect) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    for (const l of this.lamps) {
      if (!l.on) continue;
      if (inR(l.rect)) return true;
      for (const sp of l.spill) {
        if (!inR(sp)) continue;
        const depth = sp.to === 'w' ? sp.x + sp.w - x : sp.to === 'e' ? x - sp.x : sp.to === 'n' ? sp.y + sp.h - y : y - sp.y;
        if (depth <= SPILL_LIT) return true;
      }
    }
    return false;
  }

  /** Lit doorway spills, for drawing (each fades toward `to`). */
  litSpills(): Spill[] { return this.power ? this.lamps.filter((l) => l.on).flatMap((l) => l.spill) : []; }

  litRects(): Rect[] { return this.power ? this.lamps.filter((l) => l.on).map((l) => l.rect) : []; }

  setLamp(i: number, on: boolean) { if (this.lamps[i].on !== on) { this.lamps[i].on = on; this.version++; } }
  setCut(cut: boolean) { if (this.cut !== cut) { this.cut = cut; this.version++; } }

  /** What the player could use here (for Mission.nearest). The panel only works while the building has power. */
  targets(): { t: LightTarget; x: number; y: number }[] {
    // without power (blackout, or the fuse pulled) a switch does nothing, so it is not offered
    const out: { t: LightTarget; x: number; y: number }[] = this.power ? this.lamps.map((l, i) => ({ t: { kind: 'switch', i }, x: l.sw.x, y: l.sw.y })) : [];
    if (this.mains) out.push({ t: { kind: 'panel' }, x: fusePanel.x, y: fusePanel.y });
    return out;
  }

  /** Interact label: what the button would do. */
  label(t: LightTarget) {
    if (t.kind === 'panel') return this.cut ? 'NYALAKAN' : 'SEKRING';
    return this.lamps[t.i].on ? 'MATIKAN' : 'NYALAKAN';
  }

  /** Switch plates on the walls (rocker up = on) and the fuse panel; outline of the current target. */
  draw(target: LightTarget | null) {
    if (this.drawn !== this.version) {
      this.drawn = this.version;
      const g = this.g.clear();
      for (const l of this.lamps) {
        const { x, y } = l.sw;
        g.fillStyle(0x1a1a18, 0.6).fillRoundedRect(x - 4, y - 6, 9, 14, 2);
        g.fillStyle(0xd8d2c2, 1).fillRoundedRect(x - 4.5, y - 7, 9, 14, 2);
        g.fillStyle(0x8f897a, 1).fillRect(x - 2, l.on ? y - 4.5 : y + 0.5, 4, 4);
      }
      if (this.mains) {
        const { x, y } = fusePanel;
        g.fillStyle(0x1a1a18, 0.6).fillRect(x - 13, y - 2, 28, 22);
        g.fillStyle(0x5d6266, 1).fillRect(x - 14, y - 4, 28, 22);
        g.lineStyle(1.5, 0x2d3033, 1).strokeRect(x - 14, y - 4, 28, 22);
        for (let k = 0; k < 4; k++) {
          g.fillStyle(0x2d3033, 1).fillRect(x - 10 + k * 6, y + 1, 4, 11);
          g.fillStyle(this.cut ? 0xb5473f : 0xd8d4c8, 1).fillRect(x - 10 + k * 6, this.cut ? y + 8 : y + 1, 4, 4);
        }
      }
    }
    const h = this.hl.clear();
    if (!target) return;
    const p = target.kind === 'panel' ? { x: fusePanel.x, y: fusePanel.y + 7 } : this.lamps[target.i].sw;
    const w = target.kind === 'panel' ? 38 : 20, ht = target.kind === 'panel' ? 32 : 24;
    h.lineStyle(2.5, 0x5f93a8, 0.85).strokeRoundedRect(p.x - w / 2, p.y - ht / 2, w, ht, 5);
  }
}
