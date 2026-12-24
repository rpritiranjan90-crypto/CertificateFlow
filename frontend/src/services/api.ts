/** Central API Client Service with hardened resilience and error normalization. */
let inMemoryAccessToken: string | null = null;

export const setAccessToken = (token: string | null): void => {
  inMemoryAccessToken = token;
};

export const getAccessToken = (): string | null => {
  return inMemoryAccessToken;
};

interface FetchOptions extends RequestInit {
  retryOn401?: boolean;
  retryCount?: number;
}

export async function fetchApi<T = any>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const { retryOn401 = true, ...customOptions } = options;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(customOptions.headers || {}),
  };

  if (inMemoryAccessToken) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${inMemoryAccessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      ...customOptions,
      headers,
      credentials: 'include', // Includes HttpOnly cookies (refresh_token)
    });
  } catch (netErr: any) {
    throw new Error('Network connection error. Please check your connection and try again.');
  }

  // Handle 401 Unauthorized by attempting a token refresh
  if (
    response.status === 401 &&
    retryOn401 &&
    !endpoint.includes('/auth/login') &&
    !endpoint.includes('/auth/register') &&
    !endpoint.includes('/auth/refresh')
  ) {
    try {
      const refreshRes = await fetch('/api/v1/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });

      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        setAccessToken(refreshData.access_token);
        // Retry original request with new access token
        return fetchApi<T>(endpoint, { ...options, retryOn401: false });
      } else {
        setAccessToken(null);
      }
    } catch {
      setAccessToken(null);
    }
  }

  // Handle Render cold-start wake-up (503 or hibernate-rate-limited 429) without amplifying real 429 rate limits
  const isRenderColdStart =
    response.status === 429 &&
    response.headers.get('x-render-routing') === 'hibernate-rate-limited';
  if (
    (isRenderColdStart || response.status === 503) &&
    (options.retryCount ?? 0) < 3
  ) {
    const nextRetry = (options.retryCount ?? 0) + 1;
    await new Promise((resolve) => setTimeout(resolve, nextRetry * 2500));
    return fetchApi<T>(endpoint, { ...options, retryCount: nextRetry });
  }

  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred.';
    try {
      const errorJson = await response.json();
      if (errorJson.error && errorJson.error.message) {
        errorDetail = errorJson.error.message;
      } else if (typeof errorJson.detail === 'string') {
        errorDetail = errorJson.detail;
      } else if (Array.isArray(errorJson.detail) && errorJson.detail.length > 0) {
        const firstErr = errorJson.detail[0];
        errorDetail = firstErr.msg || firstErr.message || 'Validation error.';
      } else if (errorJson.message) {
        errorDetail = errorJson.message;
      }
    } catch {
      if (response.status === 403) {
        errorDetail = 'Access denied. You do not have permission to view or modify this resource.';
      } else if (response.status === 404) {
        errorDetail = 'The requested resource was not found.';
      } else if (response.status === 409) {
        errorDetail = 'A conflicting resource already exists.';
      } else if (response.status === 429) {
        errorDetail = 'Server is waking up from sleep or rate limit reached. Please wait 15 seconds and try again.';
      } else if (response.status >= 500) {
        errorDetail = 'A server error occurred. Please try again later.';
      } else {
        errorDetail = response.statusText || errorDetail;
      }
    }
    throw new Error(errorDetail);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}
