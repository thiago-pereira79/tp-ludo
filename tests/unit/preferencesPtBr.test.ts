import {describe, expect, it} from 'vitest';
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  detectDefaultLanguage,
  loadPreferences,
} from '../../src/storage/preferencesStore';

describe('Sole Language Enforcement (pt-BR)', () => {
  it('always detects and initializes pt-BR', () => {
    expect(detectDefaultLanguage()).toBe('pt-BR');
    expect(DEFAULT_PREFERENCES.language).toBe('pt-BR');
  });

  it('normalizes legacy saved en/es preferences to pt-BR without erasing other preferences', () => {
    const store = new Map<string, string>();
    const originalWindow = globalThis.window;

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
          removeItem: (k: string) => store.delete(k),
        },
      },
    });

    try {
      store.set(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify({
          ...DEFAULT_PREFERENCES,
          theme: 'lavender',
          language: 'en',
          soundEnabled: false,
          defaultPlayerName: 'Thiago',
        }),
      );

      const loaded = loadPreferences();
      expect(loaded.language).toBe('pt-BR');
      expect(loaded.theme).toBe('lavender');
      expect(loaded.soundEnabled).toBe(false);
      expect(loaded.defaultPlayerName).toBe('Thiago');
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
      });
    }
  });
});
