import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { ToastMessage, useToastStore } from '@/stores/toastStore';

const toastAccent: Record<ToastMessage['type'], string> = {
  success: '#16a34a',
  info: '#2563eb',
  warning: '#d97706',
  error: '#dc2626',
};

function ToastIcon({ type }: { type: ToastMessage['type'] }) {
  if (type === 'success') return <CheckCircle2 size={18} />;
  if (type === 'warning' || type === 'error') return <AlertCircle size={18} />;
  return <Info size={18} />;
}

export function ToastViewport() {
  const { theme } = useTheme();
  const { toasts, dismissToast } = useToastStore();

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) =>
      window.setTimeout(() => dismissToast(toast.id), 3600)
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [dismissToast, toasts]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-5 top-20 z-[120] flex w-[360px] max-w-[calc(100vw-40px)] flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start gap-3 rounded-xl p-4 shadow-2xl"
          style={{
            background: theme.colors.background.secondary,
            border: `1px solid ${theme.colors.border.default}`,
            color: theme.colors.foreground.primary,
          }}
        >
          <div className="mt-0.5 flex-shrink-0" style={{ color: toastAccent[toast.type] }}>
            <ToastIcon type={toast.type} />
          </div>
          <div className="min-w-0 flex-1 text-sm leading-6">
            {toast.message}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="rounded-md p-1"
            style={{ color: theme.colors.foreground.tertiary }}
            aria-label="关闭提示"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
