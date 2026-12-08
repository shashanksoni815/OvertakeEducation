import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import type { BoardSlug, ClassLevel } from '@/data/curriculum'

export type ThemeMode = 'light' | 'dark'

interface UiState {
  theme: ThemeMode
  hasExplicitTheme: boolean
  selectedBoard: BoardSlug
  selectedClass: ClassLevel
  searchModalOpen: boolean
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  initThemeFromSystem: () => void
  setSelectedBoard: (board: BoardSlug) => void
  setSelectedClass: (level: ClassLevel) => void
  setSearchModalOpen: (open: boolean) => void
}

const ssrSafeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') return null
    try {
      return window.localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(name, value)
    } catch {
      // Ignore storage quota errors
    }
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(name)
    } catch {
      // Ignore storage errors
    }
  },
}

export function applyThemeClass(theme: ThemeMode): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      hasExplicitTheme: false,
      selectedBoard: 'cbse',
      selectedClass: 10,
      searchModalOpen: false,
      setTheme: (theme) => {
        applyThemeClass(theme)
        set({ theme, hasExplicitTheme: true })
      },
      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark'
        applyThemeClass(next)
        set({ theme: next, hasExplicitTheme: true })
      },
      initThemeFromSystem: () => {
        if (typeof window === 'undefined') return
        const state = get()
        if (state.hasExplicitTheme) {
          applyThemeClass(state.theme)
          return
        }
        const prefersDark =
          window.matchMedia &&
          window.matchMedia('(prefers-color-scheme: dark)').matches
        const nextTheme: ThemeMode = prefersDark ? 'dark' : 'light'
        applyThemeClass(nextTheme)
        set({ theme: nextTheme })
      },
      setSelectedBoard: (selectedBoard) => set({ selectedBoard }),
      setSelectedClass: (selectedClass) => set({ selectedClass }),
      setSearchModalOpen: (searchModalOpen) => set({ searchModalOpen }),
    }),
    {
      name: 'overtake-ui',
      storage: createJSONStorage(() => ssrSafeStorage),
      skipHydration: true,
      partialize: (state) => ({
        theme: state.theme,
        hasExplicitTheme: state.hasExplicitTheme,
        selectedBoard: state.selectedBoard,
        selectedClass: state.selectedClass,
      }),
    },
  ),
)
