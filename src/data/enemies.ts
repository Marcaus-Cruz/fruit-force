import { SHAPES, type Appearance } from '../art/shapes';

export const ENEMY_TYPES = Object.freeze({
  ant: 'ant',
  beetle: 'beetle',
  fly: 'fly',
});
export type EnemyType = (typeof ENEMY_TYPES)[keyof typeof ENEMY_TYPES];
export const ALL_ENEMY_TYPES: readonly EnemyType[] = Object.freeze([ENEMY_TYPES.ant, ENEMY_TYPES.beetle, ENEMY_TYPES.fly]);

export interface EnemyDefinition {
  readonly type: EnemyType;
  readonly health: number;
  /** Units per second along the route. */
  readonly speed: number;
  readonly reward: number;
  /** Lives lost when this bug reaches the basket. */
  readonly livesCost: number;
  readonly appearance: Appearance;
  readonly motion: EnemyMotion;
  /** How it fights a fruit fighter that blocks it, or null if it can't be blocked (it flies over them). */
  readonly melee: EnemyMelee | null;
}

export interface EnemyMelee {
  readonly damage: number;
  readonly cooldownMs: number;
}

/** How a bug moves while walking. Purely looks. */
export interface EnemyMotion {
  /** Walk-cycle (or wing-flap) frames per second. */
  readonly framesPerSecond: number;
  /** Side-to-side sway while walking, in radians; 0 for none. */
  readonly waddleRadians: number;
  /** How high a flyer floats above its shadow; 0 for bugs on the ground. */
  readonly hoverHeight: number;
}

function defineEnemy(input: EnemyDefinition): EnemyDefinition {
  return Object.freeze({
    ...input,
    appearance: Object.freeze({ ...input.appearance }),
    motion: Object.freeze({ ...input.motion }),
    melee: input.melee ? Object.freeze({ ...input.melee }) : null,
  });
}

export const ENEMIES: Readonly<Record<EnemyType, EnemyDefinition>> = Object.freeze({
  [ENEMY_TYPES.ant]: defineEnemy({
    type: ENEMY_TYPES.ant,
    health: 30,
    speed: 70,
    reward: 5,
    livesCost: 1,
    appearance: { shape: SHAPES.ant, bodyColor: 0x8a3b26, accentColor: 0x3a1a10, radius: 18 },
    motion: { framesPerSecond: 12, waddleRadians: 0.05, hoverHeight: 0 },
    melee: { damage: 4, cooldownMs: 900 },
  }),
  [ENEMY_TYPES.beetle]: defineEnemy({
    type: ENEMY_TYPES.beetle,
    health: 120,
    speed: 42,
    reward: 12,
    livesCost: 2,
    appearance: { shape: SHAPES.beetle, bodyColor: 0x2f7fb8, accentColor: 0x123a57, radius: 24 },
    motion: { framesPerSecond: 7, waddleRadians: 0.12, hoverHeight: 0 },
    melee: { damage: 10, cooldownMs: 1200 },
  }),
  [ENEMY_TYPES.fly]: defineEnemy({
    type: ENEMY_TYPES.fly,
    health: 18,
    speed: 125,
    reward: 6,
    livesCost: 1,
    appearance: { shape: SHAPES.fly, bodyColor: 0x3f5a3a, accentColor: 0xdff1ff, radius: 16 },
    motion: { framesPerSecond: 24, waddleRadians: 0, hoverHeight: 22 },
    melee: null,
  }),
});
