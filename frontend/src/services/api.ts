/** Central API Client Service. */
let inMemoryAccessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  inMemoryAccessToken = token;
};

export const getAccessToken = (): string | null => {
  return inMemoryAccessToken;
};

interface FetchOptions extends RequestInit {
  retryOn401?: boolean;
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

  const response = await fetch(endpoint, {
    ...customOptions,
    headers,
    credentials: 'include', // Includes HttpOnly cookies (refresh_token)
  });

  // Handle 401 Unauthorized by attempting a token refresh
  if (response.status === 401 && retryOn401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/register')) {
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

  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred.';
    try {
      const errorJson = await response.json();
      errorDetail = errorJson.detail || errorJson.message || errorDetail;
    } catch {
      errorDetail = response.statusText || errorDetail;
    }
    throw new Error(errorDetail);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}
