import {applyDiceRoll, applyMove, createInitialGameState} from '../../core/rules/ludoRules';
import {AIPersonalityId, GameState, RULES_VERSION} from '../../types/game';

/**
 * Maps stored bot names (including legacy Atlas/Nexus/Orion saves) to the friendly character names.
 */
export function resolveBotDisplayName(
  personality: AIPersonalityId,
  fallbackName?: string,
): string {
  switch (personality) {
    case 'atlas':
      return 'Pedro';
    case 'nexus':
      return 'Júlia';
    case 'orion':
      return 'Lucas';
    default:
      return fallbackName ?? 'Bot';
  }
}

export function buildTutorialState(stepIndex: number): GameState {
  let state = createInitialGameState(
    {
      matchId: 'tutorial-sandbox',
      humanName: 'Tutorial',
      humanColor: 'red',
      difficulty: 2,
      rulesVersion: RULES_VERSION,
      isTutorial: true,
    },
    'red',
    1,
  );

  if (stepIndex >= 1) {
    // Roll 6 to exit base onto start square (step 0)
    state = applyDiceRoll(state, 6, 2);
    state = applyMove(state, 'red-0', 3);
  }

  if (stepIndex >= 2) {
    // Rolling 6 kept Red's extra turn; advance 6 then roll 2 to land on Safe Star square (step 8)
    state = applyDiceRoll(state, 6, 4);
    state = applyMove(state, 'red-0', 5);
    state = applyDiceRoll(state, 2, 6);
    state = applyMove(state, 'red-0', 7);
  }

  if (stepIndex >= 3) {
    // Prepare Red turn and place opponent green-0 on global square 14 (Red step 14)
    state = {
      ...state,
      phase: 'WAITING_DICE_ROLL',
      turn: {
        ...state.turn,
        activeColor: 'red',
        consecutiveSixes: 0,
        lastDiceRoll: null,
        legalMoves: [],
        hasRolledThisSubturn: false,
      },
      pieces: {
        ...state.pieces,
        'green-0': {
          id: 'green-0',
          color: 'green',
          index: 0,
          step: 1, // global (13 + 1) % 52 = 14
          status: 'active',
        },
      },
    };
    state = applyDiceRoll(state, 6, 8);
    state = applyMove(state, 'red-0', 9);
  }

  if (stepIndex >= 4) {
    // Place red-0 on home stretch step 53 and roll exact 3 to finish (step 56)
    state = {
      ...state,
      phase: 'WAITING_DICE_ROLL',
      turn: {
        ...state.turn,
        activeColor: 'red',
        consecutiveSixes: 0,
        lastDiceRoll: null,
        legalMoves: [],
        hasRolledThisSubturn: false,
      },
      pieces: {
        ...state.pieces,
        'red-0': {
          id: 'red-0',
          color: 'red',
          index: 0,
          step: 53,
          status: 'home_stretch',
        },
      },
    };
    state = applyDiceRoll(state, 3, 10);
    state = applyMove(state, 'red-0', 11);
  }

  return state;
}
