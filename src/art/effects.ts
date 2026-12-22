import Phaser from 'phaser';
import { COLORS, DEPTHS, EFFECTS, type Point } from '../constants/game';
import type { ImpactEffect } from '../data/towers';
import { textStyle } from '../ui/textStyle';
import { PROPS } from './props';

const DRIP = Object.freeze({ fallDistance: 14, lifespanMs: 260, scale: 0.7 });
const JUICE = Object.freeze({ speedMin: 60, speedMax: 190, gravityY: 320, scaleStart: 0.9 });
const STAIN = Object.freeze({ widthPerScale: 46, heightPerScale: 26, blobCount: 4 });
const PUFF = Object.freeze({ speedMin: 30, speedMax: 110, scaleStart: 0.9, alphaStart: 0.85 });
const COIN = Object.freeze({ riseDistance: 26, riseMs: 160, scaleAtEnd: 0.6 });
const REWARD_TEXT = Object.freeze({ riseDistance: 34, size: 22 });

/** Runs a burst of particles once, then cleans the emitter up. */
function burst(scene: Phaser.Scene, point: Point, count: number, lifespanMs: number, config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig): void {
  const emitter = scene.add.particles(point.x, point.y, config.texture as string, { ...config, lifespan: lifespanMs, emitting: false }).setDepth(DEPTHS.effects);
  emitter.explode(count);
  scene.time.delayedCall(lifespanMs + 50, () => emitter.destroy());
}

/** One drop of juice that falls off a flying shot. */
export function dripJuice(scene: Phaser.Scene, point: Point, color: number): void {
  const drop = scene.add.image(point.x, point.y, PROPS.droplet).setTint(color).setScale(DRIP.scale).setDepth(DEPTHS.projectiles - 1);
  scene.tweens.add({ targets: drop, y: point.y + DRIP.fallDistance, alpha: 0, scale: 0.2, duration: DRIP.lifespanMs, onComplete: () => drop.destroy() });
}

/** Juice sprays out where a shot lands, may leave a stain on the ground, and may shake the screen. */
export function splashJuice(scene: Phaser.Scene, point: Point, impact: ImpactEffect): void {
  burst(scene, point, EFFECTS.juiceDropletCount, EFFECTS.juiceLifespanMs, {
    texture: PROPS.droplet,
    speed: { min: JUICE.speedMin, max: JUICE.speedMax },
    angle: { min: 180, max: 360 },
    gravityY: JUICE.gravityY,
    scale: { start: JUICE.scaleStart, end: 0.2 },
    tint: impact.juiceColor,
  });
  if (impact.stainScale > 0) leaveStain(scene, point, impact.juiceColor, impact.stainScale);
  if (impact.shakeIntensity > 0) scene.cameras.main.shake(EFFECTS.screenShakeMs, impact.shakeIntensity);
}

function leaveStain(scene: Phaser.Scene, point: Point, color: number, scale: number): void {
  const stain = scene.add.graphics({ x: point.x, y: point.y }).setDepth(DEPTHS.stains).setAlpha(EFFECTS.stainAlpha);
  stain.fillStyle(color);
  stain.fillEllipse(0, 0, STAIN.widthPerScale * scale, STAIN.heightPerScale * scale);
  Array.from({ length: STAIN.blobCount }).forEach((_, index) => {
    const angle = (index / STAIN.blobCount) * Math.PI * 2 + Phaser.Math.FloatBetween(0, 1);
    const distance = STAIN.widthPerScale * scale * 0.5;
    stain.fillCircle(Math.cos(angle) * distance, Math.sin(angle) * distance * 0.55, 4 * scale);
  });
  scene.tweens.add({ targets: stain, alpha: 0, duration: EFFECTS.stainFadeMs, delay: EFFECTS.stainFadeMs / 2, onComplete: () => stain.destroy() });
}

/** A little puff of dust where a bug was squashed. */
export function puffOfDust(scene: Phaser.Scene, point: Point): void {
  burst(scene, point, EFFECTS.puffCount, EFFECTS.puffLifespanMs, {
    texture: PROPS.puff,
    speed: { min: PUFF.speedMin, max: PUFF.speedMax },
    scale: { start: PUFF.scaleStart, end: 0.1 },
    alpha: { start: PUFF.alphaStart, end: 0 },
    tint: COLORS.dust,
  });
}

/** A coin pops up from the squashed bug with "+reward", then flies to the gold counter. */
export function flyCoinToGold(scene: Phaser.Scene, from: Point, to: Point, reward: number, onArrive: () => void): void {
  const coin = scene.add.image(from.x, from.y, PROPS.coin).setDepth(DEPTHS.hud + 1);
  const label = scene.add
    .text(from.x, from.y - 10, `+${reward}`, textStyle({ size: REWARD_TEXT.size, color: COLORS.textGold, hasOutline: true }))
    .setOrigin(0.5)
    .setDepth(DEPTHS.effects);
  scene.tweens.add({
    targets: label,
    y: from.y - 10 - REWARD_TEXT.riseDistance,
    alpha: 0,
    duration: EFFECTS.rewardTextRiseMs,
    ease: Phaser.Math.Easing.Quadratic.Out,
    onComplete: () => label.destroy(),
  });
  scene.tweens.chain({
    targets: coin,
    tweens: [
      { y: from.y - COIN.riseDistance, duration: COIN.riseMs, ease: Phaser.Math.Easing.Quadratic.Out },
      { x: to.x, y: to.y, scale: COIN.scaleAtEnd, duration: EFFECTS.coinFlyMs, ease: Phaser.Math.Easing.Cubic.In },
    ],
    onComplete: () => {
      coin.destroy();
      onArrive();
    },
  });
}
