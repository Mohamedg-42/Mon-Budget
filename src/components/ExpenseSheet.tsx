import React, { useEffect, useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { useBudget } from '../context/BudgetContext';
import { getCurrencySymbol } from '../constants/categories';
import { getTodayISO } from '../utils/calculations';
import type { Expense } from '../types/budget';

interface ExpenseSheetProps {
  open: boolean;
  onClose: () => void;
  editingExpense?: Expense | null;
}

export function ExpenseSheet({ open, onClose, editingExpense }: ExpenseSheetProps) {
  const { allCategories, settings, addExpense, updateExpense } = useBudget();

  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(allCategories[0] ?? 'Alimentation');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingExpense) {
      setAmount(String(editingExpense.amount));
      setName(editingExpense.name);
      setDescription(editingExpense.description);
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
    } else {
      setAmount('');
      setName('');
      setDescription('');
      setCategory(allCategories[0] ?? 'Alimentation');
      setDate(getTodayISO());
    }
  }, [allCategories, editingExpense, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Veuillez saisir un montant strictement positif.');
      return;
    }
    if (!name.trim()) {
      setError('Veuillez indiquer le nom de la dépense.');
      return;
    }
    if (!date) {
      setError('Veuillez choisir une date.');
      return;
    }

    setSaving(true);
    try {
      if (editingExpense) {
        await updateExpense({
          ...editingExpense,
          amount: Math.round(parsedAmount),
          name: name.trim(),
          description: description.trim(),
          category,
          date,
        });
      } else {
        await addExpense({
          amount: Math.round(parsedAmount),
          name: name.trim(),
          description: description.trim(),
          category,
          date,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingExpense ? 'Modifier la dépense' : 'Nouvelle dépense'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Montant grand format style mobile fintech */}
        <div className="py-3.5 px-4 rounded-2xl bg-stone-50 border border-stone-200 text-center">
          <label
            htmlFor="exp-amount"
            className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1"
          >
            Montant dépensé
          </label>
          <div className="flex items-baseline justify-center gap-2">
            <input
              id="exp-amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-44 text-center text-3xl font-semibold tabular-nums bg-transparent border-0 outline-none text-stone-900 placeholder:text-stone-300"
            />
            <span className="text-sm font-semibold text-stone-500">
              {getCurrencySymbol(settings.currency)}
            </span>
          </div>
        </div>

        {/* Nom */}
        <div>
          <label htmlFor="exp-name" className="block text-xs font-medium text-stone-700 mb-1">
            Nom de la dépense *
          </label>
          <input
            id="exp-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Courses au marché, Transport..."
            className="field-input"
          />
        </div>

        {/* Catégorie (puces tactiles 1-tap) */}
        <div>
          <span className="block text-xs font-medium text-stone-700 mb-1.5">Catégorie *</span>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {allCategories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date */}
        <div>
          <label htmlFor="exp-date" className="block text-xs font-medium text-stone-700 mb-1">
            Date *
          </label>
          <input
            id="exp-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="field-input"
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="exp-desc" className="block text-xs font-medium text-stone-700 mb-1">
            Description (à quoi l&apos;argent a servi)
          </label>
          <textarea
            id="exp-desc"
            rows={2}
            maxLength={240}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Précisez l'utilisation de cette dépense..."
            className="field-input py-2.5"
            style={{ height: 'auto' }}
          />
        </div>

        {error && (
          <div
            className="p-2.5 rounded-lg text-xs border"
            style={{
              background: 'var(--negative-soft)',
              borderColor: 'var(--negative-border)',
              color: 'var(--negative)',
            }}
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Enregistrement...' : editingExpense ? 'Mettre à jour' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
