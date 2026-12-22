import Phaser from 'phaser';
import { COLORS, DEPTHS, EFFECTS, FONT, GAME, LAYOUT, type Point } from '../constants/game';
import { TEXT } from '../constants/text';
import { Button } from './Button';
import { textStyle } from './textStyle';

export interface HudHandlers {
  readonly onStartWave: () => void;
  readonly onToggleSpeed: () => void;
  readonly onTogglePause: () => void;
  readonly onPlayAgain: () => void;
  readonly onBackToMenu: () => void;
}

export interface HudStats {
  readonly lives: number;
  readonly gold: number;
  readonly waveNumber: number;
  readonly totalWaves: number;
}

export interface BattleResult {
  readonly hasWon: boolean;
  readonly wavesCleared: number;
  readonly totalWaves: number;
}

const HUD_BUTTON_WIDTHS = Object.freeze({ startWave: 280, speed: 96, pause: 150 });
const STAT_POSITIONS_X = Object.freeze({ lives: 24, gold: 150, wave: 360 });
const HUD_BAR_EDGE_HEIGHT = 5;
const GOLD_PULSE = Object.freeze({ scale: 1.18, durationMs: 90 });
const WAVE_BANNER = Object.freeze({ y: 200, size: 76, enterMs: 320, exitMs: 280, offscreenMargin: 300 });

const RESULT_PANEL = Object.freeze({
  width: 640,
  height: 360,
  shadeAlpha: 0.55,
  buttonWidth: 220,
  buttonGap: 32,
  edgeThickness: 6,
  titleOffsetY: -100,
  summaryOffsetY: -20,
  buttonsOffsetY: 90,
});

export class Hud {
  private readonly scene: Phaser.Scene;
  private readonly handlers: HudHandlers;
  private readonly livesText: Phaser.GameObjects.Text;
  private readonly goldText: Phaser.GameObjects.Text;
  private readonly waveText: Phaser.GameObjects.Text;
  private readonly startWaveButton: Button;
  private readonly speedButton: Button;
  private readonly pauseButton: Button;

  constructor(scene: Phaser.Scene, handlers: HudHandlers) {
    this.scene = scene;
    this.handlers = handlers;
    scene.add.rectangle(0, 0, GAME.width, LAYOUT.hudBarHeight, COLORS.hudBar).setOrigin(0).setDepth(DEPTHS.hud);
    scene.add.rectangle(0, LAYOUT.hudBarHeight, GAME.width, HUD_BAR_EDGE_HEIGHT, COLORS.hudBarEdge).setOrigin(0).setDepth(DEPTHS.hud);

    const statY = LAYOUT.hudBarHeight / 2;
    const statText = (x: number, color: string) =>
      scene.add.text(x, statY, '', textStyle({ size: FONT.sizes.hud, color, align: 'left' })).setOrigin(0, 0.5).setDepth(DEPTHS.hud);
    this.livesText = statText(STAT_POSITIONS_X.lives, COLORS.textLives);
    this.goldText = statText(STAT_POSITIONS_X.gold, COLORS.textGold);
    this.waveText = statText(STAT_POSITIONS_X.wave, COLORS.textLight);

    const pauseCenterX = GAME.width - LAYOUT.screenMargin - HUD_BUTTON_WIDTHS.pause / 2;
    const speedCenterX = pauseCenterX - HUD_BUTTON_WIDTHS.pause / 2 - LAYOUT.hudButtonGap - HUD_BUTTON_WIDTHS.speed / 2;
    const startWaveCenterX = speedCenterX - HUD_BUTTON_WIDTHS.speed / 2 - LAYOUT.hudButtonGap - HUD_BUTTON_WIDTHS.startWave / 2;
    const hudButton = (x: number, width: number, label: string, onPress: () => void) =>
      new Button(scene, { x, y: statY, width, height: LAYOUT.hudButtonHeight, label, onPress }).setDepth(DEPTHS.hud);
    this.pauseButton = hudButton(pauseCenterX, HUD_BUTTON_WIDTHS.pause, TEXT.pause, handlers.onTogglePause);
    this.speedButton = hudButton(speedCenterX, HUD_BUTTON_WIDTHS.speed, '', handlers.onToggleSpeed);
    this.startWaveButton = hudButton(startWaveCenterX, HUD_BUTTON_WIDTHS.startWave, '', handlers.onStartWave);
  }

  setStats(stats: HudStats): void {
    this.livesText.setText(TEXT.hudLives(stats.lives));
    this.goldText.setText(TEXT.hudGold(stats.gold));
    this.waveText.setText(TEXT.hudWave(stats.waveNumber, stats.totalWaves));
  }

  /** Where coins fly to when a bug is squashed. */
  get goldAnchor(): Point {
    return { x: this.goldText.x + this.goldText.width / 2, y: this.goldText.y };
  }

  pulseGold(): void {
    this.scene.tweens.add({ targets: this.goldText, scale: GOLD_PULSE.scale, duration: GOLD_PULSE.durationMs, yoyo: true });
  }

  /** "Wave 3!" sweeps in from the left, holds a moment, and leaves to the right. */
  showWaveBanner(waveNumber: number): void {
    const banner = this.scene.add
      .text(-WAVE_BANNER.offscreenMargin, WAVE_BANNER.y, TEXT.waveBanner(waveNumber), textStyle({ size: WAVE_BANNER.size, color: COLORS.textGold, hasOutline: true }))
      .setOrigin(0.5)
      .setDepth(DEPTHS.actionMenu - 1);
    const holdMs = Math.max(0, EFFECTS.waveBannerMs - WAVE_BANNER.enterMs - WAVE_BANNER.exitMs);
    this.scene.tweens.chain({
      targets: banner,
      tweens: [
        { x: GAME.width / 2, duration: WAVE_BANNER.enterMs, ease: Phaser.Math.Easing.Back.Out },
        { x: GAME.width + WAVE_BANNER.offscreenMargin, delay: holdMs, duration: WAVE_BANNER.exitMs, ease: Phaser.Math.Easing.Cubic.In },
      ],
      onComplete: () => banner.destroy(),
    });
  }

  showWaveReady(nextWaveNumber: number): void {
    this.startWaveButton.setLabel(TEXT.startWave(nextWaveNumber)).setPressable(true);
  }

  showWaveInProgress(): void {
    this.startWaveButton.setLabel(TEXT.waveInProgress).setPressable(false);
  }

  setSpeed(multiplier: number): void {
    this.speedButton.setLabel(TEXT.speed(multiplier));
  }

  setPaused(isPaused: boolean): void {
    this.pauseButton.setLabel(isPaused ? TEXT.resume : TEXT.pause);
  }

  showResult(result: BattleResult): void {
    const centerX = GAME.width / 2;
    const centerY = GAME.height / 2;
    const shade = this.scene.add
      .rectangle(0, 0, GAME.width, GAME.height, COLORS.overlayShade, RESULT_PANEL.shadeAlpha)
      .setOrigin(0)
      .setInteractive();
    const panel = this.scene.add.graphics();
    panel.fillStyle(COLORS.panel);
    panel.fillRoundedRect(centerX - RESULT_PANEL.width / 2, centerY - RESULT_PANEL.height / 2, RESULT_PANEL.width, RESULT_PANEL.height, LAYOUT.cornerRadius);
    panel.lineStyle(RESULT_PANEL.edgeThickness, COLORS.panelEdge);
    panel.strokeRoundedRect(centerX - RESULT_PANEL.width / 2, centerY - RESULT_PANEL.height / 2, RESULT_PANEL.width, RESULT_PANEL.height, LAYOUT.cornerRadius);
    const title = this.scene.add
      .text(centerX, centerY + RESULT_PANEL.titleOffsetY, result.hasWon ? TEXT.victoryTitle : TEXT.defeatTitle, textStyle({ size: FONT.sizes.heading, color: COLORS.textDark }))
      .setOrigin(0.5);
    const summary = this.scene.add
      .text(centerX, centerY + RESULT_PANEL.summaryOffsetY, TEXT.resultSummary(result.wavesCleared, result.totalWaves), textStyle({ size: FONT.sizes.body, color: COLORS.textDark }))
      .setOrigin(0.5);
    const buttonOffsetX = (RESULT_PANEL.buttonWidth + RESULT_PANEL.buttonGap) / 2;
    const resultButton = (offsetX: number, label: string, onPress: () => void) =>
      new Button(this.scene, { x: centerX + offsetX, y: centerY + RESULT_PANEL.buttonsOffsetY, width: RESULT_PANEL.buttonWidth, height: LAYOUT.hudButtonHeight, label, onPress });
    const playAgainButton = resultButton(-buttonOffsetX, TEXT.playAgain, this.handlers.onPlayAgain);
    const menuButton = resultButton(buttonOffsetX, TEXT.backToMenu, this.handlers.onBackToMenu);
    [shade, panel, title, summary, playAgainButton, menuButton].forEach((gameObject) => gameObject.setDepth(DEPTHS.resultOverlay));
  }
}
