import { create } from 'zustand'
import { fetchApi } from '@/lib/api'
import type { User } from '@/types/content'

export interface RegisterPayload {
  name: string
  email: string
  password: string
  ageBand?: 'under_18' | '18_plus'
  preferredClass?: number
  preferredBoard?: 'cbse' | 'mp-board'
  guardianEmail?: string
}

export interface RegisterResult {
  user: User
  pendingGuardianConsent?: boolean
  message?: string
}

export async function clearPwaRuntimeCaches(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return
  try {
    const keys = await window.caches.keys()
    await Promise.all(
      keys
        .filter((k) => !k.startsWith('workbox-precache'))
        .map((k) => window.caches.delete(k)),
    )
  } catch {
    // ignore cache cleanup failures
  }
}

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
  register: (
    nameOrPayload: string | RegisterPayload,
    email?: string,
    password?: string,
  ) => Promise<RegisterResult>
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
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
    set({ user: res.user, isAuthenticated: true, isLoading: false, authModalOpen: false })
    return res.user
  },

  register: async (nameOrPayload, emailArg, passwordArg) => {
    const payload: RegisterPayload =
      typeof nameOrPayload === 'string'
        ? { name: nameOrPayload, email: emailArg || '', password: passwordArg || '' }
        : nameOrPayload

    const res = await fetchApi<RegisterResult>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    if (res.pendingGuardianConsent) {
      return res
    }

    set({ user: res.user, isAuthenticated: true, isLoading: false, authModalOpen: false })
    return res
  },

  logout: async () => {
    try {
      await fetchApi('/api/auth/logout', { method: 'POST' })
    } catch {
      // Ignore logout errors
    } finally {
      await clearPwaRuntimeCaches()
      set({ user: null, isAuthenticated: false })
    }
  },
}))
