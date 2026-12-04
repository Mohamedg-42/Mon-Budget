import React, { useRef, useState } from 'react';
import {
  Bell,
  ChevronRight,
  Cloud,
  Download,
  HardDrive,
  LogOut,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { useBudget } from '../context/BudgetContext';
import { CURRENCIES, DEFAULT_CATEGORIES } from '../constants/categories';
import { formatMoney } from '../utils/calculations';
import { buildExpensesCSV, downloadFile, parseBackupJSON } from '../utils/export';
import {
  getBrowserNotificationPermission,
  isVapidConfigured,
  registerBackgroundPushToken,
  registerNotificationServiceWorker,
  requestBrowserNotificationPermission,
} from '../services/notifications';
import { budgetRepository } from '../services/repository';
import type { CurrencyCode } from '../types/budget';

interface SettingsViewProps {
  onOpenBudget: () => void;
  onRequestLogout: () => void;
}

export function SettingsView({ onOpenBudget, onRequestLogout }: SettingsViewProps) {
  const {
    storageMode,
    user,
    settings,
    activePeriod,
    periodExpenses,
    updateSettings,
    addCustomCategory,
    removeCustomCategory,
    exportSnapshot,
    importSnapshot,
    pushNotification,
    showToast,
  } = useBudget();

  const [appName, setAppName] = useState(settings.appName);
  const [newCategory, setNewCategory] = useState('');
  const [catError, setCatError] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState(() =>
    getBrowserNotificationPermission()
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleToggleNotifications = async () => {
    if (settings.notificationsEnabled) {
      await updateSettings({ notificationsEnabled: false });
      showToast('Notifications système désactivées');
      return;
    }

    const perm = await requestBrowserNotificationPermission();
    setNotifPermission(perm);

    if (perm === 'granted') {
      await registerNotificationServiceWorker();
      await updateSettings({ notificationsEnabled: true });
      if (user) {
        const pushToken = await registerBackgroundPushToken();
        if (pushToken) {
          await budgetRepository.savePushToken(user.uid, pushToken);
        }
      }
      pushNotification(
        'Notifications activées',
        'Vous recevrez les alertes de budget et de dépenses en temps réel.',
        'success'
      );
      showToast('Notifications en temps réel activées');
    } else if (perm === 'unsupported') {
      showToast('Votre navigateur ne prend pas en charge les notifications système');
    } else {
      showToast('Autorisation refusée dans les réglages du navigateur');
    }
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = appName.trim() || 'MON BUDGET';
    setAppName(cleaned);
    await updateSettings({ appName: cleaned });
    showToast('Nom de l’application enregistré');
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    if (!newCategory.trim()) return;
    try {
      await addCustomCategory(newCategory);
      setNewCategory('');
    } catch (err) {
      setCatError(err instanceof Error ? err.message : "Impossible d'ajouter la catégorie.");
    }
  };

  const handleExportJSON = () => {
    const snapshot = exportSnapshot();
    const dateTag = new Date().toISOString().slice(0, 10);
    downloadFile(
      JSON.stringify(snapshot, null, 2),
      `mon-budget-sauvegarde-${dateTag}.json`,
      'application/json'
    );
    showToast('Sauvegarde JSON téléchargée');
  };

  const handleExportCSV = () => {
    const csv = buildExpensesCSV(periodExpenses, settings.currency);
    downloadFile(
      csv,
      `mon-budget-depenses-${activePeriod.id}.csv`,
      'text/csv;charset=utf-8;'
    );
    showToast('Export CSV téléchargé');
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const snapshot = parseBackupJSON(text);
      await importSnapshot(snapshot);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Fichier JSON invalide');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-lg lg:text-xl font-semibold tracking-tight text-stone-900">
          Paramètres
        </h1>
        <p className="text-xs text-stone-500 mt-0.5">
          Préférences, budget, catégories et sauvegarde de vos données
        </p>
      </div>

      {/* Statut de synchronisation Cloud / Local */}
      <div className="surface-card p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
            style={
              storageMode === 'firebase'
                ? { background: 'var(--positive-soft)', color: 'var(--positive)' }
                : { background: '#F5F5F4', color: '#44403C' }
            }
          >
            {storageMode === 'firebase' ? <Cloud size={17} /> : <HardDrive size={17} />}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-stone-900">
              {storageMode === 'firebase'
                ? 'Synchronisation en ligne Firebase active'
                : 'Stockage local (IndexedDB)'}
            </div>
            <div className="text-xs text-stone-500 truncate">
              {storageMode === 'firebase'
                ? user?.email ?? 'Connecté · Vos données sont sauvegardées dans le cloud'
                : 'Ajoutez vos clés Firebase dans .env pour activer la sauvegarde cloud.'}
            </div>
          </div>
        </div>
        {storageMode === 'firebase' && user && (
          <button
            type="button"
            onClick={onRequestLogout}
            className="btn-secondary shrink-0"
            style={{ height: 34, padding: '0 10px', fontSize: 12 }}
          >
            <LogOut size={14} />
            Déconnexion
          </button>
        )}
      </div>

      {/* Notifications en temps réel */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
          Notifications en temps réel
        </h2>
        <div className="surface-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
              <Bell size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-stone-900">
                Alertes budget &amp; opérations
              </div>
              <div className="text-xs text-stone-500">
                {notifPermission === 'denied'
                  ? 'Bloquées par le navigateur — autorisez-les dans les paramètres du site.'
                  : settings.notificationsEnabled
                  ? isVapidConfigured()
                    ? 'Actives (y compris en arrière-plan via Firebase Push).'
                    : 'Actives en temps réel. Ajoutez VITE_FIREBASE_VAPID_KEY pour les push app fermée.'
                  : 'Recevez des alertes instantanées sur votre téléphone ou navigateur.'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleNotifications()}
            className={settings.notificationsEnabled ? 'btn-primary shrink-0' : 'btn-secondary shrink-0'}
            style={{ height: 34, padding: '0 12px', fontSize: 12 }}
          >
            {settings.notificationsEnabled ? 'Activées' : 'Activer'}
          </button>
        </div>
      </div>

      {/* Général */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
          Général
        </h2>
        <div className="surface-card p-4 space-y-4">
          <form onSubmit={handleSaveGeneral} className="flex flex-col sm:flex-row gap-2.5 sm:items-end">
            <div className="flex-1">
              <label htmlFor="set-app-name" className="block text-xs font-medium text-stone-700 mb-1">
                Nom de l&apos;application
              </label>
              <input
                id="set-app-name"
                type="text"
                maxLength={40}
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="field-input"
              />
            </div>
            <button type="submit" className="btn-primary sm:w-auto w-full">
              Enregistrer
            </button>
          </form>

          <div>
            <label htmlFor="set-currency" className="block text-xs font-medium text-stone-700 mb-1">
              Devise
            </label>
            <select
              id="set-currency"
              value={settings.currency}
              onChange={(e) => {
                void updateSettings({ currency: e.target.value as CurrencyCode });
                showToast('Devise mise à jour');
              }}
              className="field-input"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Budget & période */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
          Budget et période
        </h2>
        <div className="surface-card overflow-hidden divide-y divide-stone-100">
          <button
            type="button"
            onClick={onOpenBudget}
            className="w-full px-4 py-3.5 flex items-center justify-between bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
          >
            <span className="text-sm text-stone-800">Période active</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-stone-900">
              {activePeriod.label}
              <ChevronRight size={15} className="text-stone-400" />
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenBudget}
            className="w-full px-4 py-3.5 flex items-center justify-between bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
          >
            <span className="text-sm text-stone-800">Budget total</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold tabular-nums text-stone-900">
              {formatMoney(activePeriod.budgetTotal, settings.currency)}
              <ChevronRight size={15} className="text-stone-400" />
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenBudget}
            className="w-full px-4 py-3.5 flex items-center justify-between bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
          >
            <span className="text-sm text-stone-800">Objectif d&apos;épargne</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold tabular-nums text-stone-900">
              {formatMoney(activePeriod.savingsGoal, settings.currency)}
              <ChevronRight size={15} className="text-stone-400" />
            </span>
          </button>
        </div>
      </div>

      {/* Catégories personnalisées */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
          Catégories de dépenses
        </h2>
        <div className="surface-card p-4 space-y-3.5">
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_CATEGORIES.map((cat) => (
              <span
                key={cat}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-stone-100 text-stone-700"
              >
                {cat}
              </span>
            ))}
            {settings.customCategories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-stone-900 text-white"
              >
                {cat}
                <button
                  type="button"
                  onClick={() => void removeCustomCategory(cat)}
                  aria-label={`Supprimer ${cat}`}
                  className="bg-transparent border-0 text-stone-300 hover:text-white cursor-pointer p-0 flex items-center"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              maxLength={32}
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="Nouvelle catégorie personnalisée..."
              className="field-input"
              style={{ height: 38, fontSize: 13 }}
            />
            <button
              type="submit"
              className="btn-secondary shrink-0"
              style={{ height: 38, padding: '0 12px', fontSize: 13 }}
            >
              <Plus size={14} />
              Ajouter
            </button>
          </form>

          {catError && (
            <p className="text-xs" style={{ color: 'var(--negative)' }}>
              {catError}
            </p>
          )}
        </div>
      </div>

      {/* Sauvegarde et export */}
      <div className="space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 px-1">
          Sauvegarde et export
        </h2>
        <div className="surface-card overflow-hidden divide-y divide-stone-100">
          <button
            type="button"
            onClick={handleExportCSV}
            className="w-full px-4 py-3.5 flex items-center justify-between bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
          >
            <div>
              <div className="text-sm text-stone-900">Exporter les dépenses (CSV)</div>
              <div className="text-xs text-stone-500">Format tableur compatible Excel</div>
            </div>
            <Download size={16} className="text-stone-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleExportJSON}
            className="w-full px-4 py-3.5 flex items-center justify-between bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
          >
            <div>
              <div className="text-sm text-stone-900">Sauvegarde complète (JSON)</div>
              <div className="text-xs text-stone-500">Toutes vos périodes, dépenses et épargnes</div>
            </div>
            <Download size={16} className="text-stone-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full px-4 py-3.5 flex items-center justify-between bg-transparent hover:bg-stone-50 border-0 cursor-pointer text-left"
          >
            <div>
              <div className="text-sm text-stone-900">Restaurer une sauvegarde (JSON)</div>
              <div className="text-xs text-stone-500">Importer un fichier précédemment exporté</div>
            </div>
            <Upload size={16} className="text-stone-500 shrink-0" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJSON}
            className="hidden"
          />

          {storageMode === 'firebase' && user && (
            <button
              type="button"
              onClick={onRequestLogout}
              className="w-full px-4 py-3.5 flex items-center justify-between bg-transparent hover:bg-red-50/50 border-0 cursor-pointer text-left"
            >
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--negative)' }}>
                  Se déconnecter
                </div>
                <div className="text-xs text-stone-500">
                  Vos données restent sauvegardées en ligne sur votre compte
                </div>
              </div>
              <LogOut size={16} style={{ color: 'var(--negative)' }} className="shrink-0" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
