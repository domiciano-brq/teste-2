import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from '@/store/authStore';
import type { User } from '@/types/auth';

const testUser: User = {
  id: 'user-123',
  email: 'test@example.com',
  createdAt: '2024-01-01T00:00:00.000Z',
};

describe('useAuthStore', () => {
  beforeEach(() => {
    // Reset store to its initial state before each test
    useAuthStore.setState({ user: null });
  });

  it('has null user in the initial state', () => {
    const { user } = useAuthStore.getState();
    expect(user).toBeNull();
  });

  it('setUser stores the provided user in state', () => {
    const { setUser } = useAuthStore.getState();
    setUser(testUser);

    const { user } = useAuthStore.getState();
    expect(user).toEqual(testUser);
    expect(user?.id).toBe('user-123');
    expect(user?.email).toBe('test@example.com');
  });

  it('clearUser resets user back to null', () => {
    // Arrange: put a user in the store first
    useAuthStore.setState({ user: testUser });
    expect(useAuthStore.getState().user).not.toBeNull();

    // Act
    useAuthStore.getState().clearUser();

    // Assert
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('setUser accepts null to clear the current user', () => {
    useAuthStore.setState({ user: testUser });

    useAuthStore.getState().setUser(null);

    expect(useAuthStore.getState().user).toBeNull();
  });

  it('setUser replaces an existing user with a new one', () => {
    const updatedUser: User = { id: 'user-456', email: 'other@example.com' };

    useAuthStore.setState({ user: testUser });
    useAuthStore.getState().setUser(updatedUser);

    expect(useAuthStore.getState().user).toEqual(updatedUser);
  });
});
