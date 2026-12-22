import Phaser from 'phaser';
import { COLORS, DEPTHS, GAME, LAYOUT, type Point } from '../constants/game';
import { PROPS, type PropKey } from './props';

const MEADOW = Object.freeze({
  patchCount: 26,
  patchMinRadius: 60,
  patchMaxRadius: 150,
  patchAlpha: 0.35,
  speckCount: 160,
  speckMinRadius: 4,
  speckMaxRadius: 10,
  speckAlpha: 0.5,
});
const ROUTE = Object.freeze({ centerWidth: 26, centerAlpha: 0.55, pebbleCount: 70, pebbleSpread: 20 });
const BASKET = Object.freeze({
  width: 96,
  height: 58,
  fruitRadius: 14,
  rimHeight: 12,
  weaveRows: 3,
  outlineWidth: 3,
  popFruitRise: 70,
  popFruitMs: 600,
  shakeDistance: 5,
  shakeMs: 50,
  shakeRepeats: 3,
});
const SWAY = Object.freeze({ count: 46, angleDegrees: 7, minMs: 1300, maxMs: 2200 });
const LEAVES = Object.freeze({
  frequencyMs: 900,
  speedX: Object.freeze({ min: 25, max: 55 }),
  speedY: Object.freeze({ min: 8, max: 26 }),
  lifespanMs: 26000,
  spinDegrees: 360,
});

/** Decor kinds in the order they are placed. Bigger things first, so small ones fill the gaps. */
const DECOR_RULES = Object.freeze([
  Object.freeze({ prop: PROPS.tree, count: 22, clearance: 46 }),
  Object.freeze({ prop: PROPS.bush, count: 18, clearance: 28 }),
  Object.freeze({ prop: PROPS.rock, count: 12, clearance: 20 }),
  Object.freeze({ prop: PROPS.flowerPink, count: 22, clearance: 10 }),
  Object.freeze({ prop: PROPS.flowerYellow, count: 22, clearance: 10 }),
]);
const DECOR_ATTEMPTS_PER_ITEM = 30;
/** Slight colour shifts so repeated trees and bushes don't look stamped. */
const DECOR_TINTS = Object.freeze([0xffffff, 0xf2ffe0, 0xe6f5d6, 0xfff3d6]);
const BUILD_SPOT_CLEARANCE = 62;
const DEPTH_PER_Y = 0.001;

/** Things lower on the screen are drawn in front, which sells the slight top-down tilt. */
export function depthForY(baseDepth: number, y: number): number {
  return baseDepth + y * DEPTH_PER_Y;
}

/** Bright grass with soft lighter and darker patches, placed by a seeded generator so a level always looks the same. */
export function drawMeadow(scene: Phaser.Scene, seed: string): void {
  const graphics = scene.add.graphics().setDepth(DEPTHS.ground);
  const random = new Phaser.Math.RandomDataGenerator([seed]);
  graphics.fillStyle(COLORS.grass);
  graphics.fillRect(0, 0, GAME.width, GAME.height);
  Array.from({ length: MEADOW.patchCount }).forEach((_, index) => {
    const radius = random.between(MEADOW.patchMinRadius, MEADOW.patchMaxRadius);
    graphics.fillStyle(index % 2 === 0 ? COLORS.grassLight : COLORS.grassDark, MEADOW.patchAlpha);
    graphics.fillEllipse(random.between(0, GAME.width), random.between(0, GAME.height), radius * 2, radius * 1.3);
  });
  graphics.fillStyle(COLORS.grassTuft, MEADOW.speckAlpha);
  Array.from({ length: MEADOW.speckCount }).forEach(() => {
    const radius = random.between(MEADOW.speckMinRadius, MEADOW.speckMaxRadius);
    graphics.fillEllipse(random.between(0, GAME.width), random.between(0, GAME.height), radius * 2, radius);
  });
}

/** A dirt road through the waypoints: dark edge, sandy fill, a lighter worn middle and scattered pebbles. */
export function drawRoute(scene: Phaser.Scene, waypoints: readonly Point[], seed: string): void {
  const graphics = scene.add.graphics().setDepth(DEPTHS.route);
  const strokes = [
    { color: COLORS.routeEdge, width: LAYOUT.routeEdgeWidth, alpha: 1 },
    { color: COLORS.routeFill, width: LAYOUT.routeFillWidth, alpha: 1 },
    { color: COLORS.routeCenter, width: ROUTE.centerWidth, alpha: ROUTE.centerAlpha },
  ];
  strokes.forEach((stroke) => {
    graphics.lineStyle(stroke.width, stroke.color, stroke.alpha);
    graphics.fillStyle(stroke.color, stroke.alpha);
    waypoints.slice(1).forEach((waypoint, index) => {
      const previous = waypoints[index];
      graphics.lineBetween(previous.x, previous.y, waypoint.x, waypoint.y);
    });
    waypoints.forEach((waypoint) => graphics.fillCircle(waypoint.x, waypoint.y, stroke.width / 2));
  });
  const route = createRoutePath(waypoints);
  const random = new Phaser.Math.RandomDataGenerator([`${seed}-pebbles`]);
  Array.from({ length: ROUTE.pebbleCount }).forEach(() => {
    const point = route.getPoint(random.frac());
    const offsetX = random.between(-ROUTE.pebbleSpread, ROUTE.pebbleSpread);
    const offsetY = random.between(-ROUTE.pebbleSpread, ROUTE.pebbleSpread);
    scene.add
      .image(point.x + offsetX, point.y + offsetY, PROPS.pebble)
      .setDepth(DEPTHS.route)
      .setScale(random.realInRange(0.6, 1.2))
      .setRotation(random.rotation());
  });
}

function distanceToRoute(point: Point, waypoints: readonly Point[]): number {
  if (waypoints.length < 2) return Infinity;
  const target = new Phaser.Math.Vector2(point.x, point.y);
  const segmentDistances = waypoints.slice(1).map((waypoint, index) => {
    const start = new Phaser.Math.Vector2(waypoints[index].x, waypoints[index].y);
    const segment = new Phaser.Math.Vector2(waypoint.x, waypoint.y).subtract(start);
    const lengthSquared = segment.lengthSq();
    const along = lengthSquared === 0 ? 0 : Phaser.Math.Clamp(target.clone().subtract(start).dot(segment) / lengthSquared, 0, 1);
    return target.distance(start.clone().add(segment.scale(along)));
  });
  return Math.min(...segmentDistances);
}

/** Trees, bushes, rocks and flowers around the map, kept off the road, the build spots and each other. */
export function scatterDecor(
  scene: Phaser.Scene,
  waypoints: readonly Point[],
  buildSpots: readonly Point[],
  seed: string,
  keepClear: Phaser.Geom.Rectangle | null = null,
): void {
  const random = new Phaser.Math.RandomDataGenerator([`${seed}-decor`]);
  const placed: { point: Point; clearance: number }[] = [];
  const routeHalfWidth = LAYOUT.routeEdgeWidth / 2;
  const basket = waypoints.at(-1) ?? null;
  const distance = (first: Point, second: Point) => Phaser.Math.Distance.Between(first.x, first.y, second.x, second.y);
  const isClear = (point: Point, clearance: number) =>
    distanceToRoute(point, waypoints) > routeHalfWidth + clearance &&
    buildSpots.every((spot) => distance(point, spot) > BUILD_SPOT_CLEARANCE + clearance) &&
    (!basket || distance(point, basket) > BASKET.width + clearance) &&
    !(keepClear && Phaser.Geom.Rectangle.Contains(keepClear, point.x, point.y)) &&
    placed.every((other) => distance(point, other.point) > other.clearance + clearance);
  DECOR_RULES.forEach((rule) => {
    Array.from({ length: rule.count }).forEach(() => {
      const candidates = Array.from({ length: DECOR_ATTEMPTS_PER_ITEM }, () => ({
        x: random.between(0, GAME.width),
        y: random.between(LAYOUT.hudBarHeight, GAME.height),
      }));
      const spot = candidates.find((candidate) => isClear(candidate, rule.clearance));
      if (!spot) return;
      placed.push({ point: spot, clearance: rule.clearance });
      addDecor(scene, rule.prop, spot, random);
    });
  });
}

function addDecor(scene: Phaser.Scene, prop: PropKey, spot: Point, random: Phaser.Math.RandomDataGenerator): void {
  scene.add
    .image(spot.x, spot.y, prop)
    .setDepth(depthForY(DEPTHS.decor, spot.y))
    .setScale(random.realInRange(0.8, 1.2))
    .setFlipX(random.frac() < 0.5)
    .setTint(random.pick([...DECOR_TINTS]));
}

/** Grass tufts that sway in the breeze, each on its own rhythm. */
export function addSwayingGrass(scene: Phaser.Scene, waypoints: readonly Point[], seed: string, keepClear: Phaser.Geom.Rectangle | null = null): void {
  const random = new Phaser.Math.RandomDataGenerator([`${seed}-tufts`]);
  Array.from({ length: SWAY.count }).forEach(() => {
    const spot = { x: random.between(0, GAME.width), y: random.between(LAYOUT.hudBarHeight, GAME.height) };
    const isOnRoute = distanceToRoute(spot, waypoints) < LAYOUT.routeEdgeWidth / 2 + 8;
    const isInClearArea = keepClear !== null && Phaser.Geom.Rectangle.Contains(keepClear, spot.x, spot.y);
    if (isOnRoute || isInClearArea) return;
    const tuft = scene.add.image(spot.x, spot.y, PROPS.tuft).setOrigin(0.5, 0.9).setDepth(DEPTHS.decor - 1).setAngle(-SWAY.angleDegrees);
    scene.tweens.add({
      targets: tuft,
      angle: SWAY.angleDegrees,
      duration: random.between(SWAY.minMs, SWAY.maxMs),
      delay: random.between(0, SWAY.maxMs),
      yoyo: true,
      repeat: -1,
      ease: Phaser.Math.Easing.Sine.InOut,
    });
  });
}

/** A few leaves drifting across the map on the breeze. */
export function startDriftingLeaves(scene: Phaser.Scene): void {
  scene.add
    .particles(0, 0, PROPS.leaf, {
      x: { min: -40, max: GAME.width * 0.6 },
      y: { min: -20, max: -10 },
      speedX: LEAVES.speedX,
      speedY: LEAVES.speedY,
      rotate: { start: 0, end: LEAVES.spinDegrees },
      lifespan: LEAVES.lifespanMs,
      frequency: LEAVES.frequencyMs,
      alpha: { start: 0.95, end: 0.6 },
      scale: { min: 0.7, max: 1.1 },
    })
    .setDepth(DEPTHS.effects);
}

/** The fruit basket at the end of the road. Returned so it can shake when a bug gets in. */
export function drawBasket(scene: Phaser.Scene, position: Point): Phaser.GameObjects.Container {
  const graphics = scene.add.graphics();
  const top = -BASKET.height / 2;
  const left = -BASKET.width / 2;
  const edge = BASKET.outlineWidth;
  COLORS.basketFruits.forEach((fruitColor, index) => {
    const spread = (index - (COLORS.basketFruits.length - 1) / 2) * BASKET.fruitRadius * 1.5;
    graphics.fillStyle(COLORS.outline);
    graphics.fillCircle(spread, top + 2, BASKET.fruitRadius + edge);
    graphics.fillStyle(fruitColor);
    graphics.fillCircle(spread, top + 2, BASKET.fruitRadius);
    graphics.fillStyle(0xffffff, 0.45);
    graphics.fillEllipse(spread - 5, top - 3, 8, 5);
  });
  graphics.fillStyle(COLORS.outline);
  graphics.fillRoundedRect(left - edge, top - edge, BASKET.width + edge * 2, BASKET.height + edge * 2, LAYOUT.cornerRadius);
  graphics.fillStyle(COLORS.basket);
  graphics.fillRoundedRect(left, top, BASKET.width, BASKET.height, LAYOUT.cornerRadius);
  graphics.lineStyle(2, COLORS.basketWeave, 0.8);
  Array.from({ length: BASKET.weaveRows }).forEach((_, row) => {
    const rowY = top + BASKET.rimHeight + ((row + 1) * (BASKET.height - BASKET.rimHeight)) / (BASKET.weaveRows + 1);
    graphics.lineBetween(left + 6, rowY, left + BASKET.width - 6, rowY);
  });
  graphics.fillStyle(COLORS.outline);
  graphics.fillRoundedRect(left - 4 - edge, top - edge, BASKET.width + 8 + edge * 2, BASKET.rimHeight + edge * 2, BASKET.rimHeight / 2);
  graphics.fillStyle(COLORS.basketRim);
  graphics.fillRoundedRect(left - 4, top, BASKET.width + 8, BASKET.rimHeight, BASKET.rimHeight / 2);
  return scene.add.container(position.x, position.y, [graphics]).setDepth(depthForY(DEPTHS.towers, position.y));
}

/** A fruit hops out of the basket and the basket shakes: what losing a life looks like. */
export function popFruitFromBasket(scene: Phaser.Scene, basket: Phaser.GameObjects.Container, homeX: number): void {
  const fruitColor = Phaser.Utils.Array.GetRandom([...COLORS.basketFruits]);
  const fruit = scene.add
    .circle(basket.x, basket.y - BASKET.height / 2, BASKET.fruitRadius, fruitColor)
    .setStrokeStyle(BASKET.outlineWidth, COLORS.outline)
    .setDepth(DEPTHS.effects);
  scene.tweens.add({
    targets: fruit,
    x: basket.x + Phaser.Math.Between(-40, 40),
    y: basket.y - BASKET.height / 2 - BASKET.popFruitRise,
    alpha: 0,
    duration: BASKET.popFruitMs,
    ease: Phaser.Math.Easing.Quadratic.Out,
    onComplete: () => fruit.destroy(),
  });
  basket.x = homeX;
  scene.tweens.add({
    targets: basket,
    x: homeX + BASKET.shakeDistance,
    duration: BASKET.shakeMs,
    yoyo: true,
    repeat: BASKET.shakeRepeats,
    onComplete: () => basket.setX(homeX),
  });
}

export function createRoutePath(waypoints: readonly Point[]): Phaser.Curves.Path {
  const [start, ...rest] = waypoints;
  const path = new Phaser.Curves.Path(start.x, start.y);
  rest.forEach((waypoint) => path.lineTo(waypoint.x, waypoint.y));
  return path;
}
