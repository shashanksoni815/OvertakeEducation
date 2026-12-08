import { Award, Flame, Info, X } from 'lucide-react'
import { useFeedbackStore } from '@/store/feedbackStore'

export function BadgeFeedbackToast() {
  const toasts = useFeedbackStore((s) => s.toasts)
  const dismissToast = useFeedbackStore((s) => s.dismissToast)

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2 print:hidden"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="card-surface flex items-start gap-3 rounded-2xl border border-primary/25 bg-surface p-3.5 shadow-xl"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
            {toast.kind === 'badge' ? (
              <Award className="h-4 w-4" />
            ) : toast.kind === 'streak' ? (
              <Flame className="h-4 w-4 text-accent" />
            ) : (
              <Info className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-ink">{toast.title}</p>
            {toast.subtitle && (
              <p className="mt-0.5 text-[11px] leading-snug text-muted">{toast.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-muted hover:bg-surface-alt hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
