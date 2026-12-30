import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { starsForOutcome } from '../src/systems/stars.ts';

const ORCHARD_STARTING_LIVES = 20;
const wonWith = (livesLeft: number) => starsForOutcome({ hasWon: true, livesLeft, startingLives: ORCHARD_STARTING_LIVES });

describe('starsForOutcome on The Orchard (20 lives)', () => {
  it('gives 3 stars from 18 lives up', () => [20, 18].forEach((lives) => assert.equal(wonWith(lives), 3)));
  it('gives 2 stars from 6 to 17 lives', () => [17, 6].forEach((lives) => assert.equal(wonWith(lives), 2)));
  it('gives 1 star from 1 to 5 lives', () => [5, 1].forEach((lives) => assert.equal(wonWith(lives), 1)));
  it('gives nothing for a loss', () =>
    assert.equal(starsForOutcome({ hasWon: false, livesLeft: 20, startingLives: ORCHARD_STARTING_LIVES }), 0));
  it('gives nothing for unusable numbers', () => {
    assert.equal(starsForOutcome({ hasWon: true, livesLeft: 10, startingLives: 0 }), 0);
    assert.equal(starsForOutcome({ hasWon: true, livesLeft: Number.NaN, startingLives: 20 }), 0);
  });
  it('treats more lives than the start as a full set', () => assert.equal(wonWith(25), 3));
});
