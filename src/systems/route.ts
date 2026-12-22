import Phaser from 'phaser';
import type { Point } from '../constants/game';

const ROUTE_SAMPLES = 240;

/** The point on the road closest to `from`. Factories send their fighters here. */
export function nearestPointOnRoute(route: Phaser.Curves.Path, from: Point): Point {
  const samples = route.getSpacedPoints(ROUTE_SAMPLES);
  const nearest = samples.reduce((best, sample) =>
    Phaser.Math.Distance.Between(from.x, from.y, sample.x, sample.y) < Phaser.Math.Distance.Between(from.x, from.y, best.x, best.y) ? sample : best,
  );
  return { x: nearest.x, y: nearest.y };
}
