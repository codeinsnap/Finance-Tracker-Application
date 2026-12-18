import axios, { type InternalAxiosRequestConfig } from 'axios';
import { store } from '../app/store';
import { logout, setTokens } from '../features/auth/authSlice';
import { addToast } from '../features/ui/uiSlice';
import { normalizeApiError } from './apiError';

const PRODUCTION_API_BASE_URL = 'https://finserv-backend-dtiw.onrender.com/api';

export function resolveApiBaseUrl(): string {
  const raw = import.meta.env.DEV
    ? ((import.meta.env.VITE_LOCAL_API_BASE_URL as string | undefined)?.trim() ||
        (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
        '/api')
    : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
        PRODUCTION_API_BASE_URL);

  const trimmed = raw.replace(/\/+$/, '');
  if (!trimmed) return '/api';

  // If a full backend origin is provided without '/api', append it automatically
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.pathname === '' || parsed.pathname === '/') {
        return `${trimmed}/api`;
      }
    } catch {
      // Fall back to trimmed value
    }
  }

  return trimmed;
}

export const API_BASE_URL = resolveApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise: Promise<string> | null = null;

function isAuthBypassPath(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/refresh')
  );
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = store.getState().auth.accessToken;
  if (token && !isAuthBypassPath(config.url)) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(normalizeApiError(error));
    }

    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthBypassPath(originalRequest.url)
    ) {
      originalRequest._retry = true;

      if (!refreshPromise) {
        const currentRefreshToken = store.getState().auth.refreshToken;
        if (!currentRefreshToken) {
          store.dispatch(logout());
          return Promise.reject(normalizeApiError(error));
        }

        refreshPromise = axios
          .post<{ accessToken: string; refreshToken: string }>(
            `${API_BASE_URL}/auth/refresh`,
            { refreshToken: currentRefreshToken },
            {
              timeout: 30000,
              headers: { 'Content-Type': 'application/json' },
            },
          )
          .then((res) => {
            const { accessToken, refreshToken } = res.data;
            store.dispatch(setTokens({ accessToken, refreshToken }));
            return accessToken;
          })
          .catch((refreshErr: unknown) => {
            store.dispatch(logout());
            store.dispatch(
              addToast({
                variant: 'error',
                title: 'Session expired',
                message: 'Your session expired. Please sign in again.',
              }),
            );
            throw normalizeApiError(refreshErr);
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      try {
        const newAccessToken = await refreshPromise;
        originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
        return apiClient(originalRequest);
      } catch (refreshFailure) {
        return Promise.reject(normalizeApiError(refreshFailure));
      }
    }

    return Promise.reject(normalizeApiError(error));
  },
);
