import { describe, expect, it } from 'vitest';
import {
  computePeriodSummary,
  filterAndSortExpenses,
  formatMoney,
} from './calculations';
import { buildExpensesCSV, parseBackupJSON } from './export';
import type { Expense, SavingsMovement } from '../types/budget';

const sampleExpenses: Expense[] = [
  {
    id: 'e1',
    periodId: '2026-12',
    name: 'Courses',
    description: 'Marché',
    category: 'Alimentation',
    amount: 40000,
    date: '2026-12-03',
    createdAt: '2026-12-03T10:00:00Z',
    updatedAt: '2026-12-03T10:00:00Z',
  },
  {
    id: 'e2',
    periodId: '2026-12',
    name: 'Carburant',
    description: 'Trajets',
    category: 'Transport',
    amount: 25000,
    date: '2026-12-04',
    createdAt: '2026-12-04T09:00:00Z',
    updatedAt: '2026-12-04T09:00:00Z',
  },
];

const sampleSavings: SavingsMovement[] = [
  {
    id: 's1',
    periodId: '2026-12',
    type: 'deposit',
    amount: 60000,
    date: '2026-12-01',
    description: 'Versement initial',
    createdAt: '2026-12-01T08:00:00Z',
  },
  {
    id: 's2',
    periodId: '2026-12',
    type: 'withdraw',
    amount: 10000,
    date: '2026-12-02',
    description: 'Imprévu',
    createdAt: '2026-12-02T12:00:00Z',
  },
];

describe('Calculs financiers MON BUDGET', () => {
  it('applique exactement la formule Budget - Dépenses - Épargne = Solde disponible', () => {
    const summary = computePeriodSummary(200000, 80000, sampleExpenses, sampleSavings);
    expect(summary.totalExpenses).toBe(65000);
    expect(summary.currentSavings).toBe(50000);
    expect(summary.availableBalance).toBe(85000);
    expect(summary.isOverBudget).toBe(false);
    expect(summary.remainingToSavingsGoal).toBe(30000);
  });

  it("n'enregistre jamais un versement d'épargne comme dépense et recrédite lors d'un retrait", () => {
    const withExtraWithdraw: SavingsMovement[] = [
      ...sampleSavings,
      {
        id: 's3',
        periodId: '2026-12',
        type: 'withdraw',
        amount: 20000,
        date: '2026-12-04',
        description: 'Retrait',
        createdAt: '2026-12-04T12:00:00Z',
      },
    ];
    const summary = computePeriodSummary(200000, 80000, sampleExpenses, withExtraWithdraw);
    expect(summary.totalExpenses).toBe(65000);
    expect(summary.currentSavings).toBe(30000);
    expect(summary.availableBalance).toBe(105000);
  });

  it('signale un dépassement lorsque les dépenses + épargne dépassent le budget', () => {
    const summary = computePeriodSummary(100000, 80000, sampleExpenses, sampleSavings);
    expect(summary.availableBalance).toBe(-15000);
    expect(summary.isOverBudget).toBe(true);
    expect(summary.overBudgetAmount).toBe(15000);
  });

  it('filtre et trie correctement les dépenses', () => {
    const byCat = filterAndSortExpenses(sampleExpenses, { category: 'Alimentation' });
    expect(byCat).toHaveLength(1);
    expect(byCat[0].name).toBe('Courses');

    const byAmountAsc = filterAndSortExpenses(sampleExpenses, { sortBy: 'amount-asc' });
    expect(byAmountAsc[0].amount).toBe(25000);
    expect(byAmountAsc[1].amount).toBe(40000);
  });

  it('formate les montants en FCFA avec séparateur de milliers', () => {
    expect(formatMoney(150000, 'FCFA')).toBe('150\u00A0000 FCFA');
    expect(formatMoney(-25000, 'FCFA')).toBe('-25\u00A0000 FCFA');
  });

  it('génère un CSV valide et valide les sauvegardes JSON', () => {
    const csv = buildExpensesCSV(sampleExpenses, 'FCFA');
    expect(csv).toContain('Date;Nom;Description;Catégorie;Montant (FCFA)');
    expect(csv).toContain('Courses');

    expect(() => parseBackupJSON('{"invalid": true}')).toThrow();
  });
});
