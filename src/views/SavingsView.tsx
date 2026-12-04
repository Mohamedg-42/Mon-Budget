import { ArrowDownLeft, ArrowUpRight, Trash2 } from 'lucide-react';
import { useBudget } from '../context/BudgetContext';
import { formatDateFR, formatMoney, formatNumber, formatPercent } from '../utils/calculations';
import { getCurrencySymbol } from '../constants/categories';
import type { SavingsMovement, SavingsMovementType } from '../types/budget';

interface SavingsViewProps {
  onOpenSavings: (type: SavingsMovementType) => void;
  onOpenBudget: () => void;
  onRequestDeleteMovement: (movement: SavingsMovement) => void;
}

export function SavingsView({
  onOpenSavings,
  onOpenBudget,
  onRequestDeleteMovement,
}: SavingsViewProps) {
  const { periodSavings, settings, summary } = useBudget();
  const symbol = getCurrencySymbol(settings.currency);

  const sortedMoves = [...periodSavings].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg lg:text-xl font-semibold tracking-tight text-stone-900">
            Épargne
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Gérez votre réserve séparément de vos dépenses quotidiennes
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenBudget}
          className="text-xs font-semibold text-stone-700 hover:text-stone-900 bg-transparent border-0 cursor-pointer"
        >
          Modifier l&apos;objectif
        </button>
      </div>

      {/* Carte principale Épargne */}
      <div className="surface-card p-5 lg:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-stone-500">Épargne actuelle</span>
          {summary.savingsGoal > 0 && (
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums"
              style={{ background: 'var(--positive-soft)', color: 'var(--positive)' }}
            >
              {formatPercent(summary.savingsGoalPct)}
            </span>
          )}
        </div>

        <div
          className="text-3xl font-semibold tracking-tight tabular-nums mt-1.5"
          style={{ color: 'var(--positive)' }}
        >
          {formatNumber(summary.currentSavings)}{' '}
          <span className="text-base font-normal text-stone-500">{symbol}</span>
        </div>

        {/* Barre objectif */}
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-stone-500">
              Objectif :{' '}
              <strong className="text-stone-900 tabular-nums">
                {formatMoney(summary.savingsGoal, settings.currency)}
              </strong>
            </span>
            <span className="text-stone-500 tabular-nums">
              Reste :{' '}
              <strong className="text-stone-900">
                {formatMoney(summary.remainingToSavingsGoal, settings.currency)}
              </strong>
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-stone-200 overflow-hidden">
            <div
              style={{
                width: `${summary.savingsGoalPct}%`,
                background: 'var(--positive)',
              }}
              className="h-full rounded-full transition-all duration-300"
            />
          </div>
        </div>

        {/* Actions Verser / Retirer */}
        <div className="grid grid-cols-2 gap-2.5 mt-5 pt-4 border-t border-stone-100">
          <button
            type="button"
            onClick={() => onOpenSavings('deposit')}
            className="btn-primary"
          >
            <ArrowDownLeft size={16} />
            Verser
          </button>
          <button
            type="button"
            onClick={() => onOpenSavings('withdraw')}
            className="btn-secondary"
            disabled={summary.currentSavings <= 0}
          >
            <ArrowUpRight size={16} />
            Retirer
          </button>
        </div>
      </div>

      {/* Rappel règle métier */}
      <div className="px-4 py-3 rounded-xl bg-white border border-stone-200 text-xs text-stone-600 leading-relaxed">
        L&apos;épargne n&apos;est jamais comptabilisée comme une dépense. Un versement est mis de
        côté ; un retrait recrédite automatiquement votre solde disponible.
      </div>

      {/* Historique des mouvements */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
          Historique des mouvements ({sortedMoves.length})
        </h2>

        <div className="surface-card overflow-hidden">
          {sortedMoves.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-stone-800">Aucun mouvement d&apos;épargne</p>
              <p className="text-xs text-stone-500">
                Utilisez le bouton « Verser » pour commencer à mettre de l&apos;argent de côté.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {sortedMoves.map((m) => {
                const isDeposit = m.type === 'deposit';
                return (
                  <div
                    key={m.id}
                    className="px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                        style={
                          isDeposit
                            ? { background: 'var(--positive-soft)', color: 'var(--positive)' }
                            : { background: '#F5F5F4', color: '#44403C' }
                        }
                      >
                        {isDeposit ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-stone-900">
                          {isDeposit ? "Versement vers l'épargne" : "Retrait de l'épargne"}
                        </div>
                        <div className="text-xs text-stone-500 truncate">
                          {formatDateFR(m.date)}
                          {m.description ? ` · ${m.description}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="text-sm font-semibold tabular-nums"
                        style={{ color: isDeposit ? 'var(--positive)' : 'var(--ink)' }}
                      >
                        {isDeposit ? '+' : '-'}
                        {formatNumber(m.amount)} {symbol}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteMovement(m)}
                        aria-label="Supprimer ce mouvement"
                        className="p-1.5 rounded-md text-stone-400 hover:text-red-800 hover:bg-red-50 bg-transparent border-0 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
