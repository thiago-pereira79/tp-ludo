import {Modal} from '../components/Modal';
import React, {useEffect, useMemo, useState} from 'react';
import {
  Award,
  LogOut,
  Pause,
  Play as PlayIcon,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router-dom';
import {useAppStore} from '../app/stores/useAppStore';
import {useGameStore} from '../app/stores/useGameStore';
import {AvatarMood, BotAvatar, PlayerPawnIcon} from '../components/BrandMark';
import {Dice3D} from '../components/game/Dice3D';
import {LudoBoardSVG} from '../components/game/LudoBoardSVG';
import {BOT_ASSIGNMENT_ORDER, getFinishedCount} from '../core/rules/ludoRules';
import {CASUAL_DIFFICULTIES, PLAYER_COLOR_TOKENS} from '../design-system/tokens';
import {resolveBotDisplayName} from '../features/tutorial/tutorialStates';
import {
  AIDifficulty,
  PLAYER_COLORS_CLOCKWISE,
  PlayerColor,
} from '../types/game';

const CONFETTI_PIECES = [
  {left: '10%', delay: '0ms', color: '#FF6268'},
  {left: '22%', delay: '140ms', color: '#43C98B'},
  {left: '35%', delay: '60ms', color: '#FFC83D'},
  {left: '48%', delay: '220ms', color: '#65A7FF'},
  {left: '61%', delay: '90ms', color: '#A78BFA'},
  {left: '74%', delay: '180ms', color: '#FFAB76'},
  {left: '86%', delay: '40ms', color: '#43C98B'},
];

function getFriendlyDifficultyLabelKey(difficulty: AIDifficulty): string {
  if (difficulty <= 2) return 'setup.difficulties.easy';
  if (difficulty === 3) return 'setup.difficulties.medium';
  return 'setup.difficulties.hard';
}

export const PlayPage: React.FC = () => {
  const {t} = useTranslation();
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const activeSavedMatch = useAppStore((s) => s.activeSavedMatch);

  const game = useGameStore((s) => s.game);
  const isDiceRolling = useGameStore((s) => s.isDiceRolling);
  const displayDiceValue = useGameStore((s) => s.displayDiceValue);
  const animatingPiece = useGameStore((s) => s.animatingPiece);
  const selectedPieceId = useGameStore((s) => s.selectedPieceId);
  const hoveredPieceId = useGameStore((s) => s.hoveredPieceId);
  const bannerNoticeKey = useGameStore((s) => s.bannerNoticeKey);
  const bannerNoticeParams = useGameStore((s) => s.bannerNoticeParams);
  const newlyUnlocked = useGameStore((s) => s.newlyUnlockedAchievements);

  const startNewMatch = useGameStore((s) => s.startNewMatch);
  const resumeSavedMatch = useGameStore((s) => s.resumeSavedMatch);
  const pauseMatch = useGameStore((s) => s.pauseMatch);
  const resumeFromPause = useGameStore((s) => s.resumeFromPause);
  const forfeitCurrentMatch = useGameStore((s) => s.forfeitCurrentMatch);
  const clearMatchSession = useGameStore((s) => s.clearMatchSession);
  const rollHumanDice = useGameStore((s) => s.rollHumanDice);
  const selectHumanPiece = useGameStore((s) => s.selectHumanPiece);
  const setHoveredPieceId = useGameStore((s) => s.setHoveredPieceId);
  const setSelectedPieceId = useGameStore((s) => s.setSelectedPieceId);

  const [playerName, setPlayerName] = useState('');
  const [selectedColor, setSelectedColor] = useState<PlayerColor>('red');
  const [selectedDifficulty, setSelectedDifficulty] = useState<AIDifficulty>(3);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [confirmForfeit, setConfirmForfeit] = useState(false);

  // Ensure the name input is always empty when returning to the setup screen
  useEffect(() => {
    if (!game) {
      setPlayerName('');
    }
  }, [game]);

  // Auto-restore saved match if entering directly without an active in-memory session
  useEffect(() => {
    if (!game && activeSavedMatch) {
      resumeSavedMatch(activeSavedMatch);
    }
  }, [game, activeSavedMatch, resumeSavedMatch]);

  // Keyboard shortcuts: Space/R to roll, 1-4 to move piece
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      // Space activates the focused control. R remains a shortcut to roll.
      if (e.key === ' ' && e.target instanceof Element && e.target.closest('button,a,[role="button"]')) return;
      if (!game || game.phase === 'PAUSED' || game.phase === 'GAME_OVER' || confirmForfeit) {
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const activePlayer = game.players[game.turn.activeColor];
      if (activePlayer.kind !== 'human') return;

      if (game.phase === 'WAITING_DICE_ROLL' && (e.key === ' ' || e.key.toLowerCase() === 'r')) {
        e.preventDefault();
        void rollHumanDice();
      } else if (game.phase === 'SELECTING_PIECE' && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const targetId = `${activePlayer.color}-${idx}`;
        if (game.turn.legalMoves.some((m) => m.pieceId === targetId)) {
          e.preventDefault();
          void selectHumanPiece(targetId);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, confirmForfeit, rollHumanDice, selectHumanPiece]);

  const opponentAssignments = useMemo(() => {
    const hIdx = PLAYER_COLORS_CLOCKWISE.indexOf(selectedColor);
    return BOT_ASSIGNMENT_ORDER.map((bot, i) => ({
      ...bot,
      color: PLAYER_COLORS_CLOCKWISE[(hIdx + i + 1) % 4],
    }));
  }, [selectedColor]);

  const normalizedNoticeParams = useMemo(() => {
    if (!bannerNoticeParams) return {};
    const playerVal = bannerNoticeParams.player;
    if (typeof playerVal !== 'string') return bannerNoticeParams;
    const legacyMap: Record<string, string> = {
      Atlas: 'Pedro',
      Nexus: 'Júlia',
      Orion: 'Lucas',
    };
    return {
      ...bannerNoticeParams,
      player: legacyMap[playerVal] ?? playerVal,
    };
  }, [bannerNoticeParams]);

  const handleLaunchNewMatch = async () => {
    if (activeSavedMatch && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }
    setConfirmOverwrite(false);
    const chosenName = playerName.trim() || t('setup.defaultPlayerName');
    setPlayerName('');
    await startNewMatch({
      humanName: chosenName,
      humanColor: selectedColor,
      difficulty: selectedDifficulty,
    });
    const reduceMotion =
      preferences.reducedMotion ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top: 0, behavior: reduceMotion ? 'auto' : 'smooth'});
  };

  // SETUP SCREEN — Simple, inviting, board-game feel
  if (!game) {
    return (
      <div className="mx-auto max-w-4xl px-3 sm:px-6 py-7 sm:py-10 space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="type-h1 font-bold text-[#2B231D]">{t('setup.title')}</h1>
          <p className="text-sm text-[#5C4E43]">{t('setup.subtitle')}</p>
        </div>

        {activeSavedMatch && (
          <div className="rounded-2xl border-2 border-[#FFC83D] bg-[#FFFDF8] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
            <div>
              <h2 className="text-sm font-bold text-[#2B231D]">{t('setup.resumeBannerTitle')}</h2>
              <p className="mt-0.5 text-xs font-medium text-[#5C4E43]">
                {t('setup.resumeBannerDesc', {
                  turns: activeSavedMatch.turn.turnNumber,
                  difficulty: t(getFriendlyDifficultyLabelKey(activeSavedMatch.config.difficulty)),
                  color: t(`colors.${activeSavedMatch.config.humanColor}`),
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => resumeSavedMatch(activeSavedMatch)}
              className="rounded-xl bg-[#FFC83D] border-b-4 border-[#DBA016] active:border-b-0 active:translate-y-0.5 px-5 py-2.5 text-xs font-extrabold text-[#2B231D] whitespace-nowrap transition-all"
            >
              {t('setup.resumeBtn')}
            </button>
          </div>
        )}

        <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-4 sm:p-8 shadow-sm space-y-6">
          {/* Name + Pawn Color */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 space-y-2 min-w-0">
              <label
                htmlFor="player-name-input"
                className="block text-xs font-bold uppercase tracking-wide text-[#5C4E43]"
              >
                {t('setup.playerNameLabel')}
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={24}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={t('setup.playerNamePlaceholder')}
                className="w-full rounded-2xl border-2 border-[#EADBC8] bg-[#FFF8ED] px-4 py-3 text-base sm:text-sm font-semibold text-[#2B231D] placeholder:text-[#7C6C5F]"
              />
            </div>

            <div className="md:col-span-7 space-y-2 min-w-0 @container">
              <span className="block text-xs font-bold uppercase tracking-wide text-[#5C4E43]">
                {t('setup.colorLabel')}
              </span>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.75rem),1fr))] @min-[18.75rem]:grid-cols-4 gap-2.5">
                {PLAYER_COLORS_CLOCKWISE.map((c) => {
                  const token = PLAYER_COLOR_TOKENS[c];
                  const active = selectedColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      aria-pressed={active}
                      style={{
                        borderColor: active ? token.hexDark : '#EADBC8',
                        backgroundColor: active ? token.softBg : '#FFFDF9',
                      }}
                      className={`min-w-0 flex flex-col items-center gap-1.5 rounded-2xl border-2 py-2.5 px-1.5 transition-all ${
                        active ? 'scale-[1.03] shadow-sm' : 'hover:bg-[#FFF8ED]'
                      }`}
                    >
                      <PlayerPawnIcon color={c} className="w-8 h-8 shrink-0" />
                      <span className="text-xs font-bold text-[#2B231D] text-center">{t(`colors.${c}`)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3 Casual Difficulties */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold uppercase tracking-wide text-[#5C4E43]">
              {t('setup.difficultyLabel')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CASUAL_DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty === diff.level;
                return (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff.level)}
                    aria-pressed={active}
                    style={{
                      borderColor: active ? diff.accentHex : '#EADBC8',
                      backgroundColor: active ? '#FFF8ED' : '#FFFFFF',
                    }}
                    className={`rounded-2xl border-2 p-3.5 text-left transition-all ${
                      active ? 'shadow-sm ring-2 ring-offset-1 ring-[#EADBC8]' : 'hover:bg-[#FFFDF9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-[#2B231D]">
                        {t(diff.labelKey)}
                      </span>
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{backgroundColor: diff.accentHex}}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 text-xs text-[#5C4E43]">
                      {t(`setup.difficulties.${diff.id}Desc`)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Opponents Preview — Pedro, Júlia, Lucas */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold uppercase tracking-wide text-[#5C4E43]">
              {t('setup.opponentsPreview')}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {opponentAssignments.map((op) => {
                const token = PLAYER_COLOR_TOKENS[op.color];
                return (
                  <div
                    key={op.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#EADBC8] bg-[#FFFDF8] p-3"
                  >
                    <BotAvatar
                      personality={op.id}
                      accentHex={token.hex}
                      className="w-11 h-11 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[#2B231D] truncate">
                          {resolveBotDisplayName(op.id, op.name)}
                        </span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{backgroundColor: token.hex}}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-[0.6875rem] font-medium text-[#5C4E43]">
                        {t(`ai.personalities.${op.id}.title`)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary Play CTA */}
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => void handleLaunchNewMatch()}
              className="w-full sm:w-auto sm:min-w-[260px] inline-flex flex-wrap items-center justify-center gap-2.5 rounded-2xl bg-[#43C98B] border-b-4 border-[#2CA56D] hover:brightness-[1.03] active:border-b-0 active:translate-y-0.5 px-5 sm:px-8 py-4 font-display text-lg font-bold text-[#2B231D] text-center shadow-sm transition-all cursor-pointer"
            >
              <PlayIcon className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
              <span>{t('setup.startBtn')}</span>
            </button>
          </div>
        </div>

        {/* Confirm overwrite modal */}
        {confirmOverwrite && (
          <Modal titleId="overwrite-title" onDismiss={() => setConfirmOverwrite(false)}>
            <div className="w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#EADBC8] bg-white p-6 space-y-4 shadow-xl">
              <h3 id="overwrite-title" className="text-base font-bold text-[#2B231D]">{t('setup.resumeBannerTitle')}</h3>
              <p className="text-sm text-[#5C4E43]">{t('setup.overwriteWarning')}</p>
              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmOverwrite(false)}
                  className="rounded-xl border border-[#EADBC8] px-4 py-2 text-xs font-bold text-[#5C4E43] hover:bg-[#FFF8ED]"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => void handleLaunchNewMatch()}
                  className="rounded-xl bg-[#43C98B] px-4 py-2 text-xs font-bold text-[#2B231D]"
                >
                  {t('common.confirm')}
                </button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  // LIVE GAME ARENA — Board-first, joyful, zero technical clutter
  const activeColor = game.turn.activeColor;
  const activePlayer = game.players[activeColor];
  const isHumanTurn = activePlayer.kind === 'human';
  const isHumanWaitingRoll = isHumanTurn && game.phase === 'WAITING_DICE_ROLL' && !isDiceRolling;
  const isHumanSelecting = isHumanTurn && game.phase === 'SELECTING_PIECE';
  const isPaused = game.phase === 'PAUSED';
  const isGameOver = game.phase === 'GAME_OVER';
  const isNaturalCompletion = isGameOver && !game.forfeited && game.winnerColor !== null;
  const humanWon = isNaturalCompletion && game.winnerColor === game.config.humanColor;
  const activeDisplayName =
    activePlayer.kind === 'bot'
      ? resolveBotDisplayName(activePlayer.personality, activePlayer.name)
      : activePlayer.name;
  const winnerPlayer = game.winnerColor ? game.players[game.winnerColor] : null;
  const winnerDisplayName = winnerPlayer
    ? winnerPlayer.kind === 'bot'
      ? resolveBotDisplayName(winnerPlayer.personality, winnerPlayer.name)
      : winnerPlayer.name
    : '';

  // Determine playful avatar mood reaction from the latest notable event
  const lastEvent = game.events[game.events.length - 1];
  const getAvatarMood = (color: PlayerColor, isTurn: boolean): AvatarMood => {
    if (lastEvent?.type === 'PIECE_CAPTURED' && lastEvent.move?.capture) {
      if (lastEvent.actorColor === color) return 'happy';
      if (lastEvent.move.capture.capturedPieceId.startsWith(`${color}-`)) return 'oops';
    }
    if (lastEvent?.type === 'PIECE_FINISHED' && lastEvent.actorColor === color) {
      return 'happy';
    }
    if (lastEvent?.type === 'TRIPLE_SIX_DISCARDED' && lastEvent.actorColor === color) {
      return 'oops';
    }
    if (isTurn && game.turn.lastDiceRoll === 6) return 'happy';
    return 'idle';
  };

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-5">
      {/* Screen reader live turn announcement */}
      <div className="sr-only" aria-live="polite">
        {isHumanTurn ? t('game.yourTurn') : t('game.activeTurn', {player: activeDisplayName})}
        {bannerNoticeKey ? ` — ${t(bannerNoticeKey, normalizedNoticeParams)}` : ''}
      </div>

      {/* Compact Top Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#EADBC8] bg-white px-4 py-2.5 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-3.5 h-3.5 rounded-full shrink-0"
            style={{backgroundColor: PLAYER_COLOR_TOKENS[activeColor].hex}}
            aria-hidden="true"
          />
          <span className="font-display text-sm sm:text-base font-bold text-[#2B231D] truncate">
            {isHumanTurn && !isGameOver
              ? t('game.yourTurn')
              : t('game.activeTurn', {player: activeDisplayName})}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updatePreferences({soundEnabled: !preferences.soundEnabled})}
            aria-label={preferences.soundEnabled ? t('game.soundOn') : t('game.soundOff')}
            title={preferences.soundEnabled ? t('game.soundOn') : t('game.soundOff')}
            className="inline-flex items-center justify-center rounded-xl border border-[#EADBC8] bg-[#FFF8ED] p-2.5 text-[#2B231D] hover:bg-[#F5EBDD]"
          >
            {preferences.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#43C98B]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#7C6C5F]" aria-hidden="true" />
            )}
          </button>

          {!isGameOver && (
            <>
              <button
                type="button"
                onClick={() => (isPaused ? resumeFromPause() : pauseMatch())}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-3 py-2 text-xs font-bold text-[#2B231D] hover:bg-[#F5EBDD]"
              >
                {isPaused ? (
                  <>
                    <PlayIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('game.resume')}</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('game.pause')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setConfirmForfeit(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-3 py-2 text-xs font-bold text-[#5C4E43] hover:bg-[#FFE8E9] hover:text-[#DF4349]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('game.forfeit')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Board-First Arena Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Players Column */}
        <aside className="lg:col-span-3 order-2 lg:order-1 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] lg:grid-cols-1 gap-2.5">
          {PLAYER_COLORS_CLOCKWISE.map((color) => {
            const p = game.players[color];
            const isActive = activeColor === color && !isGameOver;
            const finishedCount = getFinishedCount(game, color);
            const token = PLAYER_COLOR_TOKENS[color];
            const displayName =
              p.kind === 'bot' ? resolveBotDisplayName(p.personality, p.name) : p.name;

            return (
              <div
                key={color}
                style={{
                  borderColor: isActive ? token.hex : '#EADBC8',
                  backgroundColor: isActive ? token.softBg : '#FFFFFF',
                }}
                className={`rounded-2xl border-2 p-3 transition-all ${
                  isActive ? 'shadow-sm scale-[1.01]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {p.kind === 'bot' ? (
                      <BotAvatar
                        personality={p.personality}
                        accentHex={token.hex}
                        mood={getAvatarMood(color, isActive)}
                        className="w-9 h-9 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-white border border-[#EADBC8] flex items-center justify-center shrink-0">
                        <PlayerPawnIcon color={color} className="w-7 h-7" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#2B231D] truncate">
                        {displayName}
                      </div>
                      <div className="flex items-center gap-1 mt-1" aria-hidden="true">
                        {[0, 1, 2, 3].map((slot) => (
                          <span
                            key={slot}
                            className="w-2.5 h-2.5 rounded-full border"
                            style={{
                              borderColor: token.hexDark,
                              backgroundColor: slot < finishedCount ? token.hex : '#FFFFFF',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap font-mono text-xs font-bold tabular-nums text-[#5C4E43]">
                    {finishedCount}/4
                  </span>
                </div>
              </div>
            );
          })}
        </aside>

        {/* Center Board */}
        <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center">
          <div className="w-full max-w-[580px] md:max-w-[min(580px,max(260px,calc(100dvh-12.5rem)))] aspect-square rounded-[28px] border-2 border-[#EADBC8] bg-white p-2.5 sm:p-3.5 shadow-md">
            <LudoBoardSVG
              pieces={game.pieces}
              legalMoves={game.turn.legalMoves}
              activeColor={activeColor}
              isHumanSelecting={isHumanSelecting}
              animatingPiece={animatingPiece}
              hoveredPieceId={hoveredPieceId}
              selectedPieceId={selectedPieceId}
              showDestinationPreview={preferences.showStrategicHints}
              onPieceClick={(id) => void selectHumanPiece(id)}
              onPieceHover={setHoveredPieceId}
              className="w-full h-auto aspect-square"
            />
          </div>

          {bannerNoticeKey && (
            <div className="mt-3 w-full max-w-[580px] md:max-w-[min(580px,max(260px,calc(100dvh-12.5rem)))] rounded-2xl border border-[#EADBC8] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#2B231D] text-center shadow-xs">
              {t(bannerNoticeKey, normalizedNoticeParams)}
            </div>
          )}
        </div>

        {/* Right Dice & Move Controls */}
        <div className="lg:col-span-3 order-3 space-y-3">
          <div className="rounded-3xl border-2 border-[#EADBC8] bg-white p-5 flex flex-col items-center text-center space-y-3 shadow-sm">
            <Dice3D
              value={displayDiceValue}
              rolling={isDiceRolling}
              speed={preferences.animationSpeed}
              reducedMotion={preferences.reducedMotion}
              accentColor={activeColor}
              disabled={!isHumanWaitingRoll}
              onRoll={() => void rollHumanDice()}
              sizePx={72}
            />

            <div className="text-sm font-bold text-[#2B231D] min-h-[2.2rem] flex items-center justify-center">
              {isDiceRolling
                ? t('game.rolling')
                : isHumanWaitingRoll
                  ? `${t('game.yourTurn')} ${t('game.rollDice')}`
                  : isHumanSelecting
                    ? t('game.waitingSelection', {dice: game.turn.lastDiceRoll})
                    : activePlayer.kind === 'bot' && !isGameOver
                      ? t('game.aiThinking', {player: activeDisplayName})
                      : null}
            </div>

            {isHumanWaitingRoll && (
              <button
                type="button"
                onClick={() => void rollHumanDice()}
                style={{
                  backgroundColor: PLAYER_COLOR_TOKENS[activeColor].hex,
                  color: PLAYER_COLOR_TOKENS[activeColor].textOnSolid,
                  borderBottomColor: PLAYER_COLOR_TOKENS[activeColor].hexDark,
                }}
                className="w-full rounded-2xl border-b-4 active:border-b-0 active:translate-y-0.5 py-3.5 font-display text-base font-bold shadow-sm transition-all cursor-pointer"
              >
                {t('game.rollDice')}
              </button>
            )}

            {/* Keyboard & Accessible Move List (only while choosing a pawn) */}
            {isHumanSelecting && game.turn.legalMoves.length > 0 && (
              <div className="w-full pt-3 border-t border-[#EADBC8] space-y-2 text-left">
                <div className="text-[0.6875rem] font-bold text-[#7C6C5F]">
                  {t('game.accessibleMovesTitle')}
                </div>
                {game.turn.legalMoves.map((m) => {
                  const num = Number(m.pieceId.split('-')[1]) + 1;
                  return (
                    <button
                      key={m.pieceId}
                      type="button"
                      onClick={() => void selectHumanPiece(m.pieceId)}
                      onMouseEnter={() => setSelectedPieceId(m.pieceId)}
                      onFocus={() => setSelectedPieceId(m.pieceId)}
                      className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#EADBC8] bg-[#FFF8ED] px-3 py-2.5 text-xs font-bold text-[#2B231D] hover:bg-[#F5EBDD] transition-colors"
                    >
                      <span>
                        {m.isExitBase
                          ? t('game.moveExitBase', {num})
                          : t('game.moveOption', {num})}
                      </span>
                      {(m.capture || m.isFinish || m.landsOnSafeSquare) && (
                        <span className="rounded-lg bg-white px-2 py-0.5 text-[0.6875rem] font-bold text-[#2B231D] border border-[#EADBC8]">
                          {m.capture
                            ? t('game.moveCaptureTag')
                            : m.isFinish
                              ? t('game.moveFinishTag')
                              : t('game.moveSafeTag')}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pause Modal */}
      {isPaused && (
        <Modal titleId="pause-title" onDismiss={resumeFromPause}>
          <div className="w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#EADBC8] bg-white p-6 space-y-4 text-center shadow-xl">
            <h2 id="pause-title" className="type-h3 font-bold text-[#2B231D]">{t('game.pausedTitle')}</h2>
            <p className="text-sm text-[#5C4E43]">{t('game.pausedDesc')}</p>
            <button
              type="button"
              onClick={resumeFromPause}
              className="w-full rounded-2xl bg-[#43C98B] border-b-4 border-[#2CA56D] py-3 text-sm font-bold text-[#2B231D]"
            >
              {t('game.resume')}
            </button>
          </div>
        </Modal>
      )}

      {/* Forfeit Modal */}
      {confirmForfeit && (
        <Modal titleId="exit-title" onDismiss={() => setConfirmForfeit(false)}>
          <div className="w-full max-w-sm overflow-y-auto rounded-3xl border-2 border-[#EADBC8] bg-white p-6 space-y-4 shadow-xl">
            <h2 id="exit-title" className="text-base font-bold text-[#2B231D]">{t('game.forfeitConfirmTitle')}</h2>
            <p className="text-sm text-[#5C4E43]">{t('game.forfeitConfirmDesc')}</p>
            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmForfeit(false)}
                className="rounded-xl border border-[#EADBC8] px-4 py-2 text-xs font-bold text-[#5C4E43]"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmForfeit(false);
                  setConfirmOverwrite(false);
                  setPlayerName('');
                  void forfeitCurrentMatch();
                  const reduceMotion =
                    preferences.reducedMotion ||
                    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  window.scrollTo({top: 0, behavior: reduceMotion ? 'auto' : 'smooth'});
                }}
                className="rounded-xl bg-[#FF6268] px-4 py-2 text-xs font-bold text-[#2B231D]"
              >
                {t('game.forfeit')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Game Over / Celebration Modal — Only on natural rule completion */}
      {isNaturalCompletion && (
        <Modal titleId="result-title">
          <div className="relative overflow-y-auto w-full max-w-md rounded-3xl border-2 border-[#EADBC8] bg-white p-6 sm:p-7 space-y-5 shadow-2xl">
            {humanWon && !preferences.reducedMotion && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden" aria-hidden="true">
                {CONFETTI_PIECES.map((c, idx) => (
                  <span
                    key={idx}
                    className="confetti-piece absolute top-2 w-2.5 h-3.5 rounded-sm"
                    style={{
                      left: c.left,
                      animationDelay: c.delay,
                      backgroundColor: c.color,
                    }}
                  />
                ))}
              </div>
            )}

            <div className="relative space-y-1.5 text-center">
              {humanWon && (
                <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FFF4D6] flex items-center justify-center mb-2">
                  <Sparkles className="w-6 h-6 text-[#DBA016]" aria-hidden="true" />
                </div>
              )}
              <h2 id="result-title" className="type-h2 font-bold text-[#2B231D]">
                {humanWon
                  ? t('game.gameOverVictory')
                  : t('game.gameOverDefeat', {player: winnerDisplayName})}
              </h2>
              <p className="text-xs font-mono tabular-nums text-[#7C6C5F]">
                {t('common.turns')}: {game.turn.turnNumber} · {t('common.moves')}: {game.moveCount}
              </p>
            </div>

            {newlyUnlocked.length > 0 && (
              <div className="rounded-2xl border border-[#FFC83D] bg-[#FFF8DF] p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#2B231D]">
                  <Award className="w-4 h-4 text-[#DBA016]" aria-hidden="true" />
                  <span>{t('game.unlockedBanner')}</span>
                </div>
                <ul className="space-y-1 text-xs font-medium text-[#5C4E43]">
                  {newlyUnlocked.map((a) => (
                    <li key={a.id}>{t(`achievements.items.${a.id}.title`)}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={clearMatchSession}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#43C98B] border-b-4 border-[#2CA56D] px-4 py-3 text-sm font-bold text-[#2B231D]"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t('game.playAgain')}</span>
              </button>
              <Link
                to="/history"
                onClick={clearMatchSession}
                className="inline-flex items-center justify-center rounded-2xl border-2 border-[#EADBC8] bg-[#FFF8ED] px-4 py-3 text-sm font-bold text-[#2B231D]"
              >
                {t('nav.history')}
              </Link>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
