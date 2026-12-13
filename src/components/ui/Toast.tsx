import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  kind: ToastKind;
  message: string;
}

interface Props {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastViewport({ toasts, onDismiss }: Props) {
  return (
    <div
      className="fixed top-4 right-4 z-[100] flex flex-col gap-2 no-print"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg',
            'min-w-[260px] max-w-sm animate-fade-in',
            t.kind === 'success' && 'bg-card border-primary/40 text-text-main',
            t.kind === 'error' && 'bg-card border-red-500/40 text-text-main',
            t.kind === 'info' && 'bg-card border-border text-text-main'
          )}
          role="status"
        >
          {t.kind === 'success' && (
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
          )}
          {t.kind === 'error' && (
            <XCircle className="w-5 h-5 text-red-500 shrink-0" />
          )}
          {t.kind === 'info' && (
            <Info className="w-5 h-5 text-text-sub shrink-0" />
          )}
          <span className="flex-1">{t.message}</span>
          <button
            onClick={() => onDismiss(t.id)}
            className="text-text-sub hover:text-text-main transition"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}