import Phaser from 'phaser';
import { PROPS } from '../art/props';
import { depthForY } from '../art/scenery';
import { DEPTHS, ECONOMY, EFFECTS, LAYOUT, TEXTURE_KEYS, type Point } from '../constants/game';
import type { TowerAttack, TowerDefinition } from '../data/towers';
import { nearestPointOnRoute } from '../systems/route';
import type { Enemy } from './Enemy';
import { Garrison } from './Garrison';

export type FireHandler = (tower: Tower, attack: TowerAttack, target: Enemy) => void;

export interface RangeCircle {
  readonly center: Point;
  readonly radius: number;
}

const BUILD_POP = Object.freeze({ startScale: 0.2, durationMs: 260 });
/** How far from the road a tap may land and still count as a tap on the road. */
const ROAD_TAP_TOLERANCE = 44;

/**
 * A fruit sitting on a tree stump. It bobs while idle, leans toward its target and squashes when it fires.
 * A factory shoots nothing; it keeps a garrison of fighters on the nearest stretch of road instead.
 */
export class Tower {
  readonly definition: TowerDefinition;
  readonly spot: Point;
  private readonly container: Phaser.GameObjects.Container;
  private readonly fruit: Phaser.GameObjects.Image;
  private readonly garrison: Garrison | null;
  private readonly route: Phaser.Curves.Path;
  private cooldownRemainingMs = 0;

  constructor(scene: Phaser.Scene, definition: TowerDefinition, spot: Point, route: Phaser.Curves.Path) {
    this.definition = definition;
    this.spot = spot;
    this.route = route;
    const stump = scene.add.image(0, LAYOUT.stumpOffsetY, PROPS.towerStump);
    this.fruit = scene.add.image(0, -LAYOUT.towerLiftAboveSpot, TEXTURE_KEYS.tower(definition.type));
    this.container = scene.add.container(spot.x, spot.y, [stump, this.fruit]).setDepth(depthForY(DEPTHS.towers, spot.y));
    this.container.setScale(BUILD_POP.startScale);
    scene.tweens.add({ targets: this.container, scale: 1, duration: BUILD_POP.durationMs, ease: Phaser.Math.Easing.Back.Out });
    scene.tweens.add({
      targets: this.fruit,
      y: -LAYOUT.towerLiftAboveSpot - EFFECTS.towerIdleBob,
      duration: EFFECTS.towerIdleMs,
      delay: Phaser.Math.Between(0, EFFECTS.towerIdleMs),
      yoyo: true,
      repeat: -1,
      ease: Phaser.Math.Easing.Sine.InOut,
    });
    this.garrison = definition.garrison ? new Garrison(scene, definition.garrison, spot, nearestPointOnRoute(route, spot)) : null;
  }

  /** What to outline when the tower is selected: its shooting range, or where its fighters patrol. */
  get rangeCircle(): RangeCircle {
    if (this.garrison) return { center: this.garrison.rallyPoint, radius: this.garrison.reach };
    return { center: this.spot, radius: this.definition.attack?.range ?? 0 };
  }

  /** Where the player may send this tower's fighters, or null when it has none. */
  get rallyArea(): RangeCircle | null {
    if (!this.definition.garrison) return null;
    return { center: this.spot, radius: this.definition.garrison.rallyRange };
  }

  /**
   * Sends the fighters to the road where the player tapped. The point snaps onto the road.
   * Returns where they will stand, or null when the tap was off the road or out of reach.
   */
  moveRallyPoint(tapped: Point): Point | null {
    const area = this.rallyArea;
    if (!this.garrison || !area) return null;
    const onRoad = nearestPointOnRoute(this.route, tapped);
    const isNearRoad = Phaser.Math.Distance.Between(tapped.x, tapped.y, onRoad.x, onRoad.y) <= ROAD_TAP_TOLERANCE;
    const isInReach = Phaser.Math.Distance.Between(area.center.x, area.center.y, onRoad.x, onRoad.y) <= area.radius;
    if (!isNearRoad || !isInReach) return null;
    this.garrison.moveRallyPoint(onRoad);
    return onRoad;
  }

  get sellValue(): number {
    return Math.floor(this.definition.cost * ECONOMY.sellRefundRatio);
  }

  /** Where shots leave from: the fruit, not the stump. */
  get firePoint(): Point {
    return { x: this.spot.x, y: this.spot.y + this.fruit.y };
  }

  update(deltaMs: number, enemies: readonly Enemy[], fire: FireHandler): void {
    this.garrison?.update(deltaMs, enemies);
    const attack = this.definition.attack;
    if (!attack) return;
    this.cooldownRemainingMs = Math.max(0, this.cooldownRemainingMs - deltaMs);
    if (this.cooldownRemainingMs > 0) return;
    const target = this.pickTarget(enemies, attack.range);
    if (!target) return;
    this.cooldownRemainingMs = attack.cooldownMs;
    this.faceToward(target);
    this.playSquash();
    fire(this, attack, target);
  }

  destroy(): void {
    this.garrison?.destroy();
    this.container.destroy();
  }

  /** The bug in range that is closest to the basket, or null when none is in range. */
  private pickTarget(enemies: readonly Enemy[], range: number): Enemy | null {
    const enemiesInRange = enemies.filter(
      (enemy) => enemy.isTargetable && Phaser.Math.Distance.Between(this.spot.x, this.spot.y, enemy.x, enemy.y) <= range,
    );
    if (enemiesInRange.length === 0) return null;
    return enemiesInRange.reduce((leader, enemy) => (enemy.progress > leader.progress ? enemy : leader));
  }

  private faceToward(target: Enemy): void {
    const isTargetOnLeft = target.x < this.spot.x;
    this.fruit.setFlipX(isTargetOnLeft);
    this.fruit.setRotation(isTargetOnLeft ? -EFFECTS.towerLeanRadians : EFFECTS.towerLeanRadians);
  }

  private playSquash(): void {
    const squash = EFFECTS.towerSquash;
    this.fruit.scene.tweens.add({ targets: this.fruit, scaleX: squash.scaleX, scaleY: squash.scaleY, duration: squash.durationMs, yoyo: true });
  }
}
