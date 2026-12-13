import {RandomSource, SeededRandomSource, rollDice} from '../../core/dice/rng';
import {
  applyDiceRoll,
  applyMove,
  difficultyToAlgorithm,
} from '../../core/rules/ludoRules';
import {
  AIAlgorithm,
  AIDecision,
  AIDifficulty,
  AIExplanation,
  AIPersonalityId,
  GameState,
  LegalMove,
  MoveEvaluation,
  PlayerColor,
} from '../../types/game';
import {
  calculateCaptureRiskAtTrackIndex,
  evaluateBoardEquity,
  evaluateMoveWithHeuristics,
} from '../heuristics/evaluator';

export interface AIDecisionOptions {
  readonly personality: AIPersonalityId;
  readonly difficulty: AIDifficulty;
  readonly botId: string;
  readonly botName: string;
  readonly rng?: RandomSource;
  readonly simulationBudget?: number;
  readonly timeBudgetMs?: number;
  readonly isCancelled?: () => boolean;
}

function choosePrimaryBenefitKey(move: LegalMove): string {
  if (move.capture) return 'ai.factors.capture';
  if (move.isFinish) return 'ai.factors.finish';
  if (move.isExitBase) return 'ai.factors.exitBase';
  if (move.entersHomeStretch) return 'ai.factors.enterHomeStretch';
  if (move.landsOnSafeSquare) return 'ai.factors.landSafe';
  return 'ai.factors.progress';
}

function buildSummaryKey(
  algorithm: AIAlgorithm,
  move: LegalMove,
): {summaryKey: string; strategicBenefitKey: string} {
  if (algorithm === 'random') {
    return {
      summaryKey: 'ai.explain.randomSummary',
      strategicBenefitKey: 'ai.factors.none',
    };
  }
  if (move.capture) {
    return {
      summaryKey: 'ai.explain.captureSummary',
      strategicBenefitKey: 'ai.factors.capture',
    };
  }
  if (move.isFinish) {
    return {
      summaryKey: 'ai.explain.finishSummary',
      strategicBenefitKey: 'ai.factors.finish',
    };
  }
  if (move.isExitBase) {
    return {
      summaryKey: 'ai.explain.exitBaseSummary',
      strategicBenefitKey: 'ai.factors.exitBase',
    };
  }
  if (move.entersHomeStretch) {
    return {
      summaryKey: 'ai.explain.homeStretchSummary',
      strategicBenefitKey: 'ai.factors.enterHomeStretch',
    };
  }
  if (move.landsOnSafeSquare) {
    return {
      summaryKey: 'ai.explain.safeSummary',
      strategicBenefitKey: 'ai.factors.landSafe',
    };
  }
  return {
    summaryKey: 'ai.explain.advanceSummary',
    strategicBenefitKey: choosePrimaryBenefitKey(move),
  };
}

/**
 * LEVEL 01 — Random Selection
 * Uniformly picks a valid move without strategic scoring.
 */
function decideRandom(
  state: GameState,
  moves: readonly LegalMove[],
  opts: AIDecisionOptions,
  rng: RandomSource,
  t0: number,
): AIDecision {
  const chosen = moves[rng.nextInt(moves.length)];
  const pieceNum = Number(chosen.pieceId.split('-')[1]) + 1;
  const risk = calculateCaptureRiskAtTrackIndex(state, chosen.color, chosen.globalTrackIndex);
  const {summaryKey, strategicBenefitKey} = buildSummaryKey('random', chosen);

  const explanation: AIExplanation = {
    botId: opts.botId,
    botName: opts.botName,
    personality: opts.personality,
    algorithm: 'random',
    difficulty: 1,
    diceValue: chosen.diceValue,
    chosenPieceId: chosen.pieceId,
    availableMoves: moves.map((m) => ({
      pieceId: m.pieceId,
      score: 0,
      riskEstimate: Number(
        calculateCaptureRiskAtTrackIndex(state, m.color, m.globalTrackIndex).toFixed(3),
      ),
      factors: [],
    })),
    strategicBenefitKey,
    summaryKey,
    summaryParams: {
      bot: opts.botName,
      piece: pieceNum,
      dice: chosen.diceValue,
    },
    riskEstimate: Number(risk.toFixed(3)),
    processingTimeMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
    simulationsCount: 0,
    depthReached: null,
    winEstimate: null,
    usesStrategicEvaluation: false,
  };

  return {move: chosen, explanation};
}

/**
 * LEVEL 02 — Rule-Based AI
 * Deterministic priority rules shaped by bot personality (Atlas, Nexus, Orion).
 */
function decideRuleBased(
  state: GameState,
  moves: readonly LegalMove[],
  opts: AIDecisionOptions,
  t0: number,
): AIDecision {
  const ruleRank = (m: LegalMove): number => {
    switch (opts.personality) {
      case 'atlas':
        if (m.capture) return 600 + m.toStep;
        if (m.isExitBase) return 500;
        if (m.isFinish) return 450;
        if (m.entersHomeStretch) return 400 + m.toStep;
        if (m.landsOnSafeSquare) return 300 + m.toStep;
        return 100 + m.toStep;
      case 'nexus':
        if (m.isFinish) return 600;
        if (m.entersHomeStretch) return 550 + m.toStep;
        if (m.landsOnSafeSquare && !m.leavesSafeSquare) return 500 + m.toStep;
        if (m.capture) return 420 + m.toStep;
        if (m.isExitBase) return 380;
        return 100 + (m.leavesSafeSquare ? -50 : 0) + m.toStep;
      case 'orion':
        if (m.capture) return 580 + m.toStep;
        if (m.isFinish) return 540;
        if (m.entersHomeStretch) return 490 + m.toStep;
        if (m.isExitBase) return 460;
        if (m.landsOnSafeSquare) return 410 + m.toStep;
        return 100 + m.toStep;
    }
  };

  const evaluations: MoveEvaluation[] = moves.map((m) => ({
    pieceId: m.pieceId,
    score: ruleRank(m),
    riskEstimate: Number(
      calculateCaptureRiskAtTrackIndex(state, m.color, m.globalTrackIndex).toFixed(3),
    ),
    factors: [{key: choosePrimaryBenefitKey(m).replace('ai.factors.', ''), value: ruleRank(m)}],
  }));

  evaluations.sort((a, b) => b.score - a.score);
  const chosen = moves.find((m) => m.pieceId === evaluations[0].pieceId)!;
  const pieceNum = Number(chosen.pieceId.split('-')[1]) + 1;
  const {summaryKey, strategicBenefitKey} = buildSummaryKey('rule_based', chosen);

  return {
    move: chosen,
    explanation: {
      botId: opts.botId,
      botName: opts.botName,
      personality: opts.personality,
      algorithm: 'rule_based',
      difficulty: 2,
      diceValue: chosen.diceValue,
      chosenPieceId: chosen.pieceId,
      availableMoves: evaluations,
      strategicBenefitKey,
      summaryKey,
      summaryParams: {bot: opts.botName, piece: pieceNum, dice: chosen.diceValue},
      riskEstimate: evaluations[0].riskEstimate,
      processingTimeMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
      simulationsCount: 0,
      depthReached: 1,
      winEstimate: null,
      usesStrategicEvaluation: true,
    },
  };
}

/**
 * LEVEL 03 — Weighted Heuristics
 * Evaluates every legal move using personality weights and real capture risk.
 */
function decideWeightedHeuristics(
  state: GameState,
  moves: readonly LegalMove[],
  opts: AIDecisionOptions,
  t0: number,
): AIDecision {
  const evaluations = moves
    .map((m) => evaluateMoveWithHeuristics(state, m, opts.personality))
    .sort((a, b) => b.score - a.score);

  const bestEval = evaluations[0];
  const chosen = moves.find((m) => m.pieceId === bestEval.pieceId)!;
  const pieceNum = Number(chosen.pieceId.split('-')[1]) + 1;
  const {summaryKey, strategicBenefitKey} = buildSummaryKey('weighted_heuristics', chosen);

  return {
    move: chosen,
    explanation: {
      botId: opts.botId,
      botName: opts.botName,
      personality: opts.personality,
      algorithm: 'weighted_heuristics',
      difficulty: 3,
      diceValue: chosen.diceValue,
      chosenPieceId: chosen.pieceId,
      availableMoves: evaluations,
      strategicBenefitKey,
      summaryKey,
      summaryParams: {bot: opts.botName, piece: pieceNum, dice: chosen.diceValue},
      riskEstimate: bestEval.riskEstimate,
      processingTimeMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
      simulationsCount: 0,
      depthReached: 1,
      winEstimate: null, // Explicitly null: heuristic scores are NOT win probabilities
      usesStrategicEvaluation: true,
    },
  };
}

/**
 * Fast stochastic rollout policy used inside Monte Carlo & MCTS simulations.
 * Isolated from official match RNG.
 */
function runFastRollout(
  startState: GameState,
  perspectiveColor: PlayerColor,
  perspectivePersonality: AIPersonalityId,
  rng: RandomSource,
  maxPlies: number,
): {equity: number; depth: number} {
  let sim = startState;
  let plies = 0;

  while (sim.winnerColor === null && !sim.forfeited && plies < maxPlies) {
    plies += 1;

    if (!sim.turn.hasRolledThisSubturn) {
      const d = rollDice(rng);
      sim = applyDiceRoll(sim, d, sim.lastUpdatedAt + 1);
      if (sim.winnerColor !== null) break;
    }

    const legal = sim.turn.legalMoves;
    if (legal.length === 0) {
      continue;
    }

    // Fast epsilon-greedy rollout (85% heuristic, 15% exploration)
    let chosen: LegalMove;
    if (legal.length === 1 || rng.nextFloat() < 0.15) {
      chosen = legal[rng.nextInt(legal.length)];
    } else {
      const activePlayer = sim.players[sim.turn.activeColor];
      const pers = activePlayer.kind === 'bot' ? activePlayer.personality : 'orion';
      let bestMove = legal[0];
      let bestScore = -Infinity;
      for (const m of legal) {
        const sc = evaluateMoveWithHeuristics(sim, m, pers).score;
        if (sc > bestScore) {
          bestScore = sc;
          bestMove = m;
        }
      }
      chosen = bestMove;
    }

    sim = applyMove(sim, chosen.pieceId, sim.lastUpdatedAt + 1);
  }

  return {
    equity: evaluateBoardEquity(sim, perspectiveColor, perspectivePersonality),
    depth: plies,
  };
}

/**
 * LEVEL 04 — Monte Carlo Simulation
 * Runs flat stochastic rollouts for every legal move within time & simulation budgets.
 */
function decideMonteCarlo(
  state: GameState,
  moves: readonly LegalMove[],
  opts: AIDecisionOptions,
  rng: RandomSource,
  t0: number,
): AIDecision {
  if (moves.length === 1) {
    const single = evaluateMoveWithHeuristics(state, moves[0], opts.personality);
    const chosen = moves[0];
    const pieceNum = Number(chosen.pieceId.split('-')[1]) + 1;
    const {summaryKey, strategicBenefitKey} = buildSummaryKey('monte_carlo', chosen);
    return {
      move: chosen,
      explanation: {
        botId: opts.botId,
        botName: opts.botName,
        personality: opts.personality,
        algorithm: 'monte_carlo',
        difficulty: 4,
        diceValue: chosen.diceValue,
        chosenPieceId: chosen.pieceId,
        availableMoves: [{...single, winEstimate: 0.5}],
        strategicBenefitKey,
        summaryKey,
        summaryParams: {bot: opts.botName, piece: pieceNum, dice: chosen.diceValue},
        riskEstimate: single.riskEstimate,
        processingTimeMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
        simulationsCount: 1,
        depthReached: 1,
        winEstimate: null,
        usesStrategicEvaluation: true,
      },
    };
  }

  const totalSimBudget = opts.simulationBudget ?? 96;
  const timeBudgetMs = opts.timeBudgetMs ?? 500;
  const simsPerMove = Math.max(8, Math.floor(totalSimBudget / moves.length));
  const activeColor = state.turn.activeColor;

  let totalSims = 0;
  let maxDepth = 0;
  const evaluations: MoveEvaluation[] = [];

  for (const m of moves) {
    const baseEval = evaluateMoveWithHeuristics(state, m, opts.personality);
    const nextState = applyMove(state, m.pieceId, state.lastUpdatedAt + 1);

    let sumEquity = 0;
    let count = 0;

    for (let i = 0; i < simsPerMove; i += 1) {
      if (opts.isCancelled?.() || performance.now() - t0 > timeBudgetMs) {
        break;
      }
      const res = runFastRollout(nextState, activeColor, opts.personality, rng, 28);
      sumEquity += res.equity;
      count += 1;
      totalSims += 1;
      if (res.depth > maxDepth) maxDepth = res.depth;
    }

    const avgEquity = count > 0 ? sumEquity / count : 0.5;
    // Combine empirical rollout equity (primary) with heuristic tie-breaker
    const combinedScore = Math.round(avgEquity * 1000 + baseEval.score * 0.25);

    evaluations.push({
      pieceId: m.pieceId,
      score: combinedScore,
      winEstimate: Number(avgEquity.toFixed(3)),
      riskEstimate: baseEval.riskEstimate,
      factors: [
        ...baseEval.factors,
        {key: 'mcEquity', value: Math.round(avgEquity * 1000)},
      ],
    });
  }

  evaluations.sort((a, b) => b.score - a.score);
  const bestEval = evaluations[0];
  const chosen = moves.find((m) => m.pieceId === bestEval.pieceId)!;
  const pieceNum = Number(chosen.pieceId.split('-')[1]) + 1;
  const {summaryKey, strategicBenefitKey} = buildSummaryKey('monte_carlo', chosen);

  return {
    move: chosen,
    explanation: {
      botId: opts.botId,
      botName: opts.botName,
      personality: opts.personality,
      algorithm: 'monte_carlo',
      difficulty: 4,
      diceValue: chosen.diceValue,
      chosenPieceId: chosen.pieceId,
      availableMoves: evaluations,
      strategicBenefitKey,
      summaryKey,
      summaryParams: {bot: opts.botName, piece: pieceNum, dice: chosen.diceValue},
      riskEstimate: bestEval.riskEstimate,
      processingTimeMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
      simulationsCount: totalSims,
      depthReached: maxDepth,
      winEstimate: bestEval.winEstimate ?? null,
      usesStrategicEvaluation: true,
    },
  };
}

/**
 * Stochastic Multi-Agent MCTS Tree Node.
 * Alternates between Decision nodes (choosing a piece) and Chance nodes (sampling dice 1..6).
 */
interface MCTSNode {
  state: GameState;
  moveFromParent: LegalMove | null;
  parent: MCTSNode | null;
  children: MCTSNode[];
  untriedMoves: LegalMove[];
  /** For chance nodes (where dice hasn't been rolled yet), track children per dice outcome 1..6 */
  isChanceNode: boolean;
  chanceChildren: Partial<Record<1 | 2 | 3 | 4 | 5 | 6, MCTSNode>>;
  visits: number;
  totalValue: number; // Accumulated equity from root bot's perspective
  depth: number;
}

function createMCTSNode(
  state: GameState,
  moveFromParent: LegalMove | null,
  parent: MCTSNode | null,
  depth: number,
): MCTSNode {
  const isTerminal = state.winnerColor !== null || state.forfeited;
  const isChanceNode = !isTerminal && !state.turn.hasRolledThisSubturn;
  return {
    state,
    moveFromParent,
    parent,
    children: [],
    untriedMoves: isChanceNode || isTerminal ? [] : [...state.turn.legalMoves],
    isChanceNode,
    chanceChildren: {},
    visits: 0,
    totalValue: 0,
    depth,
  };
}

/**
 * LEVEL 05 — Stochastic Multi-Agent Monte Carlo Tree Search (MCTS)
 * Implements Selection (UCB1), Expansion, Chance Node sampling (dice 1..6),
 * Simulation (rollout), and Backpropagation over multi-agent turns.
 */
function decideMCTS(
  state: GameState,
  moves: readonly LegalMove[],
  opts: AIDecisionOptions,
  rng: RandomSource,
  t0: number,
): AIDecision {
  const rootColor = state.turn.activeColor;
  const maxIterations = opts.simulationBudget ?? 240;
  const timeBudgetMs = opts.timeBudgetMs ?? 800;
  const maxTreeDepth = 10;
  const explorationC = 1.15;

  const root = createMCTSNode(state, null, null, 0);
  let iterations = 0;
  let maxDepthReached = 0;

  while (iterations < maxIterations) {
    if (opts.isCancelled?.() || (iterations > 8 && performance.now() - t0 > timeBudgetMs)) {
      break;
    }

    // 1. SELECTION (with Stochastic Chance Nodes)
    let node = root;
    while (node.state.winnerColor === null && !node.state.forfeited && node.depth < maxTreeDepth) {
      if (node.isChanceNode) {
        // Sample dice outcome 1..6 uniformly at chance node
        const dice = rollDice(rng);
        let child = node.chanceChildren[dice];
        if (!child) {
          const nextState = applyDiceRoll(node.state, dice, node.state.lastUpdatedAt + 1);
          child = createMCTSNode(nextState, null, node, node.depth + 1);
          node.chanceChildren[dice] = child;
          node = child;
          break;
        }
        node = child;
      } else {
        if (node.untriedMoves.length > 0) {
          // 2. EXPANSION at decision node
          const nextMove = node.untriedMoves.shift()!;
          const nextState = applyMove(
            node.state,
            nextMove.pieceId,
            node.state.lastUpdatedAt + 1,
          );
          const child = createMCTSNode(nextState, nextMove, node, node.depth + 1);
          node.children.push(child);
          node = child;
          break;
        }
        if (node.children.length === 0) {
          break;
        }
        // Select child via UCB1; flip exploitation sign if opponent is acting
        const isOwnDecision = node.state.turn.activeColor === rootColor;
        let bestChild = node.children[0];
        let bestUcb = -Infinity;
        const parentLog = Math.log(Math.max(1, node.visits));

        for (const c of node.children) {
          if (c.visits === 0) {
            bestChild = c;
            break;
          }
          const mean = c.totalValue / c.visits;
          const exploit = isOwnDecision ? mean : 1 - mean;
          const ucb = exploit + explorationC * Math.sqrt(parentLog / c.visits);
          if (ucb > bestUcb) {
            bestUcb = ucb;
            bestChild = c;
          }
        }
        node = bestChild;
      }
    }

    if (node.depth > maxDepthReached) {
      maxDepthReached = node.depth;
    }

    // 3. SIMULATION (Rollout)
    const rollout = runFastRollout(node.state, rootColor, opts.personality, rng, 26);
    if (node.depth + rollout.depth > maxDepthReached) {
      maxDepthReached = node.depth + rollout.depth;
    }

    // 4. BACKPROPAGATION
    let bp: MCTSNode | null = node;
    while (bp !== null) {
      bp.visits += 1;
      bp.totalValue += rollout.equity;
      bp = bp.parent;
    }

    iterations += 1;
  }

  // Evaluate root children (or fallback to heuristic if budget cut off early)
  const evaluations: MoveEvaluation[] = moves.map((m) => {
    const child = root.children.find((c) => c.moveFromParent?.pieceId === m.pieceId);
    const heuristic = evaluateMoveWithHeuristics(state, m, opts.personality);

    if (child && child.visits > 0) {
      const meanEquity = child.totalValue / child.visits;
      return {
        pieceId: m.pieceId,
        score: Math.round(meanEquity * 1000 + child.visits * 0.5),
        winEstimate: Number(meanEquity.toFixed(3)),
        riskEstimate: heuristic.riskEstimate,
        factors: [
          ...heuristic.factors,
          {key: 'mctsVisits', value: child.visits},
          {key: 'mctsValue', value: Math.round(meanEquity * 1000)},
        ],
      };
    }

    return {
      ...heuristic,
      winEstimate: 0.5,
    };
  });

  evaluations.sort((a, b) => b.score - a.score);
  const bestEval = evaluations[0];
  const chosen = moves.find((m) => m.pieceId === bestEval.pieceId)!;
  const pieceNum = Number(chosen.pieceId.split('-')[1]) + 1;
  const {summaryKey, strategicBenefitKey} = buildSummaryKey('mcts', chosen);

  return {
    move: chosen,
    explanation: {
      botId: opts.botId,
      botName: opts.botName,
      personality: opts.personality,
      algorithm: 'mcts',
      difficulty: 5,
      diceValue: chosen.diceValue,
      chosenPieceId: chosen.pieceId,
      availableMoves: evaluations,
      strategicBenefitKey,
      summaryKey,
      summaryParams: {bot: opts.botName, piece: pieceNum, dice: chosen.diceValue},
      riskEstimate: bestEval.riskEstimate,
      processingTimeMs: Math.max(0.1, Number((performance.now() - t0).toFixed(2))),
      simulationsCount: iterations,
      depthReached: maxDepthReached,
      winEstimate: bestEval.winEstimate ?? null,
      usesStrategicEvaluation: true,
    },
  };
}

/**
 * Primary synchronous AI entry point for all 5 levels.
 * Always returns a strictly legal move from `state.turn.legalMoves` with honest explainability metadata.
 */
export function computeBotDecision(
  state: GameState,
  opts: AIDecisionOptions,
): AIDecision {
  const t0 = performance.now();
  const moves = state.turn.legalMoves;
  if (moves.length === 0) {
    throw new Error('computeBotDecision called with zero legal moves.');
  }

  const rng = opts.rng ?? new SeededRandomSource((Date.now() ^ state.moveCount ^ state.turn.turnNumber) >>> 0);
  const algorithm = difficultyToAlgorithm(opts.difficulty);

  switch (algorithm) {
    case 'random':
      return decideRandom(state, moves, opts, rng, t0);
    case 'rule_based':
      return decideRuleBased(state, moves, opts, t0);
    case 'weighted_heuristics':
      return decideWeightedHeuristics(state, moves, opts, t0);
    case 'monte_carlo':
      return decideMonteCarlo(state, moves, opts, rng, t0);
    case 'mcts':
      return decideMCTS(state, moves, opts, rng, t0);
  }
}
