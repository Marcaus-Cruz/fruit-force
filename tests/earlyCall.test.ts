import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EARLY_CALL, WAVE_START_REASONS, WaveCountdown, earlyCallBonusGold } from '../src/systems/earlyCall.ts';

const SECOND_MS = 1_000;

describe('earlyCallBonusGold', () => {
  it('pays 1 gold per whole second left', () => assert.equal(earlyCallBonusGold(20 * SECOND_MS), 20));
  it('rounds part seconds down', () => assert.equal(earlyCallBonusGold(20.9 * SECOND_MS), 20));
  it('caps at the maximum', () => assert.equal(earlyCallBonusGold(45 * SECOND_MS), EARLY_CALL.maximumBonusGold));
  it('pays nothing with no time left', () => assert.equal(earlyCallBonusGold(0), 0));
  it('pays nothing for a negative or unreadable time', () => {
    assert.equal(earlyCallBonusGold(-5), 0);
    assert.equal(earlyCallBonusGold(Number.NaN), 0);
    assert.equal(earlyCallBonusGold(Number.POSITIVE_INFINITY), 0);
  });
});

describe('WaveCountdown', () => {
  it('starts the wave by itself when the time runs out, with no bonus', () => {
    const countdown = new WaveCountdown(3 * SECOND_MS);
    countdown.start();
    assert.equal(countdown.tick(2 * SECOND_MS), null);
    assert.deepEqual(countdown.tick(2 * SECOND_MS), { reason: WAVE_START_REASONS.countdownEnded, bonusGold: 0 });
    assert.equal(countdown.isCountingDown, false);
  });

  it('pays for the time left when called early', () => {
    const countdown = new WaveCountdown();
    countdown.start();
    countdown.tick(10 * SECOND_MS);
    assert.equal(countdown.bonusGoldIfCalledNow, 20);
    assert.deepEqual(countdown.callEarly(), { reason: WAVE_START_REASONS.calledEarly, bonusGold: 20 });
  });

  it('pays only once for two fast taps', () => {
    const countdown = new WaveCountdown();
    countdown.start();
    assert.notEqual(countdown.callEarly(), null);
    assert.equal(countdown.callEarly(), null);
  });

  it('starts nothing before it is started or after it is cancelled', () => {
    const countdown = new WaveCountdown();
    assert.equal(countdown.callEarly(), null);
    assert.equal(countdown.tick(60 * SECOND_MS), null);
    countdown.start();
    countdown.cancel();
    assert.equal(countdown.callEarly(), null);
    assert.equal(countdown.bonusGoldIfCalledNow, 0);
  });

  it('ignores zero, negative and unreadable frame times', () => {
    const countdown = new WaveCountdown(5 * SECOND_MS);
    countdown.start();
    [0, -16, Number.NaN].forEach((elapsedMs) => assert.equal(countdown.tick(elapsedMs), null));
    assert.equal(countdown.secondsLeft, 5);
  });

  it('falls back to the default length for an unusable one', () => {
    const countdown = new WaveCountdown(0);
    countdown.start();
    assert.equal(countdown.secondsLeft, EARLY_CALL.countdownMs / SECOND_MS);
  });
});
