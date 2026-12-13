// Shared state between the UI scene (touch controls) and the game scene.
export const controls = {
  /** Movement from the fixed joystick (left side), each axis -1..1. */
  joyX: 0,
  joyY: 0,
  /** Look direction from a drag on the right side, each axis -1..1. */
  lookX: 0,
  lookY: 0,
  lookActive: false,
  flashlight: true,
  /** Set by the game scene: the guard currently sees the player. */
  seen: false,
};
