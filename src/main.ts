import * as Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { controls } from './controls';

// Render resolution: device pixels (sharp on phones), but lowered step by step when the phone can't keep
// up. Every full-screen layer (floors, fog, warm light, HUD) is drawn once per frame, so the pixel count
// is most of the cost on a phone GPU: 2x -> 1.5x is 44% fewer pixels. The level that works is remembered.
// ?res=2 (or 1.5, 1.25, 1) forces one level and turns the automatic lowering off.
const LEVELS = [2, 1.5, 1.25, 1];
const forced = Number(new URLSearchParams(window.location.search).get('res')) || 0;
const saved = Number(localStorage.getItem('darktrace.res')) || 0;
let res = Math.min(window.devicePixelRatio || 1, forced || saved || 2);
const size = () => ({ width: Math.round(window.innerWidth * res), height: Math.round(window.innerHeight * res) });

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  backgroundColor: '#060606',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, ...size() },
  input: { activePointers: 3 },
  scene: [GameScene, UIScene],
});

const resize = () => { const { width, height } = size(); game.scale.setGameSize(width, height); };
window.addEventListener('resize', resize);

// automatic lowering: after the first 4 s, 3 seconds in a row under 50 FPS -> next level down
const MIN_FPS = 50;
let slow = 0, t = 0;
game.events.on(Phaser.Core.Events.POST_STEP, (_time: number, delta: number) => {
  if (forced || (t += delta) < 4000) return;
  if (t < 5000) return;
  t = 4000;   // once per second from here on
  slow = game.loop.actualFps < MIN_FPS ? slow + 1 : 0;
  const next = LEVELS.find((l) => l < res - 0.01);
  if (slow >= 3 && next) {
    res = next; slow = 0;
    localStorage.setItem('darktrace.res', String(res));
    resize();
  }
});

// for automated screenshots / debugging
Object.assign(window as object, { game, __controls: controls, __res: () => res });
