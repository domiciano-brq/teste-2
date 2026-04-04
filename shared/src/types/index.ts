/**
 * Shared TypeScript types for ContractIQ.
 * Consumed by both frontend and backend packages.
 */

// ---------------------------------------------------------------------------
// Role
// ---------------------------------------------------------------------------

export enum Role {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

// ---------------------------------------------------------------------------
// Common API response shapes
// ---------------------------------------------------------------------------

export interface ApiResponse<T = unknown> {
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  statusCode: number;
  message: string | string[];
  error?: string;
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export interface UserDto {
  id: string;
  email: string;
  name?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Organization
// ---------------------------------------------------------------------------

export interface OrganizationDto {
  id: string;
  name: string;
  slug: string;
  plan: string;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Membership
// ---------------------------------------------------------------------------

export interface MembershipDto {
  id: string;
  userId: string;
  organizationId: string;
  role: Role;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Auth tokens
// ---------------------------------------------------------------------------

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}
