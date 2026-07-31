import { create } from 'zustand';
import api from '../services/api';

interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatar?: string;
  coverImage?: string;
  bio?: string;
  website?: string;
  location?: string;
  pronouns?: string;
  themeColor?: string;
  onlineStatus: string;
  customStatus?: string;
  verifiedBadge: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  devices: any[];
  error: string | null;
  register: (payload: any) => Promise<{ success: boolean; message: string }>;
  login: (payload: any) => Promise<{ success: boolean }>;
  logout: () => Promise<void>;
  updateProfile: (payload: any) => Promise<void>;
  updateStatus: (payload: any) => Promise<void>;
  fetchMe: () => Promise<void>;
  fetchDevices: () => Promise<void>;
  logoutOthers: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: localStorage.getItem('chat-accessToken'),
  isAuthenticated: !!localStorage.getItem('chat-accessToken'),
  loading: false,
  devices: [],
  error: null,

  register: async (payload) => {
    set({ loading: true, error: null });
    try {
      const res = await api.post('/auth/register', payload);
      set({ loading: false });
      return { success: true, message: res.data.message };
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Registration failed';
      set({ loading: false, error: errMsg });
      return { success: false, message: errMsg };
    }
  },

  login: async (payload) => {
    set({ loading: true, error: null });
    try {
      const res = await api.post('/auth/login', payload);
      const { token, refreshToken, user } = res.data;
      localStorage.setItem('chat-accessToken', token);
      localStorage.setItem('chat-refreshToken', refreshToken);
      set({ user, token, isAuthenticated: true, loading: false });
      return { success: true };
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Login failed';
      set({ loading: false, error: errMsg });
      return { success: false };
    }
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Ignore network errors on logout
    }
    localStorage.removeItem('chat-accessToken');
    localStorage.removeItem('chat-refreshToken');
    set({ user: null, token: null, isAuthenticated: false, devices: [] });
  },

  updateProfile: async (payload) => {
    try {
      const res = await api.put('/users/profile', payload);
      set({ user: res.data.user });
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Failed to update profile' });
    }
  },

  updateStatus: async (payload) => {
    try {
      const res = await api.put('/users/status', payload);
      set({ user: res.data.user });
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Failed to update status' });
    }
  },

  fetchMe: async () => {
    if (!get().token) return;
    try {
      const res = await api.get('/users/me');
      set({ user: res.data.user, isAuthenticated: true });
    } catch (err) {
      // Invalidate if token expired
      get().logout();
    }
  },

  fetchDevices: async () => {
    try {
      const res = await api.get('/auth/devices');
      set({ devices: res.data.devices });
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Failed to fetch sessions' });
    }
  },

  logoutOthers: async () => {
    try {
      await api.post('/auth/devices/logout-others');
      get().fetchDevices();
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Failed to log out other devices' });
    }
  },
}));
