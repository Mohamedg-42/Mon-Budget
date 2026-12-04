import { useEffect, useState } from 'react';
import {
  Bell,
  Cloud,
  HardDrive,
  LayoutGrid,
  PiggyBank,
  ReceiptText,
  Settings,
  Wallet,
} from 'lucide-react';
import { BudgetProvider, useBudget } from './context/BudgetContext';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './views/DashboardView';
import { ExpensesView } from './views/ExpensesView';
import { SavingsView } from './views/SavingsView';
import { SettingsView } from './views/SettingsView';
import { ExpenseSheet } from './components/ExpenseSheet';
import { ExpenseDetailSheet } from './components/ExpenseDetailSheet';
import { SavingsSheet } from './components/SavingsSheet';
import { PeriodBudgetSheet } from './components/PeriodBudgetSheet';
import { NotificationsSheet } from './components/NotificationsSheet';
import { ConfirmDialog } from './components/ConfirmDialog';
import { formatMoney } from './utils/calculations';
import type { Expense, SavingsMovement, SavingsMovementType } from './types/budget';

type NavTab = 'dashboard' | 'expenses' | 'savings' | 'settings';

function AppShell() {
  const {
    storageMode,
    user,
    authLoading,
    dataLoading,
    syncError,
    settings,
    activePeriod,
    summary,
    toast,
    unreadNotificationsCount,
    logout,
    deleteExpense,
    deleteSavingsMovement,
  } = useBudget();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [detailExpense, setDetailExpense] = useState<Expense | null>(null);
  const [savingsSheet, setSavingsSheet] = useState<{ open: boolean; type: SavingsMovementType }>({
    open: false,
    type: 'deposit',
  });
  const [budgetSheetOpen, setBudgetSheetOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Confirmations
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [deletingMovement, setDeletingMovement] = useState<SavingsMovement | null>(null);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    document.title = `${settings.appName} — Gestion des dépenses`;
  }, [settings.appName]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs text-stone-500">
        Chargement de votre espace...
      </div>
    );
  }

  if (storageMode === 'firebase' && !user) {
    return <AuthScreen />;
  }

  const navItems: { id: NavTab; label: string; mobileLabel: string; icon: typeof LayoutGrid }[] = [
    { id: 'dashboard', label: 'Tableau de bord', mobileLabel: 'Accueil', icon: LayoutGrid },
    { id: 'expenses', label: 'Dépenses', mobileLabel: 'Dépenses', icon: ReceiptText },
    { id: 'savings', label: 'Épargne', mobileLabel: 'Épargne', icon: PiggyBank },
    { id: 'settings', label: 'Paramètres', mobileLabel: 'Réglages', icon: Settings },
  ];

  const handleConfirmDeleteExpense = async () => {
    if (!deletingExpense) return;
    setActionBusy(true);
    try {
      await deleteExpense(deletingExpense.id);
      setDeletingExpense(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmDeleteMovement = async () => {
    if (!deletingMovement) return;
    setActionBusy(true);
    try {
      await deleteSavingsMovement(deletingMovement.id);
      setDeletingMovement(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmLogout = async () => {
    setActionBusy(true);
    try {
      await logout();
      setConfirmLogoutOpen(false);
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ background: 'var(--bg-page)' }}>
      {/* SIDEBAR FIXE ORDINATEUR */}
      <aside className="hidden lg:flex lg:flex-col lg:justify-between lg:w-[244px] lg:shrink-0 bg-white border-r border-stone-200 p-4 sticky top-0 h-screen">
        <div>
          {/* Marque + Cloche notifications */}
          <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-5 border-b border-stone-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-stone-900 text-white flex items-center justify-center shrink-0">
                <Wallet size={15} strokeWidth={1.9} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold tracking-tight text-stone-900 truncate">
                  {settings.appName}
                </div>
                <div className="text-[11px] text-stone-500">Gestion personnelle</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="Notifications"
              className="relative w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-100 bg-transparent border-0 cursor-pointer shrink-0"
            >
              <Bell size={16} strokeWidth={1.8} />
              {unreadNotificationsCount > 0 && (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                  style={{ background: '#991B1B' }}
                />
              )}
            </button>
          </div>

          {/* Navigation */}
          <nav className="mt-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13.5px] border-0 cursor-pointer transition-colors text-left ${
                    active
                      ? 'bg-stone-100 text-stone-900 font-semibold'
                      : 'bg-transparent text-stone-600 hover:bg-stone-50 hover:text-stone-900 font-medium'
                  }`}
                >
                  <Icon size={17} strokeWidth={active ? 2 : 1.75} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Pied de sidebar : solde + statut sync */}
        <div className="space-y-3 pt-4 border-t border-stone-100">
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
            <div className="text-[11px] text-stone-500">Solde · {activePeriod.label}</div>
            <div
              className="text-sm font-semibold tabular-nums mt-0.5"
              style={{ color: summary.isOverBudget ? 'var(--negative)' : 'var(--positive)' }}
            >
              {formatMoney(summary.availableBalance, settings.currency)}
            </div>
          </div>
          <div className="flex items-center gap-2 px-2 text-[11px] text-stone-500">
            {storageMode === 'firebase' ? (
              <>
                <Cloud size={13} style={{ color: 'var(--positive)' }} />
                <span className="truncate">Synchro cloud active</span>
              </>
            ) : (
              <>
                <HardDrive size={13} />
                <span className="truncate">Stockage local IndexedDB</span>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* EN-TÊTE MOBILE */}
      <header className="lg:hidden sticky top-0 z-30 px-4 py-3 flex items-center justify-between bg-[#F5F5F4]/95 backdrop-blur-xs border-b border-stone-200/70">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-stone-900 text-white flex items-center justify-center shrink-0">
            <Wallet size={14} strokeWidth={1.9} />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-stone-900 truncate">
            {settings.appName}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-stone-500">
          {storageMode === 'firebase' ? (
            <Cloud size={14} style={{ color: 'var(--positive)' }} />
          ) : (
            <HardDrive size={14} />
          )}
          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            aria-label="Notifications"
            className="relative w-8 h-8 rounded-lg flex items-center justify-center text-stone-700 hover:bg-stone-200/60 bg-transparent border-0 cursor-pointer"
          >
            <Bell size={17} strokeWidth={1.85} />
            {unreadNotificationsCount > 0 && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                style={{ background: '#991B1B' }}
              />
            )}
          </button>
        </div>
      </header>

      {/* CONTENU PRINCIPAL */}
      <main className="flex-1 min-w-0 px-4 py-4 pb-24 lg:px-8 lg:py-7 lg:pb-10">
        <div className="max-w-4xl mx-auto">
          {syncError && (
            <div
              className="mb-4 px-3.5 py-2.5 rounded-xl text-xs border"
              style={{
                background: 'var(--negative-soft)',
                borderColor: 'var(--negative-border)',
                color: 'var(--negative)',
              }}
            >
              {syncError}
            </div>
          )}

          {dataLoading ? (
            <div className="py-20 text-center text-xs text-stone-500">
              Chargement de vos données...
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  onOpenExpense={() => {
                    setEditingExpense(null);
                    setExpenseSheetOpen(true);
                  }}
                  onOpenSavings={(type) => setSavingsSheet({ open: true, type })}
                  onOpenBudget={() => setBudgetSheetOpen(true)}
                  onSelectExpense={(exp) => setDetailExpense(exp)}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'expenses' && (
                <ExpensesView
                  onOpenAdd={() => {
                    setEditingExpense(null);
                    setExpenseSheetOpen(true);
                  }}
                  onSelectExpense={(exp) => setDetailExpense(exp)}
                  onEditExpense={(exp) => {
                    setEditingExpense(exp);
                    setExpenseSheetOpen(true);
                  }}
                  onRequestDelete={(exp) => setDeletingExpense(exp)}
                />
              )}

              {activeTab === 'savings' && (
                <SavingsView
                  onOpenSavings={(type) => setSavingsSheet({ open: true, type })}
                  onOpenBudget={() => setBudgetSheetOpen(true)}
                  onRequestDeleteMovement={(m) => setDeletingMovement(m)}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  onOpenBudget={() => setBudgetSheetOpen(true)}
                  onRequestLogout={() => setConfirmLogoutOpen(true)}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* BARRE DE NAVIGATION BASSE MOBILE */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-stone-200 px-2 pt-1.5 safe-pb grid grid-cols-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 bg-transparent border-0 cursor-pointer transition-colors ${
                active ? 'text-stone-900 font-semibold' : 'text-stone-400 font-medium'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.1 : 1.75} />
              <span className="text-[10.5px]">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* BOTTOM SHEETS & DIALOGUES */}
      <ExpenseSheet
        open={expenseSheetOpen}
        editingExpense={editingExpense}
        onClose={() => {
          setExpenseSheetOpen(false);
          setEditingExpense(null);
        }}
      />

      <ExpenseDetailSheet
        expense={detailExpense}
        onClose={() => setDetailExpense(null)}
        onEdit={(exp) => {
          setEditingExpense(exp);
          setExpenseSheetOpen(true);
        }}
        onRequestDelete={(exp) => setDeletingExpense(exp)}
      />

      <SavingsSheet
        open={savingsSheet.open}
        type={savingsSheet.type}
        onClose={() => setSavingsSheet((prev) => ({ ...prev, open: false }))}
      />

      <PeriodBudgetSheet
        open={budgetSheetOpen}
        onClose={() => setBudgetSheetOpen(false)}
      />

      <NotificationsSheet
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Se déconnecter ?"
        description="Vos données restent sauvegardées en ligne sur votre compte Firebase. Vous pourrez vous reconnecter à tout moment depuis n'importe quel appareil."
        confirmLabel="Se déconnecter"
        onConfirm={handleConfirmLogout}
        onCancel={() => setConfirmLogoutOpen(false)}
        loading={actionBusy}
      />

      <ConfirmDialog
        open={Boolean(deletingExpense)}
        title="Supprimer cette dépense ?"
        description={
          deletingExpense
            ? `La dépense « ${deletingExpense.name} » (${formatMoney(
                deletingExpense.amount,
                settings.currency
              )}) sera définitivement supprimée et votre solde disponible sera actualisé.`
            : ''
        }
        onConfirm={handleConfirmDeleteExpense}
        onCancel={() => setDeletingExpense(null)}
        loading={actionBusy}
      />

      <ConfirmDialog
        open={Boolean(deletingMovement)}
        title="Supprimer ce mouvement d'épargne ?"
        description="Cette opération mettra immédiatement à jour votre épargne actuelle et votre solde disponible."
        onConfirm={handleConfirmDeleteMovement}
        onCancel={() => setDeletingMovement(null)}
        loading={actionBusy}
      />

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-medium shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BudgetProvider>
      <AppShell />
    </BudgetProvider>
  );
}
