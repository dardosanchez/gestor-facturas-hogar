import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';
import { cn } from '../lib/utils';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-md w-[calc(100%-2.5rem)]"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'flex items-start gap-3 rounded-xl border-2 px-4 py-3.5 shadow-lg text-base font-medium',
            toast.tipo === 'success' && 'bg-emerald-50 border-emerald-400 text-emerald-950',
            toast.tipo === 'error' && 'bg-red-50 border-red-400 text-red-950',
            toast.tipo === 'info' && 'bg-blue-50 border-blue-400 text-blue-950'
          )}
        >
          {toast.tipo === 'success' && <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 mt-0.5" />}
          {toast.tipo === 'error' && <AlertTriangle className="h-6 w-6 shrink-0 text-red-600 mt-0.5" />}
          {toast.tipo === 'info' && <Info className="h-6 w-6 shrink-0 text-blue-600 mt-0.5" />}
          <span className="flex-1">{toast.texto}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded-lg p-1 hover:bg-black/10"
            aria-label="Cerrar aviso"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      ))}
    </div>
  );
}
