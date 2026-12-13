import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { ShieldAlert, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'

interface ConsentModalProps {
  readonly isOpen: boolean
  readonly title?: string
  readonly description?: string
  readonly sensitiveFields?: string[]
  readonly onConsent: (timestamp: string) => void
  readonly onDecline?: () => void
  readonly onClose: () => void
}

function ConsentModalContent({
  title = 'RBI Sensitive Data Consent',
  description = 'Under Reserve Bank of India (RBI) digital lending and personal data guidelines, storing sensitive loan account identifiers requires your explicit consent.',
  sensitiveFields = ['Loan Account Number', 'Loan / Sanction Reference Number'],
  onConsent,
  onDecline,
  onClose,
}: Omit<ConsentModalProps, 'isOpen'>) {
  const [checked, setChecked] = useState(false)

  const handleConfirm = () => {
    if (!checked) return
    onConsent(new Date().toISOString())
  }

  return (
    <DialogPanel className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-300/15 dark:text-amber-300">
            <ShieldCheck size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
              Compliance & Privacy
            </p>
            <DialogTitle className="mt-1 font-display text-lg font-semibold text-slate-950 dark:text-white">
              {title}
            </DialogTitle>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close consent dialog"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
        >
          <X size={18} />
        </button>
      </div>

      <div className="mt-5 space-y-4">
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Sensitive fields covered by this consent
          </p>
          <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
            {sensitiveFields.map((field) => (
              <li key={field} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-amber-500" />
                {field}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-200">
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          <span>
            If you decline, sensitive account identifiers will not be stored or displayed, and you
            can still track your loan amounts, EMIs, and payment schedule safely.
          </span>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-sm text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/50">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400"
          />
          <span>
            I give my explicit consent to store my sensitive loan account details in this personal
            finance tracker, and I understand I can revoke this consent at any time.
          </span>
        </label>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
        {onDecline && (
          <button
            type="button"
            onClick={onDecline}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Continue without sensitive fields
          </button>
        )}
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!checked}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
        >
          <ShieldCheck size={14} />
          Grant consent & continue
        </button>
      </div>
    </DialogPanel>
  )
}

export function ConsentModal({
  isOpen,
  title,
  description,
  sensitiveFields,
  onConsent,
  onDecline,
  onClose,
}: ConsentModalProps) {
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        {isOpen && (
          <ConsentModalContent
            title={title}
            description={description}
            sensitiveFields={sensitiveFields}
            onConsent={onConsent}
            onDecline={onDecline}
            onClose={onClose}
          />
        )}
      </div>
    </Dialog>
  )
}
