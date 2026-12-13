import {create} from 'zustand';
import {requestBotDecisionAsync, PendingDecisionHandle} from '../../ai/workerClient';
import {getCoordForStep, getStepPath} from '../../core/board/boardMap';
import {defaultCryptoRng, pickStartingPlayer, rollDice} from '../../core/dice/rng';
import {
  applyAIDecision,
  applyDiceRoll,
  applyMove,
  createInitialGameState,
  forfeitGame,
} from '../../core/rules/ludoRules';
import {ANIMATION_TIMINGS_MS} from '../../design-system/tokens';
import {evaluateAchievementsAfterMatch} from '../../features/achievements/achievementEngine';
import {soundEngine} from '../../infrastructure/audio/soundEngine';
import {storageRepo} from '../../storage/indexedDb';
import {
  AIDifficulty,
  AIExplanation,
  BoardPosition,
  GameConfig,
  GameState,
  MatchHistory,
  PlayerColor,
  RULES_VERSION,
  UnlockedAchievement,
} from '../../types/game';
import {useAppStore} from './useAppStore';

export interface AnimatingPieceState {
  readonly pieceId: string;
  readonly coord: BoardPosition;
}

interface GameControllerState {
  game: GameState | null;
  isDiceRolling: boolean;
  displayDiceValue: 1 | 2 | 3 | 4 | 5 | 6;
  animatingPiece: AnimatingPieceState | null;
  lastAIExplanation: AIExplanation | null;
  selectedPieceId: string | null;
  hoveredPieceId: string | null;
  bannerNoticeKey: string | null;
  bannerNoticeParams: Record<string, string | number> | null;
  newlyUnlockedAchievements: UnlockedAchievement[];
  sessionEpoch: number;

  startNewMatch: (params: {
    humanName: string;
    humanColor: PlayerColor;
    difficulty: AIDifficulty;
  }) => Promise<void>;
  resumeSavedMatch: (saved: GameState) => void;
  pauseMatch: () => void;
  resumeFromPause: () => void;
  forfeitCurrentMatch: () => Promise<void>;
  clearMatchSession: () => void;

  rollHumanDice: () => Promise<void>;
  selectHumanPiece: (pieceId: string) => Promise<void>;
  setHoveredPieceId: (pieceId: string | null) => void;
  setSelectedPieceId: (pieceId: string | null) => void;
}

let activeBotHandle: PendingDecisionHandle | null = null;
const activeTimers = new Set<ReturnType<typeof setTimeout>>();

function clearAllPendingAsync(): void {
  if (activeBotHandle) {
    activeBotHandle.cancel();
    activeBotHandle = null;
  }
  for (const t of activeTimers) {
    clearTimeout(t);
  }
  activeTimers.clear();
}

function waitMs(ms: number, epochCheck: () => boolean): Promise<boolean> {
  if (ms <= 0) return Promise.resolve(epochCheck());
  return new Promise((resolve) => {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      resolve(epochCheck());
    }, ms);
    activeTimers.add(id);
  });
}

function getSpeedProfile(kind: 'animation' | 'bot') {
  const prefs = useAppStore.getState().preferences;
  if (prefs.reducedMotion) return ANIMATION_TIMINGS_MS.instant;
  const speed = kind === 'animation' ? prefs.animationSpeed : prefs.botSpeed;
  return ANIMATION_TIMINGS_MS[speed];
}

async function persistCompletedMatch(
  finalState: GameState,
  shouldClearActiveMatch: () => boolean = () => true,
): Promise<UnlockedAchievement[]> {
  const clearActivePromise = shouldClearActiveMatch()
    ? storageRepo.clearActiveMatch().then(() => {
        if (shouldClearActiveMatch()) {
          useAppStore.getState().setActiveSavedMatch(null);
        }
      })
    : Promise.resolve();

  if (finalState.config.isTutorial) {
    await clearActivePromise;
    return [];
  }

  const endedAt = finalState.endedAt ?? Date.now();
  const historyRecord: MatchHistory = {
    matchId: finalState.matchId,
    config: finalState.config,
    players: finalState.players,
    result: {
      matchId: finalState.matchId,
      winnerColor: finalState.winnerColor ?? finalState.config.humanColor,
      humanWon:
        !finalState.forfeited && finalState.winnerColor === finalState.config.humanColor,
      forfeited: finalState.forfeited,
      totalTurns: finalState.turn.turnNumber,
      totalMoves: finalState.moveCount,
      durationMs: Math.max(0, endedAt - finalState.startedAt),
      startedAt: finalState.startedAt,
      endedAt,
      difficulty: finalState.config.difficulty,
      humanColor: finalState.config.humanColor,
      rulesVersion: finalState.config.rulesVersion,
    },
    statsByColor: finalState.statsByColor,
    events: finalState.events,
  };

  // Immediately surface the deduplicated record in memory so SPA navigation sees it right away
  const currentMatches = useAppStore.getState().matches;
  useAppStore.setState({
    matches: [
      historyRecord,
      ...currentMatches.filter((m) => m.matchId !== historyRecord.matchId),
    ],
  });

  await Promise.all([clearActivePromise, storageRepo.saveMatchHistory(historyRecord)]);

  const [allMatches, existingAchievements] = await Promise.all([
    storageRepo.listMatches(),
    storageRepo.listAchievements(),
  ]);

  const unlocked = evaluateAchievementsAfterMatch(
    finalState,
    allMatches,
    existingAchievements,
    endedAt,
  );
  if (unlocked.length > 0) {
    await storageRepo.unlockAchievements(unlocked);
  }

  await useAppStore.getState().refreshHistoryAndAchievements();
  return unlocked;
}

export const useGameStore = create<GameControllerState>((set, get) => {
  const animatePieceSteps = async (
    pieceId: string,
    color: PlayerColor,
    pieceIndex: 0 | 1 | 2 | 3,
    fromStep: number,
    toStep: number,
    epoch: number,
  ): Promise<boolean> => {
    const check = () => get().sessionEpoch === epoch && get().game?.phase !== 'PAUSED';
    const timings = getSpeedProfile('animation');
    const waypoints = getStepPath(color, pieceIndex, fromStep, toStep);

    if (timings.stepHop <= 20 || waypoints.length === 0) {
      return check();
    }

    for (let i = 0; i < waypoints.length; i += 1) {
      if (!check()) {
        set({animatingPiece: null});
        return false;
      }
      set({animatingPiece: {pieceId, coord: waypoints[i]}});
      soundEngine.playStepHop(i);
      const ok = await waitMs(timings.stepHop, check);
      if (!ok) {
        set({animatingPiece: null});
        return false;
      }
    }

    set({animatingPiece: null});
    return check();
  };

  const runBotLoopIfNeeded = async (epoch: number): Promise<void> => {
    const check = () => {
      const s = get();
      return (
        s.sessionEpoch === epoch &&
        s.game !== null &&
        s.game.phase !== 'PAUSED' &&
        s.game.phase !== 'GAME_OVER'
      );
    };

    while (check()) {
      const current = get().game!;
      const activePlayer = current.players[current.turn.activeColor];
      if (activePlayer.kind !== 'bot') {
        break;
      }

      const botTimings = getSpeedProfile('bot');
      const animTimings = getSpeedProfile('animation');

      // Pause briefly before bot rolls so player tracks turn transfer
      const okBeforeRoll = await waitMs(botTimings.botThinkMin, check);
      if (!okBeforeRoll) break;

      // Roll dice using the exact same unbiased Web Crypto RNG
      const rolled = rollDice(defaultCryptoRng);
      soundEngine.playDiceRoll();
      set({
        isDiceRolling: true,
        displayDiceValue: rolled,
        game: {...get().game!, phase: 'ROLLING_DICE'},
      });

      const okAfterDice = await waitMs(animTimings.diceRoll, check);
      if (!okAfterDice) break;

      soundEngine.playDiceSettle(rolled === 6);
      set({isDiceRolling: false});

      const afterRoll = applyDiceRoll(get().game!, rolled, Date.now());
      set({game: afterRoll});
      void storageRepo.saveActiveMatch(afterRoll);

      // Check triple-six penalty or no legal moves
      const lastEvt = afterRoll.events[afterRoll.events.length - 1];
      if (lastEvt?.type === 'TURN_STARTED' && afterRoll.turn.activeColor !== activePlayer.color) {
        const hadTripleSix = afterRoll.events.some(
          (e) =>
            e.turnNumber === current.turn.turnNumber &&
            e.actorColor === activePlayer.color &&
            e.type === 'TRIPLE_SIX_DISCARDED',
        );
        set({
          bannerNoticeKey: hadTripleSix ? 'game.notices.tripleSix' : 'game.notices.noMoves',
          bannerNoticeParams: {player: activePlayer.name},
        });
        await waitMs(botTimings.afterTurnPause, check);
        continue;
      }

      if (afterRoll.turn.legalMoves.length === 0) {
        // Rolled 6 with no moves -> extra roll
        set({
          bannerNoticeKey: 'game.notices.extraRollSix',
          bannerNoticeParams: {player: activePlayer.name},
        });
        await waitMs(botTimings.afterTurnPause, check);
        continue;
      }

      // Compute AI decision off-thread (L4/L5) or sync (L1-L3)
      const tStart = performance.now();
      activeBotHandle = requestBotDecisionAsync(afterRoll, {
        personality: activePlayer.personality,
        difficulty: activePlayer.difficulty,
        botId: activePlayer.id,
        botName: activePlayer.name,
      });

      let decision;
      try {
        decision = await activeBotHandle.promise;
      } catch {
        break;
      } finally {
        activeBotHandle = null;
      }

      if (!check()) break;

      // Ensure minimum readable beat
      const elapsed = performance.now() - tStart;
      if (elapsed < botTimings.botThinkMin * 0.5) {
        const okThink = await waitMs(botTimings.botThinkMin * 0.5 - elapsed, check);
        if (!okThink) break;
      }

      set({
        lastAIExplanation: decision.explanation,
        game: {...get().game!, phase: 'MOVING_PIECE'},
      });

      const piece = afterRoll.pieces[decision.move.pieceId];
      const okAnim = await animatePieceSteps(
        piece.id,
        piece.color,
        piece.index,
        decision.move.fromStep,
        decision.move.toStep,
        epoch,
      );
      if (!okAnim) break;

      const afterMove = applyAIDecision(get().game!, decision, Date.now());
      if (decision.move.capture) {
        soundEngine.playCapture();
        set({
          bannerNoticeKey: 'game.notices.capture',
          bannerNoticeParams: {player: activePlayer.name},
        });
      } else if (decision.move.isFinish) {
        soundEngine.playPieceFinished();
        set({
          bannerNoticeKey: 'game.notices.finishedPiece',
          bannerNoticeParams: {player: activePlayer.name},
        });
      } else if (decision.move.landsOnSafeSquare) {
        soundEngine.playSafeSquare();
      }

      set({game: afterMove});

      if (afterMove.winnerColor !== null) {
        if (afterMove.winnerColor === afterMove.config.humanColor) {
          soundEngine.playVictory();
        } else {
          soundEngine.playDefeat();
        }
        const unlocked = await persistCompletedMatch(afterMove);
        set({newlyUnlockedAchievements: unlocked});
        break;
      }

      void storageRepo.saveActiveMatch(afterMove);
      await waitMs(botTimings.afterTurnPause, check);
    }
  };

  return {
    game: null,
    isDiceRolling: false,
    displayDiceValue: 1,
    animatingPiece: null,
    lastAIExplanation: null,
    selectedPieceId: null,
    hoveredPieceId: null,
    bannerNoticeKey: null,
    bannerNoticeParams: null,
    newlyUnlockedAchievements: [],
    sessionEpoch: 0,

    startNewMatch: async ({humanName, humanColor, difficulty}) => {
      clearAllPendingAsync();
      const nextEpoch = get().sessionEpoch + 1;
      const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const config: GameConfig = {
        matchId,
        humanName: humanName.trim() || 'Você',
        humanColor,
        difficulty,
        rulesVersion: RULES_VERSION,
      };
      const starter = pickStartingPlayer(defaultCryptoRng);
      const initial = createInitialGameState(config, starter, Date.now());

      await storageRepo.saveActiveMatch(initial);
      useAppStore.getState().setActiveSavedMatch(initial);

      soundEngine.playTurnStart();
      set({
        game: initial,
        isDiceRolling: false,
        displayDiceValue: 1,
        animatingPiece: null,
        lastAIExplanation: null,
        selectedPieceId: null,
        hoveredPieceId: null,
        bannerNoticeKey: 'game.notices.matchStarted',
        bannerNoticeParams: {player: initial.players[starter].name},
        newlyUnlockedAchievements: [],
        sessionEpoch: nextEpoch,
      });

      if (initial.players[starter].kind === 'bot') {
        void runBotLoopIfNeeded(nextEpoch);
      }
    },

    resumeSavedMatch: (saved) => {
      clearAllPendingAsync();
      const nextEpoch = get().sessionEpoch + 1;

      // Normalize transient animation phases safely on reload
      let normalizedPhase = saved.phase;
      if (normalizedPhase === 'ROLLING_DICE' || normalizedPhase === 'MOVING_PIECE') {
        const activeP = saved.players[saved.turn.activeColor];
        if (activeP.kind === 'human') {
          normalizedPhase = saved.turn.hasRolledThisSubturn
            ? 'SELECTING_PIECE'
            : 'WAITING_DICE_ROLL';
        } else {
          normalizedPhase = 'AI_THINKING';
        }
      }

      const restored: GameState = {
        ...saved,
        phase: normalizedPhase === 'PAUSED' ? 'PAUSED' : normalizedPhase,
      };

      // Recover last AI explanation from event log if present
      const lastAiEvt = [...restored.events]
        .reverse()
        .find((e) => e.aiExplanation !== undefined);

      set({
        game: restored,
        isDiceRolling: false,
        displayDiceValue: (restored.turn.lastDiceRoll ?? 1) as 1 | 2 | 3 | 4 | 5 | 6,
        animatingPiece: null,
        lastAIExplanation: lastAiEvt?.aiExplanation ?? null,
        selectedPieceId: null,
        hoveredPieceId: null,
        bannerNoticeKey: null,
        bannerNoticeParams: null,
        newlyUnlockedAchievements: [],
        sessionEpoch: nextEpoch,
      });

      if (
        restored.phase !== 'PAUSED' &&
        restored.phase !== 'GAME_OVER' &&
        restored.players[restored.turn.activeColor].kind === 'bot'
      ) {
        void runBotLoopIfNeeded(nextEpoch);
      }
    },

    pauseMatch: () => {
      const current = get().game;
      if (!current || current.phase === 'PAUSED' || current.phase === 'GAME_OVER') {
        return;
      }
      clearAllPendingAsync();
      const nextEpoch = get().sessionEpoch + 1;

      // Ensure pause snapshots cleanly outside transient animation phases
      let resumePhase = current.phase;
      if (resumePhase === 'ROLLING_DICE' || resumePhase === 'MOVING_PIECE') {
        const activeP = current.players[current.turn.activeColor];
        resumePhase =
          activeP.kind === 'human'
            ? current.turn.hasRolledThisSubturn
              ? 'SELECTING_PIECE'
              : 'WAITING_DICE_ROLL'
            : 'AI_THINKING';
      }

      const paused: GameState = {
        ...current,
        phase: 'PAUSED',
        phaseBeforePause: resumePhase,
        lastUpdatedAt: Date.now(),
      };
      set({
        game: paused,
        isDiceRolling: false,
        animatingPiece: null,
        sessionEpoch: nextEpoch,
      });
      void storageRepo.saveActiveMatch(paused);
    },

    resumeFromPause: () => {
      const current = get().game;
      if (!current || current.phase !== 'PAUSED') return;
      const nextEpoch = get().sessionEpoch + 1;
      const activePlayer = current.players[current.turn.activeColor];
      const targetPhase =
        current.phaseBeforePause ??
        (activePlayer.kind === 'human'
          ? current.turn.hasRolledThisSubturn
            ? 'SELECTING_PIECE'
            : 'WAITING_DICE_ROLL'
          : 'AI_THINKING');

      const resumed: GameState = {
        ...current,
        phase: targetPhase,
        phaseBeforePause: null,
        lastUpdatedAt: Date.now(),
      };
      set({game: resumed, sessionEpoch: nextEpoch});
      void storageRepo.saveActiveMatch(resumed);

      if (activePlayer.kind === 'bot') {
        void runBotLoopIfNeeded(nextEpoch);
      }
    },

    forfeitCurrentMatch: async () => {
      const current = get().game;
      if (!current || current.phase === 'GAME_OVER') return;
      clearAllPendingAsync();
      const nextEpoch = get().sessionEpoch + 1;
      const forfeited = forfeitGame(current, Date.now());
      useAppStore.getState().setActiveSavedMatch(null);
      set({
        game: null,
        isDiceRolling: false,
        animatingPiece: null,
        selectedPieceId: null,
        hoveredPieceId: null,
        bannerNoticeKey: null,
        bannerNoticeParams: null,
        newlyUnlockedAchievements: [],
        sessionEpoch: nextEpoch,
      });
      await persistCompletedMatch(forfeited, () => {
        const active = get().game;
        return active === null || active.matchId === current.matchId;
      });
    },

    clearMatchSession: () => {
      clearAllPendingAsync();
      set({
        game: null,
        isDiceRolling: false,
        animatingPiece: null,
        selectedPieceId: null,
        hoveredPieceId: null,
        bannerNoticeKey: null,
        bannerNoticeParams: null,
        newlyUnlockedAchievements: [],
        sessionEpoch: get().sessionEpoch + 1,
      });
    },

    rollHumanDice: async () => {
      const state = get();
      const current = state.game;
      if (!current || current.phase !== 'WAITING_DICE_ROLL' || state.isDiceRolling) {
        return;
      }
      const activePlayer = current.players[current.turn.activeColor];
      if (activePlayer.kind !== 'human') {
        return;
      }

      const epoch = state.sessionEpoch;
      const check = () => get().sessionEpoch === epoch && get().game?.phase !== 'PAUSED';
      const animTimings = getSpeedProfile('animation');

      const rolled = rollDice(defaultCryptoRng);
      soundEngine.playDiceRoll();
      set({
        isDiceRolling: true,
        displayDiceValue: rolled,
        bannerNoticeKey: null,
        bannerNoticeParams: null,
        game: {...current, phase: 'ROLLING_DICE'},
      });

      const ok = await waitMs(animTimings.diceRoll, check);
      if (!ok) return;

      soundEngine.playDiceSettle(rolled === 6);
      set({isDiceRolling: false});

      const afterRoll = applyDiceRoll(get().game!, rolled, Date.now());
      set({game: afterRoll, selectedPieceId: null});
      void storageRepo.saveActiveMatch(afterRoll);

      // Check if triple-6 or no legal moves automatically passed turn
      if (afterRoll.turn.activeColor !== activePlayer.color) {
        const hadTripleSix = afterRoll.events.some(
          (e) =>
            e.turnNumber === current.turn.turnNumber &&
            e.actorColor === activePlayer.color &&
            e.type === 'TRIPLE_SIX_DISCARDED',
        );
        set({
          bannerNoticeKey: hadTripleSix ? 'game.notices.tripleSix' : 'game.notices.noMoves',
          bannerNoticeParams: {player: activePlayer.name},
        });
        void runBotLoopIfNeeded(epoch);
        return;
      }

      if (afterRoll.turn.legalMoves.length === 0 && rolled === 6) {
        set({
          bannerNoticeKey: 'game.notices.extraRollSix',
          bannerNoticeParams: {player: activePlayer.name},
        });
        return;
      }

      // If exactly 1 legal move exists, highlight it for instant confirmation or click
      if (afterRoll.turn.legalMoves.length === 1) {
        set({selectedPieceId: afterRoll.turn.legalMoves[0].pieceId});
      }
    },

    selectHumanPiece: async (pieceId) => {
      const state = get();
      const current = state.game;
      if (!current || current.phase !== 'SELECTING_PIECE') {
        return;
      }
      const activePlayer = current.players[current.turn.activeColor];
      if (activePlayer.kind !== 'human') {
        return;
      }

      const legalMove = current.turn.legalMoves.find((m) => m.pieceId === pieceId);
      if (!legalMove) {
        return;
      }

      const epoch = state.sessionEpoch;
      set({
        game: {...current, phase: 'MOVING_PIECE'},
        selectedPieceId: null,
        hoveredPieceId: null,
      });

      const piece = current.pieces[pieceId];
      const okAnim = await animatePieceSteps(
        piece.id,
        piece.color,
        piece.index,
        legalMove.fromStep,
        legalMove.toStep,
        epoch,
      );
      if (!okAnim) return;

      const afterMove = applyMove(get().game!, pieceId, Date.now());
      if (legalMove.capture) {
        soundEngine.playCapture();
        set({
          bannerNoticeKey: 'game.notices.capture',
          bannerNoticeParams: {player: activePlayer.name},
        });
      } else if (legalMove.isFinish) {
        soundEngine.playPieceFinished();
        set({
          bannerNoticeKey: 'game.notices.finishedPiece',
          bannerNoticeParams: {player: activePlayer.name},
        });
      } else if (legalMove.landsOnSafeSquare) {
        soundEngine.playSafeSquare();
      } else if (legalMove.grantsExtraTurn) {
        set({
          bannerNoticeKey: 'game.notices.extraRollSix',
          bannerNoticeParams: {player: activePlayer.name},
        });
      }

      set({game: afterMove});

      if (afterMove.winnerColor !== null) {
        soundEngine.playVictory();
        const unlocked = await persistCompletedMatch(afterMove);
        set({newlyUnlockedAchievements: unlocked});
        return;
      }

      void storageRepo.saveActiveMatch(afterMove);

      if (afterMove.players[afterMove.turn.activeColor].kind === 'bot') {
        void runBotLoopIfNeeded(epoch);
      } else {
        soundEngine.playTurnStart();
      }
    },

    setHoveredPieceId: (pieceId) => set({hoveredPieceId: pieceId}),
    setSelectedPieceId: (pieceId) => set({selectedPieceId: pieceId}),
  };
});

// Helper to expose board coordinate lookup without importing boardMap in components
export {getCoordForStep};
