import {BoardPosition, Piece, PlayerColor} from '../../types/game';

/**
 * 15x15 classic Ludo grid coordinate map.
 * Single source of truth shared between the Game Engine and SVG Renderer.
 *
 * Clockwise main track indices 0..51:
 *   0  = Red Start    (row 6, col 1)
 *   8  = Top Star     (row 2, col 6)
 *   13 = Green Start  (row 1, col 8)
 *   21 = Right Star   (row 6, col 12)
 *   26 = Yellow Start (row 8, col 13)
 *   34 = Bottom Star  (row 12, col 8)
 *   39 = Blue Start   (row 13, col 6)
 *   47 = Left Star    (row 8, col 2)
 */
export const MAIN_TRACK_COORDS: readonly BoardPosition[] = [
  // 0..4: Red arm top row moving right
  {row: 6, col: 1}, // 0: RED START (SAFE)
  {row: 6, col: 2},
  {row: 6, col: 3},
  {row: 6, col: 4},
  {row: 6, col: 5},
  // 5..10: Top arm left col moving up
  {row: 5, col: 6},
  {row: 4, col: 6},
  {row: 3, col: 6},
  {row: 2, col: 6}, // 8: STAR SAFE
  {row: 1, col: 6},
  {row: 0, col: 6},
  // 11..12: Top bridge
  {row: 0, col: 7}, // 11: Green entry turn cell
  {row: 0, col: 8},
  // 13..17: Top arm right col moving down
  {row: 1, col: 8}, // 13: GREEN START (SAFE)
  {row: 2, col: 8},
  {row: 3, col: 8},
  {row: 4, col: 8},
  {row: 5, col: 8},
  // 18..23: Right arm top row moving right
  {row: 6, col: 9},
  {row: 6, col: 10},
  {row: 6, col: 11},
  {row: 6, col: 12}, // 21: STAR SAFE
  {row: 6, col: 13},
  {row: 6, col: 14},
  // 24..25: Right bridge
  {row: 7, col: 14}, // 24: Yellow entry turn cell
  {row: 8, col: 14},
  // 26..30: Right arm bottom row moving left
  {row: 8, col: 13}, // 26: YELLOW START (SAFE)
  {row: 8, col: 12},
  {row: 8, col: 11},
  {row: 8, col: 10},
  {row: 8, col: 9},
  // 31..36: Bottom arm right col moving down
  {row: 9, col: 8},
  {row: 10, col: 8},
  {row: 11, col: 8},
  {row: 12, col: 8}, // 34: STAR SAFE
  {row: 13, col: 8},
  {row: 14, col: 8},
  // 37..38: Bottom bridge
  {row: 14, col: 7}, // 37: Blue entry turn cell
  {row: 14, col: 6},
  // 39..43: Bottom arm left col moving up
  {row: 13, col: 6}, // 39: BLUE START (SAFE)
  {row: 12, col: 6},
  {row: 11, col: 6},
  {row: 10, col: 6},
  {row: 9, col: 6},
  // 44..49: Left arm bottom row moving left
  {row: 8, col: 5},
  {row: 8, col: 4},
  {row: 8, col: 3},
  {row: 8, col: 2}, // 47: STAR SAFE
  {row: 8, col: 1},
  {row: 8, col: 0},
  // 50..51: Left bridge
  {row: 7, col: 0}, // 50: Red entry turn cell
  {row: 6, col: 0},
] as const;

export const START_TRACK_INDEX: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const SAFE_TRACK_INDICES: readonly number[] = [0, 8, 13, 21, 26, 34, 39, 47] as const;
export const STAR_SAFE_INDICES: readonly number[] = [8, 21, 34, 47] as const;

export const HOME_STRETCH_COORDS: Record<PlayerColor, readonly BoardPosition[]> = {
  red: [
    {row: 7, col: 1},
    {row: 7, col: 2},
    {row: 7, col: 3},
    {row: 7, col: 4},
    {row: 7, col: 5},
  ],
  green: [
    {row: 1, col: 7},
    {row: 2, col: 7},
    {row: 3, col: 7},
    {row: 4, col: 7},
    {row: 5, col: 7},
  ],
  yellow: [
    {row: 7, col: 13},
    {row: 7, col: 12},
    {row: 7, col: 11},
    {row: 7, col: 10},
    {row: 7, col: 9},
  ],
  blue: [
    {row: 13, col: 7},
    {row: 12, col: 7},
    {row: 11, col: 7},
    {row: 10, col: 7},
    {row: 9, col: 7},
  ],
};

export const BASE_YARD_COORDS: Record<PlayerColor, readonly BoardPosition[]> = {
  red: [
    {row: 1.75, col: 1.75},
    {row: 1.75, col: 3.25},
    {row: 3.25, col: 1.75},
    {row: 3.25, col: 3.25},
  ],
  green: [
    {row: 1.75, col: 10.75},
    {row: 1.75, col: 12.25},
    {row: 3.25, col: 10.75},
    {row: 3.25, col: 12.25},
  ],
  yellow: [
    {row: 10.75, col: 10.75},
    {row: 10.75, col: 12.25},
    {row: 12.25, col: 10.75},
    {row: 12.25, col: 12.25},
  ],
  blue: [
    {row: 10.75, col: 1.75},
    {row: 10.75, col: 3.25},
    {row: 12.25, col: 1.75},
    {row: 12.25, col: 3.25},
  ],
};

export const FINISH_GOAL_COORDS: Record<PlayerColor, BoardPosition> = {
  red: {row: 7, col: 6.28},
  green: {row: 6.28, col: 7},
  yellow: {row: 7, col: 7.72},
  blue: {row: 7.72, col: 7},
};

export const MAX_RELATIVE_STEP = 56;
export const LAST_SHARED_STEP = 50;
export const HOME_STRETCH_START_STEP = 51;
export const HOME_STRETCH_END_STEP = 55;

/**
 * Converts a color's relative step (0..50) to the global 0..51 track index.
 * Returns null if the piece is in base (-1), home stretch (51..55), or finished (56).
 */
export function getGlobalTrackIndex(color: PlayerColor, step: number): number | null {
  if (step < 0 || step > LAST_SHARED_STEP) {
    return null;
  }
  return (START_TRACK_INDEX[color] + step) % 52;
}

export function isSafeGlobalIndex(globalIndex: number): boolean {
  return SAFE_TRACK_INDICES.includes(globalIndex);
}

export function isSafeStepForColor(color: PlayerColor, step: number): boolean {
  if (step >= HOME_STRETCH_START_STEP) {
    return true;
  }
  const idx = getGlobalTrackIndex(color, step);
  return idx !== null && isSafeGlobalIndex(idx);
}

/**
 * Resolves the exact board grid coordinate (row, col in 0..14 cell units) for a piece at any step.
 */
export function getCoordForStep(
  color: PlayerColor,
  pieceIndex: 0 | 1 | 2 | 3,
  step: number,
): BoardPosition {
  if (step < 0) {
    return BASE_YARD_COORDS[color][pieceIndex];
  }
  if (step <= LAST_SHARED_STEP) {
    const globalIdx = (START_TRACK_INDEX[color] + step) % 52;
    return MAIN_TRACK_COORDS[globalIdx];
  }
  if (step <= HOME_STRETCH_END_STEP) {
    return HOME_STRETCH_COORDS[color][step - HOME_STRETCH_START_STEP];
  }
  return FINISH_GOAL_COORDS[color];
}

export function getPieceBoardCoord(piece: Piece): BoardPosition {
  return getCoordForStep(piece.color, piece.index, piece.step);
}

/**
 * Generates cell-by-cell waypoints between fromStep and toStep for smooth step-by-step animation.
 */
export function getStepPath(
  color: PlayerColor,
  pieceIndex: 0 | 1 | 2 | 3,
  fromStep: number,
  toStep: number,
): BoardPosition[] {
  if (fromStep < 0 && toStep === 0) {
    return [getCoordForStep(color, pieceIndex, 0)];
  }
  const path: BoardPosition[] = [];
  for (let s = fromStep + 1; s <= toStep; s += 1) {
    path.push(getCoordForStep(color, pieceIndex, s));
  }
  return path;
}
