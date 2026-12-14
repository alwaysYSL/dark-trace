// Procedural walk animation for top-down characters (no extra sprites needed).
// Tracks the step phase and amplitude; the rig (src/rig.ts) turns it into leg and arm poses.
// Foot placement lives here so the rig and the footprints use the same numbers.

const STEP_BASE = 34;               // step length at a standstill, world units
const STEP_PER_SPEED = 0.18;        // extra step length per unit/s: faster movement takes longer steps
export const FOOT_FRONT = 24;       // how far a foot reaches ahead of the body
export const FOOT_BACK = 17;        // ... and behind it (the trailing foot stays closer, mostly under the body)
export const FOOT_SPREAD = 10.5;    // half the distance between the feet
const AMP_TAU = 0.15;               // how fast the animation fades in/out, seconds
const SETTLE_RATE = 8;              // rad/s: after stopping, the step finishes (feet come together) at this rate

export type Gait = { phase: number; amp: number; step: number };

export const newGait = (): Gait => ({ phase: 0, amp: 0, step: 0 });

/** Step length for a movement speed: 120 u/s -> ~56 (2.2 steps/s), 200 u/s -> 70 (2.9 steps/s). */
export const stepLength = (speed: number) => STEP_BASE + STEP_PER_SPEED * speed;

/**
 * Advance the gait by the distance actually travelled this frame.
 * Returns the side (+1 / -1) of the foot that was just planted, or 0 if no step happened.
 */
export function advanceGait(g: Gait, distance: number, dt: number, speedRatio: number): number {
  const target = Math.min(1, Math.max(0, speedRatio));
  g.amp += (target - g.amp) * (1 - Math.exp(-dt / AMP_TAU));
  if (target < 0.05) {
    // standing: bring the phase to the nearest "feet together" point (a multiple of PI) instead of
    // freezing mid-step. This never crosses a foot-plant point, so it cannot produce a step.
    const r = ((g.phase % Math.PI) + Math.PI) % Math.PI;
    const d = r < Math.PI / 2 ? -r : Math.PI - r;
    g.phase += Math.sign(d) * Math.min(Math.abs(d), SETTLE_RATE * dt);
  } else {
    g.phase += (distance / stepLength(dt > 0 ? distance / dt : 0)) * Math.PI;
  }
  // a foot is planted at full extension: phase = PI/2 + k*PI
  const step = Math.floor((g.phase - Math.PI / 2) / Math.PI);
  if (step === g.step || g.amp < 0.3) { g.step = step; return 0; }
  g.step = step;
  return Math.sin(g.phase) >= 0 ? 1 : -1;
}

/**
 * Where a foot is in its cycle: +1 = fully forward (just planted), -1 = fully back (about to lift).
 * Each foot has two stages: planted, it moves back at a constant rate (the body passes over it);
 * lifted, it swings forward quickly with easing. The feet are half a cycle apart. (side +1 = right foot)
 */
export function footCycle(g: Gait, side: number): number {
  let u = (g.phase - Math.PI / 2) / (2 * Math.PI) + (side > 0 ? 0 : 0.5);
  u -= Math.floor(u);
  if (u < 0.5) return 1 - 4 * u;
  const s = (u - 0.5) * 2;
  return -1 + 2 * s * s * (3 - 2 * s);
}

/** Where a foot is along the direction of travel, relative to the body (side +1 = right foot). */
export function footForward(g: Gait, side: number): number {
  const t = footCycle(g, side);
  return (t > 0 ? t * FOOT_FRONT : t * FOOT_BACK) * g.amp;
}

/** World position of a foot (side +1 = right foot when facing +x). */
export function footPosition(g: Gait, x: number, y: number, face: number, side: number) {
  const fwd = footForward(g, side), lat = side * FOOT_SPREAD;
  const c = Math.cos(face), s = Math.sin(face);
  return { x: x + c * fwd - s * lat, y: y + s * fwd + c * lat };
}
