/**
 * The between-wave countdown and the bonus for calling the next wave early.
 * Pure logic with no Phaser in it, so the battle scene only forwards time and taps.
 */

export const EARLY_CALL = Object.freeze({
  /** How long the pause between waves lasts before the next wave starts by itself. */
  countdownMs: 30_000,
  goldPerSecondLeft: 1,
  maximumBonusGold: 30,
});

const MILLISECONDS_PER_SECOND = 1_000;

export const COUNTDOWN_STATES = Object.freeze({
  idle: 'idle',
  countingDown: 'counting-down',
  finished: 'finished',
});
export type CountdownState = (typeof COUNTDOWN_STATES)[keyof typeof COUNTDOWN_STATES];

/** Why the next wave started: the clock ran out, or the player called it early. */
export const WAVE_START_REASONS = Object.freeze({
  countdownEnded: 'countdown-ended',
  calledEarly: 'called-early',
});
export type WaveStartReason = (typeof WAVE_START_REASONS)[keyof typeof WAVE_START_REASONS];

export interface WaveStart {
  readonly reason: WaveStartReason;
  readonly bonusGold: number;
}

/** Gold paid for whole seconds still left on the countdown, capped. */
export function earlyCallBonusGold(millisecondsLeft: number): number {
  const isNothingLeft = !Number.isFinite(millisecondsLeft) || millisecondsLeft <= 0;
  if (isNothingLeft) return 0;
  const wholeSecondsLeft = Math.floor(millisecondsLeft / MILLISECONDS_PER_SECOND);
  return Math.min(wholeSecondsLeft * EARLY_CALL.goldPerSecondLeft, EARLY_CALL.maximumBonusGold);
}

/**
 * One countdown per battle. `start()` when a wave is cleared and another one is left,
 * `tick()` every frame, and `callEarly()` when the player taps the entrance button.
 * `tick()` and `callEarly()` return a WaveStart exactly once per countdown; the caller starts the wave then.
 */
export class WaveCountdown {
  private state: CountdownState = COUNTDOWN_STATES.idle;
  private millisecondsLeft = 0;
  private readonly countdownMs: number;

  constructor(countdownMs: number = EARLY_CALL.countdownMs) {
    const isUsableDuration = Number.isFinite(countdownMs) && countdownMs > 0;
    if (!isUsableDuration) console.warn('Fruit Force: unusable countdown length, using the default', countdownMs);
    this.countdownMs = isUsableDuration ? countdownMs : EARLY_CALL.countdownMs;
  }

  get isCountingDown(): boolean {
    return this.state === COUNTDOWN_STATES.countingDown;
  }

  get secondsLeft(): number {
    return Math.ceil(this.millisecondsLeft / MILLISECONDS_PER_SECOND);
  }

  /** What tapping the button would pay right now, for showing on the button. */
  get bonusGoldIfCalledNow(): number {
    if (!this.isCountingDown) return 0;
    return earlyCallBonusGold(this.millisecondsLeft);
  }

  start(): void {
    this.state = COUNTDOWN_STATES.countingDown;
    this.millisecondsLeft = this.countdownMs;
  }

  /** Stops without starting a wave, for pausing out to the menu or losing mid-countdown. */
  cancel(): void {
    this.state = COUNTDOWN_STATES.idle;
    this.millisecondsLeft = 0;
  }

  tick(elapsedMs: number): WaveStart | null {
    const isIgnoredTick = !this.isCountingDown || !Number.isFinite(elapsedMs) || elapsedMs <= 0;
    if (isIgnoredTick) return null;
    this.millisecondsLeft = Math.max(0, this.millisecondsLeft - elapsedMs);
    if (this.millisecondsLeft > 0) return null;
    return this.finish({ reason: WAVE_START_REASONS.countdownEnded, bonusGold: 0 });
  }

  callEarly(): WaveStart | null {
    if (!this.isCountingDown) return null;
    return this.finish({ reason: WAVE_START_REASONS.calledEarly, bonusGold: earlyCallBonusGold(this.millisecondsLeft) });
  }

  private finish(waveStart: WaveStart): WaveStart {
    this.state = COUNTDOWN_STATES.finished;
    this.millisecondsLeft = 0;
    return Object.freeze(waveStart);
  }
}
