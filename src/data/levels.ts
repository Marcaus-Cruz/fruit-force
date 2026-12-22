import type { Point } from '../constants/game';
import { ENEMY_TYPES, type EnemyType } from './enemies';

export const LEVEL_IDS = Object.freeze({
  orchard: 'orchard',
});
export type LevelId = (typeof LEVEL_IDS)[keyof typeof LEVEL_IDS];
export const DEFAULT_LEVEL_ID: LevelId = LEVEL_IDS.orchard;

export interface WaveGroup {
  readonly enemy: EnemyType;
  readonly count: number;
  readonly spacingMs: number;
  /** Wait after the previous group's last bug before this group starts. */
  readonly delayMs: number;
}

export interface Wave {
  readonly groups: readonly WaveGroup[];
  readonly clearBonus: number;
}

export interface LevelDefinition {
  readonly id: LevelId;
  readonly name: string;
  readonly startingGold: number;
  readonly startingLives: number;
  /** Each wave's bugs have this much more health than the wave before (0.12 = +12% per wave). */
  readonly healthGrowthPerWave: number;
  /** Waypoints from the spawn to the basket. */
  readonly route: readonly Point[];
  readonly buildSpots: readonly Point[];
  readonly waves: readonly Wave[];
}

const WAVE_DEFAULTS = Object.freeze({ clearBonus: 25, delayBetweenGroupsMs: 1200 });

type WaveGroupInput = Omit<WaveGroup, 'delayMs'> & Partial<Pick<WaveGroup, 'delayMs'>>;
type WaveInput = { readonly groups: readonly WaveGroupInput[] } & Partial<Pick<Wave, 'clearBonus'>>;

function point(x: number, y: number): Point {
  return Object.freeze({ x, y });
}

function defineWave(input: WaveInput): Wave {
  const groups = input.groups.map((group, groupIndex) =>
    Object.freeze({ delayMs: groupIndex === 0 ? 0 : WAVE_DEFAULTS.delayBetweenGroupsMs, ...group }),
  );
  return Object.freeze({ clearBonus: WAVE_DEFAULTS.clearBonus, ...input, groups: Object.freeze(groups) });
}

function defineLevel(input: LevelDefinition): LevelDefinition {
  return Object.freeze({
    ...input,
    route: Object.freeze([...input.route]),
    buildSpots: Object.freeze([...input.buildSpots]),
    waves: Object.freeze([...input.waves]),
  });
}

const { ant, beetle, fly } = ENEMY_TYPES;

export const LEVELS: Readonly<Record<LevelId, LevelDefinition>> = Object.freeze({
  [LEVEL_IDS.orchard]: defineLevel({
    id: LEVEL_IDS.orchard,
    name: 'The Orchard',
    startingGold: 150,
    startingLives: 20,
    healthGrowthPerWave: 0.12,
    route: [point(-40, 180), point(300, 180), point(300, 520), point(640, 520), point(640, 250), point(960, 250), point(960, 560), point(1225, 560)],
    buildSpots: [
      point(170, 290), point(180, 430), point(420, 300), point(420, 420), point(520, 630), point(780, 150),
      point(780, 390), point(840, 650), point(1100, 400), point(1120, 170), point(1080, 660), point(130, 620),
    ],
    waves: [
      defineWave({ groups: [{ enemy: ant, count: 8, spacingMs: 900 }] }),
      defineWave({ groups: [{ enemy: ant, count: 12, spacingMs: 700 }] }),
      defineWave({ groups: [{ enemy: fly, count: 6, spacingMs: 600 }, { enemy: ant, count: 8, spacingMs: 650 }] }),
      defineWave({ groups: [{ enemy: beetle, count: 3, spacingMs: 1800 }, { enemy: ant, count: 10, spacingMs: 550 }] }),
      defineWave({ groups: [{ enemy: ant, count: 15, spacingMs: 450 }, { enemy: fly, count: 8, spacingMs: 500 }] }),
      defineWave({ groups: [{ enemy: beetle, count: 6, spacingMs: 1400 }] }),
      defineWave({ groups: [{ enemy: ant, count: 20, spacingMs: 350 }, { enemy: beetle, count: 4, spacingMs: 1200 }] }),
      defineWave({ groups: [{ enemy: fly, count: 16, spacingMs: 350 }, { enemy: beetle, count: 6, spacingMs: 1100 }] }),
      defineWave({
        groups: [{ enemy: ant, count: 25, spacingMs: 300 }, { enemy: fly, count: 12, spacingMs: 400 }, { enemy: beetle, count: 6, spacingMs: 1200 }],
      }),
      defineWave({
        clearBonus: 0,
        groups: [{ enemy: beetle, count: 10, spacingMs: 1000 }, { enemy: fly, count: 20, spacingMs: 300 }, { enemy: ant, count: 30, spacingMs: 250 }],
      }),
    ],
  }),
});
