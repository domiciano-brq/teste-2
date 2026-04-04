'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';

/**
 * Application-level providers wrapper.
 * Provides TanStack Query context. Zustand stores are module-level singletons
 * and do not require a provider in zustand v4.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
