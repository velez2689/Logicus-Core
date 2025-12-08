import { create } from 'zustand';
import { authClient } from '@/api/auth.supabase';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

export interface AuthStore {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;

  login: (tenantId: string, email: string, password: string) => Promise<void>;
  signUp: (
    tenantId: string,
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
  checkAuth: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,

  login: async (tenantId: string, email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authClient.login(tenantId, { email, password });
      set({
        user: response.user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Login failed';
      set({
        error: message,
        isLoading: false,
      });
      throw error;
    }
  },

  signUp: async (
    tenantId: string,
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authClient.signUp(tenantId, {
        email,
        password,
        firstName,
        lastName,
      });
      set({
        user: response.user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Sign up failed';
      set({
        error: message,
        isLoading: false,
      });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authClient.logout();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),

  checkAuth: () => {
    if (authClient.isAuthenticated()) {
      set({ isAuthenticated: true });
    } else {
      set({ isAuthenticated: false, user: null });
    }
  },
}));

// Export alias for compatibility
export const useAuth = useAuthStore;
