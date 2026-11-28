import {
  ALLOWED_UNITS,
  AppMode,
  FoodItem,
  Forecast,
  MealPlan,
  MealPlanItem,
  ProductionRecord,
  Recipe,
  Unit,
  UserProfile,
  WorkingLanguage,
} from '../types/wastewise';
import { SEED_FOODS, SEED_RECIPES, generateDemoDataset } from './seedData';

const DB_NAME = 'wastewise_ai_db';
const DB_VERSION = 1;
const STORE_NAME = 'kv_store';
const LS_PREFIX = 'wastewise_ai_v1_';

export interface AppDatabaseSnapshot {
  user: UserProfile;
  language: WorkingLanguage;
  activeMode: AppMode;
  foods: FoodItem[];
  recipes: Recipe[];
  mealPlans: MealPlan[];
  mealPlanItems: MealPlanItem[];
  productionRecords: ProductionRecord[];
  forecasts: Forecast[];
}

const DEFAULT_USER: UserProfile = {
  id: 'manager_1',
  name: 'Kitchen Manager',
  role: 'Canteen Manager',
  preferredLanguage: 'en',
};

function getInitialSnapshot(): AppDatabaseSnapshot {
  return {
    user: DEFAULT_USER,
    language: 'en',
    activeMode: 'real',
    foods: [...SEED_FOODS],
    recipes: [...SEED_RECIPES],
    mealPlans: [],
    mealPlanItems: [],
    productionRecords: [],
    forecasts: [],
  };
}

// IndexedDB helper with automatic localStorage fallback so data survives refreshes & restarts
async function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return null;
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(`${LS_PREFIX}${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        if (req.result !== undefined) {
          resolve(req.result as T);
        } else {
          // Check localStorage fallback
          try {
            const raw = window.localStorage.getItem(`${LS_PREFIX}${key}`);
            resolve(raw ? (JSON.parse(raw) as T) : null);
          } catch {
            resolve(null);
          }
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  // Mirror to localStorage as resilient backup, primary write in IndexedDB
  try {
    window.localStorage.setItem(`${LS_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // ignore quota issues
  }
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    } catch (err) {
      reject(err);
    }
  });
}

const SNAPSHOT_KEY = 'app_snapshot_v1';

export const storageLayer = {
  async loadAll(): Promise<AppDatabaseSnapshot> {
    const saved = await idbGet<Partial<AppDatabaseSnapshot>>(SNAPSHOT_KEY);
    if (!saved) {
      const fresh = getInitialSnapshot();
      await idbSet(SNAPSHOT_KEY, fresh);
      return fresh;
    }
    const base = getInitialSnapshot();
    return {
      user: saved.user ?? base.user,
      language:
        saved.language === 'en' || saved.language === 'ta' || saved.language === 'hi'
          ? saved.language
          : 'en',
      activeMode: saved.activeMode === 'demo' ? 'demo' : 'real',
      foods: Array.isArray(saved.foods) && saved.foods.length > 0 ? saved.foods : base.foods,
      recipes:
        Array.isArray(saved.recipes) && saved.recipes.length > 0 ? saved.recipes : base.recipes,
      mealPlans: Array.isArray(saved.mealPlans) ? saved.mealPlans : [],
      mealPlanItems: Array.isArray(saved.mealPlanItems) ? saved.mealPlanItems : [],
      productionRecords: Array.isArray(saved.productionRecords) ? saved.productionRecords : [],
      forecasts: Array.isArray(saved.forecasts) ? saved.forecasts : [],
    };
  },

  async saveAll(snapshot: AppDatabaseSnapshot): Promise<void> {
    await idbSet(SNAPSHOT_KEY, snapshot);
  },

  async setLanguage(lang: WorkingLanguage): Promise<AppDatabaseSnapshot> {
    const current = await this.loadAll();
    const updated: AppDatabaseSnapshot = {
      ...current,
      language: lang,
      user: { ...current.user, preferredLanguage: lang },
    };
    await this.saveAll(updated);
    return updated;
  },

  async setMode(mode: AppMode): Promise<AppDatabaseSnapshot> {
    const current = await this.loadAll();
    const updated: AppDatabaseSnapshot = { ...current, activeMode: mode };
    await this.saveAll(updated);
    return updated;
  },

  async loadDemoSandbox(): Promise<AppDatabaseSnapshot> {
    const current = await this.loadAll();
    const demo = generateDemoDataset(new Date());
    const updated: AppDatabaseSnapshot = {
      ...current,
      activeMode: 'demo',
      mealPlans: [...current.mealPlans.filter((p) => !p.is_demo), ...demo.plans],
      mealPlanItems: [...current.mealPlanItems.filter((i) => !i.is_demo), ...demo.planItems],
      productionRecords: [
        ...current.productionRecords.filter((r) => !r.is_demo),
        ...demo.records,
      ],
      forecasts: [...current.forecasts.filter((f) => !f.is_demo), ...demo.forecasts],
    };
    await this.saveAll(updated);
    return updated;
  },

  async clearDemoData(): Promise<AppDatabaseSnapshot> {
    const current = await this.loadAll();
    const updated: AppDatabaseSnapshot = {
      ...current,
      activeMode: 'real',
      mealPlans: current.mealPlans.filter((p) => !p.is_demo),
      mealPlanItems: current.mealPlanItems.filter((i) => !i.is_demo),
      productionRecords: current.productionRecords.filter((r) => !r.is_demo),
      forecasts: current.forecasts.filter((f) => !f.is_demo),
    };
    await this.saveAll(updated);
    return updated;
  },
};

// Validation utilities
export function validatePositiveNumber(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export function validateNonNegativeNumber(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function validateUnit(val: unknown): val is Unit {
  return typeof val === 'string' && ALLOWED_UNITS.includes(val as Unit);
}

export function validateDateString(val: unknown): boolean {
  if (typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const year = Number(val.slice(0, 4));
  if (year < 2020 || year > 2035) return false;
  const d = new Date(`${val}T12:00:00`);
  return !Number.isNaN(d.getTime());
}

export function validateProductionInput(input: {
  prepared: number;
  consumed: number;
  discarded: number;
}): { ok: true } | { ok: false; reason: 'invalid_number' | 'consumed_gt_prepared' | 'discarded_gt_leftover' } {
  if (
    !Number.isFinite(input.prepared) ||
    input.prepared <= 0 ||
    !Number.isFinite(input.consumed) ||
    input.consumed < 0 ||
    !Number.isFinite(input.discarded) ||
    input.discarded < 0
  ) {
    return { ok: false, reason: 'invalid_number' };
  }
  if (input.consumed > input.prepared) {
    return { ok: false, reason: 'consumed_gt_prepared' };
  }
  const leftover = input.prepared - input.consumed;
  if (input.discarded > leftover) {
    return { ok: false, reason: 'discarded_gt_leftover' };
  }
  return { ok: true };
}
