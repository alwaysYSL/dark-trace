// Shared state between the UI scene (touch controls, HUD) and the game scene.
export type GuardIcon = { kind: '?' | '!' | 'search'; fill: number; x: number; y: number };

export const controls = {
  /** Movement from the fixed joystick (left side), each axis -1..1. */
  joyX: 0,
  joyY: 0,
  /** Look direction from a drag on the right side, each axis -1..1. */
  lookX: 0,
  lookY: 0,
  lookActive: false,
  flashlight: true,
  // ---- set by the game scene
  /** The guard currently sees (or senses) the player. */
  seen: false,
  /** The guard is chasing the player. */
  pursuit: false,
  /** 0..100 (GDD 5.3) */
  health: 100,
  /** Icon of the guard (world position), for the off-screen edge indicator. Null: no icon. */
  guardIcon: null as GuardIcon | null,
  /** Game clock (s) of the last catch, for the red flash. */
  caughtAt: -99,
  /** Short message in the middle of the screen, shown from messageAt (game clock, s). */
  message: '',
  messageAt: -99,
  clock: 0,
};
