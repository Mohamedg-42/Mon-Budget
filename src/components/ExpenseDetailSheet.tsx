import { Pencil, Trash2 } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { CategoryIcon } from './CategoryIcon';
import { useBudget } from '../context/BudgetContext';
import { formatDateFR, formatMoney } from '../utils/calculations';
import type { Expense } from '../types/budget';

interface ExpenseDetailSheetProps {
  expense: Expense | null;
  onClose: () => void;
  onEdit: (expense: Expense) => void;
  onRequestDelete: (expense: Expense) => void;
}

export function ExpenseDetailSheet({
  expense,
  onClose,
  onEdit,
  onRequestDelete,
}: ExpenseDetailSheetProps) {
  const { settings } = useBudget();

  if (!expense) return null;

  return (
    <BottomSheet open={Boolean(expense)} onClose={onClose} title="Détails de la dépense">
      <div className="space-y-4">
        <div className="text-center pb-4 border-b border-stone-100">
          <div className="w-11 h-11 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center mx-auto mb-2.5">
            <CategoryIcon category={expense.category} size={20} />
          </div>
          <div className="text-base font-semibold text-stone-900">{expense.name}</div>
          <div
            className="text-2xl font-semibold tabular-nums mt-1"
            style={{ color: 'var(--negative)' }}
          >
            -{formatMoney(expense.amount, settings.currency)}
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-stone-500">Catégorie</span>
            <span className="font-medium text-stone-900">{expense.category}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-stone-500">Date</span>
            <span className="font-medium text-stone-900 tabular-nums">
              {formatDateFR(expense.date)}
            </span>
          </div>
          <div className="pt-1">
            <div className="text-xs text-stone-500 mb-1.5">Description</div>
            <div className="p-3 rounded-xl bg-stone-50 border border-stone-100 text-sm text-stone-800">
              {expense.description || 'Aucune description renseignée.'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(expense);
            }}
            className="btn-secondary"
          >
            <Pencil size={15} />
            Modifier
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestDelete(expense);
            }}
            className="btn-danger-outline"
            style={{ height: 42 }}
          >
            <Trash2 size={15} />
            Supprimer
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
