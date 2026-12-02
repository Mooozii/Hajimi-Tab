import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 pointer-events-none max-w-[92vw]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
              ? AlertCircle
              : Info;
        const iconColor =
          toast.variant === 'success'
            ? 'text-emerald-400'
            : toast.variant === 'error'
              ? 'text-rose-400'
              : 'text-indigo-400';

        return (
          <div
            key={toast.id}
            className="glass-surface pointer-events-auto flex items-center gap-2.5 pl-3.5 pr-2.5 py-2 rounded-full text-xs sm:text-sm animate-scale-in shadow-xl"
          >
            <Icon size={15} className={`${iconColor} shrink-0`} />
            <span className="font-medium truncate max-w-[260px] sm:max-w-[360px]">
              {toast.text}
            </span>

            {toast.undoLabel && toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  onDismiss(toast.id);
                }}
                className="px-2 py-0.5 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium transition-colors shrink-0"
              >
                {toast.undoLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="w-6 h-6 rounded-full flex items-center justify-center opacity-60 hover:opacity-100 shrink-0"
              aria-label="关闭通知"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
