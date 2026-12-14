// Procedural walk animation for top-down characters (no extra sprites needed).
// Tracks the step phase and amplitude; the rig (src/rig.ts) turns it into leg and arm poses.
// Foot placement lives here so the rig and the footprints use the same numbers.

// Step length grows with speed: quickly up to walking speed (a slow walk takes short steps), more slowly
// above it (running is mostly a faster cadence).
const STEP_BASE = 22;               // step length at a standstill, world units
const STEP_PER_SPEED = 0.27;        // extra step length per unit/s up to STEP_KNEE
const STEP_KNEE = 130;              // walking speed, units/s
const STEP_PER_SPEED_FAST = 0.17;   // ... and per unit/s above it
// The feet reach in proportion to the step length, so a planted foot (almost) stays where it is on the
// floor at every speed. At 1 it would not slide at all; a little less keeps the legs from over-stretching.
const REACH = 0.8;                  // foot travel under the body per step, as a fraction of the step length
const REACH_FRONT = 0.585;          // share of it ahead of the body (the trailing foot stays closer, mostly under the body)
export const FOOT_SPREAD = 10.5;    // half the distance between the feet
const AMP_TAU = 0.15;               // how fast the animation fades in/out, seconds
/** Below this amplitude (fraction of walking speed) no steps are planted: no footstep sounds, no footprints. */
export const SILENT_AMP = 0.3;
const SETTLE_RATE = 8;              // rad/s: after stopping, the step finishes (feet come together) at this rate

export type Gait = { phase: number; amp: number; step: number; reach: number };

export const newGait = (): Gait => ({ phase: 0, amp: 0, step: 0, reach: 0 });

/** Step length for a movement speed: 65 u/s -> 40 (1.6 steps/s), 130 -> 57 (2.3), 210 -> 71 (3.0). */
export const stepLength = (speed: number) =>
  STEP_BASE + STEP_PER_SPEED * Math.min(speed, STEP_KNEE) + STEP_PER_SPEED_FAST * Math.max(0, speed - STEP_KNEE);

/**
 * Advance the gait by the distance actually travelled this frame.
 * Returns the side (+1 / -1) of the foot that was just planted, or 0 if no step happened.
 */
export function advanceGait(g: Gait, distance: number, dt: number, speedRatio: number): number {
  const target = Math.min(1, Math.max(0, speedRatio));
  const k = 1 - Math.exp(-dt / AMP_TAU), speed = dt > 0 ? distance / dt : 0;
  g.amp += (target - g.amp) * k;
  g.reach += ((target < 0.05 ? 0 : REACH * stepLength(speed)) - g.reach) * k;
  if (target < 0.05) {
    // standing: bring the phase to the nearest "feet together" point (a multiple of PI) instead of
    // freezing mid-step. This never crosses a foot-plant point, so it cannot produce a step.
    const r = ((g.phase % Math.PI) + Math.PI) % Math.PI;
    const d = r < Math.PI / 2 ? -r : Math.PI - r;
    g.phase += Math.sign(d) * Math.min(Math.abs(d), SETTLE_RATE * dt);
  } else {
    g.phase += (distance / stepLength(speed)) * Math.PI;
  }
  // a foot is planted at full extension: phase = PI/2 + k*PI
  const step = Math.floor((g.phase - Math.PI / 2) / Math.PI);
  if (step === g.step || g.amp < SILENT_AMP) { g.step = step; return 0; }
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
  return t * (t > 0 ? REACH_FRONT : 1 - REACH_FRONT) * g.reach;
}

/** World position of a foot (side +1 = right foot when facing +x). */
export function footPosition(g: Gait, x: number, y: number, face: number, side: number) {
  const fwd = footForward(g, side), lat = side * FOOT_SPREAD;
  const c = Math.cos(face), s = Math.sin(face);
  return { x: x + c * fwd - s * lat, y: y + s * fwd + c * lat };
}
