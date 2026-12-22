import { STORAGE_KEYS } from '../constants/game';

export interface LevelProgress {
  readonly bestWavesCleared: number;
  readonly hasWon: boolean;
}

type Progress = Readonly<Record<string, LevelProgress>>;

const EMPTY_PROGRESS: Progress = Object.freeze({});

function isLevelProgress(value: unknown): value is LevelProgress {
  const candidate = value as Partial<LevelProgress> | null;
  return typeof candidate?.bestWavesCleared === 'number' && typeof candidate?.hasWon === 'boolean';
}

/** Saved progress, or nothing when storage is blocked (private mode) or holds something unreadable. */
export function readProgress(): Progress {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.progress);
    if (!stored) return EMPTY_PROGRESS;
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null) return EMPTY_PROGRESS;
    const validEntries = Object.entries(parsed).filter(([, levelProgress]) => isLevelProgress(levelProgress));
    return Object.freeze(Object.fromEntries(validEntries));
  } catch (error) {
    console.warn('Fruit Force: could not read saved progress', error);
    return EMPTY_PROGRESS;
  }
}

export function readLevelProgress(levelId: string): LevelProgress | null {
  return readProgress()[levelId] ?? null;
}

/** Keeps the best result per level; a worse run never overwrites a better one. */
export function recordLevelResult(levelId: string, wavesCleared: number, hasWon: boolean): void {
  const progress = readProgress();
  const previous = progress[levelId];
  const best: LevelProgress = {
    bestWavesCleared: Math.max(previous?.bestWavesCleared ?? 0, wavesCleared),
    hasWon: (previous?.hasWon ?? false) || hasWon,
  };
  try {
    window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify({ ...progress, [levelId]: best }));
  } catch (error) {
    console.warn('Fruit Force: could not save progress', error);
  }
}
