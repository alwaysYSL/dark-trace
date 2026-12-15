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
  /** Crouch toggle (JONGKOK button / C). */
  crouch: false,
  /** Sprint request: joystick pushed past the ring (or Shift). */
  sprint: false,
  // ---- set by the game scene
  /** The guard currently sees (or senses) the player. */
  seen: false,
  /** The guard is chasing the player. */
  pursuit: false,
  /** 0..100 (GDD 5.3) */
  health: 100,
  /** 0..100 (GDD 4.2). exhausted: ran out, sprint is blocked until it recovers to 20. */
  stamina: 100,
  exhausted: false,
  /** The player is sprinting right now (for the joystick highlight). */
  sprinting: false,
  /** Icon of the guard (world position), for the off-screen edge indicator. Null: no icon. */
  guardIcon: null as GuardIcon | null,
  /** Game clock (s) of the last catch, for the red flash. */
  caughtAt: -99,
  /** Short message in the middle of the screen, shown from messageAt (game clock, s). */
  message: '',
  messageAt: -99,
  clock: 0,
  // ---- Phase 2C (GDD 5.4, 6.1, 13)
  /** INTERAKSI pressed (button / E); the game scene clears it. */
  interact: false,
  /** label of the contextual button: AMBIL / SEMBUNYI / KELUAR / KABUR, '' when there is nothing nearby */
  interactLabel: '',
  /** throw aim from a drag on LEMPAR: direction (screen = world axes) and 0..1 of the max distance */
  aim: { active: false, dx: 0, dy: 0, k: 0, cancel: false },
  /** release of the aim drag outside the button: throw */
  throwNow: false,
  bottles: 0,
  hasKey: false,
  /** hiding in a wardrobe */
  hidden: false,
  /** how visible the player is (GDD 3.7 B) */
  exposure: 'gelap' as 'gelap' | 'senter' | 'terang' | 'sembunyi',
  objective: 'Cari kunci pintu keluar  0 / 1',
  /** set when the player got out: time in seconds, times caught */
  won: null as null | { time: number; caught: number },
};
