import Phaser from 'phaser';
import type { Point } from '../constants/game';
import { SOLDIERS } from '../data/soldiers';
import type { Garrison as GarrisonDefinition } from '../data/towers';
import type { Enemy } from './Enemy';
import { Soldier } from './Soldier';

/** Where each fighter stands around the gathering point, in a little triangle. */
const POST_OFFSETS: readonly Point[] = Object.freeze([
  Object.freeze({ x: 0, y: -16 }),
  Object.freeze({ x: -22, y: 12 }),
  Object.freeze({ x: 22, y: 12 }),
]);

function postAround(rallyPoint: Point, index: number): Point {
  const offset = POST_OFFSETS[index % POST_OFFSETS.length];
  return { x: rallyPoint.x + offset.x, y: rallyPoint.y + offset.y };
}

/** A factory's fighters. Free fighters go for the bug nearest the basket that nobody is blocking yet, then help out. */
export class Garrison {
  private currentRallyPoint: Point;
  private readonly soldiers: Soldier[];
  private readonly engageRadius: number;

  constructor(scene: Phaser.Scene, definition: GarrisonDefinition, home: Point, rallyPoint: Point) {
    const soldierDefinition = SOLDIERS[definition.soldier];
    this.currentRallyPoint = rallyPoint;
    this.engageRadius = soldierDefinition.engageRadius;
    this.soldiers = Array.from({ length: definition.count }, (_, index) => new Soldier(scene, soldierDefinition, home, postAround(rallyPoint, index)));
  }

  get rallyPoint(): Point {
    return this.currentRallyPoint;
  }

  /** Every fighter drops its fight and walks to its post around the new point. */
  moveRallyPoint(rallyPoint: Point): void {
    this.currentRallyPoint = rallyPoint;
    this.soldiers.forEach((soldier, index) => soldier.reassignPost(postAround(rallyPoint, index)));
  }

  get reach(): number {
    return this.engageRadius;
  }

  update(deltaMs: number, enemies: readonly Enemy[]): void {
    const inReach = enemies.filter(
      (enemy) => enemy.canBeBlocked && Phaser.Math.Distance.Between(this.rallyPoint.x, this.rallyPoint.y, enemy.x, enemy.y) <= this.engageRadius,
    );
    this.soldiers.forEach((soldier) => soldier.update(deltaMs, () => this.pickTarget(inReach)));
  }

  destroy(): void {
    this.soldiers.forEach((soldier) => soldier.destroy());
  }

  private pickTarget(inReach: readonly Enemy[]): Enemy | null {
    if (inReach.length === 0) return null;
    const unblocked = inReach.filter((enemy) => !enemy.blocker);
    const pool = unblocked.length > 0 ? unblocked : inReach;
    return pool.reduce((leader, enemy) => (enemy.progress > leader.progress ? enemy : leader));
  }
}
