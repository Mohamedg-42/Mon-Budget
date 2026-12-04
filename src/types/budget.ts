export type CurrencyCode = 'FCFA' | 'EUR' | 'USD' | 'CAD' | 'CHF' | 'GBP';

export type PeriodMode = 'monthly' | 'custom';

export interface AppSettings {
  appName: string;
  currency: CurrencyCode;
  customCategories: string[];
  activePeriodId: string;
  notificationsEnabled?: boolean;
  updatedAt: string;
}

export type AppNotificationType = 'info' | 'success' | 'warning' | 'danger';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: AppNotificationType;
  createdAt: string;
  read: boolean;
}

export interface BudgetPeriod {
  id: string;
  label: string;
  mode: PeriodMode;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  budgetTotal: number;
  savingsGoal: number;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  periodId: string;
  name: string;
  description: string;
  category: string;
  amount: number;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export type SavingsMovementType = 'deposit' | 'withdraw';

export interface SavingsMovement {
  id: string;
  periodId: string;
  type: SavingsMovementType;
  amount: number;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface PeriodSummary {
  budgetTotal: number;
  savingsGoal: number;
  totalExpenses: number;
  currentSavings: number;
  availableBalance: number;
  isOverBudget: boolean;
  overBudgetAmount: number;
  remainingToSavingsGoal: number;
  savingsGoalPct: number;
  expensesPct: number;
  savingsPct: number;
  usedPct: number;
  remainingPct: number;
  categoryBreakdown: CategoryBreakdownItem[];
}

export type ExpenseSortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

export interface AppDataSnapshot {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  periods: BudgetPeriod[];
  expenses: Expense[];
  savingsMovements: SavingsMovement[];
}

export type StorageMode = 'firebase' | 'local';
