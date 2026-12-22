import Phaser from 'phaser';
import { addSwayingGrass, drawMeadow, scatterDecor, startDriftingLeaves } from '../art/scenery';
import { COLORS, FONT, GAME, SCENE_KEYS, TEXTURE_KEYS } from '../constants/game';
import { TEXT } from '../constants/text';
import { ALL_TOWER_TYPES } from '../data/towers';
import { DEFAULT_LEVEL_ID, LEVELS } from '../data/levels';
import { readLevelProgress } from '../systems/progress';
import { Button } from '../ui/Button';
import { textStyle } from '../ui/textStyle';

const MENU_LAYOUT = Object.freeze({ titleY: 170, taglineY: 260, fruitRowY: 350, fruitSpacing: 110, playY: 470, recordY: 550, howToPlayY: 630 });
const PLAY_BUTTON = Object.freeze({ width: 320, height: 92, fontSize: 40 });
/** The middle of the menu stays open grass so the title and buttons are easy to read. */
const MENU_CLEAR_AREA = Object.freeze({ x: 250, y: 60, width: 780, height: 640 });
const FRUIT_BOB = Object.freeze({ distance: 10, durationMs: 900, staggerMs: 150 });

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.menu });
  }

  create(): void {
    const centerX = GAME.width / 2;
    const level = LEVELS[DEFAULT_LEVEL_ID];
    drawMeadow(this, SCENE_KEYS.menu);
    const clearArea = new Phaser.Geom.Rectangle(MENU_CLEAR_AREA.x, MENU_CLEAR_AREA.y, MENU_CLEAR_AREA.width, MENU_CLEAR_AREA.height);
    addSwayingGrass(this, [], SCENE_KEYS.menu, clearArea);
    scatterDecor(this, [], [], SCENE_KEYS.menu, clearArea);
    startDriftingLeaves(this);

    this.add.text(centerX, MENU_LAYOUT.titleY, TEXT.gameTitle, textStyle({ size: FONT.sizes.title, color: COLORS.textGold, hasOutline: true })).setOrigin(0.5);
    this.add.text(centerX, MENU_LAYOUT.taglineY, TEXT.menuTagline, textStyle({ size: FONT.sizes.body, hasOutline: true })).setOrigin(0.5);

    ALL_TOWER_TYPES.forEach((towerType, index) => {
      const offset = (index - (ALL_TOWER_TYPES.length - 1) / 2) * MENU_LAYOUT.fruitSpacing;
      const fruit = this.add.image(centerX + offset, MENU_LAYOUT.fruitRowY, TEXTURE_KEYS.tower(towerType));
      this.tweens.add({
        targets: fruit,
        y: MENU_LAYOUT.fruitRowY - FRUIT_BOB.distance,
        duration: FRUIT_BOB.durationMs,
        delay: index * FRUIT_BOB.staggerMs,
        yoyo: true,
        repeat: -1,
        ease: Phaser.Math.Easing.Sine.InOut,
      });
    });

    new Button(this, {
      x: centerX,
      y: MENU_LAYOUT.playY,
      width: PLAY_BUTTON.width,
      height: PLAY_BUTTON.height,
      fontSize: PLAY_BUTTON.fontSize,
      label: TEXT.play,
      onPress: () => this.scene.start(SCENE_KEYS.battle, { levelId: level.id }),
    });

    const levelProgress = readLevelProgress(level.id);
    const record = levelProgress ? TEXT.bestResult(levelProgress.bestWavesCleared, level.waves.length, levelProgress.hasWon) : TEXT.noRecordYet;
    this.add.text(centerX, MENU_LAYOUT.recordY, record, textStyle({ size: FONT.sizes.body, color: COLORS.textGold, hasOutline: true })).setOrigin(0.5);
    this.add.text(centerX, MENU_LAYOUT.howToPlayY, TEXT.menuHowToPlay, textStyle({ size: FONT.sizes.body, hasOutline: true })).setOrigin(0.5);
  }
}
