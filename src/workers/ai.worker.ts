import {computeBotDecision} from '../ai/algorithms/botDecisionEngine';
import {SeededRandomSource, pickStartingPlayer, rollDice} from '../core/dice/rng';
import {
  applyAIDecision,
  applyDiceRoll,
  createInitialGameState,
  difficultyToAlgorithm,
} from '../core/rules/ludoRules';
import {
  AIDecision,
  AIDifficulty,
  AIPersonalityId,
  GameConfig,
  GameState,
  LabBotSlotConfig,
  LabExperimentResult,
  PLAYER_COLORS_CLOCKWISE,
  Player,
  PlayerColor,
  RULES_VERSION,
} from '../types/game';

export type AIWorkerRequest =
  | {
      type: 'DECIDE_MOVE';
      requestId: string;
      state: GameState;
      personality: AIPersonalityId;
      difficulty: AIDifficulty;
      botId: string;
      botName: string;
      simulationBudget?: number;
      timeBudgetMs?: number;
    }
  | {
      type: 'RUN_LAB_SIMULATION';
      requestId: string;
      experimentId: string;
      seed: number;
      matchesCount: number;
      slots: Record<PlayerColor, LabBotSlotConfig>;
      simulationBudget?: number;
    }
  | {
      type: 'CANCEL';
      requestId: string;
    };

export type AIWorkerResponse =
  | {
      type: 'MOVE_DECISION';
      requestId: string;
      decision: AIDecision;
    }
  | {
      type: 'LAB_PROGRESS';
      requestId: string;
      completed: number;
      total: number;
    }
  | {
      type: 'LAB_COMPLETE';
      requestId: string;
      result: LabExperimentResult;
    }
  | {
      type: 'ERROR';
      requestId: string;
      message: string;
    };

const cancelledRequests = new Set<string>();

function createLabPlayers(
  slots: Record<PlayerColor, LabBotSlotConfig>,
): Record<PlayerColor, Player> {
  const players = {} as Record<PlayerColor, Player>;
  PLAYER_COLORS_CLOCKWISE.forEach((color, idx) => {
    const slot = slots[color];
    const capName = slot.personality.charAt(0).toUpperCase() + slot.personality.slice(1);
    players[color] = {
      id: `lab-${color}-${slot.personality}`,
      kind: 'bot',
      name: `${capName} (${color})`,
      personality: slot.personality,
      difficulty: slot.difficulty,
      algorithm: difficultyToAlgorithm(slot.difficulty),
      color,
      seatIndex: idx as 0 | 1 | 2 | 3,
    };
  });
  return players;
}

self.onmessage = (event: MessageEvent<AIWorkerRequest>) => {
  const msg = event.data;

  if (msg.type === 'CANCEL') {
    cancelledRequests.add(msg.requestId);
    return;
  }

  if (msg.type === 'DECIDE_MOVE') {
    try {
      const decision = computeBotDecision(msg.state, {
        personality: msg.personality,
        difficulty: msg.difficulty,
        botId: msg.botId,
        botName: msg.botName,
        simulationBudget: msg.simulationBudget,
        timeBudgetMs: msg.timeBudgetMs,
        isCancelled: () => cancelledRequests.has(msg.requestId),
      });
      if (!cancelledRequests.has(msg.requestId)) {
        const res: AIWorkerResponse = {
          type: 'MOVE_DECISION',
          requestId: msg.requestId,
          decision,
        };
        self.postMessage(res);
      }
    } catch (err) {
      const res: AIWorkerResponse = {
        type: 'ERROR',
        requestId: msg.requestId,
        message: err instanceof Error ? err.message : 'Worker decision failed',
      };
      self.postMessage(res);
    } finally {
      cancelledRequests.delete(msg.requestId);
    }
    return;
  }

  if (msg.type === 'RUN_LAB_SIMULATION') {
    const t0 = performance.now();
    const matchRng = new SeededRandomSource(msg.seed);
    const aiRng = new SeededRandomSource(msg.seed ^ 0x5f3759df);
    const winsByColor: Record<PlayerColor, number> = {
      red: 0,
      green: 0,
      yellow: 0,
      blue: 0,
    };
    const capturesByColor: Record<PlayerColor, number> = {
      red: 0,
      green: 0,
      yellow: 0,
      blue: 0,
    };
    const diceDistribution: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];
    let totalTurns = 0;
    let completed = 0;
    let cancelled = false;

    const customPlayers = createLabPlayers(msg.slots);
    const cappedMatches = Math.min(Math.max(1, msg.matchesCount), 100);

    try {
      for (let m = 0; m < cappedMatches; m += 1) {
        if (cancelledRequests.has(msg.requestId)) {
          cancelled = true;
          break;
        }

        const config: GameConfig = {
          matchId: `${msg.experimentId}-m${m}`,
          humanName: 'Lab',
          humanColor: 'red',
          difficulty: msg.slots.red.difficulty,
          rulesVersion: RULES_VERSION,
        };

        const starter = pickStartingPlayer(matchRng);
        let sim = createInitialGameState(config, starter, Date.now(), customPlayers);
        let safetySteps = 0;
        const maxStepsPerMatch = 3000;

        while (sim.winnerColor === null && !sim.forfeited && safetySteps < maxStepsPerMatch) {
          safetySteps += 1;
          if (!sim.turn.hasRolledThisSubturn) {
            const d = rollDice(matchRng);
            sim = applyDiceRoll(sim, d, sim.lastUpdatedAt + 1);
            if (sim.winnerColor !== null) break;
          }

          if (sim.turn.legalMoves.length === 0) {
            continue;
          }

          const activeColor = sim.turn.activeColor;
          const slot = msg.slots[activeColor];
          const decision = computeBotDecision(sim, {
            personality: slot.personality,
            difficulty: slot.difficulty,
            botId: `lab-${activeColor}`,
            botName: slot.personality,
            rng: aiRng,
            simulationBudget: msg.simulationBudget ?? (slot.difficulty >= 4 ? 32 : undefined),
            timeBudgetMs: 120,
            isCancelled: () => cancelledRequests.has(msg.requestId),
          });
          sim = applyAIDecision(sim, decision, sim.lastUpdatedAt + 1);
        }

        if (sim.winnerColor) {
          winsByColor[sim.winnerColor] += 1;
        }
        totalTurns += sim.turn.turnNumber;
        for (const c of PLAYER_COLORS_CLOCKWISE) {
          capturesByColor[c] += sim.statsByColor[c].capturesMade;
          for (let f = 0; f < 6; f += 1) {
            diceDistribution[f] += sim.statsByColor[c].diceCounts[f];
          }
        }

        completed += 1;
        if (completed % 2 === 0 || completed === cappedMatches) {
          const prog: AIWorkerResponse = {
            type: 'LAB_PROGRESS',
            requestId: msg.requestId,
            completed,
            total: cappedMatches,
          };
          self.postMessage(prog);
        }
      }

      const result: LabExperimentResult = {
        id: msg.experimentId,
        createdAt: Date.now(),
        seed: msg.seed,
        matchesRequested: cappedMatches,
        matchesCompleted: completed,
        cancelled,
        slots: msg.slots,
        winsByColor,
        avgTurns: completed > 0 ? Number((totalTurns / completed).toFixed(1)) : 0,
        capturesByColor,
        diceDistribution,
        totalDurationMs: Math.round(performance.now() - t0),
      };

      const done: AIWorkerResponse = {
        type: 'LAB_COMPLETE',
        requestId: msg.requestId,
        result,
      };
      self.postMessage(done);
    } catch (err) {
      const res: AIWorkerResponse = {
        type: 'ERROR',
        requestId: msg.requestId,
        message: err instanceof Error ? err.message : 'Lab simulation failed',
      };
      self.postMessage(res);
    } finally {
      cancelledRequests.delete(msg.requestId);
    }
  }
};
