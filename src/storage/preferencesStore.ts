import {soundEngine} from '../infrastructure/audio/soundEngine';
import {SupportedLanguage, ThemeMode, UserPreferences} from '../types/game';
import {UserPreferencesSchema} from './schemas';

export const PREFERENCES_STORAGE_KEY = 'tp_ludo_preferences_v1';

export function detectDefaultLanguage(): SupportedLanguage {
  return 'pt-BR';
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  language: 'pt-BR',
  soundEnabled: true,
  animationSpeed: 'normal',
  botSpeed: 'normal',
  showAIExplainability: false,
  showStrategicHints: true,
  reducedMotion: false,
  defaultPlayerName: '',
};

export function loadPreferences(): UserPreferences {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {...DEFAULT_PREFERENCES};
    }
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return {...DEFAULT_PREFERENCES};
    }
    const parsed = UserPreferencesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return {...DEFAULT_PREFERENCES};
    }
    // Migrate legacy dark/system theme and enforce pt-BR without altering other saved preferences
    const normalizedTheme: ThemeMode =
      parsed.data.theme === 'lavender' ? 'lavender' : 'light';
    return {...parsed.data, theme: normalizedTheme, language: 'pt-BR'};
  } catch {
    return {...DEFAULT_PREFERENCES};
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify({...prefs, language: 'pt-BR'}),
      );
    }
  } catch {
    // Ignore quota or private mode storage errors safely
  }
}

export function clearScopedPreferences(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
    }
  } catch {
    // Safe no-op
  }
}

export function resolveEffectiveTheme(mode: ThemeMode): 'light' | 'lavender' {
  return mode === 'lavender' ? 'lavender' : 'light';
}

export function applyPreferencesToDOM(prefs: UserPreferences): void {
  if (typeof document === 'undefined') return;

  const effective = resolveEffectiveTheme(prefs.theme);
  const root = document.documentElement;
  root.classList.remove('dark');
  root.classList.toggle('theme-lavender', effective === 'lavender');
  root.classList.toggle('reduced-motion-active', prefs.reducedMotion);
  root.lang = 'pt-BR';

  soundEngine.setEnabled(prefs.soundEnabled);
}
