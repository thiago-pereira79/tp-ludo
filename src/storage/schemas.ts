import {z} from 'zod';

export const PlayerColorSchema = z.enum(['red', 'green', 'yellow', 'blue']);
export const AIPersonalitySchema = z.enum(['atlas', 'nexus', 'orion']);
export const AIDifficultySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);
export const AIAlgorithmSchema = z.enum([
  'random',
  'rule_based',
  'weighted_heuristics',
  'monte_carlo',
  'mcts',
]);

export const UserPreferencesSchema = z.object({
  theme: z.enum(['light', 'lavender', 'dark', 'system']),
  language: z.enum(['pt-BR', 'en', 'es']),
  soundEnabled: z.boolean(),
  animationSpeed: z.enum(['normal', 'fast', 'instant']),
  botSpeed: z.enum(['normal', 'fast', 'instant']),
  showAIExplainability: z.boolean(),
  showStrategicHints: z.boolean(),
  reducedMotion: z.boolean(),
  defaultPlayerName: z.string().max(32),
});

export const PieceSchema = z.object({
  id: z.string(),
  color: PlayerColorSchema,
  index: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  step: z.number().int().min(-1).max(56),
  status: z.enum(['base', 'active', 'home_stretch', 'finished']),
});

export const PlayerStatsSchema = z.object({
  rolls: z.number().int().min(0),
  sixesRolled: z.number().int().min(0),
  tripleSixForfeits: z.number().int().min(0),
  capturesMade: z.number().int().min(0),
  capturesLost: z.number().int().min(0),
  safeSquareLandings: z.number().int().min(0),
  diceCounts: z.tuple([
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
  ]),
});

export const MatchHistorySchema = z.object({
  matchId: z.string().min(1),
  config: z.object({
    matchId: z.string(),
    humanName: z.string().max(40),
    humanColor: PlayerColorSchema,
    difficulty: AIDifficultySchema,
    rulesVersion: z.string(),
    isTutorial: z.boolean().optional(),
  }),
  players: z.record(PlayerColorSchema, z.any()),
  result: z.object({
    matchId: z.string(),
    winnerColor: PlayerColorSchema,
    humanWon: z.boolean(),
    forfeited: z.boolean(),
    totalTurns: z.number().int().min(1),
    totalMoves: z.number().int().min(0),
    durationMs: z.number().min(0),
    startedAt: z.number(),
    endedAt: z.number(),
    difficulty: AIDifficultySchema,
    humanColor: PlayerColorSchema,
    rulesVersion: z.string(),
  }),
  statsByColor: z.record(PlayerColorSchema, PlayerStatsSchema),
  events: z.array(z.any()),
});

export const UnlockedAchievementSchema = z.object({
  id: z.enum([
    'first_move',
    'first_victory',
    'strategist_intermediate',
    'tactician_advanced',
    'grandmaster_expert',
    'hunter_10',
    'perfect_defense',
    'safe_journey_25',
    'triple_six_survivor',
  ]),
  unlockedAt: z.number(),
  matchId: z.string(),
});

export const LabExperimentSchema = z.object({
  id: z.string(),
  createdAt: z.number(),
  seed: z.number(),
  matchesRequested: z.number().int().min(1).max(100),
  matchesCompleted: z.number().int().min(0).max(100),
  cancelled: z.boolean(),
  slots: z.record(
    PlayerColorSchema,
    z.object({
      color: PlayerColorSchema,
      personality: AIPersonalitySchema,
      difficulty: AIDifficultySchema,
    }),
  ),
  winsByColor: z.record(PlayerColorSchema, z.number().int().min(0)),
  avgTurns: z.number().min(0),
  capturesByColor: z.record(PlayerColorSchema, z.number().int().min(0)),
  diceDistribution: z.tuple([
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
    z.number().int().min(0),
  ]),
  totalDurationMs: z.number().min(0),
});

export const BackupBundleSchema = z.object({
  app: z.literal('TP_LUDO'),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.number(),
  preferences: UserPreferencesSchema,
  matches: z.array(MatchHistorySchema),
  achievements: z.array(UnlockedAchievementSchema),
  labExperiments: z.array(LabExperimentSchema).optional().default([]),
});

export type BackupBundle = z.infer<typeof BackupBundleSchema>;
