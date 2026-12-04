import React, { useEffect, useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { useBudget } from '../context/BudgetContext';
import { getCurrencySymbol } from '../constants/categories';
import { formatMoney, getTodayISO } from '../utils/calculations';
import type { SavingsMovementType } from '../types/budget';

interface SavingsSheetProps {
  open: boolean;
  type: SavingsMovementType;
  onClose: () => void;
}

export function SavingsSheet({ open, type, onClose }: SavingsSheetProps) {
  const { settings, summary, addSavingsMovement } = useBudget();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount('');
    setDate(getTodayISO());
    setDescription('');
    setError(null);
  }, [open, type]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Veuillez saisir un montant strictement positif.');
      return;
    }
    if (type === 'withdraw' && parsed > summary.currentSavings) {
      setError(
        `Retrait impossible : votre épargne actuelle est de ${formatMoney(
          summary.currentSavings,
          settings.currency
        )}.`
      );
      return;
    }

    setSaving(true);
    try {
      await addSavingsMovement({
        type,
        amount: Math.round(parsed),
        date,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'opération.");
    } finally {
      setSaving(false);
    }
  };

  const isDeposit = type === 'deposit';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isDeposit ? "Ajouter à l'épargne" : "Retirer de l'épargne"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="py-3.5 px-4 rounded-2xl bg-stone-50 border border-stone-200 text-center">
          <label
            htmlFor="sav-amount"
            className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1"
          >
            {isDeposit ? 'Montant à épargner' : 'Montant à retirer'}
          </label>
          <div className="flex items-baseline justify-center gap-2">
            <input
              id="sav-amount"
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
          {!isDeposit && (
            <div className="text-[11px] text-stone-500 mt-1.5 tabular-nums">
              Épargne disponible : {formatMoney(summary.currentSavings, settings.currency)}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="sav-date" className="block text-xs font-medium text-stone-700 mb-1">
            Date *
          </label>
          <input
            id="sav-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="field-input"
          />
        </div>

        <div>
          <label htmlFor="sav-desc" className="block text-xs font-medium text-stone-700 mb-1">
            Description (facultatif)
          </label>
          <input
            id="sav-desc"
            type="text"
            maxLength={140}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isDeposit ? 'Ex. Épargne début de mois' : 'Ex. Retrait pour imprévu'
            }
            className="field-input"
          />
        </div>

        <p className="text-xs text-stone-500 leading-relaxed">
          {isDeposit
            ? "Ce versement est mis de côté dans votre épargne et n'est pas comptabilisé comme une dépense."
            : 'Ce retrait diminue votre épargne et recrédite automatiquement votre solde disponible.'}
        </p>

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
            {saving ? 'Validation...' : isDeposit ? 'Verser' : 'Retirer'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
