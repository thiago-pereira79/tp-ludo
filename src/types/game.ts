export const RULES_VERSION = '1.0.0' as const;

export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';

export const PLAYER_COLORS_CLOCKWISE: readonly PlayerColor[] = [
  'red',
  'green',
  'yellow',
  'blue',
] as const;

export type PieceStatus = 'base' | 'active' | 'home_stretch' | 'finished';

export interface Piece {
  readonly id: string; // e.g., 'red-0'
  readonly color: PlayerColor;
  readonly index: 0 | 1 | 2 | 3;
  /**
   * Relative step progress for this color:
   * -1 = inside home base
   * 0..50 = shared 52-cell main track
   * 51..55 = exclusive 5-cell home stretch
   * 56 = finished in central arrival triangle
   */
  readonly step: number;
  readonly status: PieceStatus;
}

export type AIPersonalityId = 'atlas' | 'nexus' | 'orion';

export type AIDifficulty = 1 | 2 | 3 | 4 | 5;

export type AIAlgorithm =
  | 'random'
  | 'rule_based'
  | 'weighted_heuristics'
  | 'monte_carlo'
  | 'mcts';

export interface AIPersonalityProfile {
  readonly id: AIPersonalityId;
  readonly name: string;
  readonly titleKey: string;
  readonly taglineKey: string;
  readonly descriptionKey: string;
  readonly weights: {
    readonly capture: number;
    readonly finish: number;
    readonly exitBase: number;
    readonly enterHomeStretch: number;
    readonly landSafe: number;
    readonly leaveSafePenalty: number;
    readonly riskPenalty: number;
    readonly progressFactor: number;
    readonly extraTurnBonus: number;
  };
}

export interface HumanPlayer {
  readonly id: string;
  readonly kind: 'human';
  readonly name: string;
  readonly color: PlayerColor;
  readonly seatIndex: 0 | 1 | 2 | 3;
}

export interface BotPlayer {
  readonly id: string;
  readonly kind: 'bot';
  readonly name: string;
  readonly personality: AIPersonalityId;
  readonly difficulty: AIDifficulty;
  readonly algorithm: AIAlgorithm;
  readonly color: PlayerColor;
  readonly seatIndex: 0 | 1 | 2 | 3;
}

export type Player = HumanPlayer | BotPlayer;

export interface BoardPosition {
  readonly row: number; // 0..14 (fractional allowed for finish / safe offsets)
  readonly col: number; // 0..14
}

export interface BoardCell {
  readonly id: string;
  readonly row: number;
  readonly col: number;
  readonly kind: 'track' | 'start' | 'safe' | 'home_stretch' | 'base_slot' | 'finish';
  readonly trackIndex?: number;
  readonly color?: PlayerColor;
}

export interface Capture {
  readonly capturedPieceId: string;
  readonly capturedColor: PlayerColor;
  readonly globalTrackIndex: number;
  readonly returnedFromStep: number;
}

export interface LegalMove {
  readonly pieceId: string;
  readonly color: PlayerColor;
  readonly fromStep: number;
  readonly toStep: number;
  readonly diceValue: number;
  readonly isExitBase: boolean;
  readonly isFinish: boolean;
  readonly entersHomeStretch: boolean;
  readonly landsOnSafeSquare: boolean;
  readonly leavesSafeSquare: boolean;
  readonly globalTrackIndex: number | null;
  readonly capture: Capture | null;
  readonly grantsExtraTurn: boolean;
}

export interface Move extends LegalMove {
  readonly moveNumber: number;
}

export interface MoveEvaluation {
  readonly pieceId: string;
  readonly score: number;
  readonly winEstimate?: number;
  readonly riskEstimate: number;
  readonly factors: ReadonlyArray<{
    readonly key: string;
    readonly value: number;
  }>;
}

export interface AIExplanation {
  readonly botId: string;
  readonly botName: string;
  readonly personality: AIPersonalityId;
  readonly algorithm: AIAlgorithm;
  readonly difficulty: AIDifficulty;
  readonly diceValue: number;
  readonly chosenPieceId: string;
  readonly availableMoves: readonly MoveEvaluation[];
  readonly strategicBenefitKey: string;
  readonly summaryKey: string;
  readonly summaryParams: Record<string, string | number>;
  readonly riskEstimate: number;
  readonly processingTimeMs: number;
  readonly simulationsCount: number;
  readonly depthReached: number | null;
  readonly winEstimate: number | null;
  readonly usesStrategicEvaluation: boolean;
}

export interface AIDecision {
  readonly move: LegalMove;
  readonly explanation: AIExplanation;
}

export type GamePhase =
  | 'IDLE'
  | 'GAME_SETUP'
  | 'GAME_STARTING'
  | 'WAITING_TURN'
  | 'WAITING_DICE_ROLL'
  | 'ROLLING_DICE'
  | 'VALIDATING_MOVES'
  | 'SELECTING_PIECE'
  | 'AI_THINKING'
  | 'MOVING_PIECE'
  | 'RESOLVING_MOVE'
  | 'CAPTURING_PIECE'
  | 'EXTRA_TURN'
  | 'TURN_END'
  | 'PAUSED'
  | 'GAME_OVER';

export type AnimationSpeed = 'normal' | 'fast' | 'instant';

export interface GameConfig {
  readonly matchId: string;
  readonly humanName: string;
  readonly humanColor: PlayerColor;
  readonly difficulty: AIDifficulty;
  readonly rulesVersion: string;
  readonly isTutorial?: boolean;
}

export interface TurnState {
  readonly turnNumber: number;
  readonly activeColor: PlayerColor;
  readonly consecutiveSixes: number;
  readonly lastDiceRoll: number | null;
  readonly hasRolledThisSubturn: boolean;
  readonly legalMoves: readonly LegalMove[];
  readonly pendingExtraTurn: boolean;
}

export interface PlayerMatchStats {
  readonly rolls: number;
  readonly sixesRolled: number;
  readonly tripleSixForfeits: number;
  readonly capturesMade: number;
  readonly capturesLost: number;
  readonly safeSquareLandings: number;
  readonly diceCounts: readonly [number, number, number, number, number, number];
}

export type GameEventType =
  | 'MATCH_STARTED'
  | 'TURN_STARTED'
  | 'DICE_ROLLED'
  | 'TRIPLE_SIX_DISCARDED'
  | 'NO_LEGAL_MOVES'
  | 'PIECE_MOVED'
  | 'PIECE_CAPTURED'
  | 'PIECE_FINISHED'
  | 'EXTRA_TURN_GRANTED'
  | 'TURN_ENDED'
  | 'MATCH_WON'
  | 'MATCH_FORFEITED';

export interface GameEvent {
  readonly id: string;
  readonly index: number;
  readonly timestamp: number;
  readonly type: GameEventType;
  readonly turnNumber: number;
  readonly actorColor: PlayerColor;
  readonly diceValue?: number;
  readonly move?: Move;
  readonly aiExplanation?: AIExplanation;
  readonly extraTurnReason?: 'rolled_six' | 'capture';
  readonly winnerColor?: PlayerColor;
}

export interface GameState {
  readonly matchId: string;
  readonly config: GameConfig;
  readonly phase: GamePhase;
  readonly phaseBeforePause: GamePhase | null;
  readonly players: Record<PlayerColor, Player>;
  readonly pieces: Record<string, Piece>;
  readonly turn: TurnState;
  readonly moveCount: number;
  readonly events: readonly GameEvent[];
  readonly statsByColor: Record<PlayerColor, PlayerMatchStats>;
  readonly winnerColor: PlayerColor | null;
  readonly forfeited: boolean;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly lastUpdatedAt: number;
}

export interface GameResult {
  readonly matchId: string;
  readonly winnerColor: PlayerColor;
  readonly humanWon: boolean;
  readonly forfeited: boolean;
  readonly totalTurns: number;
  readonly totalMoves: number;
  readonly durationMs: number;
  readonly startedAt: number;
  readonly endedAt: number;
  readonly difficulty: AIDifficulty;
  readonly humanColor: PlayerColor;
  readonly rulesVersion: string;
}

export interface MatchHistory {
  readonly matchId: string;
  readonly config: GameConfig;
  readonly players: Record<PlayerColor, Player>;
  readonly result: GameResult;
  readonly statsByColor: Record<PlayerColor, PlayerMatchStats>;
  readonly events: readonly GameEvent[];
}

export interface LabBotSlotConfig {
  readonly color: PlayerColor;
  readonly personality: AIPersonalityId;
  readonly difficulty: AIDifficulty;
}

export interface LabExperimentResult {
  readonly id: string;
  readonly createdAt: number;
  readonly seed: number;
  readonly matchesRequested: number;
  readonly matchesCompleted: number;
  readonly cancelled: boolean;
  readonly slots: Record<PlayerColor, LabBotSlotConfig>;
  readonly winsByColor: Record<PlayerColor, number>;
  readonly avgTurns: number;
  readonly capturesByColor: Record<PlayerColor, number>;
  readonly diceDistribution: readonly [number, number, number, number, number, number];
  readonly totalDurationMs: number;
}

export type ThemeMode = 'light' | 'lavender' | 'dark' | 'system';
export type SupportedLanguage = 'pt-BR' | 'en' | 'es';

export interface UserPreferences {
  readonly theme: ThemeMode;
  readonly language: SupportedLanguage;
  readonly soundEnabled: boolean;
  readonly animationSpeed: AnimationSpeed;
  readonly botSpeed: AnimationSpeed;
  readonly showAIExplainability: boolean;
  readonly showStrategicHints: boolean;
  readonly reducedMotion: boolean;
  readonly defaultPlayerName: string;
}

export type AchievementId =
  | 'first_move'
  | 'first_victory'
  | 'strategist_intermediate'
  | 'tactician_advanced'
  | 'grandmaster_expert'
  | 'hunter_10'
  | 'perfect_defense'
  | 'safe_journey_25'
  | 'triple_six_survivor';

export interface UnlockedAchievement {
  readonly id: AchievementId;
  readonly unlockedAt: number;
  readonly matchId: string;
}
