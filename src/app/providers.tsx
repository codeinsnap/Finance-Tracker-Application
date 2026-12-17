import { useEffect, useRef, type PropsWithChildren } from 'react'
import { Provider } from 'react-redux'
import { ToastContainer } from '../components/ui/ToastContainer'
import { CurrencyProvider } from '../contexts/CurrencyContext'
import {
  logout,
  setAuthInitializing,
  updateProfile,
} from '../features/auth/authSlice'
import { isCanceledError } from '../services/apiError'
import { getProfile } from '../services/profileApi'
import { useAppDispatch, useAppSelector } from './hooks'
import { store } from './store'

function ThemeController({ children }: Readonly<PropsWithChildren>) {
  const theme = useAppSelector((state) => state.ui.theme)
  const transitionTimer = useRef<number | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      const isDark = theme === 'dark' || (theme === 'system' && systemTheme.matches)
      if (root.dataset.themeInitialized === 'true') {
        root.classList.add('theme-transitioning')
        if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current)
        transitionTimer.current = window.setTimeout(() => {
          root.classList.remove('theme-transitioning')
          transitionTimer.current = null
        }, 450)
      } else {
        root.dataset.themeInitialized = 'true'
      }
      root.classList.toggle('dark', isDark)
      root.style.colorScheme = isDark ? 'dark' : 'light'
    }

    applyTheme()
    if (theme !== 'system') return

    systemTheme.addEventListener('change', applyTheme)
    return () => systemTheme.removeEventListener('change', applyTheme)
  }, [theme])

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current)
    document.documentElement.classList.remove('theme-transitioning')
  }, [])

  return children
}

function AuthSessionHydrator({ children }: Readonly<PropsWithChildren>) {
  const dispatch = useAppDispatch()
  const isInitializing = useAppSelector((state) => state.auth.isInitializing)
  const accessToken = useAppSelector((state) => state.auth.accessToken)

  useEffect(() => {
    if (!isInitializing) return
    if (!accessToken) {
      dispatch(setAuthInitializing(false))
      return
    }

    const controller = new AbortController()
    getProfile(controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) {
          dispatch(updateProfile(user))
          dispatch(setAuthInitializing(false))
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isCanceledError(error)) return
        // If user was already cleared by 401 refresh failure, state is already logged out;
        // if offline/network error, keep stored session or clear if no cached user
        const state = store.getState().auth
        if (!state.user) {
          dispatch(logout())
        } else {
          dispatch(setAuthInitializing(false))
        }
      })

    return () => {
      controller.abort()
    }
  }, [accessToken, dispatch, isInitializing])

  return children
}

export function AppProviders({ children }: Readonly<PropsWithChildren>) {
  return (
    <Provider store={store}>
      <CurrencyProvider>
        <ThemeController>
          <AuthSessionHydrator>
            {children}
            <ToastContainer />
          </AuthSessionHydrator>
        </ThemeController>
      </CurrencyProvider>
    </Provider>
  )
}
