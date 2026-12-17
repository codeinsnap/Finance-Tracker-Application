import axios from 'axios';

export interface ApiErrorFieldDetail {
  path?: string;
  message: string;
  code?: string;
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiErrorFieldDetail[] | Record<string, unknown> | unknown;
  public readonly isCanceled: boolean;
  public readonly isNetworkError: boolean;

  constructor(params: {
    message: string;
    statusCode?: number;
    code?: string;
    details?: ApiErrorFieldDetail[] | Record<string, unknown> | unknown;
    isCanceled?: boolean;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.statusCode = params.statusCode ?? 500;
    this.code = params.code ?? 'UNKNOWN_ERROR';
    this.details = params.details;
    this.isCanceled = Boolean(params.isCanceled);
    this.isNetworkError = Boolean(params.isNetworkError);
  }
}

export function isCanceledError(error: unknown): boolean {
  if (error instanceof ApiError && error.isCanceled) return true;
  if (axios.isCancel(error)) return true;
  if (error instanceof DOMException && error.name === 'AbortError') return true;
  if (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    ((error as { name?: string }).name === 'CanceledError' ||
      (error as { name?: string }).name === 'AbortError')
  ) {
    return true;
  }
  return false;
}

interface BackendErrorShape {
  statusCode?: number;
  code?: string;
  message?: string;
  details?: ApiErrorFieldDetail[] | Record<string, unknown> | unknown;
}

function defaultMessageForStatus(status: number, backendMessage?: string): string {
  switch (status) {
    case 400:
    case 422:
      return backendMessage || 'Please check the submitted fields and try again.';
    case 401:
      return backendMessage || 'Your session has expired. Please sign in again.';
    case 403:
      return backendMessage || 'You do not have permission to perform this action.';
    case 404:
      return backendMessage || 'The requested record could not be found.';
    case 409:
      return backendMessage || 'This record conflicts with existing data.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    default:
      if (status >= 500) {
        return 'Something went wrong on our server. Please try again shortly.';
      }
      return backendMessage || 'Unable to complete the request.';
  }
}

export function normalizeApiError(
  error: unknown,
  fallbackMessage = 'Unable to complete the request.',
): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (isCanceledError(error)) {
    return new ApiError({
      message: 'Request cancelled.',
      statusCode: 0,
      code: 'REQUEST_CANCELED',
      isCanceled: true,
    });
  }

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      const isTimeout = error.code === 'ECONNABORTED';
      return new ApiError({
        message: isTimeout
          ? 'The request timed out. Please try again.'
          : 'Unable to reach the server. Please check your connection.',
        statusCode: 0,
        code: isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
        isNetworkError: true,
      });
    }

    const status = error.response.status;
    const data = error.response.data as BackendErrorShape | undefined;
    const backendMessage =
      data && typeof data.message === 'string' && data.message.trim().length > 0
        ? data.message.trim()
        : undefined;

    return new ApiError({
      message: defaultMessageForStatus(status, backendMessage),
      statusCode: data?.statusCode ?? status,
      code: data?.code ?? `HTTP_${status}`,
      details: data?.details,
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      message: error.message || fallbackMessage,
      statusCode: 500,
      code: 'CLIENT_ERROR',
    });
  }

  return new ApiError({
    message: fallbackMessage,
    statusCode: 500,
    code: 'UNKNOWN_ERROR',
  });
}

export function getErrorMessage(
  error: unknown,
  fallbackMessage = 'Unable to complete the request.',
): string {
  return normalizeApiError(error, fallbackMessage).message;
}
