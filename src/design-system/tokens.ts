import {AIDifficulty, PlayerColor} from '../types/game';

export interface PlayerColorTheme {
  readonly id: PlayerColor;
  readonly hex: string;
  readonly hexDark: string;
  readonly hexLight: string;
  readonly softBg: string;
  readonly border: string;
  readonly textOnSolid: string;
  readonly symbolLabel: string;
}

export const PLAYER_COLOR_TOKENS: Record<PlayerColor, PlayerColorTheme> = {
  red: {
    id: 'red',
    hex: '#FF6268',
    hexDark: '#DF4349',
    hexLight: '#FF9296',
    softBg: '#FFE8E9',
    border: 'border-[#FF6268]',
    textOnSolid: '#2B231D',
    symbolLabel: '▲',
  },
  green: {
    id: 'green',
    hex: '#43C98B',
    hexDark: '#2CA56D',
    hexLight: '#76DFAD',
    softBg: '#E4F9EF',
    border: 'border-[#43C98B]',
    textOnSolid: '#2B231D',
    symbolLabel: '◆',
  },
  yellow: {
    id: 'yellow',
    hex: '#FFC83D',
    hexDark: '#DBA016',
    hexLight: '#FFDC7A',
    softBg: '#FFF4D6',
    border: 'border-[#FFC83D]',
    textOnSolid: '#2B231D',
    symbolLabel: '●',
  },
  blue: {
    id: 'blue',
    hex: '#65A7FF',
    hexDark: '#3F83DE',
    hexLight: '#97C5FF',
    softBg: '#E6F1FF',
    border: 'border-[#65A7FF]',
    textOnSolid: '#2B231D',
    symbolLabel: '■',
  },
};

export interface CasualDifficultyOption {
  readonly id: 'easy' | 'medium' | 'hard';
  readonly level: AIDifficulty;
  readonly labelKey: string;
  readonly accentHex: string;
}

/**
 * Three friendly difficulty tiers mapped directly to the validated engine AI levels:
 * Easy -> Level 2 (Rule-Based AI)
 * Medium -> Level 3 (Weighted Heuristics)
 * Hard -> Level 5 (Stochastic Multi-Agent MCTS)
 */
export const CASUAL_DIFFICULTIES: readonly CasualDifficultyOption[] = [
  {id: 'easy', level: 2, labelKey: 'setup.difficulties.easy', accentHex: '#43C98B'},
  {id: 'medium', level: 3, labelKey: 'setup.difficulties.medium', accentHex: '#FFC83D'},
  {id: 'hard', level: 5, labelKey: 'setup.difficulties.hard', accentHex: '#FF6268'},
] as const;

export interface DifficultyMeta {
  readonly level: AIDifficulty;
  readonly code: string;
  readonly algorithmKey: string;
  readonly labelKey: string;
  readonly summaryKey: string;
}

export const DIFFICULTY_LEVELS: readonly DifficultyMeta[] = [
  {
    level: 1,
    code: 'L1',
    algorithmKey: 'random',
    labelKey: 'ai.levels.1.name',
    summaryKey: 'ai.levels.1.summary',
  },
  {
    level: 2,
    code: 'L2',
    algorithmKey: 'rule_based',
    labelKey: 'ai.levels.2.name',
    summaryKey: 'ai.levels.2.summary',
  },
  {
    level: 3,
    code: 'L3',
    algorithmKey: 'weighted_heuristics',
    labelKey: 'ai.levels.3.name',
    summaryKey: 'ai.levels.3.summary',
  },
  {
    level: 4,
    code: 'L4',
    algorithmKey: 'monte_carlo',
    labelKey: 'ai.levels.4.name',
    summaryKey: 'ai.levels.4.summary',
  },
  {
    level: 5,
    code: 'L5',
    algorithmKey: 'mcts',
    labelKey: 'ai.levels.5.name',
    summaryKey: 'ai.levels.5.summary',
  },
] as const;

export const ANIMATION_TIMINGS_MS = {
  normal: {
    diceRoll: 480,
    stepHop: 130,
    botThinkMin: 400,
    afterTurnPause: 250,
  },
  fast: {
    diceRoll: 230,
    stepHop: 65,
    botThinkMin: 180,
    afterTurnPause: 110,
  },
  instant: {
    diceRoll: 40,
    stepHop: 15,
    botThinkMin: 40,
    afterTurnPause: 25,
  },
} as const;
