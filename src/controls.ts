// Shared state between the UI scene (touch controls) and the game scene.
export const controls = {
  /** Movement from the virtual joystick, each axis -1..1. */
  joyX: 0,
  joyY: 0,
  flashlight: true,
  /** Set by the game scene: the guard currently sees the player. */
  seen: false,
};
