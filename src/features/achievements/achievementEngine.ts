import {
  AchievementId,
  GameState,
  MatchHistory,
  UnlockedAchievement,
} from '../../types/game';

export interface AchievementDefinition {
  readonly id: AchievementId;
  readonly titleKey: string;
  readonly descriptionKey: string;
  readonly criteriaKey: string;
}

export const ACHIEVEMENT_DEFINITIONS: readonly AchievementDefinition[] = [
  {
    id: 'first_move',
    titleKey: 'achievements.items.first_move.title',
    descriptionKey: 'achievements.items.first_move.desc',
    criteriaKey: 'achievements.items.first_move.criteria',
  },
  {
    id: 'first_victory',
    titleKey: 'achievements.items.first_victory.title',
    descriptionKey: 'achievements.items.first_victory.desc',
    criteriaKey: 'achievements.items.first_victory.criteria',
  },
  {
    id: 'strategist_intermediate',
    titleKey: 'achievements.items.strategist_intermediate.title',
    descriptionKey: 'achievements.items.strategist_intermediate.desc',
    criteriaKey: 'achievements.items.strategist_intermediate.criteria',
  },
  {
    id: 'tactician_advanced',
    titleKey: 'achievements.items.tactician_advanced.title',
    descriptionKey: 'achievements.items.tactician_advanced.desc',
    criteriaKey: 'achievements.items.tactician_advanced.criteria',
  },
  {
    id: 'grandmaster_expert',
    titleKey: 'achievements.items.grandmaster_expert.title',
    descriptionKey: 'achievements.items.grandmaster_expert.desc',
    criteriaKey: 'achievements.items.grandmaster_expert.criteria',
  },
  {
    id: 'hunter_10',
    titleKey: 'achievements.items.hunter_10.title',
    descriptionKey: 'achievements.items.hunter_10.desc',
    criteriaKey: 'achievements.items.hunter_10.criteria',
  },
  {
    id: 'perfect_defense',
    titleKey: 'achievements.items.perfect_defense.title',
    descriptionKey: 'achievements.items.perfect_defense.desc',
    criteriaKey: 'achievements.items.perfect_defense.criteria',
  },
  {
    id: 'safe_journey_25',
    titleKey: 'achievements.items.safe_journey_25.title',
    descriptionKey: 'achievements.items.safe_journey_25.desc',
    criteriaKey: 'achievements.items.safe_journey_25.criteria',
  },
  {
    id: 'triple_six_survivor',
    titleKey: 'achievements.items.triple_six_survivor.title',
    descriptionKey: 'achievements.items.triple_six_survivor.desc',
    criteriaKey: 'achievements.items.triple_six_survivor.criteria',
  },
] as const;

export function evaluateAchievementsAfterMatch(
  finalState: GameState,
  allMatches: readonly MatchHistory[],
  alreadyUnlocked: readonly UnlockedAchievement[],
  now: number = Date.now(),
): UnlockedAchievement[] {
  if (finalState.config.isTutorial) {
    return [];
  }

  const unlockedSet = new Set(alreadyUnlocked.map((a) => a.id));
  const newlyUnlocked: UnlockedAchievement[] = [];
  const humanColor = finalState.config.humanColor;
  const humanWon = finalState.winnerColor === humanColor && !finalState.forfeited;
  const realMatches = allMatches.filter((m) => !m.config.isTutorial);

  const unlock = (id: AchievementId) => {
    if (!unlockedSet.has(id)) {
      unlockedSet.add(id);
      newlyUnlocked.push({id, unlockedAt: now, matchId: finalState.matchId});
    }
  };

  const humanMovedInMatch = finalState.events.some(
    (e) => e.type === 'PIECE_MOVED' && e.actorColor === humanColor,
  );
  if (humanMovedInMatch) {
    unlock('first_move');
  }

  if (humanWon) {
    unlock('first_victory');
    if (finalState.config.difficulty >= 3) unlock('strategist_intermediate');
    if (finalState.config.difficulty >= 4) unlock('tactician_advanced');
    if (finalState.config.difficulty >= 5) unlock('grandmaster_expert');

    if (finalState.statsByColor[humanColor].capturesLost === 0) {
      unlock('perfect_defense');
    }
    if (finalState.statsByColor[humanColor].tripleSixForfeits > 0) {
      unlock('triple_six_survivor');
    }
  }

  const totalHumanCaptures = realMatches.reduce(
    (acc, m) => acc + (m.statsByColor[m.config.humanColor]?.capturesMade ?? 0),
    0,
  );
  if (totalHumanCaptures >= 10) {
    unlock('hunter_10');
  }

  const totalSafeLandings = realMatches.reduce(
    (acc, m) => acc + (m.statsByColor[m.config.humanColor]?.safeSquareLandings ?? 0),
    0,
  );
  if (totalSafeLandings >= 25) {
    unlock('safe_journey_25');
  }

  return newlyUnlocked;
}
