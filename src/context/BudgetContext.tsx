import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../services/firebase';
import { budgetRepository, createDefaultState } from '../services/repository';
import {
  registerBackgroundPushToken,
  registerNotificationServiceWorker,
  sendBrowserNotification,
} from '../services/notifications';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import { computePeriodSummary, formatMoney } from '../utils/calculations';
import type {
  AppDataSnapshot,
  AppNotification,
  AppNotificationType,
  AppSettings,
  BudgetPeriod,
  Expense,
  PeriodSummary,
  SavingsMovement,
  SavingsMovementType,
  StorageMode,
} from '../types/budget';

interface BudgetContextValue {
  storageMode: StorageMode;
  user: User | null;
  authLoading: boolean;
  dataLoading: boolean;
  syncError: string | null;
  settings: AppSettings;
  periods: BudgetPeriod[];
  activePeriod: BudgetPeriod;
  allCategories: string[];
  periodExpenses: Expense[];
  periodSavings: SavingsMovement[];
  summary: PeriodSummary;
  toast: string | null;
  showToast: (msg: string) => void;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  pushNotification: (title: string, message: string, type?: AppNotificationType) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  // Auth
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  // CRUD
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  selectPeriod: (periodId: string) => Promise<void>;
  savePeriod: (period: BudgetPeriod) => Promise<void>;
  addExpense: (input: Omit<Expense, 'id' | 'periodId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateExpense: (expense: Expense) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addSavingsMovement: (input: {
    type: SavingsMovementType;
    amount: number;
    date: string;
    description: string;
  }) => Promise<void>;
  deleteSavingsMovement: (id: string) => Promise<void>;
  addCustomCategory: (name: string) => Promise<void>;
  removeCustomCategory: (name: string) => Promise<void>;
  exportSnapshot: () => AppDataSnapshot;
  importSnapshot: (snapshot: AppDataSnapshot) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const BudgetContext = createContext<BudgetContextValue | null>(null);

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function BudgetProvider({ children }: { children: React.ReactNode }) {
  const defaults = useMemo(() => createDefaultState(), []);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [dataLoading, setDataLoading] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(defaults.settings);
  const [periods, setPeriods] = useState<BudgetPeriod[]>(defaults.periods);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [savingsMovements, setSavingsMovements] = useState<SavingsMovement[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const storageMode: StorageMode = isFirebaseConfigured ? 'firebase' : 'local';
  const uid = isFirebaseConfigured ? user?.uid ?? null : null;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const pushNotification = useCallback(
    (title: string, message: string, type: AppNotificationType = 'info') => {
      const entry: AppNotification = {
        id: generateId('notif'),
        title,
        message,
        type,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 30));
      if (settings.notificationsEnabled) {
        sendBrowserNotification(title, message);
      }
    },
    [settings.notificationsEnabled]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Enregistre le Service Worker & le token Push FCM en arrière-plan si activé
  useEffect(() => {
    if (!settings.notificationsEnabled) return;
    void (async () => {
      await registerNotificationServiceWorker();
      if (uid) {
        const token = await registerBackgroundPushToken();
        if (token) {
          await budgetRepository.savePushToken(uid, token);
        }
      }
    })();
  }, [settings.notificationsEnabled, uid]);

  // Observe Firebase Auth when configured
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }
    void getRedirectResult(auth).catch(() => {});
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Load and subscribe data
  useEffect(() => {
    if (isFirebaseConfigured && authLoading) return;
    if (isFirebaseConfigured && !user) {
      setDataLoading(false);
      return;
    }

    let unsubCloud: (() => void) | null = null;
    let cancelled = false;

    async function init() {
      setDataLoading(true);
      setSyncError(null);
      try {
        const loaded = await budgetRepository.loadAll(uid);
        if (cancelled) return;
        setSettings(loaded.settings);
        setPeriods(loaded.periods);
        setExpenses(loaded.expenses);
        setSavingsMovements(loaded.savingsMovements);

        if (uid) {
          unsubCloud = budgetRepository.subscribeCloud(uid, {
            onSettings: (s) => setSettings(s),
            onPeriods: (p) => {
              if (p.length > 0) setPeriods(p);
            },
            onExpenses: (e) => setExpenses(e),
            onSavings: (m) => setSavingsMovements(m),
            onError: (err) => setSyncError(err.message),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setSyncError(err instanceof Error ? err.message : 'Erreur de chargement des données.');
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }

    void init();
    return () => {
      cancelled = true;
      if (unsubCloud) unsubCloud();
    };
  }, [authLoading, uid, user]);

  const activePeriod = useMemo(() => {
    const found = periods.find((p) => p.id === settings.activePeriodId);
    return found ?? periods[0] ?? defaults.periods[0];
  }, [defaults.periods, periods, settings.activePeriodId]);

  const allCategories = useMemo(() => {
    const merged = [...DEFAULT_CATEGORIES, ...settings.customCategories];
    return Array.from(new Set(merged));
  }, [settings.customCategories]);

  const periodExpenses = useMemo(
    () => expenses.filter((e) => e.periodId === activePeriod.id),
    [activePeriod.id, expenses]
  );

  const periodSavings = useMemo(
    () => savingsMovements.filter((m) => m.periodId === activePeriod.id),
    [activePeriod.id, savingsMovements]
  );

  const summary = useMemo(
    () =>
      computePeriodSummary(
        activePeriod.budgetTotal,
        activePeriod.savingsGoal,
        periodExpenses,
        periodSavings
      ),
    [activePeriod.budgetTotal, activePeriod.savingsGoal, periodExpenses, periodSavings]
  );

  // Auth actions
  const signInWithGoogle = useCallback(async () => {
    if (!auth || !googleProvider) return;
    const isStandalonePWA =
      typeof window !== 'undefined' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((window.navigator as { standalone?: boolean }).standalone));

    if (isStandalonePWA) {
      await signInWithRedirect(auth, googleProvider);
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      throw err;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth) return;
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth) return;
    await createUserWithEmailAndPassword(auth, email, password);
  }, []);

  const logout = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
  }, []);

  // Data mutations
  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next: AppSettings = {
        ...settings,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setSettings(next);
      await budgetRepository.saveSettings(uid, next);
    },
    [settings, uid]
  );

  const selectPeriod = useCallback(
    async (periodId: string) => {
      await updateSettings({ activePeriodId: periodId });
    },
    [updateSettings]
  );

  const savePeriod = useCallback(
    async (period: BudgetPeriod) => {
      const updated: BudgetPeriod = { ...period, updatedAt: new Date().toISOString() };
      setPeriods((prev) => {
        const exists = prev.some((p) => p.id === updated.id);
        return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [...prev, updated];
      });
      await budgetRepository.savePeriod(uid, updated);
    },
    [uid]
  );

  const addExpense = useCallback(
    async (input: Omit<Expense, 'id' | 'periodId' | 'createdAt' | 'updatedAt'>) => {
      const nowISO = new Date().toISOString();
      const newExpense: Expense = {
        ...input,
        id: generateId('exp'),
        periodId: activePeriod.id,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      const nextPeriodExpenses = [newExpense, ...periodExpenses];
      const nextSummary = computePeriodSummary(
        activePeriod.budgetTotal,
        activePeriod.savingsGoal,
        nextPeriodExpenses,
        periodSavings
      );

      setExpenses((prev) => [newExpense, ...prev]);
      await budgetRepository.saveExpense(uid, newExpense);
      showToast('Dépense enregistrée');

      if (nextSummary.isOverBudget) {
        pushNotification(
          'Budget dépassé',
          `Après « ${newExpense.name} » (${formatMoney(newExpense.amount, settings.currency)}), votre solde est négatif de ${formatMoney(nextSummary.overBudgetAmount, settings.currency)}.`,
          'danger'
        );
      } else if (activePeriod.budgetTotal > 0 && nextSummary.usedPct >= 80 && summary.usedPct < 80) {
        pushNotification(
          'Seuil de 80 % atteint',
          `Vous avez utilisé ${Math.round(nextSummary.usedPct)} % de votre budget. Solde restant : ${formatMoney(nextSummary.availableBalance, settings.currency)}.`,
          'warning'
        );
      } else {
        pushNotification(
          'Dépense enregistrée',
          `${newExpense.name} (-${formatMoney(newExpense.amount, settings.currency)}) · Solde restant : ${formatMoney(nextSummary.availableBalance, settings.currency)}.`,
          'info'
        );
      }
    },
    [
      activePeriod.budgetTotal,
      activePeriod.id,
      activePeriod.savingsGoal,
      periodExpenses,
      periodSavings,
      pushNotification,
      settings.currency,
      showToast,
      summary.usedPct,
      uid,
    ]
  );

  const updateExpense = useCallback(
    async (expense: Expense) => {
      const updated: Expense = { ...expense, updatedAt: new Date().toISOString() };
      setExpenses((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      await budgetRepository.saveExpense(uid, updated);
      showToast('Dépense mise à jour');
    },
    [showToast, uid]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      await budgetRepository.deleteExpense(uid, id);
      showToast('Dépense supprimée');
    },
    [showToast, uid]
  );

  const addSavingsMovement = useCallback(
    async (input: {
      type: SavingsMovementType;
      amount: number;
      date: string;
      description: string;
    }) => {
      if (input.type === 'withdraw' && input.amount > summary.currentSavings) {
        throw new Error("Le retrait ne peut pas dépasser votre épargne actuelle.");
      }
      const movement: SavingsMovement = {
        id: generateId('sav'),
        periodId: activePeriod.id,
        type: input.type,
        amount: input.amount,
        date: input.date,
        description: input.description,
        createdAt: new Date().toISOString(),
      };
      setSavingsMovements((prev) => [movement, ...prev]);
      await budgetRepository.saveSavingsMovement(uid, movement);

      const nextSavings = [movement, ...periodSavings];
      const nextSummary = computePeriodSummary(
        activePeriod.budgetTotal,
        activePeriod.savingsGoal,
        periodExpenses,
        nextSavings
      );

      showToast(
        input.type === 'deposit'
          ? "Versement ajouté à l'épargne"
          : 'Retrait effectué · Solde disponible actualisé'
      );

      if (
        input.type === 'deposit' &&
        activePeriod.savingsGoal > 0 &&
        nextSummary.currentSavings >= activePeriod.savingsGoal &&
        summary.currentSavings < activePeriod.savingsGoal
      ) {
        pushNotification(
          "Objectif d'épargne atteint",
          `Votre épargne a atteint ${formatMoney(nextSummary.currentSavings, settings.currency)} sur un objectif de ${formatMoney(activePeriod.savingsGoal, settings.currency)}.`,
          'success'
        );
      } else {
        pushNotification(
          input.type === 'deposit' ? 'Versement épargne' : 'Retrait épargne',
          `${input.type === 'deposit' ? '+' : '-'}${formatMoney(input.amount, settings.currency)} · Épargne actuelle : ${formatMoney(nextSummary.currentSavings, settings.currency)}.`,
          input.type === 'deposit' ? 'success' : 'info'
        );
      }
    },
    [
      activePeriod.budgetTotal,
      activePeriod.id,
      activePeriod.savingsGoal,
      periodExpenses,
      periodSavings,
      pushNotification,
      settings.currency,
      showToast,
      summary.currentSavings,
      uid,
    ]
  );

  const deleteSavingsMovement = useCallback(
    async (id: string) => {
      setSavingsMovements((prev) => prev.filter((m) => m.id !== id));
      await budgetRepository.deleteSavingsMovement(uid, id);
      showToast('Mouvement supprimé');
    },
    [showToast, uid]
  );

  const addCustomCategory = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      if (allCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        throw new Error('Cette catégorie existe déjà.');
      }
      await updateSettings({
        customCategories: [...settings.customCategories, trimmed],
      });
      showToast(`Catégorie « ${trimmed} » ajoutée`);
    },
    [allCategories, settings.customCategories, showToast, updateSettings]
  );

  const removeCustomCategory = useCallback(
    async (name: string) => {
      await updateSettings({
        customCategories: settings.customCategories.filter((c) => c !== name),
      });
      showToast(`Catégorie « ${name} » supprimée`);
    },
    [settings.customCategories, showToast, updateSettings]
  );

  const exportSnapshot = useCallback((): AppDataSnapshot => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      periods,
      expenses,
      savingsMovements,
    };
  }, [expenses, periods, savingsMovements, settings]);

  const importSnapshot = useCallback(
    async (snapshot: AppDataSnapshot) => {
      await budgetRepository.importSnapshot(uid, snapshot);
      setSettings(snapshot.settings);
      setPeriods(snapshot.periods);
      setExpenses(snapshot.expenses);
      setSavingsMovements(snapshot.savingsMovements);
      showToast('Sauvegarde restaurée avec succès');
    },
    [showToast, uid]
  );

  const resetAllData = useCallback(async () => {
    const fresh = await budgetRepository.resetAll(uid);
    setSettings(fresh.settings);
    setPeriods(fresh.periods);
    setExpenses([]);
    setSavingsMovements([]);
    showToast('Toutes les données ont été réinitialisées');
  }, [showToast, uid]);

  const value: BudgetContextValue = {
    storageMode,
    user,
    authLoading,
    dataLoading,
    syncError,
    settings,
    periods,
    activePeriod,
    allCategories,
    periodExpenses,
    periodSavings,
    summary,
    toast,
    showToast,
    notifications,
    unreadNotificationsCount,
    pushNotification,
    markAllNotificationsRead,
    clearNotifications,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    logout,
    updateSettings,
    selectPeriod,
    savePeriod,
    addExpense,
    updateExpense,
    deleteExpense,
    addSavingsMovement,
    deleteSavingsMovement,
    addCustomCategory,
    removeCustomCategory,
    exportSnapshot,
    importSnapshot,
    resetAllData,
  };

  return <BudgetContext.Provider value={value}>{children}</BudgetContext.Provider>;
}

export function useBudget() {
  const ctx = useContext(BudgetContext);
  if (!ctx) throw new Error('useBudget must be used inside BudgetProvider');
  return ctx;
}
