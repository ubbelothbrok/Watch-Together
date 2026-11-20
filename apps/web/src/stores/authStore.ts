import { create } from 'zustand';
import { api } from '../services/api';
import type { UserPublic, LoginInput, RegisterInput } from '@watch-together/shared';

interface AuthState {
  user: UserPublic | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  checkAuth: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: false,
  isInitialized: false,
  error: null,

  clearError: () => set({ error: null }),

  checkAuth: async () => {
    try {
      set({ isLoading: true });
      const user = await api.getMe();
      set({ user, isInitialized: true, isLoading: false, error: null });
    } catch {
      set({ user: null, isInitialized: true, isLoading: false });
    }
  },

  login: async (input: LoginInput) => {
    try {
      set({ isLoading: true, error: null });
      const user = await api.login(input);
      set({ user, isLoading: false, error: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      set({ error: message, isLoading: false });
      throw err;
    }
  },

  register: async (input: RegisterInput) => {
    try {
      set({ isLoading: true, error: null });
      const user = await api.register(input);
      set({ user, isLoading: false, error: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      set({ error: message, isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      set({ isLoading: true });
      await api.logout();
      set({ user: null, isLoading: false, error: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Logout failed';
      set({ error: message, isLoading: false });
    }
  },
}));
