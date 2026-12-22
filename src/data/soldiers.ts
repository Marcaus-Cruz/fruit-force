import { SHAPES, type Appearance } from '../art/shapes';

export const SOLDIER_TYPES = Object.freeze({
  banana: 'banana',
});
export type SoldierType = (typeof SOLDIER_TYPES)[keyof typeof SOLDIER_TYPES];
export const ALL_SOLDIER_TYPES: readonly SoldierType[] = Object.freeze([SOLDIER_TYPES.banana]);

/** A fighter that a factory sends onto the road to block bugs and fight them up close. */
export interface SoldierDefinition {
  readonly type: SoldierType;
  readonly health: number;
  readonly damage: number;
  readonly attackCooldownMs: number;
  /** Units per second when walking to a bug or back to its post. */
  readonly speed: number;
  /** How far from its post it will go to pick a fight. */
  readonly engageRadius: number;
  /** How long after falling a fresh one comes out of the factory. */
  readonly respawnMs: number;
  readonly appearance: Appearance;
  /** What it looks like once it has fallen. */
  readonly fallenAppearance: Appearance;
}

function defineSoldier(input: SoldierDefinition): SoldierDefinition {
  return Object.freeze({ ...input, appearance: Object.freeze({ ...input.appearance }), fallenAppearance: Object.freeze({ ...input.fallenAppearance }) });
}

export const SOLDIERS: Readonly<Record<SoldierType, SoldierDefinition>> = Object.freeze({
  [SOLDIER_TYPES.banana]: defineSoldier({
    type: SOLDIER_TYPES.banana,
    health: 60,
    damage: 5,
    attackCooldownMs: 800,
    speed: 95,
    engageRadius: 95,
    respawnMs: 9000,
    appearance: { shape: SHAPES.banana, bodyColor: 0xffd23f, accentColor: 0x5a3d1e, radius: 20 },
    fallenAppearance: { shape: SHAPES.bananaPeeled, bodyColor: 0xffd23f, accentColor: 0x5a3d1e, radius: 20 },
  }),
});
