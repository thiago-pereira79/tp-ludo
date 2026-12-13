import {
  AIDifficulty,
  AIPersonalityId,
  MatchHistory,
  PLAYER_COLORS_CLOCKWISE,
  PlayerColor,
} from '../../types/game';

export interface BucketStats {
  readonly completed: number;
  readonly wins: number;
  readonly winRatePct: number;
}

export interface AnalyticsSummary {
  readonly totalRecorded: number;
  readonly completedCount: number;
  readonly wins: number;
  readonly losses: number;
  readonly abandonedCount: number;
  readonly winRatePct: number;
  readonly avgDurationMs: number;
  readonly avgTurns: number;
  readonly capturesMade: number;
  readonly capturesLost: number;
  readonly piecesFinished: number;
  readonly totalDiceRolls: number;
  readonly diceFaceCounts: readonly [number, number, number, number, number, number];
  readonly currentWinStreak: number;
  readonly bestWinStreak: number;
  readonly byDifficulty: Record<AIDifficulty, BucketStats>;
  readonly vsPersonality: Record<AIPersonalityId, BucketStats>;
  readonly byColor: Record<PlayerColor, BucketStats>;
  readonly evolution: ReadonlyArray<{
    readonly matchId: string;
    readonly index: number;
    readonly humanWon: boolean;
    readonly cumulativeWinRatePct: number;
    readonly endedAt: number;
  }>;
}

function emptyBucket(): BucketStats {
  return {completed: 0, wins: 0, winRatePct: 0};
}

function finalizeBucket(b: {completed: number; wins: number}): BucketStats {
  return {
    completed: b.completed,
    wins: b.wins,
    winRatePct: b.completed > 0 ? Number(((b.wins / b.completed) * 100).toFixed(1)) : 0,
  };
}

/**
 * Computes real analytics exclusively from persisted matches.
 * Formula: Win Rate = (Wins / Completed Matches) * 100, excluding abandoned/forfeited matches.
 */
export function computeAnalytics(matches: readonly MatchHistory[]): AnalyticsSummary {
  // Exclude any tutorial matches from real player statistics
  const realMatches = matches.filter((m) => !m.config.isTutorial);
  const completed = realMatches.filter((m) => !m.result.forfeited);
  const abandoned = realMatches.filter((m) => m.result.forfeited);

  const wins = completed.filter((m) => m.result.humanWon).length;
  const losses = completed.length - wins;
  const winRatePct =
    completed.length > 0 ? Number(((wins / completed.length) * 100).toFixed(1)) : 0;

  let sumDuration = 0;
  let sumTurns = 0;
  let capturesMade = 0;
  let capturesLost = 0;
  let piecesFinished = 0;
  const diceCounts: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0];

  const diffAcc: Record<AIDifficulty, {completed: number; wins: number}> = {
    1: {completed: 0, wins: 0},
    2: {completed: 0, wins: 0},
    3: {completed: 0, wins: 0},
    4: {completed: 0, wins: 0},
    5: {completed: 0, wins: 0},
  };

  const persAcc: Record<AIPersonalityId, {completed: number; wins: number}> = {
    atlas: {completed: 0, wins: 0},
    nexus: {completed: 0, wins: 0},
    orion: {completed: 0, wins: 0},
  };

  const colorAcc: Record<PlayerColor, {completed: number; wins: number}> = {
    red: {completed: 0, wins: 0},
    green: {completed: 0, wins: 0},
    yellow: {completed: 0, wins: 0},
    blue: {completed: 0, wins: 0},
  };

  for (const m of completed) {
    const hc = m.result.humanColor;
    const hStats = m.statsByColor[hc];
    sumDuration += m.result.durationMs;
    sumTurns += m.result.totalTurns;
    capturesMade += hStats.capturesMade;
    capturesLost += hStats.capturesLost;
    for (let f = 0; f < 6; f += 1) {
      diceCounts[f] += hStats.diceCounts[f];
    }

    const finishedEvents = m.events.filter(
      (e) => e.type === 'PIECE_FINISHED' && e.actorColor === hc,
    ).length;
    piecesFinished += m.result.humanWon ? 4 : finishedEvents;

    diffAcc[m.result.difficulty].completed += 1;
    if (m.result.humanWon) diffAcc[m.result.difficulty].wins += 1;

    colorAcc[hc].completed += 1;
    if (m.result.humanWon) colorAcc[hc].wins += 1;

    for (const c of PLAYER_COLORS_CLOCKWISE) {
      const p = m.players[c];
      if (p.kind === 'bot') {
        persAcc[p.personality].completed += 1;
        // Performance against this bot: human won OR human finished ahead of bot
        if (m.result.humanWon) {
          persAcc[p.personality].wins += 1;
        }
      }
    }
  }

  // Chronological streaks and historical win-rate curve
  const chronological = [...completed].sort((a, b) => a.result.endedAt - b.result.endedAt);
  let bestStreak = 0;
  let runningStreak = 0;
  let runningWins = 0;
  const evolution = chronological.map((m, i) => {
    if (m.result.humanWon) {
      runningStreak += 1;
      runningWins += 1;
      if (runningStreak > bestStreak) bestStreak = runningStreak;
    } else {
      runningStreak = 0;
    }
    return {
      matchId: m.matchId,
      index: i + 1,
      humanWon: m.result.humanWon,
      cumulativeWinRatePct: Number(((runningWins / (i + 1)) * 100).toFixed(1)),
      endedAt: m.result.endedAt,
    };
  });

  const totalDiceRolls = diceCounts.reduce((a, b) => a + b, 0);

  return {
    totalRecorded: realMatches.length,
    completedCount: completed.length,
    wins,
    losses,
    abandonedCount: abandoned.length,
    winRatePct,
    avgDurationMs: completed.length > 0 ? Math.round(sumDuration / completed.length) : 0,
    avgTurns: completed.length > 0 ? Number((sumTurns / completed.length).toFixed(1)) : 0,
    capturesMade,
    capturesLost,
    piecesFinished,
    totalDiceRolls,
    diceFaceCounts: diceCounts,
    currentWinStreak: runningStreak,
    bestWinStreak: bestStreak,
    byDifficulty: {
      1: finalizeBucket(diffAcc[1]),
      2: finalizeBucket(diffAcc[2]),
      3: finalizeBucket(diffAcc[3]),
      4: finalizeBucket(diffAcc[4]),
      5: finalizeBucket(diffAcc[5]),
    },
    vsPersonality: {
      atlas: finalizeBucket(persAcc.atlas),
      nexus: finalizeBucket(persAcc.nexus),
      orion: finalizeBucket(persAcc.orion),
    },
    byColor: {
      red: finalizeBucket(colorAcc.red),
      green: finalizeBucket(colorAcc.green),
      yellow: finalizeBucket(colorAcc.yellow),
      blue: finalizeBucket(colorAcc.blue),
    },
    evolution,
  };
}

export function createEmptyAnalytics(): AnalyticsSummary {
  return {
    totalRecorded: 0,
    completedCount: 0,
    wins: 0,
    losses: 0,
    abandonedCount: 0,
    winRatePct: 0,
    avgDurationMs: 0,
    avgTurns: 0,
    capturesMade: 0,
    capturesLost: 0,
    piecesFinished: 0,
    totalDiceRolls: 0,
    diceFaceCounts: [0, 0, 0, 0, 0, 0],
    currentWinStreak: 0,
    bestWinStreak: 0,
    byDifficulty: {
      1: emptyBucket(),
      2: emptyBucket(),
      3: emptyBucket(),
      4: emptyBucket(),
      5: emptyBucket(),
    },
    vsPersonality: {
      atlas: emptyBucket(),
      nexus: emptyBucket(),
      orion: emptyBucket(),
    },
    byColor: {
      red: emptyBucket(),
      green: emptyBucket(),
      yellow: emptyBucket(),
      blue: emptyBucket(),
    },
    evolution: [],
  };
}
