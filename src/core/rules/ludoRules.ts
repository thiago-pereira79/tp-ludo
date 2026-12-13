import {
  AIExplanation,
  AIDecision,
  AIDifficulty,
  AIAlgorithm,
  AIPersonalityId,
  Capture,
  GameConfig,
  GameEvent,
  GameState,
  LegalMove,
  Move,
  PLAYER_COLORS_CLOCKWISE,
  Piece,
  PieceStatus,
  Player,
  PlayerColor,
  PlayerMatchStats,
  RULES_VERSION,
} from '../../types/game';
import {
  HOME_STRETCH_START_STEP,
  MAX_RELATIVE_STEP,
  getGlobalTrackIndex,
  isSafeGlobalIndex,
  isSafeStepForColor,
} from '../board/boardMap';

export const BOT_ASSIGNMENT_ORDER: readonly {
  readonly id: AIPersonalityId;
  readonly name: string;
}[] = [
  {id: 'atlas', name: 'Pedro'},
  {id: 'nexus', name: 'Júlia'},
  {id: 'orion', name: 'Lucas'},
];

export function difficultyToAlgorithm(difficulty: AIDifficulty): AIAlgorithm {
  switch (difficulty) {
    case 1:
      return 'random';
    case 2:
      return 'rule_based';
    case 3:
      return 'weighted_heuristics';
    case 4:
      return 'monte_carlo';
    case 5:
      return 'mcts';
  }
}

function emptyStats(): PlayerMatchStats {
  return {
    rolls: 0,
    sixesRolled: 0,
    tripleSixForfeits: 0,
    capturesMade: 0,
    capturesLost: 0,
    safeSquareLandings: 0,
    diceCounts: [0, 0, 0, 0, 0, 0],
  };
}

export function stepToStatus(step: number): PieceStatus {
  if (step < 0) return 'base';
  if (step <= 50) return 'active';
  if (step < MAX_RELATIVE_STEP) return 'home_stretch';
  return 'finished';
}

export function getNextColorClockwise(color: PlayerColor): PlayerColor {
  const idx = PLAYER_COLORS_CLOCKWISE.indexOf(color);
  return PLAYER_COLORS_CLOCKWISE[(idx + 1) % PLAYER_COLORS_CLOCKWISE.length];
}

export function createInitialPlayers(config: GameConfig): Record<PlayerColor, Player> {
  const humanIdx = PLAYER_COLORS_CLOCKWISE.indexOf(config.humanColor);
  const players = {} as Record<PlayerColor, Player>;
  let botCounter = 0;

  for (let offset = 0; offset < 4; offset += 1) {
    const color = PLAYER_COLORS_CLOCKWISE[(humanIdx + offset) % 4];
    const seatIndex = PLAYER_COLORS_CLOCKWISE.indexOf(color) as 0 | 1 | 2 | 3;

    if (color === config.humanColor) {
      players[color] = {
        id: `player-${color}`,
        kind: 'human',
        name: config.humanName.trim() || 'Player',
        color,
        seatIndex,
      };
    } else {
      const botMeta = BOT_ASSIGNMENT_ORDER[botCounter % BOT_ASSIGNMENT_ORDER.length];
      botCounter += 1;
      players[color] = {
        id: `bot-${botMeta.id}`,
        kind: 'bot',
        name: botMeta.name,
        personality: botMeta.id,
        difficulty: config.difficulty,
        algorithm: difficultyToAlgorithm(config.difficulty),
        color,
        seatIndex,
      };
    }
  }

  return players;
}

export function createInitialPieces(): Record<string, Piece> {
  const pieces: Record<string, Piece> = {};
  for (const color of PLAYER_COLORS_CLOCKWISE) {
    for (let i = 0; i < 4; i += 1) {
      const index = i as 0 | 1 | 2 | 3;
      const id = `${color}-${index}`;
      pieces[id] = {
        id,
        color,
        index,
        step: -1,
        status: 'base',
      };
    }
  }
  return pieces;
}

export function createInitialGameState(
  config: GameConfig,
  startingColor: PlayerColor,
  now: number = Date.now(),
  customPlayers?: Record<PlayerColor, Player>,
): GameState {
  const players = customPlayers ?? createInitialPlayers(config);
  const pieces = createInitialPieces();
  const startingPlayer = players[startingColor];
  const startEvent: GameEvent = {
    id: `${config.matchId}-evt-0`,
    index: 0,
    timestamp: now,
    type: 'MATCH_STARTED',
    turnNumber: 1,
    actorColor: startingColor,
  };
  const turnEvent: GameEvent = {
    id: `${config.matchId}-evt-1`,
    index: 1,
    timestamp: now,
    type: 'TURN_STARTED',
    turnNumber: 1,
    actorColor: startingColor,
  };

  return {
    matchId: config.matchId,
    config: {
      ...config,
      rulesVersion: config.rulesVersion || RULES_VERSION,
    },
    phase: startingPlayer.kind === 'human' ? 'WAITING_DICE_ROLL' : 'AI_THINKING',
    phaseBeforePause: null,
    players,
    pieces,
    turn: {
      turnNumber: 1,
      activeColor: startingColor,
      consecutiveSixes: 0,
      lastDiceRoll: null,
      hasRolledThisSubturn: false,
      legalMoves: [],
      pendingExtraTurn: false,
    },
    moveCount: 0,
    events: [startEvent, turnEvent],
    statsByColor: {
      red: emptyStats(),
      green: emptyStats(),
      yellow: emptyStats(),
      blue: emptyStats(),
    },
    winnerColor: null,
    forfeited: false,
    startedAt: now,
    endedAt: null,
    lastUpdatedAt: now,
  };
}

export function getPlayerPieces(state: GameState, color: PlayerColor): Piece[] {
  return [
    state.pieces[`${color}-0`],
    state.pieces[`${color}-1`],
    state.pieces[`${color}-2`],
    state.pieces[`${color}-3`],
  ];
}

export function getFinishedCount(state: GameState, color: PlayerColor): number {
  return getPlayerPieces(state, color).filter((p) => p.step === MAX_RELATIVE_STEP).length;
}

/**
 * Computes all strictly legal moves for a given player and dice roll according to TP LUDO v1.0.0 rules.
 */
export function getLegalMoves(
  state: GameState,
  color: PlayerColor,
  diceValue: number,
): LegalMove[] {
  if (state.winnerColor !== null || state.forfeited) {
    return [];
  }
  if (diceValue < 1 || diceValue > 6 || !Number.isInteger(diceValue)) {
    return [];
  }

  const allPieces = Object.values(state.pieces);
  const ownPieces = allPieces.filter((p) => p.color === color);
  const legal: LegalMove[] = [];

  for (const piece of ownPieces) {
    if (piece.step === MAX_RELATIVE_STEP) {
      continue; // Rule 18: finished pieces cannot move
    }

    let toStep: number;
    let isExitBase = false;

    if (piece.step < 0) {
      if (diceValue !== 6) {
        continue; // Rule 2: exiting base requires 6
      }
      toStep = 0; // Rule 3: exiting base lands on start square (step 0)
      isExitBase = true;
    } else {
      toStep = piece.step + diceValue;
      if (toStep > MAX_RELATIVE_STEP) {
        continue; // Rule 16 & 17: exact roll required to finish
      }
    }

    const globalIdx = getGlobalTrackIndex(color, toStep);
    const landsOnSafe =
      toStep >= HOME_STRETCH_START_STEP ||
      (globalIdx !== null && isSafeGlobalIndex(globalIdx));

    // Rule 12: Do not allow two pieces of the SAME player to occupy the same non-safe square
    if (!landsOnSafe && globalIdx !== null) {
      const ownPieceAlreadyThere = ownPieces.some(
        (other) =>
          other.id !== piece.id &&
          getGlobalTrackIndex(other.color, other.step) === globalIdx,
      );
      if (ownPieceAlreadyThere) {
        continue;
      }
    }

    // Rule 7 & 10: Check opponent capture on non-safe main track square
    let capture: Capture | null = null;
    if (!landsOnSafe && globalIdx !== null) {
      const opponent = allPieces.find(
        (other) =>
          other.color !== color &&
          getGlobalTrackIndex(other.color, other.step) === globalIdx,
      );
      if (opponent) {
        capture = {
          capturedPieceId: opponent.id,
          capturedColor: opponent.color,
          globalTrackIndex: globalIdx,
          returnedFromStep: opponent.step,
        };
      }
    }

    const leavesSafeSquare = piece.step >= 0 && isSafeStepForColor(color, piece.step);
    const entersHomeStretch =
      piece.step < HOME_STRETCH_START_STEP &&
      toStep >= HOME_STRETCH_START_STEP &&
      toStep < MAX_RELATIVE_STEP;
    const isFinish = toStep === MAX_RELATIVE_STEP;

    // Rule 4, 9, 21, 22: 6 or capture grants 1 extra turn (not stacked; finishing alone does not)
    const grantsExtraTurn = diceValue === 6 || capture !== null;

    legal.push({
      pieceId: piece.id,
      color,
      fromStep: piece.step,
      toStep,
      diceValue,
      isExitBase,
      isFinish,
      entersHomeStretch,
      landsOnSafeSquare: landsOnSafe,
      leavesSafeSquare,
      globalTrackIndex: globalIdx,
      capture,
      grantsExtraTurn,
    });
  }

  return legal;
}

function appendEvent(
  state: GameState,
  event: Omit<GameEvent, 'id' | 'index'>,
): readonly GameEvent[] {
  const index = state.events.length;
  return [
    ...state.events,
    {
      ...event,
      id: `${state.matchId}-evt-${index}`,
      index,
    },
  ];
}

function incrementDiceStat(
  stats: PlayerMatchStats,
  diceValue: number,
  isTripleSix: boolean,
): PlayerMatchStats {
  const nextCounts = [...stats.diceCounts] as [number, number, number, number, number, number];
  nextCounts[diceValue - 1] += 1;
  return {
    ...stats,
    rolls: stats.rolls + 1,
    sixesRolled: stats.sixesRolled + (diceValue === 6 ? 1 : 0),
    tripleSixForfeits: stats.tripleSixForfeits + (isTripleSix ? 1 : 0),
    diceCounts: nextCounts,
  };
}

/**
 * Applies a dice roll for the active player.
 * Handles:
 * - Recording dice stats
 * - Rule 5: Third consecutive 6 discarded & ends turn
 * - Rule 19 & 20: No legal moves (ends turn unless 6 on 1st/2nd roll, which grants extra roll)
 */
export function applyDiceRoll(
  state: GameState,
  diceValue: 1 | 2 | 3 | 4 | 5 | 6,
  now: number = Date.now(),
): GameState {
  if (state.winnerColor !== null || state.forfeited || state.phase === 'PAUSED') {
    return state;
  }

  const activeColor = state.turn.activeColor;
  const activePlayer = state.players[activeColor];
  const isSix = diceValue === 6;
  const nextConsecutiveSixes = isSix ? state.turn.consecutiveSixes + 1 : 0;
  const isTripleSix = isSix && nextConsecutiveSixes >= 3;

  const updatedStats = {
    ...state.statsByColor,
    [activeColor]: incrementDiceStat(state.statsByColor[activeColor], diceValue, isTripleSix),
  };

  let events = appendEvent(state, {
    timestamp: now,
    type: 'DICE_ROLLED',
    turnNumber: state.turn.turnNumber,
    actorColor: activeColor,
    diceValue,
  });

  // Rule 5: Third consecutive 6 is discarded and ends turn immediately
  if (isTripleSix) {
    events = [
      ...events,
      {
        id: `${state.matchId}-evt-${events.length}`,
        index: events.length,
        timestamp: now,
        type: 'TRIPLE_SIX_DISCARDED',
        turnNumber: state.turn.turnNumber,
        actorColor: activeColor,
        diceValue,
      },
    ];
    return advanceToNextPlayerTurn(
      {
        ...state,
        statsByColor: updatedStats,
        events,
        lastUpdatedAt: now,
      },
      now,
    );
  }

  const legalMoves = getLegalMoves(state, activeColor, diceValue);

  // Rule 19 & 20: No legal moves -> if rolled 6 (1st or 2nd), grant extra roll; otherwise end turn
  if (legalMoves.length === 0) {
    events = [
      ...events,
      {
        id: `${state.matchId}-evt-${events.length}`,
        index: events.length,
        timestamp: now,
        type: 'NO_LEGAL_MOVES',
        turnNumber: state.turn.turnNumber,
        actorColor: activeColor,
        diceValue,
      },
    ];

    if (isSix) {
      events = [
        ...events,
        {
          id: `${state.matchId}-evt-${events.length}`,
          index: events.length,
          timestamp: now,
          type: 'EXTRA_TURN_GRANTED',
          turnNumber: state.turn.turnNumber,
          actorColor: activeColor,
          extraTurnReason: 'rolled_six',
        },
      ];
      return {
        ...state,
        phase: activePlayer.kind === 'human' ? 'WAITING_DICE_ROLL' : 'AI_THINKING',
        statsByColor: updatedStats,
        events,
        turn: {
          ...state.turn,
          consecutiveSixes: nextConsecutiveSixes,
          lastDiceRoll: diceValue,
          hasRolledThisSubturn: false,
          legalMoves: [],
          pendingExtraTurn: true,
        },
        lastUpdatedAt: now,
      };
    }

    return advanceToNextPlayerTurn(
      {
        ...state,
        statsByColor: updatedStats,
        events,
        turn: {
          ...state.turn,
          consecutiveSixes: 0,
          lastDiceRoll: diceValue,
          hasRolledThisSubturn: true,
          legalMoves: [],
          pendingExtraTurn: false,
        },
        lastUpdatedAt: now,
      },
      now,
    );
  }

  return {
    ...state,
    phase: activePlayer.kind === 'human' ? 'SELECTING_PIECE' : 'AI_THINKING',
    statsByColor: updatedStats,
    events,
    turn: {
      ...state.turn,
      consecutiveSixes: nextConsecutiveSixes,
      lastDiceRoll: diceValue,
      hasRolledThisSubturn: true,
      legalMoves,
      pendingExtraTurn: false,
    },
    lastUpdatedAt: now,
  };
}

/**
 * Executes a validated LegalMove and transitions turn or ends match if won.
 */
export function applyMove(
  state: GameState,
  pieceId: string,
  now: number = Date.now(),
  aiExplanation?: AIExplanation,
): GameState {
  if (state.winnerColor !== null || state.forfeited) {
    return state;
  }

  const legalMove = state.turn.legalMoves.find((m) => m.pieceId === pieceId);
  if (!legalMove) {
    throw new Error(`Illegal move requested for piece ${pieceId}`);
  }

  const activeColor = state.turn.activeColor;
  const activePlayer = state.players[activeColor];
  const nextMoveNumber = state.moveCount + 1;
  const move: Move = {
    ...legalMove,
    moveNumber: nextMoveNumber,
  };

  const nextPieces = {...state.pieces};
  nextPieces[pieceId] = {
    ...nextPieces[pieceId],
    step: legalMove.toStep,
    status: stepToStatus(legalMove.toStep),
  };

  let nextStats = {...state.statsByColor};
  if (legalMove.landsOnSafeSquare && legalMove.toStep < MAX_RELATIVE_STEP) {
    nextStats[activeColor] = {
      ...nextStats[activeColor],
      safeSquareLandings: nextStats[activeColor].safeSquareLandings + 1,
    };
  }

  let events = [...state.events];
  events.push({
    id: `${state.matchId}-evt-${events.length}`,
    index: events.length,
    timestamp: now,
    type: 'PIECE_MOVED',
    turnNumber: state.turn.turnNumber,
    actorColor: activeColor,
    diceValue: legalMove.diceValue,
    move,
    aiExplanation,
  });

  // Resolve capture
  if (legalMove.capture) {
    const cap = legalMove.capture;
    nextPieces[cap.capturedPieceId] = {
      ...nextPieces[cap.capturedPieceId],
      step: -1,
      status: 'base',
    };
    nextStats[activeColor] = {
      ...nextStats[activeColor],
      capturesMade: nextStats[activeColor].capturesMade + 1,
    };
    nextStats[cap.capturedColor] = {
      ...nextStats[cap.capturedColor],
      capturesLost: nextStats[cap.capturedColor].capturesLost + 1,
    };
    events.push({
      id: `${state.matchId}-evt-${events.length}`,
      index: events.length,
      timestamp: now,
      type: 'PIECE_CAPTURED',
      turnNumber: state.turn.turnNumber,
      actorColor: activeColor,
      move,
    });
  }

  if (legalMove.isFinish) {
    events.push({
      id: `${state.matchId}-evt-${events.length}`,
      index: events.length,
      timestamp: now,
      type: 'PIECE_FINISHED',
      turnNumber: state.turn.turnNumber,
      actorColor: activeColor,
      move,
    });
  }

  // Rule 23 & 24: Check win condition immediately
  const finishedCount = Object.values(nextPieces).filter(
    (p) => p.color === activeColor && p.step === MAX_RELATIVE_STEP,
  ).length;

  if (finishedCount === 4) {
    events.push({
      id: `${state.matchId}-evt-${events.length}`,
      index: events.length,
      timestamp: now,
      type: 'MATCH_WON',
      turnNumber: state.turn.turnNumber,
      actorColor: activeColor,
      winnerColor: activeColor,
    });
    return {
      ...state,
      phase: 'GAME_OVER',
      pieces: nextPieces,
      statsByColor: nextStats,
      moveCount: nextMoveNumber,
      events,
      winnerColor: activeColor,
      endedAt: now,
      turn: {
        ...state.turn,
        legalMoves: [],
        pendingExtraTurn: false,
      },
      lastUpdatedAt: now,
    };
  }

  // Rule 21: Single move grants at most 1 extra turn (6 OR capture)
  if (legalMove.grantsExtraTurn) {
    const extraReason = legalMove.capture ? 'capture' : 'rolled_six';
    events.push({
      id: `${state.matchId}-evt-${events.length}`,
      index: events.length,
      timestamp: now,
      type: 'EXTRA_TURN_GRANTED',
      turnNumber: state.turn.turnNumber,
      actorColor: activeColor,
      extraTurnReason: extraReason,
    });

    return {
      ...state,
      phase: activePlayer.kind === 'human' ? 'WAITING_DICE_ROLL' : 'AI_THINKING',
      pieces: nextPieces,
      statsByColor: nextStats,
      moveCount: nextMoveNumber,
      events,
      turn: {
        ...state.turn,
        hasRolledThisSubturn: false,
        legalMoves: [],
        pendingExtraTurn: true,
      },
      lastUpdatedAt: now,
    };
  }

  return advanceToNextPlayerTurn(
    {
      ...state,
      pieces: nextPieces,
      statsByColor: nextStats,
      moveCount: nextMoveNumber,
      events,
      lastUpdatedAt: now,
    },
    now,
  );
}

function advanceToNextPlayerTurn(state: GameState, now: number): GameState {
  const prevColor = state.turn.activeColor;
  const nextColor = getNextColorClockwise(prevColor);
  const nextPlayer = state.players[nextColor];
  const nextTurnNumber = state.turn.turnNumber + 1;

  const events = [...state.events];
  events.push({
    id: `${state.matchId}-evt-${events.length}`,
    index: events.length,
    timestamp: now,
    type: 'TURN_ENDED',
    turnNumber: state.turn.turnNumber,
    actorColor: prevColor,
  });
  events.push({
    id: `${state.matchId}-evt-${events.length}`,
    index: events.length,
    timestamp: now,
    type: 'TURN_STARTED',
    turnNumber: nextTurnNumber,
    actorColor: nextColor,
  });

  return {
    ...state,
    phase: nextPlayer.kind === 'human' ? 'WAITING_DICE_ROLL' : 'AI_THINKING',
    events,
    turn: {
      turnNumber: nextTurnNumber,
      activeColor: nextColor,
      consecutiveSixes: 0,
      lastDiceRoll: null,
      hasRolledThisSubturn: false,
      legalMoves: [],
      pendingExtraTurn: false,
    },
    lastUpdatedAt: now,
  };
}

export function forfeitGame(state: GameState, now: number = Date.now()): GameState {
  if (state.winnerColor !== null || state.forfeited) {
    return state;
  }
  const humanColor = state.config.humanColor;
  const events = appendEvent(state, {
    timestamp: now,
    type: 'MATCH_FORFEITED',
    turnNumber: state.turn.turnNumber,
    actorColor: humanColor,
  });

  return {
    ...state,
    phase: 'GAME_OVER',
    forfeited: true,
    endedAt: now,
    events,
    turn: {
      ...state.turn,
      legalMoves: [],
      pendingExtraTurn: false,
    },
    lastUpdatedAt: now,
  };
}

export function applyAIDecision(
  state: GameState,
  decision: AIDecision,
  now: number = Date.now(),
): GameState {
  return applyMove(state, decision.move.pieceId, now, decision.explanation);
}

/**
 * Verifies core domain invariants at any point in a match.
 * Returns list of violations (empty array means 100% valid).
 */
export function validateInvariants(state: GameState): string[] {
  const violations: string[] = [];
  const allPieces = Object.values(state.pieces);

  if (allPieces.length !== 16) {
    violations.push(`Expected 16 pieces, found ${allPieces.length}`);
  }

  for (const color of PLAYER_COLORS_CLOCKWISE) {
    const colorPieces = allPieces.filter((p) => p.color === color);
    if (colorPieces.length !== 4) {
      violations.push(`Expected 4 pieces for ${color}, found ${colorPieces.length}`);
    }
  }

  for (const p of allPieces) {
    if (p.step < -1 || p.step > MAX_RELATIVE_STEP) {
      violations.push(`Piece ${p.id} has invalid step ${p.step}`);
    }
    if (p.status !== stepToStatus(p.step)) {
      violations.push(`Piece ${p.id} status ${p.status} mismatches step ${p.step}`);
    }
  }

  // Check non-safe main track squares cannot hold >1 piece
  const nonSafeOccupancy = new Map<number, Piece[]>();
  for (const p of allPieces) {
    const gIdx = getGlobalTrackIndex(p.color, p.step);
    if (gIdx !== null && !isSafeGlobalIndex(gIdx)) {
      const list = nonSafeOccupancy.get(gIdx) ?? [];
      list.push(p);
      nonSafeOccupancy.set(gIdx, list);
    }
  }
  for (const [gIdx, occupants] of nonSafeOccupancy.entries()) {
    if (occupants.length > 1) {
      violations.push(
        `Non-safe track square ${gIdx} has multiple pieces: ${occupants.map((o) => o.id).join(', ')}`,
      );
    }
  }

  if (state.turn.consecutiveSixes < 0 || state.turn.consecutiveSixes > 2) {
    violations.push(`Invalid consecutiveSixes count: ${state.turn.consecutiveSixes}`);
  }

  return violations;
}
