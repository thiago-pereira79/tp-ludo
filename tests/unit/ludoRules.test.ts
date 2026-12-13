import {describe, expect, it} from 'vitest';
import {
  applyDiceRoll,
  applyMove,
  createInitialGameState,
  forfeitGame,
  getLegalMoves,
  validateInvariants,
} from '../../src/core/rules/ludoRules';
import {GameConfig, RULES_VERSION} from '../../src/types/game';

const BASE_CONFIG: GameConfig = {
  matchId: 'test-match',
  humanName: 'Tester',
  humanColor: 'red',
  difficulty: 3,
  rulesVersion: RULES_VERSION,
};

describe('Ludo Rules Engine (TP LUDO v1.0.0)', () => {
  it('initializes 16 pieces in base and requires a 6 to exit', () => {
    const state = createInitialGameState(BASE_CONFIG, 'red', 1000);
    expect(Object.keys(state.pieces)).toHaveLength(16);
    expect(validateInvariants(state)).toEqual([]);

    expect(getLegalMoves(state, 'red', 5)).toEqual([]);
    const movesOn6 = getLegalMoves(state, 'red', 6);
    expect(movesOn6).toHaveLength(4);
    expect(movesOn6[0].toStep).toBe(0);
    expect(movesOn6[0].isExitBase).toBe(true);
  });

  it('prevents two own pieces from sharing a non-safe main track square', () => {
    let state = createInitialGameState(BASE_CONFIG, 'red', 1000);
    state = {
      ...state,
      pieces: {
        ...state.pieces,
        'red-0': {...state.pieces['red-0'], step: 5, status: 'active'},
        'red-1': {...state.pieces['red-1'], step: 2, status: 'active'},
      },
    };
    const moves = getLegalMoves(state, 'red', 3);
    // red-1 moving 2 -> 5 would collide with red-0 on non-safe square 5
    expect(moves.some((m) => m.pieceId === 'red-1')).toBe(false);
    expect(moves.some((m) => m.pieceId === 'red-0')).toBe(true);
  });

  it('allows coexistence on safe squares and blocks captures there', () => {
    let state = createInitialGameState(BASE_CONFIG, 'red', 1000);
    // Global index 8 is a star safe square (Red step 8; Green step 47? Wait: Green 13+47=60%52=8)
    state = {
      ...state,
      pieces: {
        ...state.pieces,
        'green-0': {...state.pieces['green-0'], step: 47, status: 'active'}, // global 8
        'red-0': {...state.pieces['red-0'], step: 4, status: 'active'},
        'red-1': {...state.pieces['red-1'], step: 8, status: 'active'}, // already on global 8
      },
    };
    const moves = getLegalMoves(state, 'red', 4);
    const move0 = moves.find((m) => m.pieceId === 'red-0');
    expect(move0).toBeDefined();
    expect(move0!.landsOnSafeSquare).toBe(true);
    expect(move0!.capture).toBeNull();
  });

  it('captures an opponent on a non-safe square, returns them to base, and grants single extra turn', () => {
    let state = createInitialGameState(BASE_CONFIG, 'red', 1000);
    // Green step 1 -> global 14. Red step 10 -> rolling 4 lands on 14 (non-safe)
    state = {
      ...state,
      pieces: {
        ...state.pieces,
        'green-0': {...state.pieces['green-0'], step: 1, status: 'active'},
        'red-0': {...state.pieces['red-0'], step: 10, status: 'active'},
      },
    };

    state = applyDiceRoll(state, 4, 1001);
    expect(state.turn.legalMoves).toHaveLength(1);
    expect(state.turn.legalMoves[0].capture?.capturedPieceId).toBe('green-0');

    const after = applyMove(state, 'red-0', 1002);
    expect(after.pieces['green-0'].step).toBe(-1);
    expect(after.pieces['green-0'].status).toBe('base');
    expect(after.turn.activeColor).toBe('red'); // Extra turn granted
    expect(after.turn.pendingExtraTurn).toBe(true);
    expect(after.statsByColor.red.capturesMade).toBe(1);
    expect(after.statsByColor.green.capturesLost).toBe(1);
  });

  it('discards the third consecutive 6 while preserving previous moves in the turn', () => {
    let state = createInitialGameState(BASE_CONFIG, 'red', 1000);
    // Roll 1: 6 -> move red-0 out to 0
    state = applyDiceRoll(state, 6, 1001);
    state = applyMove(state, 'red-0', 1002);
    expect(state.turn.activeColor).toBe('red');
    expect(state.turn.consecutiveSixes).toBe(1);

    // Roll 2: 6 -> advance red-0 to 6
    state = applyDiceRoll(state, 6, 1003);
    state = applyMove(state, 'red-0', 1004);
    expect(state.turn.activeColor).toBe('red');
    expect(state.turn.consecutiveSixes).toBe(2);

    // Roll 3: 6 -> discarded, turn passes to green, red-0 stays at 6!
    state = applyDiceRoll(state, 6, 1005);
    expect(state.turn.activeColor).toBe('green');
    expect(state.pieces['red-0'].step).toBe(6);
    expect(state.statsByColor.red.tripleSixForfeits).toBe(1);
  });

  it('requires exact roll to finish at 56 and wins immediately when all 4 finish', () => {
    let state = createInitialGameState(BASE_CONFIG, 'red', 1000);
    state = {
      ...state,
      pieces: {
        ...state.pieces,
        'red-0': {...state.pieces['red-0'], step: 56, status: 'finished'},
        'red-1': {...state.pieces['red-1'], step: 56, status: 'finished'},
        'red-2': {...state.pieces['red-2'], step: 56, status: 'finished'},
        'red-3': {...state.pieces['red-3'], step: 54, status: 'home_stretch'},
      },
    };

    // Roll 3 overshoots 56 -> no legal moves, turn advances
    const afterOvershoot = applyDiceRoll(state, 3, 1001);
    expect(afterOvershoot.turn.activeColor).toBe('green');

    // Exact roll 2 finishes 4th piece and wins immediately
    const rolled2 = applyDiceRoll(state, 2, 1002);
    const won = applyMove(rolled2, 'red-3', 1003);
    expect(won.phase).toBe('GAME_OVER');
    expect(won.winnerColor).toBe('red');
    expect(won.pieces['red-3'].status).toBe('finished');
  });

  it('handles forfeit cleanly', () => {
    const state = createInitialGameState(BASE_CONFIG, 'red', 1000);
    const forfeited = forfeitGame(state, 2000);
    expect(forfeited.phase).toBe('GAME_OVER');
    expect(forfeited.forfeited).toBe(true);
    expect(forfeited.winnerColor).toBeNull();
  });
});
