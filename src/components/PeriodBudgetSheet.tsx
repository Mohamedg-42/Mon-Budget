import React, { useEffect, useState } from 'react';
import { Plus, Check } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { useBudget } from '../context/BudgetContext';
import { getCurrencySymbol } from '../constants/categories';
import { createMonthlyPeriod, formatMoney, getTodayISO } from '../utils/calculations';
import type { BudgetPeriod, PeriodMode } from '../types/budget';

interface PeriodBudgetSheetProps {
  open: boolean;
  onClose: () => void;
}

export function PeriodBudgetSheet({ open, onClose }: PeriodBudgetSheetProps) {
  const { activePeriod, periods, settings, savePeriod, selectPeriod, showToast } = useBudget();

  const [tab, setTab] = useState<'edit' | 'periods'>('edit');
  const [budgetTotal, setBudgetTotal] = useState('');
  const [savingsGoal, setSavingsGoal] = useState('');
  const [mode, setMode] = useState<PeriodMode>('monthly');
  const [label, setLabel] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Création nouvelle période
  const [creatingNew, setCreatingNew] = useState(false);
  const [newMode, setNewMode] = useState<PeriodMode>('monthly');
  const [newMonth, setNewMonth] = useState(() => getTodayISO().slice(0, 7)); // YYYY-MM
  const [newLabel, setNewLabel] = useState('');
  const [newStart, setNewStart] = useState(getTodayISO());
  const [newEnd, setNewEnd] = useState(getTodayISO());
  const [newBudget, setNewBudget] = useState('');
  const [newGoal, setNewGoal] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab('edit');
    setCreatingNew(false);
    setError(null);
    setBudgetTotal(activePeriod.budgetTotal > 0 ? String(activePeriod.budgetTotal) : '');
    setSavingsGoal(activePeriod.savingsGoal > 0 ? String(activePeriod.savingsGoal) : '');
    setMode(activePeriod.mode);
    setLabel(activePeriod.label);
    setStartDate(activePeriod.startDate);
    setEndDate(activePeriod.endDate);
  }, [activePeriod, open]);

  const handleSaveCurrent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const b = Number(budgetTotal || 0);
    const g = Number(savingsGoal || 0);
    if (!Number.isFinite(b) || b < 0) {
      setError('Le budget total doit être un nombre positif ou nul.');
      return;
    }
    if (!Number.isFinite(g) || g < 0) {
      setError("L'objectif d'épargne doit être un nombre positif ou nul.");
      return;
    }
    if (mode === 'custom' && (!startDate || !endDate || endDate < startDate)) {
      setError('Veuillez vérifier les dates de début et de fin.');
      return;
    }

    setSaving(true);
    try {
      await savePeriod({
        ...activePeriod,
        label: label.trim() || activePeriod.label,
        mode,
        startDate,
        endDate,
        budgetTotal: Math.round(b),
        savingsGoal: Math.round(g),
      });
      showToast('Budget de la période enregistré');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const b = Math.max(0, Math.round(Number(newBudget || 0)));
    const g = Math.max(0, Math.round(Number(newGoal || 0)));

    let period: BudgetPeriod;
    if (newMode === 'monthly') {
      const [yStr, mStr] = newMonth.split('-');
      const base = createMonthlyPeriod(Number(yStr), Number(mStr) - 1);
      period = { ...base, budgetTotal: b, savingsGoal: g };
    } else {
      if (!newLabel.trim()) {
        setError('Veuillez donner un nom à votre période personnalisée.');
        return;
      }
      if (!newStart || !newEnd || newEnd < newStart) {
        setError('La date de fin doit être postérieure à la date de début.');
        return;
      }
      const nowISO = new Date().toISOString();
      period = {
        id: `custom_${Date.now()}`,
        label: newLabel.trim(),
        mode: 'custom',
        startDate: newStart,
        endDate: newEnd,
        budgetTotal: b,
        savingsGoal: g,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
    }

    setSaving(true);
    try {
      await savePeriod(period);
      await selectPeriod(period.id);
      showToast(`Période « ${period.label} » activée`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setSaving(false);
    }
  };

  const symbol = getCurrencySymbol(settings.currency);

  return (
    <BottomSheet open={open} onClose={onClose} title="Budget et périodes">
      {/* Onglets internes */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 mb-4">
        <button
          type="button"
          onClick={() => {
            setTab('edit');
            setError(null);
          }}
          className={`h-8 rounded-lg text-xs font-semibold border-0 cursor-pointer transition-colors ${
            tab === 'edit' ? 'bg-white text-stone-900 shadow-xs' : 'bg-transparent text-stone-500'
          }`}
        >
          Budget actuel
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('periods');
            setError(null);
          }}
          className={`h-8 rounded-lg text-xs font-semibold border-0 cursor-pointer transition-colors ${
            tab === 'periods' ? 'bg-white text-stone-900 shadow-xs' : 'bg-transparent text-stone-500'
          }`}
        >
          Changer de période ({periods.length})
        </button>
      </div>

      {tab === 'edit' ? (
        <form onSubmit={handleSaveCurrent} className="space-y-4">
          <div className="text-xs text-stone-500">
            Période active : <strong className="text-stone-900">{activePeriod.label}</strong>
          </div>

          <div>
            <label htmlFor="pb-total" className="block text-xs font-medium text-stone-700 mb-1">
              Budget total ({symbol}) *
            </label>
            <input
              id="pb-total"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              required
              value={budgetTotal}
              onChange={(e) => setBudgetTotal(e.target.value)}
              placeholder="Ex. 200000"
              className="field-input tabular-nums font-semibold"
            />
          </div>

          <div>
            <label htmlFor="pb-goal" className="block text-xs font-medium text-stone-700 mb-1">
              Objectif d&apos;épargne ({symbol})
            </label>
            <input
              id="pb-goal"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              value={savingsGoal}
              onChange={(e) => setSavingsGoal(e.target.value)}
              placeholder="Ex. 50000"
              className="field-input tabular-nums font-semibold"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-stone-700 mb-1.5">Type de période</span>
            <div className="grid grid-cols-2 gap-2">
              {(['monthly', 'custom'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`h-9 rounded-lg text-xs font-medium border cursor-pointer ${
                    mode === m
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-700 border-stone-200'
                  }`}
                >
                  {m === 'monthly' ? 'Mensuelle' : 'Personnalisée'}
                </button>
              ))}
            </div>
          </div>

          {mode === 'custom' && (
            <div className="space-y-3 pt-1">
              <div>
                <label htmlFor="pb-label" className="block text-xs font-medium text-stone-700 mb-1">
                  Nom de la période
                </label>
                <input
                  id="pb-label"
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="field-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="pb-start" className="block text-xs font-medium text-stone-700 mb-1">
                    Début
                  </label>
                  <input
                    id="pb-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="field-input text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="pb-end" className="block text-xs font-medium text-stone-700 mb-1">
                    Fin
                  </label>
                  <input
                    id="pb-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="field-input text-xs"
                  />
                </div>
              </div>
            </div>
          )}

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

          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? 'Enregistrement...' : 'Enregistrer le budget'}
          </button>
        </form>
      ) : !creatingNew ? (
        <div className="space-y-3">
          <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
            {[...periods]
              .sort((a, b) => b.startDate.localeCompare(a.startDate))
              .map((p) => {
                const isActive = p.id === activePeriod.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={async () => {
                      await selectPeriod(p.id);
                      showToast(`Période « ${p.label} » sélectionnée`);
                      onClose();
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between bg-white hover:bg-stone-50 border-0 cursor-pointer text-left"
                  >
                    <div>
                      <div className="text-sm font-medium text-stone-900">{p.label}</div>
                      <div className="text-xs text-stone-500 tabular-nums">
                        Budget : {formatMoney(p.budgetTotal, settings.currency)}
                      </div>
                    </div>
                    {isActive && <Check size={16} className="text-stone-900" />}
                  </button>
                );
              })}
          </div>

          <button
            type="button"
            onClick={() => setCreatingNew(true)}
            className="btn-secondary w-full"
          >
            <Plus size={15} />
            Créer une nouvelle période
          </button>
        </div>
      ) : (
        <form onSubmit={handleCreatePeriod} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            {(['monthly', 'custom'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setNewMode(m)}
                className={`h-9 rounded-lg text-xs font-medium border cursor-pointer ${
                  newMode === m
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-700 border-stone-200'
                }`}
              >
                {m === 'monthly' ? 'Mois' : 'Personnalisée'}
              </button>
            ))}
          </div>

          {newMode === 'monthly' ? (
            <div>
              <label htmlFor="np-month" className="block text-xs font-medium text-stone-700 mb-1">
                Mois concerné
              </label>
              <input
                id="np-month"
                type="month"
                required
                value={newMonth}
                onChange={(e) => setNewMonth(e.target.value)}
                className="field-input"
              />
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="np-label" className="block text-xs font-medium text-stone-700 mb-1">
                  Nom de la période *
                </label>
                <input
                  id="np-label"
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Ex. Quinzaine 1, Semestre..."
                  className="field-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="np-start" className="block text-xs font-medium text-stone-700 mb-1">
                    Début
                  </label>
                  <input
                    id="np-start"
                    type="date"
                    required
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="field-input text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="np-end" className="block text-xs font-medium text-stone-700 mb-1">
                    Fin
                  </label>
                  <input
                    id="np-end"
                    type="date"
                    required
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="field-input text-xs"
                  />
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="np-budget" className="block text-xs font-medium text-stone-700 mb-1">
                Budget ({symbol})
              </label>
              <input
                id="np-budget"
                type="number"
                inputMode="numeric"
                min="0"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                placeholder="0"
                className="field-input tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="np-goal" className="block text-xs font-medium text-stone-700 mb-1">
                Objectif épargne
              </label>
              <input
                id="np-goal"
                type="number"
                inputMode="numeric"
                min="0"
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                placeholder="0"
                className="field-input tabular-nums"
              />
            </div>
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

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setCreatingNew(false)}
              className="btn-secondary"
              disabled={saving}
            >
              Retour
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Création...' : 'Créer et activer'}
            </button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}
