const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:4000/api';

export const CUSTOMER_TOKEN_KEY = 'unruled_customer_jwt';
export const ADMIN_TOKEN_KEY = 'unruled_admin_jwt';

export function getApiBase(): string {
  return API_BASE;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { authMode?: 'customer' | 'admin' | 'none' } = {},
): Promise<T> {
  const { authMode = 'customer', headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);

  if (!mergedHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
    mergedHeaders.set('Content-Type', 'application/json');
  }

  if (typeof window !== 'undefined' && authMode !== 'none') {
    const key = authMode === 'admin' ? ADMIN_TOKEN_KEY : CUSTOMER_TOKEN_KEY;
    const token = window.localStorage.getItem(key);
    if (token && !mergedHeaders.has('Authorization')) {
      mergedHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: mergedHeaders,
    credentials: 'include',
    cache: 'no-store',
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const errJson = await res.json().catch(() => null);
      if (errJson?.message) {
        message = Array.isArray(errJson.message)
          ? errJson.message.join(', ')
          : String(errJson.message);
      }
    }
    throw new ApiError(message, res.status);
  }

  if (contentType.includes('application/json')) {
    const json = await res.json();
    return (json?.data !== undefined ? json.data : json) as T;
  }

  return (await res.blob()) as unknown as T;
}

export const apiClient = {
  get: <T>(path: string, authMode: 'customer' | 'admin' | 'none' = 'customer') =>
    request<T>(path, { method: 'GET', authMode }),
  post: <T>(
    path: string,
    body?: unknown,
    authMode: 'customer' | 'admin' | 'none' = 'customer',
    extraHeaders?: Record<string, string>,
  ) =>
    request<T>(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
      authMode,
      headers: extraHeaders,
    }),
  put: <T>(
    path: string,
    body?: unknown,
    authMode: 'customer' | 'admin' | 'none' = 'customer',
  ) =>
    request<T>(path, {
      method: 'PUT',
      body: JSON.stringify(body ?? {}),
      authMode,
    }),
  patch: <T>(
    path: string,
    body?: unknown,
    authMode: 'customer' | 'admin' | 'none' = 'customer',
  ) =>
    request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(body ?? {}),
      authMode,
    }),
  delete: <T>(path: string, authMode: 'customer' | 'admin' | 'none' = 'customer') =>
    request<T>(path, { method: 'DELETE', authMode }),
};
