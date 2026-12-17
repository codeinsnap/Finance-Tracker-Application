import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, isCanceledError } from '../services/apiError'

interface ApiState<T> {
  data: T | null
  isLoading: boolean
  error: string | null
}

export function useApi<T>(endpoint: string, request: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<ApiState<T>>({ data: null, isLoading: true, error: null })
  const [requestVersion, setRequestVersion] = useState(0)

  const refetch = useCallback(() => {
    setState((current) => ({ ...current, isLoading: true, error: null }))
    setRequestVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    request(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ data, isLoading: false, error: null })
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isCanceledError(error)) return
        setState({
          data: null,
          isLoading: false,
          error: getErrorMessage(error, `Unable to load ${endpoint}.`),
        })
      })
    return () => {
      controller.abort()
    }
  }, [endpoint, request, requestVersion])

  return { ...state, refetch }
}
