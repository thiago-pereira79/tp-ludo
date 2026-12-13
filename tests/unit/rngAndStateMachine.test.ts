import {describe, expect, it} from 'vitest';
import {
  CryptoRandomSource,
  SeededRandomSource,
  analyzeDiceDistribution,
  rollDice,
} from '../../src/core/dice/rng';
import {
  assertPhaseTransition,
  canTransitionPhase,
} from '../../src/core/state-machine/gameStateMachine';

describe('Dice RNG and Explicit State Machine', () => {
  it('produces reproducible sequences with SeededRandomSource and valid bounds 1..6', () => {
    const rngA = new SeededRandomSource(42);
    const rngB = new SeededRandomSource(42);
    const seqA = Array.from({length: 50}, () => rollDice(rngA));
    const seqB = Array.from({length: 50}, () => rollDice(rngB));

    expect(seqA).toEqual(seqB);
    for (const val of seqA) {
      expect(val).toBeGreaterThanOrEqual(1);
      expect(val).toBeLessThanOrEqual(6);
    }
  });

  it('produces unbiased distribution via CryptoRandomSource across 6000 rolls', () => {
    const cryptoRng = new CryptoRandomSource();
    const counts: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 6000; i += 1) {
      const val = rollDice(cryptoRng);
      expect(val).toBeGreaterThanOrEqual(1);
      expect(val).toBeLessThanOrEqual(6);
      counts[val - 1] += 1;
    }
    const analysis = analyzeDiceDistribution(counts);
    expect(analysis.totalRolls).toBe(6000);
    // 5 degrees of freedom chi-square critical value at p=0.001 is 20.52; unbiased RNG stays well below
    expect(analysis.chiSquare).toBeLessThan(25);
  });

  it('enforces valid finite state machine transitions', () => {
    expect(canTransitionPhase('WAITING_DICE_ROLL', 'ROLLING_DICE')).toBe(true);
    expect(canTransitionPhase('SELECTING_PIECE', 'MOVING_PIECE')).toBe(true);
    expect(canTransitionPhase('GAME_OVER', 'ROLLING_DICE')).toBe(false);
    expect(() => assertPhaseTransition('GAME_OVER', 'MOVING_PIECE')).toThrow();
  });
});
