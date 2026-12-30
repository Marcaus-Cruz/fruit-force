import { STORAGE_KEYS } from '../constants/game';
import { MAXIMUM_STARS } from './stars';

export interface LevelProgress {
  readonly bestWavesCleared: number;
  readonly hasWon: boolean;
  /** 0 until the level is won. Saves from before stars existed have none and read as 0. */
  readonly bestStars: number;
}

export interface LevelResult {
  readonly wavesCleared: number;
  readonly hasWon: boolean;
  readonly stars: number;
}

/** What storage may hold for one level: saves from before stars have no bestStars. */
type SavedLevelProgress = Omit<LevelProgress, 'bestStars'> & { bestStars?: unknown };

type Progress = Readonly<Record<string, LevelProgress>>;

const EMPTY_PROGRESS: Progress = Object.freeze({});

function isSavedLevelProgress(value: unknown): value is SavedLevelProgress {
  const candidate = value as Partial<LevelProgress> | null;
  return typeof candidate?.bestWavesCleared === 'number' && typeof candidate?.hasWon === 'boolean';
}

function clampStars(stars: unknown): number {
  const isUsableNumber = typeof stars === 'number' && Number.isFinite(stars);
  if (!isUsableNumber) return 0;
  return Math.min(MAXIMUM_STARS, Math.max(0, Math.floor(stars)));
}

function toLevelProgress(saved: SavedLevelProgress): LevelProgress {
  return Object.freeze({
    bestWavesCleared: saved.bestWavesCleared,
    hasWon: saved.hasWon,
    bestStars: clampStars(saved.bestStars),
  });
}

/** Saved progress, or nothing when storage is blocked (private mode) or holds something unreadable. */
export function readProgress(): Progress {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.progress);
    if (!stored) return EMPTY_PROGRESS;
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null) return EMPTY_PROGRESS;
    const validEntries = Object.entries(parsed)
      .filter(([, savedLevelProgress]) => isSavedLevelProgress(savedLevelProgress))
      .map(([levelId, savedLevelProgress]) => [levelId, toLevelProgress(savedLevelProgress)]);
    return Object.freeze(Object.fromEntries(validEntries));
  } catch (error) {
    console.warn('Fruit Force: could not read saved progress', error);
    return EMPTY_PROGRESS;
  }
}

export function readLevelProgress(levelId: string): LevelProgress | null {
  return readProgress()[levelId] ?? null;
}

/** The better of a saved result and a new run, part by part, so a worse run never lowers anything. */
export function bestLevelProgress(previous: LevelProgress | null, result: LevelResult): LevelProgress {
  return Object.freeze({
    bestWavesCleared: Math.max(previous?.bestWavesCleared ?? 0, result.wavesCleared),
    hasWon: (previous?.hasWon ?? false) || result.hasWon,
    bestStars: Math.max(previous?.bestStars ?? 0, result.hasWon ? clampStars(result.stars) : 0),
  });
}

/** Keeps the best result per level. `stars` is optional so callers written before stars still compile. */
export function recordLevelResult(levelId: string, wavesCleared: number, hasWon: boolean, stars = 0): void {
  const progress = readProgress();
  const best = bestLevelProgress(progress[levelId] ?? null, { wavesCleared, hasWon, stars });
  try {
    window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify({ ...progress, [levelId]: best }));
  } catch (error) {
    console.warn('Fruit Force: could not save progress', error);
  }
}
