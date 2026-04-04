import { apiGet, apiPost, apiPostNoBody } from '@/lib/api';
import type { AuthResponse, LoginCredentials, MeResponse, RefreshResponse, RegisterCredentials } from '@/types/auth';

/**
 * Authenticate an existing user. Sets HTTP-only cookies via the backend response.
 */
export async function login(credentials: LoginCredentials): Promise<AuthResponse> {
  return apiPost<AuthResponse>('/auth/login', credentials);
}

/**
 * Register a new user account. Sets HTTP-only cookies via the backend response.
 */
export async function register(credentials: RegisterCredentials): Promise<AuthResponse> {
  return apiPost<AuthResponse>('/auth/register', credentials);
}

/**
 * Log out the current user. Clears HTTP-only cookies and invalidates the refresh token in Redis.
 */
export async function logout(): Promise<{ message: string }> {
  return apiPostNoBody<{ message: string }>('/auth/logout');
}

/**
 * Fetch the authenticated user's profile. Used to hydrate the auth store on page load.
 */
export async function getMe(): Promise<MeResponse> {
  return apiGet<MeResponse>('/auth/me');
}

/**
 * Refresh the access token using the stored refresh token cookie.
 */
export async function refresh(): Promise<RefreshResponse> {
  return apiPostNoBody<RefreshResponse>('/auth/refresh');
}
