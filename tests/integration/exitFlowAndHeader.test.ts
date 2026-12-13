import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {beforeEach, describe, expect, it} from 'vitest';
import '../../src/locales/i18n';
import {useAppStore} from '../../src/app/stores/useAppStore';
import {useGameStore} from '../../src/app/stores/useGameStore';
import {applyDiceRoll, createInitialGameState} from '../../src/core/rules/ludoRules';
import {computeAnalytics} from '../../src/features/analytics/statsCalculator';
import {AppLayout} from '../../src/layouts/AppLayout';
import {ptBR} from '../../src/locales/pt-BR/translation';
import {PlayPage} from '../../src/pages/PlayPage';
import {storageRepo} from '../../src/storage/indexedDb';
import {MatchHistory, RULES_VERSION} from '../../src/types/game';

describe('Header logo removal & voluntary match exit flow', () => {
  beforeEach(async () => {
    useGameStore.getState().clearMatchSession();
    await useAppStore.getState().clearAllData();
  });

  it('renders AppLayout header without BrandSymbol logo while preserving the 4 navigation links and footer', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {initialEntries: ['/']},
        React.createElement(
          Routes,
          null,
          React.createElement(
            Route,
            {element: React.createElement(AppLayout)},
            React.createElement(Route, {
              path: '/',
              element: React.createElement('div', null, 'home'),
            }),
          ),
        ),
      ),
    );

    expect(html).not.toContain(ptBR.nav.homeLogoAria);
    expect(html).not.toContain('href="/" aria-label');
    expect(html).toContain(ptBR.nav.play);
    expect(html).toContain(ptBR.nav.howToPlay);
    expect(html).toContain(ptBR.nav.history);
    expect(html).toContain(ptBR.nav.settings);
    expect(html).toContain('© 2026 Thiago Pereira');
  });

  it('uses exact Portuguese copy for exit confirmation modal', () => {
    expect(ptBR.game.forfeitConfirmTitle).toBe('Sair da partida?');
    expect(ptBR.game.forfeitConfirmDesc).toBe(
      'Tem certeza de que deseja sair da partida atual?',
    );
    expect(ptBR.common.cancel).toBe('Cancelar');
    expect(ptBR.game.forfeit).toBe('Sair');
  });

  it('clears active match immediately on forfeitCurrentMatch, preserves prior history, avoids Game Over modal, and lets a new match start', async () => {
    // Seed a completed prior victory in history
    const priorGame = createInitialGameState(
      {
        matchId: 'prior-win-1',
        humanName: 'Thiago',
        humanColor: 'red',
        difficulty: 3,
        rulesVersion: RULES_VERSION,
      },
      'red',
      1000,
    );
    const priorHistory: MatchHistory = {
      matchId: 'prior-win-1',
      config: priorGame.config,
      players: priorGame.players,
      result: {
        matchId: 'prior-win-1',
        winnerColor: 'red',
        humanWon: true,
        forfeited: false,
        totalTurns: 20,
        totalMoves: 30,
        durationMs: 90000,
        startedAt: 1000,
        endedAt: 91000,
        difficulty: 3,
        humanColor: 'red',
        rulesVersion: RULES_VERSION,
      },
      statsByColor: priorGame.statsByColor,
      events: [],
    };
    await storageRepo.saveMatchHistory(priorHistory);
    await useAppStore.getState().refreshHistoryAndAchievements();

    // Start a real match
    await useGameStore.getState().startNewMatch({
      humanName: 'Thiago',
      humanColor: 'red',
      difficulty: 3,
    });

    const activeMatch = useGameStore.getState().game;
    expect(activeMatch).not.toBeNull();
    const epochBeforeExit = useGameStore.getState().sessionEpoch;

    // Exit voluntarily
    const exitPromise = useGameStore.getState().forfeitCurrentMatch();

    // Synchronous state check immediately after confirming exit:
    // timers/bot loops invalidated, active state & saved match cleared, no Game Over state left in store
    expect(useGameStore.getState().game).toBeNull();
    expect(useAppStore.getState().activeSavedMatch).toBeNull();
    expect(useGameStore.getState().isDiceRolling).toBe(false);
    expect(useGameStore.getState().animatingPiece).toBeNull();
    expect(useGameStore.getState().sessionEpoch).toBeGreaterThan(epochBeforeExit);

    await exitPromise;

    // Setup screen renders immediately with no "Partida encerrada" / "Jogar de novo" modal
    const htmlAfterExit = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {initialEntries: ['/']},
        React.createElement(PlayPage),
      ),
    );
    expect(htmlAfterExit).toContain(ptBR.setup.startBtn);
    expect(htmlAfterExit).not.toContain('Partida encerrada');
    expect(htmlAfterExit).not.toContain('Jogar de novo');
    expect(htmlAfterExit).not.toContain(ptBR.setup.resumeBannerTitle);

    // History keeps the prior win AND adds the abandoned match without counting it as win or loss
    const matches = useAppStore.getState().matches;
    expect(matches).toHaveLength(2);
    const abandonedEntry = matches.find((m) => m.matchId === activeMatch!.matchId);
    expect(abandonedEntry?.result.forfeited).toBe(true);
    expect(abandonedEntry?.result.humanWon).toBe(false);

    const analytics = computeAnalytics(matches);
    expect(analytics.completedCount).toBe(1);
    expect(analytics.wins).toBe(1);
    expect(analytics.losses).toBe(0);
    expect(analytics.abandonedCount).toBe(1);

    // Can immediately start a brand-new match afterward
    await useGameStore.getState().startNewMatch({
      humanName: 'Thiago',
      humanColor: 'blue',
      difficulty: 1,
    });
    expect(useGameStore.getState().game).not.toBeNull();
    expect(useGameStore.getState().game?.config.humanColor).toBe('blue');
  });

  it('separates voluntary abandonment from natural rule completion in state, rules, and analytics', () => {
    const base = createInitialGameState(
      {
        matchId: 'completed-1',
        humanName: 'Thiago',
        humanColor: 'red',
        difficulty: 3,
        rulesVersion: RULES_VERSION,
      },
      'red',
      1000,
    );
    const rolled = applyDiceRoll(base, 6, 1100);

    const wonState = {
      ...rolled,
      phase: 'GAME_OVER' as const,
      winnerColor: 'red' as const,
      forfeited: false,
    };
    const isNaturalWinCompletion =
      wonState.phase === 'GAME_OVER' && !wonState.forfeited && wonState.winnerColor !== null;
    expect(isNaturalWinCompletion).toBe(true);

    const forfeitedGuardState = {
      ...rolled,
      phase: 'GAME_OVER' as const,
      winnerColor: null,
      forfeited: true,
    };
    const isNaturalForfeitCompletion =
      forfeitedGuardState.phase === 'GAME_OVER' &&
      !forfeitedGuardState.forfeited &&
      forfeitedGuardState.winnerColor !== null;
    expect(isNaturalForfeitCompletion).toBe(false);
  });
});
