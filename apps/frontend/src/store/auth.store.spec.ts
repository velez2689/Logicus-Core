import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useAuthStore } from './auth.store';
import * as authClient from '@/api/auth.supabase';

// Mock the auth client
vi.mock('@/api/auth.supabase', () => ({
  authClient: {
    login: vi.fn(),
    signUp: vi.fn(),
    logout: vi.fn(),
    isAuthenticated: vi.fn(),
  },
}));

describe('Auth Store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset store state
    useAuthStore.setState({
      user: null,
      isLoading: false,
      error: null,
      isAuthenticated: false,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('should successfully login and set user state', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        roles: ['Admin'],
      };

      (authClient.authClient.login as any).mockResolvedValueOnce({
        user: mockUser,
      });

      const store = useAuthStore.getState();
      await store.login('tenant-123', 'test@example.com', 'Password123!');

      const state = useAuthStore.getState();
      expect(state.user).toEqual(mockUser);
      expect(state.isAuthenticated).toBe(true);
      expect(state.error).toBeNull();
      expect(state.isLoading).toBe(false);
    });

    it('should set isLoading to true during login', async () => {
      let loadingState: boolean | null = null;

      (authClient.authClient.login as any).mockImplementationOnce(async () => {
        // Capture loading state during async call
        loadingState = useAuthStore.getState().isLoading;
        return { user: { id: 'user-123', email: 'test@example.com', firstName: 'John', lastName: 'Doe', roles: [] } };
      });

      const store = useAuthStore.getState();
      await store.login('tenant-123', 'test@example.com', 'Password123!');

      expect(loadingState).toBe(true);
      expect(useAuthStore.getState().isLoading).toBe(false);
    });

    it('should handle login error gracefully', async () => {
      const error = new Error('Invalid credentials');
      (error as any).response = {
        data: { message: 'Invalid credentials' },
      };

      (authClient.authClient.login as any).mockRejectedValueOnce(error);

      const store = useAuthStore.getState();

      try {
        await store.login('tenant-123', 'test@example.com', 'WrongPassword');
      } catch (err) {
        // Error is expected
      }

      const state = useAuthStore.getState();
      expect(state.error).toBe('Invalid credentials');
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.isLoading).toBe(false);
    });

    it('should use error message from response if available', async () => {
      const error = new Error('Network error');
      (error as any).response = {
        data: { message: 'Email not found' },
      };

      (authClient.authClient.login as any).mockRejectedValueOnce(error);

      const store = useAuthStore.getState();

      try {
        await store.login('tenant-123', 'test@example.com', 'Password123!');
      } catch (err) {
        // Error is expected
      }

      const state = useAuthStore.getState();
      expect(state.error).toBe('Email not found');
    });

    it('should use error message as fallback if response unavailable', async () => {
      const error = new Error('Login failed');

      (authClient.authClient.login as any).mockRejectedValueOnce(error);

      const store = useAuthStore.getState();

      try {
        await store.login('tenant-123', 'test@example.com', 'Password123!');
      } catch (err) {
        // Error is expected
      }

      const state = useAuthStore.getState();
      expect(state.error).toBe('Login failed');
    });

    it('should clear error on successful login', async () => {
      // Set error first
      useAuthStore.setState({ error: 'Previous error' });

      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        roles: [],
      };

      (authClient.authClient.login as any).mockResolvedValueOnce({ user: mockUser });

      const store = useAuthStore.getState();
      await store.login('tenant-123', 'test@example.com', 'Password123!');

      const state = useAuthStore.getState();
      expect(state.error).toBeNull();
    });
  });

  describe('signUp', () => {
    it('should successfully signup and set user state', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'newuser@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        roles: [],
      };

      (authClient.authClient.signUp as any).mockResolvedValueOnce({ user: mockUser });

      const store = useAuthStore.getState();
      await store.signUp('tenant-123', 'newuser@example.com', 'Password123!', 'Jane', 'Smith');

      const state = useAuthStore.getState();
      expect(state.user).toEqual(mockUser);
      expect(state.isAuthenticated).toBe(true);
      expect(state.error).toBeNull();
      expect(state.isLoading).toBe(false);
    });

    it('should set isLoading to true during signup', async () => {
      let loadingState: boolean | null = null;

      (authClient.authClient.signUp as any).mockImplementationOnce(async () => {
        loadingState = useAuthStore.getState().isLoading;
        return {
          user: { id: 'user-123', email: 'test@example.com', firstName: 'Jane', lastName: 'Smith', roles: [] },
        };
      });

      const store = useAuthStore.getState();
      await store.signUp('tenant-123', 'test@example.com', 'Password123!', 'Jane', 'Smith');

      expect(loadingState).toBe(true);
      expect(useAuthStore.getState().isLoading).toBe(false);
    });

    it('should handle signup error gracefully', async () => {
      const error = new Error('Email already exists');
      (error as any).response = {
        data: { message: 'Email already exists' },
      };

      (authClient.authClient.signUp as any).mockRejectedValueOnce(error);

      const store = useAuthStore.getState();

      try {
        await store.signUp('tenant-123', 'existing@example.com', 'Password123!', 'John', 'Doe');
      } catch (err) {
        // Error is expected
      }

      const state = useAuthStore.getState();
      expect(state.error).toBe('Email already exists');
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.isLoading).toBe(false);
    });

    it('should clear error on successful signup', async () => {
      // Set error first
      useAuthStore.setState({ error: 'Previous error' });

      const mockUser = {
        id: 'user-123',
        email: 'newuser@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        roles: [],
      };

      (authClient.authClient.signUp as any).mockResolvedValueOnce({ user: mockUser });

      const store = useAuthStore.getState();
      await store.signUp('tenant-123', 'newuser@example.com', 'Password123!', 'Jane', 'Smith');

      const state = useAuthStore.getState();
      expect(state.error).toBeNull();
    });
  });

  describe('logout', () => {
    it('should successfully logout and clear user state', async () => {
      // Set user first
      useAuthStore.setState({
        user: {
          id: 'user-123',
          email: 'test@example.com',
          firstName: 'John',
          lastName: 'Doe',
          roles: [],
        },
        isAuthenticated: true,
      });

      (authClient.authClient.logout as any).mockResolvedValueOnce(undefined);

      const store = useAuthStore.getState();
      await store.logout();

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
      expect(state.isAuthenticated).toBe(false);
      expect(state.error).toBeNull();
      expect(state.isLoading).toBe(false);
    });

    it('should set isLoading to true during logout', async () => {
      let loadingState: boolean | null = null;

      (authClient.authClient.logout as any).mockImplementationOnce(async () => {
        loadingState = useAuthStore.getState().isLoading;
      });

      const store = useAuthStore.getState();
      await store.logout();

      expect(loadingState).toBe(true);
      expect(useAuthStore.getState().isLoading).toBe(false);
    });

    it('should handle logout error gracefully', async () => {
      const error = new Error('Logout failed');

      (authClient.authClient.logout as any).mockRejectedValueOnce(error);

      const store = useAuthStore.getState();

      try {
        await store.logout();
      } catch (err) {
        // Error is expected
      }

      const state = useAuthStore.getState();
      expect(state.isLoading).toBe(false);
    });
  });

  describe('clearError', () => {
    it('should clear error state', () => {
      useAuthStore.setState({ error: 'Some error' });

      const store = useAuthStore.getState();
      store.clearError();

      const state = useAuthStore.getState();
      expect(state.error).toBeNull();
    });

    it('should clear error even if it was null', () => {
      useAuthStore.setState({ error: null });

      const store = useAuthStore.getState();
      store.clearError();

      const state = useAuthStore.getState();
      expect(state.error).toBeNull();
    });
  });

  describe('checkAuth', () => {
    it('should set isAuthenticated to true when user is authenticated', () => {
      (authClient.authClient.isAuthenticated as any).mockReturnValue(true);

      const store = useAuthStore.getState();
      store.checkAuth();

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(true);
    });

    it('should set isAuthenticated to false when user is not authenticated', () => {
      (authClient.authClient.isAuthenticated as any).mockReturnValue(false);

      const store = useAuthStore.getState();
      store.checkAuth();

      const state = useAuthStore.getState();
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
    });

    it('should clear user when authentication check fails', () => {
      useAuthStore.setState({
        user: {
          id: 'user-123',
          email: 'test@example.com',
          firstName: 'John',
          lastName: 'Doe',
          roles: [],
        },
      });

      (authClient.authClient.isAuthenticated as any).mockReturnValue(false);

      const store = useAuthStore.getState();
      store.checkAuth();

      const state = useAuthStore.getState();
      expect(state.user).toBeNull();
    });
  });

  describe('Initial state', () => {
    it('should have correct initial state', () => {
      const state = useAuthStore.getState();

      expect(state.user).toBeNull();
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.isAuthenticated).toBe(false);
    });

    it('should have all required methods', () => {
      const state = useAuthStore.getState();

      expect(typeof state.login).toBe('function');
      expect(typeof state.signUp).toBe('function');
      expect(typeof state.logout).toBe('function');
      expect(typeof state.clearError).toBe('function');
      expect(typeof state.checkAuth).toBe('function');
    });
  });

  describe('Multiple concurrent operations', () => {
    it('should handle login after logout correctly', async () => {
      // Mock initial logout
      (authClient.authClient.logout as any).mockResolvedValueOnce(undefined);

      const store = useAuthStore.getState();
      await store.logout();

      // Then login
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        roles: [],
      };

      (authClient.authClient.login as any).mockResolvedValueOnce({ user: mockUser });

      await store.login('tenant-123', 'test@example.com', 'Password123!');

      const state = useAuthStore.getState();
      expect(state.user).toEqual(mockUser);
      expect(state.isAuthenticated).toBe(true);
    });
  });
});
