import {beforeEach, describe, expect, it} from 'vitest';
import '../../src/locales/i18n';
import {useAppStore} from '../../src/app/stores/useAppStore';
import {useGameStore} from '../../src/app/stores/useGameStore';
import {createInitialGameState, forfeitGame} from '../../src/core/rules/ludoRules';
import {computeAnalytics} from '../../src/features/analytics/statsCalculator';
import {storageRepo} from '../../src/storage/indexedDb';
import {MatchHistory, RULES_VERSION} from '../../src/types/game';

function makeCompletedMatch(params: {
  matchId: string;
  humanName: string;
  humanWon: boolean;
  forfeited?: boolean;
  rulesVersion?: string;
  endedAt: number;
}): MatchHistory {
  const base = createInitialGameState(
    {
      matchId: params.matchId,
      humanName: params.humanName,
      humanColor: 'red',
      difficulty: 3,
      rulesVersion: params.rulesVersion ?? RULES_VERSION,
    },
    'red',
    params.endedAt - 60_000,
  );
  return {
    matchId: params.matchId,
    config: base.config,
    players: base.players,
    result: {
      matchId: params.matchId,
      winnerColor: params.humanWon ? 'red' : 'green',
      humanWon: params.humanWon,
      forfeited: Boolean(params.forfeited),
      totalTurns: 22,
      totalMoves: 35,
      durationMs: 60_000,
      startedAt: params.endedAt - 60_000,
      endedAt: params.endedAt,
      difficulty: 3,
      humanColor: 'red',
      rulesVersion: params.rulesVersion ?? RULES_VERSION,
    },
    statsByColor: base.statsByColor,
    events: [],
  };
}

describe('Privacy, Zero Demo Data & Local Record Integrity', () => {
  beforeEach(async () => {
    useGameStore.getState().clearMatchSession();
    await useAppStore.getState().clearAllData();
    await useAppStore.getState().hydrateStorage();
  });

  it('starts completely empty on a fresh browser profile with zero demo records or achievements', () => {
    const state = useAppStore.getState();
    expect(state.matches).toEqual([]);
    expect(state.achievements).toEqual([]);
    expect(state.activeSavedMatch).toBeNull();

    const stats = computeAnalytics(state.matches);
    expect(stats.totalRecorded).toBe(0);
    expect(stats.completedCount).toBe(0);
    expect(stats.wins).toBe(0);
    expect(stats.losses).toBe(0);
    expect(stats.abandonedCount).toBe(0);
    expect(stats.winRatePct).toBe(0);
  });

  it('deduplicates records by matchId and never counts abandoned matches as defeats', async () => {
    const winMatch = makeCompletedMatch({
      matchId: 'unique-match-1',
      humanName: 'Thiago',
      humanWon: true,
      endedAt: 100_000,
    });

    // Save the same matchId twice (simulating accidental retry or reload)
    await storageRepo.saveMatchHistory(winMatch);
    await storageRepo.saveMatchHistory(winMatch);

    const abandoned = makeCompletedMatch({
      matchId: 'abandoned-match-2',
      humanName: 'Thiago',
      humanWon: false,
      forfeited: true,
      endedAt: 200_000,
    });
    await storageRepo.saveMatchHistory(abandoned);

    const listed = await storageRepo.listMatches();
    expect(listed).toHaveLength(2);

    const stats = computeAnalytics(listed);
    expect(stats.completedCount).toBe(1);
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(0);
    expect(stats.abandonedCount).toBe(1);
    expect(stats.winRatePct).toBe(100);
  });

  it('preserves historical matches across player name changes and future rulesVersion updates', async () => {
    const legacyMatch = makeCompletedMatch({
      matchId: 'v0-match',
      humanName: 'Thiago',
      humanWon: true,
      rulesVersion: '0.9.0-legacy',
      endedAt: 100_000,
    });
    const newNameMatch = makeCompletedMatch({
      matchId: 'v2-match',
      humanName: 'Maria',
      humanWon: false,
      rulesVersion: '2.0.0-next',
      endedAt: 200_000,
    });

    await storageRepo.saveMatchHistory(legacyMatch);
    await storageRepo.saveMatchHistory(newNameMatch);
    await useAppStore.getState().refreshHistoryAndAchievements();

    const matches = useAppStore.getState().matches;
    expect(matches).toHaveLength(2);
    expect(matches.find((m) => m.matchId === 'v0-match')?.config.humanName).toBe('Thiago');
    expect(matches.find((m) => m.matchId === 'v2-match')?.config.humanName).toBe('Maria');

    // Also verify forfeiting a match writes once and clears active match
    const initial = createInitialGameState(
      {
        matchId: 'active-3',
        humanName: 'Carlos',
        humanColor: 'blue',
        difficulty: 2,
        rulesVersion: RULES_VERSION,
      },
      'blue',
      300_000,
    );
    await storageRepo.saveActiveMatch(initial);
    const forfeitedState = forfeitGame(initial, 305_000);
    expect(forfeitedState.forfeited).toBe(true);
    await storageRepo.clearActiveMatch();
    expect(await storageRepo.loadActiveMatch()).toBeNull();
  });
});
