import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {beforeEach, describe, expect, it} from 'vitest';
import '../../src/locales/i18n';
import {useAppStore} from '../../src/app/stores/useAppStore';
import {useGameStore} from '../../src/app/stores/useGameStore';
import {createInitialGameState} from '../../src/core/rules/ludoRules';
import {computeAnalytics} from '../../src/features/analytics/statsCalculator';
import {ptBR} from '../../src/locales/pt-BR/translation';
import {HistoryPage} from '../../src/pages/HistoryPage';
import {SettingsPage} from '../../src/pages/SettingsPage';
import {storageRepo} from '../../src/storage/indexedDb';
import {MatchHistory, RULES_VERSION} from '../../src/types/game';

describe('Simplified Settings & Scoped Clear History', () => {
  beforeEach(async () => {
    useGameStore.getState().clearMatchSession();
    await useAppStore.getState().clearAllData();
  });

  it('removes Data Management UI completely from SettingsPage while keeping casual preferences', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {initialEntries: ['/settings']},
        React.createElement(SettingsPage),
      ),
    );

    expect(html).toContain(ptBR.settings.title);
    expect(html).not.toContain('Deixe o TP LUDO do seu jeito.');
    expect(html).toContain(ptBR.settings.themeLabel);
    expect(html).toContain(ptBR.setup.soundToggle);
    expect(html).not.toContain('Gerenciamento de dados');
    expect(html).not.toContain('Fechar gerenciamento de dados');
    expect(html).not.toContain('Salvar cópia (JSON)');
    expect(html).not.toContain('Restaurar cópia (JSON)');
    expect(html).not.toContain('Apagar histórico e dados');
    expect(html).not.toContain(
      'Suas partidas e conquistas ficam guardadas com segurança neste dispositivo.',
    );
  });

  it('renders discreet "Limpar histórico" action with trash icon and exact confirmation modal copy', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {initialEntries: ['/history']},
        React.createElement(HistoryPage),
      ),
    );

    expect(html).toContain('Limpar histórico');
    expect(html).toContain('lucide-trash-2');
    expect(ptBR.history.clearConfirmTitle).toBe('Limpar histórico?');
    expect(ptBR.history.clearConfirmDesc).toBe(
      'Seu histórico de partidas e as estatísticas associadas serão apagados. Essa ação não pode ser desfeita.',
    );
    expect(ptBR.common.cancel).toBe('Cancelar');
    expect(ptBR.history.clearBtn).toBe('Limpar histórico');
  });

  it('clears only match history and derived stats while preserving preferences, achievements, and active match', async () => {
    // Set custom preferences
    useAppStore.getState().updatePreferences({
      theme: 'lavender',
      soundEnabled: false,
      animationSpeed: 'fast',
    });

    // Save a completed match + unlocked achievement + active ongoing match
    const base = createInitialGameState(
      {
        matchId: 'hist-1',
        humanName: 'Thiago',
        humanColor: 'red',
        difficulty: 3,
        rulesVersion: RULES_VERSION,
      },
      'red',
      1000,
    );
    const match: MatchHistory = {
      matchId: 'hist-1',
      config: base.config,
      players: base.players,
      result: {
        matchId: 'hist-1',
        winnerColor: 'red',
        humanWon: true,
        forfeited: false,
        totalTurns: 18,
        totalMoves: 28,
        durationMs: 65000,
        startedAt: 1000,
        endedAt: 66000,
        difficulty: 3,
        humanColor: 'red',
        rulesVersion: RULES_VERSION,
      },
      statsByColor: base.statsByColor,
      events: [],
    };
    await storageRepo.saveMatchHistory(match);
    await storageRepo.unlockAchievements([
      {id: 'first_victory', unlockedAt: 66000, matchId: 'hist-1'},
    ]);
    await useAppStore.getState().refreshHistoryAndAchievements();

    await useGameStore.getState().startNewMatch({
      humanName: 'Thiago',
      humanColor: 'blue',
      difficulty: 3,
    });
    const activeBeforeClear = useGameStore.getState().game;
    expect(activeBeforeClear).not.toBeNull();
    expect(useAppStore.getState().matches).toHaveLength(1);
    expect(useAppStore.getState().achievements).toHaveLength(1);

    // Clear history only
    await useAppStore.getState().clearMatchHistory();

    // History & derived statistics are wiped
    expect(useAppStore.getState().matches).toHaveLength(0);
    expect(await storageRepo.listMatches()).toHaveLength(0);
    const clearedStats = computeAnalytics(useAppStore.getState().matches);
    expect(clearedStats.completedCount).toBe(0);
    expect(clearedStats.wins).toBe(0);
    expect(clearedStats.losses).toBe(0);
    expect(clearedStats.abandonedCount).toBe(0);

    // Preferences, achievements, and active match are all preserved
    expect(useAppStore.getState().preferences.theme).toBe('lavender');
    expect(useAppStore.getState().preferences.soundEnabled).toBe(false);
    expect(useAppStore.getState().preferences.animationSpeed).toBe('fast');
    expect(useAppStore.getState().achievements).toHaveLength(1);
    expect(useAppStore.getState().achievements[0].id).toBe('first_victory');
    expect(useGameStore.getState().game?.matchId).toBe(activeBeforeClear?.matchId);
    expect(useAppStore.getState().activeSavedMatch?.matchId).toBe(activeBeforeClear?.matchId);
    expect((await storageRepo.loadActiveMatch())?.matchId).toBe(activeBeforeClear?.matchId);

    // Internal export/import helpers remain intact
    const backup = await storageRepo.exportBackup(useAppStore.getState().preferences);
    expect(storageRepo.validateBackupJson(JSON.stringify(backup)).ok).toBe(true);
  });
});
