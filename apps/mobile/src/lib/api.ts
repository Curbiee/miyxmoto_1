import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const DEFAULT_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  'http://10.0.2.2:4000';

const ACCESS_KEY = 'miyxmoto_access_token';
const REFRESH_KEY = 'miyxmoto_refresh_token';
const BIOMETRIC_KEY = 'miyxmoto_biometric_enabled';

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_KEY);
}

export async function saveTokens(access: string, refresh: string): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_KEY, access);
  await SecureStore.setItemAsync(REFRESH_KEY, refresh);
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export async function setBiometricPreference(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_KEY, enabled ? '1' : '0');
}

export async function getBiometricPreference(): Promise<boolean> {
  return (await SecureStore.getItemAsync(BIOMETRIC_KEY)) === '1';
}

export async function mobileFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = true, headers, ...rest } = options;
  const token = auth ? await getAccessToken() : null;

  const res = await fetch(`${DEFAULT_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  });

  if (res.status === 401 && auth) {
    const refreshToken = await SecureStore.getItemAsync(REFRESH_KEY);
    if (refreshToken) {
      const refreshRes = await fetch(`${DEFAULT_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (refreshRes.ok) {
        const refreshed = (await refreshRes.json()) as {
          accessToken: string;
          refreshToken: string;
        };
        await saveTokens(refreshed.accessToken, refreshed.refreshToken);
        const retry = await fetch(`${DEFAULT_URL}${path}`, {
          ...rest,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${refreshed.accessToken}`,
            ...(headers || {}),
          },
        });
        const retryJson = await retry.json().catch(() => ({}));
        if (!retry.ok) {
          throw new Error(retryJson.error || `Request failed (${retry.status})`);
        }
        return retryJson as T;
      }
    }
    await clearTokens();
    throw new Error('Session expired. Please sign in again.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
