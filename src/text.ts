import type * as Phaser from 'phaser';

/**
 * Text.setColor redraws the text canvas and uploads it to the GPU every call, even when the colour is
 * the same. Call this from update loops instead, so it only happens when the colour really changes.
 */
export function setTextColor(t: Phaser.GameObjects.Text, color: string) {
  if (t.style.color !== color) t.setColor(color);
  return t;
}
