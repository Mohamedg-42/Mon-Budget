import { BottomSheet } from './BottomSheet';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Supprimer',
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <BottomSheet open={open} onClose={onCancel} title={title}>
      <p className="text-sm text-stone-600 leading-relaxed mb-5">{description}</p>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onCancel} className="btn-secondary" disabled={loading}>
          Annuler
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="h-[42px] px-4 rounded-[11px] font-semibold text-[13.5px] text-white cursor-pointer border-0 transition-opacity disabled:opacity-60"
          style={{ background: '#991B1B' }}
        >
          {loading ? 'Traitement...' : confirmLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
