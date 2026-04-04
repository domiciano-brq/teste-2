'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMe } from '@/lib/auth';
import { useAuthStore } from '@/store/authStore';
import { ApiError } from '@/lib/api';

/**
 * Fetches the authenticated user from the backend (/auth/me) and hydrates the Zustand auth store.
 * Uses TanStack Query for caching and background refetching.
 */
export function useAuth() {
  const setUser = useAuthStore((s) => s.setUser);
  const clearUser = useAuthStore((s) => s.clearUser);

  const query = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: getMe,
    retry: (failureCount, error) => {
      // Do not retry on 401 — user is not authenticated
      if (error instanceof ApiError && error.status === 401) {
        return false;
      }
      return failureCount < 1;
    },
  });

  useEffect(() => {
    if (query.data) {
      setUser({ id: query.data.id, email: query.data.email });
    } else if (query.isError) {
      clearUser();
    }
  }, [query.data, query.isError, setUser, clearUser]);

  return query;
}
