import React from 'react';
import { CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { ToastMessage } from '../../types/domain';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-300" aria-hidden="true" />
          ) : toast.tone === 'warning' ? (
            <ShieldAlert className="h-5 w-5 text-amber-300" aria-hidden="true" />
          ) : (
            <Info className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="glass-panel pointer-events-auto flex items-start gap-3 rounded-xl p-3.5 shadow-lg"
          >
            {icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">{toast.title}</p>
              <p className="mt-0.5 text-xs text-slate-300">{toast.description}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
