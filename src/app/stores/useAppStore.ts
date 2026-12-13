import {create} from 'zustand';
import {storageRepo} from '../../storage/indexedDb';
import {
  applyPreferencesToDOM,
  clearScopedPreferences,
  loadPreferences,
  savePreferences,
} from '../../storage/preferencesStore';
import {
  GameState,
  LabExperimentResult,
  MatchHistory,
  UnlockedAchievement,
  UserPreferences,
} from '../../types/game';
import i18n from '../../locales/i18n';

interface AppStoreState {
  preferences: UserPreferences;
  activeSavedMatch: GameState | null;
  matches: MatchHistory[];
  achievements: UnlockedAchievement[];
  labExperiments: LabExperimentResult[];
  storageLoaded: boolean;

  hydrateStorage: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  setActiveSavedMatch: (state: GameState | null) => void;
  refreshHistoryAndAchievements: () => Promise<void>;
  clearMatchHistory: () => Promise<void>;
  saveLabExperiment: (exp: LabExperimentResult) => Promise<void>;
  clearAllData: () => Promise<void>;
}

const initialPrefs = loadPreferences();
applyPreferencesToDOM(initialPrefs);

export const useAppStore = create<AppStoreState>((set, get) => ({
  preferences: initialPrefs,
  activeSavedMatch: null,
  matches: [],
  achievements: [],
  labExperiments: [],
  storageLoaded: false,

  hydrateStorage: async () => {
    const [activeSavedMatch, matches, achievements, labExperiments] = await Promise.all([
      storageRepo.loadActiveMatch(),
      storageRepo.listMatches(),
      storageRepo.listAchievements(),
      storageRepo.listLabExperiments(),
    ]);
    set({
      activeSavedMatch:
        activeSavedMatch && activeSavedMatch.phase !== 'GAME_OVER' ? activeSavedMatch : null,
      matches,
      achievements,
      labExperiments,
      storageLoaded: true,
    });
  },

  updatePreferences: (patch) => {
    const next: UserPreferences = {...get().preferences, ...patch, language: 'pt-BR'};
    savePreferences(next);
    applyPreferencesToDOM(next);
    if (i18n.language !== 'pt-BR') {
      void i18n.changeLanguage('pt-BR');
    }
    set({preferences: next});
  },

  setActiveSavedMatch: (state) => {
    set({activeSavedMatch: state && state.phase !== 'GAME_OVER' ? state : null});
  },

  refreshHistoryAndAchievements: async () => {
    const [matches, achievements] = await Promise.all([
      storageRepo.listMatches(),
      storageRepo.listAchievements(),
    ]);
    set({matches, achievements});
  },

  clearMatchHistory: async () => {
    await storageRepo.clearMatchHistory();
    set({matches: []});
  },

  saveLabExperiment: async (exp) => {
    await storageRepo.saveLabExperiment(exp);
    const labExperiments = await storageRepo.listLabExperiments();
    set({labExperiments});
  },

  clearAllData: async () => {
    await storageRepo.clearAllTpLudoData();
    clearScopedPreferences();
    const fresh = loadPreferences();
    applyPreferencesToDOM(fresh);
    void i18n.changeLanguage(fresh.language);
    set({
      preferences: fresh,
      activeSavedMatch: null,
      matches: [],
      achievements: [],
      labExperiments: [],
    });
  },
}));
