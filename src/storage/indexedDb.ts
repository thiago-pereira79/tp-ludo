import {
  GameState,
  LabExperimentResult,
  MatchHistory,
  UnlockedAchievement,
  UserPreferences,
} from '../types/game';
import {
  BackupBundle,
  BackupBundleSchema,
  LabExperimentSchema,
  MatchHistorySchema,
  UnlockedAchievementSchema,
} from './schemas';

const DB_NAME = 'tp_ludo_db';
const DB_VERSION = 1;

const STORES = {
  ACTIVE_MATCH: 'activeMatch',
  MATCHES: 'matches',
  ACHIEVEMENTS: 'achievements',
  LAB_EXPERIMENTS: 'labExperiments',
} as const;

// In-memory fallback if IndexedDB is blocked or running in Node tests
const memoryFallback = {
  activeMatch: null as GameState | null,
  matches: new Map<string, MatchHistory>(),
  achievements: new Map<string, UnlockedAchievement>(),
  labExperiments: new Map<string, LabExperimentResult>(),
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORES.ACTIVE_MATCH)) {
          db.createObjectStore(STORES.ACTIVE_MATCH, {keyPath: 'key'});
        }
        if (!db.objectStoreNames.contains(STORES.MATCHES)) {
          db.createObjectStore(STORES.MATCHES, {keyPath: 'matchId'});
        }
        if (!db.objectStoreNames.contains(STORES.ACHIEVEMENTS)) {
          db.createObjectStore(STORES.ACHIEVEMENTS, {keyPath: 'id'});
        }
        if (!db.objectStoreNames.contains(STORES.LAB_EXPERIMENTS)) {
          db.createObjectStore(STORES.LAB_EXPERIMENTS, {keyPath: 'id'});
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbClearStore(storeName: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export const storageRepo = {
  async saveActiveMatch(state: GameState): Promise<void> {
    const db = await openDatabase();
    if (!db) {
      memoryFallback.activeMatch = state;
      return;
    }
    await idbPut(STORES.ACTIVE_MATCH, {key: 'current', state});
  },

  async loadActiveMatch(): Promise<GameState | null> {
    const db = await openDatabase();
    if (!db) {
      return memoryFallback.activeMatch;
    }
    const row = await idbGet<{key: string; state: GameState}>(STORES.ACTIVE_MATCH, 'current');
    if (row && row.state && row.state.matchId && row.state.pieces) {
      return row.state;
    }
    return null;
  },

  async clearActiveMatch(): Promise<void> {
    memoryFallback.activeMatch = null;
    await idbDelete(STORES.ACTIVE_MATCH, 'current');
  },

  async saveMatchHistory(match: MatchHistory): Promise<void> {
    const db = await openDatabase();
    if (!db) {
      memoryFallback.matches.set(match.matchId, match);
      return;
    }
    await idbPut(STORES.MATCHES, match);
  },

  async getMatchById(matchId: string): Promise<MatchHistory | null> {
    const db = await openDatabase();
    if (!db) {
      return memoryFallback.matches.get(matchId) ?? null;
    }
    const row = await idbGet<MatchHistory>(STORES.MATCHES, matchId);
    if (row) {
      const parsed = MatchHistorySchema.safeParse(row);
      return parsed.success ? (parsed.data as unknown as MatchHistory) : null;
    }
    return null;
  },

  async listMatches(): Promise<MatchHistory[]> {
    const db = await openDatabase();
    const source: unknown[] = db
      ? await idbGetAll<unknown>(STORES.MATCHES)
      : Array.from(memoryFallback.matches.values());
    const valid: MatchHistory[] = [];
    for (const item of source) {
      const parsed = MatchHistorySchema.safeParse(item);
      if (parsed.success) {
        valid.push(parsed.data as unknown as MatchHistory);
      }
    }
    return valid.sort((a, b) => b.result.endedAt - a.result.endedAt);
  },

  async clearMatchHistory(): Promise<void> {
    memoryFallback.matches.clear();
    await idbClearStore(STORES.MATCHES);
  },

  async unlockAchievements(items: UnlockedAchievement[]): Promise<void> {
    const db = await openDatabase();
    if (!db) {
      for (const item of items) {
        memoryFallback.achievements.set(item.id, item);
      }
      return;
    }
    for (const item of items) {
      await idbPut(STORES.ACHIEVEMENTS, item);
    }
  },

  async listAchievements(): Promise<UnlockedAchievement[]> {
    const db = await openDatabase();
    const source: unknown[] = db
      ? await idbGetAll<unknown>(STORES.ACHIEVEMENTS)
      : Array.from(memoryFallback.achievements.values());
    const valid: UnlockedAchievement[] = [];
    for (const item of source) {
      const parsed = UnlockedAchievementSchema.safeParse(item);
      if (parsed.success) {
        valid.push(parsed.data);
      }
    }
    return valid.sort((a, b) => a.unlockedAt - b.unlockedAt);
  },

  async saveLabExperiment(exp: LabExperimentResult): Promise<void> {
    const db = await openDatabase();
    if (!db) {
      memoryFallback.labExperiments.set(exp.id, exp);
      return;
    }
    await idbPut(STORES.LAB_EXPERIMENTS, exp);
  },

  async listLabExperiments(): Promise<LabExperimentResult[]> {
    const db = await openDatabase();
    const source: unknown[] = db
      ? await idbGetAll<unknown>(STORES.LAB_EXPERIMENTS)
      : Array.from(memoryFallback.labExperiments.values());
    const valid: LabExperimentResult[] = [];
    for (const item of source) {
      const parsed = LabExperimentSchema.safeParse(item);
      if (parsed.success) {
        valid.push(parsed.data as unknown as LabExperimentResult);
      }
    }
    return valid.sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
  },

  async exportBackup(preferences: UserPreferences): Promise<BackupBundle> {
    const [matches, achievements, labExperiments] = await Promise.all([
      this.listMatches(),
      this.listAchievements(),
      this.listLabExperiments(),
    ]);
    return {
      app: 'TP_LUDO',
      schemaVersion: 1,
      exportedAt: Date.now(),
      preferences,
      matches: matches as unknown as BackupBundle['matches'],
      achievements,
      labExperiments: labExperiments as unknown as BackupBundle['labExperiments'],
    };
  },

  validateBackupJson(rawText: string): {ok: true; bundle: BackupBundle} | {ok: false; error: string} {
    if (rawText.length > 10 * 1024 * 1024) {
      return {ok: false, error: 'Backup file exceeds 10 MB safety limit.'};
    }
    try {
      const parsedJson = JSON.parse(rawText);
      const res = BackupBundleSchema.safeParse(parsedJson);
      if (!res.success) {
        return {ok: false, error: 'Invalid TP LUDO backup format or corrupted schema.'};
      }
      return {ok: true, bundle: res.data};
    } catch {
      return {ok: false, error: 'Malformed JSON file.'};
    }
  },

  async importBackup(bundle: BackupBundle): Promise<void> {
    await this.clearAllTpLudoData();
    for (const m of bundle.matches) {
      await this.saveMatchHistory(m as unknown as MatchHistory);
    }
    await this.unlockAchievements(bundle.achievements);
    for (const exp of bundle.labExperiments ?? []) {
      await this.saveLabExperiment(exp as unknown as LabExperimentResult);
    }
  },

  async clearAllTpLudoData(): Promise<void> {
    memoryFallback.activeMatch = null;
    memoryFallback.matches.clear();
    memoryFallback.achievements.clear();
    memoryFallback.labExperiments.clear();

    await Promise.all([
      idbClearStore(STORES.ACTIVE_MATCH),
      idbClearStore(STORES.MATCHES),
      idbClearStore(STORES.ACHIEVEMENTS),
      idbClearStore(STORES.LAB_EXPERIMENTS),
    ]);
  },
};
