import { SHAPES, type Appearance } from '../art/shapes';
import { SOLDIER_TYPES, type SoldierType } from './soldiers';

export const TOWER_TYPES = Object.freeze({
  grapeShooter: 'grape-shooter',
  lemonSquirter: 'lemon-squirter',
  melonMortar: 'melon-mortar',
  bananaFactory: 'banana-factory',
});
export type TowerType = (typeof TOWER_TYPES)[keyof typeof TOWER_TYPES];
export const ALL_TOWER_TYPES: readonly TowerType[] = Object.freeze([
  TOWER_TYPES.grapeShooter,
  TOWER_TYPES.lemonSquirter,
  TOWER_TYPES.melonMortar,
  TOWER_TYPES.bananaFactory,
]);

export interface SlowEffect {
  readonly speedMultiplier: number;
  readonly durationMs: number;
}

export interface TowerAttack {
  readonly damage: number;
  readonly cooldownMs: number;
  readonly range: number;
  readonly projectileSpeed: number;
  /** 0 hits only the target; above 0 hits every bug within this many units of the impact. */
  readonly splashRadius: number;
  readonly slow: SlowEffect | null;
}

export interface TowerText {
  readonly label: string;
  readonly description: string;
}

export interface TowerDefinition {
  readonly type: TowerType;
  readonly text: TowerText;
  readonly cost: number;
  /** Shooting towers have an attack; a factory has a garrison instead. */
  readonly attack: TowerAttack | null;
  readonly garrison: Garrison | null;
  readonly appearance: Appearance;
  readonly projectileAppearance: Appearance;
  readonly flight: ProjectileFlight;
  readonly impact: ImpactEffect;
}

/** Fighters a factory keeps on the road. They gather at the point of the road nearest the factory. */
export interface Garrison {
  readonly soldier: SoldierType;
  readonly count: number;
  /** How far from the factory the gathering point may be; also the range circle shown for it. */
  readonly rallyRange: number;
}

/** How a shot travels. Purely looks: damage and speed live in `attack`. */
export interface ProjectileFlight {
  /** 0 flies straight; above 0 lobs the shot this high at the middle of its flight, with a shadow on the ground. */
  readonly arcHeight: number;
  /** Juice drops left behind the shot, or null for none. */
  readonly trail: { readonly color: number; readonly intervalMs: number } | null;
}

/** What a hit looks like. */
export interface ImpactEffect {
  readonly juiceColor: number;
  /** How much of a juice stain is left on the ground (0 for none). */
  readonly stainScale: number;
  /** Camera shake strength; 0 for none. */
  readonly shakeIntensity: number;
}

const TOWER_TEXT: Readonly<Record<TowerType, TowerText>> = Object.freeze({
  [TOWER_TYPES.grapeShooter]: Object.freeze({ label: 'Grape Shooter', description: 'Rapid shots at one bug' }),
  [TOWER_TYPES.lemonSquirter]: Object.freeze({ label: 'Lemon Squirter', description: 'Sour juice slows bugs' }),
  [TOWER_TYPES.melonMortar]: Object.freeze({ label: 'Melon Mortar', description: 'Slow, splashes a crowd' }),
  [TOWER_TYPES.bananaFactory]: Object.freeze({ label: 'Banana Factory', description: '3 bananas block the road' }),
});

const ATTACK_DEFAULTS: Pick<TowerAttack, 'splashRadius' | 'slow'> = Object.freeze({ splashRadius: 0, slow: null });
const FLIGHT_DEFAULTS: ProjectileFlight = Object.freeze({ arcHeight: 0, trail: null });
const IMPACT_DEFAULTS: Pick<ImpactEffect, 'stainScale' | 'shakeIntensity'> = Object.freeze({ stainScale: 0, shakeIntensity: 0 });

type TowerInput = Omit<TowerDefinition, 'text' | 'attack' | 'garrison' | 'flight' | 'impact'> & {
  readonly attack?: Omit<TowerAttack, 'splashRadius' | 'slow'> & Partial<Pick<TowerAttack, 'splashRadius' | 'slow'>>;
  readonly garrison?: Garrison;
  readonly flight?: Partial<ProjectileFlight>;
  readonly impact: Pick<ImpactEffect, 'juiceColor'> & Partial<ImpactEffect>;
};

function defineTower(input: TowerInput): TowerDefinition {
  const attack = input.attack ? { ...ATTACK_DEFAULTS, ...input.attack } : null;
  return Object.freeze({
    ...input,
    text: TOWER_TEXT[input.type],
    attack: attack ? Object.freeze({ ...attack, slow: attack.slow ? Object.freeze({ ...attack.slow }) : null }) : null,
    garrison: input.garrison ? Object.freeze({ ...input.garrison }) : null,
    appearance: Object.freeze({ ...input.appearance }),
    projectileAppearance: Object.freeze({ ...input.projectileAppearance }),
    flight: Object.freeze({ ...FLIGHT_DEFAULTS, ...input.flight }),
    impact: Object.freeze({ ...IMPACT_DEFAULTS, ...input.impact }),
  });
}

export const TOWERS: Readonly<Record<TowerType, TowerDefinition>> = Object.freeze({
  [TOWER_TYPES.grapeShooter]: defineTower({
    type: TOWER_TYPES.grapeShooter,
    cost: 50,
    attack: { damage: 7, cooldownMs: 450, range: 170, projectileSpeed: 750 },
    appearance: { shape: SHAPES.grapeCluster, bodyColor: 0x7b3fa0, accentColor: 0x4caf50, radius: 32 },
    projectileAppearance: { shape: SHAPES.seed, bodyColor: 0x9d5cc4, accentColor: 0xffffff, radius: 7 },
    impact: { juiceColor: 0x9d4cd0 },
  }),
  [TOWER_TYPES.lemonSquirter]: defineTower({
    type: TOWER_TYPES.lemonSquirter,
    cost: 70,
    attack: {
      damage: 3,
      cooldownMs: 800,
      range: 150,
      projectileSpeed: 550,
      splashRadius: 40,
      slow: { speedMultiplier: 0.5, durationMs: 1600 },
    },
    appearance: { shape: SHAPES.lemon, bodyColor: 0xffe14d, accentColor: 0x4caf50, radius: 32 },
    projectileAppearance: { shape: SHAPES.seed, bodyColor: 0xfff176, accentColor: 0xffffff, radius: 8 },
    flight: { trail: { color: 0xfff176, intervalMs: 30 } },
    impact: { juiceColor: 0xffe14d, stainScale: 0.7 },
  }),
  [TOWER_TYPES.melonMortar]: defineTower({
    type: TOWER_TYPES.melonMortar,
    cost: 120,
    attack: { damage: 24, cooldownMs: 1800, range: 210, projectileSpeed: 380, splashRadius: 80 },
    appearance: { shape: SHAPES.melon, bodyColor: 0x58b947, accentColor: 0x2e7d32, radius: 32 },
    projectileAppearance: { shape: SHAPES.seed, bodyColor: 0x58b947, accentColor: 0x2e7d32, radius: 12 },
    flight: { arcHeight: 130 },
    impact: { juiceColor: 0xff5a6a, stainScale: 1.4, shakeIntensity: 0.004 },
  }),
  [TOWER_TYPES.bananaFactory]: defineTower({
    type: TOWER_TYPES.bananaFactory,
    cost: 90,
    garrison: { soldier: SOLDIER_TYPES.banana, count: 3, rallyRange: 160 },
    appearance: { shape: SHAPES.bananaFactory, bodyColor: 0xffd23f, accentColor: 0x9c6b3a, radius: 30 },
    projectileAppearance: { shape: SHAPES.seed, bodyColor: 0xffd23f, accentColor: 0xffffff, radius: 6 },
    impact: { juiceColor: 0xffd23f },
  }),
});
