import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchApi } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { useFeedbackStore } from '@/store/feedbackStore'
import type {
  BadgeItem,
  RecentViewItem,
  StreakSummary,
  StudentDashboardData,
  User,
} from '@/types/content'

export interface Bookmark {
  _id: string
  userId: string
  targetType: 'chapter' | 'exercise' | 'solution'
  chapterId: string
  exerciseId?: string
  solutionId?: string
  classSlug: string
  subjectSlug: string
  chapterSlug: string
  exerciseSlug?: string
  title: string
  createdAt: string
}

export interface ProgressRecord {
  _id: string
  userId: string
  exerciseId: string
  chapterId: string
  subjectId: string
  classSlug: string
  subjectSlug: string
  chapterSlug: string
  exerciseSlug: string
  completed: boolean
  completedAt: string
}

export function useBookmarks() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: ['bookmarks'],
    queryFn: async () => {
      const res = await fetchApi<{ data: Bookmark[] }>('/api/me/bookmarks')
      return res.data
    },
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  })
}

export function useToggleBookmark() {
  const queryClient = useQueryClient()
  const { isAuthenticated, openAuthModal } = useAuthStore()
  const pushActivityFeedback = useFeedbackStore((s) => s.pushActivityFeedback)

  return useMutation({
    mutationFn: async ({
      bookmarkId,
      targetType = 'solution',
      solutionId,
      exerciseId,
      chapterId,
      classSlug,
      subjectSlug,
      chapterSlug,
      exerciseSlug,
      title,
      isBookmarked,
    }: {
      bookmarkId?: string
      targetType?: 'chapter' | 'exercise' | 'solution'
      solutionId?: string
      exerciseId?: string
      chapterId?: string
      classSlug?: string
      subjectSlug?: string
      chapterSlug?: string
      exerciseSlug?: string
      title?: string
      isBookmarked: boolean
    }) => {
      if (!isAuthenticated) {
        openAuthModal('register')
        throw new Error('Please log in to save bookmarks')
      }

      if (isBookmarked) {
        return fetchApi('/api/me/bookmarks', {
          method: 'DELETE',
          body: JSON.stringify({
            bookmarkId,
            solutionId,
            exerciseId,
            chapterId,
            targetType,
          }),
        })
      }

      return fetchApi<{ data: Bookmark; newBadges?: BadgeItem[] }>('/api/me/bookmarks', {
        method: 'POST',
        body: JSON.stringify({
          targetType,
          solutionId,
          exerciseId,
          chapterId,
          classSlug,
          subjectSlug,
          chapterSlug,
          exerciseSlug,
          title,
        }),
      })
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      if (res && typeof res === 'object' && 'newBadges' in res && Array.isArray(res.newBadges)) {
        pushActivityFeedback(null, res.newBadges)
      }
    },
  })
}

export function useProgress(subjectId?: string) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: ['progress', subjectId],
    queryFn: async () => {
      const url = subjectId
        ? `/api/me/progress?subjectId=${subjectId}`
        : '/api/me/progress'
      const res = await fetchApi<{ data: ProgressRecord[] }>(url)
      return res.data
    },
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  })
}

export function useToggleProgress() {
  const queryClient = useQueryClient()
  const { isAuthenticated, openAuthModal } = useAuthStore()
  const pushActivityFeedback = useFeedbackStore((s) => s.pushActivityFeedback)

  return useMutation({
    mutationFn: async ({
      exerciseId,
      subjectId,
      status,
    }: {
      exerciseId: string
      subjectId: string
      status: 'started' | 'completed' | 'unmark'
    }) => {
      if (!isAuthenticated) {
        openAuthModal('register')
        throw new Error('Please log in to track exercise progress')
      }

      if (status === 'unmark') {
        return fetchApi<{ message: string }>('/api/me/progress', {
          method: 'DELETE',
          body: JSON.stringify({ exerciseId }),
        })
      }

      return fetchApi<{
        data: ProgressRecord
        streak?: StreakSummary | null
        newBadges?: BadgeItem[]
      }>('/api/me/progress', {
        method: 'PUT',
        body: JSON.stringify({
          exerciseId,
          subjectId,
          completed: status === 'completed',
          status,
        }),
      })
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['progress'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      if (res && typeof res === 'object' && 'streak' in res) {
        pushActivityFeedback(res.streak ?? null, res.newBadges ?? [])
      }
    },
  })
}

export function useDashboard() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await fetchApi<{ data: StudentDashboardData }>('/api/me/dashboard')
      return res.data
    },
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const setUser = useAuthStore((s) => s.setUser)
  const pushToast = useFeedbackStore((s) => s.pushToast)

  return useMutation({
    mutationFn: async (payload: {
      name: string
      preferredBoard: 'cbse' | 'mp-board'
      preferredClass: number
    }) => {
      return fetchApi<{ user: User; message: string }>('/api/me/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
    },
    onSuccess: (res) => {
      if (res.user) {
        setUser(res.user)
      }
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      pushToast({
        kind: 'info',
        title: 'Profile updated',
        subtitle: `Personalised for Class ${res.user.preferredClass} (${res.user.preferredBoard === 'mp-board' ? 'MP Board' : 'CBSE'}).`,
      })
    },
  })
}

export function useRecordRecentView() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (item: Omit<RecentViewItem, 'viewedAt' | '_id'>) => {
      return fetchApi<{ data: RecentViewItem }>('/api/me/recent-views', {
        method: 'POST',
        body: JSON.stringify(item),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useClearRecentViews() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      return fetchApi<{ message: string }>('/api/me/recent-views', {
        method: 'DELETE',
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
