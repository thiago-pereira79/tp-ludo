import {GamePhase} from '../../types/game';

/**
 * Explicit formal state machine transition table.
 * Prevents duplicate clicks, out-of-turn moves, and inconsistent phase transitions.
 */
export const ALLOWED_PHASE_TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  IDLE: ['GAME_SETUP', 'GAME_STARTING', 'WAITING_DICE_ROLL', 'AI_THINKING'],
  GAME_SETUP: ['GAME_STARTING', 'IDLE'],
  GAME_STARTING: ['WAITING_TURN', 'WAITING_DICE_ROLL', 'AI_THINKING'],
  WAITING_TURN: ['WAITING_DICE_ROLL', 'AI_THINKING', 'PAUSED', 'GAME_OVER'],
  WAITING_DICE_ROLL: ['ROLLING_DICE', 'PAUSED', 'GAME_OVER'],
  ROLLING_DICE: ['VALIDATING_MOVES', 'PAUSED', 'GAME_OVER'],
  VALIDATING_MOVES: [
    'SELECTING_PIECE',
    'AI_THINKING',
    'EXTRA_TURN',
    'TURN_END',
    'WAITING_DICE_ROLL',
    'PAUSED',
    'GAME_OVER',
  ],
  SELECTING_PIECE: ['MOVING_PIECE', 'PAUSED', 'GAME_OVER'],
  AI_THINKING: ['ROLLING_DICE', 'MOVING_PIECE', 'EXTRA_TURN', 'TURN_END', 'PAUSED', 'GAME_OVER'],
  MOVING_PIECE: ['RESOLVING_MOVE', 'CAPTURING_PIECE', 'PAUSED', 'GAME_OVER'],
  RESOLVING_MOVE: [
    'CAPTURING_PIECE',
    'EXTRA_TURN',
    'TURN_END',
    'WAITING_DICE_ROLL',
    'AI_THINKING',
    'PAUSED',
    'GAME_OVER',
  ],
  CAPTURING_PIECE: ['EXTRA_TURN', 'WAITING_DICE_ROLL', 'AI_THINKING', 'PAUSED', 'GAME_OVER'],
  EXTRA_TURN: ['WAITING_DICE_ROLL', 'AI_THINKING', 'PAUSED', 'GAME_OVER'],
  TURN_END: ['WAITING_TURN', 'WAITING_DICE_ROLL', 'AI_THINKING', 'PAUSED', 'GAME_OVER'],
  PAUSED: [
    'WAITING_TURN',
    'WAITING_DICE_ROLL',
    'ROLLING_DICE',
    'VALIDATING_MOVES',
    'SELECTING_PIECE',
    'AI_THINKING',
    'MOVING_PIECE',
    'RESOLVING_MOVE',
    'CAPTURING_PIECE',
    'EXTRA_TURN',
    'TURN_END',
    'GAME_OVER',
  ],
  GAME_OVER: ['IDLE', 'GAME_SETUP', 'GAME_STARTING'],
};

export function canTransitionPhase(from: GamePhase, to: GamePhase): boolean {
  if (from === to) return true;
  return ALLOWED_PHASE_TRANSITIONS[from].includes(to);
}

export function assertPhaseTransition(from: GamePhase, to: GamePhase): GamePhase {
  if (!canTransitionPhase(from, to)) {
    throw new Error(`Invalid game state machine transition: ${from} -> ${to}`);
  }
  return to;
}
