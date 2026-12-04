import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ background: 'rgba(28, 25, 23, 0.45)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-[22px] sm:rounded-2xl border border-stone-200 max-h-[90vh] overflow-y-auto px-5 pt-3 pb-7 sm:py-5 shadow-xl">
        {/* Handle mobile */}
        <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3.5 sm:hidden" />

        <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-100">
          <h2 className="text-[15px] font-semibold tracking-tight text-stone-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer bg-transparent border-0"
          >
            <X size={17} strokeWidth={1.8} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
