export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export interface ApiRequestOptions extends RequestInit {
  token?: string | null;
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && rest.body instanceof FormData;

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function getAdminAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('miyxmoto_admin_token');
}

export function setAdminTokens(accessToken: string, refreshToken: string, admin: unknown) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('miyxmoto_admin_token', accessToken);
  localStorage.setItem('miyxmoto_admin_refresh', refreshToken);
  localStorage.setItem('miyxmoto_admin_user', JSON.stringify(admin));
}

export function clearAdminTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('miyxmoto_admin_token');
  localStorage.removeItem('miyxmoto_admin_refresh');
  localStorage.removeItem('miyxmoto_admin_user');
}
