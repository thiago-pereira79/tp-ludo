import {describe, expect, it} from 'vitest';
import {
  BASE_YARD_COORDS,
  FINISH_GOAL_COORDS,
  HOME_STRETCH_COORDS,
  MAIN_TRACK_COORDS,
  SAFE_TRACK_INDICES,
  START_TRACK_INDEX,
  getCoordForStep,
  getGlobalTrackIndex,
  isSafeGlobalIndex,
} from '../../src/core/board/boardMap';
import {PLAYER_COLORS_CLOCKWISE} from '../../src/types/game';

describe('Board geometry and 15x15 coordinate mapping', () => {
  it('defines exactly 52 unique main track coordinates within 0..14', () => {
    expect(MAIN_TRACK_COORDS).toHaveLength(52);
    const seen = new Set<string>();
    for (const pos of MAIN_TRACK_COORDS) {
      expect(pos.row).toBeGreaterThanOrEqual(0);
      expect(pos.row).toBeLessThanOrEqual(14);
      expect(pos.col).toBeGreaterThanOrEqual(0);
      expect(pos.col).toBeLessThanOrEqual(14);
      const key = `${pos.row},${pos.col}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it('spaces the four start indices cleanly by 13 steps', () => {
    expect(START_TRACK_INDEX.red).toBe(0);
    expect(START_TRACK_INDEX.green).toBe(13);
    expect(START_TRACK_INDEX.yellow).toBe(26);
    expect(START_TRACK_INDEX.blue).toBe(39);
  });

  it('defines 8 safe squares including all 4 start cells and 4 star cells', () => {
    expect(SAFE_TRACK_INDICES).toHaveLength(8);
    for (const color of PLAYER_COLORS_CLOCKWISE) {
      expect(isSafeGlobalIndex(START_TRACK_INDEX[color])).toBe(true);
    }
  });

  it('maps each color home stretch (51..55) exclusively and disjointly', () => {
    const allStretch = new Set<string>();
    for (const color of PLAYER_COLORS_CLOCKWISE) {
      expect(HOME_STRETCH_COORDS[color]).toHaveLength(5);
      expect(BASE_YARD_COORDS[color]).toHaveLength(4);
      expect(FINISH_GOAL_COORDS[color]).toBeDefined();
      for (const pos of HOME_STRETCH_COORDS[color]) {
        const key = `${pos.row},${pos.col}`;
        expect(allStretch.has(key)).toBe(false);
        allStretch.add(key);
      }
    }
  });

  it('maps relative steps 0..50 to main track and 51..56 to null global index', () => {
    expect(getGlobalTrackIndex('red', -1)).toBeNull();
    expect(getGlobalTrackIndex('red', 0)).toBe(0);
    expect(getGlobalTrackIndex('red', 50)).toBe(50);
    expect(getGlobalTrackIndex('red', 51)).toBeNull();

    // Green step 50 wraps cleanly to index 11 (row 0, col 7) before Green home stretch (row 1, col 7)
    expect(getGlobalTrackIndex('green', 50)).toBe(11);
    expect(getCoordForStep('green', 0, 50)).toEqual({row: 0, col: 7});
    expect(getCoordForStep('green', 0, 51)).toEqual({row: 1, col: 7});
  });
});
