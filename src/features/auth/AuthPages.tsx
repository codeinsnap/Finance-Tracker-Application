import { AlertCircle, ArrowRight, CreditCard } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { FinanceLoader } from '../../components/ui/FinanceLoader'
import { isCanceledError, normalizeApiError } from '../../services/apiError'
import { loginUser, registerUser } from '../../services/authApi'
import { addToast } from '../ui/uiSlice'
import { setCredentials } from './authSlice'

export function AuthPage({ mode }: Readonly<{ mode: 'login' | 'register' }>) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated)
  const isInitializing = useAppSelector((state) => state.auth.isInitializing)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userLocation, setUserLocation] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<string[]>([])
  const abortRef = useRef<AbortController | null>(null)

  const isLogin = mode === 'login'
  const redirectTarget = (location.state as { from?: string } | null)?.from ?? '/'

  useEffect(() => {
    if (isAuthenticated && !isInitializing) {
      navigate(redirectTarget, { replace: true })
    }
  }, [isAuthenticated, isInitializing, navigate, redirectTarget])

  useEffect(() => () => {
    abortRef.current?.abort()
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setIsSubmitting(true)
    setError(null)
    setFieldErrors([])

    try {
      const response = isLogin
        ? await loginUser({ email: email.trim(), password }, controller.signal)
        : await registerUser(
          {
            name: name.trim(),
            email: email.trim(),
            password,
            location: userLocation.trim() || undefined,
          },
          controller.signal,
        )

      if (controller.signal.aborted) return

      dispatch(setCredentials(response))
      dispatch(
        addToast({
          variant: 'success',
          title: isLogin ? 'Welcome back' : 'Account created',
          message: `Signed in as ${response.user.name}.`,
        }),
      )
      navigate(redirectTarget, { replace: true })
    } catch (err: unknown) {
      if (controller.signal.aborted || isCanceledError(err)) return
      const apiErr = normalizeApiError(
        err,
        isLogin ? 'Unable to sign in. Please check your credentials.' : 'Unable to create account.',
      )
      setError(apiErr.message)

      if (Array.isArray(apiErr.details)) {
        const extra = apiErr.details
          .map((item) =>
            item && typeof item === 'object' && 'message' in item
              ? String((item as { message: unknown }).message)
              : null,
          )
          .filter((msg): msg is string => Boolean(msg && msg !== apiErr.message))
        setFieldErrors(extra)
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsSubmitting(false)
      }
      if (abortRef.current === controller) {
        abortRef.current = null
      }
    }
  }

  return (
    <main className="grid min-h-screen bg-[#f7f8fa] lg:grid-cols-[1.05fr_0.95fr] dark:bg-slate-950">
      <section className="hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-amber-300 text-slate-950">
            <CreditCard size={21} />
          </div>
          <span className="font-display text-lg font-semibold">Finserv</span>
        </div>
        <div className="max-w-md">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-amber-300">
            A calmer way to manage money
          </p>
          <h1 className="font-display text-5xl font-semibold leading-tight tracking-tight">
            Make every financial decision with more clarity.
          </h1>
          <p className="mt-6 max-w-sm text-base leading-7 text-slate-400">
            See the whole picture, build better habits, and keep your goals moving.
          </p>
        </div>
        <p className="text-sm text-slate-500">Private by design. Built for your everyday.</p>
      </section>

      <section className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="grid size-10 place-items-center rounded-xl bg-slate-900 text-amber-300 dark:bg-amber-300 dark:text-slate-950">
              <CreditCard size={21} />
            </div>
            <span className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Finserv
            </span>
          </div>

          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-amber-600 dark:text-amber-300">
            {isLogin ? 'Welcome back' : 'Get started'}
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-slate-950 dark:text-white">
            {isLogin ? 'Sign in to your account' : 'Create your account'}
          </h1>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {isLogin
              ? 'Your financial overview is waiting for you.'
              : 'Start building a clearer financial future today.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">{error}</p>
                  {fieldErrors.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs opacity-90">
                      {fieldErrors.map((msg) => (
                        <li key={msg}>{msg}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {!isLogin && (
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Full name
                </span>
                <input
                  required
                  minLength={2}
                  disabled={isSubmitting}
                  autoComplete="name"
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setError(null)
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-amber-300 focus:ring-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
            )}

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Email address
              </span>
              <input
                required
                type="email"
                disabled={isSubmitting}
                autoComplete="email"
                placeholder="alex.morgan@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setError(null)
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-amber-300 focus:ring-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Password
              </span>
              <input
                required
                type="password"
                minLength={isLogin ? 1 : 8}
                disabled={isSubmitting}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder={isLogin ? 'Enter your password' : 'At least 8 characters'}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError(null)
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-amber-300 focus:ring-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </label>

            {!isLogin && (
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Location <span className="text-xs font-normal text-slate-400">(optional)</span>
                </span>
                <input
                  disabled={isSubmitting}
                  autoComplete="address-level2"
                  placeholder="Mumbai, India"
                  value={userLocation}
                  onChange={(event) => setUserLocation(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none ring-amber-300 focus:ring-2 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-amber-300 dark:text-slate-950 dark:hover:bg-amber-200"
            >
              {isSubmitting ? (
                <FinanceLoader
                  variant="inline"
                  subtitle={isLogin ? 'Signing in...' : 'Creating account...'}
                />
              ) : (
                <>
                  {isLogin ? 'Sign in' : 'Create account'}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <Link
              to={isLogin ? '/register' : '/login'}
              className="font-semibold text-slate-900 hover:text-amber-700 dark:text-amber-300"
            >
              {isLogin ? 'Create one' : 'Sign in'}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
