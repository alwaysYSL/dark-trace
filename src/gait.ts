// Procedural walk animation for top-down characters (no extra sprites needed).
// Feet are drawn under the body and swing forward/back in turn; the body sways and bobs slightly.
import type * as Phaser from 'phaser';

export const STEP_LENGTH = 52;      // world units per step (~0.8 C)
const FOOT_SWING = 23;              // how far a foot moves forward/back from under the body
const FOOT_SPREAD = 9;              // half the distance between the feet
const SWAY = 0.06;                  // body rotation per step, radians (~3.4°)
const BOB = 0.022;                  // body scale pulse per step
const AMP_TAU = 0.08;               // how fast the animation fades in/out, seconds

export type Gait = { phase: number; amp: number; step: number };

export const newGait = (): Gait => ({ phase: 0, amp: 0, step: 0 });

/**
 * Advance the gait by the distance actually travelled this frame.
 * Returns the side (+1 / -1) of the foot that was just planted, or 0 if no step happened.
 */
export function advanceGait(g: Gait, distance: number, dt: number, speedRatio: number): number {
  g.phase += (distance / STEP_LENGTH) * Math.PI;
  const target = Math.min(1, Math.max(0, speedRatio));
  g.amp += (target - g.amp) * (1 - Math.exp(-dt / AMP_TAU));
  // a foot is planted at full extension: phase = PI/2 + k*PI
  const step = Math.floor((g.phase - Math.PI / 2) / Math.PI);
  if (step === g.step || g.amp < 0.3) { g.step = step; return 0; }
  g.step = step;
  return Math.sin(g.phase) >= 0 ? 1 : -1;
}

/** World position of a foot (side +1 = right foot when facing +x). */
export function footPosition(g: Gait, x: number, y: number, face: number, side: number) {
  const fwd = side * Math.sin(g.phase) * FOOT_SWING * g.amp, lat = side * FOOT_SPREAD;
  const c = Math.cos(face), s = Math.sin(face);
  return { x: x + c * fwd - s * lat, y: y + s * fwd + c * lat };
}

/** Body pose offsets for the sprite: extra rotation, scale factor, sideways shift. */
export function bodyPose(g: Gait) {
  return {
    rot: Math.sin(g.phase) * SWAY * g.amp,
    scale: 1 + Math.abs(Math.cos(g.phase)) * BOB * g.amp,
    side: Math.sin(g.phase) * 1.2 * g.amp,
  };
}

/** Draw both shoes as small rotated ovals. */
export function drawFeet(gfx: Phaser.GameObjects.Graphics, g: Gait, x: number, y: number, face: number, color: number, alpha: number) {
  if (alpha <= 0.01) return;
  const c = Math.cos(face), s = Math.sin(face);
  gfx.fillStyle(color, alpha);
  for (const side of [1, -1]) {
    const f = footPosition(g, x, y, face, side);
    gfx.beginPath();
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2, ex = Math.cos(t) * 9.5, ey = Math.sin(t) * 5;
      const px = f.x + ex * c - ey * s, py = f.y + ex * s + ey * c;
      if (i === 0) gfx.moveTo(px, py); else gfx.lineTo(px, py);
    }
    gfx.closePath(); gfx.fillPath();
  }
}
