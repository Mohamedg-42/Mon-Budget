import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { useBudget } from '../context/BudgetContext';
import type { AppNotificationType } from '../types/budget';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
}

function dotColor(type: AppNotificationType): string {
  switch (type) {
    case 'danger':
      return '#991B1B';
    case 'warning':
      return '#B45309';
    case 'success':
      return '#166534';
    default:
      return '#57534E';
  }
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function NotificationsSheet({ open, onClose }: NotificationsSheetProps) {
  const { notifications, markAllNotificationsRead, clearNotifications } = useBudget();

  return (
    <BottomSheet open={open} onClose={onClose} title="Notifications en temps réel">
      {notifications.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
            <Bell size={18} />
          </div>
          <p className="text-sm font-medium text-stone-800">Aucune notification</p>
          <p className="text-xs text-stone-500 max-w-xs mx-auto">
            Vous recevrez ici les alertes de seuil de budget (80 %), de dépassement, d&apos;objectif
            d&apos;épargne atteint et le suivi de vos opérations.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 font-medium text-stone-700 hover:text-stone-900 bg-transparent border-0 cursor-pointer p-0"
            >
              <CheckCheck size={14} />
              Tout marquer comme lu
            </button>
            <button
              type="button"
              onClick={clearNotifications}
              className="inline-flex items-center gap-1 font-medium text-stone-500 hover:text-red-800 bg-transparent border-0 cursor-pointer p-0"
            >
              <Trash2 size={13} />
              Effacer
            </button>
          </div>

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`px-3.5 py-3 flex items-start gap-3 ${
                  n.read ? 'bg-white' : 'bg-stone-50/90'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                  style={{ background: dotColor(n.type) }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-900">{n.title}</span>
                    <span className="text-[11px] text-stone-400 tabular-nums shrink-0">
                      {formatTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">{n.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
