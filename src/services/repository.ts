import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { localDb } from './localDb';
import type {
  AppDataSnapshot,
  AppSettings,
  BudgetPeriod,
  Expense,
  SavingsMovement,
} from '../types/budget';
import { getCurrentMonthPeriod } from '../utils/calculations';

export interface LoadedBudgetData {
  settings: AppSettings;
  periods: BudgetPeriod[];
  expenses: Expense[];
  savingsMovements: SavingsMovement[];
}

export function createDefaultState(): LoadedBudgetData {
  const initialPeriod = getCurrentMonthPeriod();
  const settings: AppSettings = {
    appName: 'MON BUDGET',
    currency: 'FCFA',
    customCategories: [],
    activePeriodId: initialPeriod.id,
    updatedAt: new Date().toISOString(),
  };
  return {
    settings,
    periods: [initialPeriod],
    expenses: [],
    savingsMovements: [],
  };
}

function userDocRef(uid: string) {
  if (!db) throw new Error('Firestore non initialisé');
  return doc(db, 'users', uid);
}

export const budgetRepository = {
  /**
   * Charge toutes les données (Cloud Firestore si uid fourni, sinon IndexedDB local).
   */
  async loadAll(uid: string | null): Promise<LoadedBudgetData> {
    if (uid && db) {
      const root = userDocRef(uid);
      const [settingsSnap, periodsSnap, expensesSnap, savingsSnap] = await Promise.all([
        getDoc(doc(root, 'meta', 'settings')),
        getDocs(collection(root, 'periods')),
        getDocs(collection(root, 'expenses')),
        getDocs(collection(root, 'savings')),
      ]);

      const periods = periodsSnap.docs.map((d) => d.data() as BudgetPeriod);
      const expenses = expensesSnap.docs.map((d) => d.data() as Expense);
      const savingsMovements = savingsSnap.docs.map((d) => d.data() as SavingsMovement);

      if (!settingsSnap.exists() || periods.length === 0) {
        const defaults = createDefaultState();
        await this.saveSettings(uid, defaults.settings);
        await this.savePeriod(uid, defaults.periods[0]);
        return defaults;
      }

      return {
        settings: settingsSnap.data() as AppSettings,
        periods,
        expenses,
        savingsMovements,
      };
    }

    // Mode local IndexedDB
    const [settings, periods, expenses, savingsMovements] = await Promise.all([
      localDb.loadSettings(),
      localDb.loadPeriods(),
      localDb.loadExpenses(),
      localDb.loadSavings(),
    ]);

    if (!settings || periods.length === 0) {
      const defaults = createDefaultState();
      await localDb.saveSettings(defaults.settings);
      await localDb.savePeriod(defaults.periods[0]);
      return defaults;
    }

    return { settings, periods, expenses, savingsMovements };
  },

  /**
   * Synchronisation temps réel Firestore (multi-appareils automatique).
   */
  subscribeCloud(
    uid: string,
    handlers: {
      onSettings: (s: AppSettings) => void;
      onPeriods: (p: BudgetPeriod[]) => void;
      onExpenses: (e: Expense[]) => void;
      onSavings: (m: SavingsMovement[]) => void;
      onError: (err: Error) => void;
    }
  ): Unsubscribe {
    if (!db) return () => {};
    const root = userDocRef(uid);

    const unsubs: Unsubscribe[] = [
      onSnapshot(
        doc(root, 'meta', 'settings'),
        (snap) => {
          if (snap.exists()) handlers.onSettings(snap.data() as AppSettings);
        },
        handlers.onError
      ),
      onSnapshot(
        collection(root, 'periods'),
        (snap) => handlers.onPeriods(snap.docs.map((d) => d.data() as BudgetPeriod)),
        handlers.onError
      ),
      onSnapshot(
        collection(root, 'expenses'),
        (snap) => handlers.onExpenses(snap.docs.map((d) => d.data() as Expense)),
        handlers.onError
      ),
      onSnapshot(
        collection(root, 'savings'),
        (snap) => handlers.onSavings(snap.docs.map((d) => d.data() as SavingsMovement)),
        handlers.onError
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  },

  async saveSettings(uid: string | null, settings: AppSettings): Promise<void> {
    if (uid && db) {
      await setDoc(doc(userDocRef(uid), 'meta', 'settings'), settings);
      return;
    }
    await localDb.saveSettings(settings);
  },

  async savePeriod(uid: string | null, period: BudgetPeriod): Promise<void> {
    if (uid && db) {
      await setDoc(doc(userDocRef(uid), 'periods', period.id), period);
      return;
    }
    await localDb.savePeriod(period);
  },

  async saveExpense(uid: string | null, expense: Expense): Promise<void> {
    if (uid && db) {
      await setDoc(doc(userDocRef(uid), 'expenses', expense.id), expense);
      return;
    }
    await localDb.saveExpense(expense);
  },

  async deleteExpense(uid: string | null, id: string): Promise<void> {
    if (uid && db) {
      await deleteDoc(doc(userDocRef(uid), 'expenses', id));
      return;
    }
    await localDb.deleteExpense(id);
  },

  async saveSavingsMovement(uid: string | null, movement: SavingsMovement): Promise<void> {
    if (uid && db) {
      await setDoc(doc(userDocRef(uid), 'savings', movement.id), movement);
      return;
    }
    await localDb.saveSavingsMovement(movement);
  },

  async savePushToken(uid: string, token: string): Promise<void> {
    if (!db) return;
    const tokenId = token.slice(0, 32);
    await setDoc(
      doc(userDocRef(uid), 'devices', tokenId),
      {
        token,
        updatedAt: new Date().toISOString(),
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      },
      { merge: true }
    );
  },

  async deleteSavingsMovement(uid: string | null, id: string): Promise<void> {
    if (uid && db) {
      await deleteDoc(doc(userDocRef(uid), 'savings', id));
      return;
    }
    await localDb.deleteSavingsMovement(id);
  },

  async resetAll(uid: string | null): Promise<LoadedBudgetData> {
    const fresh = createDefaultState();
    if (uid && db) {
      const root = userDocRef(uid);
      const [periodsSnap, expensesSnap, savingsSnap] = await Promise.all([
        getDocs(collection(root, 'periods')),
        getDocs(collection(root, 'expenses')),
        getDocs(collection(root, 'savings')),
      ]);

      const batch = writeBatch(db);
      periodsSnap.docs.forEach((d) => batch.delete(d.ref));
      expensesSnap.docs.forEach((d) => batch.delete(d.ref));
      savingsSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.set(doc(root, 'meta', 'settings'), fresh.settings);
      batch.set(doc(root, 'periods', fresh.periods[0].id), fresh.periods[0]);
      await batch.commit();
      return fresh;
    }

    await localDb.clearAll();
    await localDb.saveSettings(fresh.settings);
    await localDb.savePeriod(fresh.periods[0]);
    return fresh;
  },

  async importSnapshot(uid: string | null, snapshot: AppDataSnapshot): Promise<void> {
    if (uid && db) {
      const root = userDocRef(uid);
      await this.resetAll(uid);
      const batch = writeBatch(db);
      batch.set(doc(root, 'meta', 'settings'), snapshot.settings);
      snapshot.periods.forEach((p) => batch.set(doc(root, 'periods', p.id), p));
      snapshot.expenses.forEach((e) => batch.set(doc(root, 'expenses', e.id), e));
      snapshot.savingsMovements.forEach((m) => batch.set(doc(root, 'savings', m.id), m));
      await batch.commit();
      return;
    }

    await localDb.clearAll();
    await localDb.saveSettings(snapshot.settings);
    await Promise.all([
      ...snapshot.periods.map((p) => localDb.savePeriod(p)),
      ...snapshot.expenses.map((e) => localDb.saveExpense(e)),
      ...snapshot.savingsMovements.map((m) => localDb.saveSavingsMovement(m)),
    ]);
  },
};
