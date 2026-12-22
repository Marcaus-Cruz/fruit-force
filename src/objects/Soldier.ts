import Phaser from 'phaser';
import { PROPS } from '../art/props';
import { COLORS, DEPTHS, EFFECTS, LAYOUT, TEXTURE_KEYS, type Point } from '../constants/game';
import type { SoldierDefinition } from '../data/soldiers';
import type { Blocker, Enemy } from './Enemy';

const MILLISECONDS_PER_SECOND = 1000;
const MELEE_RANGE = 30;
const ARRIVE_DISTANCE = 2;
const WALK_BOB = Object.freeze({ height: 3, stepsPerUnit: 0.12 });
const SHADOW = Object.freeze({ scale: 0.75, offsetY: 14 });
const SWING = Object.freeze({ angle: 0.5, durationMs: 90 });
const FALL = Object.freeze({ hopHeight: 16, hopMs: 180, lieMs: 1400, fadeMs: 400 });
const HEALTH_BAR_WIDTH = 30;

const SOLDIER_STATES = Object.freeze({
  onDuty: 'on-duty',
  fallen: 'fallen',
});
type SoldierState = (typeof SOLDIER_STATES)[keyof typeof SOLDIER_STATES];

/**
 * A fruit fighter. It waits at its post, runs at bugs that come near, blocks one, and trades blows with it.
 * When it falls it unpeels with knocked-out eyes, and a fresh one walks out of the factory after a while.
 */
export class Soldier implements Blocker {
  readonly definition: SoldierDefinition;
  private readonly scene: Phaser.Scene;
  private readonly home: Point;
  private post: Point;
  private readonly container: Phaser.GameObjects.Container;
  private readonly image: Phaser.GameObjects.Image;
  private readonly healthBar: Phaser.GameObjects.Graphics;
  private state: SoldierState = SOLDIER_STATES.onDuty;
  private health: number;
  private target: Enemy | null = null;
  private attackCooldownMs = 0;
  private respawnRemainingMs = 0;
  private flashRemainingMs = 0;
  private distanceWalked = 0;

  constructor(scene: Phaser.Scene, definition: SoldierDefinition, home: Point, post: Point) {
    this.scene = scene;
    this.definition = definition;
    this.home = home;
    this.post = post;
    this.health = definition.health;
    const shadow = scene.add.image(0, SHADOW.offsetY, PROPS.shadow).setScale(SHADOW.scale);
    this.image = scene.add.image(0, 0, TEXTURE_KEYS.soldier(definition.type));
    this.healthBar = scene.add.graphics();
    this.container = scene.add.container(home.x, home.y, [shadow, this.image, this.healthBar]);
    this.updateDepth();
  }

  get x(): number {
    return this.container.x;
  }

  get y(): number {
    return this.container.y;
  }

  get isOnDuty(): boolean {
    return this.state === SOLDIER_STATES.onDuty;
  }

  get currentTarget(): Enemy | null {
    return this.target;
  }

  isInMeleeWith(enemy: Enemy): boolean {
    return this.isOnDuty && this.target === enemy && this.distanceTo(enemy) <= MELEE_RANGE;
  }

  /** `pickTarget` is asked only when this fighter is free, so the garrison decides who fights whom. */
  update(deltaMs: number, pickTarget: (soldier: Soldier) => Enemy | null): void {
    this.flashRemainingMs = Math.max(0, this.flashRemainingMs - deltaMs);
    this.applyTint();
    if (this.state === SOLDIER_STATES.fallen) return this.waitToRespawn(deltaMs);
    if (this.target && !this.target.isTargetable) this.releaseTarget();
    if (!this.target) this.engage(pickTarget(this));
    if (this.target) return this.fight(deltaMs, this.target);
    this.walkToward(this.post, deltaMs, 0);
  }

  /** Sends this fighter to a new spot. It lets go of whatever bug it was holding and walks there. */
  reassignPost(post: Point): void {
    this.releaseTarget();
    this.post = post;
  }

  takeHit(damage: number): void {
    if (!this.isOnDuty) return;
    this.health = Math.max(0, this.health - damage);
    this.flashRemainingMs = EFFECTS.hitFlashMs;
    this.drawHealthBar();
    if (this.health <= 0) this.fall();
  }

  destroy(): void {
    this.releaseTarget();
    this.container.destroy();
  }

  private engage(enemy: Enemy | null): void {
    if (!enemy) return;
    this.target = enemy;
    if (!enemy.blocker) enemy.blocker = this;
  }

  private releaseTarget(): void {
    if (this.target?.blocker === this) this.target.blocker = null;
    this.target = null;
  }

  private fight(deltaMs: number, enemy: Enemy): void {
    const isFarFromPost = Phaser.Math.Distance.Between(this.post.x, this.post.y, enemy.x, enemy.y) > this.definition.engageRadius * 1.5;
    if (isFarFromPost) return this.releaseTarget();
    this.faceToward(enemy.x);
    if (this.distanceTo(enemy) > MELEE_RANGE) return this.walkToward(enemy, deltaMs, MELEE_RANGE - 4);
    this.attackCooldownMs = Math.max(0, this.attackCooldownMs - deltaMs);
    if (this.attackCooldownMs > 0) return;
    this.attackCooldownMs = this.definition.attackCooldownMs;
    this.swing();
    enemy.takeDamage(this.definition.damage);
  }

  private walkToward(destination: Point, deltaMs: number, stopShortBy: number): void {
    const distance = Phaser.Math.Distance.Between(this.x, this.y, destination.x, destination.y) - stopShortBy;
    if (distance <= ARRIVE_DISTANCE) {
      this.image.setY(0);
      return;
    }
    const step = Math.min(distance, (this.definition.speed * deltaMs) / MILLISECONDS_PER_SECOND);
    const heading = Phaser.Math.Angle.Between(this.x, this.y, destination.x, destination.y);
    this.container.x += Math.cos(heading) * step;
    this.container.y += Math.sin(heading) * step;
    this.distanceWalked += step;
    this.image.setY(-Math.abs(Math.sin(this.distanceWalked * WALK_BOB.stepsPerUnit)) * WALK_BOB.height);
    this.faceToward(destination.x);
    this.updateDepth();
  }

  private faceToward(targetX: number): void {
    if (Math.abs(targetX - this.x) < 1) return;
    this.image.setFlipX(targetX < this.x);
  }

  private swing(): void {
    const direction = this.image.flipX ? -1 : 1;
    this.scene.tweens.add({ targets: this.image, rotation: SWING.angle * direction, duration: SWING.durationMs, yoyo: true });
  }

  /** It unpeels with XX eyes, hops, lies there a moment and fades; a new one is on its way. */
  private fall(): void {
    this.releaseTarget();
    this.state = SOLDIER_STATES.fallen;
    this.respawnRemainingMs = this.definition.respawnMs;
    this.healthBar.clear();
    this.image.setTexture(TEXTURE_KEYS.soldierFallen(this.definition.type)).setRotation(0).setFlipX(false);
    this.scene.tweens.chain({
      targets: this.image,
      tweens: [
        { y: -FALL.hopHeight, duration: FALL.hopMs / 2, ease: Phaser.Math.Easing.Quadratic.Out },
        { y: 0, duration: FALL.hopMs / 2, ease: Phaser.Math.Easing.Quadratic.In },
        { alpha: 0, delay: FALL.lieMs, duration: FALL.fadeMs },
      ],
    });
    this.scene.tweens.add({ targets: this.container.list[0], alpha: 0, delay: FALL.lieMs, duration: FALL.fadeMs });
  }

  private waitToRespawn(deltaMs: number): void {
    this.respawnRemainingMs -= deltaMs;
    if (this.respawnRemainingMs > 0) return;
    this.state = SOLDIER_STATES.onDuty;
    this.health = this.definition.health;
    this.attackCooldownMs = 0;
    this.container.setPosition(this.home.x, this.home.y);
    (this.container.list[0] as Phaser.GameObjects.Image).setAlpha(1);
    this.image.setTexture(TEXTURE_KEYS.soldier(this.definition.type)).setAlpha(1).setY(0);
    this.updateDepth();
  }

  private distanceTo(point: Point): number {
    return Phaser.Math.Distance.Between(this.x, this.y, point.x, point.y);
  }

  private applyTint(): void {
    if (this.flashRemainingMs > 0) {
      this.image.setTint(COLORS.hitFlash).setTintMode(Phaser.TintModes.FILL);
      return;
    }
    this.image.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
  }

  private drawHealthBar(): void {
    const top = -this.definition.appearance.radius - LAYOUT.healthBarGapAboveBug - LAYOUT.healthBarHeight;
    const left = -HEALTH_BAR_WIDTH / 2;
    this.healthBar.clear();
    if (this.health >= this.definition.health) return;
    this.healthBar.fillStyle(COLORS.outline);
    this.healthBar.fillRect(left - 1, top - 1, HEALTH_BAR_WIDTH + 2, LAYOUT.healthBarHeight + 2);
    this.healthBar.fillStyle(COLORS.healthBarBack);
    this.healthBar.fillRect(left, top, HEALTH_BAR_WIDTH, LAYOUT.healthBarHeight);
    this.healthBar.fillStyle(COLORS.healthBarFill);
    this.healthBar.fillRect(left, top, (HEALTH_BAR_WIDTH * this.health) / this.definition.health, LAYOUT.healthBarHeight);
  }

  private updateDepth(): void {
    this.container.setDepth(DEPTHS.enemies + this.y * 0.001);
  }
}
