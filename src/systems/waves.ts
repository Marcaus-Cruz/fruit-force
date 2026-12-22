import type { EnemyType } from '../data/enemies';
import type { Wave } from '../data/levels';

export interface ScheduledSpawn {
  readonly atMs: number;
  readonly enemyType: EnemyType;
}

/** Turns a wave's groups into a timeline of spawns, earliest first. Groups run one after another. */
export function scheduleWave(wave: Wave): ScheduledSpawn[] {
  const spawns: ScheduledSpawn[] = [];
  let groupStartsAtMs = 0;
  wave.groups.forEach((group) => {
    groupStartsAtMs += group.delayMs;
    Array.from({ length: group.count }).forEach((_, spawnIndex) =>
      spawns.push({ atMs: groupStartsAtMs + spawnIndex * group.spacingMs, enemyType: group.enemy }),
    );
    groupStartsAtMs += Math.max(0, group.count - 1) * group.spacingMs;
  });
  return spawns;
}

/** Bugs in a later wave are tougher: wave 1 is the base health, each wave after adds `growthPerWave`. */
export function healthMultiplierForWave(waveIndex: number, growthPerWave: number): number {
  return 1 + waveIndex * growthPerWave;
}
