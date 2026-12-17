import { motion } from 'framer-motion'

export type FinanceLoaderVariant = 'fullscreen' | 'section' | 'inline'

interface FinanceLoaderProps {
  readonly variant?: FinanceLoaderVariant
  readonly title?: string
  readonly subtitle?: string
  readonly className?: string
}

function LedgerEmblem({ size }: Readonly<{ size: 'sm' | 'md' | 'lg' }>) {
  const dimensions =
    size === 'sm' ? 'size-4' : size === 'md' ? 'size-10' : 'size-14'

  return (
    <div
      className={`relative grid shrink-0 place-items-center rounded-2xl bg-slate-900 text-amber-300 shadow-lg shadow-slate-900/15 dark:bg-slate-800 dark:ring-1 dark:ring-amber-300/20 ${size === 'sm' ? 'rounded-md bg-transparent shadow-none dark:bg-transparent dark:ring-0' : 'p-2.5'
        } ${dimensions}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="size-full"
      >
        {/* Ledger book frame */}
        <rect
          x="4"
          y="5"
          width="28"
          height="26"
          rx="5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeOpacity="0.35"
        />
        {/* Rising financial bars */}
        <motion.rect
          x="10"
          y="18"
          width="4"
          height="8"
          rx="1.5"
          fill="#34d399"
          animate={{ scaleY: [0.55, 1, 0.55] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: 0 }}
          style={{ transformOrigin: '12px 26px' }}
        />
        <motion.rect
          x="16.5"
          y="14"
          width="4"
          height="12"
          rx="1.5"
          fill="#fbbf24"
          animate={{ scaleY: [0.5, 1.05, 0.5] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: 0.18 }}
          style={{ transformOrigin: '18.5px 26px' }}
        />
        <motion.rect
          x="23"
          y="10"
          width="4"
          height="16"
          rx="1.5"
          fill="#34d399"
          animate={{ scaleY: [0.6, 1, 0.6] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: 0.36 }}
          style={{ transformOrigin: '25px 26px' }}
        />
      </svg>
    </div>
  )
}

export function FinanceLoader({
  variant = 'section',
  title = 'Finserv',
  subtitle = 'Syncing your financial ledger...',
  className = '',
}: Readonly<FinanceLoaderProps>) {
  if (variant === 'inline') {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`} role="status" aria-live="polite">
        <LedgerEmblem size="sm" />
        {subtitle && <span className="text-sm font-medium">{subtitle}</span>}
      </span>
    )
  }

  if (variant === 'fullscreen') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#f7f8fa]/95 px-6 backdrop-blur-sm dark:bg-slate-950/95 ${className}`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col items-center text-center"
        >
          <LedgerEmblem size="lg" />
          <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          <div className="mt-5 h-1 w-40 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <motion.div
              className="h-full w-1/2 rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-emerald-400"
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 px-6 py-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900/90 ${className}`}
    >
      <LedgerEmblem size="md" />
      <p className="mt-4 font-display text-base font-semibold tracking-tight text-slate-900 dark:text-white">
        {title}
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
    </div>
  )
}
