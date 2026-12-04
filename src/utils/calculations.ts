import type {
  BudgetPeriod,
  CategoryBreakdownItem,
  CurrencyCode,
  Expense,
  ExpenseSortOption,
  PeriodSummary,
  SavingsMovement,
} from '../types/budget';
import { getCurrencySymbol } from '../constants/categories';

/**
 * Calcule tous les indicateurs financiers d'une période de manière déterministe.
 * Règles métier :
 * - Total des dépenses = somme des dépenses de la période (l'épargne n'est jamais incluse).
 * - Épargne actuelle = somme des versements - somme des retraits.
 * - Solde disponible = Budget total - Total des dépenses - Épargne actuelle.
 */
export function computePeriodSummary(
  budgetTotal: number,
  savingsGoal: number,
  expenses: Expense[],
  savingsMovements: SavingsMovement[]
): PeriodSummary {
  const safeBudget = Math.max(0, Number.isFinite(budgetTotal) ? budgetTotal : 0);
  const safeGoal = Math.max(0, Number.isFinite(savingsGoal) ? savingsGoal : 0);

  const totalExpenses = expenses.reduce((sum, e) => {
    const val = Number.isFinite(e.amount) && e.amount > 0 ? e.amount : 0;
    return sum + val;
  }, 0);

  const rawSavings = savingsMovements.reduce((sum, m) => {
    const val = Number.isFinite(m.amount) && m.amount > 0 ? m.amount : 0;
    return sum + (m.type === 'deposit' ? val : -val);
  }, 0);

  const currentSavings = Math.max(0, rawSavings);
  const availableBalance = safeBudget - totalExpenses - currentSavings;
  const isOverBudget = availableBalance < 0;
  const overBudgetAmount = isOverBudget ? Math.abs(availableBalance) : 0;

  const remainingToSavingsGoal = Math.max(0, safeGoal - currentSavings);
  const savingsGoalPct =
    safeGoal > 0 ? Math.min(100, (currentSavings / safeGoal) * 100) : currentSavings > 0 ? 100 : 0;

  const denom = safeBudget > 0 ? safeBudget : 1;
  const expensesPct = safeBudget > 0 ? (totalExpenses / denom) * 100 : 0;
  const savingsPct = safeBudget > 0 ? (currentSavings / denom) * 100 : 0;
  const usedPct = expensesPct + savingsPct;
  const remainingPct = safeBudget > 0 ? Math.max(0, 100 - usedPct) : 0;

  // Répartition par catégorie
  const catMap = new Map<string, { amount: number; count: number }>();
  for (const exp of expenses) {
    const prev = catMap.get(exp.category) ?? { amount: 0, count: 0 };
    catMap.set(exp.category, {
      amount: prev.amount + exp.amount,
      count: prev.count + 1,
    });
  }

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(catMap.entries())
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      percentage: totalExpenses > 0 ? (data.amount / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    budgetTotal: safeBudget,
    savingsGoal: safeGoal,
    totalExpenses,
    currentSavings,
    availableBalance,
    isOverBudget,
    overBudgetAmount,
    remainingToSavingsGoal,
    savingsGoalPct,
    expensesPct,
    savingsPct,
    usedPct,
    remainingPct,
    categoryBreakdown,
  };
}

export function filterAndSortExpenses(
  expenses: Expense[],
  options: {
    search?: string;
    category?: string;
    sortBy?: ExpenseSortOption;
  }
): Expense[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const category = options.category ?? 'all';
  const sortBy = options.sortBy ?? 'date-desc';

  const filtered = expenses.filter((e) => {
    const matchesSearch =
      !query ||
      e.name.toLowerCase().includes(query) ||
      e.description.toLowerCase().includes(query);
    const matchesCategory = category === 'all' || e.category === category;
    return matchesSearch && matchesCategory;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'date-asc':
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      case 'amount-desc':
        return b.amount - a.amount;
      case 'amount-asc':
        return a.amount - b.amount;
      case 'date-desc':
      default:
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    }
  });
}

export function formatNumber(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  return `${sign}${digits}`;
}

export function formatMoney(value: number, currency: CurrencyCode = 'FCFA'): string {
  return `${formatNumber(value)} ${getCurrencySymbol(currency)}`;
}

export function formatPercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(1).replace('.', ',')}\u00A0%`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createMonthlyPeriod(year: number, monthIndex: number): BudgetPeriod {
  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
  ];
  const mm = String(monthIndex + 1).padStart(2, '0');
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const nowISO = new Date().toISOString();

  return {
    id: `${year}-${mm}`,
    label: `${monthNames[monthIndex]} ${year}`,
    mode: 'monthly',
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
    budgetTotal: 0,
    savingsGoal: 0,
    createdAt: nowISO,
    updatedAt: nowISO,
  };
}

export function getCurrentMonthPeriod(): BudgetPeriod {
  const now = new Date();
  return createMonthlyPeriod(now.getFullYear(), now.getMonth());
}

export function formatDateFR(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateGroupLabel(isoDate: string): string {
  const today = getTodayISO();
  if (isoDate === today) return `Aujourd'hui · ${formatShortDateFR(isoDate)}`;

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yIso = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (isoDate === yIso) return `Hier · ${formatShortDateFR(isoDate)}`;

  return formatShortDateFR(isoDate, true);
}

export function formatShortDateFR(isoDate: string, includeYear = false): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const months = [
    'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
    'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
  ];
  const [y, m, d] = isoDate.split('-');
  const monthLabel = months[Math.max(0, Math.min(11, parseInt(m, 10) - 1))];
  return includeYear ? `${parseInt(d, 10)} ${monthLabel} ${y}` : `${parseInt(d, 10)} ${monthLabel}`;
}
