import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { dismissToast, type ToastItem } from '../../features/ui/uiSlice'

function ToastRow({ toast }: Readonly<{ toast: ToastItem }>) {
  const dispatch = useAppDispatch()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(dismissToast(toast.id))
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [dispatch, toast.id])

  const styleMap = {
    success:
      'border-emerald-200 bg-white text-emerald-900 dark:border-emerald-900/70 dark:bg-slate-900 dark:text-emerald-200',
    error:
      'border-rose-200 bg-white text-rose-900 dark:border-rose-900/70 dark:bg-slate-900 dark:text-rose-200',
    info:
      'border-amber-200 bg-white text-slate-900 dark:border-amber-300/30 dark:bg-slate-900 dark:text-amber-100',
  } as const

  const Icon =
    toast.variant === 'success'
      ? CheckCircle2
      : toast.variant === 'error'
        ? AlertCircle
        : Info

  const iconColor =
    toast.variant === 'success'
      ? 'text-emerald-600 dark:text-emerald-400'
      : toast.variant === 'error'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-amber-600 dark:text-amber-300'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: 0.18 }}
      role={toast.variant === 'error' ? 'alert' : 'status'}
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-4 shadow-xl shadow-slate-950/10 backdrop-blur ${styleMap[toast.variant]}`}
    >
      <Icon size={18} className={`mt-0.5 shrink-0 ${iconColor}`} />
      <div className="min-w-0 flex-1">
        {toast.title && <p className="text-xs font-semibold">{toast.title}</p>}
        <p className="text-xs leading-relaxed opacity-90">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={() => dispatch(dismissToast(toast.id))}
        aria-label="Dismiss notification"
        className="rounded-lg p-1 opacity-60 transition hover:bg-slate-100 hover:opacity-100 dark:hover:bg-slate-800"
      >
        <X size={14} />
      </button>
    </motion.div>
  )
}

export function ToastContainer() {
  const toasts = useAppSelector((state) => state.ui.toasts)

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 sm:bottom-6 sm:right-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastRow key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  )
}
