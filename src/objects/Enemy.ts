import Phaser from 'phaser';
import { PROPS } from '../art/props';
import { frameCountOf } from '../art/shapes';
import { COLORS, DEPTHS, EFFECTS, LAYOUT, TEXTURE_KEYS } from '../constants/game';
import type { EnemyDefinition } from '../data/enemies';
import type { SlowEffect } from '../data/towers';

const MILLISECONDS_PER_SECOND = 1000;
const FULL_SPEED = 1;
const SHADOW = Object.freeze({ widthPerRadius: 0.06, groundOffsetPerRadius: 0.45, flyerShrink: 0.7 });
const HOVER_BOB = Object.freeze({ distance: 4, cyclesPerSecond: 2.2 });
const WADDLE_CYCLES_PER_SECOND = 3;
const FULL_TURN = Math.PI * 2;

/** Something that can stand in a bug's way and take its blows: a fruit fighter. */
export interface Blocker {
  readonly x: number;
  isInMeleeWith(enemy: Enemy): boolean;
  takeHit(damage: number): void;
}

export class Enemy extends Phaser.GameObjects.Container {
  readonly definition: EnemyDefinition;
  readonly maxHealth: number;
  health: number;
  /** The fighter holding this bug in place, if any. Flies can't be blocked. */
  blocker: Blocker | null = null;
  private distanceTraveled = 0;
  private slowMultiplier = FULL_SPEED;
  private slowEndsAtMs = 0;
  private flashRemainingMs = 0;
  private meleeCooldownMs = 0;
  private motionClockMs = 0;
  private heading = 0;
  private readonly frameCount: number;
  private readonly route: Phaser.Curves.Path;
  private readonly routeLength: number;
  private readonly bugImage: Phaser.GameObjects.Image;
  private readonly healthBar: Phaser.GameObjects.Graphics;
  private readonly routePosition = new Phaser.Math.Vector2();

  constructor(scene: Phaser.Scene, definition: EnemyDefinition, route: Phaser.Curves.Path, healthMultiplier: number) {
    const start = route.getStartPoint();
    super(scene, start.x, start.y);
    this.definition = definition;
    this.maxHealth = Math.round(definition.health * healthMultiplier);
    this.health = this.maxHealth;
    this.route = route;
    this.routeLength = route.getLength();
    this.frameCount = frameCountOf(definition.appearance);
    const radius = definition.appearance.radius;
    const isFlyer = definition.motion.hoverHeight > 0;
    const shadow = scene.add
      .image(0, radius * SHADOW.groundOffsetPerRadius, PROPS.shadow)
      .setScale((radius * SHADOW.widthPerRadius) * (isFlyer ? SHADOW.flyerShrink : 1));
    this.bugImage = scene.add.image(0, -definition.motion.hoverHeight, TEXTURE_KEYS.enemy(definition.type, 0));
    this.healthBar = scene.add.graphics();
    this.add([shadow, this.bugImage, this.healthBar]);
    this.setDepth(DEPTHS.enemies);
    scene.add.existing(this);
  }

  /** 0 at the spawn, 1 at the basket. Towers aim at whichever bug is furthest along. */
  get progress(): number {
    return this.distanceTraveled / this.routeLength;
  }

  get isAlive(): boolean {
    return this.health > 0;
  }

  get hasReachedBasket(): boolean {
    return this.distanceTraveled >= this.routeLength;
  }

  get isTargetable(): boolean {
    return this.isAlive && !this.hasReachedBasket;
  }

  get canBeBlocked(): boolean {
    return this.definition.melee !== null && this.isTargetable;
  }

  /** Where shots should aim: the bug's body, which floats above the ground for flyers. */
  get bodyY(): number {
    return this.y + this.bugImage.y;
  }

  advance(deltaMs: number, battleClockMs: number): void {
    const isSlowed = battleClockMs < this.slowEndsAtMs;
    this.flashRemainingMs = Math.max(0, this.flashRemainingMs - deltaMs);
    const blocker = this.blocker;
    if (blocker && blocker.isInMeleeWith(this)) return this.fightBack(deltaMs, blocker, isSlowed);
    const speedMultiplier = isSlowed ? this.slowMultiplier : FULL_SPEED;
    const speed = this.definition.speed * speedMultiplier;
    this.distanceTraveled = Math.min(this.routeLength, this.distanceTraveled + (speed * deltaMs) / MILLISECONDS_PER_SECOND);
    this.route.getPoint(this.progress, this.routePosition);
    const hasMoved = this.routePosition.x !== this.x || this.routePosition.y !== this.y;
    if (hasMoved) this.heading = Phaser.Math.Angle.Between(this.x, this.y, this.routePosition.x, this.routePosition.y);
    this.setPosition(this.routePosition.x, this.routePosition.y);
    this.setDepth(DEPTHS.enemies + this.y * 0.001);
    this.animate(deltaMs * speedMultiplier);
    this.applyTint(isSlowed, this.flashRemainingMs > 0);
  }

  takeDamage(amount: number): void {
    this.health = Math.max(0, this.health - amount);
    this.flashRemainingMs = EFFECTS.hitFlashMs;
    this.drawHealthBar();
  }

  /** Held in place by a fighter: stand still, face it and hit it whenever the bug's attack is ready. */
  private fightBack(deltaMs: number, blocker: Blocker, isSlowed: boolean): void {
    const melee = this.definition.melee;
    this.heading = blocker.x < this.x ? Math.PI : 0;
    this.animate(0);
    this.applyTint(isSlowed, this.flashRemainingMs > 0);
    if (!melee) return;
    this.meleeCooldownMs -= deltaMs;
    if (this.meleeCooldownMs > 0) return;
    this.meleeCooldownMs = melee.cooldownMs;
    blocker.takeHit(melee.damage);
  }

  /** The strongest slow wins while slows overlap; a new hit always extends how long it lasts. */
  applySlow(effect: SlowEffect, battleClockMs: number): void {
    const isAlreadySlowed = battleClockMs < this.slowEndsAtMs;
    this.slowMultiplier = isAlreadySlowed ? Math.min(this.slowMultiplier, effect.speedMultiplier) : effect.speedMultiplier;
    this.slowEndsAtMs = Math.max(this.slowEndsAtMs, battleClockMs + effect.durationMs);
  }

  /** Walk frames, waddle and hover all run on the bug's own clock, so slowed bugs also walk slower. */
  private animate(motionDeltaMs: number): void {
    const motion = this.definition.motion;
    this.motionClockMs += motionDeltaMs;
    const seconds = this.motionClockMs / MILLISECONDS_PER_SECOND;
    const frameIndex = Math.floor(seconds * motion.framesPerSecond) % this.frameCount;
    const waddle = Math.sin(seconds * WADDLE_CYCLES_PER_SECOND * FULL_TURN) * motion.waddleRadians;
    this.bugImage.setTexture(TEXTURE_KEYS.enemy(this.definition.type, frameIndex));
    this.bugImage.setRotation(this.heading + waddle);
    if (motion.hoverHeight > 0) this.bugImage.setY(-motion.hoverHeight - Math.sin(seconds * HOVER_BOB.cyclesPerSecond * FULL_TURN) * HOVER_BOB.distance);
  }

  private applyTint(isSlowed: boolean, isFlashing: boolean): void {
    if (isFlashing) {
      this.bugImage.setTint(COLORS.hitFlash).setTintMode(Phaser.TintModes.FILL);
      return;
    }
    this.bugImage.setTintMode(Phaser.TintModes.MULTIPLY);
    if (isSlowed) this.bugImage.setTint(COLORS.slowedTint);
    else this.bugImage.clearTint();
  }

  private drawHealthBar(): void {
    const top = this.bugImage.y - this.definition.appearance.radius - LAYOUT.healthBarGapAboveBug - LAYOUT.healthBarHeight;
    const left = -LAYOUT.healthBarWidth / 2;
    const healthShare = this.health / this.maxHealth;
    this.healthBar.clear();
    this.healthBar.fillStyle(COLORS.outline);
    this.healthBar.fillRect(left - 1, top - 1, LAYOUT.healthBarWidth + 2, LAYOUT.healthBarHeight + 2);
    this.healthBar.fillStyle(COLORS.healthBarBack);
    this.healthBar.fillRect(left, top, LAYOUT.healthBarWidth, LAYOUT.healthBarHeight);
    this.healthBar.fillStyle(COLORS.healthBarFill);
    this.healthBar.fillRect(left, top, LAYOUT.healthBarWidth * healthShare, LAYOUT.healthBarHeight);
  }
}
