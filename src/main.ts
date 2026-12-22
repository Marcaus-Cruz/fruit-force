import Phaser from 'phaser';
import { DEV_TOOLS, GAME } from './constants/game';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: GAME.rootElementId,
  width: GAME.width,
  height: GAME.height,
  backgroundColor: GAME.backgroundColor,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, BattleScene],
});

// In `npm run dev` only, the game is reachable from the browser console as `fruitForce`.
if (import.meta.env.DEV) Object.assign(window, { [DEV_TOOLS.globalName]: game });
