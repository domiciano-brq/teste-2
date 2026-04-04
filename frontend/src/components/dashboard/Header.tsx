'use client';

import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';
import { useAuthStore } from '@/store/authStore';
import { LogOut } from 'lucide-react';

/**
 * Dashboard top navigation bar.
 * Displays the current user's email and a logout button.
 */
export function Header() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearUser = useAuthStore((s) => s.clearUser);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Proceed with client-side logout even if the API call fails
    } finally {
      clearUser();
      router.push('/auth/login');
    }
  };

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6">
      <div className="flex items-center gap-2">
        <span className="text-lg font-semibold text-foreground">ContractIQ</span>
      </div>

      <div className="flex items-center gap-4">
        {user && (
          <span className="text-sm text-muted-foreground" data-testid="user-email">
            {user.email}
          </span>
        )}
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </header>
  );
}
