import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  PiggyBank,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { useBudget } from '../context/BudgetContext';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  formatMoney,
  formatNumber,
  formatPercent,
  formatShortDateFR,
} from '../utils/calculations';
import { getCurrencySymbol } from '../constants/categories';
import type { Expense } from '../types/budget';

interface DashboardViewProps {
  onOpenExpense: () => void;
  onOpenSavings: (type: 'deposit' | 'withdraw') => void;
  onOpenBudget: () => void;
  onSelectExpense: (expense: Expense) => void;
  onNavigate: (tab: 'dashboard' | 'expenses' | 'savings' | 'settings') => void;
}

export function DashboardView({
  onOpenExpense,
  onOpenSavings,
  onOpenBudget,
  onSelectExpense,
  onNavigate,
}: DashboardViewProps) {
  const { activePeriod, periodExpenses, settings, summary } = useBudget();
  const symbol = getCurrencySymbol(settings.currency);

  const recentExpenses = [...periodExpenses]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const needsInitialBudget = activePeriod.budgetTotal === 0;

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Header page (Mobile compact + Desktop complet) */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg lg:text-xl font-semibold tracking-tight text-stone-900">
            Tableau de bord
          </h1>
          <p className="text-xs text-stone-500 mt-0.5 hidden sm:block">
            Situation financière — {activePeriod.label}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenBudget}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <span>{activePeriod.label}</span>
            <ChevronDown size={13} />
          </button>
          <button
            type="button"
            onClick={onOpenExpense}
            className="btn-primary hidden sm:inline-flex"
            style={{ height: 36, padding: '0 14px', fontSize: 13 }}
          >
            <Plus size={15} />
            Nouvelle dépense
          </button>
        </div>
      </div>

      {/* Invite de configuration initiale si budget = 0 */}
      {needsInitialBudget && (
        <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-stone-900">
              Définissez votre budget pour {activePeriod.label}
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Renseignez votre budget total et votre objectif d&apos;épargne pour suivre votre solde
              disponible automatiquement.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenBudget}
            className="btn-primary"
            style={{ height: 36, padding: '0 14px', fontSize: 13 }}
          >
            <SlidersHorizontal size={14} />
            Configurer mon budget
          </button>
        </div>
      )}

      {/* Alerte dépassement de budget */}
      {summary.isOverBudget && (
        <div
          className="px-4 py-3 rounded-xl border flex items-start gap-3 text-xs"
          style={{
            background: 'var(--negative-soft)',
            borderColor: 'var(--negative-border)',
            color: 'var(--negative)',
          }}
        >
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Dépassement du budget disponible</div>
            <div className="mt-0.5 opacity-90">
              Vos dépenses et votre épargne dépassent votre budget de{' '}
              <strong className="tabular-nums">
                {formatMoney(summary.overBudgetAmount, settings.currency)}
              </strong>
              .
            </div>
          </div>
        </div>
      )}

      {/* HERO CARTE SOLDE DISPONIBLE (Anthracite mat premium) */}
      <div className="hero-card p-5 lg:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-stone-400">Solde disponible</span>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
            style={
              summary.isOverBudget
                ? { background: 'rgba(220, 38, 38, 0.22)', color: '#FCA5A5' }
                : { background: 'rgba(22, 163, 74, 0.18)', color: '#86EFAC' }
            }
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: summary.isOverBudget ? '#F87171' : '#4ADE80' }}
            />
            {summary.isOverBudget
              ? 'Budget dépassé'
              : activePeriod.budgetTotal > 0
              ? `${formatPercent(summary.remainingPct)} restant`
              : 'Aucun budget défini'}
          </span>
        </div>

        <div
          className="text-[32px] lg:text-[36px] font-semibold tracking-tight tabular-nums leading-tight mt-2"
          style={{ color: summary.isOverBudget ? '#FCA5A5' : '#FFFFFF' }}
        >
          {formatNumber(summary.availableBalance)}{' '}
          <span className="text-lg font-normal text-stone-400">{symbol}</span>
        </div>

        {/* 3 indicateurs clés intégrés */}
        <div className="grid grid-cols-3 gap-2 pt-4 mt-4 border-t border-stone-800">
          <button
            type="button"
            onClick={onOpenBudget}
            className="text-left bg-transparent border-0 p-0 cursor-pointer group"
          >
            <div className="text-[11px] text-stone-400 group-hover:text-stone-300">Budget total</div>
            <div className="text-[13.5px] lg:text-sm font-semibold tabular-nums text-stone-100 mt-0.5">
              {formatNumber(summary.budgetTotal)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="text-left bg-transparent border-0 p-0 cursor-pointer border-l border-stone-800 pl-3 group"
          >
            <div className="text-[11px] text-stone-400 group-hover:text-stone-300">Dépenses</div>
            <div className="text-[13.5px] lg:text-sm font-semibold tabular-nums text-red-300 mt-0.5">
              {formatNumber(summary.totalExpenses)}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('savings')}
            className="text-left bg-transparent border-0 p-0 cursor-pointer border-l border-stone-800 pl-3 group"
          >
            <div className="text-[11px] text-stone-400 group-hover:text-stone-300">Épargne</div>
            <div className="text-[13.5px] lg:text-sm font-semibold tabular-nums text-emerald-300 mt-0.5">
              {formatNumber(summary.currentSavings)}
            </div>
          </button>
        </div>
      </div>

      {/* 2 Actions rapides dans la zone du pouce */}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onOpenExpense} className="btn-primary">
          <Plus size={16} />
          Nouvelle dépense
        </button>
        <button type="button" onClick={() => onOpenSavings('deposit')} className="btn-secondary">
          <PiggyBank size={16} />
          Épargner
        </button>
      </div>

      {/* Barre de suivi du budget */}
      <div className="surface-card p-4 lg:p-5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div>
            <h2 className="text-xs lg:text-sm font-semibold text-stone-900">Suivi du budget</h2>
            <p className="text-[11px] text-stone-500 hidden sm:block">
              Répartition entre dépenses, épargne et solde restant
            </p>
          </div>
          <span className="text-xs font-semibold tabular-nums text-stone-700">
            {formatPercent(summary.usedPct)} utilisé
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-stone-200">
          <div
            style={{
              width: `${Math.min(100, summary.expensesPct)}%`,
              background: '#991B1B',
            }}
            className="h-full transition-all duration-300"
            title="Dépenses"
          />
          <div
            style={{
              width: `${Math.min(Math.max(0, 100 - summary.expensesPct), summary.savingsPct)}%`,
              background: '#166534',
            }}
            className="h-full transition-all duration-300"
            title="Épargne"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-[11.5px] text-stone-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs" style={{ background: '#991B1B' }} />
            Dépenses{' '}
            <strong className="tabular-nums text-stone-900">
              {formatPercent(summary.expensesPct)}
            </strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs" style={{ background: '#166534' }} />
            Épargne{' '}
            <strong className="tabular-nums text-stone-900">
              {formatPercent(summary.savingsPct)}
            </strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-stone-300" />
            Restant{' '}
            <strong className="tabular-nums text-stone-900">
              {formatMoney(summary.availableBalance, settings.currency)}
            </strong>
          </span>
        </div>
      </div>

      {/* Grille inférieure : Activité récente + Répartition par catégorie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
        {/* Activité récente (5 dernières dépenses) */}
        <div className="lg:col-span-7 space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Activité récente
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-stone-800 hover:text-stone-600 bg-transparent border-0 cursor-pointer"
            >
              Tout voir
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="surface-card overflow-hidden">
            {recentExpenses.length === 0 ? (
              <div className="p-7 text-center space-y-2">
                <p className="text-sm font-medium text-stone-800">Aucune dépense enregistrée</p>
                <p className="text-xs text-stone-500">
                  Ajoutez votre première dépense pour suivre votre solde en temps réel.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {recentExpenses.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onSelectExpense(exp)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                        <CategoryIcon category={exp.category} size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-stone-900 truncate">
                          {exp.name}
                        </div>
                        <div className="text-xs text-stone-500 truncate">
                          {exp.category} · {formatShortDateFR(exp.date)}
                        </div>
                      </div>
                    </div>
                    <div
                      className="text-sm font-semibold tabular-nums shrink-0"
                      style={{ color: 'var(--negative)' }}
                    >
                      -{formatNumber(exp.amount)} {symbol}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Répartition des dépenses */}
        <div className="lg:col-span-5 space-y-2">
          <div className="px-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Répartition des dépenses
            </h2>
          </div>

          <div className="surface-card p-4 lg:p-5">
            {summary.categoryBreakdown.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-5">
                La répartition par catégorie apparaîtra dès votre première dépense.
              </p>
            ) : (
              <div className="space-y-3.5">
                {summary.categoryBreakdown.slice(0, 6).map((item) => (
                  <div key={item.category}>
                    <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                      <span className="font-medium text-stone-800 truncate">{item.category}</span>
                      <span className="tabular-nums text-stone-500 shrink-0">
                        <strong className="text-stone-900">
                          {formatMoney(item.amount, settings.currency)}
                        </strong>{' '}
                        · {Math.round(item.percentage)} %
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        style={{ width: `${Math.max(3, item.percentage)}%` }}
                        className="h-full rounded-full bg-stone-800 transition-all duration-300"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
