import type {
  AppSettings,
  BudgetPeriod,
  Expense,
  SavingsMovement,
} from '../types/budget';

const DB_NAME = 'mon-budget-local-db';
const DB_VERSION = 1;

const STORES = {
  settings: 'settings',
  periods: 'periods',
  expenses: 'expenses',
  savings: 'savings',
} as const;

type StoreName = (typeof STORES)[keyof typeof STORES];

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORES.settings)) {
        database.createObjectStore(STORES.settings, { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains(STORES.periods)) {
        database.createObjectStore(STORES.periods, { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains(STORES.expenses)) {
        database.createObjectStore(STORES.expenses, { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains(STORES.savings)) {
        database.createObjectStore(STORES.savings, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Impossible d'ouvrir IndexedDB"));
  });
}

async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

async function putInStore<T>(storeName: StoreName, value: T): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFromStore(storeName: StoreName, id: string): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function clearStore(storeName: StoreName): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const localDb = {
  async loadSettings(): Promise<AppSettings | null> {
    const rows = await getAllFromStore<AppSettings & { id: string }>(STORES.settings);
    const found = rows.find((r) => r.id === 'main');
    if (!found) return null;
    const { id: _id, ...settings } = found;
    return settings;
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    await putInStore(STORES.settings, { id: 'main', ...settings });
  },

  async loadPeriods(): Promise<BudgetPeriod[]> {
    return getAllFromStore<BudgetPeriod>(STORES.periods);
  },

  async savePeriod(period: BudgetPeriod): Promise<void> {
    await putInStore(STORES.periods, period);
  },

  async deletePeriod(id: string): Promise<void> {
    await deleteFromStore(STORES.periods, id);
  },

  async loadExpenses(): Promise<Expense[]> {
    return getAllFromStore<Expense>(STORES.expenses);
  },

  async saveExpense(expense: Expense): Promise<void> {
    await putInStore(STORES.expenses, expense);
  },

  async deleteExpense(id: string): Promise<void> {
    await deleteFromStore(STORES.expenses, id);
  },

  async loadSavings(): Promise<SavingsMovement[]> {
    return getAllFromStore<SavingsMovement>(STORES.savings);
  },

  async saveSavingsMovement(movement: SavingsMovement): Promise<void> {
    await putInStore(STORES.savings, movement);
  },

  async deleteSavingsMovement(id: string): Promise<void> {
    await deleteFromStore(STORES.savings, id);
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      clearStore(STORES.settings),
      clearStore(STORES.periods),
      clearStore(STORES.expenses),
      clearStore(STORES.savings),
    ]);
  },
};
