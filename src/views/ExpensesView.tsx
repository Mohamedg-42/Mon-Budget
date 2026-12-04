import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useBudget } from '../context/BudgetContext';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  filterAndSortExpenses,
  formatDateFR,
  formatDateGroupLabel,
  formatMoney,
  formatNumber,
} from '../utils/calculations';
import { buildExpensesCSV, downloadFile } from '../utils/export';
import { getCurrencySymbol } from '../constants/categories';
import type { Expense, ExpenseSortOption } from '../types/budget';

interface ExpensesViewProps {
  onOpenAdd: () => void;
  onSelectExpense: (expense: Expense) => void;
  onEditExpense: (expense: Expense) => void;
  onRequestDelete: (expense: Expense) => void;
}

export function ExpensesView({
  onOpenAdd,
  onSelectExpense,
  onEditExpense,
  onRequestDelete,
}: ExpensesViewProps) {
  const { activePeriod, allCategories, periodExpenses, settings, showToast } = useBudget();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<ExpenseSortOption>('date-desc');

  const symbol = getCurrencySymbol(settings.currency);

  const filtered = useMemo(
    () =>
      filterAndSortExpenses(periodExpenses, {
        search,
        category: selectedCategory,
        sortBy,
      }),
    [periodExpenses, search, selectedCategory, sortBy]
  );

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amount, 0),
    [filtered]
  );

  // Regroupement par date pour l'affichage mobile
  const groupedByDate = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const exp of filtered) {
      const list = map.get(exp.date) ?? [];
      list.push(exp);
      map.set(exp.date, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      showToast('Aucune dépense à exporter');
      return;
    }
    const csv = buildExpensesCSV(filtered, settings.currency);
    downloadFile(csv, `mon-budget-depenses-${activePeriod.id}.csv`, 'text/csv;charset=utf-8;');
    showToast('Export CSV téléchargé');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg lg:text-xl font-semibold tracking-tight text-stone-900">
            Dépenses
          </h1>
          <p className="text-xs text-stone-500 tabular-nums mt-0.5">
            {filtered.length} dépense{filtered.length > 1 ? 's' : ''} · Total :{' '}
            <strong className="text-stone-900">
              {formatMoney(filteredTotal, settings.currency)}
            </strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="btn-secondary"
            style={{ height: 36, padding: '0 12px', fontSize: 12.5 }}
          >
            <Download size={14} />
            <span className="hidden sm:inline">Exporter CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenAdd}
            className="btn-primary"
            style={{ height: 36, padding: '0 13px', fontSize: 13 }}
          >
            <Plus size={15} />
            <span className="hidden sm:inline">Nouvelle dépense</span>
            <span className="sm:hidden">Ajouter</span>
          </button>
        </div>
      </div>

      {/* Recherche + Tri */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 min-w-0 relative">
          <Search size={15} className="absolute left-3 top-3 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom ou description..."
            className="field-input bg-white"
            style={{ height: 38, paddingLeft: 34, fontSize: 13 }}
          />
        </div>
        <select
          aria-label="Trier les dépenses"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as ExpenseSortOption)}
          className="field-input bg-white sm:w-48 shrink-0 text-xs font-medium"
          style={{ height: 38 }}
        >
          <option value="date-desc">Date : récentes</option>
          <option value="date-asc">Date : anciennes</option>
          <option value="amount-desc">Montant : décroissant</option>
          <option value="amount-asc">Montant : croissant</option>
        </select>
      </div>

      {/* Rail de filtres catégories */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap cursor-pointer transition-colors ${
            selectedCategory === 'all'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
          }`}
        >
          Toutes
        </button>
        {allCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap cursor-pointer transition-colors ${
              selectedCategory === cat
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* État vide */}
      {filtered.length === 0 ? (
        <div className="surface-card p-10 text-center space-y-2.5">
          <p className="text-sm font-semibold text-stone-900">
            {periodExpenses.length === 0
              ? 'Aucune dépense sur cette période'
              : 'Aucun résultat pour ces filtres'}
          </p>
          <p className="text-xs text-stone-500 max-w-xs mx-auto">
            {periodExpenses.length === 0
              ? 'Enregistrez une dépense pour suivre où va votre argent.'
              : 'Essayez une autre recherche ou réinitialisez le filtre de catégorie.'}
          </p>
          {periodExpenses.length === 0 && (
            <div className="pt-2">
              <button type="button" onClick={onOpenAdd} className="btn-primary">
                <Plus size={15} />
                Ajouter une dépense
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* VUE MOBILE : Fil groupé par date */}
          <div className="md:hidden space-y-3.5">
            {sortBy.startsWith('date') ? (
              groupedByDate.map(([date, items]) => (
                <div key={date}>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1 mb-1.5">
                    {formatDateGroupLabel(date)}
                  </div>
                  <div className="surface-card overflow-hidden divide-y divide-stone-100">
                    {items.map((exp) => (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => onSelectExpense(exp)}
                        className="w-full px-3.5 py-3 flex items-center justify-between gap-3 bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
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
                              {exp.category}
                              {exp.description ? ` · ${exp.description}` : ''}
                            </div>
                          </div>
                        </div>
                        <div
                          className="text-sm font-semibold tabular-nums shrink-0"
                          style={{ color: 'var(--negative)' }}
                        >
                          -{formatNumber(exp.amount)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="surface-card overflow-hidden divide-y divide-stone-100">
                {filtered.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onSelectExpense(exp)}
                    className="w-full px-3.5 py-3 flex items-center justify-between gap-3 bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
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
                          {exp.category} · {formatDateFR(exp.date)}
                        </div>
                      </div>
                    </div>
                    <div
                      className="text-sm font-semibold tabular-nums shrink-0"
                      style={{ color: 'var(--negative)' }}
                    >
                      -{formatNumber(exp.amount)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* VUE DESKTOP / TABLETTE : Tableau professionnel */}
          <div className="hidden md:block surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Nom</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Catégorie</th>
                    <th className="py-3 px-4 text-right">Montant</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {filtered.map((exp) => (
                    <tr
                      key={exp.id}
                      className="hover:bg-stone-50/80 transition-colors cursor-pointer"
                      onClick={() => onSelectExpense(exp)}
                    >
                      <td className="py-3 px-4 text-xs text-stone-600 tabular-nums whitespace-nowrap">
                        {formatDateFR(exp.date)}
                      </td>
                      <td className="py-3 px-4 font-medium text-stone-900 whitespace-nowrap">
                        {exp.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-500 max-w-[260px] truncate">
                        {exp.description || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-stone-100 text-stone-700">
                          {exp.category}
                        </span>
                      </td>
                      <td
                        className="py-3 px-4 text-right font-semibold tabular-nums whitespace-nowrap"
                        style={{ color: 'var(--negative)' }}
                      >
                        -{formatNumber(exp.amount)} {symbol}
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditExpense(exp)}
                            aria-label="Modifier"
                            className="p-1.5 rounded-md text-stone-500 hover:text-stone-900 hover:bg-stone-100 bg-transparent border-0 cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDelete(exp)}
                            aria-label="Supprimer"
                            className="p-1.5 rounded-md text-stone-500 hover:text-red-800 hover:bg-red-50 bg-transparent border-0 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
