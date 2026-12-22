import Phaser from 'phaser';
import { COLORS, EFFECTS, FONT, LAYOUT } from '../constants/game';
import { textStyle } from './textStyle';

export interface ButtonConfig {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly onPress: () => void;
  readonly fontSize?: number;
}

const DISABLED_LABEL_ALPHA = 0.6;
const EDGE_THICKNESS = 4;

export class Button extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly labelText: Phaser.GameObjects.Text;
  private readonly buttonWidth: number;
  private readonly buttonHeight: number;
  private isPressable = true;

  constructor(scene: Phaser.Scene, config: ButtonConfig) {
    super(scene, config.x, config.y);
    this.buttonWidth = config.width;
    this.buttonHeight = config.height;
    this.background = scene.add.graphics();
    this.labelText = scene.add
      .text(0, 0, config.label, textStyle({ size: config.fontSize ?? FONT.sizes.button, color: COLORS.textDark }))
      .setOrigin(0.5);
    const hitZone = scene.add.zone(0, 0, config.width, config.height).setInteractive({ useHandCursor: true });
    hitZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.press(config.onPress));
    this.add([this.background, this.labelText, hitZone]);
    this.redraw();
    scene.add.existing(this);
  }

  setLabel(label: string): this {
    this.labelText.setText(label);
    return this;
  }

  setPressable(isPressable: boolean): this {
    this.isPressable = isPressable;
    this.redraw();
    return this;
  }

  private press(onPress: () => void): void {
    if (!this.isPressable || !this.visible) return;
    this.scene.tweens.add({ targets: this, scale: EFFECTS.buttonPressScale, duration: EFFECTS.buttonPressMs, yoyo: true });
    onPress();
  }

  private redraw(): void {
    const left = -this.buttonWidth / 2;
    const top = -this.buttonHeight / 2;
    this.background.clear();
    this.background.fillStyle(this.isPressable ? COLORS.button : COLORS.buttonDisabled);
    this.background.fillRoundedRect(left, top, this.buttonWidth, this.buttonHeight, LAYOUT.cornerRadius);
    this.background.lineStyle(EDGE_THICKNESS, COLORS.buttonEdge);
    this.background.strokeRoundedRect(left, top, this.buttonWidth, this.buttonHeight, LAYOUT.cornerRadius);
    this.labelText.setAlpha(this.isPressable ? 1 : DISABLED_LABEL_ALPHA);
  }
}
