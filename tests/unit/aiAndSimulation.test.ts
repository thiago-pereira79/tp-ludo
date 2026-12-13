import {describe, expect, it} from 'vitest';
import {computeBotDecision} from '../../src/ai/algorithms/botDecisionEngine';
import {SeededRandomSource, pickStartingPlayer, rollDice} from '../../src/core/dice/rng';
import {
  applyAIDecision,
  applyDiceRoll,
  createInitialGameState,
  difficultyToAlgorithm,
  validateInvariants,
} from '../../src/core/rules/ludoRules';
import {
  AIDifficulty,
  GameConfig,
  PLAYER_COLORS_CLOCKWISE,
  Player,
  PlayerColor,
  RULES_VERSION,
} from '../../src/types/game';

describe('AI Algorithms (Levels 1..5) and Full-Match Invariants', () => {
  it('returns legal moves and truthful explainability metadata across all 5 levels', () => {
    const rng = new SeededRandomSource(12345);
    let state = createInitialGameState(
      {
        matchId: 'ai-unit',
        humanName: 'Tester',
        humanColor: 'blue',
        difficulty: 3,
        rulesVersion: RULES_VERSION,
      },
      'red',
      1000,
    );
    state = {
      ...state,
      pieces: {
        ...state.pieces,
        'red-0': {...state.pieces['red-0'], step: 10, status: 'active'},
        'red-1': {...state.pieces['red-1'], step: 3, status: 'active'},
        'green-0': {...state.pieces['green-0'], step: 1, status: 'active'}, // at global 14 -> Red step 14
      },
    };
    state = applyDiceRoll(state, 4, 1001);

    for (const lvl of [1, 2, 3, 4, 5] as AIDifficulty[]) {
      const decision = computeBotDecision(state, {
        personality: 'atlas',
        difficulty: lvl,
        botId: 'bot-atlas',
        botName: 'Atlas',
        rng,
        simulationBudget: lvl >= 4 ? 24 : undefined,
        timeBudgetMs: 150,
      });

      expect(state.turn.legalMoves.some((m) => m.pieceId === decision.move.pieceId)).toBe(true);
      expect(decision.explanation.algorithm).toBe(difficultyToAlgorithm(lvl));
      expect(decision.explanation.processingTimeMs).toBeGreaterThan(0);

      if (lvl === 1) {
        expect(decision.explanation.usesStrategicEvaluation).toBe(false);
        expect(decision.explanation.winEstimate).toBeNull();
      } else {
        expect(decision.explanation.usesStrategicEvaluation).toBe(true);
        // Atlas on Levels 2 & 3 strongly prioritizes capturing green-0 at step 14
        if (lvl <= 3) {
          expect(decision.move.pieceId).toBe('red-0');
          expect(decision.move.capture?.capturedPieceId).toBe('green-0');
        }
      }
    }
  });

  it('completes full 4-bot stochastic matches cleanly with zero invariant violations', () => {
    const matchRng = new SeededRandomSource(987654);
    const aiRng = new SeededRandomSource(456789);
    const customPlayers = {} as Record<PlayerColor, Player>;

    PLAYER_COLORS_CLOCKWISE.forEach((c, i) => {
      const diff = ((i % 3) + 1) as AIDifficulty;
      customPlayers[c] = {
        id: `sim-${c}`,
        kind: 'bot',
        name: `Bot-${c}`,
        personality: i === 0 ? 'atlas' : i === 1 ? 'nexus' : 'orion',
        difficulty: diff,
        algorithm: difficultyToAlgorithm(diff),
        color: c,
        seatIndex: i as 0 | 1 | 2 | 3,
      };
    });

    const config: GameConfig = {
      matchId: 'full-sim-1',
      humanName: 'Sim',
      humanColor: 'red',
      difficulty: 3,
      rulesVersion: RULES_VERSION,
    };

    let state = createInitialGameState(config, pickStartingPlayer(matchRng), 1000, customPlayers);
    let steps = 0;

    while (state.winnerColor === null && steps < 4000) {
      steps += 1;
      if (!state.turn.hasRolledThisSubturn) {
        const d = rollDice(matchRng);
        state = applyDiceRoll(state, d, 1000 + steps);
        expect(validateInvariants(state)).toEqual([]);
        if (state.winnerColor !== null) break;
      }

      if (state.turn.legalMoves.length === 0) continue;

      const bot = state.players[state.turn.activeColor];
      if (bot.kind !== 'bot') throw new Error('Expected bot player');
      const decision = computeBotDecision(state, {
        personality: bot.personality,
        difficulty: bot.difficulty,
        botId: bot.id,
        botName: bot.name,
        rng: aiRng,
      });
      state = applyAIDecision(state, decision, 1000 + steps);
      expect(validateInvariants(state)).toEqual([]);
    }

    expect(state.winnerColor).not.toBeNull();
    expect(state.phase).toBe('GAME_OVER');
  });
});
