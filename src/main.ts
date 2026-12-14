import * as Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { controls } from './controls';
import { setCrouchStyle } from './rig';

// Render at device resolution (capped at 2x) so the game stays sharp on phones.
const dpr = Math.min(window.devicePixelRatio || 1, 2);
const size = () => ({ width: Math.round(window.innerWidth * dpr), height: Math.round(window.innerHeight * dpr) });

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  backgroundColor: '#060606',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, ...size() },
  input: { activePointers: 3 },
  scene: [GameScene, UIScene],
});

window.addEventListener('resize', () => {
  const { width, height } = size();
  game.scale.setGameSize(width, height);
});

// for automated screenshots / debugging
Object.assign(window as object, { game, __controls: controls, __rig: { setCrouchStyle } });
