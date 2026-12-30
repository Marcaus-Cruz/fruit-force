/**
 * Stars for a won level, from the share of starting lives left.
 * Shares rather than fixed counts, so a level with a different number of lives needs no new rule.
 * With The Orchard's 20 lives: 18 or more is 3 stars, 6 to 17 is 2, 1 to 5 is 1.
 */

export const MAXIMUM_STARS = 3;

export interface StarThreshold {
  readonly stars: number;
  /** The smallest share of starting lives (0 to 1) that earns these stars. */
  readonly minimumShareOfLivesLeft: number;
}

function defineStarThreshold(input: StarThreshold): StarThreshold {
  return Object.freeze({ ...input });
}

/** Best first; the first threshold met wins. */
export const STAR_THRESHOLDS: readonly StarThreshold[] = Object.freeze([
  defineStarThreshold({ stars: 3, minimumShareOfLivesLeft: 0.9 }),
  defineStarThreshold({ stars: 2, minimumShareOfLivesLeft: 0.3 }),
  defineStarThreshold({ stars: 1, minimumShareOfLivesLeft: 0 }),
]);

export interface BattleOutcome {
  readonly hasWon: boolean;
  readonly livesLeft: number;
  readonly startingLives: number;
}

export function starsForOutcome(outcome: BattleOutcome): number {
  const hasUsableLives = Number.isFinite(outcome.livesLeft) && Number.isFinite(outcome.startingLives) && outcome.startingLives > 0;
  if (!outcome.hasWon || !hasUsableLives || outcome.livesLeft <= 0) return 0;
  const livesLeft = Math.min(outcome.livesLeft, outcome.startingLives);
  const threshold = STAR_THRESHOLDS.find(
    (candidate) => livesLeft >= Math.ceil(candidate.minimumShareOfLivesLeft * outcome.startingLives),
  );
  return threshold?.stars ?? 0;
}
