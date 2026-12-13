import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import {beforeEach, describe, expect, it} from 'vitest';
import '../../src/locales/i18n';
import {useAppStore} from '../../src/app/stores/useAppStore';
import {useGameStore} from '../../src/app/stores/useGameStore';
import {ptBR} from '../../src/locales/pt-BR/translation';
import {PlayPage} from '../../src/pages/PlayPage';

describe('Optional Player Name Field ("Seu nome (opcional)")', () => {
  beforeEach(async () => {
    useGameStore.getState().clearMatchSession();
    await useAppStore.getState().clearAllData();
  });

  it('renders empty input with placeholder "Ex.: Thiago", accessible label, and soft placeholder tone even when legacy defaultPlayerName exists', () => {
    useAppStore.getState().updatePreferences({defaultPlayerName: 'Thiago'});

    const html = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {initialEntries: ['/']},
        React.createElement(PlayPage),
      ),
    );

    expect(html).toContain('for="player-name-input"');
    expect(html).toContain(ptBR.setup.playerNameLabel);
    expect(html).toContain('placeholder="Ex.: Thiago"');
    expect(html).toContain('value=""');
    expect(html).not.toContain('value="Thiago"');
    expect(html).toContain('placeholder:text-[#7C6C5F]');
  });

  it('defaults human player name to "Você" when empty or whitespace-only', async () => {
    await useGameStore.getState().startNewMatch({
      humanName: '   ',
      humanColor: 'red',
      difficulty: 3,
    });

    const game = useGameStore.getState().game;
    expect(game).not.toBeNull();
    expect(game?.config.humanName).toBe('Você');
    expect(game?.players.red.name).toBe('Você');
  });

  it('trims leading/trailing whitespace from entered name and leaves input empty after abandoning a match', async () => {
    await useGameStore.getState().startNewMatch({
      humanName: '  Marina Silva  ',
      humanColor: 'green',
      difficulty: 2,
    });

    const active = useGameStore.getState().game;
    expect(active?.config.humanName).toBe('Marina Silva');
    expect(active?.players.green.name).toBe('Marina Silva');

    await useGameStore.getState().forfeitCurrentMatch();

    // Historical record retains the played name, while setup input returns empty
    const matches = useAppStore.getState().matches;
    expect(matches).toHaveLength(1);
    expect(matches[0].config.humanName).toBe('Marina Silva');
    expect(matches[0].players.green.name).toBe('Marina Silva');

    const setupHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        {initialEntries: ['/']},
        React.createElement(PlayPage),
      ),
    );
    expect(setupHtml).toContain('value=""');
    expect(setupHtml).toContain('placeholder="Ex.: Thiago"');
    expect(setupHtml).not.toContain('value="Marina Silva"');
  });
});
