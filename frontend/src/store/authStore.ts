import { create } from 'zustand'
import { fetchApi } from '@/lib/api'
import type { User } from '@/types/content'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  authModalOpen: boolean
  authModalTab: 'login' | 'register'
  openAuthModal: (tab?: 'login' | 'register') => void
  closeAuthModal: () => void
  setUser: (user: User | null) => void
  checkAuth: () => Promise<void>
  login: (email: string, password: string) => Promise<User>
  register: (name: string, email: string, password: string) => Promise<User>
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  authModalOpen: false,
  authModalTab: 'login',

  openAuthModal: (tab = 'login') => {
    set({ authModalOpen: true, authModalTab: tab })
  },

  closeAuthModal: () => {
    set({ authModalOpen: false })
  },

  setUser: (user) => {
    set({ user, isAuthenticated: Boolean(user) })
  },

  checkAuth: async () => {
    try {
      const res = await fetchApi<{ user: User }>('/api/auth/me')
      set({ user: res.user, isAuthenticated: true, isLoading: false })
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false })
    }
  },

  login: async (email, password) => {
    const res = await fetchApi<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    set({ user: res.user, isAuthenticated: true, authModalOpen: false })
    return res.user
  },

  register: async (name, email, password) => {
    const res = await fetchApi<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })
    set({ user: res.user, isAuthenticated: true, authModalOpen: false })
    return res.user
  },

  logout: async () => {
    try {
      await fetchApi('/api/auth/logout', { method: 'POST' })
    } catch {
      // Ignore logout errors
    } finally {
      set({ user: null, isAuthenticated: false })
    }
  },
}))
