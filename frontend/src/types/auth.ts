export interface User {
  id: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
}

export interface RefreshResponse {
  access_token: string;
  refresh_token: string;
}

export interface ApiError {
  error: string;
  statusCode?: number;
  field?: string;
}

export interface MeResponse {
  id: string;
  email: string;
  createdAt: string;
}
