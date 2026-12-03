import { X } from 'lucide-react';
import { useSystem } from '../context/SystemContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useSystem();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const borderTone =
          toast.tone === 'success'
            ? 'border-emerald-500/40 bg-[#0b1623]/95'
            : toast.tone === 'warning'
              ? 'border-amber-500/40 bg-[#17130b]/95'
              : 'border-sky-500/40 bg-[#0b1322]/95';

        const titleTone =
          toast.tone === 'success'
            ? 'text-emerald-300'
            : toast.tone === 'warning'
              ? 'text-amber-300'
              : 'text-sky-300';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-lg border px-4 py-3 shadow-lg shadow-black/40 backdrop-blur-md transition-all ${borderTone}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={`text-sm font-medium leading-snug ${titleTone}`}>
                  {toast.title}
                </p>
                {toast.detail && (
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {toast.detail}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
