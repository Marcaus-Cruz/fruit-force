import Phaser from 'phaser';
import { generatePropTextures } from '../art/props';
import { generateShapeTextures } from '../art/shapes';
import { SCENE_KEYS, TEXTURE_KEYS } from '../constants/game';
import { ALL_ENEMY_TYPES, ENEMIES } from '../data/enemies';
import { ALL_SOLDIER_TYPES, SOLDIERS } from '../data/soldiers';
import { ALL_TOWER_TYPES, TOWERS } from '../data/towers';

/** Paints every tower, projectile, bug (each walk frame) and prop from the registries, then opens the menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.boot });
  }

  create(): void {
    ALL_TOWER_TYPES.forEach((towerType) => {
      const tower = TOWERS[towerType];
      generateShapeTextures(this, () => TEXTURE_KEYS.tower(towerType), tower.appearance);
      generateShapeTextures(this, () => TEXTURE_KEYS.projectile(towerType), tower.projectileAppearance);
    });
    ALL_ENEMY_TYPES.forEach((enemyType) =>
      generateShapeTextures(this, (frameIndex) => TEXTURE_KEYS.enemy(enemyType, frameIndex), ENEMIES[enemyType].appearance),
    );
    ALL_SOLDIER_TYPES.forEach((soldierType) => {
      const soldier = SOLDIERS[soldierType];
      generateShapeTextures(this, () => TEXTURE_KEYS.soldier(soldierType), soldier.appearance);
      generateShapeTextures(this, () => TEXTURE_KEYS.soldierFallen(soldierType), soldier.fallenAppearance);
    });
    generatePropTextures(this);
    this.scene.start(SCENE_KEYS.menu);
  }
}
