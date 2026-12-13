import {PLAYER_COLORS_CLOCKWISE, PlayerColor} from '../../types/game';

export interface RandomSource {
  /** Returns an integer in [0, maxExclusive - 1] without modulo bias. */
  nextInt(maxExclusive: number): number;
  /** Returns a float in [0, 1). */
  nextFloat(): number;
}

/**
 * Cryptographically strong, unbiased random source using Web Crypto API
 * with rejection sampling to eliminate modulo bias completely.
 */
export class CryptoRandomSource implements RandomSource {
  nextInt(maxExclusive: number): number {
    if (maxExclusive <= 0 || !Number.isInteger(maxExclusive)) {
      throw new Error(`Invalid maxExclusive: ${maxExclusive}`);
    }
    if (maxExclusive === 1) {
      return 0;
    }

    const cryptoObj = globalThis.crypto;
    if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
      throw new Error('Web Crypto API is unavailable in this environment.');
    }

    const range = 0x100000000;
    const limit = Math.floor(range / maxExclusive) * maxExclusive;
    const buf = new Uint32Array(1);

    while (true) {
      cryptoObj.getRandomValues(buf);
      const val = buf[0];
      if (val < limit) {
        return val % maxExclusive;
      }
    }
  }

  nextFloat(): number {
    const val = this.nextInt(0x10000000);
    return val / 0x10000000;
  }
}

/**
 * Deterministic PRNG (Mulberry32) used exclusively for unit tests,
 * reproducible AI Lab benchmarks, and isolated AI rollout simulations.
 */
export class SeededRandomSource implements RandomSource {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0 || 0x9e3779b9;
  }

  private nextUint32(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(maxExclusive: number): number {
    if (maxExclusive <= 0 || !Number.isInteger(maxExclusive)) {
      throw new Error(`Invalid maxExclusive: ${maxExclusive}`);
    }
    if (maxExclusive === 1) {
      return 0;
    }

    const range = 0x100000000;
    const limit = Math.floor(range / maxExclusive) * maxExclusive;

    while (true) {
      const val = this.nextUint32();
      if (val < limit) {
        return val % maxExclusive;
      }
    }
  }

  nextFloat(): number {
    return this.nextUint32() / 0x100000000;
  }
}

export const defaultCryptoRng = new CryptoRandomSource();

export function rollDice(rng: RandomSource = defaultCryptoRng): 1 | 2 | 3 | 4 | 5 | 6 {
  return (rng.nextInt(6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
}

export function pickStartingPlayer(rng: RandomSource = defaultCryptoRng): PlayerColor {
  const idx = rng.nextInt(PLAYER_COLORS_CLOCKWISE.length);
  return PLAYER_COLORS_CLOCKWISE[idx];
}

export interface DiceDistributionAnalysis {
  readonly totalRolls: number;
  readonly counts: readonly [number, number, number, number, number, number];
  readonly percentages: readonly [number, number, number, number, number, number];
  readonly expectedPerFace: number;
  readonly chiSquare: number;
  readonly maxDeviationPct: number;
}

export function analyzeDiceDistribution(
  counts: readonly [number, number, number, number, number, number],
): DiceDistributionAnalysis {
  const totalRolls = counts.reduce((acc, c) => acc + c, 0);
  if (totalRolls === 0) {
    return {
      totalRolls: 0,
      counts,
      percentages: [0, 0, 0, 0, 0, 0],
      expectedPerFace: 0,
      chiSquare: 0,
      maxDeviationPct: 0,
    };
  }

  const expectedPerFace = totalRolls / 6;
  const percentages = counts.map((c) => (c / totalRolls) * 100) as unknown as readonly [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const chiSquare = counts.reduce(
    (sum, c) => sum + Math.pow(c - expectedPerFace, 2) / expectedPerFace,
    0,
  );
  const maxDeviationPct = Math.max(
    ...percentages.map((p) => Math.abs(p - 100 / 6)),
  );

  return {
    totalRolls,
    counts,
    percentages,
    expectedPerFace,
    chiSquare,
    maxDeviationPct,
  };
}
