import {
  HOME_STRETCH_START_STEP,
  MAX_RELATIVE_STEP,
  getGlobalTrackIndex,
  isSafeGlobalIndex,
} from '../../core/board/boardMap';
import {
  AIPersonalityId,
  GameState,
  LegalMove,
  MoveEvaluation,
  PLAYER_COLORS_CLOCKWISE,
  PlayerColor,
} from '../../types/game';
import {getPersonalityProfile} from '../personalities/profiles';

/**
 * Computes the real capture risk (0..1) of a piece standing at `globalTrackIdx`
 * by inspecting all opponent pieces within 1..6 steps behind on the shared track.
 * Safe squares carry 0 risk.
 */
export function calculateCaptureRiskAtTrackIndex(
  state: GameState,
  ownColor: PlayerColor,
  globalTrackIdx: number | null,
): number {
  if (globalTrackIdx === null || isSafeGlobalIndex(globalTrackIdx)) {
    return 0;
  }

  let attackersCount = 0;
  for (const piece of Object.values(state.pieces)) {
    if (piece.color === ownColor) continue;
    const oppIdx = getGlobalTrackIndex(piece.color, piece.step);
    if (oppIdx === null) continue;

    // Clockwise distance from opponent to our square
    const distance = (globalTrackIdx - oppIdx + 52) % 52;
    if (distance >= 1 && distance <= 6) {
      // Opponent would also need not to overshoot its own home stretch!
      if (piece.step + distance <= 50) {
        attackersCount += 1;
      }
    }
  }

  if (attackersCount === 0) return 0;
  // Probability at least one independent opponent rolls the exact needed distance on next roll: 1 - (5/6)^k
  return 1 - Math.pow(5 / 6, attackersCount);
}

/**
 * Evaluates a single legal move using weighted strategic factors tailored to the bot's personality.
 */
export function evaluateMoveWithHeuristics(
  state: GameState,
  move: LegalMove,
  personality: AIPersonalityId,
): MoveEvaluation {
  const profile = getPersonalityProfile(personality);
  const w = profile.weights;
  const factors: Array<{key: string; value: number}> = [];

  if (move.capture) {
    // Bonus scales slightly with how far the captured opponent had progressed
    const opponentProgressBonus = Math.round(move.capture.returnedFromStep * 0.45);
    factors.push({key: 'capture', value: w.capture + opponentProgressBonus});
  }

  if (move.isFinish) {
    factors.push({key: 'finish', value: w.finish});
  }

  if (move.isExitBase) {
    factors.push({key: 'exitBase', value: w.exitBase});
  }

  if (move.entersHomeStretch) {
    factors.push({key: 'enterHomeStretch', value: w.enterHomeStretch});
  }

  if (move.landsOnSafeSquare && !move.isFinish && !move.entersHomeStretch) {
    factors.push({key: 'landSafe', value: w.landSafe});
  }

  if (move.leavesSafeSquare && !move.landsOnSafeSquare) {
    factors.push({key: 'leaveSafe', value: w.leaveSafePenalty});
  }

  if (move.grantsExtraTurn) {
    factors.push({key: 'extraTurn', value: w.extraTurnBonus});
  }

  // Risk delta: risk at destination minus risk we were already exposed to at origin
  const destRisk =
    move.toStep >= HOME_STRETCH_START_STEP
      ? 0
      : calculateCaptureRiskAtTrackIndex(state, move.color, move.globalTrackIndex);
  const originIdx = getGlobalTrackIndex(move.color, move.fromStep);
  const originRisk =
    move.fromStep < 0 ? 0 : calculateCaptureRiskAtTrackIndex(state, move.color, originIdx);

  const netRiskDelta = destRisk - originRisk * 0.6;
  if (netRiskDelta !== 0) {
    factors.push({
      key: 'riskExposure',
      value: Math.round(netRiskDelta * w.riskPenalty),
    });
  }

  // Progress score proportional to advancement toward finish
  const progressGain = Math.max(1, move.toStep - Math.max(0, move.fromStep));
  const positionFactor = move.toStep > 0 ? move.toStep * 0.35 : 0;
  factors.push({
    key: 'progress',
    value: Math.round((progressGain * 2.2 + positionFactor) * w.progressFactor),
  });

  // Orion / Strategist distribution bonus: prefer advancing trailing active pieces when safe
  if (personality === 'orion' && move.fromStep >= 0 && move.fromStep < 25) {
    factors.push({key: 'distribution', value: 8});
  }

  // Atlas forward-chase bonus: moving closer behind an opponent within 1..6 ahead
  if (personality === 'atlas' && move.globalTrackIndex !== null && !move.capture) {
    const oppAhead = Object.values(state.pieces).some((p) => {
      if (p.color === move.color) return false;
      const oppIdx = getGlobalTrackIndex(p.color, p.step);
      if (oppIdx === null || isSafeGlobalIndex(oppIdx)) return false;
      const distAhead = (oppIdx - move.globalTrackIndex! + 52) % 52;
      return distAhead >= 1 && distAhead <= 6;
    });
    if (oppAhead) {
      factors.push({key: 'pressure', value: 26});
    }
  }

  const totalScore = factors.reduce((acc, f) => acc + f.value, 0);

  return {
    pieceId: move.pieceId,
    score: totalScore,
    riskEstimate: Number(destRisk.toFixed(3)),
    factors,
  };
}

/**
 * Evaluates a full board state from `perspectiveColor`'s point of view in [0, 1].
 * Used at the horizon of Monte Carlo and MCTS simulations when a rollout hits depth cap.
 */
export function evaluateBoardEquity(
  state: GameState,
  perspectiveColor: PlayerColor,
  personality: AIPersonalityId,
): number {
  if (state.winnerColor === perspectiveColor) return 1.0;
  if (state.winnerColor !== null) return 0.0;

  const profile = getPersonalityProfile(personality);
  const progressByColor: Record<PlayerColor, number> = {
    red: 0,
    green: 0,
    yellow: 0,
    blue: 0,
  };

  for (const piece of Object.values(state.pieces)) {
    const color = piece.color;
    if (piece.step < 0) {
      continue;
    }
    let val = (piece.step / MAX_RELATIVE_STEP) * 100;
    if (piece.step === MAX_RELATIVE_STEP) {
      val += 35; // Finished piece bonus
    } else if (piece.step >= HOME_STRETCH_START_STEP) {
      val += 18; // Safe inside home stretch
    } else {
      const gIdx = getGlobalTrackIndex(color, piece.step);
      if (gIdx !== null && isSafeGlobalIndex(gIdx)) {
        val += personality === 'nexus' ? 12 : 6;
      } else {
        const risk = calculateCaptureRiskAtTrackIndex(state, color, gIdx);
        val -= risk * (personality === 'nexus' ? 18 : 10);
      }
    }
    progressByColor[color] += val;
  }

  const ownScore = progressByColor[perspectiveColor];
  const oppScores = PLAYER_COLORS_CLOCKWISE.filter((c) => c !== perspectiveColor).map(
    (c) => progressByColor[c],
  );
  const maxOpp = Math.max(...oppScores);
  const avgOpp = oppScores.reduce((a, b) => a + b, 0) / 3;

  // Sigmoid over score advantage relative to strongest and average opponents
  const advantage = ownScore - (0.65 * maxOpp + 0.35 * avgOpp) + profile.weights.progressFactor * 0;
  return 1 / (1 + Math.exp(-advantage / 65));
}
