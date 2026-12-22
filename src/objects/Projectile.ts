import Phaser from 'phaser';
import { PROPS } from '../art/props';
import { DEPTHS, EFFECTS, TEXTURE_KEYS, type Point } from '../constants/game';
import type { ImpactEffect, TowerAttack, TowerDefinition } from '../data/towers';
import { dripJuice } from '../art/effects';
import type { Enemy } from './Enemy';

const MILLISECONDS_PER_SECOND = 1000;
const ARC_SHADOW = Object.freeze({ scale: 0.45, alpha: 0.8 });

/**
 * Flies toward its target; if the target dies first, it still lands where the target last was.
 * Lobbed shots (arcHeight above 0) travel along the ground with a shadow while the fruit arcs above it.
 */
export class Projectile {
  readonly attack: TowerAttack;
  readonly impact: ImpactEffect;
  readonly target: Enemy;
  private readonly definition: TowerDefinition;
  private readonly image: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image | null;
  private readonly groundPosition: Phaser.Math.Vector2;
  private readonly destination: Phaser.Math.Vector2;
  private distanceTraveled = 0;
  private trailClockMs = 0;

  constructor(scene: Phaser.Scene, towerDefinition: TowerDefinition, attack: TowerAttack, origin: Point, target: Enemy) {
    this.definition = towerDefinition;
    this.attack = attack;
    this.impact = towerDefinition.impact;
    this.target = target;
    this.groundPosition = new Phaser.Math.Vector2(origin.x, origin.y);
    this.destination = new Phaser.Math.Vector2(target.x, this.aimY());
    this.image = scene.add.image(origin.x, origin.y, TEXTURE_KEYS.projectile(towerDefinition.type)).setDepth(DEPTHS.projectiles);
    this.shadow = this.isLobbed
      ? scene.add.image(origin.x, origin.y, PROPS.shadow).setScale(ARC_SHADOW.scale).setAlpha(ARC_SHADOW.alpha).setDepth(DEPTHS.enemies - 1)
      : null;
  }

  get impactPoint(): Point {
    return { x: this.destination.x, y: this.destination.y };
  }

  private get isLobbed(): boolean {
    return this.definition.flight.arcHeight > 0;
  }

  /** Lobbed shots land on the ground under the bug; straight shots hit the bug's body. */
  private aimY(): number {
    return this.isLobbed ? this.target.y : this.target.bodyY;
  }

  /** Returns true once the projectile has landed. */
  advance(deltaMs: number): boolean {
    if (this.target.isTargetable) this.destination.set(this.target.x, this.aimY());
    const step = (this.attack.projectileSpeed * deltaMs) / MILLISECONDS_PER_SECOND;
    const distanceLeft = this.groundPosition.distance(this.destination);
    if (distanceLeft <= step) {
      this.groundPosition.copy(this.destination);
      this.placeImage(1);
      return true;
    }
    const heading = Phaser.Math.Angle.BetweenPoints(this.groundPosition, this.destination);
    this.groundPosition.x += Math.cos(heading) * step;
    this.groundPosition.y += Math.sin(heading) * step;
    this.distanceTraveled += step;
    this.placeImage(this.distanceTraveled / (this.distanceTraveled + distanceLeft - step));
    this.image.rotation += (EFFECTS.projectileSpinPerSecond * deltaMs) / MILLISECONDS_PER_SECOND;
    this.dropTrail(deltaMs);
    return false;
  }

  destroy(): void {
    this.image.destroy();
    this.shadow?.destroy();
  }

  /** `flightShare` runs 0 → 1 over the flight; the arc is highest in the middle. */
  private placeImage(flightShare: number): void {
    const lift = 4 * this.definition.flight.arcHeight * flightShare * (1 - flightShare);
    this.image.setPosition(this.groundPosition.x, this.groundPosition.y - lift);
    this.shadow?.setPosition(this.groundPosition.x, this.groundPosition.y);
  }

  private dropTrail(deltaMs: number): void {
    const trail = this.definition.flight.trail;
    if (!trail) return;
    this.trailClockMs += deltaMs;
    if (this.trailClockMs < trail.intervalMs) return;
    this.trailClockMs = 0;
    dripJuice(this.image.scene, { x: this.image.x, y: this.image.y }, trail.color);
  }
}
