import { create } from 'zustand'
import type { BadgeItem, StreakSummary } from '@/types/content'

export interface FeedbackToastItem {
  id: string
  title: string
  subtitle?: string
  kind: 'badge' | 'streak' | 'info'
}

interface FeedbackState {
  toasts: FeedbackToastItem[]
  pushToast: (toast: Omit<FeedbackToastItem, 'id'>) => void
  pushActivityFeedback: (streak?: StreakSummary | null, newBadges?: Array<Pick<BadgeItem, 'key' | 'name' | 'description'>>) => void
  dismissToast: (id: string) => void
}

export const useFeedbackStore = create<FeedbackState>((set, get) => ({
  toasts: [],

  pushToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { ...toast, id }],
    }))
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        get().dismissToast(id)
      }, 6000)
    }
  },

  pushActivityFeedback: (streak, newBadges) => {
    if (newBadges && newBadges.length > 0) {
      for (const badge of newBadges) {
        get().pushToast({
          kind: 'badge',
          title: `Badge Unlocked: ${badge.name}`,
          subtitle: badge.description,
        })
      }
    }
    if (streak && streak.activeToday && streak.count > 0) {
      get().pushToast({
        kind: 'streak',
        title: `${streak.count}-Day Study Streak`,
        subtitle: streak.message,
      })
    }
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }))
  },
}))
