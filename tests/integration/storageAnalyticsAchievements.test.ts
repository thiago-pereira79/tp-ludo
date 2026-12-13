import {describe, expect, it} from 'vitest';
import {applyDiceRoll, applyMove, createInitialGameState} from '../../src/core/rules/ludoRules';
import {evaluateAchievementsAfterMatch} from '../../src/features/achievements/achievementEngine';
import {computeAnalytics} from '../../src/features/analytics/statsCalculator';
import {storageRepo} from '../../src/storage/indexedDb';
import {DEFAULT_PREFERENCES} from '../../src/storage/preferencesStore';
import {MatchHistory, RULES_VERSION} from '../../src/types/game';

describe('Analytics, Achievements, and Backup Schema Validation', () => {
  it('excludes abandoned and tutorial matches from win rate denominator', () => {
    const baseState = createInitialGameState(
      {
        matchId: 'm1',
        humanName: 'P',
        humanColor: 'red',
        difficulty: 3,
        rulesVersion: RULES_VERSION,
      },
      'red',
      1000,
    );

    const winMatch: MatchHistory = {
      matchId: 'm1',
      config: baseState.config,
      players: baseState.players,
      result: {
        matchId: 'm1',
        winnerColor: 'red',
        humanWon: true,
        forfeited: false,
        totalTurns: 25,
        totalMoves: 40,
        durationMs: 120000,
        startedAt: 1000,
        endedAt: 121000,
        difficulty: 3,
        humanColor: 'red',
        rulesVersion: RULES_VERSION,
      },
      statsByColor: baseState.statsByColor,
      events: [],
    };

    const abandonedMatch: MatchHistory = {
      ...winMatch,
      matchId: 'm2',
      result: {...winMatch.result, matchId: 'm2', humanWon: false, forfeited: true},
    };

    const tutorialMatch: MatchHistory = {
      ...winMatch,
      matchId: 'm-tut',
      config: {...winMatch.config, matchId: 'm-tut', isTutorial: true},
      result: {...winMatch.result, matchId: 'm-tut'},
    };

    const summary = computeAnalytics([winMatch, abandonedMatch, tutorialMatch]);
    expect(summary.completedCount).toBe(1);
    expect(summary.abandonedCount).toBe(1);
    expect(summary.winRatePct).toBe(100);
  });

  it('unlocks achievements from real match outcomes', () => {
    let state = createInitialGameState(
      {
        matchId: 'ach-1',
        humanName: 'P',
        humanColor: 'red',
        difficulty: 5,
        rulesVersion: RULES_VERSION,
      },
      'red',
      1000,
    );
    state = applyDiceRoll(state, 6, 1001);
    state = applyMove(state, 'red-0', 1002);
    state = {...state, winnerColor: 'red', phase: 'GAME_OVER'};

    const unlocked = evaluateAchievementsAfterMatch(state, [], [], 2000);
    const ids = unlocked.map((u) => u.id);
    expect(ids).toContain('first_move');
    expect(ids).toContain('first_victory');
    expect(ids).toContain('grandmaster_expert');
    expect(ids).toContain('perfect_defense');
  });

  it('validates exported backups and rejects corrupted JSON imports', async () => {
    const bundle = await storageRepo.exportBackup(DEFAULT_PREFERENCES);
    const valid = storageRepo.validateBackupJson(JSON.stringify(bundle));
    expect(valid.ok).toBe(true);

    const invalid = storageRepo.validateBackupJson('{"app": "WRONG"}');
    expect(invalid.ok).toBe(false);
  });
});
